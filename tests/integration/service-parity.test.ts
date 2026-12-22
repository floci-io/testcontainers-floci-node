import type { PipelinePolicy } from '@azure/core-rest-pipeline';
import { ResourceManagementClient } from '@azure/arm-resources';
import { DeploymentsClient } from '@azure/arm-resourcesdeployments';
import { AuthorizationManagementClient } from '@azure/arm-authorization';
import { ManagementGroupsAPI } from '@azure/arm-managementgroups';
import { ResourceGraphClient } from '@azure/arm-resourcegraph';
import { CloudBillingClient } from '@google-cloud/billing';
import { PassThroughClient } from 'google-auth-library';
import * as common from 'oci-common';
import { OrganizationClient } from 'oci-tenantmanagercontrolplane';
import { GovernanceRuleClient, models as governanceModels } from 'oci-governancerulescontrolplane';
import { PostgresqlClient } from 'oci-psql';
import { FlociAzContainer, FlociGcpContainer, FlociOciContainer, StartedFlociAzContainer, StartedFlociGcpContainer, StartedFlociOciContainer, az, gcp, oci } from '../../src';
import { AZ_TEST_IMAGE, GCP_TEST_IMAGE, OCI_TEST_IMAGE } from './images';

describe('ported Azure service configurations (SDK integration)', () => {
  let floci: StartedFlociAzContainer;
  const credential = { getToken: async () => ({ token: 'test', expiresOnTimestamp: Date.now() + 3600000 }) };
  let resources: ResourceManagementClient;
  let options: { endpoint: string; additionalPolicies: { policy: PipelinePolicy; position: 'perCall' }[] };
  beforeAll(async () => {
    floci = await new FlociAzContainer(AZ_TEST_IMAGE).disableAllServices()
      .withTlsConfig(new az.TlsConfig(true))
      .withArmConfig(new az.ArmConfig())
      .withAuthorizationConfig(new az.AuthorizationConfig())
      .withDeploymentsConfig(new az.DeploymentsConfig())
      .withManagementGroupsConfig(new az.ManagementGroupsConfig())
      .withResourceGraphConfig(new az.ResourceGraphConfig()).start();
    const certificate = await floci.getTlsCertificate();
    const trustEmulator: PipelinePolicy = { name: 'trust-emulator-ca', sendRequest: (request, next) => {
      request.tlsSettings = { ca: certificate };
      return next(request);
    } };
    options = { endpoint: floci.getHttpsEndpoint(), additionalPolicies: [{ policy: trustEmulator, position: 'perCall' }] };
    resources = new ResourceManagementClient(credential, floci.getSubscriptionId(), options);
  });
  afterAll(async () => { if (floci) await floci.stop(); });

  it('lists built-in authorization roles through the SDK', async () => {
    const authorization = new AuthorizationManagementClient(credential, floci.getSubscriptionId(), options);
    const roles = [];
    for await (const role of authorization.roleDefinitions.list(`/subscriptions/${floci.getSubscriptionId()}`)) roles.push(role);
    expect(roles.some(role => role.roleName === 'Owner')).toBe(true);
  });

  it('creates and reads a management group through the SDK', async () => {
    const groups = new ManagementGroupsAPI(credential, options);
    await groups.managementGroups.beginCreateOrUpdateAndWait('tc-parity-group', { displayName: 'Parity group' });
    expect((await groups.managementGroups.get('tc-parity-group')).displayName).toBe('Parity group');
  });

  it('deploys a template and queries the resource group through the SDKs', async () => {
    await resources.resourceGroups.createOrUpdate('tc-parity-rg', { location: 'eastus' });
    // @azure/arm-resources 8 moved deployments to their own package
    const deployments = new DeploymentsClient(credential, floci.getSubscriptionId(), options);
    const deployment = await deployments.deployments.createOrUpdate('tc-parity-rg', 'empty', {
      properties: { mode: 'Incremental', template: {
        $schema: 'https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#',
        contentVersion: '1.0.0.0', resources: [], outputs: { message: { type: 'string', value: 'hello parity' } },
      } },
    });
    expect(deployment.properties?.provisioningState).toBe('Succeeded');
    const graph = new ResourceGraphClient(credential, { baseUri: floci.getEndpoint() });
    const result = await graph.resources({ subscriptions: [floci.getSubscriptionId()],
      query: "resourcecontainers | where name == 'tc-parity-rg' | project name, location" });
    expect(result.totalRecords).toBe(1);
  });
});

describe('ported Cloud Billing configuration (SDK integration)', () => {
  let floci: StartedFlociGcpContainer;
  let billing: CloudBillingClient;
  beforeAll(async () => {
    floci = await new FlociGcpContainer(GCP_TEST_IMAGE).disableAllServices()
      .withCloudBillingConfig(new gcp.CloudBillingConfig()).start();
    const endpoint = new URL(floci.getEndpoint());
    billing = new CloudBillingClient({ fallback: true, apiEndpoint: endpoint.hostname,
      port: Number(endpoint.port), protocol: endpoint.protocol.slice(0, -1),
      // Billing v5 and Storage v9 resolve separate auth-library copies with private Gaxios types.
      authClient: new PassThroughClient() as unknown as NonNullable<ConstructorParameters<typeof CloudBillingClient>[0]>['authClient'] });
  });
  afterAll(async () => { if (billing) await billing.close(); if (floci) await floci.stop(); });
  it('links a project to a billing account and reads it back', async () => {
    const name = `projects/${floci.getProjectId()}`;
    await billing.updateProjectBillingInfo({ name, projectBillingInfo: { billingAccountName: 'billingAccounts/000000-000000-000000' } });
    const [info] = await billing.getProjectBillingInfo({ name });
    expect(info.billingEnabled).toBe(true);
    expect(info.billingAccountName).toBe('billingAccounts/000000-000000-000000');
  });
});

describe('ported OCI service configurations (SDK integration)', () => {
  let floci: StartedFlociOciContainer;
  let auth: common.SimpleAuthenticationDetailsProvider;
  beforeAll(async () => {
    floci = await new FlociOciContainer(OCI_TEST_IMAGE).disableAllServices()
      .withOrganizationsConfig(new oci.OrganizationsConfig())
      .withGovernanceRulesConfig(new oci.GovernanceRulesConfig())
      .withPsqlConfig(new oci.PsqlConfig(true, true)).start();
    auth = new common.SimpleAuthenticationDetailsProvider(floci.getTenancyId(), floci.getUserId(),
      floci.getFingerprint(), floci.getPrivateKeyPem(), null, common.Region.fromRegionId(floci.getRegion()));
  });
  afterAll(async () => { if (floci) await floci.stop(); });
  it('lists organizations through the official SDK', async () => {
    const client = new OrganizationClient({ authenticationDetailsProvider: auth });
    client.endpoint = floci.getEndpoint();
    const response = await client.listOrganizations({ compartmentId: floci.getTenancyId() });
    expect(Array.isArray(response.organizationCollection.items)).toBe(true);
  });
  it('creates and reads an allowed-region governance rule through the official SDK', async () => {
    const client = new GovernanceRuleClient({ authenticationDetailsProvider: auth });
    client.endpoint = floci.getEndpoint();
    const response = await client.createGovernanceRule({ createGovernanceRuleDetails: {
      compartmentId: floci.getTenancyId(), displayName: 'parity-regions', description: 'Parity integration',
      type: governanceModels.GovernanceRuleType.AllowedRegions, creationOption: governanceModels.CreationOption.Template,
      template: { type: 'ALLOWED_REGIONS', displayName: 'Allowed test region', regions: [floci.getRegion()] },
    } });
    expect(response.governanceRule.displayName).toBe('parity-regions');
    const listed = await client.listGovernanceRules({ compartmentId: floci.getTenancyId() });
    expect(listed.governanceRuleCollection.items.some(rule => rule.id === response.governanceRule.id)).toBe(true);
  });
  it('lists PostgreSQL shapes through the official SDK in mock mode', async () => {
    const client = new PostgresqlClient({ authenticationDetailsProvider: auth });
    client.endpoint = floci.getEndpoint();
    const response = await client.listShapes({ compartmentId: floci.getTenancyId() });
    expect(response.shapeCollection.items.length).toBeGreaterThan(0);
  });
});
