import { AthenaConfig, FlociContainer, az, gcp } from '../../src';
const emitted = (config: az.ServiceConfig) => {
  const env: Record<string, string> = {};
  config.applyEnvVarsTo({ withEnv: (key, value) => { env[key] = value; }, withExposedPort: () => undefined });
  return env;
};
describe('ported scalar service settings', () => {
  it.each([
    [new az.AciConfig(true, true, 7600, 7603), 'FLOCI_AZ_SERVICES_ACI_MAX_PORT', '7603'],
    [new az.AcrConfig(true, true, 'registry:3', 5200, 5203), 'FLOCI_AZ_SERVICES_ACR_DEFAULT_IMAGE', 'registry:3'],
    [new az.AksConfig(true, true, 'k3s:custom', 6500, 6502, true), 'FLOCI_AZ_SERVICES_AKS_KEEP_RUNNING_ON_SHUTDOWN', 'true'],
    [new az.ArmConfig(true, 'subscription-test'), 'FLOCI_AZ_SERVICES_ARM_DEFAULT_SUBSCRIPTION_ID', 'subscription-test'],
    [new az.ContainerAppsConfig(true, true, 'apps.example', 14), 'FLOCI_AZ_SERVICES_CONTAINER_APPS_INGRESS_TIMEOUT_SECONDS', '14'],
    [new az.EventGridConfig(true, 'eastus2', 7), 'FLOCI_AZ_SERVICES_EVENT_GRID_MAX_DELIVERY_ATTEMPTS', '7'],
    [new az.ManagedIdentityConfig(true, '/custom', false, 'token', 'secret'), 'FLOCI_AZ_SERVICES_MANAGED_IDENTITY_APP_SERVICE_ENABLED', 'false'],
    [new az.MariaDbConfig(true, true, 'mariadb:11', 72, 3307), 'FLOCI_AZ_SERVICES_MARIA_DB_IMAGE', 'mariadb:11'],
    [new az.MySqlConfig(true, true, 'mysql:9', 73, 3308), 'FLOCI_AZ_SERVICES_MYSQL_STARTUP_TIMEOUT_SECONDS', '73'],
    [new az.PostgresConfig(true, true, 'postgres:18', 74, 5435), 'FLOCI_AZ_SERVICES_POSTGRES_DEFAULT_PORT', '5435'],
    [new az.MonitorConfig(true, false, 100, 12), 'FLOCI_AZ_SERVICES_MONITOR_ACTIVITY_LOG_PAGE_SIZE', '12'],
    [new az.PolicyConfig(true, false, false), 'FLOCI_AZ_SERVICES_POLICY_ENFORCEMENT', 'false'],
    [new az.SignalRConfig(true, 'custom-key'), 'FLOCI_AZ_SERVICES_SIGNALR_ACCESS_KEY', 'custom-key'],
    [new az.VmConfig(true, true, 'alpine:3'), 'FLOCI_AZ_SERVICES_VM_DEFAULT_IMAGE', 'alpine:3'],
    [new gcp.GcsConfig(true, 1, 2, 3), 'FLOCI_GCP_SERVICES_GCS_UPLOAD_SESSION_SWEEP_INTERVAL_SECONDS', '3'],
    [new gcp.IamConfig(true, 'enforce', 'user:admin@example.com'), 'FLOCI_GCP_SERVICES_IAM_AUTHORIZATION_MODE', 'enforce'],
    [new gcp.KafkaConfig(true, true, 'redpanda:custom', 'connect:custom', 'workers'), 'FLOCI_GCP_SERVICES_KAFKA_DOCKER_NETWORK', 'workers'],
    [new gcp.SchedulerConfig(true, false, 2), 'FLOCI_GCP_SERVICES_SCHEDULER_INVOCATION_ENABLED', 'false'],
    [new gcp.ServiceUsageConfig(true, true, ['storage.googleapis.com']), 'FLOCI_GCP_SERVICES_SERVICEUSAGE_DEFAULT_ENABLED', 'storage.googleapis.com'],
    [new gcp.BigQueryConfig(true, true, 23, 24, 'http://duck:3000', 'http://callback', 'duck:custom'), 'FLOCI_GCP_SERVICES_BIGQUERY_DUCK_CALLBACK_URL', 'http://callback'],
  ] as const)('emits %s using its accepted setting key', (config, key, value) => {
    expect(emitted(config)[key]).toBe(value);
  });

  it('routes explicit Athena image requests to Duck without changing the default image', () => {
    expect(emitted(new AthenaConfig())).not.toHaveProperty('FLOCI_SERVICES_DUCK_DEFAULT_IMAGE');
    expect(emitted(new AthenaConfig(true, false, 'duck:pinned'))).toMatchObject({ FLOCI_SERVICES_DUCK_DEFAULT_IMAGE: 'duck:pinned' });
    const env = (new FlociContainer().withAthenaConfig(new AthenaConfig(true, false, 'duck:pinned')) as unknown as { envVars: Record<string, string> }).envVars;
    expect(env.FLOCI_SERVICES_DUCK_DEFAULT_IMAGE).toBe('duck:pinned');
    expect(env.FLOCI_SERVICES_ATHENA_DEFAULT_IMAGE).toBeUndefined();
  });
});
