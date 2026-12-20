import { AthenaConfig, ContainerFile, DuckDbConfig, Ec2Config, FlociContainer, StepFunctionsConfig, az, gcp } from '../../src';
import { OWNED_FILE_ENV_KEYS } from '../../src/core/FlociBaseContainer';

const environment = (container: FlociContainer): Record<string, string> =>
  (container as unknown as { envVars: Record<string, string> }).envVars;
const imageKey = 'FLOCI_SERVICES_DUCK_DEFAULT_IMAGE';

describe('service parity review regressions', () => {
  it.each([new AthenaConfig(), new AthenaConfig(false)])('restores Duck after replacing Athena with %s', (replacement) => {
    const container = new FlociContainer().withDuckDbConfig(new DuckDbConfig('duck:custom', 'http://duck:3000'))
      .withEnv('FLOCI_SERVICES_DUCK_URL', 'http://caller:3000')
      .withAthenaConfig(new AthenaConfig(true, false, 'duck:athena'));
    expect(environment(container)[imageKey]).toBe('duck:athena');
    container.withAthenaConfig(replacement);
    expect(environment(container)[imageKey]).toBe('duck:custom');
    expect(environment(container).FLOCI_SERVICES_DUCK_URL).toBe('http://caller:3000');
  });

  it('preserves the latest Duck writer even if its image equals the previous Athena image', () => {
    const container = new FlociContainer().withAthenaConfig(new AthenaConfig(true, false, 'duck:same'))
      .withDuckDbConfig(new DuckDbConfig('duck:same')).disableAllServices();
    expect(environment(container)[imageKey]).toBe('duck:same');
  });

  it('preserves a caller override when disabling Athena', () => {
    const container = new FlociContainer().withAthenaConfig(new AthenaConfig(true, false, 'duck:athena'))
      .withEnv(imageKey, 'duck:caller').withAthenaConfig(new AthenaConfig(false));
    expect(environment(container)[imageKey]).toBe('duck:caller');
  });

  it('keeps the emulator ingress span limit and explicit overrides independent of the published range', () => {
    const container = new FlociContainer().withEc2Config(new Ec2Config());
    expect(environment(container).FLOCI_SERVICES_EC2_MAX_PUBLISHED_PORTS_PER_INSTANCE).toBe('20');
    expect(environment(container).FLOCI_SERVICES_EC2_APP_PORT_RANGE_END).toBe('30009');
    container.withEc2Config(new Ec2Config(true, false, 9169, 2200, 2299, true, 30000, 7));
    expect(environment(container).FLOCI_SERVICES_EC2_MAX_PUBLISHED_PORTS_PER_INSTANCE).toBe('7');
  });

  it('registers every current inline descriptor path in the shared caller ownership registry', () => {
    const ec2 = new Ec2Config(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'documentation', undefined, '{}');
    const compute = new gcp.ComputeConfig(true, true, 50, undefined, 'debian:12', undefined, undefined, true, false, true, 'PT5M', 'PT30M', 'PT90S', true, 'PT300S', '{}');
    const entra = new az.EntraConfig(true, undefined, undefined, undefined, false, false, false, undefined, undefined, '{}');
    const bus = new az.ServiceBusConfig(true, true, false, undefined, undefined, undefined, undefined, undefined, undefined, '{}');
    // The package-root import also verifies the public descriptor type is available.
    const files: readonly ContainerFile[] = [ec2, compute, entra, bus, new StepFunctionsConfig(true, true, undefined, 30, '{}')]
      .flatMap(config => config.containerFiles());
    expect(new Set(files.map(file => file.envKey))).toEqual(OWNED_FILE_ENV_KEYS);
  });
});
