import type { ContainerFile, FlociContainerTarget, ServiceConfig } from '../../core';

export type { FlociContainerTarget, ServiceConfig };

const PREFIX = 'FLOCI_GCP_SERVICES_';

/**
 * A GCP service of the emulator: `FLOCI_GCP_SERVICES_<token>_ENABLED` is always written, every
 * other setting only while the service is enabled.
 */
export abstract class GcpServiceConfig implements ServiceConfig {
  protected constructor(
    /** The emulator's name of the service in upper case, e.g. `SECRETMANAGER`. */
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

/** A GCP service with a mock switch (`…_MOCK`); it spawns containers only while not mocked. */
export abstract class GcpMockableServiceConfig extends GcpServiceConfig {
  protected constructor(
    token: string,
    enabled: boolean,
    readonly mock: boolean,
  ) {
    super(token, enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('MOCK', String(this.mock));
  }

  requiresDockerSocket(): boolean {
    return this.enabled && !this.mock;
  }
}

/** Compute Engine. */
export class ComputeConfig extends GcpMockableServiceConfig {
  constructor(enabled: boolean = true, mock: boolean = true,
    readonly operationDelayMs: number = 50,
    readonly regions?: readonly string[],
    readonly defaultImage: string = 'debian:12',
    readonly imageCatalogPath?: string,
    readonly dockerNetwork?: string,
    readonly instanceResourceLimits: boolean = true,
    readonly allowPrivilegedContainers: boolean = false,
    readonly reconcileContainersOnStartup: boolean = true,
    readonly launchTimeout: string = 'PT5M',
    readonly startupScriptTimeout: string = 'PT30M',
    readonly shutdownScriptTimeout: string = 'PT90S',
    readonly metadataServerEnabled: boolean = true,
    readonly metadataServerDefaultWaitTimeout: string = 'PT300S',
    readonly imageCatalog?: string) {
    super('COMPUTE', enabled, mock);
    if (imageCatalog !== undefined && imageCatalogPath !== undefined) throw new Error('Choose either imageCatalog or imageCatalogPath, not both');
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('OPERATION_DELAY_MS', String(this.operationDelayMs));
    if (this.regions !== undefined) set('REGIONS', this.regions.join(','));
    set('DEFAULT_IMAGE', this.defaultImage);
    if (this.imageCatalog !== undefined) set('IMAGE_CATALOG_PATH', '/tmp/floci-testcontainers/compute-image-catalog.json');
    else if (this.imageCatalogPath !== undefined) set('IMAGE_CATALOG_PATH', this.imageCatalogPath);
    if (this.dockerNetwork !== undefined) set('DOCKER_NETWORK', this.dockerNetwork);
    set('INSTANCE_RESOURCE_LIMITS', String(this.instanceResourceLimits));
    set('ALLOW_PRIVILEGED_CONTAINERS', String(this.allowPrivilegedContainers));
    set('RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
    set('LAUNCH_TIMEOUT', this.launchTimeout);
    set('STARTUP_SCRIPT_TIMEOUT', this.startupScriptTimeout);
    set('SHUTDOWN_SCRIPT_TIMEOUT', this.shutdownScriptTimeout);
    set('METADATA_SERVER_ENABLED', String(this.metadataServerEnabled));
    set('METADATA_SERVER_DEFAULT_WAIT_TIMEOUT', this.metadataServerDefaultWaitTimeout);
  }

  containerFiles(): readonly ContainerFile[] {
    return this.enabled && this.imageCatalog !== undefined
      ? [{ content: this.imageCatalog, target: '/tmp/floci-testcontainers/compute-image-catalog.json', envKey: 'FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH' }] : [];
  }
}

/** Cloud Storage. */
export class GcsConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true,
    readonly softDeleteSweepIntervalSeconds: number = 3600,
    readonly uploadSessionIdleTimeoutSeconds: number = 604800,
    readonly uploadSessionSweepIntervalSeconds: number = 3600) {
    super('GCS', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('SOFT_DELETE_SWEEP_INTERVAL_SECONDS', String(this.softDeleteSweepIntervalSeconds));
    set('UPLOAD_SESSION_IDLE_TIMEOUT_SECONDS', String(this.uploadSessionIdleTimeoutSeconds));
    set('UPLOAD_SESSION_SWEEP_INTERVAL_SECONDS', String(this.uploadSessionSweepIntervalSeconds));
  }
}

/** Pub/Sub. */
export class PubSubConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('PUBSUB', enabled);
  }
}

/** Firestore. */
export class FirestoreConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('FIRESTORE', enabled);
  }
}

/** Datastore. */
export class DatastoreConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('DATASTORE', enabled);
  }
}

/** IAM. */
export class IamConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true,
    readonly authorizationMode: 'disabled' | 'enforce' = 'disabled',
    readonly bootstrapAdminMember?: string) {
    super('IAM', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('AUTHORIZATION_MODE', this.authorizationMode);
    if (this.bootstrapAdminMember !== undefined) set('BOOTSTRAP_ADMIN_MEMBER', this.bootstrapAdminMember);
  }
}

/** IAM Service Account Credentials. */
export class IamCredentialsConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('IAMCREDENTIALS', enabled);
  }
}

/** Security Token Service. */
export class StsConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('STS', enabled);
  }
}

/** Secret Manager. */
export class SecretManagerConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('SECRETMANAGER', enabled);
  }
}

/** Cloud Logging. */
export class LoggingConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('LOGGING', enabled);
  }
}

/** Cloud KMS. */
export class KmsConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('KMS', enabled);
  }
}

/** Managed Service for Apache Kafka. Runs Redpanda in a sibling container unless mocked. */
export class KafkaConfig extends GcpMockableServiceConfig {
  constructor(enabled: boolean = true, mock: boolean = false,
    readonly defaultImage: string = 'redpandadata/redpanda:latest',
    readonly connectImage: string = 'apache/kafka:4.3.1',
    readonly dockerNetwork?: string) {
    super('KAFKA', enabled, mock);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_IMAGE', this.defaultImage);
    set('CONNECT_IMAGE', this.connectImage);
    if (this.dockerNetwork !== undefined) set('DOCKER_NETWORK', this.dockerNetwork);
  }
}

/** Cloud SQL. Runs PostgreSQL or MySQL in sibling containers unless mocked. */
export class CloudSqlConfig extends GcpMockableServiceConfig {
  constructor(enabled: boolean = true, mock: boolean = false,
    readonly postgres15Image: string = 'postgres:15.18-alpine',
    readonly postgres16Image: string = 'postgres:16.14-alpine',
    readonly postgres17Image: string = 'postgres:17.10-alpine',
    readonly postgres18Image: string = 'postgres:18.4-alpine',
    readonly mysql80Image: string = 'mysql:8.0.46',
    readonly mysql84Image: string = 'mysql:8.4.11',
    readonly startupTimeoutSeconds: number = 90) {
    super('CLOUDSQL', enabled, mock);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('POSTGRES15_IMAGE', this.postgres15Image);
    set('POSTGRES16_IMAGE', this.postgres16Image);
    set('POSTGRES17_IMAGE', this.postgres17Image);
    set('POSTGRES18_IMAGE', this.postgres18Image);
    set('MYSQL80_IMAGE', this.mysql80Image);
    set('MYSQL84_IMAGE', this.mysql84Image);
    set('STARTUP_TIMEOUT_SECONDS', String(this.startupTimeoutSeconds));
  }
}

/** Cloud Tasks. */
export class CloudTasksConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('CLOUDTASKS', enabled);
  }
}

/** Cloud Run. Runs services and jobs in sibling containers unless mocked. */
export class CloudRunConfig extends GcpMockableServiceConfig {
  constructor(enabled: boolean = true, mock: boolean = false,
    readonly defaultPort: number = 8080,
    readonly startupTimeout: string = 'PT240S',
    readonly requestTimeout: string = 'PT300S',
    readonly operationTimeout: string = 'PT300S',
    readonly cleanupTimeout: string = 'PT15S',
    readonly maxWorkerInstances: number = 1,
    readonly securityOpts?: readonly string[],
    readonly urlHostSuffix?: string) {
    super('CLOUDRUN', enabled, mock);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    if (this.securityOpts !== undefined) set('EXECUTION_SECURITY_OPTS', this.securityOpts.join(','));
    if (this.urlHostSuffix !== undefined) set('EXECUTION_URL_HOST_SUFFIX', this.urlHostSuffix);
    set('EXECUTION_DEFAULT_PORT', String(this.defaultPort));
    set('EXECUTION_STARTUP_TIMEOUT', this.startupTimeout);
    set('EXECUTION_REQUEST_TIMEOUT', this.requestTimeout);
    set('EXECUTION_OPERATION_TIMEOUT', this.operationTimeout);
    set('EXECUTION_CLEANUP_TIMEOUT', this.cleanupTimeout);
    set('EXECUTION_MAX_WORKER_INSTANCES', String(this.maxWorkerInstances));
  }
}

/** Cloud Functions. Control plane only: the emulator runs no function code. */
export class CloudFunctionsConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('CLOUDFUNCTIONS', enabled);
  }
}

/** Cloud Monitoring. */
export class MonitoringConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('MONITORING', enabled);
  }
}

/** Cloud Scheduler. */
export class SchedulerConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true,
    readonly invocationEnabled: boolean = true,
    readonly tickIntervalSeconds: number = 10) {
    super('SCHEDULER', enabled);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('INVOCATION_ENABLED', String(this.invocationEnabled));
    set('TICK_INTERVAL_SECONDS', String(this.tickIntervalSeconds));
  }
}

/** Eventarc. */
export class EventarcConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('EVENTARC', enabled);
  }
}

/** Kubernetes Engine. Runs k3s in a sibling container unless mocked. */
export class GkeConfig extends GcpMockableServiceConfig {
  constructor(enabled: boolean = true, mock: boolean = false,
    readonly defaultImage: string = 'rancher/k3s:latest',
    readonly apiServerBasePort: number = 6550,
    readonly apiServerPortsCount: number = 10,
    readonly keepRunningOnShutdown: boolean = false,
    readonly endpointMode: 'host' | 'container' = 'host',
    readonly dockerNetwork?: string) {
    super('GKE', enabled, mock);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('DEFAULT_IMAGE', this.defaultImage);
    set('API_SERVER_BASE_PORT', String(this.apiServerBasePort));
    set('API_SERVER_MAX_PORT', String(this.apiServerBasePort + this.apiServerPortsCount - 1));
    set('KEEP_RUNNING_ON_SHUTDOWN', String(this.keepRunningOnShutdown));
    set('ENDPOINT_MODE', this.endpointMode);
    if (this.dockerNetwork !== undefined) set('DOCKER_NETWORK', this.dockerNetwork);
  }
}

/** Service Usage. */
export class ServiceUsageConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true,
    readonly enforcementEnabled: boolean = false,
    readonly defaultEnabled: readonly string[] = ['analyticshub.googleapis.com','apptopology.googleapis.com','bigquery.googleapis.com','bigqueryconnection.googleapis.com','bigquerydatapolicy.googleapis.com','bigquerydatatransfer.googleapis.com','bigquerymigration.googleapis.com','bigqueryreservation.googleapis.com','bigquerystorage.googleapis.com','cloudapis.googleapis.com','cloudtrace.googleapis.com','dataform.googleapis.com','dataplex.googleapis.com','datastore.googleapis.com','logging.googleapis.com','monitoring.googleapis.com','servicemanagement.googleapis.com','serviceusage.googleapis.com','sql-component.googleapis.com','storage-api.googleapis.com','storage-component.googleapis.com','storage.googleapis.com','telemetry.googleapis.com']) {
    super('SERVICEUSAGE', enabled);
  }
  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    set('ENFORCEMENT_ENABLED', String(this.enforcementEnabled));
    set('DEFAULT_ENABLED', this.defaultEnabled.join(','));
  }
}

/** Resource Manager. */
export class ResourceManagerConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('RESOURCEMANAGER', enabled);
  }
}

/** Firebase Authentication (Identity Platform). */
export class FirebaseAuthConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('FIREBASEAUTH', enabled);
  }
}

/** BigQuery. Runs queries on a DuckDB sibling container unless mocked. */
export class BigQueryConfig extends GcpMockableServiceConfig {
  constructor(enabled: boolean = true, mock: boolean = false,
    readonly uploadSessionIdleTimeoutSeconds: number = 604800,
    readonly uploadSessionSweepIntervalSeconds: number = 3600,
    readonly duckUrl?: string,
    readonly duckCallbackUrl?: string,
    readonly duckDefaultImage: string = 'floci/floci-duck:latest') {
    super('BIGQUERY', enabled, mock);
  }

  protected applySettingsTo(set: (setting: string, value: string) => void): void {
    super.applySettingsTo(set);
    set('UPLOAD_SESSION_IDLE_TIMEOUT_SECONDS', String(this.uploadSessionIdleTimeoutSeconds));
    set('UPLOAD_SESSION_SWEEP_INTERVAL_SECONDS', String(this.uploadSessionSweepIntervalSeconds));
    if (this.duckUrl !== undefined) set('DUCK_URL', this.duckUrl);
    if (this.duckCallbackUrl !== undefined) set('DUCK_CALLBACK_URL', this.duckCallbackUrl);
    set('DUCK_DEFAULT_IMAGE', this.duckDefaultImage);
  }
}

/** CloudBilling service configuration. */
export class CloudBillingConfig extends GcpServiceConfig {
  constructor(enabled: boolean = true) {
    super('CLOUDBILLING', enabled);
  }
}
