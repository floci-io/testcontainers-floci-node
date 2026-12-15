import {
  AWS,
  AthenaConfig,
  CodeBuildConfig,
  Ec2Config,
  EcrConfig,
  EcsConfig,
  EksConfig,
  ElastiCacheConfig,
  FlociBaseContainer,
  FlociContainer,
  LambdaConfig,
  NeptuneConfig,
  MskConfig,
  OpenSearchConfig,
  RdsConfig,
  S3Config,
  baseUrlFor,
  dockerSocketRequired,
  shouldSetBaseUrl,
} from '../../src';
import * as services from '../../src/config/services';
import * as awsServices from '../../src/aws/config/services';
import * as testcontainers from 'testcontainers';
import { GenericContainer, StartedTestContainer } from 'testcontainers';
import { StartedFlociBaseContainer } from '../../src/core';

/** A container with every service that spawns sibling containers disabled. */
const withoutSocketServices = () =>
  new FlociContainer()
    .withAthenaConfig(new AthenaConfig(false))
    .withCodeBuildConfig(new CodeBuildConfig(false))
    .withEc2Config(new Ec2Config(false))
    .withEcrConfig(new EcrConfig(false))
    .withEcsConfig(new EcsConfig(false))
    .withEksConfig(new EksConfig(false))
    .withElastiCacheConfig(new ElastiCacheConfig(false))
    .withLambdaConfig(new LambdaConfig(false))
    .withMskConfig(new MskConfig(false))
    .withNeptuneConfig(new NeptuneConfig(false))
    .withOpenSearchConfig(new OpenSearchConfig(false))
    .withRdsConfig(new RdsConfig(false));

describe('shared core', () => {
  it('builds the AWS container on the core with the AWS descriptor', () => {
    expect(new FlociContainer()).toBeInstanceOf(FlociBaseContainer);
    expect(AWS.port).toBe(FlociContainer.PORT);
  });

  it('keeps the old deep import paths as aliases', () => {
    expect(services.S3Config).toBe(awsServices.S3Config);
    expect(new services.S3Config()).toBeInstanceOf(S3Config);
  });

  it('gives each container a unique, overridable resource namespace', () => {
    const a = new FlociContainer();
    const b = new FlociContainer();
    expect(a.getResourceNamespace()).toMatch(/^tc-[0-9a-f]{8}$/);
    expect(a.getResourceNamespace()).not.toBe(b.getResourceNamespace());
    expect(a.withResourceNamespace('ci-42').getResourceNamespace()).toBe('ci-42');
  });
});

describe('Docker socket detection', () => {
  it('mounts it by default, since container-backed services are enabled by default', () => {
    expect(new FlociContainer().getDockerSocketMount()).toBe('/var/run/docker.sock');
  });

  it('skips it when no container-backed service is enabled', () => {
    expect(withoutSocketServices().getDockerSocketMount()).toBeUndefined();
  });

  it.each(AWS.socketServices.map((s) => s.token))('needs it for %s', (token) => {
    const env: Record<string, string> = { [`FLOCI_SERVICES_${token}_ENABLED`]: 'true' };
    if (token === 'EMR' || token === 'EMRSERVERLESS') {
      env[`FLOCI_SERVICES_${token}_RUNNER_MODE`] = 'docker';
    }
    expect(dockerSocketRequired({ ...AWS, socketServices: AWS.socketServices.filter((s) => s.token === token) }, env)).toBe(true);
  });

  it.each(AWS.socketServices.filter((s) => s.mockable).map((s) => s.token))('does not need it for mocked %s', (token) => {
    const c = withoutSocketServices()
      .withEnv(`FLOCI_SERVICES_${token}_ENABLED`, 'true')
      .withEnv(`FLOCI_SERVICES_${token}_MOCK`, 'true');
    expect(c.getDockerSocketMount()).toBeUndefined();
  });

  it('reads the final env, including raw overrides', () => {
    const c = withoutSocketServices().withEnv('FLOCI_SERVICES_LAMBDA_ENABLED', 'true');
    expect(c.getDockerSocketMount()).toBe('/var/run/docker.sock');
  });

  it('lets the explicit overrides win both ways', () => {
    expect(new FlociContainer().withoutDockerSocket().getDockerSocketMount()).toBeUndefined();
    expect(withoutSocketServices().withDockerSocket('/run/user/1000/docker.sock').getDockerSocketMount())
      .toBe('/run/user/1000/docker.sock');
  });

  describe('at start', () => {
    afterEach(() => jest.restoreAllMocks());

    const mountsAtStart = async (container: FlociContainer) => {
      const mounts = jest.spyOn(GenericContainer.prototype, 'withBindMounts');
      jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
      await container.start();
      return mounts.mock.calls[0][0];
    };

    it('does not mount the socket when nothing needs it', async () => {
      expect(await mountsAtStart(withoutSocketServices())).not.toContainEqual(
        expect.objectContaining({ target: '/var/run/docker.sock' }),
      );
    });
  });
});

describe('reset()', () => {
  afterEach(() => jest.restoreAllMocks());

  const started = (descriptor = AWS) =>
    new StartedFlociBaseContainer(
      { getHost: () => 'localhost', getMappedPort: () => 32768 } as unknown as StartedTestContainer,
      descriptor,
    );

  it('POSTs to the cloud reset path on the emulator endpoint', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    await started().reset();
    expect(fetch).toHaveBeenCalledWith('http://localhost:32768/_floci/state/reset', { method: 'POST' });
  });

  it('fails when the emulator rejects the reset', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 400 }));
    await expect(started().reset()).rejects.toThrow('state reset failed with HTTP 400');
  });

  it('fails for a cloud without a reset path, without calling the emulator', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    await expect(started({ ...AWS, resetPath: undefined }).reset()).rejects.toThrow('has no state reset');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('RDS endpoint host', () => {
  afterEach(() => jest.restoreAllMocks());

  const envAtStart = async (container: FlociContainer) => {
    const env = jest.spyOn(GenericContainer.prototype, 'withEnvironment');
    jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
    await container.start();
    return env.mock.calls[0][0] as Record<string, string>;
  };
  const key = 'FLOCI_SERVICES_RDS_ENDPOINT_HOST';

  it('drops the host an earlier RdsConfig set when a later one has none', async () => {
    const c = new FlociContainer()
      .withRdsConfig(new RdsConfig(true, 7001, 99, 'postgres:16-alpine', 'mysql:8.0', 'mariadb:11', 'rds.example.com'))
      .withRdsConfig(new RdsConfig());
    expect((await envAtStart(c))[key]).not.toBe('rds.example.com');
  });

  it('keeps a host set deliberately with withEnv', async () => {
    const c = new FlociContainer().withEnv(key, 'db.internal').withRdsConfig(new RdsConfig());
    expect((await envAtStart(c))[key]).toBe('db.internal');
  });
});

describe('EMR docker runner socket gating', () => {
  const only = (token: string) => ({ ...AWS, socketServices: AWS.socketServices.filter((s) => s.token === token) });

  it.each(['docker', 'DOCKER'])('needs the socket for EMR runner mode %s', (mode) => {
    expect(dockerSocketRequired(only('EMR'), { FLOCI_SERVICES_EMR_RUNNER_MODE: mode })).toBe(true);
  });

  it.each(['immediate', 'IMMEDIATE', 'container', ''])('does not need the socket for EMR runner mode %j', (mode) => {
    expect(dockerSocketRequired(only('EMR'), { FLOCI_SERVICES_EMR_RUNNER_MODE: mode })).toBe(false);
  });

  it('does not need the socket when the runner mode is unset', () => {
    expect(dockerSocketRequired(only('EMR'), {})).toBe(false);
  });

  it('does not need the socket when EMR is disabled, even in docker mode', () => {
    expect(
      dockerSocketRequired(only('EMR'), {
        FLOCI_SERVICES_EMR_ENABLED: 'false',
        FLOCI_SERVICES_EMR_RUNNER_MODE: 'docker',
      }),
    ).toBe(false);
  });

  it('needs the socket for EMR Serverless in docker mode only', () => {
    expect(dockerSocketRequired(only('EMRSERVERLESS'), { FLOCI_SERVICES_EMRSERVERLESS_RUNNER_MODE: 'docker' })).toBe(true);
    expect(dockerSocketRequired(only('EMRSERVERLESS'), { FLOCI_SERVICES_EMRSERVERLESS_RUNNER_MODE: 'immediate' })).toBe(false);
  });
});

describe('base URL injection', () => {
  afterEach(() => jest.restoreAllMocks());

  it('sets the AWS base URL from the picked port', () => {
    expect(shouldSetBaseUrl(AWS, {})).toBe(true);
    expect(baseUrlFor(AWS, {}, 32768)).toBe('http://localhost:32768');
  });

  it('uses https when TLS is enabled', () => {
    expect(baseUrlFor(AWS, { FLOCI_TLS_ENABLED: 'true' }, 32768)).toBe('https://localhost:32768');
  });

  it('opts out when the base URL is already set', () => {
    expect(shouldSetBaseUrl(AWS, { FLOCI_BASE_URL: 'http://custom:4500' })).toBe(false);
  });

  it('opts out when the hostname is already set', () => {
    expect(shouldSetBaseUrl(AWS, { FLOCI_HOSTNAME: 'custom.local' })).toBe(false);
  });

  it('uses the supplied runtime host and brackets bare IPv6 addresses', () => {
    expect(baseUrlFor(AWS, {}, 32768, '192.168.64.2')).toBe('http://192.168.64.2:32768');
    expect(baseUrlFor(AWS, { FLOCI_TLS_ENABLED: 'true' }, 32768, '::1')).toBe('https://[::1]:32768');
    expect(baseUrlFor(AWS, {}, 32768, '[::1]')).toBe('http://[::1]:32768');
  });

  it('injects FLOCI_BASE_URL with the Testcontainers runtime host at start', async () => {
    const envs = jest.spyOn(GenericContainer.prototype, 'withEnvironment');
    jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
    jest.spyOn(testcontainers, 'getContainerRuntimeClient').mockResolvedValue({
      info: { containerRuntime: { host: '192.168.64.2' } },
    } as never);

    await new FlociContainer().start();

    expect(envs.mock.calls[0][0].FLOCI_BASE_URL).toMatch(/^http:\/\/192\.168\.64\.2:\d+$/);
  });
});
