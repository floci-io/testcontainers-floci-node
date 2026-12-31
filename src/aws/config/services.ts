import type { ContainerFile, FlociContainerTarget, ServiceConfig } from '../../core';
import { normalizeMode } from './modes';

export type { FlociContainerTarget, ServiceConfig };

function range(start: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => start + i);
}

export class AcmConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly validationWaitSeconds: number = 0,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ACM_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_ACM_VALIDATION_WAIT_SECONDS', String(this.validationWaitSeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class ApiGatewayConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly vtlMaxLoops: number = 10000,
    readonly vtlMaxOutputChars: number = 1048576,
    readonly vtlTimeoutMillis: number = 5000
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_APIGATEWAY_VTL_MAX_LOOPS', String(this.vtlMaxLoops));
      c.withEnv('FLOCI_SERVICES_APIGATEWAY_VTL_MAX_OUTPUT_CHARS', String(this.vtlMaxOutputChars));
      c.withEnv('FLOCI_SERVICES_APIGATEWAY_VTL_TIMEOUT_MILLIS', String(this.vtlTimeoutMillis));
    }
    c.withEnv('FLOCI_SERVICES_APIGATEWAY_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class ApiGatewayV2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APIGATEWAYV2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class AppConfigConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APPCONFIG_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class AppConfigDataConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APPCONFIGDATA_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class AthenaConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage?: string,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ATHENA_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_ATHENA_MOCK', String(this.mock));
    if (this.enabled && this.defaultImage !== undefined) c.withEnv('FLOCI_SERVICES_DUCK_DEFAULT_IMAGE', this.defaultImage);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class BedrockRuntimeConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly backend: string = "stub",
    readonly proxyUrl?: string,
    readonly proxyApiKey?: string,
    readonly proxyDefaultModel?: string,
    readonly proxyModelMapping?: string,
    readonly proxyPassthrough: boolean = false,
    readonly proxyRequestTimeoutSeconds: number = 60,
    readonly proxyErrorBodyTimeoutMillis: number = 1000
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_BACKEND', this.backend);
      if (this.proxyUrl !== undefined) c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_URL', this.proxyUrl);
      if (this.proxyApiKey !== undefined) c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_API_KEY', this.proxyApiKey);
      if (this.proxyDefaultModel !== undefined) c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_DEFAULT_MODEL', this.proxyDefaultModel);
      if (this.proxyModelMapping !== undefined) c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_MODEL_MAPPING', this.proxyModelMapping);
      c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_PASSTHROUGH', String(this.proxyPassthrough));
      c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_REQUEST_TIMEOUT_SECONDS', String(this.proxyRequestTimeoutSeconds));
      c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_PROXY_ERROR_BODY_TIMEOUT_MILLIS', String(this.proxyErrorBodyTimeoutMillis));
    }
    c.withEnv('FLOCI_SERVICES_BEDROCK_RUNTIME_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CloudFormationConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly deletedStackRetentionSeconds: number = 30,
    readonly allowStubLambdaCode: boolean = false,
    readonly allowStubUnsupportedResourceTypes: boolean = true
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_CLOUDFORMATION_DELETED_STACK_RETENTION_SECONDS', String(this.deletedStackRetentionSeconds));
      c.withEnv('FLOCI_SERVICES_CLOUDFORMATION_ALLOW_STUB_LAMBDA_CODE', String(this.allowStubLambdaCode));
      c.withEnv('FLOCI_SERVICES_CLOUDFORMATION_ALLOW_STUB_UNSUPPORTED_RESOURCE_TYPES', String(this.allowStubUnsupportedResourceTypes));
    }
    c.withEnv('FLOCI_SERVICES_CLOUDFORMATION_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CloudWatchLogsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly maxEventsPerQuery: number = 10000,
    readonly queryCompletionDelayMs: number = 0,
    readonly maxStoredEvents: number = 20000
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_CLOUDWATCHLOGS_QUERY_COMPLETION_DELAY_MS', String(this.queryCompletionDelayMs));
      c.withEnv('FLOCI_SERVICES_CLOUDWATCHLOGS_MAX_STORED_EVENTS', String(this.maxStoredEvents));
    }
    c.withEnv('FLOCI_SERVICES_CLOUDWATCHLOGS_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_CLOUDWATCHLOGS_MAX_EVENTS_PER_QUERY', String(this.maxEventsPerQuery));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CloudWatchMetricsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly maxStoredDatapoints: number = 100000
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CLOUDWATCHMETRICS_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_CLOUDWATCHMETRICS_MAX_STORED_DATAPOINTS', String(this.maxStoredDatapoints));
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CodeBuildConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_CODEBUILD_DOCKER_NETWORK', this.dockerNetwork);
    }
    c.withEnv('FLOCI_SERVICES_CODEBUILD_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CodeDeployConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CODEDEPLOY_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CognitoConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly enforceTokenValidityLimits: boolean = true,
    readonly googleIssuer: string = "https://accounts.google.com"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_COGNITO_ENFORCE_TOKEN_VALIDITY_LIMITS', String(this.enforceTokenValidityLimits));
      c.withEnv('FLOCI_SERVICES_COGNITO_GOOGLE_ISSUER', this.googleIssuer);
    }
    c.withEnv('FLOCI_SERVICES_COGNITO_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class DynamoDbConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly vectorIndexAllocationSeconds: number = 4,
    readonly vectorIndexBackfillSeconds: number = 10,
    readonly backend: string = "native",
    readonly localEndpoint?: string,
    readonly localConnectTimeoutSeconds: number = 2,
    readonly localRequestTimeoutSeconds: number = 10,
    readonly latestRestorableLagSeconds: number = 300,
    readonly streamShardCount: number = 1,
    readonly streamShardRolloverSeconds: number = 0,
    readonly streamIteratorExpiryEnabled: boolean = false,
    readonly streamRetentionEnabled: boolean = false,
    readonly streamMaxRecords: number = 1000,
    readonly transactionConflictsEnabled: boolean = false,
    readonly randomizeAttributeOrder: boolean = true
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_DYNAMODB_VECTOR_INDEX_ALLOCATION_SECONDS', String(this.vectorIndexAllocationSeconds));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_VECTOR_INDEX_BACKFILL_SECONDS', String(this.vectorIndexBackfillSeconds));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_BACKEND', this.backend);
      if (this.localEndpoint !== undefined) c.withEnv('FLOCI_SERVICES_DYNAMODB_LOCAL_ENDPOINT', this.localEndpoint);
      c.withEnv('FLOCI_SERVICES_DYNAMODB_LOCAL_CONNECT_TIMEOUT_SECONDS', String(this.localConnectTimeoutSeconds));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_LOCAL_REQUEST_TIMEOUT_SECONDS', String(this.localRequestTimeoutSeconds));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_LATEST_RESTORABLE_LAG_SECONDS', String(this.latestRestorableLagSeconds));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_STREAM_SHARD_COUNT', String(this.streamShardCount));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_STREAM_SHARD_ROLLOVER_SECONDS', String(this.streamShardRolloverSeconds));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_STREAM_ITERATOR_EXPIRY_ENABLED', String(this.streamIteratorExpiryEnabled));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_STREAM_RETENTION_ENABLED', String(this.streamRetentionEnabled));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_STREAM_MAX_RECORDS', String(this.streamMaxRecords));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_TRANSACTION_CONFLICTS_ENABLED', String(this.transactionConflictsEnabled));
      c.withEnv('FLOCI_SERVICES_DYNAMODB_RANDOMIZE_ATTRIBUTE_ORDER', String(this.randomizeAttributeOrder));
    }
    c.withEnv('FLOCI_SERVICES_DYNAMODB_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class Ec2Config implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly imdsPort: number = 9169,
    readonly sshPortRangeStart: number = 2200,
    readonly sshPortRangeEnd: number = 2299,
    readonly publishSecurityGroupPorts: boolean = true,
    readonly appPortRangeStart: number = 30000,
    readonly maxPublishedPortsPerInstance: number = 20,
    readonly socatImage: string = "alpine/socat",
    readonly awsFaithfulPrivateIp: boolean = false,
    readonly containerIpsRoutable?: boolean,
    readonly imageCatalogFile?: string,
    readonly reconcileContainersOnStartup: boolean = true,
    readonly volumeBlockDevices: boolean = true,
    readonly volumeHelperImage: string = "alpine:3.21",
    readonly instanceResourceLimits: boolean = true,
    readonly vpcNetworksEnabled: boolean = true,
    readonly vpcNetworksFallbackPool: string = "10.240.0.0/12",
    readonly vpcNetworksFallbackPrefixLength: number = 16,
    readonly vpcNetworksReconcileOnStartup: boolean = true,
    readonly vpcNetworksDriver: string = "bridge",
    readonly managedPrefixListCatalogPath?: string,
    readonly enforceVcpuQuotas: boolean = false,
    readonly publicIpFromServiceNetwork: boolean = false,
    readonly mockPublicAddress?: string,
    readonly appPortsCount: number = 10,
    readonly mockPublicAddresses: 'none' | 'documentation' | 'fixed' = 'none',
    readonly autoScalingEnabled: boolean = enabled,
    readonly imageCatalog?: string
  ) {
    if (imageCatalog !== undefined && imageCatalogFile !== undefined) throw new Error('Choose either imageCatalog or imageCatalogFile, not both');
  }

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_EC2_APP_PORT_RANGE_END', String(this.appPortRangeStart + this.appPortsCount - 1));
      c.withEnv('FLOCI_SERVICES_EC2_MOCK_PUBLIC_ADDRESSES', this.mockPublicAddresses);
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_EC2_SSH_PORT_RANGE_START', String(this.sshPortRangeStart));
      c.withEnv('FLOCI_SERVICES_EC2_SSH_PORT_RANGE_END', String(this.sshPortRangeEnd));
      c.withEnv('FLOCI_SERVICES_EC2_PUBLISH_SECURITY_GROUP_PORTS', String(this.publishSecurityGroupPorts));
      c.withEnv('FLOCI_SERVICES_EC2_APP_PORT_RANGE_START', String(this.appPortRangeStart));
      c.withEnv('FLOCI_SERVICES_EC2_MAX_PUBLISHED_PORTS_PER_INSTANCE', String(this.maxPublishedPortsPerInstance));
      c.withEnv('FLOCI_SERVICES_EC2_SOCAT_IMAGE', this.socatImage);
      c.withEnv('FLOCI_SERVICES_EC2_AWS_FAITHFUL_PRIVATE_IP', String(this.awsFaithfulPrivateIp));
      if (this.containerIpsRoutable !== undefined) c.withEnv('FLOCI_SERVICES_EC2_CONTAINER_IPS_ROUTABLE', String(this.containerIpsRoutable));
      if (this.imageCatalogFile !== undefined) c.withEnv('FLOCI_SERVICES_EC2_IMAGE_CATALOG_PATH', this.imageCatalogFile);
      c.withEnv('FLOCI_SERVICES_EC2_RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
      c.withEnv('FLOCI_SERVICES_EC2_VOLUME_BLOCK_DEVICES', String(this.volumeBlockDevices));
      c.withEnv('FLOCI_SERVICES_EC2_VOLUME_HELPER_IMAGE', this.volumeHelperImage);
      c.withEnv('FLOCI_SERVICES_EC2_INSTANCE_RESOURCE_LIMITS', String(this.instanceResourceLimits));
      c.withEnv('FLOCI_SERVICES_EC2_VPC_NETWORKS_ENABLED', String(this.vpcNetworksEnabled));
      c.withEnv('FLOCI_SERVICES_EC2_VPC_NETWORKS_FALLBACK_POOL', this.vpcNetworksFallbackPool);
      c.withEnv('FLOCI_SERVICES_EC2_VPC_NETWORKS_FALLBACK_PREFIX_LENGTH', String(this.vpcNetworksFallbackPrefixLength));
      c.withEnv('FLOCI_SERVICES_EC2_VPC_NETWORKS_RECONCILE_ON_STARTUP', String(this.vpcNetworksReconcileOnStartup));
      c.withEnv('FLOCI_SERVICES_EC2_VPC_NETWORKS_DRIVER', this.vpcNetworksDriver);
      if (this.managedPrefixListCatalogPath !== undefined) c.withEnv('FLOCI_SERVICES_EC2_MANAGED_PREFIX_LIST_CATALOG_PATH', this.managedPrefixListCatalogPath);
      c.withEnv('FLOCI_SERVICES_EC2_ENFORCE_VCPU_QUOTAS', String(this.enforceVcpuQuotas));
      c.withEnv('FLOCI_SERVICES_EC2_PUBLIC_IP_FROM_SERVICE_NETWORK', String(this.publicIpFromServiceNetwork));
      if (this.mockPublicAddress !== undefined) c.withEnv('FLOCI_SERVICES_EC2_MOCK_PUBLIC_ADDRESS', this.mockPublicAddress);
    }
    c.withEnv('FLOCI_SERVICES_EC2_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_AUTOSCALING_ENABLED', String(this.autoScalingEnabled));
    if (this.enabled && this.imageCatalog !== undefined) c.withEnv('FLOCI_SERVICES_EC2_IMAGE_CATALOG_PATH', '/tmp/floci-testcontainers/ec2-image-catalog.json');
    c.withEnv('FLOCI_SERVICES_EC2_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_EC2_IMDS_PORT', String(this.imdsPort));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withExposedPort(this.imdsPort);
      if (this.publishSecurityGroupPorts) for (const port of range(this.appPortRangeStart, this.appPortsCount)) c.withExposedPort(port);
    }
  }
  containerFiles(): readonly ContainerFile[] {
    return this.enabled && this.imageCatalog !== undefined
      ? [{ content: this.imageCatalog, target: '/tmp/floci-testcontainers/ec2-image-catalog.json', envKey: 'FLOCI_SERVICES_EC2_IMAGE_CATALOG_PATH' }] : [];
  }

}

export class EcrConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly registryImage: string = 'registry:2',
    readonly registryBasePort: number = 5100,
    readonly registryPortCount: number = 100,
    readonly registryContainerName: string = "floci-ecr-registry",
    readonly tlsEnabled: boolean = false,
    readonly uriStyle: string = "hostname",
    readonly dockerNetwork?: string,
    readonly tlsUri: boolean = false,
    readonly preferLocalImages: boolean = true,
    readonly lifecycleSweepEnabled: boolean = true,
    readonly lifecycleSweepIntervalSeconds: number = 60
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ECR_KEEP_RUNNING_ON_SHUTDOWN', 'false');
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ECR_REGISTRY_MAX_PORT', String(this.registryBasePort + this.registryPortCount - 1));
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ECR_REGISTRY_CONTAINER_NAME', this.registryContainerName);
      c.withEnv('FLOCI_SERVICES_ECR_TLS_ENABLED', String(this.tlsEnabled));
      c.withEnv('FLOCI_SERVICES_ECR_URI_STYLE', this.uriStyle);
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_ECR_DOCKER_NETWORK', this.dockerNetwork);
      c.withEnv('FLOCI_SERVICES_ECR_TLS_URI', String(this.tlsUri));
      c.withEnv('FLOCI_SERVICES_ECR_PREFER_LOCAL_IMAGES', String(this.preferLocalImages));
      c.withEnv('FLOCI_SERVICES_ECR_LIFECYCLE_SWEEP_ENABLED', String(this.lifecycleSweepEnabled));
      c.withEnv('FLOCI_SERVICES_ECR_LIFECYCLE_SWEEP_INTERVAL_SECONDS', String(this.lifecycleSweepIntervalSeconds));
    }
    c.withEnv('FLOCI_SERVICES_ECR_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_ECR_REGISTRY_IMAGE', this.registryImage);
    c.withEnv('FLOCI_SERVICES_ECR_REGISTRY_BASE_PORT', String(this.registryBasePort));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of range(this.registryBasePort, this.registryPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class EcsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly dockerNetwork?: string,
    readonly defaultMemoryMb: number = 512,
    readonly defaultCpuUnits: number = 256,
    readonly publishAwsvpcPortsToHost: boolean = false,
    readonly hostVolumeRoots?: readonly string[],
    readonly allowUnsafeHostVolumes: boolean = false,
    readonly reconcileContainersOnStartup: boolean = true,
    readonly imagePullBehavior: string = "default",
    readonly taskRoleCredentialsEnabled: boolean = false,
    readonly taskRoleCredentialsTtlSeconds: number = 21600,
    readonly taskRoleCredentialsPort: number = 51679,
    readonly taskRoleCredentialsProxyImage: string = "floci/network-helper:local",
    readonly dynamicAwsvpcHostPorts: boolean = false,
    readonly hostPortBindAddress: string = "127.0.0.1",
    readonly allowPrivilegedContainers: boolean = false,
    readonly sharedTaskNetwork: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_ECS_DOCKER_NETWORK', this.dockerNetwork);
      c.withEnv('FLOCI_SERVICES_ECS_DEFAULT_MEMORY_MB', String(this.defaultMemoryMb));
      c.withEnv('FLOCI_SERVICES_ECS_DEFAULT_CPU_UNITS', String(this.defaultCpuUnits));
      c.withEnv('FLOCI_SERVICES_ECS_PUBLISH_AWSVPC_PORTS_TO_HOST', String(this.publishAwsvpcPortsToHost));
      if (this.hostVolumeRoots !== undefined) c.withEnv('FLOCI_SERVICES_ECS_HOST_VOLUME_ROOTS', this.hostVolumeRoots.join(','));
      c.withEnv('FLOCI_SERVICES_ECS_ALLOW_UNSAFE_HOST_VOLUMES', String(this.allowUnsafeHostVolumes));
      c.withEnv('FLOCI_SERVICES_ECS_RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
      c.withEnv('FLOCI_SERVICES_ECS_IMAGE_PULL_BEHAVIOR', this.imagePullBehavior);
      c.withEnv('FLOCI_SERVICES_ECS_TASK_ROLE_CREDENTIALS_ENABLED', String(this.taskRoleCredentialsEnabled));
      c.withEnv('FLOCI_SERVICES_ECS_TASK_ROLE_CREDENTIALS_TTL_SECONDS', String(this.taskRoleCredentialsTtlSeconds));
      c.withEnv('FLOCI_SERVICES_ECS_TASK_ROLE_CREDENTIALS_PORT', String(this.taskRoleCredentialsPort));
      c.withEnv('FLOCI_SERVICES_ECS_TASK_ROLE_CREDENTIALS_PROXY_IMAGE', this.taskRoleCredentialsProxyImage);
      c.withEnv('FLOCI_SERVICES_ECS_DYNAMIC_AWSVPC_HOST_PORTS', String(this.dynamicAwsvpcHostPorts));
      c.withEnv('FLOCI_SERVICES_ECS_HOST_PORT_BIND_ADDRESS', this.hostPortBindAddress);
      c.withEnv('FLOCI_SERVICES_ECS_ALLOW_PRIVILEGED_CONTAINERS', String(this.allowPrivilegedContainers));
      c.withEnv('FLOCI_SERVICES_ECS_SHARED_TASK_NETWORK', String(this.sharedTaskNetwork));
    }
    c.withEnv('FLOCI_SERVICES_ECS_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_ECS_MOCK', String(this.mock));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class EksConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly provider: string = 'k3s',
    readonly defaultImage: string = 'rancher/k3s:latest',
    readonly apiServerBasePort: number = 6500,
    readonly apiServerPortCount: number = 100,
    readonly dockerNetwork?: string,
    readonly endpointMode: string = "host",
    readonly iamAuthWebhook: boolean = true,
    readonly ecrRegistryMirror: boolean = true,
    readonly disableCni: boolean = false,
    readonly defaultStorageClass: boolean = false,
    readonly maxMemoryMib: number = 0,
    readonly maxVcpus: number = 0,
    readonly imageTemplate?: string,
    readonly imds: boolean = false,
    readonly imdsPodNetwork: boolean = false,
    readonly irsaSigningKey: boolean = true,
    readonly podIdentityWebhook: boolean = true,
    readonly embeddedDns: boolean = true,
    readonly vpcRouteProgramming: boolean = true,
    readonly nodeInstanceType?: string,
    readonly endpointHost?: string,
    readonly blockStorageProvisionerImage: string = 'rancher/local-path-provisioner:v0.0.35',
    readonly blockStorageHelperImage: string = 'rancher/mirrored-library-busybox:1.37.0',
    readonly vpcPodNetwork: boolean = false,
    readonly vpcPodPrefixes: number = 2
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_EKS_API_SERVER_MAX_PORT', String(this.apiServerBasePort + this.apiServerPortCount - 1));
    }
    if (this.enabled) {
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_EKS_DOCKER_NETWORK', this.dockerNetwork);
      c.withEnv('FLOCI_SERVICES_EKS_ENDPOINT_MODE', this.endpointMode);
      c.withEnv('FLOCI_SERVICES_EKS_IAM_AUTH_WEBHOOK', String(this.iamAuthWebhook));
      c.withEnv('FLOCI_SERVICES_EKS_ECR_REGISTRY_MIRROR', String(this.ecrRegistryMirror));
      c.withEnv('FLOCI_SERVICES_EKS_DISABLE_CNI', String(this.disableCni));
      c.withEnv('FLOCI_SERVICES_EKS_DEFAULT_STORAGE_CLASS', String(this.defaultStorageClass));
      c.withEnv('FLOCI_SERVICES_EKS_MAX_MEMORY_MIB', String(this.maxMemoryMib));
      c.withEnv('FLOCI_SERVICES_EKS_MAX_VCPUS', String(this.maxVcpus));
      if (this.imageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EKS_IMAGE_TEMPLATE', this.imageTemplate);
      c.withEnv('FLOCI_SERVICES_EKS_IMDS', String(this.imds));
      c.withEnv('FLOCI_SERVICES_EKS_IMDS_POD_NETWORK', String(this.imdsPodNetwork));
      c.withEnv('FLOCI_SERVICES_EKS_IRSA_SIGNING_KEY', String(this.irsaSigningKey));
      c.withEnv('FLOCI_SERVICES_EKS_POD_IDENTITY_WEBHOOK', String(this.podIdentityWebhook));
      c.withEnv('FLOCI_SERVICES_EKS_EMBEDDED_DNS', String(this.embeddedDns));
      c.withEnv('FLOCI_SERVICES_EKS_VPC_ROUTE_PROGRAMMING', String(this.vpcRouteProgramming));
      if (this.nodeInstanceType !== undefined) c.withEnv('FLOCI_SERVICES_EKS_NODE_INSTANCE_TYPE', this.nodeInstanceType);
      if (this.endpointHost !== undefined) c.withEnv('FLOCI_SERVICES_EKS_ENDPOINT_HOST', this.endpointHost);
      c.withEnv('FLOCI_SERVICES_EKS_BLOCK_STORAGE_PROVISIONER_IMAGE', this.blockStorageProvisionerImage);
      c.withEnv('FLOCI_SERVICES_EKS_BLOCK_STORAGE_HELPER_IMAGE', this.blockStorageHelperImage);
      c.withEnv('FLOCI_SERVICES_EKS_VPC_POD_NETWORK', String(this.vpcPodNetwork));
      c.withEnv('FLOCI_SERVICES_EKS_VPC_POD_PREFIXES', String(this.vpcPodPrefixes));
    }
    c.withEnv('FLOCI_SERVICES_EKS_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_EKS_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_EKS_PROVIDER', this.provider);
    c.withEnv('FLOCI_SERVICES_EKS_DEFAULT_IMAGE', this.defaultImage);
    c.withEnv('FLOCI_SERVICES_EKS_API_SERVER_BASE_PORT', String(this.apiServerBasePort));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of range(this.apiServerBasePort, this.apiServerPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class ElastiCacheConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultImage: string = 'valkey/valkey:8',
    readonly proxyBasePort: number = 6379,
    readonly proxyPortCount: number = 21,
    readonly defaultMemcachedImage: string = "memcached:1.6",
    readonly dockerNetwork?: string,
    readonly clusterAnnounceHostname?: string,
    readonly shellLessBackend: boolean = false,
    readonly shellLessBackendDbfilename: string = 'dump.rdb'
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ELASTICACHE_PROXY_MAX_PORT', String(this.proxyBasePort + this.proxyPortCount - 1));
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ELASTICACHE_DEFAULT_MEMCACHED_IMAGE', this.defaultMemcachedImage);
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_ELASTICACHE_DOCKER_NETWORK', this.dockerNetwork);
      if (this.clusterAnnounceHostname !== undefined) c.withEnv('FLOCI_SERVICES_ELASTICACHE_CLUSTER_ANNOUNCE_HOSTNAME', this.clusterAnnounceHostname);
      c.withEnv('FLOCI_SERVICES_ELASTICACHE_SHELL_LESS_BACKEND', String(this.shellLessBackend));
      c.withEnv('FLOCI_SERVICES_ELASTICACHE_SHELL_LESS_BACKEND_DBFILENAME', this.shellLessBackendDbfilename);
    }
    c.withEnv('FLOCI_SERVICES_ELASTICACHE_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_ELASTICACHE_DEFAULT_IMAGE', this.defaultImage);
    c.withEnv('FLOCI_SERVICES_ELASTICACHE_PROXY_BASE_PORT', String(this.proxyBasePort));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of range(this.proxyBasePort, this.proxyPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class ElbV2Config implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly listenerPorts: number[] = [],
    readonly backendKeepAlive: boolean = true,
    readonly backendKeepAliveTimeoutSeconds: number = 60,
    /**
     * Minimum-zone policy for Application Load Balancer subnets: `aws` requires two zones, as AWS does;
     * `allow-single-zone` accepts one.
     */
    readonly albZoneRule: 'aws' | 'allow-single-zone' = 'aws'
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ELBV2_BACKEND_KEEP_ALIVE', String(this.backendKeepAlive));
      c.withEnv('FLOCI_SERVICES_ELBV2_BACKEND_KEEP_ALIVE_TIMEOUT_SECONDS', String(this.backendKeepAliveTimeoutSeconds));
      c.withEnv('FLOCI_SERVICES_ELBV2_ALB_ZONE_RULE', this.albZoneRule);
    }
    c.withEnv('FLOCI_SERVICES_ELBV2_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ELBV2_MOCK', String(this.mock));
    }
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of this.listenerPorts) {
        c.withExposedPort(port);
      }
    }
  }
}

export class EventBridgeConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EVENTBRIDGE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class FirehoseConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly tickIntervalSeconds: number = 1,
    readonly flushRecordCount: number = 0,
    readonly stagingBucket: string = "floci-firehose-staging"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_FIREHOSE_TICK_INTERVAL_SECONDS', String(this.tickIntervalSeconds));
      c.withEnv('FLOCI_SERVICES_FIREHOSE_FLUSH_RECORD_COUNT', String(this.flushRecordCount));
      c.withEnv('FLOCI_SERVICES_FIREHOSE_STAGING_BUCKET', this.stagingBucket);
    }
    c.withEnv('FLOCI_SERVICES_FIREHOSE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class GlueConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly jobRunDurationSeconds: number = 0,
    readonly crawlerRunDurationSeconds: number = 0,
    /** `immediate` completes job runs without running them; `docker` runs them in sibling containers. */
    readonly runnerMode: string = 'immediate',
    readonly image: string = 'public.ecr.aws/glue/aws-glue-libs:5',
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_GLUE_JOB_RUN_DURATION_SECONDS', String(this.jobRunDurationSeconds));
      c.withEnv('FLOCI_SERVICES_GLUE_CRAWLER_RUN_DURATION_SECONDS', String(this.crawlerRunDurationSeconds));
      c.withEnv('FLOCI_SERVICES_GLUE_RUNNER_MODE', this.runnerMode);
      c.withEnv('FLOCI_SERVICES_GLUE_IMAGE', this.image);
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_GLUE_DOCKER_NETWORK', this.dockerNetwork);
    }
    c.withEnv('FLOCI_SERVICES_GLUE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && normalizeMode(this.runnerMode) === 'docker'; }
}

export class IamConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly enforcementEnabled: boolean = false,
    readonly seedDeployerPrincipal: boolean = false,
    readonly accountAlias?: string,
    readonly seedDeployerAccessKeyId: string = 'floci',
    readonly partnerPermissionBoundariesPath?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_IAM_SEED_DEPLOYER_PRINCIPAL', String(this.seedDeployerPrincipal));
      if (this.accountAlias !== undefined) c.withEnv('FLOCI_SERVICES_IAM_ACCOUNT_ALIAS', this.accountAlias);
      c.withEnv('FLOCI_SERVICES_IAM_SEED_DEPLOYER_ACCESS_KEY_ID', this.seedDeployerAccessKeyId);
      if (this.partnerPermissionBoundariesPath !== undefined) c.withEnv('FLOCI_SERVICES_IAM_PARTNER_PERMISSION_BOUNDARIES_PATH', this.partnerPermissionBoundariesPath);
    }
    c.withEnv('FLOCI_SERVICES_IAM_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_IAM_ENFORCEMENT_ENABLED', String(this.enforcementEnabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class KinesisConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly listShardsNextTokenTtlMillis: number = 300000,
    readonly creatingDelayMillis: number = 0,
    readonly updatingDelayMillis: number = 0
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_KINESIS_LIST_SHARDS_NEXT_TOKEN_TTL_MILLIS', String(this.listShardsNextTokenTtlMillis));
      c.withEnv('FLOCI_SERVICES_KINESIS_CREATING_DELAY_MILLIS', String(this.creatingDelayMillis));
      c.withEnv('FLOCI_SERVICES_KINESIS_UPDATING_DELAY_MILLIS', String(this.updatingDelayMillis));
    }
    c.withEnv('FLOCI_SERVICES_KINESIS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class KmsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_KMS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class LambdaConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultMemoryMb: number = 128,
    readonly defaultTimeoutSeconds: number = 3,
    readonly ephemeral: boolean = false,
    readonly hotReloadEnabled: boolean = false,
    readonly runtimeApiBasePort: number = 9200,
    readonly runtimeApiPortCount: number = 100,
    readonly exposeRuntimePorts: boolean = false,
    readonly dockerNetwork?: string,
    readonly durableSweepEnabled: boolean = true,
    readonly durableSweepIntervalSeconds: number = 1,
    readonly pollIntervalMs: number = 1000,
    readonly containerIdleTimeoutSeconds: number = 300,
    readonly regionConcurrencyLimit: number = 1000,
    readonly unreservedConcurrencyMin: number = 100,
    readonly awsConfigPath?: string,
    readonly extraHosts?: readonly string[],
    readonly ecrBaseUri: string = "public.ecr.aws",
    readonly containerNamePrefix?: string,
    readonly codeVolumePopulateConcurrency?: number,
    readonly zipMaxEntries: number = 100000,
    readonly asyncRetryDelaySeconds: number = 60,
    readonly honourArchitectures: boolean = false,
    readonly warmPoolMaxPerFunction?: number,
    /** Idle Lambda containers kept across all functions (Java default 128; 0 = unbounded). */
    readonly warmPoolMaxTotal: number = 128,
    readonly dockerFlags?: string,
    readonly acceptExternalLayerArns: boolean = false,
    readonly reconcileContainersOnStartup: boolean = true,
    readonly initTimeoutSeconds: number = 10,
    readonly containerDrainTimeoutSeconds: number = 15,
    readonly hotReloadAllowedPaths?: readonly string[],
    readonly reactiveS3SyncEnabled: boolean = true,
    readonly reactiveS3SyncAsync: boolean = false,
    readonly runtimeImages: Readonly<Record<string, string>> = {}
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      if (this.hotReloadAllowedPaths !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_HOT_RELOAD_ALLOWED_PATHS', this.hotReloadAllowedPaths.join(','));
      c.withEnv('FLOCI_SERVICES_LAMBDA_REACTIVE_S3_SYNC_ENABLED', String(this.reactiveS3SyncEnabled));
      c.withEnv('FLOCI_SERVICES_LAMBDA_REACTIVE_S3_SYNC_ASYNC', String(this.reactiveS3SyncAsync));
      const written = new Set<string>();
      for (const [runtime, image] of Object.entries(this.runtimeImages)) {
        const token = runtime.toUpperCase().replace(/[^A-Z0-9]/g, '_');
        if (!token || written.has(token)) throw new Error('Runtime image names must map to distinct non-empty environment tokens');
        written.add(token);
        c.withEnv(`FLOCI_SERVICES_LAMBDA_RUNTIME_IMAGES__${token}__`, image);
      }
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_LAMBDA_RUNTIME_API_MAX_PORT', String(this.runtimeApiBasePort + this.runtimeApiPortCount - 1));
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_LAMBDA_DURABLE_SWEEP_ENABLED', String(this.durableSweepEnabled));
      c.withEnv('FLOCI_SERVICES_LAMBDA_DURABLE_SWEEP_INTERVAL_SECONDS', String(this.durableSweepIntervalSeconds));
      c.withEnv('FLOCI_SERVICES_LAMBDA_POLL_INTERVAL_MS', String(this.pollIntervalMs));
      c.withEnv('FLOCI_SERVICES_LAMBDA_CONTAINER_IDLE_TIMEOUT_SECONDS', String(this.containerIdleTimeoutSeconds));
      c.withEnv('FLOCI_SERVICES_LAMBDA_REGION_CONCURRENCY_LIMIT', String(this.regionConcurrencyLimit));
      c.withEnv('FLOCI_SERVICES_LAMBDA_UNRESERVED_CONCURRENCY_MIN', String(this.unreservedConcurrencyMin));
      if (this.awsConfigPath !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_AWS_CONFIG_PATH', this.awsConfigPath);
      if (this.extraHosts !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_EXTRA_HOSTS', this.extraHosts.join(','));
      c.withEnv('FLOCI_SERVICES_LAMBDA_ECR_BASE_URI', this.ecrBaseUri);
      if (this.containerNamePrefix !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_CONTAINER_NAME_PREFIX', this.containerNamePrefix);
      if (this.codeVolumePopulateConcurrency !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_CODE_VOLUME_POPULATE_CONCURRENCY', String(this.codeVolumePopulateConcurrency));
      c.withEnv('FLOCI_SERVICES_LAMBDA_ZIP_MAX_ENTRIES', String(this.zipMaxEntries));
      c.withEnv('FLOCI_SERVICES_LAMBDA_ASYNC_RETRY_DELAY_SECONDS', String(this.asyncRetryDelaySeconds));
      c.withEnv('FLOCI_SERVICES_LAMBDA_HONOUR_ARCHITECTURES', String(this.honourArchitectures));
      if (this.warmPoolMaxPerFunction !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_WARM_POOL_MAX_PER_FUNCTION', String(this.warmPoolMaxPerFunction));
      c.withEnv('FLOCI_SERVICES_LAMBDA_WARM_POOL_MAX_TOTAL', String(this.warmPoolMaxTotal));
      if (this.dockerFlags !== undefined) c.withEnv('FLOCI_SERVICES_LAMBDA_DOCKER_FLAGS', this.dockerFlags);
      c.withEnv('FLOCI_SERVICES_LAMBDA_ACCEPT_EXTERNAL_LAYER_ARNS', String(this.acceptExternalLayerArns));
      c.withEnv('FLOCI_SERVICES_LAMBDA_RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
      c.withEnv('FLOCI_SERVICES_LAMBDA_INIT_TIMEOUT_SECONDS', String(this.initTimeoutSeconds));
      c.withEnv('FLOCI_SERVICES_LAMBDA_CONTAINER_DRAIN_TIMEOUT_SECONDS', String(this.containerDrainTimeoutSeconds));
    }
    c.withEnv('FLOCI_SERVICES_LAMBDA_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_LAMBDA_DEFAULT_MEMORY_MB', String(this.defaultMemoryMb));
    c.withEnv('FLOCI_SERVICES_LAMBDA_DEFAULT_TIMEOUT_SECONDS', String(this.defaultTimeoutSeconds));
    c.withEnv('FLOCI_SERVICES_LAMBDA_EPHEMERAL', String(this.ephemeral));
    c.withEnv('FLOCI_SERVICES_LAMBDA_HOT_RELOAD_ENABLED', String(this.hotReloadEnabled));
    c.withEnv('FLOCI_SERVICES_LAMBDA_RUNTIME_API_BASE_PORT', String(this.runtimeApiBasePort));
    if (this.dockerNetwork) {
      c.withEnv('FLOCI_SERVICES_LAMBDA_DOCKER_NETWORK', this.dockerNetwork);
    }
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled && this.exposeRuntimePorts) {
      for (const port of range(this.runtimeApiBasePort, this.runtimeApiPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class MskConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage: string = 'redpandadata/redpanda:latest',
    readonly kafkaHostPortBase: number = 9300,
    readonly bootstrapHostname?: string,
    readonly scramReconciliationIntervalMs: number = 5000,
    readonly kafkaHostPortsCount: number = 10
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_MSK_KAFKA_HOST_PORT_MAX', String(this.kafkaHostPortBase + this.kafkaHostPortsCount - 1));
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_MSK_KAFKA_HOST_PORT_BASE', String(this.kafkaHostPortBase));
      if (this.bootstrapHostname !== undefined) c.withEnv('FLOCI_SERVICES_MSK_BOOTSTRAP_HOSTNAME', this.bootstrapHostname);
      c.withEnv('FLOCI_SERVICES_MSK_SCRAM_RECONCILIATION_INTERVAL_MS', String(this.scramReconciliationIntervalMs));
    }
    c.withEnv('FLOCI_SERVICES_MSK_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_MSK_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_MSK_DEFAULT_IMAGE', this.defaultImage);
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) for (const port of range(this.kafkaHostPortBase, this.kafkaHostPortsCount)) c.withExposedPort(port);
  }
}

export class OpenSearchConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage: string = 'opensearchproject/opensearch:2',
    readonly proxyBasePort: number = 9400,
    readonly proxyPortCount: number = 100,
    readonly dataVolume?: string,
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_OPENSEARCH_PROXY_MAX_PORT', String(this.proxyBasePort + this.proxyPortCount - 1));
    }
    if (this.enabled) {
      if (this.dataVolume !== undefined) c.withEnv('FLOCI_SERVICES_OPENSEARCH_DATA_VOLUME', this.dataVolume);
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_OPENSEARCH_DOCKER_NETWORK', this.dockerNetwork);
    }
    c.withEnv('FLOCI_SERVICES_OPENSEARCH_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_OPENSEARCH_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_OPENSEARCH_DEFAULT_IMAGE', this.defaultImage);
    c.withEnv('FLOCI_SERVICES_OPENSEARCH_PROXY_BASE_PORT', String(this.proxyBasePort));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of range(this.proxyBasePort, this.proxyPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class PipesConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly kafkaRestBridgeDefaultImage: string = "ghcr.io/aiven-open/karapace:latest",
    readonly kafkaRestBridgeHostPortBase: number = 9500,
    readonly kafkaRestBridgeHostPortsCount: number = 10
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_PIPES_KAFKA_REST_BRIDGE_HOST_PORT_MAX', String(this.kafkaRestBridgeHostPortBase + this.kafkaRestBridgeHostPortsCount - 1));
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_PIPES_KAFKA_REST_BRIDGE_DEFAULT_IMAGE', this.kafkaRestBridgeDefaultImage);
      c.withEnv('FLOCI_SERVICES_PIPES_KAFKA_REST_BRIDGE_HOST_PORT_BASE', String(this.kafkaRestBridgeHostPortBase));
    }
    c.withEnv('FLOCI_SERVICES_PIPES_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class RdsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly proxyBasePort: number = 7001,
    readonly proxyPortCount: number = 99,
    readonly defaultPostgresImage: string = 'postgres:16-alpine',
    readonly defaultMysqlImage: string = 'mysql:8.0',
    readonly defaultMariadbImage: string = 'mariadb:11',
    /**
     * Hostname Floci advertises in RDS endpoints. Unset means the Docker host, so clients on the
     * host can connect (Floci then advertises the published proxy port).
     */
    readonly endpointHost?: string,
    readonly mock: boolean = false,
    readonly dockerNetwork?: string,
    readonly defaultSqlServerImage: string = "mcr.microsoft.com/mssql/server:2022-latest",
    readonly iamTokenEndpointBinding: boolean = true,
    readonly proxyHandshakeTimeoutMillis: number = 10000,
    readonly proxyBackendConnectTimeoutMillis: number = 5000,
    readonly proxyMaxConnections: number = 100,
    readonly auroraAutoPauseEnabled: boolean = true,
    readonly auroraResumeDelayMillis: number = 0,
    readonly exportStagingBucket: string = "floci-rds-export-staging",
    readonly advertiseRequestedPort: boolean = false,
    readonly endpointsInVpc: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_RDS_PROXY_MAX_PORT', String(this.proxyBasePort + this.proxyPortCount - 1));
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_RDS_MOCK', String(this.mock));
      if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_RDS_DOCKER_NETWORK', this.dockerNetwork);
      c.withEnv('FLOCI_SERVICES_RDS_DEFAULT_SQL_SERVER_IMAGE', this.defaultSqlServerImage);
      c.withEnv('FLOCI_SERVICES_RDS_IAM_TOKEN_ENDPOINT_BINDING', String(this.iamTokenEndpointBinding));
      c.withEnv('FLOCI_SERVICES_RDS_PROXY_HANDSHAKE_TIMEOUT_MILLIS', String(this.proxyHandshakeTimeoutMillis));
      c.withEnv('FLOCI_SERVICES_RDS_PROXY_BACKEND_CONNECT_TIMEOUT_MILLIS', String(this.proxyBackendConnectTimeoutMillis));
      c.withEnv('FLOCI_SERVICES_RDS_PROXY_MAX_CONNECTIONS', String(this.proxyMaxConnections));
      c.withEnv('FLOCI_SERVICES_RDS_AURORA_AUTO_PAUSE_ENABLED', String(this.auroraAutoPauseEnabled));
      c.withEnv('FLOCI_SERVICES_RDS_AURORA_RESUME_DELAY_MILLIS', String(this.auroraResumeDelayMillis));
      c.withEnv('FLOCI_SERVICES_RDS_EXPORT_STAGING_BUCKET', this.exportStagingBucket);
      c.withEnv('FLOCI_SERVICES_RDS_ADVERTISE_REQUESTED_PORT', String(this.advertiseRequestedPort));
      c.withEnv('FLOCI_SERVICES_RDS_ENDPOINTS_IN_VPC', String(this.endpointsInVpc));
    }
    c.withEnv('FLOCI_SERVICES_RDS_ENABLED', String(this.enabled));
    if (this.endpointHost) {
      c.withEnv('FLOCI_SERVICES_RDS_ENDPOINT_HOST', this.endpointHost);
    }
    c.withEnv('FLOCI_SERVICES_RDS_PROXY_BASE_PORT', String(this.proxyBasePort));
    c.withEnv('FLOCI_SERVICES_RDS_DEFAULT_POSTGRES_IMAGE', this.defaultPostgresImage);
    c.withEnv('FLOCI_SERVICES_RDS_DEFAULT_MYSQL_IMAGE', this.defaultMysqlImage);
    c.withEnv('FLOCI_SERVICES_RDS_DEFAULT_MARIADB_IMAGE', this.defaultMariadbImage);
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of range(this.proxyBasePort, this.proxyPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class ResourceGroupsTaggingConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_TAGGING_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class S3Config implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultPresignExpirySeconds: number = 3600,
    readonly enforceAuth: boolean = false,
    readonly globalBucketNamespace: boolean = false,
    readonly lifecycleSweepEnabled: boolean = true,
    readonly lifecycleSweepIntervalSeconds: number = 60,
    readonly restoreCompletionDelaySeconds: number = 0,
    readonly regionRedirect: boolean = true
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_S3_ENFORCE_AUTH', String(this.enforceAuth));
      c.withEnv('FLOCI_SERVICES_S3_GLOBAL_BUCKET_NAMESPACE', String(this.globalBucketNamespace));
      c.withEnv('FLOCI_SERVICES_S3_LIFECYCLE_SWEEP_ENABLED', String(this.lifecycleSweepEnabled));
      c.withEnv('FLOCI_SERVICES_S3_LIFECYCLE_SWEEP_INTERVAL_SECONDS', String(this.lifecycleSweepIntervalSeconds));
      c.withEnv('FLOCI_SERVICES_S3_RESTORE_COMPLETION_DELAY_SECONDS', String(this.restoreCompletionDelaySeconds));
      c.withEnv('FLOCI_SERVICES_S3_REGION_REDIRECT', String(this.regionRedirect));
    }
    c.withEnv('FLOCI_SERVICES_S3_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_S3_DEFAULT_PRESIGN_EXPIRY_SECONDS', String(this.defaultPresignExpirySeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SchedulerConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly invocationEnabled: boolean = true,
    readonly tickIntervalSeconds: number = 10
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_SCHEDULER_INVOCATION_ENABLED', String(this.invocationEnabled));
      c.withEnv('FLOCI_SERVICES_SCHEDULER_TICK_INTERVAL_SECONDS', String(this.tickIntervalSeconds));
    }
    c.withEnv('FLOCI_SERVICES_SCHEDULER_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SecretsManagerConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultRecoveryWindowDays: number = 30,
    readonly scheduledRotationEnabled: boolean = true,
    readonly rotationTickSeconds: number = 60
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_SECRETSMANAGER_SCHEDULED_ROTATION_ENABLED', String(this.scheduledRotationEnabled));
      c.withEnv('FLOCI_SERVICES_SECRETSMANAGER_ROTATION_TICK_SECONDS', String(this.rotationTickSeconds));
    }
    c.withEnv('FLOCI_SERVICES_SECRETSMANAGER_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_SECRETSMANAGER_DEFAULT_RECOVERY_WINDOW_DAYS', String(this.defaultRecoveryWindowDays));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SesConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly smtpHost?: string,
    readonly smtpPort: number = 25,
    readonly smtpUser?: string,
    readonly smtpPass?: string,
    readonly smtpStarttls: string = "DISABLED"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      if (this.smtpHost !== undefined) c.withEnv('FLOCI_SERVICES_SES_SMTP_HOST', this.smtpHost);
      c.withEnv('FLOCI_SERVICES_SES_SMTP_PORT', String(this.smtpPort));
      if (this.smtpUser !== undefined) c.withEnv('FLOCI_SERVICES_SES_SMTP_USER', this.smtpUser);
      if (this.smtpPass !== undefined) c.withEnv('FLOCI_SERVICES_SES_SMTP_PASS', this.smtpPass);
      c.withEnv('FLOCI_SERVICES_SES_SMTP_STARTTLS', this.smtpStarttls);
    }
    c.withEnv('FLOCI_SERVICES_SES_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SesV2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SES_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SnsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SNS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SqsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultVisibilityTimeout: number = 30,
    readonly maxMessageSize: number = 262144,
    readonly clearFifoDeduplicationCacheOnPurge: boolean = true,
    readonly receiptHandleSecret: string = "local-emulator-secret",
    readonly cloudwatchMetricsEnabled: boolean = true,
    readonly endpointStrategy: 'floci' | 'aws' = 'floci'
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_SQS_ENDPOINT_STRATEGY', this.endpointStrategy);
    }
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_SQS_CLEAR_FIFO_DEDUPLICATION_CACHE_ON_PURGE', String(this.clearFifoDeduplicationCacheOnPurge));
      c.withEnv('FLOCI_SERVICES_SQS_RECEIPT_HANDLE_SECRET', this.receiptHandleSecret);
      c.withEnv('FLOCI_SERVICES_SQS_CLOUDWATCH_METRICS_ENABLED', String(this.cloudwatchMetricsEnabled));
    }
    c.withEnv('FLOCI_SERVICES_SQS_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_SQS_DEFAULT_VISIBILITY_TIMEOUT', String(this.defaultVisibilityTimeout));
    c.withEnv('FLOCI_SERVICES_SQS_MAX_MESSAGE_SIZE', String(this.maxMessageSize));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class SsmConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly maxParameterHistory: number = 5,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SSM_ENABLED', String(this.enabled));
    c.withEnv('FLOCI_SERVICES_SSM_MAX_PARAMETER_HISTORY', String(this.maxParameterHistory));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class StepFunctionsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true,
    readonly allowPlaintextHttp: boolean = true,
    readonly mockConfigFile?: string,
    readonly maxWaitSeconds: number = 30,
    readonly mockConfig?: string
  ) {
    if (mockConfig !== undefined && mockConfigFile !== undefined) throw new Error('Choose either mockConfig or mockConfigFile, not both');
  }

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_STEPFUNCTIONS_ALLOW_PLAINTEXT_HTTP', String(this.allowPlaintextHttp));
      if (this.mockConfigFile !== undefined) c.withEnv('FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE', this.mockConfigFile);
      c.withEnv('FLOCI_SERVICES_STEPFUNCTIONS_MAX_WAIT_SECONDS', String(this.maxWaitSeconds));
      if (this.mockConfig !== undefined) c.withEnv('FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE', '/tmp/floci-testcontainers/stepfunctions-mock.json');
    }
    c.withEnv('FLOCI_SERVICES_STEPFUNCTIONS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
  containerFiles(): readonly ContainerFile[] {
    return this.enabled && this.mockConfig !== undefined
      ? [{ content: this.mockConfig, target: '/tmp/floci-testcontainers/stepfunctions-mock.json', envKey: 'FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE' }] : [];
  }

}

export class CostExplorerConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly creditUsdMonthly: number = 0.0,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CE_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_CE_CREDIT_USD_MONTHLY', String(this.creditUsdMonthly));
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CurConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly emitMode: string = 'synchronous',
    readonly stagingBucket: string = 'floci-cur-staging',
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CUR_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_CUR_EMIT_MODE', this.emitMode);
      c.withEnv('FLOCI_SERVICES_CUR_STAGING_BUCKET', this.stagingBucket);
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class BcmDataExportsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly emitMode: string = 'synchronous',
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BCM_DATA_EXPORTS_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_BCM_DATA_EXPORTS_EMIT_MODE', this.emitMode);
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class NeptuneConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly proxyBasePort: number = 8182,
    readonly proxyPortCount: number = 101,
    readonly defaultImage: string = 'tinkerpop/gremlin-server:3.7.3',
    readonly dockerNetwork?: string,
    readonly dbType: string = "gremlin",
    readonly defaultNeo4jImage: string = "neo4j:5-community"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_NEPTUNE_DB_TYPE', this.dbType);
      c.withEnv('FLOCI_SERVICES_NEPTUNE_DEFAULT_NEO4J_IMAGE', this.defaultNeo4jImage);
    }
    c.withEnv('FLOCI_SERVICES_NEPTUNE_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_NEPTUNE_PROXY_BASE_PORT', String(this.proxyBasePort));
      c.withEnv('FLOCI_SERVICES_NEPTUNE_PROXY_MAX_PORT', String(this.proxyBasePort + this.proxyPortCount - 1));
      c.withEnv('FLOCI_SERVICES_NEPTUNE_DEFAULT_IMAGE', this.defaultImage);
      if (this.dockerNetwork) {
        c.withEnv('FLOCI_SERVICES_NEPTUNE_DOCKER_NETWORK', this.dockerNetwork);
      }
    }
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      for (const port of range(this.proxyBasePort, this.proxyPortCount)) {
        c.withExposedPort(port);
      }
    }
  }
}

export class Route53Config implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultNameserver1: string = 'ns-1.awsdns-01.org',
    readonly defaultNameserver2: string = 'ns-2.awsdns-02.net',
    readonly defaultNameserver3: string = 'ns-3.awsdns-03.com',
    readonly defaultNameserver4: string = 'ns-4.awsdns-04.co.uk',
    readonly vpcAssociationControlPlaneDelayMs: number = 0
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ROUTE53_VPC_ASSOCIATION_CONTROL_PLANE_DELAY_MS', String(this.vpcAssociationControlPlaneDelayMs));
    }
    c.withEnv('FLOCI_SERVICES_ROUTE53_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_ROUTE53_DEFAULT_NAMESERVER_1', this.defaultNameserver1);
      c.withEnv('FLOCI_SERVICES_ROUTE53_DEFAULT_NAMESERVER_2', this.defaultNameserver2);
      c.withEnv('FLOCI_SERVICES_ROUTE53_DEFAULT_NAMESERVER_3', this.defaultNameserver3);
      c.withEnv('FLOCI_SERVICES_ROUTE53_DEFAULT_NAMESERVER_4', this.defaultNameserver4);
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class TextractConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_TEXTRACT_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class PricingConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly snapshotPath?: string,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_PRICING_ENABLED', String(this.enabled));
    if (this.snapshotPath) {
      c.withEnv('FLOCI_SERVICES_PRICING_SNAPSHOT_PATH', this.snapshotPath);
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class CloudFrontConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly domainSuffix?: string,
    readonly allowedPrivateOriginHosts?: readonly string[]
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    if (this.enabled) {
      if (this.allowedPrivateOriginHosts !== undefined) c.withEnv('FLOCI_SERVICES_CLOUDFRONT_ALLOWED_PRIVATE_ORIGIN_HOSTS', this.allowedPrivateOriginHosts.join(','));
    }
    c.withEnv('FLOCI_SERVICES_CLOUDFRONT_ENABLED', String(this.enabled));
    if (this.enabled && this.domainSuffix) {
      c.withEnv('FLOCI_SERVICES_CLOUDFRONT_DOMAIN_SUFFIX', this.domainSuffix);
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class ConfigServiceConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CONFIGSERVICE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class BackupConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly jobCompletionDelaySeconds: number = 3,
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BACKUP_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_BACKUP_JOB_COMPLETION_DELAY_SECONDS', String(this.jobCompletionDelaySeconds));
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

export class TransferFamilyConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_TRANSFER_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** AccessAnalyzer service configuration, matching the emulator's enable switch. */
export class AccessAnalyzerConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ACCESSANALYZER_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Account service configuration, matching the emulator's enable switch. */
export class AccountConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ACCOUNT_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** AppIntegrations service configuration, matching the emulator's enable switch. */
export class AppIntegrationsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APPINTEGRATIONS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Aps service configuration, matching the emulator's enable switch. */
export class ApsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** BcmPricingCalculator service configuration, matching the emulator's enable switch. */
export class BcmPricingCalculatorConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BCM_PRICING_CALCULATOR_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** BedrockAgentCoreControl service configuration, matching the emulator's enable switch. */
export class BedrockAgentCoreControlConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BEDROCK_AGENT_CORE_CONTROL_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Bedrock service configuration, matching the emulator's enable switch. */
export class BedrockConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BEDROCK_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Budgets service configuration, matching the emulator's enable switch. */
export class BudgetsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BUDGETS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** CloudHsmV2 service configuration, matching the emulator's enable switch. */
export class CloudHsmV2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CLOUDHSMV2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** CodeGuruReviewer service configuration, matching the emulator's enable switch. */
export class CodeGuruReviewerConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CODEGURUREVIEWER_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** CognitoIdentity service configuration, matching the emulator's enable switch. */
export class CognitoIdentityConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_COGNITOIDENTITY_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Comprehend service configuration, matching the emulator's enable switch. */
export class ComprehendConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_COMPREHEND_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Connect service configuration, matching the emulator's enable switch. */
export class ConnectConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CONNECT_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ControlCatalog service configuration, matching the emulator's enable switch. */
export class ControlCatalogConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CONTROLCATALOG_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** DataSync service configuration, matching the emulator's enable switch. */
export class DataSyncConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_DATASYNC_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Detective service configuration, matching the emulator's enable switch. */
export class DetectiveConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_DETECTIVE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Dlm service configuration, matching the emulator's enable switch. */
export class DlmConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_DLM_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Dms service configuration, matching the emulator's enable switch. */
export class DmsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_DMS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Ec2InstanceConnect service configuration, matching the emulator's enable switch. */
export class Ec2InstanceConnectConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EC2INSTANCECONNECT_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Efs service configuration, matching the emulator's enable switch. */
export class EfsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EFS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ElasticBeanstalk service configuration, matching the emulator's enable switch. */
export class ElasticBeanstalkConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ELASTICBEANSTALK_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** EventBridgeV2 service configuration, matching the emulator's enable switch. */
export class EventBridgeV2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EVENTBRIDGEV2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Fis service configuration, matching the emulator's enable switch. */
export class FisConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly injectApiAnyService: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_FIS_ENABLED', String(this.enabled));
    if (this.enabled) {
      c.withEnv('FLOCI_SERVICES_FIS_INJECT_API_ANY_SERVICE', String(this.injectApiAnyService));
    }
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** GlobalAccelerator service configuration, matching the emulator's enable switch. */
export class GlobalAcceleratorConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_GLOBALACCELERATOR_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** GuardDuty service configuration, matching the emulator's enable switch. */
export class GuardDutyConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_GUARDDUTY_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Inspector2 service configuration, matching the emulator's enable switch. */
export class Inspector2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_INSPECTOR2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** IotData service configuration, matching the emulator's enable switch. */
export class IotDataConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_IOTDATA_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** LakeFormation service configuration, matching the emulator's enable switch. */
export class LakeFormationConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_LAKEFORMATION_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Lightsail service configuration, matching the emulator's enable switch. */
export class LightsailConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_LIGHTSAIL_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Macie2 service configuration, matching the emulator's enable switch. */
export class Macie2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_MACIE2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Marketplace service configuration, matching the emulator's enable switch. */
export class MarketplaceConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_MARKETPLACE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** NetworkFirewall service configuration, matching the emulator's enable switch. */
export class NetworkFirewallConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_NETWORKFIREWALL_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Oam service configuration, matching the emulator's enable switch. */
export class OamConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_OAM_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** PaymentCryptography service configuration, matching the emulator's enable switch. */
export class PaymentCryptographyConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_PAYMENTCRYPTOGRAPHY_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Ram service configuration, matching the emulator's enable switch. */
export class RamConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_RAM_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Rekognition service configuration, matching the emulator's enable switch. */
export class RekognitionConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_REKOGNITION_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ResourceExplorer2 service configuration, matching the emulator's enable switch. */
export class ResourceExplorer2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_RESOURCEEXPLORER2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ResourceGroups service configuration, matching the emulator's enable switch. */
export class ResourceGroupsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_RESOURCE_GROUPS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Route53Resolver service configuration, matching the emulator's enable switch. */
export class Route53ResolverConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ROUTE53RESOLVER_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Rum service configuration, matching the emulator's enable switch. */
export class RumConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_RUM_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** S3Tables service configuration, matching the emulator's enable switch. */
export class S3TablesConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_S3TABLES_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** S3Vectors service configuration, matching the emulator's enable switch. */
export class S3VectorsConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_S3VECTORS_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** SecurityHub service configuration, matching the emulator's enable switch. */
export class SecurityHubConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SECURITYHUB_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ServiceCatalog service configuration, matching the emulator's enable switch. */
export class ServiceCatalogConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SERVICECATALOG_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** SsoAdmin service configuration, matching the emulator's enable switch. */
export class SsoAdminConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SSOADMIN_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Transcribe service configuration, matching the emulator's enable switch. */
export class TranscribeConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_TRANSCRIBE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Translate service configuration, matching the emulator's enable switch. */
export class TranslateConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_TRANSLATE_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** WafV2 service configuration, matching the emulator's enable switch. */
export class WafV2Config implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_WAFV2_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Xray service configuration, matching the emulator's enable switch. */
export class XrayConfig implements ServiceConfig {
  constructor(readonly enabled: boolean = true) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_XRAY_ENABLED', String(this.enabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Batch service settings from the emulator configuration. */
export class BatchConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly runnerMode: string = "immediate",
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BATCH_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_BATCH_RUNNER_MODE', this.runnerMode);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_BATCH_DOCKER_NETWORK', this.dockerNetwork);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (this.runnerMode.toLowerCase() === 'docker'); }
}

/** AmazonMq service settings from the emulator configuration. */
export class AmazonMqConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage: string = "rabbitmq:3-management",
    readonly amqpHostPortBase: number = 5672,
    readonly amqpHostPortsCount: number = 10,
    readonly consoleHostPortBase: number = 15672,
    readonly consoleHostPortsCount: number = 10
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_DEFAULT_IMAGE', this.defaultImage);
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_AMQP_HOST_PORT_BASE', String(this.amqpHostPortBase));
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_CONSOLE_HOST_PORT_BASE', String(this.consoleHostPortBase));
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_AMQP_HOST_PORT_MAX', String(this.amqpHostPortBase + this.amqpHostPortsCount - 1));
    c.withEnv('FLOCI_SERVICES_AMAZONMQ_CONSOLE_HOST_PORT_MAX', String(this.consoleHostPortBase + this.consoleHostPortsCount - 1));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (!this.mock); }
}

/** KinesisAnalytics service settings from the emulator configuration. */
export class KinesisAnalyticsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_KINESIS_ANALYTICS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_KINESIS_ANALYTICS_MOCK', String(this.mock));
    if (this.defaultImage !== undefined) c.withEnv('FLOCI_SERVICES_KINESIS_ANALYTICS_DEFAULT_IMAGE', this.defaultImage);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (!this.mock); }
}

/** RedshiftServerless service settings from the emulator configuration. */
export class RedshiftServerlessConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly snapshotExpirationEnabled: boolean = true,
    readonly snapshotExpirationSweepIntervalSeconds: number = 60,
    readonly snapshotCopyEnabled: boolean = true,
    readonly snapshotCopySweepIntervalSeconds: number = 60,
    readonly scheduledActionsEnabled: boolean = true,
    readonly scheduledActionSweepIntervalSeconds: number = 60
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_SNAPSHOT_EXPIRATION_ENABLED', String(this.snapshotExpirationEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_SNAPSHOT_EXPIRATION_SWEEP_INTERVAL_SECONDS', String(this.snapshotExpirationSweepIntervalSeconds));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_SNAPSHOT_COPY_ENABLED', String(this.snapshotCopyEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_SNAPSHOT_COPY_SWEEP_INTERVAL_SECONDS', String(this.snapshotCopySweepIntervalSeconds));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_SCHEDULED_ACTIONS_ENABLED', String(this.scheduledActionsEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SERVERLESS_SCHEDULED_ACTION_SWEEP_INTERVAL_SECONDS', String(this.scheduledActionSweepIntervalSeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ServiceQuotas service settings from the emulator configuration. */
export class ServiceQuotasConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly standardOnDemandVcpus: number = 5
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SERVICEQUOTAS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_SERVICEQUOTAS_STANDARD_ON_DEMAND_VCPUS', String(this.standardOnDemandVcpus));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Mwaa service settings from the emulator configuration. */
export class MwaaConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultPostgresImage: string = "postgres:16-alpine",
    readonly supportedVersions?: readonly string[],
    readonly defaultVersion: string = "2.10.5",
    readonly proxyBasePort: number = 8700,
    readonly proxyPortsCount: number = 10,
    readonly dataPath: string = "./data/mwaa",
    readonly dockerNetwork?: string,
    readonly dagSyncIntervalSeconds: number = 30,
    readonly installRequirements: boolean = true
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_MWAA_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_MWAA_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_MWAA_DEFAULT_POSTGRES_IMAGE', this.defaultPostgresImage);
    if (this.supportedVersions !== undefined) c.withEnv('FLOCI_SERVICES_MWAA_SUPPORTED_VERSIONS', this.supportedVersions.join(','));
    c.withEnv('FLOCI_SERVICES_MWAA_DEFAULT_VERSION', this.defaultVersion);
    c.withEnv('FLOCI_SERVICES_MWAA_PROXY_BASE_PORT', String(this.proxyBasePort));
    c.withEnv('FLOCI_SERVICES_MWAA_DATA_PATH', this.dataPath);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_MWAA_DOCKER_NETWORK', this.dockerNetwork);
    c.withEnv('FLOCI_SERVICES_MWAA_DAG_SYNC_INTERVAL_SECONDS', String(this.dagSyncIntervalSeconds));
    c.withEnv('FLOCI_SERVICES_MWAA_INSTALL_REQUIREMENTS', String(this.installRequirements));
    c.withEnv('FLOCI_SERVICES_MWAA_PROXY_MAX_PORT', String(this.proxyBasePort + this.proxyPortsCount - 1));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) for (const port of range(this.proxyBasePort, this.proxyPortsCount)) c.withExposedPort(port);
  }

  requiresDockerSocket(): boolean { return this.enabled && (!this.mock); }
}

/** Redshift service settings from the emulator configuration. */
export class RedshiftConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultPort: number = 5439,
    readonly imageVersion: string = "postgres:15-alpine",
    readonly dockerNetwork?: string,
    readonly pollIntervalMs: number = 1000,
    readonly defaultCredentialDurationSeconds: number = 900,
    readonly proxyHandshakeTimeoutMillis: number = 10000,
    readonly proxyBackendConnectTimeoutMillis: number = 5000,
    readonly proxyMaxConnections: number = 2000,
    readonly spectrumMaxRows: number = 1000000,
    readonly automatedSnapshotsEnabled: boolean = true,
    readonly cloudwatchMetricsEnabled: boolean = true,
    readonly snapshotSweepIntervalSeconds: number = 60,
    readonly snapshotCopyEnabled: boolean = true,
    readonly snapshotCopySweepIntervalSeconds: number = 60,
    readonly scheduledActionsEnabled: boolean = true,
    readonly scheduledActionSweepIntervalSeconds: number = 60,
    readonly spectrumLakeFormationEnforcement: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_REDSHIFT_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DEFAULT_PORT', String(this.defaultPort));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_IMAGE_VERSION', this.imageVersion);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_REDSHIFT_DOCKER_NETWORK', this.dockerNetwork);
    c.withEnv('FLOCI_SERVICES_REDSHIFT_POLL_INTERVAL_MS', String(this.pollIntervalMs));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DEFAULT_CREDENTIAL_DURATION_SECONDS', String(this.defaultCredentialDurationSeconds));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_PROXY_HANDSHAKE_TIMEOUT_MILLIS', String(this.proxyHandshakeTimeoutMillis));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_PROXY_BACKEND_CONNECT_TIMEOUT_MILLIS', String(this.proxyBackendConnectTimeoutMillis));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_PROXY_MAX_CONNECTIONS', String(this.proxyMaxConnections));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SPECTRUM_MAX_ROWS', String(this.spectrumMaxRows));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_AUTOMATED_SNAPSHOTS_ENABLED', String(this.automatedSnapshotsEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_CLOUDWATCH_METRICS_ENABLED', String(this.cloudwatchMetricsEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SNAPSHOT_SWEEP_INTERVAL_SECONDS', String(this.snapshotSweepIntervalSeconds));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SNAPSHOT_COPY_ENABLED', String(this.snapshotCopyEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SNAPSHOT_COPY_SWEEP_INTERVAL_SECONDS', String(this.snapshotCopySweepIntervalSeconds));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SCHEDULED_ACTIONS_ENABLED', String(this.scheduledActionsEnabled));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SCHEDULED_ACTION_SWEEP_INTERVAL_SECONDS', String(this.scheduledActionSweepIntervalSeconds));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_SPECTRUM_LAKE_FORMATION_ENFORCEMENT', String(this.spectrumLakeFormationEnforcement));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (true); }
}

/** RedshiftData service settings from the emulator configuration. */
export class RedshiftDataConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly resultTtlHours: number = 24,
    readonly maxConcurrentStatements: number = 10,
    readonly queueCapacity: number = 100,
    readonly shutdownTimeoutSeconds: number = 10
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DATA_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DATA_RESULT_TTL_HOURS', String(this.resultTtlHours));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DATA_MAX_CONCURRENT_STATEMENTS', String(this.maxConcurrentStatements));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DATA_QUEUE_CAPACITY', String(this.queueCapacity));
    c.withEnv('FLOCI_SERVICES_REDSHIFT_DATA_SHUTDOWN_TIMEOUT_SECONDS', String(this.shutdownTimeoutSeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** BedrockAgentCore service settings from the emulator configuration. */
export class BedrockAgentCoreConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly invokeResponse: string = "{\"output\":\"yes\"}",
    readonly validateRuntimeExists: boolean = false,
    readonly harnessEchoPrefix: string = "You said: ",
    readonly harnessEmptyReply: string = "No user message was supplied."
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_BEDROCK_AGENT_CORE_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_BEDROCK_AGENT_CORE_INVOKE_RESPONSE', this.invokeResponse);
    c.withEnv('FLOCI_SERVICES_BEDROCK_AGENT_CORE_VALIDATE_RUNTIME_EXISTS', String(this.validateRuntimeExists));
    c.withEnv('FLOCI_SERVICES_BEDROCK_AGENT_CORE_HARNESS_ECHO_PREFIX', this.harnessEchoPrefix);
    c.withEnv('FLOCI_SERVICES_BEDROCK_AGENT_CORE_HARNESS_EMPTY_REPLY', this.harnessEmptyReply);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** DocumentDb service settings from the emulator configuration. */
export class DocumentDbConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage: string = "mongo:7.0",
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_DOCDB_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_DOCDB_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_DOCDB_DEFAULT_IMAGE', this.defaultImage);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_DOCDB_DOCKER_NETWORK', this.dockerNetwork);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (!this.mock); }
}

/** TimestreamInfluxDb service settings from the emulator configuration. */
export class TimestreamInfluxDbConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly defaultImage: string = "influxdb:2.7",
    readonly hostPortBase: number = 8086,
    readonly hostPortsCount: number = 10,
    readonly readinessTimeoutSeconds: number = 120,
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_DEFAULT_IMAGE', this.defaultImage);
    c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_HOST_PORT_BASE', String(this.hostPortBase));
    c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_READINESS_TIMEOUT_SECONDS', String(this.readinessTimeoutSeconds));
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_DOCKER_NETWORK', this.dockerNetwork);
    c.withEnv('FLOCI_SERVICES_TIMESTREAM_INFLUXDB_HOST_PORT_MAX', String(this.hostPortBase + this.hostPortsCount - 1));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (!this.mock); }
}

/** VerifiedPermissions service settings from the emulator configuration. */
export class VerifiedPermissionsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly cedarUrl?: string,
    readonly cedarImage: string = "floci/floci-sidecar-cedar:1.1.0"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_VERIFIEDPERMISSIONS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    if (this.cedarUrl !== undefined) c.withEnv('FLOCI_SERVICES_VERIFIEDPERMISSIONS_CEDAR_URL', this.cedarUrl);
    c.withEnv('FLOCI_SERVICES_VERIFIEDPERMISSIONS_CEDAR_IMAGE', this.cedarImage);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (this.cedarUrl === undefined); }
}

/** CodePipeline service settings from the emulator configuration. */
export class CodePipelineConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly sourcePollIntervalMs: number = 500,
    readonly workerPollIntervalMs: number = 100
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CODEPIPELINE_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_CODEPIPELINE_SOURCE_POLL_INTERVAL_MS', String(this.sourcePollIntervalMs));
    c.withEnv('FLOCI_SERVICES_CODEPIPELINE_WORKER_POLL_INTERVAL_MS', String(this.workerPollIntervalMs));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** EmrServerless service settings from the emulator configuration. */
export class EmrServerlessConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly jobRunDurationSeconds: number = 0,
    readonly runnerMode: string = "immediate",
    readonly dockerNetwork?: string,
    readonly imageTemplate?: string,
    readonly hiveImageTemplate?: string,
    readonly executorContainers: number = 0,
    readonly honourArchitectures: boolean = false,
    readonly reconcileContainersOnStartup: boolean = true
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_JOB_RUN_DURATION_SECONDS', String(this.jobRunDurationSeconds));
    c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_RUNNER_MODE', this.runnerMode);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_DOCKER_NETWORK', this.dockerNetwork);
    if (this.imageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_IMAGE_TEMPLATE', this.imageTemplate);
    if (this.hiveImageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_HIVE_IMAGE_TEMPLATE', this.hiveImageTemplate);
    c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_EXECUTOR_CONTAINERS', String(this.executorContainers));
    c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_HONOUR_ARCHITECTURES', String(this.honourArchitectures));
    c.withEnv('FLOCI_SERVICES_EMRSERVERLESS_RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (this.runnerMode.toLowerCase() === 'docker'); }
}

/** EMR on EKS (EMR Containers) service settings from the emulator configuration. */
export class EmrContainersConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly jobRunDurationSeconds: number = 0,
    /** `immediate` completes job runs without running them; `docker` runs them in sibling containers. */
    readonly runnerMode: string = 'immediate',
    readonly dockerNetwork?: string,
    readonly imageTemplate?: string,
    readonly gatewayImageTemplate?: string,
    readonly reconcileContainersOnStartup: boolean = true
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_JOB_RUN_DURATION_SECONDS', String(this.jobRunDurationSeconds));
    c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_RUNNER_MODE', this.runnerMode);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_DOCKER_NETWORK', this.dockerNetwork);
    if (this.imageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_IMAGE_TEMPLATE', this.imageTemplate);
    if (this.gatewayImageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_GATEWAY_IMAGE_TEMPLATE', this.gatewayImageTemplate);
    c.withEnv('FLOCI_SERVICES_EMRCONTAINERS_RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && normalizeMode(this.runnerMode) === 'docker'; }
}

/** CloudTrail service settings from the emulator configuration. */
export class CloudTrailConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly flushIntervalSeconds: number = 60
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CLOUDTRAIL_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_CLOUDTRAIL_FLUSH_INTERVAL_SECONDS', String(this.flushIntervalSeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Organizations service settings from the emulator configuration. */
export class OrganizationsConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly scpEnforcementEnabled: boolean = false,
    readonly managementAccountEmail?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ORGANIZATIONS_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_ORGANIZATIONS_SCP_ENFORCEMENT_ENABLED', String(this.scpEnforcementEnabled));
    if (this.managementAccountEmail !== undefined) c.withEnv('FLOCI_SERVICES_ORGANIZATIONS_MANAGEMENT_ACCOUNT_EMAIL', this.managementAccountEmail);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** IdentityStore service settings from the emulator configuration. */
export class IdentityStoreConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly scimBearerToken: string = "floci-scim-token"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_IDENTITYSTORE_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_IDENTITYSTORE_SCIM_BEARER_TOKEN', this.scimBearerToken);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** ControlTower service settings from the emulator configuration. */
export class ControlTowerConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly seedLandingZone: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CONTROLTOWER_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_CONTROLTOWER_SEED_LANDING_ZONE', String(this.seedLandingZone));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** MemoryDb service settings from the emulator configuration. */
export class MemoryDbConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly proxyBasePort: number = 6400,
    readonly proxyPortsCount: number = 10,
    readonly defaultImage: string = "valkey/valkey:8",
    readonly dockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_MEMORYDB_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_MEMORYDB_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_MEMORYDB_PROXY_BASE_PORT', String(this.proxyBasePort));
    c.withEnv('FLOCI_SERVICES_MEMORYDB_DEFAULT_IMAGE', this.defaultImage);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_MEMORYDB_DOCKER_NETWORK', this.dockerNetwork);
    c.withEnv('FLOCI_SERVICES_MEMORYDB_PROXY_MAX_PORT', String(this.proxyBasePort + this.proxyPortsCount - 1));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled) for (const port of range(this.proxyBasePort, this.proxyPortsCount)) c.withExposedPort(port);
  }

  requiresDockerSocket(): boolean { return this.enabled && (!this.mock); }
}

/** Swf service settings from the emulator configuration. */
export class SwfConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly timeoutSweepEnabled: boolean = true,
    readonly timeoutSweepIntervalSeconds: number = 1
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SWF_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_SWF_TIMEOUT_SWEEP_ENABLED', String(this.timeoutSweepEnabled));
    c.withEnv('FLOCI_SERVICES_SWF_TIMEOUT_SWEEP_INTERVAL_SECONDS', String(this.timeoutSweepIntervalSeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** CodeArtifact service settings from the emulator configuration. */
export class CodeArtifactConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mavenUrl?: string,
    readonly mavenToken?: string,
    readonly mavenImage: string = "dzikoysk/reposilite:3.6.3",
    readonly npmImage: string = "verdaccio/verdaccio:6.10.4",
    readonly pypiImage: string = "pypiserver/pypiserver:v2.4.2",
    readonly nugetImage: string = "bagetter/bagetter:1.6.5",
    readonly cargoImage: string = "ghcr.io/kellnr/kellnr:5.14.1"
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CODEARTIFACT_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    if (this.mavenUrl !== undefined) c.withEnv('FLOCI_SERVICES_CODEARTIFACT_MAVEN_URL', this.mavenUrl);
    if (this.mavenToken !== undefined) c.withEnv('FLOCI_SERVICES_CODEARTIFACT_MAVEN_TOKEN', this.mavenToken);
    c.withEnv('FLOCI_SERVICES_CODEARTIFACT_MAVEN_IMAGE', this.mavenImage);
    c.withEnv('FLOCI_SERVICES_CODEARTIFACT_NPM_IMAGE', this.npmImage);
    c.withEnv('FLOCI_SERVICES_CODEARTIFACT_PYPI_IMAGE', this.pypiImage);
    c.withEnv('FLOCI_SERVICES_CODEARTIFACT_NUGET_IMAGE', this.nugetImage);
    c.withEnv('FLOCI_SERVICES_CODEARTIFACT_CARGO_IMAGE', this.cargoImage);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (true); }
}

/** SageMaker service settings from the emulator configuration. */
export class SageMakerConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly dockerNetwork?: string,
    readonly gpuEnabled: boolean = false,
    readonly gpuMode: string = "cdi",
    readonly gpuDevices?: readonly string[]
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SAGEMAKER_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_SAGEMAKER_DOCKER_NETWORK', this.dockerNetwork);
    c.withEnv('FLOCI_SERVICES_SAGEMAKER_GPU_ENABLED', String(this.gpuEnabled));
    c.withEnv('FLOCI_SERVICES_SAGEMAKER_GPU_MODE', this.gpuMode);
    if (this.gpuDevices !== undefined) c.withEnv('FLOCI_SERVICES_SAGEMAKER_GPU_DEVICES', this.gpuDevices.join(','));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (true); }
}

/** Signer service settings from the emulator configuration. */
export class SignerConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mockSigningJobs: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SIGNER_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_SIGNER_MOCK_SIGNING_JOBS', String(this.mockSigningJobs));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** RdsData service settings from the emulator configuration. */
export class RdsDataConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly transactionTtlSeconds: number = 180,
    readonly databaseResumingExceptionEnabled: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_RDS_DATA_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_RDS_DATA_TRANSACTION_TTL_SECONDS', String(this.transactionTtlSeconds));
    c.withEnv('FLOCI_SERVICES_RDS_DATA_DATABASE_RESUMING_EXCEPTION_ENABLED', String(this.databaseResumingExceptionEnabled));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Emr service settings from the emulator configuration. */
export class EmrConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly defaultReleaseLabel: string = "emr-7.5.0",
    readonly clusterStartupDelaySeconds: number = 0,
    readonly stepDurationSeconds: number = 0,
    readonly clusterTerminationDelaySeconds: number = 0,
    readonly runnerMode: string = "immediate",
    readonly dockerNetwork?: string,
    readonly imageTemplate?: string,
    readonly hiveImageTemplate?: string,
    readonly yarnNodeMemoryMb: number = 4096,
    readonly yarnNodeVcores: number = 4,
    readonly yarnMaxWorkerNodes: number = 4,
    readonly reconcileContainersOnStartup: boolean = true,
    readonly pigEnabled: boolean = false,
    readonly pigUrls: readonly string[] = [
      'https://dlcdn.apache.org/pig/pig-0.18.0/pig-0.18.0.tar.gz',
      'https://archive.apache.org/dist/pig/pig-0.18.0/pig-0.18.0.tar.gz',
    ],
    readonly pigSha256: string = '6845adb936a3c3bcc71451765953cae4103e410ba2f6c5a47cc9becade0a434a',
    readonly trinoEnabled: boolean = false,
    /** Trino image; `%s` is replaced with the Trino version of the cluster's release label. */
    readonly trinoImage: string = 'trinodb/trino:%s',
    readonly trinoMemoryMb: number = 2048
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_EMR_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_EMR_DEFAULT_RELEASE_LABEL', this.defaultReleaseLabel);
    c.withEnv('FLOCI_SERVICES_EMR_CLUSTER_STARTUP_DELAY_SECONDS', String(this.clusterStartupDelaySeconds));
    c.withEnv('FLOCI_SERVICES_EMR_STEP_DURATION_SECONDS', String(this.stepDurationSeconds));
    c.withEnv('FLOCI_SERVICES_EMR_CLUSTER_TERMINATION_DELAY_SECONDS', String(this.clusterTerminationDelaySeconds));
    c.withEnv('FLOCI_SERVICES_EMR_RUNNER_MODE', this.runnerMode);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_EMR_DOCKER_NETWORK', this.dockerNetwork);
    if (this.imageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EMR_IMAGE_TEMPLATE', this.imageTemplate);
    if (this.hiveImageTemplate !== undefined) c.withEnv('FLOCI_SERVICES_EMR_HIVE_IMAGE_TEMPLATE', this.hiveImageTemplate);
    c.withEnv('FLOCI_SERVICES_EMR_YARN_NODE_MEMORY_MB', String(this.yarnNodeMemoryMb));
    c.withEnv('FLOCI_SERVICES_EMR_YARN_NODE_VCORES', String(this.yarnNodeVcores));
    c.withEnv('FLOCI_SERVICES_EMR_YARN_MAX_WORKER_NODES', String(this.yarnMaxWorkerNodes));
    c.withEnv('FLOCI_SERVICES_EMR_RECONCILE_CONTAINERS_ON_STARTUP', String(this.reconcileContainersOnStartup));
    c.withEnv('FLOCI_SERVICES_EMR_PIG_ENABLED', String(this.pigEnabled));
    c.withEnv('FLOCI_SERVICES_EMR_PIG_URLS', this.pigUrls.join(','));
    c.withEnv('FLOCI_SERVICES_EMR_PIG_SHA256', this.pigSha256);
    c.withEnv('FLOCI_SERVICES_EMR_TRINO_ENABLED', String(this.trinoEnabled));
    c.withEnv('FLOCI_SERVICES_EMR_TRINO_IMAGE', this.trinoImage);
    c.withEnv('FLOCI_SERVICES_EMR_TRINO_MEMORY_MB', String(this.trinoMemoryMb));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (this.runnerMode.toLowerCase() === 'docker'); }
}

/** QuickSight service settings from the emulator configuration. */
export class QuickSightConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly embedBaseUrl?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_QUICKSIGHT_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    if (this.embedBaseUrl !== undefined) c.withEnv('FLOCI_SERVICES_QUICKSIGHT_EMBED_BASE_URL', this.embedBaseUrl);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** CloudMap service settings from the emulator configuration. */
export class CloudMapConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly operationCompletionDelaySeconds: number = 0
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CLOUDMAP_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_CLOUDMAP_OPERATION_COMPLETION_DELAY_SECONDS', String(this.operationCompletionDelaySeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** CloudControl service settings from the emulator configuration. */
export class CloudControlConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly createWorkerThreads: number = 4,
    readonly createQueueCapacity: number = 64
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_CLOUDCONTROL_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_CLOUDCONTROL_CREATE_WORKER_THREADS', String(this.createWorkerThreads));
    c.withEnv('FLOCI_SERVICES_CLOUDCONTROL_CREATE_QUEUE_CAPACITY', String(this.createQueueCapacity));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Dsql service settings from the emulator configuration. */
export class DsqlConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false,
    readonly port: number = 5432,
    readonly endpointSuffix: string = "localhost.floci.io",
    readonly image: string = "postgres:16-alpine",
    readonly dockerNetwork?: string,
    /** `docker` runs PostgreSQL in a sibling container; `external` uses the server named by the `external*` settings. */
    readonly backend: 'docker' | 'external' = 'docker',
    readonly externalHost?: string,
    readonly externalPort: number = 5432,
    readonly externalDatabase: string = 'postgres',
    readonly externalUsername: string = 'postgres',
    readonly externalPassword?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_DSQL_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_DSQL_MOCK', String(this.mock));
    c.withEnv('FLOCI_SERVICES_DSQL_PORT', String(this.port));
    c.withEnv('FLOCI_SERVICES_DSQL_ENDPOINT_SUFFIX', this.endpointSuffix);
    c.withEnv('FLOCI_SERVICES_DSQL_IMAGE', this.image);
    if (this.dockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_DSQL_DOCKER_NETWORK', this.dockerNetwork);
    c.withEnv('FLOCI_SERVICES_DSQL_BACKEND', this.backend);
    if (this.externalHost !== undefined) c.withEnv('FLOCI_SERVICES_DSQL_EXTERNAL_HOST', this.externalHost);
    c.withEnv('FLOCI_SERVICES_DSQL_EXTERNAL_PORT', String(this.externalPort));
    c.withEnv('FLOCI_SERVICES_DSQL_EXTERNAL_DATABASE', this.externalDatabase);
    c.withEnv('FLOCI_SERVICES_DSQL_EXTERNAL_USERNAME', this.externalUsername);
    if (this.externalPassword !== undefined) c.withEnv('FLOCI_SERVICES_DSQL_EXTERNAL_PASSWORD', this.externalPassword);
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled && !this.mock) c.withExposedPort(this.port);
  }

  requiresDockerSocket(): boolean { return this.enabled && !this.mock && normalizeMode(this.backend ?? 'docker') === 'docker'; }
}

/** Elb service settings from the emulator configuration. */
export class ElbConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mock: boolean = false
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_ELB_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_ELB_MOCK', String(this.mock));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** Iot service settings from the emulator configuration. */
export class IotConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly mqttEnabled: boolean = true,
    readonly mqttAutoStart: boolean = false,
    readonly mqttHost: string = "0.0.0.0",
    readonly mqttPort: number = 1883,
    readonly ruleSqlStrict: boolean = false,
    readonly endpointAddress?: string,
    readonly mqttTlsPort: number = 8883
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_IOT_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_IOT_MQTT_ENABLED', String(this.mqttEnabled));
    c.withEnv('FLOCI_SERVICES_IOT_MQTT_AUTO_START', String(this.mqttAutoStart));
    c.withEnv('FLOCI_SERVICES_IOT_MQTT_HOST', this.mqttHost);
    c.withEnv('FLOCI_SERVICES_IOT_MQTT_PORT', String(this.mqttPort));
    c.withEnv('FLOCI_SERVICES_IOT_RULE_SQL_STRICT', String(this.ruleSqlStrict));
    if (this.endpointAddress !== undefined) c.withEnv('FLOCI_SERVICES_IOT_ENDPOINT_ADDRESS', this.endpointAddress);
    c.withEnv('FLOCI_SERVICES_IOT_MQTT_TLS_PORT', String(this.mqttTlsPort));
  }

  applyExposedPortsTo(c: FlociContainerTarget): void {
    if (this.enabled && this.mqttEnabled) {
      c.withExposedPort(this.mqttPort);
      if (this.mqttTlsPort > 0 && c.isTlsEnabled?.()) c.withExposedPort(this.mqttTlsPort);
    }
  }
}

/** SsoOidc service settings from the emulator configuration. */
export class SsoOidcConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly localPrincipalId?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_SSOOIDC_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    if (this.localPrincipalId !== undefined) c.withEnv('FLOCI_SERVICES_SSOOIDC_LOCAL_PRINCIPAL_ID', this.localPrincipalId);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}

/** AppSync service settings from the emulator configuration. */
export class AppSyncConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly schemaWorkerThreads: number = 4,
    readonly schemaWorkerShutdownTimeoutSeconds: number = 30,
    readonly vtlMaxLoops: number = 10000,
    readonly vtlMaxOutputChars: number = 1048576,
    readonly vtlTimeoutMillis: number = 5000,
    readonly graphqlUrl?: string,
    readonly graphqlImage: string = "floci/floci-sidecar-graphql:0.2.0",
    readonly jsRuntimeEnabled: boolean = true,
    readonly jsRuntimeUrl?: string,
    readonly jsRuntimeImage: string = "node:22-alpine",
    readonly jsRuntimeContainerName: string = "appsync-js-runtime",
    readonly jsRuntimePort: number = 0,
    readonly jsRuntimeStartTimeoutSeconds: number = 60,
    readonly jsRuntimeEvaluationTimeoutSeconds: number = 30,
    readonly jsRuntimeEnforceAppsyncSubset: boolean = true,
    readonly jsRuntimeKeepRunningOnShutdown: boolean = false,
    readonly jsRuntimeDockerNetwork?: string
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APPSYNC_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_APPSYNC_SCHEMA_WORKER_THREADS', String(this.schemaWorkerThreads));
    c.withEnv('FLOCI_SERVICES_APPSYNC_SCHEMA_WORKER_SHUTDOWN_TIMEOUT_SECONDS', String(this.schemaWorkerShutdownTimeoutSeconds));
    c.withEnv('FLOCI_SERVICES_APPSYNC_VTL_MAX_LOOPS', String(this.vtlMaxLoops));
    c.withEnv('FLOCI_SERVICES_APPSYNC_VTL_MAX_OUTPUT_CHARS', String(this.vtlMaxOutputChars));
    c.withEnv('FLOCI_SERVICES_APPSYNC_VTL_TIMEOUT_MILLIS', String(this.vtlTimeoutMillis));
    if (this.graphqlUrl !== undefined) c.withEnv('FLOCI_SERVICES_APPSYNC_GRAPHQL_URL', this.graphqlUrl);
    c.withEnv('FLOCI_SERVICES_APPSYNC_GRAPHQL_IMAGE', this.graphqlImage);
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_ENABLED', String(this.jsRuntimeEnabled));
    if (this.jsRuntimeUrl !== undefined) c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_URL', this.jsRuntimeUrl);
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_IMAGE', this.jsRuntimeImage);
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_CONTAINER_NAME', this.jsRuntimeContainerName);
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_PORT', String(this.jsRuntimePort));
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_START_TIMEOUT_SECONDS', String(this.jsRuntimeStartTimeoutSeconds));
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_EVALUATION_TIMEOUT_SECONDS', String(this.jsRuntimeEvaluationTimeoutSeconds));
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_ENFORCE_APPSYNC_SUBSET', String(this.jsRuntimeEnforceAppsyncSubset));
    c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_KEEP_RUNNING_ON_SHUTDOWN', String(this.jsRuntimeKeepRunningOnShutdown));
    if (this.jsRuntimeDockerNetwork !== undefined) c.withEnv('FLOCI_SERVICES_APPSYNC_JS_RUNTIME_DOCKER_NETWORK', this.jsRuntimeDockerNetwork);
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}

  requiresDockerSocket(): boolean { return this.enabled && (this.graphqlUrl === undefined || (this.jsRuntimeEnabled && this.jsRuntimeUrl === undefined)); }
}

/** ApplicationAutoScaling service settings from the emulator configuration. */
export class ApplicationAutoScalingConfig implements ServiceConfig {
  constructor(
    readonly enabled: boolean = true,
    readonly scheduledActionIntervalSeconds: number = 1
  ) {}

  applyEnvVarsTo(c: FlociContainerTarget): void {
    c.withEnv('FLOCI_SERVICES_APPLICATIONAUTOSCALING_ENABLED', String(this.enabled));
    if (!this.enabled) return;
    c.withEnv('FLOCI_SERVICES_APPLICATIONAUTOSCALING_SCHEDULED_ACTION_INTERVAL_SECONDS', String(this.scheduledActionIntervalSeconds));
  }

  applyExposedPortsTo(_c: FlociContainerTarget): void {}
}
