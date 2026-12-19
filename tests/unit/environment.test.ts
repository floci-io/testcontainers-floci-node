import fs from 'fs';
import path from 'path';
import { Network } from 'testcontainers';
import { FlociContainer, FlociAzContainer, FlociGcpContainer, FlociOciContainer } from '../../src';
import { ENVIRONMENT_ALIASES, compatibleEnvironment } from '../../src/core/EnvironmentAliases';

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, '../../contract/configuration-aliases.json'), 'utf8'));

class TestContainer extends FlociContainer {
  environment(): Record<string, string> { return { ...this.envVars }; }
  corrupt(key: string, value: string): void { this.envVars[key] = value; }
  attemptStart(): Promise<unknown> { return this.startContainer(); }
  replace(before: Record<string, string>, after: Record<string, string>): this {
    const config = (env: Record<string, string>) => ({
      applyEnvVarsTo: (target: { withEnv(key: string, value: string): unknown }) => {
        for (const [key, value] of Object.entries(env)) target.withEnv(key, value);
      },
      applyExposedPortsTo: () => {},
    });
    this.replaceConfigEnv(config(before), config(after));
    return this;
  }
}

describe('canonical environment contract', () => {
  it('matches the pinned core identity-alias inventory', () => {
    expect(ENVIRONMENT_ALIASES).toEqual(fixture.aliases);
  });
  for (const [canonical, legacy] of Object.entries(ENVIRONMENT_ALIASES)) {
    it(`keeps both spellings and explicit precedence for ${canonical}`, () => {
      const c = new TestContainer().replace({}, { [canonical]: 'generated' });
      expect(c.environment()).toMatchObject({ [canonical]: 'generated', [legacy]: 'generated' });
      c.withEnv(legacy, 'caller').replace({ [canonical]: 'generated' }, { [canonical]: 'replacement' });
      c.replace({ [canonical]: 'replacement' }, {});
      expect(c.environment()).toMatchObject({ [canonical]: 'caller', [legacy]: 'caller' });
      c.withEnv(canonical, 'latest');
      expect(c.environment()).toMatchObject({ [canonical]: 'latest', [legacy]: 'latest' });
      const before = new TestContainer().withEnv(legacy, 'caller').replace({}, { [canonical]: 'generated' });
      expect(before.environment()).toMatchObject({ [canonical]: 'caller', [legacy]: 'caller' });
      const removed = new TestContainer().replace({}, { [canonical]: 'generated' });
      removed.replace({ [canonical]: 'generated' }, {});
      expect(removed.environment()[canonical]).toBeUndefined();
      expect(removed.environment()[legacy]).toBeUndefined();
      expect(compatibleEnvironment({ [canonical]: 'canonical', [legacy]: 'legacy' }))
        .toEqual({ [canonical]: 'canonical', [legacy]: 'canonical' });
    });
  }
  it('does not rename service-specific or unknown prefixes', () => {
    const env = { FLOCI_GCP_SERVICES_GKE_DOCKER_NETWORK: 'gke', FLOCI_WRONG_DOCKER_NETWORK: 'other' };
    expect(compatibleEnvironment(env)).toEqual(env);
  });
});


describe('dedicated network consistency', () => {
  for (const [Container, prefix] of [
    [FlociContainer, 'FLOCI_'], [FlociAzContainer, 'FLOCI_AZ_'],
    [FlociGcpContainer, 'FLOCI_GCP_'], [FlociOciContainer, 'FLOCI_OCI_'],
  ] as const) {
    for (const suffix of ['DOCKER_NETWORK', 'SERVICES_DOCKER_NETWORK']) {
      it(`rejects conflicting ${prefix}${suffix} before creating a dedicated network`, () => {
        const c = new Container().withEnv(prefix + suffix, 'caller');
        expect(() => c.withDedicatedNetwork()).toThrow('Docker network');
        expect(c.getDedicatedNetworkName()).toBeUndefined();
        expect((c as unknown as { envVars: Record<string, string> }).envVars)
          .toMatchObject({ [prefix + 'DOCKER_NETWORK']: 'caller', [prefix + 'SERVICES_DOCKER_NETWORK']: 'caller' });
      });
      it(`rejects a late conflicting ${prefix}${suffix} and accepts the same value`, () => {
        const c = new Container().withDedicatedNetwork();
        const name = c.getDedicatedNetworkName()!;
        expect(() => c.withEnv(prefix + suffix, 'other')).toThrow('Docker network');
        expect(c.withEnv(prefix + suffix, name).withDedicatedNetwork().getDedicatedNetworkName()).toBe(name);
        expect((c as unknown as { envVars: Record<string, string> }).envVars)
          .toMatchObject({ [prefix + 'DOCKER_NETWORK']: name, [prefix + 'SERVICES_DOCKER_NETWORK']: name });
      });
    }
  }
  it('rejects raw environment mutation before startup creates a network', async () => {
    const c = new TestContainer().withDedicatedNetwork();
    c.corrupt('FLOCI_SERVICES_DOCKER_NETWORK', 'other');
    const start = jest.spyOn(Network.prototype, 'start').mockRejectedValue(new Error('network created too early'));
    try {
      await expect(c.attemptStart()).rejects.toThrow('Docker network');
      expect(start).not.toHaveBeenCalled();
    } finally {
      start.mockRestore();
    }
  });
});
