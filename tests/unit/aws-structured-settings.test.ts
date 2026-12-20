import { Ec2Config, LambdaConfig, StepFunctionsConfig, SqsConfig, FlociContainer, MskConfig } from '../../src';
const emitted = (config: { applyEnvVarsTo: (target: { withEnv: (key: string, value: string) => void; withExposedPort: () => void }) => void }) => {
  const env: Record<string, string> = {};
  config.applyEnvVarsTo({ withEnv: (key, value) => { env[key] = value; }, withExposedPort: () => undefined });
  return env;
};
describe('structured AWS settings', () => {
  it('maps runtime image punctuation with SmallRye quoted-map keys and detects collisions', () => {
    const config = new LambdaConfig(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, ['/code', '/shared'], undefined, true, { 'python3.12': 'custom/python:3.12', 'nodejs22.x': 'custom/node:22' });
    expect(emitted(config)).toMatchObject({
      FLOCI_SERVICES_LAMBDA_RUNTIME_IMAGES__PYTHON3_12__: 'custom/python:3.12',
      FLOCI_SERVICES_LAMBDA_RUNTIME_IMAGES__NODEJS22_X__: 'custom/node:22',
      FLOCI_SERVICES_LAMBDA_HOT_RELOAD_ALLOWED_PATHS: '/code,/shared',
      FLOCI_SERVICES_LAMBDA_REACTIVE_S3_SYNC_ASYNC: 'true',
    });
    const collision = new LambdaConfig(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, { 'python3.12': 'one', 'python3-12': 'two' });
    expect(() => emitted(collision)).toThrow('distinct');
  });
  it('copies inline EC2 and Step Functions files and selects their generated paths', () => {
    const ec2 = new Ec2Config(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'documentation', undefined, '{"images": []}');
    const states = new StepFunctionsConfig(true, true, undefined, 30, '{"TestCases": {}}');
    expect(ec2.containerFiles()[0]).toMatchObject({ content: '{"images": []}', envKey: 'FLOCI_SERVICES_EC2_IMAGE_CATALOG_PATH' });
    expect(states.containerFiles()[0]).toMatchObject({ content: '{"TestCases": {}}', envKey: 'FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE' });
    expect(emitted(ec2)).toMatchObject({ FLOCI_SERVICES_EC2_MOCK_PUBLIC_ADDRESSES: 'documentation', FLOCI_SERVICES_AUTOSCALING_ENABLED: 'true' });
    expect(emitted(new Ec2Config(false)).FLOCI_SERVICES_AUTOSCALING_ENABLED).toBe('false');
  });
  it('maps SQS endpoint strategy and MSK range bounds without changing original arguments', () => {
    const sqs = new SqsConfig(undefined, undefined, undefined, undefined, undefined, undefined, 'aws');
    expect(emitted(sqs).FLOCI_SERVICES_SQS_ENDPOINT_STRATEGY).toBe('aws');
    const config = new MskConfig(true, true, 'redpanda:custom', 9400, undefined, 5000, 2);
    expect(emitted(config).FLOCI_SERVICES_MSK_KAFKA_HOST_PORT_MAX).toBe('9401');
    const container = new FlociContainer().disableAllServices().withMskConfig(config);
    expect(Array.from((container as unknown as { exposedPorts: Set<number> }).exposedPorts)).toEqual([4566, 9400, 9401]);
  });
});
