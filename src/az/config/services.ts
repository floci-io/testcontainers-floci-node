import type { ContainerFile, FlociContainerTarget, ServiceConfig } from '../../core';

export type { FlociContainerTarget, ServiceConfig };

const PREFIX = 'FLOCI_AZ_SERVICES_';

/**
 * An Azure service of the emulator: `FLOCI_AZ_SERVICES_<token>_ENABLED` is always written, every
 * other setting only while the service is enabled.
 */
export abstract class AzServiceConfig implements ServiceConfig {
  protected constructor(
    /** The emulator's SCREAMING_SNAKE name of the service, e.g. `KEY_VAULT`. */
    readonly token: string,
    readonly enabled: boolean,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv(`${PREFIX}${this.token}_ENABLED`, String(this.enabled));
    if (this.enabled) {
      this.applySettingsTo((setting, value) => c.withEnv(`${PREFIX}${this.token}_${setting}`, value));
    }
  }

  /** Writes the settings besides `ENABLED`; called only while the service is enabled. */
  protected applySettingsTo(_set: (setting: string, value: string) => void): void {}

  containerFiles(): readonly ContainerFile[] { return []; }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  /** Whether the service, as configured, spawns sibling containers and so needs the Docker socket. */
  requiresDockerSocket(): boolean {
    return false;
  }
}

/** An Azure service with a mock switch (`…_MOCKED`); it spawns containers only while not mocked. */
export abstract class AzMockableServiceConfig extends AzServiceConfig {
  protected constructor(
    token: string,
    enabled: boolean,
    readonly mocked: boolean,
  ) {
    super(token, enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('MOCKED', String(this.mocked));
  }

  requiresDockerSocket(): boolean {
    return this.enabled && !this.mocked;
  }
}

/** Container Instances. Mocked by default. */
export class AciConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = true,
    readonly basePort: number = 7500,
    readonly maxPort: number = 7509) {
    super('ACI', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('BASE_PORT', String(this.basePort));
    set('MAX_PORT', String(this.maxPort));
  }
}

/** Container Registry. */
export class AcrConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly defaultImage: string = 'registry:2',
    readonly basePort: number = 5000,
    readonly maxPort: number = 5009) {
    super('ACR', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_IMAGE', this.defaultImage);
    set('BASE_PORT', String(this.basePort));
    set('MAX_PORT', String(this.maxPort));
  }
}

/** Kubernetes Service. */
export class AksConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly defaultImage: string = 'rancher/k3s:latest',
    readonly apiServerBasePort: number = 6443,
    readonly apiServerMaxPort: number = 6452,
    readonly keepRunningOnShutdown: boolean = false) {
    super('AKS', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_IMAGE', this.defaultImage);
    set('API_SERVER_BASE_PORT', String(this.apiServerBasePort));
    set('API_SERVER_MAX_PORT', String(this.apiServerMaxPort));
    set('KEEP_RUNNING_ON_SHUTDOWN', String(this.keepRunningOnShutdown));
  }
}

/** API Management. */
export class ApimConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('APIM', enabled);
  }
}

/** App Configuration. */
export class AppConfigConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('APP_CONFIG', enabled);
  }
}

/** Resource Manager. */
export class ArmConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly defaultSubscriptionId: string = '00000000-0000-0000-0000-000000000001') {
    super('ARM', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('DEFAULT_SUBSCRIPTION_ID', this.defaultSubscriptionId);
  }
}

/** Blob Storage. */
export class BlobConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly hierarchicalNamespaceAccounts: readonly string[] = ['devstoreaccount1']) {
    super('BLOB', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('HIERARCHICAL_NAMESPACE_ACCOUNTS', this.hierarchicalNamespaceAccounts.join(','));
  }
}

/** Container Apps. Mocked by default. */
export class ContainerAppsConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = true,
    readonly dnsSuffix: string = 'azurecontainerapps.io',
    readonly ingressTimeoutSeconds: number = 60) {
    super('CONTAINER_APPS', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DNS_SUFFIX', this.dnsSuffix);
    set('INGRESS_TIMEOUT_SECONDS', String(this.ingressTimeoutSeconds));
  }
}

/** When the emulator starts the Cosmos DB engines. */
export type CosmosEngineStartup = 'on-demand' | 'eager' | 'disabled';

/** The Cosmos DB API engines the emulator runs in sibling containers; all disabled by default. */
export interface CosmosContainerEngines {
  readonly nosql?: boolean;
  readonly table?: boolean;
  readonly mongodb?: boolean;
  readonly postgresql?: boolean;
  readonly cassandra?: boolean;
  readonly gremlin?: boolean;
}

export type CosmosEngine = 'nosql' | 'table' | 'mongodb' | 'postgresql' | 'cassandra' | 'gremlin';
export type CosmosEngineSettings = Readonly<Partial<Record<CosmosEngine, { readonly image?: string; readonly port?: number }>>>;

/**
 * Cosmos DB. The NoSQL and Table APIs run in-process; MongoDB, PostgreSQL, Cassandra and Gremlin
 * are backed by sibling containers, so the Docker socket is needed only while one of them is
 * enabled, the service is not mocked and `engineStartup` is not `disabled`.
 */
export class CosmosConfig extends AzMockableServiceConfig {
  /** The engines backed by sibling containers, as their `ENGINES_<NAME>_ENABLED` tokens. */
  static readonly CONTAINER_ENGINES = ['MONGODB', 'POSTGRESQL', 'CASSANDRA', 'GREMLIN'] as const;

  constructor(
    enabled: boolean = true,
    mocked: boolean = false,
    readonly engineStartup: CosmosEngineStartup = 'on-demand',
    readonly engines: CosmosContainerEngines = {},
    readonly defaultApi: CosmosEngine = 'nosql',
    readonly engineSettings: CosmosEngineSettings = {},
  ) {
    super('COSMOS', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('ENGINES_STARTUP', this.engineStartup);
    set('ENGINES_DEFAULT_API', this.defaultApi);
    set('ENGINES_NOSQL_ENABLED', String(this.engines.nosql ?? false));
    set('ENGINES_TABLE_ENABLED', String(this.engines.table ?? false));
    for (const [engine, settings] of Object.entries(this.engineSettings)) {
      if (settings.image !== undefined) set(`ENGINES_${engine.toUpperCase()}_IMAGE`, settings.image);
      if (settings.port !== undefined) set(`ENGINES_${engine.toUpperCase()}_PORT`, String(settings.port));
    }
    set('ENGINES_MONGODB_ENABLED', String(this.engines.mongodb ?? false));
    set('ENGINES_POSTGRESQL_ENABLED', String(this.engines.postgresql ?? false));
    set('ENGINES_CASSANDRA_ENABLED', String(this.engines.cassandra ?? false));
    set('ENGINES_GREMLIN_ENABLED', String(this.engines.gremlin ?? false));
  }

  requiresDockerSocket(): boolean {
    const e = this.engines;
    return (
      super.requiresDockerSocket() &&
      this.engineStartup !== 'disabled' &&
      Boolean(e.mongodb || e.postgresql || e.cassandra || e.gremlin)
    );
  }
}

/** Communication Services Email. */
export class EmailConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('EMAIL', enabled);
  }
}

/** Microsoft Entra ID. */
export class EntraConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly defaultTenantId: string = '00000000-0000-0000-0000-000000000002',
    readonly issuer?: string,
    readonly tokenLifetimeSeconds: number = 3599,
    readonly validateTokens: boolean = false,
    readonly validateClientCredentials: boolean = false,
    readonly validateUserCredentials: boolean = false,
    readonly signingKeyPath?: string,
    readonly seedFile?: string,
    readonly seed?: string) {
    super('ENTRA', enabled);
    if (seed !== undefined && seedFile !== undefined) throw new Error('Choose either seed or seedFile, not both');
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('DEFAULT_TENANT_ID', this.defaultTenantId);
    if (this.issuer !== undefined) set('ISSUER', this.issuer);
    set('TOKEN_LIFETIME_SECONDS', String(this.tokenLifetimeSeconds));
    set('VALIDATE_TOKENS', String(this.validateTokens));
    set('VALIDATE_CLIENT_CREDENTIALS', String(this.validateClientCredentials));
    set('VALIDATE_USER_CREDENTIALS', String(this.validateUserCredentials));
    if (this.signingKeyPath !== undefined) set('SIGNING_KEY_PATH', this.signingKeyPath);
    if (this.seed !== undefined) set('SEED_FILE', '/tmp/floci-testcontainers/entra-seed.json');
    else if (this.seedFile !== undefined) set('SEED_FILE', this.seedFile);
  }

  containerFiles(): readonly ContainerFile[] {
    return this.enabled && this.seed !== undefined
      ? [{ content: this.seed, target: '/tmp/floci-testcontainers/entra-seed.json', envKey: 'FLOCI_AZ_SERVICES_ENTRA_SEED_FILE' }] : [];
  }
}

/** Event Grid. */
export class EventGridConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly defaultRegion?: string,
    readonly maxDeliveryAttempts: number = 30) {
    super('EVENT_GRID', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    if (this.defaultRegion !== undefined) set('DEFAULT_REGION', this.defaultRegion);
    set('MAX_DELIVERY_ATTEMPTS', String(this.maxDeliveryAttempts));
  }
}

/** Event Hubs. */
export class EventHubConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly defaultNamespace: string = 'emulatorNs1',
    readonly entities: string = 'eh1:4',
    readonly amqpPort: number = 5672,
    readonly amqpTlsPort: number = 5671,
    readonly kafkaEnabled: boolean = false,
    readonly kafkaPort: number = 9093,
    readonly artemisImage: string = 'apache/artemis:2.57.0',
    readonly redpandaImage: string = 'redpandadata/redpanda:latest',
    readonly consumerGroups: string = '$Default,my-consumer-group') {
    super('EVENT_HUB', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_NAMESPACE', this.defaultNamespace);
    set('ENTITIES', this.entities);
    set('AMQP_PORT', String(this.amqpPort));
    set('AMQP_TLS_PORT', String(this.amqpTlsPort));
    set('KAFKA_ENABLED', String(this.kafkaEnabled));
    set('KAFKA_PORT', String(this.kafkaPort));
    set('ARTEMIS_IMAGE', this.artemisImage);
    set('REDPANDA_IMAGE', this.redpandaImage);
    set('CONSUMER_GROUPS', this.consumerGroups);
  }
}

/** Functions. */
export class FunctionsConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly codePath?: string,
    readonly ephemeral: boolean = false,
    readonly containerIdleTimeoutSeconds: number = 300,
    readonly dockerHostOverride?: string) {
    super('FUNCTIONS', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    if (this.codePath !== undefined) set('CODE_PATH', this.codePath);
    set('EPHEMERAL', String(this.ephemeral));
    set('CONTAINER_IDLE_TIMEOUT_SECONDS', String(this.containerIdleTimeoutSeconds));
  }

  applyEnvVarsTo(c: FlociContainerTarget): void {
    super.applyEnvVarsTo(c);
    if (this.enabled && this.dockerHostOverride !== undefined) {
      c.withEnv('FLOCI_AZ_DOCKER_HOST_OVERRIDE', this.dockerHostOverride);
    }
  }

}

/** Microsoft Graph. */
export class GraphConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('GRAPH', enabled);
  }
}

/** Key Vault. */
export class KeyVaultConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('KEY_VAULT', enabled);
  }
}

/** Managed Identity. */
export class ManagedIdentityConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly systemAssignedScope?: string,
    readonly appServiceEnabled: boolean = true,
    readonly appServicePath: string = 'msi/token',
    readonly appServiceHeaderSecret: string = 'floci-az-msi-secret') {
    super('MANAGED_IDENTITY', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    if (this.systemAssignedScope !== undefined) set('SYSTEM_ASSIGNED_SCOPE', this.systemAssignedScope);
    set('APP_SERVICE_ENABLED', String(this.appServiceEnabled));
    set('APP_SERVICE_PATH', this.appServicePath);
    set('APP_SERVICE_HEADER_SECRET', this.appServiceHeaderSecret);
  }
}

/** Database for MariaDB. */
export class MariaDbConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly image: string = 'mariadb:10.11',
    readonly startupTimeoutSeconds: number = 60,
    readonly defaultPort: number = 0) {
    super('MARIA_DB', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('IMAGE', this.image);
    set('STARTUP_TIMEOUT_SECONDS', String(this.startupTimeoutSeconds));
    set('DEFAULT_PORT', String(this.defaultPort));
  }
}

/** Monitor. */
export class MonitorConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly activityLogEnabled: boolean = true,
    readonly activityLogCapacity: number = 10000,
    readonly activityLogPageSize: number = 1000) {
    super('MONITOR', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('ACTIVITY_LOG_ENABLED', String(this.activityLogEnabled));
    set('ACTIVITY_LOG_CAPACITY', String(this.activityLogCapacity));
    set('ACTIVITY_LOG_PAGE_SIZE', String(this.activityLogPageSize));
  }
}

/** Database for MySQL. */
export class MySqlConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly image: string = 'mysql:8.0',
    readonly startupTimeoutSeconds: number = 60,
    readonly defaultPort: number = 0) {
    super('MYSQL', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('IMAGE', this.image);
    set('STARTUP_TIMEOUT_SECONDS', String(this.startupTimeoutSeconds));
    set('DEFAULT_PORT', String(this.defaultPort));
  }
}

/** Virtual networks. */
export class NetworkConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('NETWORK', enabled);
  }
}

/** Policy. */
export class PolicyConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly enforcement: boolean = true,
    readonly insights: boolean = true) {
    super('POLICY', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('ENFORCEMENT', String(this.enforcement));
    set('INSIGHTS', String(this.insights));
  }
}

/** Database for PostgreSQL. */
export class PostgresConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly image: string = 'postgres:17-alpine',
    readonly startupTimeoutSeconds: number = 60,
    readonly defaultPort: number = 0) {
    super('POSTGRES', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('IMAGE', this.image);
    set('STARTUP_TIMEOUT_SECONDS', String(this.startupTimeoutSeconds));
    set('DEFAULT_PORT', String(this.defaultPort));
  }
}

/** Queue Storage. */
export class QueueConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('QUEUE', enabled);
  }
}

/** Cache for Redis. */
export class RedisConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = false,
    readonly defaultImage: string = 'valkey/valkey:8-alpine',
    readonly basePort: number = 6379,
    readonly portsCount: number = 10,
    readonly maxMemory: string = '256mb',
    readonly tlsEnabled: boolean = false) {
    super('REDIS', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_IMAGE', this.defaultImage);
    set('BASE_PORT', String(this.basePort));
    set('MAX_PORT', String(this.basePort + this.portsCount - 1));
    set('MAX_MEMORY', this.maxMemory);
    set('TLS_ENABLED', String(this.tlsEnabled));
  }
}

/** Service Bus. Mocked by default. */
export class ServiceBusConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = true,
    readonly startOnBoot: boolean = false,
    readonly topologyFile?: string,
    readonly amqpPort: number = 5673,
    readonly amqpTlsPort: number = 5674,
    readonly artemisImage: string = 'apache/artemis:2.57.0',
    readonly maxDeliveryCount: number = 10,
    readonly lockDurationSeconds: number = 60,
    readonly topology?: string) {
    super('SERVICE_BUS', enabled, mocked);
    if (topology !== undefined && topologyFile !== undefined) throw new Error('Choose either topology or topologyFile, not both');
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('START_ON_BOOT', String(this.startOnBoot));
    if (this.topology !== undefined) set('TOPOLOGY_FILE', '/tmp/floci-testcontainers/servicebus-topology.json');
    else if (this.topologyFile !== undefined) set('TOPOLOGY_FILE', this.topologyFile);
    set('AMQP_PORT', String(this.amqpPort));
    set('AMQP_TLS_PORT', String(this.amqpTlsPort));
    set('ARTEMIS_IMAGE', this.artemisImage);
    set('MAX_DELIVERY_COUNT', String(this.maxDeliveryCount));
    set('LOCK_DURATION_SECONDS', String(this.lockDurationSeconds));
  }

  containerFiles(): readonly ContainerFile[] {
    return this.enabled && this.topology !== undefined
      ? [{ content: this.topology, target: '/tmp/floci-testcontainers/servicebus-topology.json', envKey: 'FLOCI_AZ_SERVICES_SERVICE_BUS_TOPOLOGY_FILE' }] : [];
  }
}

/** SignalR Service. */
export class SignalRConfig extends AzServiceConfig {
  constructor(enabled: boolean = true,
    readonly accessKey: string = 'bG9jYWwtc2lnbmFsci1kZXZlbG9wbWVudC1rZXk=') {
    super('SIGNALR', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('ACCESS_KEY', this.accessKey);
  }
}

/** Where Azure SQL databases live: nowhere (control plane only), a SQL Server sibling container, or an external server. */
export type SqlDataPlaneProvider = 'none' | 'managed' | 'external';

/**
 * Azure SQL Database. It runs SQL Server in sibling containers, and so needs the Docker socket,
 * only while the effective data plane provider is `managed`: the configured `dataPlaneProvider`,
 * or `managed` when it is unset and the SQL Server EULA is accepted (`acceptEula` is `Y`).
 */
export class SqlConfig extends AzServiceConfig {
  constructor(
    enabled: boolean = true,
    readonly dataPlaneProvider?: SqlDataPlaneProvider,
    readonly acceptEula: string = 'N',
    readonly image: string = 'mcr.microsoft.com/mssql/server:2025-latest',
    readonly saPassword: string = 'FlociAz_Strong123!',
    readonly startupTimeoutSeconds: number = 60,
    readonly defaultPort: number = 0,
  ) {
    super('SQL', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('ACCEPT_EULA', this.acceptEula);
    set('IMAGE', this.image);
    set('SA_PASSWORD', this.saPassword);
    set('STARTUP_TIMEOUT_SECONDS', String(this.startupTimeoutSeconds));
    set('DEFAULT_PORT', String(this.defaultPort));
    if (this.dataPlaneProvider) {
      set('DATA_PLANE_PROVIDER', this.dataPlaneProvider);
    }
  }

  /** The provider the emulator ends up using. */
  getEffectiveDataPlaneProvider(): SqlDataPlaneProvider {
    return this.dataPlaneProvider ?? (this.acceptEula.toUpperCase() === 'Y' ? 'managed' : 'none');
  }

  requiresDockerSocket(): boolean {
    return this.enabled && this.getEffectiveDataPlaneProvider() === 'managed';
  }
}

/** Table Storage. */
export class TableConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('TABLE', enabled);
  }
}

/** Virtual Machines. Mocked by default. */
export class VmConfig extends AzMockableServiceConfig {
  constructor(enabled: boolean = true, mocked: boolean = true,
    readonly defaultImage: string = 'ubuntu:22.04') {
    super('VM', enabled, mocked);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_IMAGE', this.defaultImage);
  }
}

/** Authorization service configuration. */
export class AuthorizationConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('AUTHORIZATION', enabled);
  }
}

/** Deployments service configuration. */
export class DeploymentsConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('DEPLOYMENTS', enabled);
  }
}

/** ManagementGroups service configuration. */
export class ManagementGroupsConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('MANAGEMENT_GROUPS', enabled);
  }
}

/** ResourceGraph service configuration. */
export class ResourceGraphConfig extends AzServiceConfig {
  constructor(enabled: boolean = true) {
    super('RESOURCE_GRAPH', enabled);
  }
}
