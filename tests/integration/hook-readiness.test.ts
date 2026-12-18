import { chmod, mkdtemp, mkdir, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import type { BindMount } from '../../src/core/FlociBaseContainer';
import { FlociContainer, FlociGcpContainer, FlociOciContainer, StartedFlociBaseContainer } from '../../src';
import { TEST_IMAGE, GCP_TEST_IMAGE, OCI_TEST_IMAGE } from './images';

const mount = (dir: string, target: string): BindMount => ({ source: dir, target, mode: 'ro' });
const cases = [
  { cloud: 'aws', make: (dir: string) => new class extends FlociContainer {
    protected extraBindMounts(): BindMount[] { return [...super.extraBindMounts(), mount(dir, '/etc/floci/init')]; }
  }(TEST_IMAGE) },
  { cloud: 'gcp', make: (dir: string) => new class extends FlociGcpContainer {
    protected extraBindMounts(): BindMount[] { return [...super.extraBindMounts(), mount(dir, '/etc/floci-gcp/init')]; }
  }(GCP_TEST_IMAGE) },
  { cloud: 'oci', make: (dir: string) => new class extends FlociOciContainer {
    protected extraBindMounts(): BindMount[] { return [...super.extraBindMounts(), mount(dir, '/etc/floci-oci/init')]; }
  }(OCI_TEST_IMAGE) },
];

it.each(cases)('$cloud start waits for a delayed READY hook', async ({ make }) => {
  const dir = await mkdtemp(join(tmpdir(), 'floci-hooks-'));
  let started: StartedFlociBaseContainer | undefined;
  try {
    await chmod(dir, 0o755);
    await mkdir(join(dir, 'ready.d'));
    await writeFile(join(dir, 'ready.d', '01-delayed.sh'),
      '#!/bin/sh\nset -eu\nsleep 2\ntouch /tmp/testcontainers-ready-hook-completed\n', { mode: 0o755 });
    started = await make(dir).start();
    expect((await started.exec(['test', '-f', '/tmp/testcontainers-ready-hook-completed'])).exitCode).toBe(0);
  } finally {
    await started?.stop();
    await rm(dir, { recursive: true, force: true });
  }
});
