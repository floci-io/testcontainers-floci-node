import { GenericContainer, StartedTestContainer } from 'testcontainers';
import { AWS, AZ, FlociAzContainer, FlociContainer, TlsConfig, az, tlsEnabled, tlsEnabledEnv } from '../../src';
import { ControlPlaneWait } from '../../src/core';

/** The probes of the wait strategy `container` starts with, e.g. `http:4577/_floci/health`. */
async function probesAtStart(container: { start(): Promise<unknown> }): Promise<string[]> {
  const wait = jest.spyOn(GenericContainer.prototype, 'withWaitStrategy');
  jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({} as StartedTestContainer);
  wait.mockClear();
  await container.start();
  const strategy = wait.mock.calls[0][0] as unknown as ControlPlaneWait;
  expect(strategy).toBeInstanceOf(ControlPlaneWait);
  expect(strategy.getStartupTimeout()).toBe(120_000);
  return strategy.probes();
}

describe('readiness wait', () => {
  afterEach(() => jest.restoreAllMocks());

  const http = (path: string, port: number) => `http:${port}${path}`;
  const https = (path: string, port: number) => `https:${port}${path}`;

  it('names the TLS switch from the descriptor prefix', () => {
    expect(tlsEnabledEnv(AWS)).toBe('FLOCI_TLS_ENABLED');
    expect(tlsEnabledEnv(AZ)).toBe('FLOCI_AZ_TLS_ENABLED');
    expect(tlsEnabled(AZ, {})).toBe(false);
    expect(tlsEnabled(AZ, { FLOCI_AZ_TLS_ENABLED: 'false' })).toBe(false);
    expect(tlsEnabled(AZ, { FLOCI_AZ_TLS_ENABLED: 'TRUE' })).toBe(true);
    expect(tlsEnabled(AZ, { FLOCI_TLS_ENABLED: 'true' })).toBe(false);
  });

  it('waits for plain HTTP health only while TLS is off', async () => {
    expect(await probesAtStart(new FlociAzContainer())).toEqual([http('/_floci/health', 4577)]);
    expect(await probesAtStart(new FlociContainer())).toEqual([http('/_floci/health', 4566)]);
  });

  it('also waits for HTTPS health, certificate unchecked, once TLS is enabled by config', async () => {
    expect(await probesAtStart(new FlociAzContainer().withTlsConfig(new az.TlsConfig(true))))
      .toEqual([http('/_floci/health', 4577), https('/_floci/health', 4577)]);
    expect(await probesAtStart(new FlociContainer().withTlsConfig(new TlsConfig(true))))
      .toEqual([http('/_floci/health', 4566), https('/_floci/health', 4566)]);
  });

  it('decides from the final environment, so a raw setting counts and the last one wins', async () => {
    expect(await probesAtStart(new FlociAzContainer().withEnv('FLOCI_AZ_TLS_ENABLED', 'true')))
      .toEqual([http('/_floci/health', 4577), https('/_floci/health', 4577)]);
    expect(await probesAtStart(
      new FlociAzContainer().withTlsConfig(new az.TlsConfig(true)).withEnv('FLOCI_AZ_TLS_ENABLED', 'false'),
    )).toEqual([http('/_floci/health', 4577)]);
  });
});
