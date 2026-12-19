import fs from 'fs';
import path from 'path';
import { FlociContainer } from '../../src';
import { ENVIRONMENT_ALIASES, compatibleEnvironment } from '../../src/core/EnvironmentAliases';

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, '../../contract/configuration-aliases.json'), 'utf8'));

class TestContainer extends FlociContainer {
  environment(): Record<string, string> { return { ...this.envVars }; }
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
