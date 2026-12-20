import { FlociContainer, IotConfig, MemoryDbConfig, MwaaConfig, DsqlConfig, TlsConfig } from '../../src';
const ports = (container: FlociContainer) => Array.from((container as unknown as { exposedPorts: Set<number> }).exposedPorts).sort((a, b) => a - b);
describe('ported emulator listeners', () => {
  it('publishes MemoryDB and MWAA proxies only for explicitly configured enabled services', () => {
    const container = new FlociContainer().disableAllServices();
    expect(ports(container)).toEqual([4566]);
    container.withMemoryDbConfig(new MemoryDbConfig(true, true, 6600, 2));
    expect(ports(container)).toEqual([4566, 6600, 6601]);
    container.withMemoryDbConfig(new MemoryDbConfig(false));
    expect(ports(container)).toEqual([4566]);
    container.withMwaaConfig(new MwaaConfig(true, true, undefined, undefined, undefined, 8800, 2));
    expect(ports(container)).toEqual([4566, 8800, 8801]);
    container.withMwaaConfig(new MwaaConfig(false));
    expect(ports(container)).toEqual([4566]);
  });
  it('publishes DSQL only while enabled and not mocked', () => {
    const container = new FlociContainer().disableAllServices().withDsqlConfig(new DsqlConfig(true, false, 5544));
    expect(ports(container)).toEqual([4566, 5544]);
    container.withDsqlConfig(new DsqlConfig(true, true, 5544));
    expect(ports(container)).toEqual([4566]);
  });
  it('publishes the IoT TLS listener only while TLS is configured', () => {
    const container = new FlociContainer().disableAllServices().withIotConfig(new IotConfig());
    expect(ports(container)).toEqual([1883, 4566]);
    container.withTlsConfig(new TlsConfig(true));
    expect(ports(container)).toEqual([1883, 4566, 8883]);
    container.withTlsConfig(new TlsConfig(false));
    expect(ports(container)).toEqual([1883, 4566]);
    container.withIotConfig(new IotConfig(false));
    expect(ports(container)).toEqual([4566]);
  });
});
