import { readFileSync, writeFileSync } from 'fs';
import { GenericContainer, StartedTestContainer } from 'testcontainers';
import { Ec2Config, FlociContainer, LambdaConfig, RdsConfig, StepFunctionsConfig } from '../../src';

const contract = JSON.parse(readFileSync('contract/service-behavior.json', 'utf8'));
const observations: unknown[] = [];
const ec2 = (content?: string, path?: string) => new Ec2Config(true, true, undefined, undefined, undefined,
  undefined, undefined, undefined, undefined, undefined, undefined, path, undefined, undefined,
  undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
  undefined, undefined, undefined, undefined, undefined, content);

// testcontainers 11 passes numbers or { container, host }; 12 also accepts "<port>/tcp" strings.
function containerPort(port: unknown): number {
  if (typeof port === 'number') return port;
  if (typeof port === 'string') return Number.parseInt(port, 10);
  const container = (port as { container: number | string }).container;
  return typeof container === 'number' ? container : Number.parseInt(container, 10);
}

// Observe the actual public Testcontainers calls made by start(), without Docker.
async function output(container: FlociContainer) {
  const env = jest.spyOn(GenericContainer.prototype, 'withEnvironment');
  const ports = jest.spyOn(GenericContainer.prototype, 'withExposedPorts');
  const files = jest.spyOn(GenericContainer.prototype, 'withCopyContentToContainer');
  const start = jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
  try {
    await container.start();
    return {
      env: { ...env.mock.calls[env.mock.calls.length - 1][0] },
      ports: ports.mock.calls.flat().map(containerPort),
      files: files.mock.calls.flatMap(call => call[0]),
    };
  } finally { env.mockRestore(); ports.mockRestore(); files.mockRestore(); start.mockRestore(); }
}

const cases: Record<string, () => Promise<unknown>> = {
  'aws.rds.range-lifecycle': async () => {
    const container = new FlociContainer().disableAllServices().withExposedPort(17999)
      .withRdsConfig(new RdsConfig(true, 17000, 3));
    await output(container);
    container.withRdsConfig(new RdsConfig(true, 17000, 3));
    const configured = await output(container);
    container.withRdsConfig(new RdsConfig(false));
    const disabled = await output(container);
    return {
      configured_env: { FLOCI_SERVICES_RDS_PROXY_BASE_PORT: configured.env.FLOCI_SERVICES_RDS_PROXY_BASE_PORT,
        FLOCI_SERVICES_RDS_PROXY_MAX_PORT: configured.env.FLOCI_SERVICES_RDS_PROXY_MAX_PORT },
      configured_ports: configured.ports.filter(port => port >= 17000 && port <= 17002).sort(),
      disabled_enabled: disabled.env.FLOCI_SERVICES_RDS_ENABLED,
      disabled_service_ports: disabled.ports.filter(port => port >= 17000 && port <= 17002),
      caller_port_preserved: disabled.ports.includes(17999),
    };
  },
  'aws.lambda.scalar-settings': async () => {
    const container = new FlociContainer().disableAllServices().withLambdaConfig(new LambdaConfig(true, 512, 17));
    const configured = await output(container);
    container.withLambdaConfig(new LambdaConfig(true, 768, 19));
    const overridden = await output(container);
    container.withLambdaConfig(new LambdaConfig(false));
    const disabled = await output(container);
    const settings = (env: Record<string, string>) => ({
      FLOCI_SERVICES_LAMBDA_DEFAULT_MEMORY_MB: env.FLOCI_SERVICES_LAMBDA_DEFAULT_MEMORY_MB,
      FLOCI_SERVICES_LAMBDA_DEFAULT_TIMEOUT_SECONDS: env.FLOCI_SERVICES_LAMBDA_DEFAULT_TIMEOUT_SECONDS,
    });
    return { configured_env: settings(configured.env), overridden_env: settings(overridden.env),
      disabled_enabled: disabled.env.FLOCI_SERVICES_LAMBDA_ENABLED };
  },
};

for (const [id, setter] of [
  ['aws.ec2.inline-catalog', (c: FlociContainer, content?: string, path?: string) => c.withEc2Config(ec2(content, path))],
  ['aws.stepfunctions.inline-mock', (c: FlociContainer, content?: string, path?: string) =>
    c.withStepFunctionsConfig(new StepFunctionsConfig(true, true, path, 30, content))],
] as const) {
  cases[id] = async () => {
    const input = contract.cases[id].inputs;
    const container = new FlociContainer().disableAllServices();
    setter(container, input.first);
    const initial = await output(container);
    setter(container, input.first);
    const repeat = await output(container);
    setter(container, input.replacement);
    const replacement = await output(container);
    setter(container, undefined, input.caller_path);
    const caller = await output(container);
    if (id === 'aws.ec2.inline-catalog') container.withEc2Config(new Ec2Config(false));
    else container.withStepFunctionsConfig(new StepFunctionsConfig(false));
    const disabled = await output(container);
    return {
      initial_content: initial.files[0]?.content,
      initial_env_matches_file: initial.env[input.environment_key] === initial.files[0]?.target,
      repeat_files: repeat.files.length,
      replacement_content: replacement.files[0]?.content,
      replacement_files: replacement.files.length,
      caller_path: caller.env[input.environment_key],
      caller_files: caller.files.length,
      disabled_files: disabled.files.length,
    };
  };
}

describe('public API behavioral observations', () => {
  afterAll(() => {
    if (process.env.BEHAVIOR_RESULTS) writeFileSync(process.env.BEHAVIOR_RESULTS, JSON.stringify({
      schema: 1, language: 'node', input_sha256: process.env.BEHAVIOR_INPUT_SHA256,
      contract_sha256: process.env.BEHAVIOR_CONTRACT_SHA256, results: observations,
    }, null, 2) + '\n');
  });
  for (const [id, run] of Object.entries(cases)) {
    it(id, async () => {
      const observed = await run();
      expect(observed).toEqual(contract.cases[id].expected);
      observations.push({ case_id: id, tier: 'unit', test_id: `public API behavioral observations ${id}`,
        status: 'pass', observed });
    });
  }
});
