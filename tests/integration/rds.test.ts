import { writeFileSync } from 'fs';
import { RDSClient, CreateDBInstanceCommand, DescribeDBInstancesCommand, DeleteDBInstanceCommand } from '@aws-sdk/client-rds';
import { Client } from 'pg';
import { getContainerRuntimeClient } from 'testcontainers';
import { FlociContainer, RdsConfig } from '../../src';
import { TEST_IMAGE } from './images';

const delay = () => new Promise(resolve => setTimeout(resolve, 1000));

describe('RDS SQL lifecycle (integration)', () => {
  it('uses the configured proxy range for SQL and deletes its owned database sibling', async () => {
    const builder = new FlociContainer(TEST_IMAGE).disableAllServices().withDedicatedNetwork()
      .withRdsConfig(new RdsConfig(true, 17000, 3));
    const network = builder.getDedicatedNetworkName()!;
    const floci = await builder.start();
    const docker = (await getContainerRuntimeClient()).container.dockerode;
    const children = () => docker.listContainers({ all: true,
      filters: { label: [`floci_namespace=${floci.getResourceNamespace()}`] } });
    const rds = new RDSClient({ endpoint: floci.getEndpoint(), region: floci.getRegion(),
      credentials: { accessKeyId: floci.getAccessKey(), secretAccessKey: floci.getSecretKey() } });
    const id = `sql-${Date.now()}`;
    let created = false;
    let creationConfirmed = false;
    let failed = false;
    let queryValue: string | undefined;
    let deleted = false;
    let siblingsAfterStop: number | undefined;
    let hostMatches = false;
    let imageId: string | undefined;
    try {
      // Match the parent by image and its generated namespace. This uses public
      // Docker inspection without relying on tools being installed inside the image.
      const parents = [];
      for (const candidate of await docker.listContainers({ filters: { ancestor: [TEST_IMAGE] } })) {
        const inspected = await docker.getContainer(candidate.Id).inspect();
        if (inspected.Config.Env?.includes(`FLOCI_DOCKER_RESOURCE_NAMESPACE=${floci.getResourceNamespace()}`)) parents.push(inspected);
      }
      expect(parents).toHaveLength(1);
      imageId = parents[0].Image;
      const creation = await rds.send(new CreateDBInstanceCommand({ DBInstanceIdentifier: id, DBInstanceClass: 'db.t3.micro',
        Engine: 'postgres', DBName: 'parity', MasterUsername: 'admin', MasterUserPassword: 'password123', AllocatedStorage: 20 }));
      created = true;
      creationConfirmed = creation.DBInstance?.DBInstanceIdentifier === id;
      expect(creationConfirmed).toBe(true);
      let endpoint: { Address?: string; Port?: number } | undefined;
      for (let attempt = 0; attempt < 120; attempt++) {
        const { DBInstances } = await rds.send(new DescribeDBInstancesCommand({ DBInstanceIdentifier: id }));
        if (DBInstances?.[0]?.DBInstanceStatus === 'available') { endpoint = DBInstances[0].Endpoint; break; }
        await delay();
      }
      expect(endpoint).toBeDefined();
      hostMatches = endpoint!.Address === new URL(floci.getEndpoint()).hostname;
      expect(hostMatches).toBe(true);
      expect(endpoint!.Port).toBe(floci.getMappedPort(17000));
      const owned = await children();
      expect(owned).toHaveLength(1);
      const child = await docker.getContainer(owned[0].Id).inspect();
      expect(Object.keys(child.NetworkSettings.Networks)).toContain(network);
      const sql = new Client({ host: endpoint!.Address, port: endpoint!.Port, database: 'parity',
        user: 'admin', password: 'password123', connectionTimeoutMillis: 10000 });
      try {
        await sql.connect();
        await sql.query('CREATE TABLE parity_marker (value text NOT NULL)');
        await sql.query('INSERT INTO parity_marker VALUES ($1)', ['behavioral-rds']);
        const rows = (await sql.query('SELECT value FROM parity_marker')).rows;
        expect(rows).toEqual([{ value: 'behavioral-rds' }]);
        queryValue = rows[0].value;
      } finally { await sql.end(); }
      await rds.send(new DeleteDBInstanceCommand({ DBInstanceIdentifier: id, SkipFinalSnapshot: true }));
      created = false;
      for (let attempt = 0; attempt < 30 && (await children()).length; attempt++) await delay();
      expect(await children()).toHaveLength(0);
      const listed = await rds.send(new DescribeDBInstancesCommand({}));
      deleted = !listed.DBInstances?.some(db => db.DBInstanceIdentifier === id);
      expect(deleted).toBe(true);
    } catch (error) { failed = true; throw error; }
    finally {
      const cleanup: unknown[] = [];
      if (created) {
        try { await rds.send(new DeleteDBInstanceCommand({ DBInstanceIdentifier: id, SkipFinalSnapshot: true })); }
        catch (error) { cleanup.push(error); }
      }
      rds.destroy();
      try { await floci.stop(); } catch (error) { cleanup.push(error); }
      try { siblingsAfterStop = (await children()).length; expect(siblingsAfterStop).toBe(0); } catch (error) { cleanup.push(error); }
      if (cleanup.length) {
        if (failed) console.error('RDS cleanup also failed:', ...cleanup);
        else throw new Error(`RDS cleanup failed: ${cleanup.map(String).join('; ')}`);
      }
    }
    if (process.env.BEHAVIOR_RESULTS) writeFileSync(process.env.BEHAVIOR_RESULTS, JSON.stringify({
      schema: 1, language: 'node', input_sha256: process.env.BEHAVIOR_INPUT_SHA256,
      contract_sha256: process.env.BEHAVIOR_CONTRACT_SHA256,
      results: [{ case_id: 'aws.rds.sql-lifecycle', tier: 'sdk', status: 'pass',
        test_id: 'RDS SQL lifecycle (integration) uses the configured proxy range for SQL and deletes its owned database sibling',
        observed: { query_value: queryValue, created: creationConfirmed, deleted, siblings_after_stop: siblingsAfterStop,
          advertised_endpoint_host_matches: hostMatches }, runtime: { image: TEST_IMAGE, image_id: imageId } }],
    }, null, 2) + '\n');
  }, 240000);
});
