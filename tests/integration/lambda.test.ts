import { LambdaClient, CreateFunctionCommand, GetFunctionConfigurationCommand, InvokeCommand, DeleteFunctionCommand, waitUntilFunctionActiveV2 } from '@aws-sdk/client-lambda';
import { FlociContainer, LambdaConfig } from '../../src';
import { TEST_IMAGE } from './images';

// ZIP contains index.mjs: handler echoes the payload and PARITY_MARKER environment value.
const handlerZip = Buffer.from('UEsDBBQAAAAIAHZSlF1Fpoi6XQAAAF4AAAAJAAAAaW5kZXgubWpzS60oyC8qUUjOzysuUchIzEvJSS1SsFVILK7MS1bQSC1LzSvRVLC1U9CoLkiszMlPTLFSAAvqKOQmFmWnFlkpFBTlJ6cWF+ul5pXpBTgGeYZExvs6Bnm7BtVqWgMAUEsBAhQDFAAAAAgAdlKUXUWmiLpdAAAAXgAAAAkAAAAAAAAAAAAAAIABAAAAAGluZGV4Lm1qc1BLBQYAAAAAAQABADcAAACEAAAAAAA=', 'base64');

describe('Lambda invocation and typed defaults (integration)', () => {
  it('applies default memory/timeout, invokes an actual handler and deletes it', async () => {
    const floci = await new FlociContainer(TEST_IMAGE).disableAllServices().withDedicatedNetwork()
      .withLambdaConfig(new LambdaConfig(true, 512, 17)).start();
    const lambda = new LambdaClient({ endpoint: floci.getEndpoint(), region: floci.getRegion(),
      credentials: { accessKeyId: floci.getAccessKey(), secretAccessKey: floci.getSecretKey() } });
    const name = `invoke-${Date.now()}`;
    let created = false;
    let failed = false;
    try {
      await lambda.send(new CreateFunctionCommand({ FunctionName: name, Runtime: 'nodejs22.x',
        Role: `arn:aws:iam::${floci.getAccountId()}:role/lambda-role`, Handler: 'index.handler',
        Environment: { Variables: { PARITY_MARKER: 'node-lambda-env' } }, Code: { ZipFile: handlerZip } }));
      created = true;
      await waitUntilFunctionActiveV2({ client: lambda, maxWaitTime: 120, minDelay: 1, maxDelay: 2 }, { FunctionName: name });
      const configured = await lambda.send(new GetFunctionConfigurationCommand({ FunctionName: name }));
      expect(configured.MemorySize).toBe(512);
      expect(configured.Timeout).toBe(17);
      const result = await lambda.send(new InvokeCommand({ FunctionName: name, Payload: Buffer.from(JSON.stringify({ value: 'node-payload' })) }));
      expect(result.StatusCode).toBe(200);
      expect(result.FunctionError).toBeUndefined();
      expect(JSON.parse(Buffer.from(result.Payload!).toString('utf8'))).toEqual({ payload: { value: 'node-payload' }, marker: 'node-lambda-env' });
      await lambda.send(new DeleteFunctionCommand({ FunctionName: name }));
      created = false;
      await expect(lambda.send(new GetFunctionConfigurationCommand({ FunctionName: name }))).rejects.toMatchObject({ name: 'ResourceNotFoundException' });
    } catch (error) { failed = true; throw error; }
    finally {
      const cleanup: unknown[] = [];
      if (created) {
        try { await lambda.send(new DeleteFunctionCommand({ FunctionName: name })); } catch (error) { cleanup.push(error); }
      }
      lambda.destroy();
      try { await floci.stop(); } catch (error) { cleanup.push(error); }
      if (cleanup.length) {
        if (failed) console.error('Lambda cleanup also failed:', ...cleanup);
        else throw new Error(`Lambda cleanup failed: ${cleanup.map(String).join('; ')}`);
      }
    }
  }, 240000);
});
