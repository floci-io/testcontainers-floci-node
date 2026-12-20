import { getContainerRuntimeClient } from 'testcontainers';
import * as common from 'oci-common';
import { VirtualNetworkClient } from 'oci-core';
import { PostgresqlClient } from 'oci-psql';
import { Client } from 'pg';
import { FlociOciContainer, oci } from '../../src';
import { OCI_TEST_IMAGE } from './images';

describe('OCI PostgreSQL sibling (integration)', () => {
  it('creates a database, verifies its network and TLS data plane, then deletes it', async () => {
    const builder = new FlociOciContainer(OCI_TEST_IMAGE).disableAllServices().withDedicatedNetwork()
      .withEnv('FLOCI_OCI_SERVICES_NETWORKING_ENABLED', 'true')
      .withEnv('FLOCI_OCI_DOCKER_ENDPOINT_MODE', 'published')
      .withPsqlConfig(new oci.PsqlConfig(true, false, 'postgres:{major}-alpine', 18432, 4, 90));
    const networkName = builder.getDedicatedNetworkName()!;
    const floci = await builder.start();
    const auth = new common.SimpleAuthenticationDetailsProvider(floci.getTenancyId(), floci.getUserId(),
      floci.getFingerprint(), floci.getPrivateKeyPem(), null, common.Region.fromRegionId(floci.getRegion()));
    const networking = new VirtualNetworkClient({ authenticationDetailsProvider: auth });
    networking.endpoint = floci.getEndpoint();
    const postgres = new PostgresqlClient({ authenticationDetailsProvider: auth });
    postgres.endpoint = floci.getEndpoint();
    let dbSystemId: string | undefined;
    let vcnId: string | undefined;
    let subnetId: string | undefined;
    const docker = (await getContainerRuntimeClient()).container.dockerode;
    let primaryFailure = false;
    try {
      const vcn = await networking.createVcn({ createVcnDetails: { compartmentId: floci.getTenancyId(),
        displayName: 'parity-vcn', cidrBlock: '10.0.0.0/16' } });
      vcnId = vcn.vcn.id;
      const subnet = await networking.createSubnet({ createSubnetDetails: { compartmentId: floci.getTenancyId(),
        vcnId: vcnId!, displayName: 'parity-subnet', cidrBlock: '10.0.1.0/24' } });
      subnetId = subnet.subnet.id;
      const before = new Set((await docker.listContainers({ all: true })).map(child => child.Id));
      const created = await postgres.createDbSystem({ createDbSystemDetails: {
        compartmentId: floci.getTenancyId(), displayName: 'parity-db', dbVersion: '16',
        shape: 'PostgreSQL.VM.Standard.E4.Flex.2.32GB',
        storageDetails: { systemType: 'OCI_OPTIMIZED_STORAGE', isRegionallyDurable: true },
        networkDetails: { subnetId: subnetId! },
        credentials: { username: 'admin_user', passwordDetails: { passwordType: 'PLAIN_TEXT', password: 'BEstrO0ng_#11' } },
      } });
      dbSystemId = created.dbSystem.id;
      let active = false;
      for (let attempt = 0; attempt < 90; attempt++) {
        const result = await postgres.getDbSystem({ dbSystemId: dbSystemId! });
        if (result.dbSystem.lifecycleState === 'ACTIVE') { active = true; break; }
        if (result.dbSystem.lifecycleState === 'FAILED') throw new Error('PostgreSQL DB system failed to provision');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      expect(active).toBe(true);
      const children = (await docker.listContainers({ all: true,
        filters: { label: [`floci_namespace=${floci.getResourceNamespace()}`] } }))
        .filter(child => !before.has(child.Id));
      expect(children).toHaveLength(1);
      const child = await docker.getContainer(children[0].Id).inspect();
      expect(Object.keys(child.NetworkSettings.Networks)).toContain(networkName);
      const details = (await postgres.getConnectionDetails({ dbSystemId: dbSystemId! })).connectionDetails;
      const endpoint = details.primaryDbEndpoint!;
      const client = new Client({ host: endpoint.fqdn!, port: endpoint.port!, user: 'admin_user',
        password: 'BEstrO0ng_#11', database: 'postgres', connectionTimeoutMillis: 10000,
        ssl: { ca: details.caCertificate!, rejectUnauthorized: true } });
      try {
        await client.connect();
        const result = await client.query('SHOW server_version');
        expect(result.rows[0].server_version).toMatch(/^16\./);
      } finally { await client.end(); }
    } catch (error) {
      primaryFailure = true;
      throw error;
    } finally {
      const cleanupFailures: unknown[] = [];
      try {
        if (dbSystemId) {
          await postgres.deleteDbSystem({ dbSystemId });
          for (let attempt = 0; attempt < 30; attempt++) {
            try {
              const result = await postgres.getDbSystem({ dbSystemId });
              if (result.dbSystem.lifecycleState === 'DELETED') break;
            } catch (error) {
              if ((error as { statusCode?: number }).statusCode === 404) break;
              throw error;
            }
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
        if (subnetId) await networking.deleteSubnet({ subnetId });
        if (vcnId) await networking.deleteVcn({ vcnId });
      } catch (error) { cleanupFailures.push(error); }
      try { await floci.stop(); } catch (error) { cleanupFailures.push(error); }
      if (cleanupFailures.length) {
        if (primaryFailure) console.error('PostgreSQL cleanup also failed:', ...cleanupFailures);
        else throw new Error(`PostgreSQL cleanup failed: ${cleanupFailures.map(String).join('; ')}`);
      }
    }
  }, 180000);
});
