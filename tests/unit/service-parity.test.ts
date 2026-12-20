import { FlociContainer, FlociAzContainer, FlociGcpContainer, FlociOciContainer, SesConfig, SesV2Config, az, gcp, oci } from '../../src';

const env = (container: object): Record<string, string> =>
  (container as { envVars: Record<string, string> }).envVars;
const written = (config: az.ServiceConfig) => {
  const values: Record<string, string> = {};
  config.applyEnvVarsTo({ withEnv: (key, value) => { values[key] = value; }, withExposedPort: () => undefined });
  return values;
};

describe('service parity', () => {
  it('uses emulator service tokens for existing AWS public classes', () => {
    const values = env(new FlociContainer());
    for (const token of ['CLOUDWATCHLOGS', 'CLOUDWATCHMETRICS', 'SECRETSMANAGER', 'TAGGING']) {
      expect(values[`FLOCI_SERVICES_${token}_ENABLED`]).toBe('true');
    }
    for (const token of ['CLOUDWATCH_LOGS', 'CLOUDWATCH_METRICS', 'SECRETS_MANAGER', 'RESOURCEGROUPSTAGGING', 'SES_V2']) {
      expect(values[`FLOCI_SERVICES_${token}_ENABLED`]).toBeUndefined();
    }
  });

  it('keeps SES and SESv2 setters synchronized because both APIs share SES', () => {
    const container = new FlociContainer().withSesV2Config(new SesV2Config(false));
    expect(env(container).FLOCI_SERVICES_SES_ENABLED).toBe('false');
    expect(container.getSesConfig().enabled).toBe(false);
    container.withSesConfig(new SesConfig());
    expect(container.getSesV2Config().enabled).toBe(true);
    expect(env(container).FLOCI_SERVICES_SES_ENABLED).toBe('true');
    expect(written(new SesV2Config(false))).toEqual({ FLOCI_SERVICES_SES_ENABLED: 'false' });
  });

  it.each([
    new FlociAzContainer(), new FlociGcpContainer(), new FlociOciContainer(),
  ])('disables every registered service and removes generated child configuration', (container) => {
    expect(container.disableAllServices()).toBe(container);
    for (const config of container.getServiceConfigs()) {
      expect(config.enabled).toBe(false);
      const keys = Object.keys(env(container)).filter(key => key.includes(`_SERVICES_${config.token}_`));
      expect(keys).toEqual([`${container instanceof FlociAzContainer ? 'FLOCI_AZ' : container instanceof FlociGcpContainer ? 'FLOCI_GCP' : 'FLOCI_OCI'}_SERVICES_${config.token}_ENABLED`]);
    }
    expect(container.getDockerSocketMount()).toBeUndefined();
  });

  it('wires all new configurations, exports and accessors', () => {
    const azContainer = new FlociAzContainer()
      .withAuthorizationConfig(new az.AuthorizationConfig(false))
      .withDeploymentsConfig(new az.DeploymentsConfig(false))
      .withManagementGroupsConfig(new az.ManagementGroupsConfig(false))
      .withResourceGraphConfig(new az.ResourceGraphConfig(false));
    expect(azContainer.getAuthorizationConfig().enabled).toBe(false);
    expect(azContainer.getDeploymentsConfig().enabled).toBe(false);
    expect(azContainer.getManagementGroupsConfig().enabled).toBe(false);
    expect(azContainer.getResourceGraphConfig().enabled).toBe(false);
    expect(new FlociGcpContainer().withCloudBillingConfig(new gcp.CloudBillingConfig(false)).getCloudBillingConfig().enabled).toBe(false);
    const ociContainer = new FlociOciContainer().withOrganizationsConfig(new oci.OrganizationsConfig(false))
      .withGovernanceRulesConfig(new oci.GovernanceRulesConfig(false))
      .withPsqlConfig(new oci.PsqlConfig(true, true, 'postgres:17', 17000, 3, 51));
    expect(ociContainer.getOrganizationsConfig().enabled).toBe(false);
    expect(ociContainer.getGovernanceRulesConfig().enabled).toBe(false);
    expect(ociContainer.getPsqlConfig().image).toBe('postgres:17');
    expect(env(ociContainer)).toMatchObject({
      FLOCI_OCI_SERVICES_PSQL_IMAGE: 'postgres:17', FLOCI_OCI_SERVICES_PSQL_BASE_PORT: '17000',
      FLOCI_OCI_SERVICES_PSQL_MAX_PORT: '17002', FLOCI_OCI_SERVICES_PSQL_READY_TIMEOUT_SECONDS: '51',
    });
  });

  it('emits non-default function and database settings with replacement cleanup and caller ownership', () => {
    const container = new FlociAzContainer().withFunctionsConfig(new az.FunctionsConfig(true, true, '/code', true, 40, 'unix:///tmp/docker.sock'));
    expect(env(container)).toMatchObject({
      FLOCI_AZ_SERVICES_FUNCTIONS_CODE_PATH: '/code', FLOCI_AZ_SERVICES_FUNCTIONS_EPHEMERAL: 'true',
      FLOCI_AZ_SERVICES_FUNCTIONS_CONTAINER_IDLE_TIMEOUT_SECONDS: '40',
      FLOCI_AZ_DOCKER_HOST_OVERRIDE: 'unix:///tmp/docker.sock', FLOCI_AZ_SERVICES_FUNCTIONS_DOCKER_HOST_OVERRIDE: 'unix:///tmp/docker.sock',
    });
    container.withEnv('FLOCI_AZ_SERVICES_FUNCTIONS_CODE_PATH', '/caller').withFunctionsConfig(new az.FunctionsConfig(false));
    expect(env(container).FLOCI_AZ_SERVICES_FUNCTIONS_CODE_PATH).toBe('/caller');
    expect(env(container).FLOCI_AZ_SERVICES_FUNCTIONS_EPHEMERAL).toBeUndefined();
    expect(env(container).FLOCI_AZ_DOCKER_HOST_OVERRIDE).toBeUndefined();
    expect(written(new az.BlobConfig(true, ['one', 'two']))).toMatchObject({ FLOCI_AZ_SERVICES_BLOB_HIERARCHICAL_NAMESPACE_ACCOUNTS: 'one,two' });
    expect(written(new az.RedisConfig(true, true, 'redis:7', 8000, 2, '64mb', true))).toMatchObject({
      FLOCI_AZ_SERVICES_REDIS_DEFAULT_IMAGE: 'redis:7', FLOCI_AZ_SERVICES_REDIS_MAX_PORT: '8001',
      FLOCI_AZ_SERVICES_REDIS_MAX_MEMORY: '64mb', FLOCI_AZ_SERVICES_REDIS_TLS_ENABLED: 'true',
    });
  });

  it('keeps child ports on siblings instead of publishing them on the emulator', () => {
    const container = new FlociOciContainer().withPsqlConfig(new oci.PsqlConfig(true, false, undefined, 18000, 2));
    expect(Array.from((container as unknown as { exposedPorts: Set<number> }).exposedPorts)).toEqual([4599]);
    const disabled = written(new oci.PsqlConfig(false));
    expect(disabled).toEqual({ FLOCI_OCI_SERVICES_PSQL_ENABLED: 'false' });
    expect(new oci.PsqlConfig().requiresDockerSocket()).toBe(true);
    expect(new oci.PsqlConfig(true, true).requiresDockerSocket()).toBe(false);
  });

  it('handles Compute mock mode and execution settings independently of Cloud Run', () => {
    const container = new FlociGcpContainer().disableAllServices()
      .withComputeConfig(new gcp.ComputeConfig(true, false, 12, ['europe-west1'], 'alpine:3', '/catalog.json', 'workers'));
    expect(container.getDockerSocketMount()).toBe('/var/run/docker.sock');
    expect(env(container)).toMatchObject({ FLOCI_GCP_SERVICES_COMPUTE_MOCK: 'false',
      FLOCI_GCP_SERVICES_COMPUTE_REGIONS: 'europe-west1', FLOCI_GCP_SERVICES_COMPUTE_DOCKER_NETWORK: 'workers',
      FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH: '/catalog.json', FLOCI_GCP_SERVICES_COMPUTE_OPERATION_DELAY_MS: '12' });
    container.withComputeConfig(new gcp.ComputeConfig(true, true));
    expect(container.getDockerSocketMount()).toBeUndefined();
    expect(env(container).FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH).toBeUndefined();
  });
});
