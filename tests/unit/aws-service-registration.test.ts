import * as floci from '../../src';
import * as legacy from '../../src/config';

const env = (container: floci.FlociContainer) =>
  (container as unknown as { envVars: Record<string, string> }).envVars;

const cases = [
  ['BatchConfig', 'FLOCI_SERVICES_BATCH_ENABLED'],
  ['AmazonMqConfig', 'FLOCI_SERVICES_AMAZONMQ_ENABLED'],
  ['KinesisAnalyticsConfig', 'FLOCI_SERVICES_KINESIS_ANALYTICS_ENABLED'],
  ['RedshiftServerlessConfig', 'FLOCI_SERVICES_REDSHIFT_SERVERLESS_ENABLED'],
  ['ServiceQuotasConfig', 'FLOCI_SERVICES_SERVICEQUOTAS_ENABLED'],
  ['MwaaConfig', 'FLOCI_SERVICES_MWAA_ENABLED'],
  ['RedshiftConfig', 'FLOCI_SERVICES_REDSHIFT_ENABLED'],
  ['RedshiftDataConfig', 'FLOCI_SERVICES_REDSHIFT_DATA_ENABLED'],
  ['BedrockAgentCoreConfig', 'FLOCI_SERVICES_BEDROCK_AGENT_CORE_ENABLED'],
  ['DocumentDbConfig', 'FLOCI_SERVICES_DOCDB_ENABLED'],
  ['TimestreamInfluxDbConfig', 'FLOCI_SERVICES_TIMESTREAM_INFLUXDB_ENABLED'],
  ['VerifiedPermissionsConfig', 'FLOCI_SERVICES_VERIFIEDPERMISSIONS_ENABLED'],
  ['CodePipelineConfig', 'FLOCI_SERVICES_CODEPIPELINE_ENABLED'],
  ['EmrServerlessConfig', 'FLOCI_SERVICES_EMRSERVERLESS_ENABLED'],
  ['CloudTrailConfig', 'FLOCI_SERVICES_CLOUDTRAIL_ENABLED'],
  ['OrganizationsConfig', 'FLOCI_SERVICES_ORGANIZATIONS_ENABLED'],
  ['IdentityStoreConfig', 'FLOCI_SERVICES_IDENTITYSTORE_ENABLED'],
  ['ControlTowerConfig', 'FLOCI_SERVICES_CONTROLTOWER_ENABLED'],
  ['MemoryDbConfig', 'FLOCI_SERVICES_MEMORYDB_ENABLED'],
  ['SwfConfig', 'FLOCI_SERVICES_SWF_ENABLED'],
  ['CodeArtifactConfig', 'FLOCI_SERVICES_CODEARTIFACT_ENABLED'],
  ['SageMakerConfig', 'FLOCI_SERVICES_SAGEMAKER_ENABLED'],
  ['SignerConfig', 'FLOCI_SERVICES_SIGNER_ENABLED'],
  ['RdsDataConfig', 'FLOCI_SERVICES_RDS_DATA_ENABLED'],
  ['EmrConfig', 'FLOCI_SERVICES_EMR_ENABLED'],
  ['QuickSightConfig', 'FLOCI_SERVICES_QUICKSIGHT_ENABLED'],
  ['CloudMapConfig', 'FLOCI_SERVICES_CLOUDMAP_ENABLED'],
  ['CloudControlConfig', 'FLOCI_SERVICES_CLOUDCONTROL_ENABLED'],
  ['DsqlConfig', 'FLOCI_SERVICES_DSQL_ENABLED'],
  ['ElbConfig', 'FLOCI_SERVICES_ELB_ENABLED'],
  ['IotConfig', 'FLOCI_SERVICES_IOT_ENABLED'],
  ['SsoOidcConfig', 'FLOCI_SERVICES_SSOOIDC_ENABLED'],
  ['AppSyncConfig', 'FLOCI_SERVICES_APPSYNC_ENABLED'],
  ['ApplicationAutoScalingConfig', 'FLOCI_SERVICES_APPLICATIONAUTOSCALING_ENABLED'],
  ['AccessAnalyzerConfig', 'FLOCI_SERVICES_ACCESSANALYZER_ENABLED'],
  ['AccountConfig', 'FLOCI_SERVICES_ACCOUNT_ENABLED'],
  ['AppIntegrationsConfig', 'FLOCI_SERVICES_APPINTEGRATIONS_ENABLED'],
  ['ApsConfig', 'FLOCI_SERVICES_APS_ENABLED'],
  ['BcmPricingCalculatorConfig', 'FLOCI_SERVICES_BCM_PRICING_CALCULATOR_ENABLED'],
  ['BedrockAgentCoreControlConfig', 'FLOCI_SERVICES_BEDROCK_AGENT_CORE_CONTROL_ENABLED'],
  ['BedrockConfig', 'FLOCI_SERVICES_BEDROCK_ENABLED'],
  ['BudgetsConfig', 'FLOCI_SERVICES_BUDGETS_ENABLED'],
  ['CloudHsmV2Config', 'FLOCI_SERVICES_CLOUDHSMV2_ENABLED'],
  ['CodeGuruReviewerConfig', 'FLOCI_SERVICES_CODEGURUREVIEWER_ENABLED'],
  ['CognitoIdentityConfig', 'FLOCI_SERVICES_COGNITOIDENTITY_ENABLED'],
  ['ComprehendConfig', 'FLOCI_SERVICES_COMPREHEND_ENABLED'],
  ['ConnectConfig', 'FLOCI_SERVICES_CONNECT_ENABLED'],
  ['ControlCatalogConfig', 'FLOCI_SERVICES_CONTROLCATALOG_ENABLED'],
  ['DataSyncConfig', 'FLOCI_SERVICES_DATASYNC_ENABLED'],
  ['DetectiveConfig', 'FLOCI_SERVICES_DETECTIVE_ENABLED'],
  ['DlmConfig', 'FLOCI_SERVICES_DLM_ENABLED'],
  ['DmsConfig', 'FLOCI_SERVICES_DMS_ENABLED'],
  ['Ec2InstanceConnectConfig', 'FLOCI_SERVICES_EC2INSTANCECONNECT_ENABLED'],
  ['EfsConfig', 'FLOCI_SERVICES_EFS_ENABLED'],
  ['ElasticBeanstalkConfig', 'FLOCI_SERVICES_ELASTICBEANSTALK_ENABLED'],
  ['EventBridgeV2Config', 'FLOCI_SERVICES_EVENTBRIDGEV2_ENABLED'],
  ['FisConfig', 'FLOCI_SERVICES_FIS_ENABLED'],
  ['EmrContainersConfig', 'FLOCI_SERVICES_EMRCONTAINERS_ENABLED'],
  ['GlobalAcceleratorConfig', 'FLOCI_SERVICES_GLOBALACCELERATOR_ENABLED'],
  ['GuardDutyConfig', 'FLOCI_SERVICES_GUARDDUTY_ENABLED'],
  ['Inspector2Config', 'FLOCI_SERVICES_INSPECTOR2_ENABLED'],
  ['IotDataConfig', 'FLOCI_SERVICES_IOTDATA_ENABLED'],
  ['LakeFormationConfig', 'FLOCI_SERVICES_LAKEFORMATION_ENABLED'],
  ['LightsailConfig', 'FLOCI_SERVICES_LIGHTSAIL_ENABLED'],
  ['Macie2Config', 'FLOCI_SERVICES_MACIE2_ENABLED'],
  ['MarketplaceConfig', 'FLOCI_SERVICES_MARKETPLACE_ENABLED'],
  ['NetworkFirewallConfig', 'FLOCI_SERVICES_NETWORKFIREWALL_ENABLED'],
  ['OamConfig', 'FLOCI_SERVICES_OAM_ENABLED'],
  ['PaymentCryptographyConfig', 'FLOCI_SERVICES_PAYMENTCRYPTOGRAPHY_ENABLED'],
  ['RamConfig', 'FLOCI_SERVICES_RAM_ENABLED'],
  ['RekognitionConfig', 'FLOCI_SERVICES_REKOGNITION_ENABLED'],
  ['ResourceExplorer2Config', 'FLOCI_SERVICES_RESOURCEEXPLORER2_ENABLED'],
  ['ResourceGroupsConfig', 'FLOCI_SERVICES_RESOURCE_GROUPS_ENABLED'],
  ['Route53ResolverConfig', 'FLOCI_SERVICES_ROUTE53RESOLVER_ENABLED'],
  ['RumConfig', 'FLOCI_SERVICES_RUM_ENABLED'],
  ['S3TablesConfig', 'FLOCI_SERVICES_S3TABLES_ENABLED'],
  ['S3VectorsConfig', 'FLOCI_SERVICES_S3VECTORS_ENABLED'],
  ['SecurityHubConfig', 'FLOCI_SERVICES_SECURITYHUB_ENABLED'],
  ['ServiceCatalogConfig', 'FLOCI_SERVICES_SERVICECATALOG_ENABLED'],
  ['SsoAdminConfig', 'FLOCI_SERVICES_SSOADMIN_ENABLED'],
  ['TranscribeConfig', 'FLOCI_SERVICES_TRANSCRIBE_ENABLED'],
  ['TranslateConfig', 'FLOCI_SERVICES_TRANSLATE_ENABLED'],
  ['WafV2Config', 'FLOCI_SERVICES_WAFV2_ENABLED'],
  ['XrayConfig', 'FLOCI_SERVICES_XRAY_ENABLED'],
] as const;

describe('AWS enabled-only service configurations', () => {
  it.each(cases)('%s is exported and registered with the exact emulator setting', (name, key) => {
    const Type = floci[name];
    expect(legacy[name]).toBe(Type);
    const container = new floci.FlociContainer();
    expect(env(container)[key]).toBe('true');
    const config = new Type(false);
    const setter = `with${name}` as keyof floci.FlociContainer;
    const getter = `get${name}` as keyof floci.FlociContainer;
    expect((container[setter] as (config: InstanceType<typeof Type>) => floci.FlociContainer).call(container, config)).toBe(container);
    expect((container[getter] as () => InstanceType<typeof Type>).call(container)).toBe(config);
    expect(env(container)[key]).toBe('false');
  });

  it('disables every registered AWS service while preserving cross-cutting configuration', () => {
    const container = new floci.FlociContainer().disableAllServices();
    for (const [key, value] of Object.entries(env(container))) {
      if (key.startsWith('FLOCI_SERVICES_') && key.endsWith('_ENABLED')) expect([key, value]).toEqual([key, 'false']);
    }
    expect(container.getDockerSocketMount()).toBeUndefined();
    expect(env(container).FLOCI_DEFAULT_REGION).toBe('us-east-1');
  });
});
