import fs from 'fs';
import type { StartedNetwork, StartedTestContainer } from 'testcontainers';
import { CONTROL_PLANE, FlociBaseContainer, StartedFlociBaseContainer } from '../core';
import type { BindMount, ContainerFile, CloudDescriptor, ControlPlane, ServiceConfig, ServiceSettingReader } from '../core';
import {
  AcmConfig,
  BatchConfig,
  AmazonMqConfig,
  KinesisAnalyticsConfig,
  RedshiftServerlessConfig,
  ServiceQuotasConfig,
  MwaaConfig,
  RedshiftConfig,
  RedshiftDataConfig,
  BedrockAgentCoreConfig,
  DocumentDbConfig,
  TimestreamInfluxDbConfig,
  VerifiedPermissionsConfig,
  CodePipelineConfig,
  EmrServerlessConfig,
  EmrContainersConfig,
  CloudTrailConfig,
  OrganizationsConfig,
  IdentityStoreConfig,
  ControlTowerConfig,
  MemoryDbConfig,
  SwfConfig,
  CodeArtifactConfig,
  SageMakerConfig,
  SignerConfig,
  RdsDataConfig,
  EmrConfig,
  QuickSightConfig,
  CloudMapConfig,
  CloudControlConfig,
  DsqlConfig,
  ElbConfig,
  IotConfig,
  SsoOidcConfig,
  AppSyncConfig,
  ApplicationAutoScalingConfig,
  AccessAnalyzerConfig,
  AccountConfig,
  AppIntegrationsConfig,
  ApsConfig,
  BcmPricingCalculatorConfig,
  BedrockAgentCoreControlConfig,
  BedrockConfig,
  BudgetsConfig,
  CloudHsmV2Config,
  CodeGuruReviewerConfig,
  CognitoIdentityConfig,
  ComprehendConfig,
  ConnectConfig,
  ControlCatalogConfig,
  DataSyncConfig,
  DetectiveConfig,
  DlmConfig,
  DmsConfig,
  Ec2InstanceConnectConfig,
  EfsConfig,
  ElasticBeanstalkConfig,
  EventBridgeV2Config,
  FisConfig,
  GlobalAcceleratorConfig,
  GuardDutyConfig,
  Inspector2Config,
  IotDataConfig,
  LakeFormationConfig,
  LightsailConfig,
  Macie2Config,
  MarketplaceConfig,
  NetworkFirewallConfig,
  OamConfig,
  PaymentCryptographyConfig,
  RamConfig,
  RekognitionConfig,
  ResourceExplorer2Config,
  ResourceGroupsConfig,
  Route53ResolverConfig,
  RumConfig,
  S3TablesConfig,
  S3VectorsConfig,
  SecurityHubConfig,
  ServiceCatalogConfig,
  SsoAdminConfig,
  TranscribeConfig,
  TranslateConfig,
  WafV2Config,
  XrayConfig,
  ApiGatewayConfig,
  ApiGatewayV2Config,
  AppConfigConfig,
  AppConfigDataConfig,
  AthenaConfig,
  BackupConfig,
  BcmDataExportsConfig,
  BedrockRuntimeConfig,
  CloudFormationConfig,
  CloudFrontConfig,
  CloudWatchLogsConfig,
  CloudWatchMetricsConfig,
  CodeBuildConfig,
  CodeDeployConfig,
  CognitoConfig,
  ConfigServiceConfig,
  CostExplorerConfig,
  CurConfig,
  DynamoDbConfig,
  Ec2Config,
  EcrConfig,
  EcsConfig,
  EksConfig,
  ElastiCacheConfig,
  ElbV2Config,
  EventBridgeConfig,
  FirehoseConfig,
  GlueConfig,
  IamConfig,
  KinesisConfig,
  KmsConfig,
  LambdaConfig,
  MskConfig,
  NeptuneConfig,
  OpenSearchConfig,
  PipesConfig,
  PricingConfig,
  RdsConfig,
  ResourceGroupsTaggingConfig,
  Route53Config,
  S3Config,
  SchedulerConfig,
  SecretsManagerConfig,
  SesConfig,
  SesV2Config,
  SnsConfig,
  SqsConfig,
  SsmConfig,
  StepFunctionsConfig,
  TextractConfig,
  TransferFamilyConfig,
} from './config/services';
import { TlsConfig } from './config/TlsConfig';
import { StorageConfig } from './config/StorageConfig';
import { DuckDbConfig } from './config/DuckDbConfig';

const DEFAULT_IMAGE = 'floci/floci:latest';

/** EMR, EMR Serverless, EMR Containers and Glue spawn sibling containers only when their runner mode is `docker`. */
const needsDockerRunner = (setting: ServiceSettingReader): boolean => {
  const mode = (setting('RUNNER_MODE') ?? '').trim().toLowerCase();
  return mode === 'docker';
};

export type { LogLevel } from '../core';

/** The AWS emulator (`floci/floci`) as data, for the shared core. */
export const AWS: CloudDescriptor = {
  name: 'aws',
  defaultImage: DEFAULT_IMAGE,
  port: 4566,
  envPrefix: 'FLOCI_',
  ...CONTROL_PLANE,
  // Images before 2.6.0 serve everything at the same paths, except the certificate.
  legacyControlPlane: { ...CONTROL_PLANE, tlsCertPath: '/_floci/ca.pem' },
  logLevelEnv: 'QUARKUS_LOG_CATEGORY__IO_GITHUB_HECTORVENT__LEVEL',
  // URLs Floci returns (EMR endpoints and dashboard links) must name the mapped port, not its default.
  baseUrlEnv: 'FLOCI_BASE_URL',
  hostnameEnv: 'FLOCI_HOSTNAME',
  // Services that spawn sibling containers, mirroring requiresDockerSocket() in the Java module.
  socketServices: [
    { token: 'BATCH', spawnsContainers: needsDockerRunner },
    { token: 'AMAZONMQ', mockable: true },
    { token: 'KINESIS_ANALYTICS', mockable: true },
    { token: 'MWAA', mockable: true },
    { token: 'REDSHIFT' },
    { token: 'DOCDB', mockable: true },
    { token: 'TIMESTREAM_INFLUXDB', mockable: true },
    { token: 'VERIFIEDPERMISSIONS', spawnsContainers: setting => !setting('CEDAR_URL') },
    { token: 'MEMORYDB', mockable: true },
    { token: 'CODEARTIFACT' },
    { token: 'SAGEMAKER' },
    // An external DSQL backend uses an existing PostgreSQL server instead of a sibling container.
    { token: 'DSQL', mockable: true, spawnsContainers: setting => (setting('BACKEND') ?? 'docker').trim().toLowerCase() === 'docker' },
    { token: 'APPSYNC', spawnsContainers: setting => !setting('GRAPHQL_URL') || (setting('JS_RUNTIME_ENABLED') !== 'false' && !setting('JS_RUNTIME_URL')) },
    { token: 'ATHENA', mockable: true },
    { token: 'CODEBUILD' },
    { token: 'EC2', mockable: true },
    { token: 'ECR' },
    { token: 'ECS', mockable: true },
    { token: 'EKS', mockable: true },
    { token: 'ELASTICACHE' },
    { token: 'EMR', spawnsContainers: needsDockerRunner },
    { token: 'EMRSERVERLESS', spawnsContainers: needsDockerRunner },
    { token: 'EMRCONTAINERS', spawnsContainers: needsDockerRunner },
    { token: 'GLUE', spawnsContainers: needsDockerRunner },
    { token: 'LAMBDA' },
    { token: 'MSK', mockable: true },
    { token: 'NEPTUNE' },
    { token: 'OPENSEARCH', mockable: true },
    { token: 'RDS' },
  ],
  // RDS clients connect to the endpoint the API returns, so it must be reachable from the host.
  hostSettings: [{ token: 'RDS', setting: 'ENDPOINT_HOST' }],
};

/**
 * Testcontainers module for Floci — a free, open-source local AWS emulator.
 *
 * @example
 * ```ts
 * const floci = await new FlociContainer().start();
 * const s3 = new S3Client({
 *   endpoint: floci.getEndpoint(),
 *   region: floci.getRegion(),
 *   credentials: { accessKeyId: floci.getAccessKey(), secretAccessKey: floci.getSecretKey() },
 *   forcePathStyle: true,
 * });
 * await floci.stop();
 * ```
 */
export class FlociContainer extends FlociBaseContainer {
  static readonly PORT = 4566;
  static readonly DEFAULT_REGION = 'us-east-1';
  static readonly DEFAULT_AVAILABILITY_ZONE = 'us-east-1a';
  static readonly DEFAULT_ACCOUNT_ID = '000000000000';
  static readonly DEFAULT_ACCESS_KEY = 'test';
  static readonly DEFAULT_SECRET_KEY = 'test';
  static readonly STARTUP_TIMEOUT_MS = 120_000;


  private accessAnalyzerConfig = new AccessAnalyzerConfig();
  private accountConfig = new AccountConfig();
  private appIntegrationsConfig = new AppIntegrationsConfig();
  private apsConfig = new ApsConfig();
  private bcmPricingCalculatorConfig = new BcmPricingCalculatorConfig();
  private bedrockAgentCoreControlConfig = new BedrockAgentCoreControlConfig();
  private bedrockConfig = new BedrockConfig();
  private budgetsConfig = new BudgetsConfig();
  private cloudHsmV2Config = new CloudHsmV2Config();
  private codeGuruReviewerConfig = new CodeGuruReviewerConfig();
  private cognitoIdentityConfig = new CognitoIdentityConfig();
  private comprehendConfig = new ComprehendConfig();
  private connectConfig = new ConnectConfig();
  private controlCatalogConfig = new ControlCatalogConfig();
  private dataSyncConfig = new DataSyncConfig();
  private detectiveConfig = new DetectiveConfig();
  private dlmConfig = new DlmConfig();
  private dmsConfig = new DmsConfig();
  private ec2InstanceConnectConfig = new Ec2InstanceConnectConfig();
  private efsConfig = new EfsConfig();
  private elasticBeanstalkConfig = new ElasticBeanstalkConfig();
  private eventBridgeV2Config = new EventBridgeV2Config();
  private fisConfig = new FisConfig();
  private globalAcceleratorConfig = new GlobalAcceleratorConfig();
  private guardDutyConfig = new GuardDutyConfig();
  private inspector2Config = new Inspector2Config();
  private iotDataConfig = new IotDataConfig();
  private lakeFormationConfig = new LakeFormationConfig();
  private lightsailConfig = new LightsailConfig();
  private macie2Config = new Macie2Config();
  private marketplaceConfig = new MarketplaceConfig();
  private networkFirewallConfig = new NetworkFirewallConfig();
  private oamConfig = new OamConfig();
  private paymentCryptographyConfig = new PaymentCryptographyConfig();
  private ramConfig = new RamConfig();
  private rekognitionConfig = new RekognitionConfig();
  private resourceExplorer2Config = new ResourceExplorer2Config();
  private resourceGroupsConfig = new ResourceGroupsConfig();
  private route53ResolverConfig = new Route53ResolverConfig();
  private rumConfig = new RumConfig();
  private s3TablesConfig = new S3TablesConfig();
  private s3VectorsConfig = new S3VectorsConfig();
  private securityHubConfig = new SecurityHubConfig();
  private serviceCatalogConfig = new ServiceCatalogConfig();
  private ssoAdminConfig = new SsoAdminConfig();
  private transcribeConfig = new TranscribeConfig();
  private translateConfig = new TranslateConfig();
  private wafV2Config = new WafV2Config();
  private xrayConfig = new XrayConfig();
  private batchConfig = new BatchConfig();
  private amazonMqConfig = new AmazonMqConfig();
  private kinesisAnalyticsConfig = new KinesisAnalyticsConfig();
  private redshiftServerlessConfig = new RedshiftServerlessConfig();
  private serviceQuotasConfig = new ServiceQuotasConfig();
  private mwaaConfig = new MwaaConfig();
  private redshiftConfig = new RedshiftConfig();
  private redshiftDataConfig = new RedshiftDataConfig();
  private bedrockAgentCoreConfig = new BedrockAgentCoreConfig();
  private documentDbConfig = new DocumentDbConfig();
  private timestreamInfluxDbConfig = new TimestreamInfluxDbConfig();
  private verifiedPermissionsConfig = new VerifiedPermissionsConfig();
  private codePipelineConfig = new CodePipelineConfig();
  private emrServerlessConfig = new EmrServerlessConfig();
  private emrContainersConfig = new EmrContainersConfig();
  private cloudTrailConfig = new CloudTrailConfig();
  private organizationsConfig = new OrganizationsConfig();
  private identityStoreConfig = new IdentityStoreConfig();
  private controlTowerConfig = new ControlTowerConfig();
  private memoryDbConfig = new MemoryDbConfig();
  private swfConfig = new SwfConfig();
  private codeArtifactConfig = new CodeArtifactConfig();
  private sageMakerConfig = new SageMakerConfig();
  private signerConfig = new SignerConfig();
  private rdsDataConfig = new RdsDataConfig();
  private emrConfig = new EmrConfig();
  private quickSightConfig = new QuickSightConfig();
  private cloudMapConfig = new CloudMapConfig();
  private cloudControlConfig = new CloudControlConfig();
  private dsqlConfig = new DsqlConfig();
  private elbConfig = new ElbConfig();
  private iotConfig = new IotConfig();
  private ssoOidcConfig = new SsoOidcConfig();
  private appSyncConfig = new AppSyncConfig();
  private applicationAutoScalingConfig = new ApplicationAutoScalingConfig();
  private acmConfig = new AcmConfig();
  private apiGatewayConfig = new ApiGatewayConfig();
  private apiGatewayV2Config = new ApiGatewayV2Config();
  private appConfigConfig = new AppConfigConfig();
  private appConfigDataConfig = new AppConfigDataConfig();
  private athenaConfig = new AthenaConfig();
  private bedrockRuntimeConfig = new BedrockRuntimeConfig();
  private cloudFormationConfig = new CloudFormationConfig();
  private cloudWatchLogsConfig = new CloudWatchLogsConfig();
  private cloudWatchMetricsConfig = new CloudWatchMetricsConfig();
  private codeBuildConfig = new CodeBuildConfig();
  private codeDeployConfig = new CodeDeployConfig();
  private cognitoConfig = new CognitoConfig();
  private dynamoDbConfig = new DynamoDbConfig();
  private ec2Config = new Ec2Config();
  private ecrConfig = new EcrConfig();
  private ecsConfig = new EcsConfig();
  private eksConfig = new EksConfig();
  private elastiCacheConfig = new ElastiCacheConfig();
  private elbV2Config = new ElbV2Config();
  private eventBridgeConfig = new EventBridgeConfig();
  private firehoseConfig = new FirehoseConfig();
  private glueConfig = new GlueConfig();
  private iamConfig = new IamConfig();
  private kinesisConfig = new KinesisConfig();
  private kmsConfig = new KmsConfig();
  private lambdaConfig = new LambdaConfig();
  private mskConfig = new MskConfig();
  private openSearchConfig = new OpenSearchConfig();
  private pipesConfig = new PipesConfig();
  private rdsConfig = new RdsConfig();
  private resourceGroupsTaggingConfig = new ResourceGroupsTaggingConfig();
  private s3Config = new S3Config();
  private schedulerConfig = new SchedulerConfig();
  private secretsManagerConfig = new SecretsManagerConfig();
  private sesConfig = new SesConfig();
  private sesV2Config = new SesV2Config();
  private snsConfig = new SnsConfig();
  private sqsConfig = new SqsConfig();
  private ssmConfig = new SsmConfig();
  private stepFunctionsConfig = new StepFunctionsConfig();
  private cloudFrontConfig = new CloudFrontConfig();
  private configServiceConfig = new ConfigServiceConfig();
  private backupConfig = new BackupConfig();
  private transferFamilyConfig = new TransferFamilyConfig();
  private route53Config = new Route53Config();
  private textractConfig = new TextractConfig();
  private pricingConfig = new PricingConfig();
  private neptuneConfig = new NeptuneConfig();
  private costExplorerConfig = new CostExplorerConfig();
  private curConfig = new CurConfig();
  private bcmDataExportsConfig = new BcmDataExportsConfig();
  private tlsConfig = new TlsConfig();
  private storageConfig?: StorageConfig;
  private duckDbConfig = new DuckDbConfig();
  private duckImageOwner: 'athena' | 'duck' = 'duck';

  constructor(image = DEFAULT_IMAGE) {
    super(AWS, image);
    this.withEnv('FLOCI_DEFAULT_REGION', FlociContainer.DEFAULT_REGION);
    this.withEnv('FLOCI_DEFAULT_ACCOUNT_ID', FlociContainer.DEFAULT_ACCOUNT_ID);
    this.withEnv('FLOCI_DEFAULT_AVAILABILITY_ZONE', FlociContainer.DEFAULT_AVAILABILITY_ZONE);
    this.applyAllConfigs();
  }





  withRegion(region: string): this {
    return this.withEnv('FLOCI_DEFAULT_REGION', region);
  }

  withAccountId(accountId: string): this {
    return this.withEnv('FLOCI_DEFAULT_ACCOUNT_ID', accountId);
  }

  withAvailabilityZone(zone: string): this {
    return this.withEnv('FLOCI_DEFAULT_AVAILABILITY_ZONE', zone);
  }




  withAcmConfig(config: AcmConfig): this {
    this.replaceConfigEnv(this.acmConfig, config);
    this.acmConfig = config;
    return this;
  }

  getAcmConfig(): AcmConfig { return this.acmConfig; }

  withApiGatewayConfig(config: ApiGatewayConfig): this {
    this.replaceConfigEnv(this.apiGatewayConfig, config);
    this.apiGatewayConfig = config;
    return this;
  }

  getApiGatewayConfig(): ApiGatewayConfig { return this.apiGatewayConfig; }

  withApiGatewayV2Config(config: ApiGatewayV2Config): this {
    this.replaceConfigEnv(this.apiGatewayV2Config, config);
    this.apiGatewayV2Config = config;
    return this;
  }

  getApiGatewayV2Config(): ApiGatewayV2Config { return this.apiGatewayV2Config; }

  withAppConfigConfig(config: AppConfigConfig): this {
    this.replaceConfigEnv(this.appConfigConfig, config);
    this.appConfigConfig = config;
    return this;
  }

  getAppConfigConfig(): AppConfigConfig { return this.appConfigConfig; }

  withAppConfigDataConfig(config: AppConfigDataConfig): this {
    this.replaceConfigEnv(this.appConfigDataConfig, config);
    this.appConfigDataConfig = config;
    return this;
  }

  getAppConfigDataConfig(): AppConfigDataConfig { return this.appConfigDataConfig; }

  withAthenaConfig(config: AthenaConfig): this {
    // Athena's legacy image argument configures the shared Duck backend. Replacing
    // Athena must not remove a later DuckDbConfig, even when both images are equal.
    const previous = this.duckImageOwner === 'athena' ? this.athenaConfig
      : new AthenaConfig(this.athenaConfig.enabled, this.athenaConfig.mock);
    this.replaceConfigEnv(previous, config);
    if (config.enabled && config.defaultImage !== undefined) {
      this.duckImageOwner = 'athena';
    } else if (this.envVars.FLOCI_SERVICES_DUCK_DEFAULT_IMAGE === undefined) {
      this.withEnv('FLOCI_SERVICES_DUCK_DEFAULT_IMAGE', this.duckDbConfig.defaultImage);
      this.duckImageOwner = 'duck';
    }
    this.athenaConfig = config;
    return this;
  }

  getAthenaConfig(): AthenaConfig { return this.athenaConfig; }

  withBedrockRuntimeConfig(config: BedrockRuntimeConfig): this {
    this.replaceConfigEnv(this.bedrockRuntimeConfig, config);
    this.bedrockRuntimeConfig = config;
    return this;
  }

  getBedrockRuntimeConfig(): BedrockRuntimeConfig { return this.bedrockRuntimeConfig; }

  withCloudFormationConfig(config: CloudFormationConfig): this {
    this.replaceConfigEnv(this.cloudFormationConfig, config);
    this.cloudFormationConfig = config;
    return this;
  }

  getCloudFormationConfig(): CloudFormationConfig { return this.cloudFormationConfig; }

  withCloudWatchLogsConfig(config: CloudWatchLogsConfig): this {
    this.replaceConfigEnv(this.cloudWatchLogsConfig, config);
    this.cloudWatchLogsConfig = config;
    return this;
  }

  getCloudWatchLogsConfig(): CloudWatchLogsConfig { return this.cloudWatchLogsConfig; }

  withCloudWatchMetricsConfig(config: CloudWatchMetricsConfig): this {
    this.replaceConfigEnv(this.cloudWatchMetricsConfig, config);
    this.cloudWatchMetricsConfig = config;
    return this;
  }

  getCloudWatchMetricsConfig(): CloudWatchMetricsConfig { return this.cloudWatchMetricsConfig; }

  withCodeBuildConfig(config: CodeBuildConfig): this {
    this.replaceConfigEnv(this.codeBuildConfig, config);
    this.codeBuildConfig = config;
    return this;
  }

  getCodeBuildConfig(): CodeBuildConfig { return this.codeBuildConfig; }

  withCodeDeployConfig(config: CodeDeployConfig): this {
    this.replaceConfigEnv(this.codeDeployConfig, config);
    this.codeDeployConfig = config;
    return this;
  }

  getCodeDeployConfig(): CodeDeployConfig { return this.codeDeployConfig; }

  withCognitoConfig(config: CognitoConfig): this {
    this.replaceConfigEnv(this.cognitoConfig, config);
    this.cognitoConfig = config;
    return this;
  }

  getCognitoConfig(): CognitoConfig { return this.cognitoConfig; }

  withDynamoDbConfig(config: DynamoDbConfig): this {
    this.replaceConfigEnv(this.dynamoDbConfig, config);
    this.dynamoDbConfig = config;
    return this;
  }

  getDynamoDbConfig(): DynamoDbConfig { return this.dynamoDbConfig; }

  withEc2Config(config: Ec2Config): this {
    this.replaceConfigEnv(this.ec2Config, config);
    this.ec2Config = config;
    this.updatePortConfig('ec2', config);
    return this;
  }

  getEc2Config(): Ec2Config { return this.ec2Config; }

  withEcrConfig(config: EcrConfig): this {
    this.replaceConfigEnv(this.ecrConfig, config);
    this.ecrConfig = config;
    this.updatePortConfig('ecr', config);
    return this;
  }

  getEcrConfig(): EcrConfig { return this.ecrConfig; }

  withEcsConfig(config: EcsConfig): this {
    this.replaceConfigEnv(this.ecsConfig, config);
    this.ecsConfig = config;
    return this;
  }

  getEcsConfig(): EcsConfig { return this.ecsConfig; }

  withEksConfig(config: EksConfig): this {
    this.replaceConfigEnv(this.eksConfig, config);
    this.eksConfig = config;
    this.updatePortConfig('eks', config);
    return this;
  }

  getEksConfig(): EksConfig { return this.eksConfig; }

  withElastiCacheConfig(config: ElastiCacheConfig): this {
    this.replaceConfigEnv(this.elastiCacheConfig, config);
    this.elastiCacheConfig = config;
    this.updatePortConfig('elasticache', config);
    return this;
  }

  getElastiCacheConfig(): ElastiCacheConfig { return this.elastiCacheConfig; }

  withElbV2Config(config: ElbV2Config): this {
    this.replaceConfigEnv(this.elbV2Config, config);
    this.elbV2Config = config;
    this.updatePortConfig('elbv2', config);
    return this;
  }

  getElbV2Config(): ElbV2Config { return this.elbV2Config; }

  withEventBridgeConfig(config: EventBridgeConfig): this {
    this.replaceConfigEnv(this.eventBridgeConfig, config);
    this.eventBridgeConfig = config;
    return this;
  }

  getEventBridgeConfig(): EventBridgeConfig { return this.eventBridgeConfig; }

  withFirehoseConfig(config: FirehoseConfig): this {
    this.replaceConfigEnv(this.firehoseConfig, config);
    this.firehoseConfig = config;
    return this;
  }

  getFirehoseConfig(): FirehoseConfig { return this.firehoseConfig; }

  withGlueConfig(config: GlueConfig): this {
    this.replaceConfigEnv(this.glueConfig, config);
    this.glueConfig = config;
    return this;
  }

  getGlueConfig(): GlueConfig { return this.glueConfig; }

  withIamConfig(config: IamConfig): this {
    this.replaceConfigEnv(this.iamConfig, config);
    this.iamConfig = config;
    return this;
  }

  getIamConfig(): IamConfig { return this.iamConfig; }

  withKinesisConfig(config: KinesisConfig): this {
    this.replaceConfigEnv(this.kinesisConfig, config);
    this.kinesisConfig = config;
    return this;
  }

  getKinesisConfig(): KinesisConfig { return this.kinesisConfig; }

  withKmsConfig(config: KmsConfig): this {
    this.replaceConfigEnv(this.kmsConfig, config);
    this.kmsConfig = config;
    return this;
  }

  getKmsConfig(): KmsConfig { return this.kmsConfig; }

  withLambdaConfig(config: LambdaConfig): this {
    this.replaceConfigEnv(this.lambdaConfig, config);
    this.lambdaConfig = config;
    this.updatePortConfig('lambda', config);
    return this;
  }

  getLambdaConfig(): LambdaConfig { return this.lambdaConfig; }

  withMskConfig(config: MskConfig): this {
    this.replaceConfigEnv(this.mskConfig, config);
    this.mskConfig = config;
    this.updatePortConfig('msk', config);
    return this;
  }

  getMskConfig(): MskConfig { return this.mskConfig; }

  withOpenSearchConfig(config: OpenSearchConfig): this {
    this.replaceConfigEnv(this.openSearchConfig, config);
    this.openSearchConfig = config;
    this.updatePortConfig('opensearch', config);
    return this;
  }

  getOpenSearchConfig(): OpenSearchConfig { return this.openSearchConfig; }

  withPipesConfig(config: PipesConfig): this {
    this.replaceConfigEnv(this.pipesConfig, config);
    this.pipesConfig = config;
    return this;
  }

  getPipesConfig(): PipesConfig { return this.pipesConfig; }

  withRdsConfig(config: RdsConfig): this {
    // A host the previous RdsConfig wrote belongs to that config: a new one without a host drops
    // it, so the Docker-host default applies. A host set any other way (withEnv) is the caller's
    // and stays.
    const hostKey = 'FLOCI_SERVICES_RDS_ENDPOINT_HOST';
    if (!config.endpointHost && this.rdsConfig.endpointHost && this.envVars[hostKey] === this.rdsConfig.endpointHost) {
      delete this.envVars[hostKey];
    }
    this.replaceConfigEnv(this.rdsConfig, config);
    this.rdsConfig = config;
    this.updatePortConfig('rds', config);
    return this;
  }

  getRdsConfig(): RdsConfig { return this.rdsConfig; }

  withResourceGroupsTaggingConfig(config: ResourceGroupsTaggingConfig): this {
    this.replaceConfigEnv(this.resourceGroupsTaggingConfig, config);
    this.resourceGroupsTaggingConfig = config;
    return this;
  }

  getResourceGroupsTaggingConfig(): ResourceGroupsTaggingConfig { return this.resourceGroupsTaggingConfig; }

  withS3Config(config: S3Config): this {
    this.replaceConfigEnv(this.s3Config, config);
    this.s3Config = config;
    return this;
  }

  getS3Config(): S3Config { return this.s3Config; }

  withSchedulerConfig(config: SchedulerConfig): this {
    this.replaceConfigEnv(this.schedulerConfig, config);
    this.schedulerConfig = config;
    return this;
  }

  getSchedulerConfig(): SchedulerConfig { return this.schedulerConfig; }

  withSecretsManagerConfig(config: SecretsManagerConfig): this {
    this.replaceConfigEnv(this.secretsManagerConfig, config);
    this.secretsManagerConfig = config;
    return this;
  }

  getSecretsManagerConfig(): SecretsManagerConfig { return this.secretsManagerConfig; }

  withSesConfig(config: SesConfig): this {
    this.replaceConfigEnv(this.sesConfig, config);
    this.sesConfig = config;
    this.sesV2Config = new SesV2Config(config.enabled);
    return this;
  }

  getSesConfig(): SesConfig { return this.sesConfig; }

  withSesV2Config(config: SesV2Config): this {
    this.withSesConfig(new SesConfig(config.enabled, this.sesConfig.smtpHost, this.sesConfig.smtpPort, this.sesConfig.smtpUser, this.sesConfig.smtpPass, this.sesConfig.smtpStarttls));
    this.sesV2Config = config;
    return this;
  }

  getSesV2Config(): SesV2Config { return this.sesV2Config; }

  withSnsConfig(config: SnsConfig): this {
    this.replaceConfigEnv(this.snsConfig, config);
    this.snsConfig = config;
    return this;
  }

  getSnsConfig(): SnsConfig { return this.snsConfig; }

  withSqsConfig(config: SqsConfig): this {
    this.replaceConfigEnv(this.sqsConfig, config);
    this.sqsConfig = config;
    return this;
  }

  getSqsConfig(): SqsConfig { return this.sqsConfig; }

  withSsmConfig(config: SsmConfig): this {
    this.replaceConfigEnv(this.ssmConfig, config);
    this.ssmConfig = config;
    return this;
  }

  getSsmConfig(): SsmConfig { return this.ssmConfig; }

  withStepFunctionsConfig(config: StepFunctionsConfig): this {
    this.replaceConfigEnv(this.stepFunctionsConfig, config);
    this.stepFunctionsConfig = config;
    return this;
  }

  getStepFunctionsConfig(): StepFunctionsConfig { return this.stepFunctionsConfig; }

  withCloudFrontConfig(config: CloudFrontConfig): this {
    this.replaceConfigEnv(this.cloudFrontConfig, config);
    this.cloudFrontConfig = config;
    return this;
  }

  getCloudFrontConfig(): CloudFrontConfig { return this.cloudFrontConfig; }

  withConfigServiceConfig(config: ConfigServiceConfig): this {
    this.replaceConfigEnv(this.configServiceConfig, config);
    this.configServiceConfig = config;
    return this;
  }

  getConfigServiceConfig(): ConfigServiceConfig { return this.configServiceConfig; }

  withBackupConfig(config: BackupConfig): this {
    this.replaceConfigEnv(this.backupConfig, config);
    this.backupConfig = config;
    return this;
  }

  getBackupConfig(): BackupConfig { return this.backupConfig; }

  withTransferFamilyConfig(config: TransferFamilyConfig): this {
    this.replaceConfigEnv(this.transferFamilyConfig, config);
    this.transferFamilyConfig = config;
    return this;
  }

  getTransferFamilyConfig(): TransferFamilyConfig { return this.transferFamilyConfig; }

  withRoute53Config(config: Route53Config): this {
    this.replaceConfigEnv(this.route53Config, config);
    this.route53Config = config;
    return this;
  }

  getRoute53Config(): Route53Config { return this.route53Config; }

  withTextractConfig(config: TextractConfig): this {
    this.replaceConfigEnv(this.textractConfig, config);
    this.textractConfig = config;
    return this;
  }

  getTextractConfig(): TextractConfig { return this.textractConfig; }

  withPricingConfig(config: PricingConfig): this {
    this.replaceConfigEnv(this.pricingConfig, config);
    this.pricingConfig = config;
    return this;
  }

  getPricingConfig(): PricingConfig { return this.pricingConfig; }

  withNeptuneConfig(config: NeptuneConfig): this {
    this.replaceConfigEnv(this.neptuneConfig, config);
    this.neptuneConfig = config;
    this.updatePortConfig('neptune', config);
    return this;
  }

  getNeptuneConfig(): NeptuneConfig { return this.neptuneConfig; }

  withCostExplorerConfig(config: CostExplorerConfig): this {
    this.replaceConfigEnv(this.costExplorerConfig, config);
    this.costExplorerConfig = config;
    return this;
  }

  getCostExplorerConfig(): CostExplorerConfig { return this.costExplorerConfig; }

  withCurConfig(config: CurConfig): this {
    this.replaceConfigEnv(this.curConfig, config);
    this.curConfig = config;
    return this;
  }

  getCurConfig(): CurConfig { return this.curConfig; }

  withBcmDataExportsConfig(config: BcmDataExportsConfig): this {
    this.replaceConfigEnv(this.bcmDataExportsConfig, config);
    this.bcmDataExportsConfig = config;
    return this;
  }

  getBcmDataExportsConfig(): BcmDataExportsConfig { return this.bcmDataExportsConfig; }

  withTlsConfig(config: TlsConfig): this {
    this.replaceConfigEnv(this.tlsConfig, config);
    this.tlsConfig = config;
    this.refreshExposedPorts();
    return this;
  }

  getTlsConfig(): TlsConfig { return this.tlsConfig; }

  withStorageConfig(config: StorageConfig): this {
    this.storageConfig = config;
    config.applyEnvVarsTo(this);
    return this;
  }

  getStorageConfig(): StorageConfig | undefined { return this.storageConfig; }

  withDuckDbConfig(config: DuckDbConfig): this {
    this.replaceConfigEnv(this.duckDbConfig, config);
    this.duckDbConfig = config;
    this.duckImageOwner = 'duck';
    return this;
  }

  getDuckDbConfig(): DuckDbConfig { return this.duckDbConfig; }


  protected extraContainerFiles(): readonly ContainerFile[] {
    return [...this.ec2Config.containerFiles(), ...this.stepFunctionsConfig.containerFiles()];
  }

  protected extraBindMounts(): BindMount[] {
    return this.storageConfig?.hostPersistentPath
      ? [{ source: this.storageConfig.hostPersistentPath, target: '/app/data', mode: 'rw' }]
      : [];
  }

  withAccessAnalyzerConfig(config: AccessAnalyzerConfig): this {
    this.replaceConfigEnv(this.accessAnalyzerConfig, config);
    this.accessAnalyzerConfig = config;
    return this;
  }

  getAccessAnalyzerConfig(): AccessAnalyzerConfig { return this.accessAnalyzerConfig; }

  withAccountConfig(config: AccountConfig): this {
    this.replaceConfigEnv(this.accountConfig, config);
    this.accountConfig = config;
    return this;
  }

  getAccountConfig(): AccountConfig { return this.accountConfig; }

  withAppIntegrationsConfig(config: AppIntegrationsConfig): this {
    this.replaceConfigEnv(this.appIntegrationsConfig, config);
    this.appIntegrationsConfig = config;
    return this;
  }

  getAppIntegrationsConfig(): AppIntegrationsConfig { return this.appIntegrationsConfig; }

  withApsConfig(config: ApsConfig): this {
    this.replaceConfigEnv(this.apsConfig, config);
    this.apsConfig = config;
    return this;
  }

  getApsConfig(): ApsConfig { return this.apsConfig; }

  withBcmPricingCalculatorConfig(config: BcmPricingCalculatorConfig): this {
    this.replaceConfigEnv(this.bcmPricingCalculatorConfig, config);
    this.bcmPricingCalculatorConfig = config;
    return this;
  }

  getBcmPricingCalculatorConfig(): BcmPricingCalculatorConfig { return this.bcmPricingCalculatorConfig; }

  withBedrockAgentCoreControlConfig(config: BedrockAgentCoreControlConfig): this {
    this.replaceConfigEnv(this.bedrockAgentCoreControlConfig, config);
    this.bedrockAgentCoreControlConfig = config;
    return this;
  }

  getBedrockAgentCoreControlConfig(): BedrockAgentCoreControlConfig { return this.bedrockAgentCoreControlConfig; }

  withBedrockConfig(config: BedrockConfig): this {
    this.replaceConfigEnv(this.bedrockConfig, config);
    this.bedrockConfig = config;
    return this;
  }

  getBedrockConfig(): BedrockConfig { return this.bedrockConfig; }

  withBudgetsConfig(config: BudgetsConfig): this {
    this.replaceConfigEnv(this.budgetsConfig, config);
    this.budgetsConfig = config;
    return this;
  }

  getBudgetsConfig(): BudgetsConfig { return this.budgetsConfig; }

  withCloudHsmV2Config(config: CloudHsmV2Config): this {
    this.replaceConfigEnv(this.cloudHsmV2Config, config);
    this.cloudHsmV2Config = config;
    return this;
  }

  getCloudHsmV2Config(): CloudHsmV2Config { return this.cloudHsmV2Config; }

  withCodeGuruReviewerConfig(config: CodeGuruReviewerConfig): this {
    this.replaceConfigEnv(this.codeGuruReviewerConfig, config);
    this.codeGuruReviewerConfig = config;
    return this;
  }

  getCodeGuruReviewerConfig(): CodeGuruReviewerConfig { return this.codeGuruReviewerConfig; }

  withCognitoIdentityConfig(config: CognitoIdentityConfig): this {
    this.replaceConfigEnv(this.cognitoIdentityConfig, config);
    this.cognitoIdentityConfig = config;
    return this;
  }

  getCognitoIdentityConfig(): CognitoIdentityConfig { return this.cognitoIdentityConfig; }

  withComprehendConfig(config: ComprehendConfig): this {
    this.replaceConfigEnv(this.comprehendConfig, config);
    this.comprehendConfig = config;
    return this;
  }

  getComprehendConfig(): ComprehendConfig { return this.comprehendConfig; }

  withConnectConfig(config: ConnectConfig): this {
    this.replaceConfigEnv(this.connectConfig, config);
    this.connectConfig = config;
    return this;
  }

  getConnectConfig(): ConnectConfig { return this.connectConfig; }

  withControlCatalogConfig(config: ControlCatalogConfig): this {
    this.replaceConfigEnv(this.controlCatalogConfig, config);
    this.controlCatalogConfig = config;
    return this;
  }

  getControlCatalogConfig(): ControlCatalogConfig { return this.controlCatalogConfig; }

  withDataSyncConfig(config: DataSyncConfig): this {
    this.replaceConfigEnv(this.dataSyncConfig, config);
    this.dataSyncConfig = config;
    return this;
  }

  getDataSyncConfig(): DataSyncConfig { return this.dataSyncConfig; }

  withDetectiveConfig(config: DetectiveConfig): this {
    this.replaceConfigEnv(this.detectiveConfig, config);
    this.detectiveConfig = config;
    return this;
  }

  getDetectiveConfig(): DetectiveConfig { return this.detectiveConfig; }

  withDlmConfig(config: DlmConfig): this {
    this.replaceConfigEnv(this.dlmConfig, config);
    this.dlmConfig = config;
    return this;
  }

  getDlmConfig(): DlmConfig { return this.dlmConfig; }

  withDmsConfig(config: DmsConfig): this {
    this.replaceConfigEnv(this.dmsConfig, config);
    this.dmsConfig = config;
    return this;
  }

  getDmsConfig(): DmsConfig { return this.dmsConfig; }

  withEc2InstanceConnectConfig(config: Ec2InstanceConnectConfig): this {
    this.replaceConfigEnv(this.ec2InstanceConnectConfig, config);
    this.ec2InstanceConnectConfig = config;
    return this;
  }

  getEc2InstanceConnectConfig(): Ec2InstanceConnectConfig { return this.ec2InstanceConnectConfig; }

  withEfsConfig(config: EfsConfig): this {
    this.replaceConfigEnv(this.efsConfig, config);
    this.efsConfig = config;
    return this;
  }

  getEfsConfig(): EfsConfig { return this.efsConfig; }

  withElasticBeanstalkConfig(config: ElasticBeanstalkConfig): this {
    this.replaceConfigEnv(this.elasticBeanstalkConfig, config);
    this.elasticBeanstalkConfig = config;
    return this;
  }

  getElasticBeanstalkConfig(): ElasticBeanstalkConfig { return this.elasticBeanstalkConfig; }

  withEventBridgeV2Config(config: EventBridgeV2Config): this {
    this.replaceConfigEnv(this.eventBridgeV2Config, config);
    this.eventBridgeV2Config = config;
    return this;
  }

  getEventBridgeV2Config(): EventBridgeV2Config { return this.eventBridgeV2Config; }

  withFisConfig(config: FisConfig): this {
    this.replaceConfigEnv(this.fisConfig, config);
    this.fisConfig = config;
    return this;
  }

  getFisConfig(): FisConfig { return this.fisConfig; }

  withGlobalAcceleratorConfig(config: GlobalAcceleratorConfig): this {
    this.replaceConfigEnv(this.globalAcceleratorConfig, config);
    this.globalAcceleratorConfig = config;
    return this;
  }

  getGlobalAcceleratorConfig(): GlobalAcceleratorConfig { return this.globalAcceleratorConfig; }

  withGuardDutyConfig(config: GuardDutyConfig): this {
    this.replaceConfigEnv(this.guardDutyConfig, config);
    this.guardDutyConfig = config;
    return this;
  }

  getGuardDutyConfig(): GuardDutyConfig { return this.guardDutyConfig; }

  withInspector2Config(config: Inspector2Config): this {
    this.replaceConfigEnv(this.inspector2Config, config);
    this.inspector2Config = config;
    return this;
  }

  getInspector2Config(): Inspector2Config { return this.inspector2Config; }

  withIotDataConfig(config: IotDataConfig): this {
    this.replaceConfigEnv(this.iotDataConfig, config);
    this.iotDataConfig = config;
    return this;
  }

  getIotDataConfig(): IotDataConfig { return this.iotDataConfig; }

  withLakeFormationConfig(config: LakeFormationConfig): this {
    this.replaceConfigEnv(this.lakeFormationConfig, config);
    this.lakeFormationConfig = config;
    return this;
  }

  getLakeFormationConfig(): LakeFormationConfig { return this.lakeFormationConfig; }

  withLightsailConfig(config: LightsailConfig): this {
    this.replaceConfigEnv(this.lightsailConfig, config);
    this.lightsailConfig = config;
    return this;
  }

  getLightsailConfig(): LightsailConfig { return this.lightsailConfig; }

  withMacie2Config(config: Macie2Config): this {
    this.replaceConfigEnv(this.macie2Config, config);
    this.macie2Config = config;
    return this;
  }

  getMacie2Config(): Macie2Config { return this.macie2Config; }

  withMarketplaceConfig(config: MarketplaceConfig): this {
    this.replaceConfigEnv(this.marketplaceConfig, config);
    this.marketplaceConfig = config;
    return this;
  }

  getMarketplaceConfig(): MarketplaceConfig { return this.marketplaceConfig; }

  withNetworkFirewallConfig(config: NetworkFirewallConfig): this {
    this.replaceConfigEnv(this.networkFirewallConfig, config);
    this.networkFirewallConfig = config;
    return this;
  }

  getNetworkFirewallConfig(): NetworkFirewallConfig { return this.networkFirewallConfig; }

  withOamConfig(config: OamConfig): this {
    this.replaceConfigEnv(this.oamConfig, config);
    this.oamConfig = config;
    return this;
  }

  getOamConfig(): OamConfig { return this.oamConfig; }

  withPaymentCryptographyConfig(config: PaymentCryptographyConfig): this {
    this.replaceConfigEnv(this.paymentCryptographyConfig, config);
    this.paymentCryptographyConfig = config;
    return this;
  }

  getPaymentCryptographyConfig(): PaymentCryptographyConfig { return this.paymentCryptographyConfig; }

  withRamConfig(config: RamConfig): this {
    this.replaceConfigEnv(this.ramConfig, config);
    this.ramConfig = config;
    return this;
  }

  getRamConfig(): RamConfig { return this.ramConfig; }

  withRekognitionConfig(config: RekognitionConfig): this {
    this.replaceConfigEnv(this.rekognitionConfig, config);
    this.rekognitionConfig = config;
    return this;
  }

  getRekognitionConfig(): RekognitionConfig { return this.rekognitionConfig; }

  withResourceExplorer2Config(config: ResourceExplorer2Config): this {
    this.replaceConfigEnv(this.resourceExplorer2Config, config);
    this.resourceExplorer2Config = config;
    return this;
  }

  getResourceExplorer2Config(): ResourceExplorer2Config { return this.resourceExplorer2Config; }

  withResourceGroupsConfig(config: ResourceGroupsConfig): this {
    this.replaceConfigEnv(this.resourceGroupsConfig, config);
    this.resourceGroupsConfig = config;
    return this;
  }

  getResourceGroupsConfig(): ResourceGroupsConfig { return this.resourceGroupsConfig; }

  withRoute53ResolverConfig(config: Route53ResolverConfig): this {
    this.replaceConfigEnv(this.route53ResolverConfig, config);
    this.route53ResolverConfig = config;
    return this;
  }

  getRoute53ResolverConfig(): Route53ResolverConfig { return this.route53ResolverConfig; }

  withRumConfig(config: RumConfig): this {
    this.replaceConfigEnv(this.rumConfig, config);
    this.rumConfig = config;
    return this;
  }

  getRumConfig(): RumConfig { return this.rumConfig; }

  withS3TablesConfig(config: S3TablesConfig): this {
    this.replaceConfigEnv(this.s3TablesConfig, config);
    this.s3TablesConfig = config;
    return this;
  }

  getS3TablesConfig(): S3TablesConfig { return this.s3TablesConfig; }

  withS3VectorsConfig(config: S3VectorsConfig): this {
    this.replaceConfigEnv(this.s3VectorsConfig, config);
    this.s3VectorsConfig = config;
    return this;
  }

  getS3VectorsConfig(): S3VectorsConfig { return this.s3VectorsConfig; }

  withSecurityHubConfig(config: SecurityHubConfig): this {
    this.replaceConfigEnv(this.securityHubConfig, config);
    this.securityHubConfig = config;
    return this;
  }

  getSecurityHubConfig(): SecurityHubConfig { return this.securityHubConfig; }

  withServiceCatalogConfig(config: ServiceCatalogConfig): this {
    this.replaceConfigEnv(this.serviceCatalogConfig, config);
    this.serviceCatalogConfig = config;
    return this;
  }

  getServiceCatalogConfig(): ServiceCatalogConfig { return this.serviceCatalogConfig; }

  withSsoAdminConfig(config: SsoAdminConfig): this {
    this.replaceConfigEnv(this.ssoAdminConfig, config);
    this.ssoAdminConfig = config;
    return this;
  }

  getSsoAdminConfig(): SsoAdminConfig { return this.ssoAdminConfig; }

  withTranscribeConfig(config: TranscribeConfig): this {
    this.replaceConfigEnv(this.transcribeConfig, config);
    this.transcribeConfig = config;
    return this;
  }

  getTranscribeConfig(): TranscribeConfig { return this.transcribeConfig; }

  withTranslateConfig(config: TranslateConfig): this {
    this.replaceConfigEnv(this.translateConfig, config);
    this.translateConfig = config;
    return this;
  }

  getTranslateConfig(): TranslateConfig { return this.translateConfig; }

  withWafV2Config(config: WafV2Config): this {
    this.replaceConfigEnv(this.wafV2Config, config);
    this.wafV2Config = config;
    return this;
  }

  getWafV2Config(): WafV2Config { return this.wafV2Config; }

  withXrayConfig(config: XrayConfig): this {
    this.replaceConfigEnv(this.xrayConfig, config);
    this.xrayConfig = config;
    return this;
  }

  getXrayConfig(): XrayConfig { return this.xrayConfig; }

  /** Disable every typed AWS service; explicit caller environment settings take precedence. */
  disableAllServices(): this {
    this.withBatchConfig(new BatchConfig(false));
    this.withAmazonMqConfig(new AmazonMqConfig(false));
    this.withKinesisAnalyticsConfig(new KinesisAnalyticsConfig(false));
    this.withRedshiftServerlessConfig(new RedshiftServerlessConfig(false));
    this.withServiceQuotasConfig(new ServiceQuotasConfig(false));
    this.withMwaaConfig(new MwaaConfig(false));
    this.withRedshiftConfig(new RedshiftConfig(false));
    this.withRedshiftDataConfig(new RedshiftDataConfig(false));
    this.withBedrockAgentCoreConfig(new BedrockAgentCoreConfig(false));
    this.withDocumentDbConfig(new DocumentDbConfig(false));
    this.withTimestreamInfluxDbConfig(new TimestreamInfluxDbConfig(false));
    this.withVerifiedPermissionsConfig(new VerifiedPermissionsConfig(false));
    this.withCodePipelineConfig(new CodePipelineConfig(false));
    this.withEmrServerlessConfig(new EmrServerlessConfig(false));
    this.withEmrContainersConfig(new EmrContainersConfig(false));
    this.withCloudTrailConfig(new CloudTrailConfig(false));
    this.withOrganizationsConfig(new OrganizationsConfig(false));
    this.withIdentityStoreConfig(new IdentityStoreConfig(false));
    this.withControlTowerConfig(new ControlTowerConfig(false));
    this.withMemoryDbConfig(new MemoryDbConfig(false));
    this.withSwfConfig(new SwfConfig(false));
    this.withCodeArtifactConfig(new CodeArtifactConfig(false));
    this.withSageMakerConfig(new SageMakerConfig(false));
    this.withSignerConfig(new SignerConfig(false));
    this.withRdsDataConfig(new RdsDataConfig(false));
    this.withEmrConfig(new EmrConfig(false));
    this.withQuickSightConfig(new QuickSightConfig(false));
    this.withCloudMapConfig(new CloudMapConfig(false));
    this.withCloudControlConfig(new CloudControlConfig(false));
    this.withDsqlConfig(new DsqlConfig(false));
    this.withElbConfig(new ElbConfig(false));
    this.withIotConfig(new IotConfig(false));
    this.withSsoOidcConfig(new SsoOidcConfig(false));
    this.withAppSyncConfig(new AppSyncConfig(false));
    this.withApplicationAutoScalingConfig(new ApplicationAutoScalingConfig(false));
    this.withAccessAnalyzerConfig(new AccessAnalyzerConfig(false));
    this.withAccountConfig(new AccountConfig(false));
    this.withAppIntegrationsConfig(new AppIntegrationsConfig(false));
    this.withApsConfig(new ApsConfig(false));
    this.withBcmPricingCalculatorConfig(new BcmPricingCalculatorConfig(false));
    this.withBedrockAgentCoreControlConfig(new BedrockAgentCoreControlConfig(false));
    this.withBedrockConfig(new BedrockConfig(false));
    this.withBudgetsConfig(new BudgetsConfig(false));
    this.withCloudHsmV2Config(new CloudHsmV2Config(false));
    this.withCodeGuruReviewerConfig(new CodeGuruReviewerConfig(false));
    this.withCognitoIdentityConfig(new CognitoIdentityConfig(false));
    this.withComprehendConfig(new ComprehendConfig(false));
    this.withConnectConfig(new ConnectConfig(false));
    this.withControlCatalogConfig(new ControlCatalogConfig(false));
    this.withDataSyncConfig(new DataSyncConfig(false));
    this.withDetectiveConfig(new DetectiveConfig(false));
    this.withDlmConfig(new DlmConfig(false));
    this.withDmsConfig(new DmsConfig(false));
    this.withEc2InstanceConnectConfig(new Ec2InstanceConnectConfig(false));
    this.withEfsConfig(new EfsConfig(false));
    this.withElasticBeanstalkConfig(new ElasticBeanstalkConfig(false));
    this.withEventBridgeV2Config(new EventBridgeV2Config(false));
    this.withFisConfig(new FisConfig(false));
    this.withGlobalAcceleratorConfig(new GlobalAcceleratorConfig(false));
    this.withGuardDutyConfig(new GuardDutyConfig(false));
    this.withInspector2Config(new Inspector2Config(false));
    this.withIotDataConfig(new IotDataConfig(false));
    this.withLakeFormationConfig(new LakeFormationConfig(false));
    this.withLightsailConfig(new LightsailConfig(false));
    this.withMacie2Config(new Macie2Config(false));
    this.withMarketplaceConfig(new MarketplaceConfig(false));
    this.withNetworkFirewallConfig(new NetworkFirewallConfig(false));
    this.withOamConfig(new OamConfig(false));
    this.withPaymentCryptographyConfig(new PaymentCryptographyConfig(false));
    this.withRamConfig(new RamConfig(false));
    this.withRekognitionConfig(new RekognitionConfig(false));
    this.withResourceExplorer2Config(new ResourceExplorer2Config(false));
    this.withResourceGroupsConfig(new ResourceGroupsConfig(false));
    this.withRoute53ResolverConfig(new Route53ResolverConfig(false));
    this.withRumConfig(new RumConfig(false));
    this.withS3TablesConfig(new S3TablesConfig(false));
    this.withS3VectorsConfig(new S3VectorsConfig(false));
    this.withSecurityHubConfig(new SecurityHubConfig(false));
    this.withServiceCatalogConfig(new ServiceCatalogConfig(false));
    this.withSsoAdminConfig(new SsoAdminConfig(false));
    this.withTranscribeConfig(new TranscribeConfig(false));
    this.withTranslateConfig(new TranslateConfig(false));
    this.withWafV2Config(new WafV2Config(false));
    this.withXrayConfig(new XrayConfig(false));
    this.withAcmConfig(new AcmConfig(false));
    this.withApiGatewayConfig(new ApiGatewayConfig(false));
    this.withApiGatewayV2Config(new ApiGatewayV2Config(false));
    this.withAppConfigConfig(new AppConfigConfig(false));
    this.withAppConfigDataConfig(new AppConfigDataConfig(false));
    this.withAthenaConfig(new AthenaConfig(false));
    this.withBedrockRuntimeConfig(new BedrockRuntimeConfig(false));
    this.withCloudFormationConfig(new CloudFormationConfig(false));
    this.withCloudWatchLogsConfig(new CloudWatchLogsConfig(false));
    this.withCloudWatchMetricsConfig(new CloudWatchMetricsConfig(false));
    this.withCodeBuildConfig(new CodeBuildConfig(false));
    this.withCodeDeployConfig(new CodeDeployConfig(false));
    this.withCognitoConfig(new CognitoConfig(false));
    this.withDynamoDbConfig(new DynamoDbConfig(false));
    this.withEc2Config(new Ec2Config(false));
    this.withEcrConfig(new EcrConfig(false));
    this.withEcsConfig(new EcsConfig(false));
    this.withEksConfig(new EksConfig(false));
    this.withElastiCacheConfig(new ElastiCacheConfig(false));
    this.withElbV2Config(new ElbV2Config(false));
    this.withEventBridgeConfig(new EventBridgeConfig(false));
    this.withFirehoseConfig(new FirehoseConfig(false));
    this.withGlueConfig(new GlueConfig(false));
    this.withIamConfig(new IamConfig(false));
    this.withKinesisConfig(new KinesisConfig(false));
    this.withKmsConfig(new KmsConfig(false));
    this.withLambdaConfig(new LambdaConfig(false));
    this.withMskConfig(new MskConfig(false));
    this.withOpenSearchConfig(new OpenSearchConfig(false));
    this.withPipesConfig(new PipesConfig(false));
    this.withRdsConfig(new RdsConfig(false));
    this.withResourceGroupsTaggingConfig(new ResourceGroupsTaggingConfig(false));
    this.withS3Config(new S3Config(false));
    this.withSchedulerConfig(new SchedulerConfig(false));
    this.withSecretsManagerConfig(new SecretsManagerConfig(false));
    this.withSesConfig(new SesConfig(false));
    this.withSesV2Config(new SesV2Config(false));
    this.withSnsConfig(new SnsConfig(false));
    this.withSqsConfig(new SqsConfig(false));
    this.withSsmConfig(new SsmConfig(false));
    this.withStepFunctionsConfig(new StepFunctionsConfig(false));
    this.withCloudFrontConfig(new CloudFrontConfig(false));
    this.withConfigServiceConfig(new ConfigServiceConfig(false));
    this.withBackupConfig(new BackupConfig(false));
    this.withTransferFamilyConfig(new TransferFamilyConfig(false));
    this.withRoute53Config(new Route53Config(false));
    this.withTextractConfig(new TextractConfig(false));
    this.withPricingConfig(new PricingConfig(false));
    this.withNeptuneConfig(new NeptuneConfig(false));
    this.withCostExplorerConfig(new CostExplorerConfig(false));
    this.withCurConfig(new CurConfig(false));
    this.withBcmDataExportsConfig(new BcmDataExportsConfig(false));
    return this;
  }

  withBatchConfig(config: BatchConfig): this {
    this.replaceConfigEnv(this.batchConfig, config);
    this.batchConfig = config;
    return this;
  }

  getBatchConfig(): BatchConfig { return this.batchConfig; }

  withAmazonMqConfig(config: AmazonMqConfig): this {
    this.replaceConfigEnv(this.amazonMqConfig, config);
    this.amazonMqConfig = config;
    return this;
  }

  getAmazonMqConfig(): AmazonMqConfig { return this.amazonMqConfig; }

  withKinesisAnalyticsConfig(config: KinesisAnalyticsConfig): this {
    this.replaceConfigEnv(this.kinesisAnalyticsConfig, config);
    this.kinesisAnalyticsConfig = config;
    return this;
  }

  getKinesisAnalyticsConfig(): KinesisAnalyticsConfig { return this.kinesisAnalyticsConfig; }

  withRedshiftServerlessConfig(config: RedshiftServerlessConfig): this {
    this.replaceConfigEnv(this.redshiftServerlessConfig, config);
    this.redshiftServerlessConfig = config;
    return this;
  }

  getRedshiftServerlessConfig(): RedshiftServerlessConfig { return this.redshiftServerlessConfig; }

  withServiceQuotasConfig(config: ServiceQuotasConfig): this {
    this.replaceConfigEnv(this.serviceQuotasConfig, config);
    this.serviceQuotasConfig = config;
    return this;
  }

  getServiceQuotasConfig(): ServiceQuotasConfig { return this.serviceQuotasConfig; }

  withMwaaConfig(config: MwaaConfig): this {
    this.replaceConfigEnv(this.mwaaConfig, config);
    this.mwaaConfig = config;
    this.updatePortConfig('mwaa', config);
    return this;
  }

  getMwaaConfig(): MwaaConfig { return this.mwaaConfig; }

  withRedshiftConfig(config: RedshiftConfig): this {
    this.replaceConfigEnv(this.redshiftConfig, config);
    this.redshiftConfig = config;
    return this;
  }

  getRedshiftConfig(): RedshiftConfig { return this.redshiftConfig; }

  withRedshiftDataConfig(config: RedshiftDataConfig): this {
    this.replaceConfigEnv(this.redshiftDataConfig, config);
    this.redshiftDataConfig = config;
    return this;
  }

  getRedshiftDataConfig(): RedshiftDataConfig { return this.redshiftDataConfig; }

  withBedrockAgentCoreConfig(config: BedrockAgentCoreConfig): this {
    this.replaceConfigEnv(this.bedrockAgentCoreConfig, config);
    this.bedrockAgentCoreConfig = config;
    return this;
  }

  getBedrockAgentCoreConfig(): BedrockAgentCoreConfig { return this.bedrockAgentCoreConfig; }

  withDocumentDbConfig(config: DocumentDbConfig): this {
    this.replaceConfigEnv(this.documentDbConfig, config);
    this.documentDbConfig = config;
    return this;
  }

  getDocumentDbConfig(): DocumentDbConfig { return this.documentDbConfig; }

  withTimestreamInfluxDbConfig(config: TimestreamInfluxDbConfig): this {
    this.replaceConfigEnv(this.timestreamInfluxDbConfig, config);
    this.timestreamInfluxDbConfig = config;
    return this;
  }

  getTimestreamInfluxDbConfig(): TimestreamInfluxDbConfig { return this.timestreamInfluxDbConfig; }

  withVerifiedPermissionsConfig(config: VerifiedPermissionsConfig): this {
    this.replaceConfigEnv(this.verifiedPermissionsConfig, config);
    this.verifiedPermissionsConfig = config;
    return this;
  }

  getVerifiedPermissionsConfig(): VerifiedPermissionsConfig { return this.verifiedPermissionsConfig; }

  withCodePipelineConfig(config: CodePipelineConfig): this {
    this.replaceConfigEnv(this.codePipelineConfig, config);
    this.codePipelineConfig = config;
    return this;
  }

  getCodePipelineConfig(): CodePipelineConfig { return this.codePipelineConfig; }

  withEmrServerlessConfig(config: EmrServerlessConfig): this {
    this.replaceConfigEnv(this.emrServerlessConfig, config);
    this.emrServerlessConfig = config;
    return this;
  }

  getEmrServerlessConfig(): EmrServerlessConfig { return this.emrServerlessConfig; }

  withEmrContainersConfig(config: EmrContainersConfig): this {
    this.replaceConfigEnv(this.emrContainersConfig, config);
    this.emrContainersConfig = config;
    return this;
  }

  getEmrContainersConfig(): EmrContainersConfig { return this.emrContainersConfig; }

  withCloudTrailConfig(config: CloudTrailConfig): this {
    this.replaceConfigEnv(this.cloudTrailConfig, config);
    this.cloudTrailConfig = config;
    return this;
  }

  getCloudTrailConfig(): CloudTrailConfig { return this.cloudTrailConfig; }

  withOrganizationsConfig(config: OrganizationsConfig): this {
    this.replaceConfigEnv(this.organizationsConfig, config);
    this.organizationsConfig = config;
    return this;
  }

  getOrganizationsConfig(): OrganizationsConfig { return this.organizationsConfig; }

  withIdentityStoreConfig(config: IdentityStoreConfig): this {
    this.replaceConfigEnv(this.identityStoreConfig, config);
    this.identityStoreConfig = config;
    return this;
  }

  getIdentityStoreConfig(): IdentityStoreConfig { return this.identityStoreConfig; }

  withControlTowerConfig(config: ControlTowerConfig): this {
    this.replaceConfigEnv(this.controlTowerConfig, config);
    this.controlTowerConfig = config;
    return this;
  }

  getControlTowerConfig(): ControlTowerConfig { return this.controlTowerConfig; }

  withMemoryDbConfig(config: MemoryDbConfig): this {
    this.replaceConfigEnv(this.memoryDbConfig, config);
    this.memoryDbConfig = config;
    this.updatePortConfig('memorydb', config);
    return this;
  }

  getMemoryDbConfig(): MemoryDbConfig { return this.memoryDbConfig; }

  withSwfConfig(config: SwfConfig): this {
    this.replaceConfigEnv(this.swfConfig, config);
    this.swfConfig = config;
    return this;
  }

  getSwfConfig(): SwfConfig { return this.swfConfig; }

  withCodeArtifactConfig(config: CodeArtifactConfig): this {
    this.replaceConfigEnv(this.codeArtifactConfig, config);
    this.codeArtifactConfig = config;
    return this;
  }

  getCodeArtifactConfig(): CodeArtifactConfig { return this.codeArtifactConfig; }

  withSageMakerConfig(config: SageMakerConfig): this {
    this.replaceConfigEnv(this.sageMakerConfig, config);
    this.sageMakerConfig = config;
    return this;
  }

  getSageMakerConfig(): SageMakerConfig { return this.sageMakerConfig; }

  withSignerConfig(config: SignerConfig): this {
    this.replaceConfigEnv(this.signerConfig, config);
    this.signerConfig = config;
    return this;
  }

  getSignerConfig(): SignerConfig { return this.signerConfig; }

  withRdsDataConfig(config: RdsDataConfig): this {
    this.replaceConfigEnv(this.rdsDataConfig, config);
    this.rdsDataConfig = config;
    return this;
  }

  getRdsDataConfig(): RdsDataConfig { return this.rdsDataConfig; }

  withEmrConfig(config: EmrConfig): this {
    this.replaceConfigEnv(this.emrConfig, config);
    this.emrConfig = config;
    return this;
  }

  getEmrConfig(): EmrConfig { return this.emrConfig; }

  withQuickSightConfig(config: QuickSightConfig): this {
    this.replaceConfigEnv(this.quickSightConfig, config);
    this.quickSightConfig = config;
    return this;
  }

  getQuickSightConfig(): QuickSightConfig { return this.quickSightConfig; }

  withCloudMapConfig(config: CloudMapConfig): this {
    this.replaceConfigEnv(this.cloudMapConfig, config);
    this.cloudMapConfig = config;
    return this;
  }

  getCloudMapConfig(): CloudMapConfig { return this.cloudMapConfig; }

  withCloudControlConfig(config: CloudControlConfig): this {
    this.replaceConfigEnv(this.cloudControlConfig, config);
    this.cloudControlConfig = config;
    return this;
  }

  getCloudControlConfig(): CloudControlConfig { return this.cloudControlConfig; }

  withDsqlConfig(config: DsqlConfig): this {
    this.replaceConfigEnv(this.dsqlConfig, config);
    this.dsqlConfig = config;
    this.updatePortConfig('dsql', config);
    return this;
  }

  getDsqlConfig(): DsqlConfig { return this.dsqlConfig; }

  withElbConfig(config: ElbConfig): this {
    this.replaceConfigEnv(this.elbConfig, config);
    this.elbConfig = config;
    return this;
  }

  getElbConfig(): ElbConfig { return this.elbConfig; }

  withIotConfig(config: IotConfig): this {
    this.replaceConfigEnv(this.iotConfig, config);
    this.iotConfig = config;
    this.updatePortConfig('iot', config);
    return this;
  }

  getIotConfig(): IotConfig { return this.iotConfig; }

  withSsoOidcConfig(config: SsoOidcConfig): this {
    this.replaceConfigEnv(this.ssoOidcConfig, config);
    this.ssoOidcConfig = config;
    return this;
  }

  getSsoOidcConfig(): SsoOidcConfig { return this.ssoOidcConfig; }

  withAppSyncConfig(config: AppSyncConfig): this {
    this.replaceConfigEnv(this.appSyncConfig, config);
    this.appSyncConfig = config;
    return this;
  }

  getAppSyncConfig(): AppSyncConfig { return this.appSyncConfig; }

  withApplicationAutoScalingConfig(config: ApplicationAutoScalingConfig): this {
    this.replaceConfigEnv(this.applicationAutoScalingConfig, config);
    this.applicationAutoScalingConfig = config;
    return this;
  }

  getApplicationAutoScalingConfig(): ApplicationAutoScalingConfig { return this.applicationAutoScalingConfig; }

  async start(): Promise<StartedFlociContainer> {
    const { container, network, controlPlane, tlsEnabled } = await this.startContainer();
    return new StartedFlociContainer(container, {
      region: this.envVars['FLOCI_DEFAULT_REGION'] ?? FlociContainer.DEFAULT_REGION,
      availabilityZone: this.envVars['FLOCI_DEFAULT_AVAILABILITY_ZONE'] ?? FlociContainer.DEFAULT_AVAILABILITY_ZONE,
      accountId: this.envVars['FLOCI_DEFAULT_ACCOUNT_ID'] ?? FlociContainer.DEFAULT_ACCOUNT_ID,
      dedicatedNetworkName: this.dedicatedNetworkName,
      network,
      controlPlane,
      tlsEnabled,
      hostPersistentPath: this.storageConfig?.hostPersistentPath,
      resourceNamespace: this.getResourceNamespace(),
    });
  }

  private applyAllConfigs(): void {
    const configs: ServiceConfig[] = [
      this.batchConfig,
      this.amazonMqConfig,
      this.kinesisAnalyticsConfig,
      this.redshiftServerlessConfig,
      this.serviceQuotasConfig,
      this.mwaaConfig,
      this.redshiftConfig,
      this.redshiftDataConfig,
      this.bedrockAgentCoreConfig,
      this.documentDbConfig,
      this.timestreamInfluxDbConfig,
      this.verifiedPermissionsConfig,
      this.codePipelineConfig,
      this.emrServerlessConfig,
      this.emrContainersConfig,
      this.cloudTrailConfig,
      this.organizationsConfig,
      this.identityStoreConfig,
      this.controlTowerConfig,
      this.memoryDbConfig,
      this.swfConfig,
      this.codeArtifactConfig,
      this.sageMakerConfig,
      this.signerConfig,
      this.rdsDataConfig,
      this.emrConfig,
      this.quickSightConfig,
      this.cloudMapConfig,
      this.cloudControlConfig,
      this.dsqlConfig,
      this.elbConfig,
      this.iotConfig,
      this.ssoOidcConfig,
      this.appSyncConfig,
      this.applicationAutoScalingConfig,
      this.accessAnalyzerConfig,
      this.accountConfig,
      this.appIntegrationsConfig,
      this.apsConfig,
      this.bcmPricingCalculatorConfig,
      this.bedrockAgentCoreControlConfig,
      this.bedrockConfig,
      this.budgetsConfig,
      this.cloudHsmV2Config,
      this.codeGuruReviewerConfig,
      this.cognitoIdentityConfig,
      this.comprehendConfig,
      this.connectConfig,
      this.controlCatalogConfig,
      this.dataSyncConfig,
      this.detectiveConfig,
      this.dlmConfig,
      this.dmsConfig,
      this.ec2InstanceConnectConfig,
      this.efsConfig,
      this.elasticBeanstalkConfig,
      this.eventBridgeV2Config,
      this.fisConfig,
      this.globalAcceleratorConfig,
      this.guardDutyConfig,
      this.inspector2Config,
      this.iotDataConfig,
      this.lakeFormationConfig,
      this.lightsailConfig,
      this.macie2Config,
      this.marketplaceConfig,
      this.networkFirewallConfig,
      this.oamConfig,
      this.paymentCryptographyConfig,
      this.ramConfig,
      this.rekognitionConfig,
      this.resourceExplorer2Config,
      this.resourceGroupsConfig,
      this.route53ResolverConfig,
      this.rumConfig,
      this.s3TablesConfig,
      this.s3VectorsConfig,
      this.securityHubConfig,
      this.serviceCatalogConfig,
      this.ssoAdminConfig,
      this.transcribeConfig,
      this.translateConfig,
      this.wafV2Config,
      this.xrayConfig,
      this.acmConfig, this.apiGatewayConfig, this.apiGatewayV2Config,
      this.appConfigConfig, this.appConfigDataConfig, this.athenaConfig,
      this.bedrockRuntimeConfig, this.cloudFormationConfig, this.cloudWatchLogsConfig,
      this.cloudWatchMetricsConfig, this.codeBuildConfig, this.codeDeployConfig,
      this.cognitoConfig, this.dynamoDbConfig, this.ec2Config, this.ecrConfig,
      this.ecsConfig, this.eksConfig, this.elastiCacheConfig, this.elbV2Config,
      this.eventBridgeConfig, this.firehoseConfig, this.glueConfig, this.iamConfig,
      this.kinesisConfig, this.kmsConfig, this.lambdaConfig, this.mskConfig,
      this.openSearchConfig, this.pipesConfig, this.rdsConfig,
      this.resourceGroupsTaggingConfig, this.s3Config, this.schedulerConfig,
      this.secretsManagerConfig, this.sesConfig, this.sesV2Config, this.snsConfig,
      this.sqsConfig, this.ssmConfig, this.stepFunctionsConfig,
      this.cloudFrontConfig, this.configServiceConfig, this.backupConfig,
      this.transferFamilyConfig, this.route53Config, this.textractConfig,
      this.pricingConfig, this.neptuneConfig, this.costExplorerConfig,
      this.curConfig, this.bcmDataExportsConfig, this.tlsConfig, this.duckDbConfig,
    ];
    for (const config of configs) {
      config.applyEnvVarsTo(this);
    }
    if (this.storageConfig) {
      this.storageConfig.applyEnvVarsTo(this);
    }
    this.refreshExposedPorts();
  }


}

export class StartedFlociContainer extends StartedFlociBaseContainer {
  private readonly region: string;
  private readonly availabilityZone: string;
  private readonly accountId: string;
  private readonly tlsEnabled: boolean;
  private readonly hostPersistentPath?: string;

  constructor(
    container: StartedTestContainer,
    opts: {
      region: string;
      availabilityZone: string;
      accountId: string;
      dedicatedNetworkName?: string;
      network?: StartedNetwork;
      /** Whether the container started with `FLOCI_TLS_ENABLED=true`, from a TLS config or `withEnv`. */
      tlsEnabled: boolean;
      hostPersistentPath?: string;
      resourceNamespace?: string;
      /** What the readiness wait learnt about the image's control plane. */
      controlPlane?: ControlPlane;
    },
  ) {
    super(container, AWS, opts.network, opts.dedicatedNetworkName, opts.resourceNamespace, opts.controlPlane);
    this.region = opts.region;
    this.availabilityZone = opts.availabilityZone;
    this.accountId = opts.accountId;
    this.tlsEnabled = opts.tlsEnabled;
    this.hostPersistentPath = opts.hostPersistentPath;
  }

  getSecureEndpoint(): string {
    this.requireTls();
    return `https://${this.container.getHost()}:${this.container.getMappedPort(FlociContainer.PORT)}`;
  }

  /**
   * The PEM certificate to trust for {@link getSecureEndpoint}, from `/_floci/tls-cert` (`/_floci/ca.pem`
   * on images before 2.6.0). Fails at once, without asking the emulator, unless the container started
   * with TLS enabled.
   */
  async getTlsCertificate(): Promise<string> {
    this.requireTls();
    return super.getTlsCertificate();
  }

  private requireTls(): void {
    if (!this.tlsEnabled) {
      throw new Error('TLS is not enabled on this container. Use withTlsConfig(new TlsConfig(true)) before starting.');
    }
  }

  getRegion(): string { return this.region; }
  getAccessKey(): string { return FlociContainer.DEFAULT_ACCESS_KEY; }
  getSecretKey(): string { return FlociContainer.DEFAULT_SECRET_KEY; }
  getAccountId(): string { return this.accountId; }
  getAvailabilityZone(): string { return this.availabilityZone; }

  async stop(): Promise<void> {
    await super.stop();
    // Cleanup persistent storage if a host path was configured
    if (this.hostPersistentPath) {
      try {
        fs.rmSync(this.hostPersistentPath, { recursive: true, force: true });
      } catch {
        // Ignore cleanup errors silently (matches Java behavior)
      }
    }
  }
}
