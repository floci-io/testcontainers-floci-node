import { GenericContainer, StartedTestContainer } from 'testcontainers';
import { FlociAzContainer, FlociGcpContainer, az, gcp } from '../../src';

const catalog = '{"images": []}';
const compute = (enabled = true) => new gcp.ComputeConfig(enabled, true, 50, undefined, 'debian:12',
  undefined, undefined, true, false, true, 'PT5M', 'PT30M', 'PT90S', true, 'PT300S', catalog);

describe('owned configuration files', () => {
  afterEach(() => jest.restoreAllMocks());
  it('copies an inline Compute catalog before startup with no host tempfile', async () => {
    const copy = jest.spyOn(GenericContainer.prototype, 'withCopyContentToContainer');
    jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
    const container = new FlociGcpContainer().disableAllServices().withComputeConfig(compute());
    await container.start();
    expect(copy).toHaveBeenCalledWith([{ content: catalog, target: '/tmp/floci-testcontainers/compute-image-catalog.json' }]);
  });
  it('does not copy disabled, replaced or caller-overridden config paths', async () => {
    const copy = jest.spyOn(GenericContainer.prototype, 'withCopyContentToContainer');
    jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
    const container = new FlociGcpContainer().disableAllServices().withComputeConfig(compute());
    container.withEnv('FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH', '/caller/catalog.json');
    await container.start();
    expect(copy).not.toHaveBeenCalled();
    container.withComputeConfig(new gcp.ComputeConfig(false));
    await container.start();
    expect(copy).not.toHaveBeenCalled();
    expect((container as unknown as { envVars: Record<string, string> }).envVars.FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH).toBe('/caller/catalog.json');
    expect(compute(false).containerFiles()).toEqual([]);
  });
  it('supports independent Entra seed and Service Bus topology content', () => {
    const entra = new az.EntraConfig(true, undefined, undefined, undefined, false, false, false, undefined, undefined, '{"users": []}');
    const bus = new az.ServiceBusConfig(true, true, false, undefined, undefined, undefined, undefined, undefined, undefined, '{"queues": []}');
    const container = new FlociAzContainer().disableAllServices().withEntraConfig(entra).withServiceBusConfig(bus);
    expect(entra.containerFiles()[0]).toMatchObject({ content: '{"users": []}', envKey: 'FLOCI_AZ_SERVICES_ENTRA_SEED_FILE' });
    expect(bus.containerFiles()[0]).toMatchObject({ content: '{"queues": []}', envKey: 'FLOCI_AZ_SERVICES_SERVICE_BUS_TOPOLOGY_FILE' });
    container.withEntraConfig(new az.EntraConfig(false)).withServiceBusConfig(new az.ServiceBusConfig(false));
    expect((container as unknown as { envVars: Record<string, string> }).envVars.FLOCI_AZ_SERVICES_ENTRA_SEED_FILE).toBeUndefined();
    expect((container as unknown as { envVars: Record<string, string> }).envVars.FLOCI_AZ_SERVICES_SERVICE_BUS_TOPOLOGY_FILE).toBeUndefined();
  });
  it('captures raw path edits before replacement and forgets a raw clear', () => {
    const container = new FlociGcpContainer().disableAllServices().withComputeConfig(compute());
    const env = (container as unknown as { envVars: Record<string, string> }).envVars;
    env.FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH = '/raw/catalog.json';
    container.withComputeConfig(compute());
    expect(env.FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH).toBe('/raw/catalog.json');
    delete env.FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH;
    container.withComputeConfig(compute());
    expect(env.FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH).toBe('/tmp/floci-testcontainers/compute-image-catalog.json');
  });
  it('does not copy onto an explicitly caller-owned path even when its value matches', async () => {
    const copy = jest.spyOn(GenericContainer.prototype, 'withCopyContentToContainer');
    jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
    await new FlociGcpContainer().disableAllServices().withComputeConfig(compute())
      .withEnv('FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH', '/tmp/floci-testcontainers/compute-image-catalog.json').start();
    expect(copy).not.toHaveBeenCalled();
  });

});
