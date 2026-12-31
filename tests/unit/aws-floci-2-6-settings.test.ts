import * as floci from '../../src';

// The settings the Java module added for Floci AWS 2.6.0 (Java PR #600), appended to each config's constructor.

const emitted = (config: floci.ServiceConfig) => {
  const env: Record<string, string> = {};
  config.applyEnvVarsTo({ withEnv: (key, value) => { env[key] = value; }, withExposedPort: () => undefined });
  return env;
};

const env = (container: floci.FlociContainer) =>
  (container as unknown as { envVars: Record<string, string> }).envVars;

type Case = readonly [
  name: keyof typeof floci,
  originalCount: number,
  defaults: Record<string, string>,
  unsetByDefault: readonly string[],
  values: readonly unknown[],
  custom: Record<string, string>,
];

const cases: readonly Case[] = [
  ['CloudWatchMetricsConfig', 1,
    { FLOCI_SERVICES_CLOUDWATCHMETRICS_MAX_STORED_DATAPOINTS: '100000' }, [],
    [250],
    { FLOCI_SERVICES_CLOUDWATCHMETRICS_MAX_STORED_DATAPOINTS: '250' }],
  ['DynamoDbConfig', 8,
    {
      FLOCI_SERVICES_DYNAMODB_STREAM_SHARD_COUNT: '1',
      FLOCI_SERVICES_DYNAMODB_STREAM_SHARD_ROLLOVER_SECONDS: '0',
      FLOCI_SERVICES_DYNAMODB_STREAM_ITERATOR_EXPIRY_ENABLED: 'false',
      FLOCI_SERVICES_DYNAMODB_STREAM_RETENTION_ENABLED: 'false',
      FLOCI_SERVICES_DYNAMODB_STREAM_MAX_RECORDS: '1000',
      FLOCI_SERVICES_DYNAMODB_TRANSACTION_CONFLICTS_ENABLED: 'false',
      FLOCI_SERVICES_DYNAMODB_RANDOMIZE_ATTRIBUTE_ORDER: 'true',
    }, [],
    [4, 3600, true, true, 50, true, false],
    {
      FLOCI_SERVICES_DYNAMODB_STREAM_SHARD_COUNT: '4',
      FLOCI_SERVICES_DYNAMODB_STREAM_SHARD_ROLLOVER_SECONDS: '3600',
      FLOCI_SERVICES_DYNAMODB_STREAM_ITERATOR_EXPIRY_ENABLED: 'true',
      FLOCI_SERVICES_DYNAMODB_STREAM_RETENTION_ENABLED: 'true',
      FLOCI_SERVICES_DYNAMODB_STREAM_MAX_RECORDS: '50',
      FLOCI_SERVICES_DYNAMODB_TRANSACTION_CONFLICTS_ENABLED: 'true',
      FLOCI_SERVICES_DYNAMODB_RANDOMIZE_ATTRIBUTE_ORDER: 'false',
    }],
  ['EcrConfig', 10,
    { FLOCI_SERVICES_ECR_LIFECYCLE_SWEEP_ENABLED: 'true', FLOCI_SERVICES_ECR_LIFECYCLE_SWEEP_INTERVAL_SECONDS: '60' }, [],
    [false, 15],
    { FLOCI_SERVICES_ECR_LIFECYCLE_SWEEP_ENABLED: 'false', FLOCI_SERVICES_ECR_LIFECYCLE_SWEEP_INTERVAL_SECONDS: '15' }],
  ['EcsConfig', 17,
    { FLOCI_SERVICES_ECS_SHARED_TASK_NETWORK: 'false' }, [],
    [true],
    { FLOCI_SERVICES_ECS_SHARED_TASK_NETWORK: 'true' }],
  ['EksConfig', 23,
    {
      FLOCI_SERVICES_EKS_BLOCK_STORAGE_PROVISIONER_IMAGE: 'rancher/local-path-provisioner:v0.0.35',
      FLOCI_SERVICES_EKS_BLOCK_STORAGE_HELPER_IMAGE: 'rancher/mirrored-library-busybox:1.37.0',
      FLOCI_SERVICES_EKS_VPC_POD_NETWORK: 'false',
      FLOCI_SERVICES_EKS_VPC_POD_PREFIXES: '2',
    }, [],
    ['registry.internal/local-path-provisioner:v1', 'registry.internal/busybox:1', true, 4],
    {
      FLOCI_SERVICES_EKS_BLOCK_STORAGE_PROVISIONER_IMAGE: 'registry.internal/local-path-provisioner:v1',
      FLOCI_SERVICES_EKS_BLOCK_STORAGE_HELPER_IMAGE: 'registry.internal/busybox:1',
      FLOCI_SERVICES_EKS_VPC_POD_NETWORK: 'true',
      FLOCI_SERVICES_EKS_VPC_POD_PREFIXES: '4',
    }],
  ['ElastiCacheConfig', 7,
    { FLOCI_SERVICES_ELASTICACHE_SHELL_LESS_BACKEND: 'false', FLOCI_SERVICES_ELASTICACHE_SHELL_LESS_BACKEND_DBFILENAME: 'dump.rdb' }, [],
    [true, 'cache.rdb'],
    { FLOCI_SERVICES_ELASTICACHE_SHELL_LESS_BACKEND: 'true', FLOCI_SERVICES_ELASTICACHE_SHELL_LESS_BACKEND_DBFILENAME: 'cache.rdb' }],
  ['ElbV2Config', 5,
    { FLOCI_SERVICES_ELBV2_ALB_ZONE_RULE: 'aws' }, [],
    ['allow-single-zone'],
    { FLOCI_SERVICES_ELBV2_ALB_ZONE_RULE: 'allow-single-zone' }],
  ['EmrConfig', 13,
    {
      FLOCI_SERVICES_EMR_PIG_ENABLED: 'false',
      FLOCI_SERVICES_EMR_PIG_URLS:
        'https://dlcdn.apache.org/pig/pig-0.18.0/pig-0.18.0.tar.gz,https://archive.apache.org/dist/pig/pig-0.18.0/pig-0.18.0.tar.gz',
      FLOCI_SERVICES_EMR_PIG_SHA256: '6845adb936a3c3bcc71451765953cae4103e410ba2f6c5a47cc9becade0a434a',
      FLOCI_SERVICES_EMR_TRINO_ENABLED: 'false',
      FLOCI_SERVICES_EMR_TRINO_IMAGE: 'trinodb/trino:%s',
      FLOCI_SERVICES_EMR_TRINO_MEMORY_MB: '2048',
    }, [],
    [true, ['https://mirror.internal/pig.tar.gz'], 'abc123', true, 'registry.internal/trino:%s', 4096],
    {
      FLOCI_SERVICES_EMR_PIG_ENABLED: 'true',
      FLOCI_SERVICES_EMR_PIG_URLS: 'https://mirror.internal/pig.tar.gz',
      FLOCI_SERVICES_EMR_PIG_SHA256: 'abc123',
      FLOCI_SERVICES_EMR_TRINO_ENABLED: 'true',
      FLOCI_SERVICES_EMR_TRINO_IMAGE: 'registry.internal/trino:%s',
      FLOCI_SERVICES_EMR_TRINO_MEMORY_MB: '4096',
    }],
  ['FisConfig', 1,
    { FLOCI_SERVICES_FIS_INJECT_API_ANY_SERVICE: 'false' }, [],
    [true],
    { FLOCI_SERVICES_FIS_INJECT_API_ANY_SERVICE: 'true' }],
  ['GlueConfig', 3,
    { FLOCI_SERVICES_GLUE_RUNNER_MODE: 'immediate', FLOCI_SERVICES_GLUE_IMAGE: 'public.ecr.aws/glue/aws-glue-libs:5' },
    ['FLOCI_SERVICES_GLUE_DOCKER_NETWORK'],
    ['docker', 'registry.internal/glue:5', 'glue-net'],
    {
      FLOCI_SERVICES_GLUE_RUNNER_MODE: 'docker',
      FLOCI_SERVICES_GLUE_IMAGE: 'registry.internal/glue:5',
      FLOCI_SERVICES_GLUE_DOCKER_NETWORK: 'glue-net',
    }],
  ['IamConfig', 4,
    { FLOCI_SERVICES_IAM_SEED_DEPLOYER_ACCESS_KEY_ID: 'floci' },
    ['FLOCI_SERVICES_IAM_PARTNER_PERMISSION_BOUNDARIES_PATH'],
    ['AKIADEPLOYER', '/opt/floci/boundaries.json'],
    {
      FLOCI_SERVICES_IAM_SEED_DEPLOYER_ACCESS_KEY_ID: 'AKIADEPLOYER',
      FLOCI_SERVICES_IAM_PARTNER_PERMISSION_BOUNDARIES_PATH: '/opt/floci/boundaries.json',
    }],
  ['RdsConfig', 17,
    { FLOCI_SERVICES_RDS_ADVERTISE_REQUESTED_PORT: 'false', FLOCI_SERVICES_RDS_ENDPOINTS_IN_VPC: 'false' }, [],
    [true, true],
    { FLOCI_SERVICES_RDS_ADVERTISE_REQUESTED_PORT: 'true', FLOCI_SERVICES_RDS_ENDPOINTS_IN_VPC: 'true' }],
  ['S3Config', 7,
    { FLOCI_SERVICES_S3_REGION_REDIRECT: 'true' }, [],
    [false],
    { FLOCI_SERVICES_S3_REGION_REDIRECT: 'false' }],
  ['DsqlConfig', 6,
    {
      FLOCI_SERVICES_DSQL_BACKEND: 'docker',
      FLOCI_SERVICES_DSQL_EXTERNAL_PORT: '5432',
      FLOCI_SERVICES_DSQL_EXTERNAL_DATABASE: 'postgres',
      FLOCI_SERVICES_DSQL_EXTERNAL_USERNAME: 'postgres',
    },
    ['FLOCI_SERVICES_DSQL_EXTERNAL_HOST', 'FLOCI_SERVICES_DSQL_EXTERNAL_PASSWORD'],
    ['external', 'postgres.internal', 15432, 'maintenance', 'floci', 'secret'],
    {
      FLOCI_SERVICES_DSQL_BACKEND: 'external',
      FLOCI_SERVICES_DSQL_EXTERNAL_HOST: 'postgres.internal',
      FLOCI_SERVICES_DSQL_EXTERNAL_PORT: '15432',
      FLOCI_SERVICES_DSQL_EXTERNAL_DATABASE: 'maintenance',
      FLOCI_SERVICES_DSQL_EXTERNAL_USERNAME: 'floci',
      FLOCI_SERVICES_DSQL_EXTERNAL_PASSWORD: 'secret',
    }],
];

const construct = (name: keyof typeof floci, args: unknown[]) =>
  new (floci[name] as unknown as new (...args: unknown[]) => floci.ServiceConfig)(...args);

describe('AWS settings added for Floci 2.6.0', () => {
  it.each(cases)('%s emits the Java defaults and leaves unset settings out', (name, _count, defaults, unset) => {
    const env = emitted(construct(name, []));
    expect(env).toMatchObject(defaults);
    for (const key of unset) expect(env).not.toHaveProperty(key);
  });

  it.each(cases)('%s keeps its original arguments and emits each appended value', (name, count, _defaults, _unset, values, custom) => {
    const args: unknown[] = Array(count).fill(undefined);
    args.push(...values);
    expect(emitted(construct(name, args))).toMatchObject(custom);
  });

  it.each(cases)('%s emits none of the appended settings when disabled', (name, count, defaults, _unset, values, custom) => {
    const args: unknown[] = Array(count).fill(undefined);
    args.push(...values);
    args[0] = false;
    const env = emitted(construct(name, args));
    for (const key of [...Object.keys(defaults), ...Object.keys(custom)]) expect(env).not.toHaveProperty(key);
  });

  it('needs the Docker socket for DSQL only on the docker backend', () => {
    expect(new floci.DsqlConfig().requiresDockerSocket()).toBe(true);
    expect(new floci.DsqlConfig(false).requiresDockerSocket()).toBe(false);
    expect(new floci.DsqlConfig(true, true).requiresDockerSocket()).toBe(false);
    expect(new floci.DsqlConfig(true, false, 5432, 'localhost.floci.io', 'postgres:16-alpine', undefined, 'external')
      .requiresDockerSocket()).toBe(false);
  });

  it('needs the Docker socket for Glue only in docker runner mode', () => {
    expect(new floci.GlueConfig().requiresDockerSocket()).toBe(false);
    expect(new floci.GlueConfig(true, 0, 0, 'docker').requiresDockerSocket()).toBe(true);
    expect(new floci.GlueConfig(true, 0, 0, 'DOCKER').requiresDockerSocket()).toBe(true);
    expect(new floci.GlueConfig(false, 0, 0, 'docker').requiresDockerSocket()).toBe(false);
  });

  it('mounts the Docker socket for an external DSQL backend only when another service needs it', () => {
    const container = new floci.FlociContainer()
      .disableAllServices()
      .withDsqlConfig(new floci.DsqlConfig(true, false, 5432, 'localhost.floci.io', 'postgres:16-alpine', undefined, 'external'));
    expect(container.getDockerSocketMount()).toBeUndefined();
    container.withGlueConfig(new floci.GlueConfig(true, 0, 0, 'docker'));
    expect(container.getDockerSocketMount()).toBe('/var/run/docker.sock');
  });
});

describe('EmrContainersConfig', () => {
  it('emits the Java defaults and leaves the optional settings out', () => {
    expect(emitted(new floci.EmrContainersConfig())).toEqual({
      FLOCI_SERVICES_EMRCONTAINERS_ENABLED: 'true',
      FLOCI_SERVICES_EMRCONTAINERS_JOB_RUN_DURATION_SECONDS: '0',
      FLOCI_SERVICES_EMRCONTAINERS_RUNNER_MODE: 'immediate',
      FLOCI_SERVICES_EMRCONTAINERS_RECONCILE_CONTAINERS_ON_STARTUP: 'true',
    });
  });

  it('emits every configured setting', () => {
    const config = new floci.EmrContainersConfig(true, 5, 'docker', 'my-emr-network',
      'registry.internal/emr-on-eks/spark/%s', 'registry.internal/emr-on-eks/notebook-spark/%s', false);
    expect(emitted(config)).toEqual({
      FLOCI_SERVICES_EMRCONTAINERS_ENABLED: 'true',
      FLOCI_SERVICES_EMRCONTAINERS_JOB_RUN_DURATION_SECONDS: '5',
      FLOCI_SERVICES_EMRCONTAINERS_RUNNER_MODE: 'docker',
      FLOCI_SERVICES_EMRCONTAINERS_DOCKER_NETWORK: 'my-emr-network',
      FLOCI_SERVICES_EMRCONTAINERS_IMAGE_TEMPLATE: 'registry.internal/emr-on-eks/spark/%s',
      FLOCI_SERVICES_EMRCONTAINERS_GATEWAY_IMAGE_TEMPLATE: 'registry.internal/emr-on-eks/notebook-spark/%s',
      FLOCI_SERVICES_EMRCONTAINERS_RECONCILE_CONTAINERS_ON_STARTUP: 'false',
    });
  });

  it('emits only the enabled switch when disabled', () => {
    const config = new floci.EmrContainersConfig(false, 5, 'docker', 'my-emr-network', 'a', 'b', false);
    expect(emitted(config)).toEqual({ FLOCI_SERVICES_EMRCONTAINERS_ENABLED: 'false' });
  });

  it('needs the Docker socket only in docker runner mode', () => {
    expect(new floci.EmrContainersConfig().requiresDockerSocket()).toBe(false);
    expect(new floci.EmrContainersConfig(true, 0, 'docker').requiresDockerSocket()).toBe(true);
    expect(new floci.EmrContainersConfig(false, 0, 'docker').requiresDockerSocket()).toBe(false);
  });

  it('is registered on the container, replaced by withEmrContainersConfig and disabled by disableAllServices', () => {
    const container = new floci.FlociContainer();
    expect(env(container).FLOCI_SERVICES_EMRCONTAINERS_ENABLED).toBe('true');
    expect(env(container).FLOCI_SERVICES_EMRCONTAINERS_RUNNER_MODE).toBe('immediate');

    const docker = new floci.EmrContainersConfig(true, 0, 'docker', 'emr-net');
    expect(container.disableAllServices().withEmrContainersConfig(docker)).toBe(container);
    expect(container.getEmrContainersConfig()).toBe(docker);
    expect(env(container).FLOCI_SERVICES_EMRCONTAINERS_DOCKER_NETWORK).toBe('emr-net');
    expect(container.getDockerSocketMount()).toBe('/var/run/docker.sock');

    container.withEmrContainersConfig(new floci.EmrContainersConfig());
    expect(env(container)).not.toHaveProperty('FLOCI_SERVICES_EMRCONTAINERS_DOCKER_NETWORK');
    expect(env(container).FLOCI_SERVICES_EMRCONTAINERS_RUNNER_MODE).toBe('immediate');
    expect(container.getDockerSocketMount()).toBeUndefined();

    container.disableAllServices();
    expect(env(container)).toMatchObject({ FLOCI_SERVICES_EMRCONTAINERS_ENABLED: 'false' });
    expect(env(container)).not.toHaveProperty('FLOCI_SERVICES_EMRCONTAINERS_RUNNER_MODE');
  });
});

describe('Docker socket rule normalization', () => {
  const socketFor = (configure: (c: floci.FlociContainer) => floci.FlociContainer): boolean =>
    configure(new floci.FlociContainer().disableAllServices()).getDockerSocketMount() !== undefined;

  it('reads a padded, mixed-case Glue runner mode the same in the helper and the container', () => {
    const glue = new floci.GlueConfig(true, 0, 0, ' Docker ');
    expect(glue.requiresDockerSocket()).toBe(true);
    expect(socketFor(c => c.withGlueConfig(glue))).toBe(true);
  });

  it('reads a padded, mixed-case EMR Containers runner mode the same in the helper and the container', () => {
    const emr = new floci.EmrContainersConfig(true, 0, ' Docker ');
    expect(emr.requiresDockerSocket()).toBe(true);
    expect(socketFor(c => c.withEmrContainersConfig(emr))).toBe(true);
  });

  it('reads an upper-case DSQL backend the same in the helper and the container', () => {
    const dsql = new floci.DsqlConfig(true, false, 5432, 'localhost.floci.io', 'postgres:16-alpine', undefined,
      'DOCKER' as unknown as 'docker');
    expect(dsql.requiresDockerSocket()).toBe(true);
    expect(socketFor(c => c.withDsqlConfig(dsql))).toBe(true);

    const mocked = new floci.DsqlConfig(true, true, 5432, 'localhost.floci.io', 'postgres:16-alpine', undefined,
      'DOCKER' as unknown as 'docker');
    expect(mocked.requiresDockerSocket()).toBe(false);
    expect(socketFor(c => c.withDsqlConfig(mocked))).toBe(false);
  });
});

describe('LambdaConfig warm pool bound', () => {
  it('defaults WARM_POOL_MAX_TOTAL to the Java bound of 128', () => {
    expect(emitted(new floci.LambdaConfig()).FLOCI_SERVICES_LAMBDA_WARM_POOL_MAX_TOTAL).toBe('128');
  });
});
