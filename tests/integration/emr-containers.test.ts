import { randomUUID } from 'crypto';
import {
  EMRContainersClient,
  CreateVirtualClusterCommand,
  DeleteVirtualClusterCommand,
  DescribeJobRunCommand,
  DescribeVirtualClusterCommand,
  ListJobRunsCommand,
  ListVirtualClustersCommand,
  StartJobRunCommand,
} from '@aws-sdk/client-emr-containers';
import { EmrContainersConfig, FlociContainer, StartedFlociContainer } from '../../src';
import { TEST_IMAGE } from './images';

const ROLE = 'arn:aws:iam::000000000000:role/emr-job';

// No EKS cluster of this name exists, so a job run fails the way AWS documents it.
const EKS_CLUSTER = 'no-such-eks-cluster';

describe('EMR Containers (integration)', () => {
  let floci: StartedFlociContainer;
  let emrContainers: EMRContainersClient;

  beforeAll(async () => {
    floci = await new FlociContainer(TEST_IMAGE)
      .withEmrContainersConfig(new EmrContainersConfig())
      .start();
    emrContainers = new EMRContainersClient({
      endpoint: floci.getEndpoint(),
      region: floci.getRegion(),
      credentials: {
        accessKeyId: floci.getAccessKey(),
        secretAccessKey: floci.getSecretKey(),
      },
    });
  });

  afterAll(async () => {
    if (floci) {
      await floci.stop();
    }
  });

  const runningClusterIds = async (): Promise<(string | undefined)[]> => {
    const { virtualClusters } = await emrContainers.send(new ListVirtualClustersCommand({ states: ['RUNNING'] }));
    return (virtualClusters ?? []).map((c) => c.id);
  };

  it('creates a virtual cluster, fails a job run on the missing EKS cluster and deletes it', async () => {
    const { id: virtualClusterId } = await emrContainers.send(
      new CreateVirtualClusterCommand({
        name: `test-virtual-cluster-${Date.now()}`,
        clientToken: randomUUID(),
        containerProvider: {
          type: 'EKS',
          id: EKS_CLUSTER,
          info: { eksInfo: { namespace: 'spark' } },
        },
      }),
    );
    expect(virtualClusterId).toBeTruthy();

    const { virtualCluster } = await emrContainers.send(new DescribeVirtualClusterCommand({ id: virtualClusterId }));
    expect(virtualCluster?.state).toBe('RUNNING');
    expect(virtualCluster?.containerProvider?.info?.eksInfo?.namespace).toBe('spark');
    expect(await runningClusterIds()).toContain(virtualClusterId);

    const { id: runId } = await emrContainers.send(
      new StartJobRunCommand({
        virtualClusterId,
        name: 'pi',
        clientToken: randomUUID(),
        executionRoleArn: ROLE,
        releaseLabel: 'emr-7.5.0-latest',
        jobDriver: { sparkSubmitJobDriver: { entryPoint: 's3://bucket/pi.py' } },
      }),
    );

    const { jobRun } = await emrContainers.send(new DescribeJobRunCommand({ virtualClusterId, id: runId }));
    expect(jobRun?.state).toBe('FAILED');
    expect(jobRun?.failureReason).toBe('CLUSTER_UNAVAILABLE');
    const { jobRuns } = await emrContainers.send(new ListJobRunsCommand({ virtualClusterId }));
    expect((jobRuns ?? []).map((r) => r.id)).toContain(runId);

    await emrContainers.send(new DeleteVirtualClusterCommand({ id: virtualClusterId }));
    expect(await runningClusterIds()).not.toContain(virtualClusterId);
  });
});
