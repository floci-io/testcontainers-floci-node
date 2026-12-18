import http from 'http';
import { AddressInfo } from 'net';
import { GenericContainer } from 'testcontainers';
import type { BoundPorts, StartedTestContainer } from 'testcontainers';
import { AWS, AZ, GCP, FlociContainer, OCI, StartedFlociContainer, TlsConfig } from '../../src';
import type { CloudDescriptor } from '../../src';
import { CONTROL_PLANE, ControlPlane, ControlPlaneWait, StartedFlociBaseContainer } from '../../src/core';
import { pinnedImages } from '../integration/images';

/** What the stub answers on one `METHOD /path`, or a function deciding per call (1-based). */
type Route = { status: number; body?: string } | ((call: number) => { status: number; body?: string });

/** A stub emulator: answers the routes it is given, 404 on everything else, and logs every request. */
class StubEmulator {
  readonly requests: string[] = [];
  private readonly calls = new Map<string, number>();
  private server?: http.Server;

  constructor(private readonly routes: Record<string, Route>) {
    for (const path of ['/_floci/init', '/_floci-gcp/init', '/_floci-oci/init']) {
      routes[`GET ${path}`] ??= { status: 200, body: '{"completed":{"ready":true}}' };
    }
  }

  async start(port = 0): Promise<number> {
    this.server = http.createServer((req, res) => {
      const key = `${req.method} ${req.url}`;
      this.requests.push(key);
      const call = (this.calls.get(key) ?? 0) + 1;
      this.calls.set(key, call);
      const route = this.routes[key];
      const answer = route === undefined ? { status: 404, body: 'Not Found' } : typeof route === 'function' ? route(call) : route;
      res.writeHead(answer.status, { 'content-type': 'application/json' });
      res.end(answer.body ?? '');
    });
    await new Promise<void>((resolve) => this.server!.listen(port, '127.0.0.1', resolve));
    return (this.server.address() as AddressInfo).port;
  }

  async stop(): Promise<void> {
    if (this.server) {
      this.server.closeAllConnections();
      await new Promise((resolve) => this.server!.close(resolve));
    }
  }

  /** Requests under `prefix`, e.g. `/_floci/`. */
  under(prefix: string): string[] {
    return this.requests.filter((r) => r.split(' ')[1].startsWith(prefix));
  }
}

const UP = (cloud: string) => ({ status: 200, body: JSON.stringify({ status: 'UP', cloud }) });
const DOWN = (cloud: string) => ({ status: 503, body: JSON.stringify({ status: 'DOWN', cloud, problems: ['starting'] }) });
const PEM = { status: 200, body: '-----BEGIN CERTIFICATE-----' };

let stub: StubEmulator;

afterEach(async () => {
  await stub?.stop();
});

/** Run the readiness wait of `descriptor` against the stub, then hand back a started container sharing its control plane. */
async function waitAndStart(descriptor: CloudDescriptor, port: number, opts: { timeoutMs?: number; tls?: boolean } = {}) {
  const controlPlane = new ControlPlane(descriptor);
  const wait = new ControlPlaneWait(descriptor, controlPlane, opts.tls ?? false, { host: '127.0.0.1', intervalMs: 10 })
    .withStartupTimeout(opts.timeoutMs ?? 5_000);
  await wait.waitUntilReady({} as never, { getBinding: () => port } as unknown as BoundPorts);
  return { controlPlane, started: started(descriptor, port, controlPlane) };
}

function started(descriptor: CloudDescriptor, port: number, controlPlane?: ControlPlane) {
  const container = { getHost: () => '127.0.0.1', getMappedPort: () => port } as unknown as StartedTestContainer;
  return new StartedFlociBaseContainer(container, descriptor, undefined, undefined, undefined, controlPlane);
}

describe('control-plane descriptors', () => {
  it('give every cloud the /_floci contract', () => {
    for (const d of [AWS, AZ, GCP, OCI]) {
      expect(d).toMatchObject(CONTROL_PLANE);
    }
    expect(CONTROL_PLANE).toEqual({
      healthPath: '/_floci/health',
      initPath: '/_floci/init',
      resetPath: '/_floci/state/reset',
      tlsCertPath: '/_floci/tls-cert',
    });
  });

  it('keep the legacy paths of the pre-contract images, in one place', () => {
    expect(AWS.legacyControlPlane).toEqual({ ...CONTROL_PLANE, tlsCertPath: '/_floci/ca.pem' });
    expect(AZ.legacyControlPlane).toEqual({
      healthPath: '/_floci/health',
      resetPath: '/_admin/reset',
      tlsCertPath: '/_floci/tls-cert',
    });
    expect(GCP.legacyControlPlane).toEqual({
      healthPath: '/_floci-gcp/health',
      initPath: '/_floci-gcp/init',
      resetPath: '/_floci-gcp/state/reset',
      tlsCertPath: '/_floci-gcp/tls-cert',
    });
    expect(OCI.legacyControlPlane).toEqual({
      healthPath: '/_floci-oci/health',
      initPath: '/_floci-oci/init',
      resetPath: '/_floci-oci/state/reset',
    });
  });
});

describe('a contract image', () => {
  it.each([AWS, AZ, GCP, OCI])('gets no legacy request from the $name wait, reset or certificate', async (d) => {
    stub = new StubEmulator({
      'GET /_floci/health': UP(d.name),
      'POST /_floci/state/reset': { status: 200, body: '{"status":"OK"}' },
      'GET /_floci/tls-cert': PEM,
    });
    const port = await stub.start();
    const { controlPlane, started: floci } = await waitAndStart(d, port);
    await floci.reset();
    await floci.reset();
    await expect(floci.getTlsCertificate()).resolves.toBe(PEM.body);
    expect(controlPlane.getMode()).toBe('contract');
    expect(stub.requests).toEqual([
      'GET /_floci/health', 'GET /_floci/init',
      'POST /_floci/state/reset',
      'POST /_floci/state/reset',
      'GET /_floci/tls-cert',
    ]);
  });

  it('that answers 503 DOWN is not ready yet, and is waited for on the contract path', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': (call) => (call <= 3 ? DOWN('gcp') : UP('gcp')) });
    const port = await stub.start();
    const { controlPlane } = await waitAndStart(GCP, port);
    expect(controlPlane.getMode()).toBe('contract');
    expect(stub.requests).toEqual([...Array(4).fill('GET /_floci/health'), 'GET /_floci/init']);
  });

  it('that stays DOWN times the wait out, naming the answer', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': DOWN('az') });
    const port = await stub.start();
    await expect(waitAndStart(AZ, port, { timeoutMs: 200 })).rejects.toThrow(
      'floci-az was not ready on /_floci/health after 200ms (last answer: HTTP 503 DOWN)',
    );
  });

  it('that answers 401 (oci signature enforcement) is a contract image', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': (call) => (call === 1 ? { status: 401 } : UP('oci')) });
    const port = await stub.start();
    const { controlPlane } = await waitAndStart(OCI, port);
    expect(controlPlane.getMode()).toBe('contract');
    expect(stub.under('/_floci-oci/')).toEqual([]);
  });

  it('is waited for through connection errors while it starts, without deciding anything', async () => {
    const probe = new StubEmulator({});
    const port = await probe.start();
    await probe.stop();
    stub = new StubEmulator({ 'GET /_floci/health': UP('gcp') });
    const late = new Promise((resolve) => setTimeout(resolve, 150)).then(() => stub.start(port));
    const { controlPlane } = await waitAndStart(GCP, port);
    await late;
    expect(controlPlane.getMode()).toBe('contract');
    expect(stub.requests).toEqual(['GET /_floci/health', 'GET /_floci/init']);
  });

  it('that names another cloud fails the wait with a clear message', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': UP('az') });
    const port = await stub.start();
    await expect(waitAndStart(AWS, port)).rejects.toThrow('port 4566 answered as floci-az, expected floci (aws)');
  });

  it('that names another cloud while DOWN fails the wait too', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': DOWN('aws') });
    const port = await stub.start();
    await expect(waitAndStart(OCI, port)).rejects.toThrow('port 4599 answered as floci, expected floci-oci (oci)');
  });

  it('waits for HTTPS on the same path once TLS is enabled, and times out without it', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': UP('gcp') });
    const port = await stub.start();
    await expect(waitAndStart(GCP, port, { tls: true, timeoutMs: 200 })).rejects.toThrow(
      'floci-gcp was not ready on /_floci/health over HTTPS after 200ms (last answer: no answer)',
    );
  });
});

describe('a pre-contract image', () => {
  it.each([
    { d: GCP, legacy: '/_floci-gcp' },
    { d: OCI, legacy: '/_floci-oci' },
  ])('on $d.name: a 404 on /_floci/health moves the wait and reset to $legacy for good', async ({ d, legacy }) => {
    stub = new StubEmulator({
      [`GET ${legacy}/health`]: { status: 200, body: '{"status":"UP"}' },
      [`POST ${legacy}/state/reset`]: { status: 200, body: '{"status":"OK"}' },
      [`GET ${legacy}/tls-cert`]: PEM,
    });
    const port = await stub.start();
    const { controlPlane, started: floci } = await waitAndStart(d, port);
    expect(controlPlane.getMode()).toBe('legacy');
    await floci.reset();
    await floci.reset();
    expect(stub.under('/_floci/')).toEqual(['GET /_floci/health']);
    expect(stub.under(legacy)).toEqual([`GET ${legacy}/health`, `GET ${legacy}/init`, `POST ${legacy}/state/reset`, `POST ${legacy}/state/reset`]);
  });

  it('keeps retrying a 404 on the legacy health path, without going back to /_floci', async () => {
    stub = new StubEmulator({
      'GET /_floci-gcp/health': (call) => (call <= 3 ? { status: 404 } : { status: 200, body: '{"status":"UP"}' }),
    });
    const port = await stub.start();
    const { controlPlane } = await waitAndStart(GCP, port);
    expect(controlPlane.getMode()).toBe('legacy');
    expect(stub.requests).toEqual(['GET /_floci/health', ...Array(4).fill('GET /_floci-gcp/health'), 'GET /_floci-gcp/init']);
  });

  it('reads the certificate from the gcp legacy path', async () => {
    stub = new StubEmulator({ 'GET /_floci-gcp/health': { status: 200 }, 'GET /_floci-gcp/tls-cert': PEM });
    const port = await stub.start();
    const { started: floci } = await waitAndStart(GCP, port);
    await expect(floci.getTlsCertificate()).resolves.toBe(PEM.body);
    expect(stub.requests).toEqual(['GET /_floci/health', 'GET /_floci-gcp/health', 'GET /_floci-gcp/init', 'GET /_floci-gcp/tls-cert']);
  });

  it('reports no certificate on an older oci, without asking it', async () => {
    stub = new StubEmulator({ 'GET /_floci-oci/health': { status: 200 } });
    const port = await stub.start();
    const { started: floci } = await waitAndStart(OCI, port);
    await expect(floci.getTlsCertificate()).rejects.toThrow(
      'TLS certificate not available: this floci-oci image predates /_floci/tls-cert',
    );
    expect(stub.requests).toEqual(['GET /_floci/health', 'GET /_floci-oci/health', 'GET /_floci-oci/init']);
  });

  it('resets an older az on /_admin/reset (204), decided on the first reset and kept', async () => {
    stub = new StubEmulator({
      'GET /_floci/health': { status: 200, body: '{"status":"UP"}' },
      'POST /_admin/reset': { status: 204 },
      'GET /_floci/tls-cert': PEM,
    });
    const port = await stub.start();
    const { controlPlane, started: floci } = await waitAndStart(AZ, port);
    expect(controlPlane.getMode()).toBeUndefined(); // az health is the same path on both: it cannot tell
    await floci.reset();
    expect(controlPlane.getMode()).toBe('legacy');
    await floci.reset();
    await expect(floci.getTlsCertificate()).resolves.toBe(PEM.body);
    expect(stub.requests).toEqual([
      'GET /_floci/health', 'GET /_floci/init',
      'POST /_floci/state/reset',
      'POST /_admin/reset',
      'POST /_admin/reset',
      'GET /_floci/tls-cert',
    ]);
  });

  it('reads an older aws certificate from /_floci/ca.pem', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': { status: 200 }, 'GET /_floci/ca.pem': PEM });
    const port = await stub.start();
    const { controlPlane, started: floci } = await waitAndStart(AWS, port);
    await expect(floci.getTlsCertificate()).resolves.toBe(PEM.body);
    expect(controlPlane.getMode()).toBe('legacy');
    expect(stub.requests).toEqual(['GET /_floci/health', 'GET /_floci/init', 'GET /_floci/tls-cert', 'GET /_floci/ca.pem']);
  });
});

describe('a 503 on /_floci/health without a Floci status', () => {
  const GOOGLE_503 = { status: 503, body: JSON.stringify({ error: { code: 503, message: 'Service unavailable' } }) };

  it('moves an older gcp (Cloud Storage disabled) to its legacy paths when /_floci-gcp/health answers', async () => {
    stub = new StubEmulator({
      'GET /_floci/health': GOOGLE_503,
      'GET /_floci-gcp/health': { status: 200, body: '{"status":"UP"}' },
      'POST /_floci-gcp/state/reset': { status: 200 },
    });
    const port = await stub.start();
    const { controlPlane, started: floci } = await waitAndStart(GCP, port);
    expect(controlPlane.getMode()).toBe('legacy');
    await floci.reset();
    expect(stub.under('/_floci/')).toEqual(['GET /_floci/health']);
    expect(stub.requests.slice(-1)).toEqual(['POST /_floci-gcp/state/reset']);
  });

  it('settles nothing while the legacy health path answers 404, and keeps waiting', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': (call) => (call <= 2 ? GOOGLE_503 : UP('gcp')) });
    const port = await stub.start();
    const { controlPlane } = await waitAndStart(GCP, port);
    expect(controlPlane.getMode()).toBe('contract');
    expect(stub.requests).toEqual([
      'GET /_floci/health',
      'GET /_floci-gcp/health',
      'GET /_floci/health',
      'GET /_floci-gcp/health',
      'GET /_floci/health', 'GET /_floci/init',
    ]);
  });

  it('keeps an az wait waiting on /_floci/health, as before', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': (call) => (call <= 2 ? GOOGLE_503 : UP('az')) });
    const port = await stub.start();
    await waitAndStart(AZ, port);
    expect(stub.requests).toEqual([...Array(3).fill('GET /_floci/health'), 'GET /_floci/init']);
  });
});

describe('the aws certificate', () => {
  const startedAws = (port: number, tlsEnabled: boolean) =>
    new StartedFlociContainer(
      { getHost: () => '127.0.0.1', getMappedPort: () => port } as unknown as StartedTestContainer,
      { region: 'us-east-1', availabilityZone: 'us-east-1a', accountId: '000000000000', tlsEnabled },
    );

  it('fails without asking the emulator while TLS is off', async () => {
    stub = new StubEmulator({ 'GET /_floci/tls-cert': PEM, 'GET /_floci/ca.pem': PEM });
    const port = await stub.start();
    await expect(startedAws(port, false).getTlsCertificate()).rejects.toThrow('TLS is not enabled');
    expect(stub.requests).toEqual([]);
  });

  it('falls back to /_floci/ca.pem on a 404 only while TLS is on', async () => {
    stub = new StubEmulator({ 'GET /_floci/ca.pem': PEM });
    const port = await stub.start();
    await expect(startedAws(port, true).getTlsCertificate()).resolves.toBe(PEM.body);
    expect(stub.requests).toEqual(['GET /_floci/tls-cert', 'GET /_floci/ca.pem']);
  });
});

describe('TLS on a started aws container', () => {
  afterEach(() => jest.restoreAllMocks());

  /** Start `floci` with Docker stubbed out, its port mapped to the stub emulator. */
  const startAgainstStub = async (floci: FlociContainer, port: number) => {
    jest.spyOn(GenericContainer.prototype, 'start').mockResolvedValue({
      getHost: () => '127.0.0.1',
      getMappedPort: () => port,
    } as unknown as StartedTestContainer);
    return floci.start();
  };

  it('is on when enabled through TlsConfig', async () => {
    stub = new StubEmulator({ 'GET /_floci/tls-cert': PEM });
    const port = await stub.start();
    const started = await startAgainstStub(new FlociContainer().withTlsConfig(new TlsConfig(true)), port);
    expect(started.getSecureEndpoint()).toBe(`https://127.0.0.1:${port}`);
    await expect(started.getTlsCertificate()).resolves.toBe(PEM.body);
  });

  it('is on when enabled through a raw withEnv', async () => {
    stub = new StubEmulator({ 'GET /_floci/tls-cert': PEM });
    const port = await stub.start();
    const started = await startAgainstStub(new FlociContainer().withEnv('FLOCI_TLS_ENABLED', 'true'), port);
    expect(started.getSecureEndpoint()).toBe(`https://127.0.0.1:${port}`);
    await expect(started.getTlsCertificate()).resolves.toBe(PEM.body);
  });

  it('is off by default, and asks the emulator nothing', async () => {
    stub = new StubEmulator({ 'GET /_floci/tls-cert': PEM, 'GET /_floci/ca.pem': PEM });
    const port = await stub.start();
    const started = await startAgainstStub(new FlociContainer(), port);
    expect(() => started.getSecureEndpoint()).toThrow('TLS is not enabled');
    await expect(started.getTlsCertificate()).rejects.toThrow('TLS is not enabled');
    expect(stub.requests).toEqual([]);
  });

  it('is off when withEnv turns off what TlsConfig turned on', async () => {
    stub = new StubEmulator({ 'GET /_floci/tls-cert': PEM });
    const port = await stub.start();
    const floci = new FlociContainer().withTlsConfig(new TlsConfig(true)).withEnv('FLOCI_TLS_ENABLED', 'false');
    const started = await startAgainstStub(floci, port);
    expect(() => started.getSecureEndpoint()).toThrow('TLS is not enabled');
    await expect(started.getTlsCertificate()).rejects.toThrow('TLS is not enabled');
    expect(stub.requests).toEqual([]);
  });
});

describe('a started container built without the wait', () => {
  it('decides on its first control call', async () => {
    stub = new StubEmulator({ 'POST /_floci-gcp/state/reset': { status: 200 } });
    const port = await stub.start();
    const floci = started(GCP, port);
    await floci.reset();
    await floci.reset();
    expect(stub.requests).toEqual(['POST /_floci/state/reset', 'POST /_floci-gcp/state/reset', 'POST /_floci-gcp/state/reset']);
  });

  it('reports a failed reset when neither path answers', async () => {
    stub = new StubEmulator({});
    const port = await stub.start();
    await expect(started(AZ, port).reset()).rejects.toThrow('state reset failed with HTTP 404');
  });

  it('reports TLS off when the certificate path answers 404 on a contract image', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': UP('gcp') });
    const port = await stub.start();
    const { started: floci } = await waitAndStart(GCP, port);
    await expect(floci.getTlsCertificate()).rejects.toThrow('TLS certificate not available (HTTP 404)');
    expect(stub.under('/_floci-gcp/')).toEqual([]);
  });
});

describe('pinned images', () => {
  it('declare each tag once, one contract and one pre-contract image per cloud', () => {
    const pins = pinnedImages();
    expect(new Set(pins.map((p) => p.image)).size).toBe(pins.length);
    expect(pins.filter((p) => p.set === 'contract').map((p) => p.image)).toEqual([
      'floci/floci:2.7.0',
      'floci/floci-az:0.20.0',
      'floci/floci-gcp:0.16.0',
      'floci/floci-oci:0.9.1',
    ]);
    expect(pins.filter((p) => p.set === 'pre-contract').map((p) => p.image)).toEqual([
      'floci/floci:2.3.0',
      'floci/floci-az:0.15.0',
      'floci/floci-gcp:0.11.0',
      'floci/floci-oci:0.5.0',
    ]);
    expect(pins.filter((p) => p.set === undefined)).toEqual([]);
  });
});


describe('hook-aware readiness', () => {
  it.each([AWS, AZ, GCP, OCI])('waits for $name completed.ready', async (d) => {
    stub = new StubEmulator({
      'GET /_floci/health': UP(d.name),
      'GET /_floci/init': (call) => ({ status: 200, body: JSON.stringify({ completed: { ready: call > 1 } }) }),
    });
    await waitAndStart(d, await stub.start());
    expect(stub.requests).toEqual(['GET /_floci/health', 'GET /_floci/init', 'GET /_floci/health', 'GET /_floci/init']);
  });

  it.each(['{', '{}', '{"ready":true}', '{"completed":{"ready":"true"}}', '{"completed":{"ready":1}}', '{"scripts":{"ready":true}}'])('rejects invalid init %s', async (body) => {
    stub = new StubEmulator({ 'GET /_floci/health': UP('gcp'), 'GET /_floci/init': { status: 200, body } });
    await expect(waitAndStart(GCP, await stub.start(), { timeoutMs: 50 })).rejects.toThrow('/_floci/init');
    expect(stub.under('/_floci-gcp/')).toEqual([]);
  });

  it.each([401, 404, 500])('does not downgrade current init HTTP %s', async (status) => {
    stub = new StubEmulator({ 'GET /_floci/health': UP('oci'), 'GET /_floci/init': { status, body: '{"completed":{"ready":true}}' } });
    await expect(waitAndStart(OCI, await stub.start(), { timeoutMs: 50 })).rejects.toThrow('/_floci/init');
    expect(stub.under('/_floci-oci/')).toEqual([]);
  });

  it.each([false, true])('rejects init readiness arriving after the deadline (TLS %s)', async (tls) => {
    const fetchMock = jest.spyOn(global, 'fetch').mockImplementation(async (url) => {
      if (String(url).endsWith('/health')) {
        return new Response(UP('gcp').body, { status: 200 });
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
      return new Response('{"completed":{"ready":true}}', { status: 200 });
    });
    try {
      await expect(waitAndStart(GCP, 4588, { timeoutMs: 50, tls })).rejects.toThrow('/_floci/init');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('uses health when old Azure has no init endpoint', async () => {
    stub = new StubEmulator({ 'GET /_floci/health': UP('az'), 'GET /_floci/init': { status: 404 } });
    await waitAndStart(AZ, await stub.start());
    expect(stub.requests).toEqual(['GET /_floci/health', 'GET /_floci/init']);
  });
});
