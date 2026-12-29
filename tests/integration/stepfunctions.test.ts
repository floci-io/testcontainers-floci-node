import { SFNClient, CreateStateMachineCommand, StartExecutionCommand, DescribeExecutionCommand, DeleteStateMachineCommand } from '@aws-sdk/client-sfn';
import { FlociContainer, StepFunctionsConfig } from '../../src';
import { TEST_IMAGE } from './images';

const machineName = 'node-inline-mock';
const fixture = (marker: string) => JSON.stringify({
  StateMachines: { [machineName]: { TestCases: { HappyPath: { 'Call API': 'Marker' } } } },
  MockedResponses: { Marker: { '0': { Return: { marker } } } },
});
const definition = JSON.stringify({ StartAt: 'Call API', States: {
  'Call API': { Type: 'Task', Resource: 'arn:aws:states:::apigateway:invoke', End: true },
} });

describe('Step Functions inline mock execution (integration)', () => {
  it.each([false, true])('consumes the selected mock fixture, caller override=%s', async (callerOverride) => {
    const callerPath = '/tmp/node-caller-sfn-mock.json';
    const inlinePath = '/tmp/floci-testcontainers/stepfunctions-mock.json';
    const builder = new FlociContainer(TEST_IMAGE).disableAllServices()
      .withStepFunctionsConfig(new StepFunctionsConfig(true, true, undefined, 30, fixture('inline')));
    if (callerOverride) builder.withEnv('FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE', callerPath);
    const floci = await builder.start();
    const sfn = new SFNClient({ endpoint: floci.getEndpoint(), region: floci.getRegion(),
      credentials: { accessKeyId: floci.getAccessKey(), secretAccessKey: floci.getSecretKey() } });
    let stateMachineArn: string | undefined;
    let failed = false;
    try {
      if (callerOverride) {
        // The loader reads at execution time. Install a caller-owned file after startup,
        // verify inline copying did not occur, then prove the selected file via SDK output.
        expect((await floci.exec(['test', '!', '-e', inlinePath])).exitCode).toBe(0);
        expect((await floci.exec(['sh', '-c', 'printf %s "$1" > "$2"', '_', fixture('caller'), callerPath])).exitCode).toBe(0);
      }
      ({ stateMachineArn } = await sfn.send(new CreateStateMachineCommand({ name: machineName, definition,
        roleArn: `arn:aws:iam::${floci.getAccountId()}:role/test-role` })));
      const started = await sfn.send(new StartExecutionCommand({ stateMachineArn: `${stateMachineArn}#HappyPath`, input: '{}' }));
      let result;
      for (let attempt = 0; attempt < 30; attempt++) {
        result = await sfn.send(new DescribeExecutionCommand({ executionArn: started.executionArn! }));
        if (result.status !== 'RUNNING') break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      expect(result?.status).toBe('SUCCEEDED');
      expect(JSON.parse(result!.output!)).toEqual({ marker: callerOverride ? 'caller' : 'inline' });
      if (callerOverride) {
        expect((await floci.exec(['cat', callerPath])).output).toBe(fixture('caller'));
      }
    } catch (error) { failed = true; throw error; }
    finally {
      const cleanup: unknown[] = [];
      if (stateMachineArn) {
        try { await sfn.send(new DeleteStateMachineCommand({ stateMachineArn })); } catch (error) { cleanup.push(error); }
      }
      sfn.destroy();
      try { await floci.stop(); } catch (error) { cleanup.push(error); }
      if (cleanup.length) {
        if (failed) console.error('Step Functions cleanup also failed:', ...cleanup);
        else throw new Error(`Step Functions cleanup failed: ${cleanup.map(String).join('; ')}`);
      }
    }
  }, 120000);
});
