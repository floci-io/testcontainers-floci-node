import https from 'https';
import { Readable } from 'stream';
import { getContainerRuntimeClient } from 'testcontainers';
import type { WaitStrategy } from 'testcontainers';
import { baseUrlFor } from './CloudDescriptor';
import type { CloudDescriptor, ControlPlanePaths } from './CloudDescriptor';

export const START_SCRIPT_NAME = 'testcontainers-floci-start.sh';
export const START_SCRIPT_READY_NAME = `${START_SCRIPT_NAME}.ready`;
export const START_SCRIPT_PATH = `/tmp/${START_SCRIPT_NAME}`;
export const START_SCRIPT_READY = `/tmp/${START_SCRIPT_READY_NAME}`;

/** Coordinates pre-start entrypoint wrapping (`beforeContainerCreated`) with `ControlPlaneWait` script injection. */
export interface BaseUrlInjection {
  readonly env: Readonly<Record<string, string>>;
  originalCommand?: readonly string[];
}

export interface TarEntry {
  readonly name: string;
  readonly content: Buffer;
  readonly mode: number;
}

/** Single-quote a value for `/bin/sh`. */
export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

/** Build the `/bin/sh` wrapper script that exports `envName` and `exec`s `command` as PID 1. */
export function startScript(envName: string, baseUrl: string, command: readonly string[]): string {
  const args = command.map(shellQuote).join(' ');
  return `#!/bin/sh\nexport ${envName}=${shellQuote(baseUrl)}\nexec ${args}\n`;
}

/** Encode in-memory files into a POSIX ustar tar archive buffer. */
export function buildTarArchive(entries: readonly TarEntry[]): Buffer {
  const chunks: Buffer[] = [];
  for (const entry of entries) {
    if (Buffer.byteLength(entry.name) > 100) {
      throw new Error(`Tar entry name exceeds 100 bytes: ${entry.name}`);
    }
    const header = Buffer.alloc(512);
    header.write(entry.name, 0, 100, 'utf8');
    header.write(`${(entry.mode & 0o7777).toString(8).padStart(7, '0')}\0`, 100, 8, 'ascii');
    header.write('0000000\0', 108, 8, 'ascii');
    header.write('0000000\0', 116, 8, 'ascii');
    header.write(`${entry.content.length.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii');
    header.write('00000000000\0', 136, 12, 'ascii');
    header.fill(0x20, 148, 156);
    header.write('0', 156, 1, 'ascii');
    header.write('ustar\0', 257, 6, 'ascii');
    header.write('00', 263, 2, 'ascii');

    let checksum = 0;
    for (let i = 0; i < 512; i++) {
      checksum += header[i];
    }
    header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
    chunks.push(header);

    if (entry.content.length > 0) {
      chunks.push(entry.content);
      const remainder = entry.content.length % 512;
      if (remainder !== 0) {
        chunks.push(Buffer.alloc(512 - remainder));
      }
    }
  }
  chunks.push(Buffer.alloc(1024));
  return Buffer.concat(chunks);
}

/** Build a single tar archive carrying the start script (mode 0755) before its ready marker (mode 0644). */
export function buildStartTarArchive(envName: string, baseUrl: string, command: readonly string[]): Buffer {
  const script = Buffer.from(startScript(envName, baseUrl, command), 'utf8');
  return buildTarArchive([
    { name: START_SCRIPT_NAME, content: script, mode: 0o755 },
    { name: START_SCRIPT_READY_NAME, content: Buffer.alloc(0), mode: 0o644 },
  ]);
}

/** One control-plane purpose, named by its descriptor field. */
export type ControlPlanePurpose = keyof ControlPlanePaths;

/**
 * Which control plane a started emulator speaks: the `/_floci` contract, or the legacy paths of an
 * image that predates it. `undefined` while nothing has told them apart yet.
 */
export type ControlPlaneMode = 'contract' | 'legacy';

/** The emulator's product name, e.g. `floci` for aws and `floci-az` for az. */
export function productName(cloud: string): string {
  return cloud === 'aws' ? 'floci' : `floci-${cloud}`;
}

/**
 * The control plane of one container: the `/_floci` contract, with a fallback to the cloud's legacy
 * paths for images that predate it.
 *
 * The fallback is decided once and then kept for the container's life. A 404 on the contract health
 * path marks a pre-contract image (the readiness wait sees it first). Where the contract and legacy
 * health paths are the same (aws, az), health cannot tell them apart, so the first control call
 * whose contract path differs from its legacy path decides instead: a non-404 answer means
 * contract, and a 404 followed by a non-404 answer on the legacy path means legacy.
 *
 * The fallback is temporary: delete `legacyControlPlane` from the descriptors and the legacy branches
 * here once no supported image predates the contract.
 */
export class ControlPlane {
  private mode?: ControlPlaneMode;
  private readinessInitPath?: string;

  constructor(private readonly descriptor: CloudDescriptor, mode?: ControlPlaneMode) {
    this.mode = mode;
  }

  /** What is known so far: `contract`, `legacy`, or `undefined` while undecided. */
  getMode(): ControlPlaneMode | undefined {
    return this.mode;
  }

  /** The path a request for `purpose` goes to now, or `undefined` when this image does not serve it. */
  pathFor(purpose: ControlPlanePurpose): string | undefined {
    return this.mode === 'legacy' ? this.legacyPath(purpose) : this.descriptor[purpose];
  }

  /**
   * Record an answer on the health path during the readiness wait. A 404 on the contract health
   * path of a cloud whose legacy health path differs switches to legacy (and returns `true`); any
   * other HTTP answer there means contract.
   */
  observeHealth(status: number): boolean {
    if (this.mode !== undefined || !this.telling('healthPath')) {
      return false;
    }
    if (status === 404) {
      this.mode = 'legacy';
      return true;
    }
    this.mode = 'contract';
    return false;
  }

  /**
   * The legacy health path to check while undecided, on a cloud whose health path moved (gcp, oci);
   * `undefined` otherwise. The wait checks it when `/_floci/health` answers a 503 that is not a
   * Floci health body, e.g. the Google error an older floci-gcp with Cloud Storage disabled answers.
   */
  legacyHealthToCheck(): string | undefined {
    return this.mode === undefined && this.telling('healthPath') ? this.legacyPath('healthPath') : undefined;
  }

  /** Switch to the legacy paths for good, once the legacy health path answered. */
  useLegacy(): void {
    this.mode ??= 'legacy';
  }

  /**
   * Send one control-plane request for `purpose` to `endpoint`, falling back to the legacy path
   * while undecided and the contract path answers 404. Resolves `undefined` when this image does not
   * serve the purpose at all (e.g. the TLS certificate on an older floci-oci).
   */
  async request(endpoint: string, purpose: ControlPlanePurpose, init?: RequestInit): Promise<Response | undefined> {
    const path = this.pathFor(purpose);
    if (path === undefined) {
      return undefined;
    }
    const res = await send(endpoint + path, init);
    if (this.mode !== undefined || !this.telling(purpose)) {
      return res;
    }
    if (res.status !== 404) {
      this.mode = 'contract';
      return res;
    }
    const legacy = this.legacyPath(purpose);
    if (legacy === undefined) {
      return res;
    }
    const old = await send(endpoint + legacy, init);
    if (old.status === 404) {
      return res;
    }
    this.mode = 'legacy';
    return old;
  }

  /** Probe completed.ready; an empty legacy init path means health-only readiness. */
  async probeInit(endpoint: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<{ path: string; answer?: HealthAnswer } | undefined> {
    const selected = this.readinessInitPath;
    const path = selected ?? this.pathFor('initPath');
    if (!path) return undefined;
    const answer = await httpGet(endpoint + path, timeoutMs);
    if (answer?.status === 404) {
      if (selected === undefined && this.mode !== 'legacy' && !this.telling('healthPath')
          && this.legacyPath('initPath') !== path) {
        this.readinessInitPath = this.legacyPath('initPath') ?? '';
        if (!this.readinessInitPath) return undefined;
      }
    } else if (answer) {
      this.readinessInitPath = path;
    }
    return { path, answer };
  }

  private legacyPath(purpose: ControlPlanePurpose): string | undefined {
    const legacy = this.descriptor.legacyControlPlane;
    return legacy ? legacy[purpose] : this.descriptor[purpose];
  }

  /** Whether an answer on the contract path of `purpose` tells a contract image from an older one. */
  private telling(purpose: ControlPlanePurpose): boolean {
    return this.descriptor.legacyControlPlane !== undefined && this.legacyPath(purpose) !== this.descriptor[purpose];
  }
}

function send(url: string, init?: RequestInit): Promise<Response> {
  return init ? fetch(url, init) : fetch(url);
}

/** One answer on the health path: its status and, unless it was a 404, its body. */
interface HealthAnswer {
  status: number;
  body: string;
}

function initReady(body: string): boolean {
  try {
    const answer: unknown = JSON.parse(body);
    if (!answer || typeof answer !== 'object' || !('completed' in answer)) return false;
    const completed = answer.completed;
    return !!completed && typeof completed === 'object' && 'ready' in completed && completed.ready === true;
  } catch {
    return false;
  }
}

const REQUEST_TIMEOUT_MS = 1_000;

async function httpGet(url: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<HealthAnswer | undefined> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(Math.max(1, Math.ceil(Math.min(REQUEST_TIMEOUT_MS, timeoutMs)))) });
    if (res.status === 404) {
      // A 404 body is never read: an older floci-gcp answers with a Cloud Storage error there.
      await res.body?.cancel();
      return { status: 404, body: '' };
    }
    return { status: res.status, body: await res.text() };
  } catch {
    return undefined;
  }
}

/** One HTTPS GET on a fresh connection, certificate unchecked: the status, or `undefined` on any error. */
function httpsStatus(url: string): Promise<number | undefined> {
  return new Promise((resolve) => {
    const req = https.get(url, { agent: false, rejectUnauthorized: false, timeout: REQUEST_TIMEOUT_MS }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(undefined));
  });
}

function describeAnswer(answer: HealthAnswer | undefined): string {
  if (!answer) {
    return 'no answer';
  }
  const status = jsonField(answer.body, 'status');
  return status ? `HTTP ${answer.status} ${status}` : `HTTP ${answer.status}`;
}

function jsonField(body: string, field: string): string | undefined {
  try {
    const value = (JSON.parse(body) as Record<string, unknown>)[field];
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Whether `body` is a Floci health answer: JSON whose `status` is `UP` or `DOWN`. */
function isFlociHealth(body: string): boolean {
  const status = jsonField(body, 'status');
  return status === 'UP' || status === 'DOWN';
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The readiness wait every Floci container starts with: health succeeds, then init reports
 * completed.ready over HTTP. Older images without an init endpoint use health only. When TLS is
 * enabled, health must also succeed over HTTPS on the same port (certificate unchecked). The
 * emulators accept connections a few hundred milliseconds before their HTTPS backend listens.
 *
 * It polls the contract's `/_floci/health`. A 404 there switches the container to its cloud's
 * legacy health path, which it then keeps polling; a 404 on the legacy path just means not ready
 * yet. A 503 (`status: DOWN`), a 401 or a connection error means not ready yet. A 503 without a Floci
 * `status` (gcp, oci) is checked against the legacy health path, and a non-404 answer there means legacy. An answer that
 * names another `cloud` fails at once.
 */
export class ControlPlaneWait implements WaitStrategy {
  private startupTimeout = 60_000;
  private startupTimeoutSet = false;

  constructor(
    private readonly descriptor: CloudDescriptor,
    readonly controlPlane: ControlPlane,
    /** Whether to wait for HTTPS too. */
    readonly tls: boolean,
    private readonly options: { host?: string; intervalMs?: number; baseUrlInjection?: BaseUrlInjection } = {},
  ) {}

  /** Health transport probes; HTTP init readiness is checked after a successful health probe. */
  probes(): string[] {
    const path = this.controlPlane.pathFor('healthPath');
    const probes = [`http:${this.descriptor.port}${path}`];
    return this.tls ? [...probes, `https:${this.descriptor.port}${path}`] : probes;
  }

  withStartupTimeout(startupTimeout: number): this {
    this.startupTimeout = startupTimeout;
    this.startupTimeoutSet = true;
    return this;
  }

  isStartupTimeoutSet(): boolean {
    return this.startupTimeoutSet;
  }

  getStartupTimeout(): number {
    return this.startupTimeout;
  }

  async waitUntilReady(...[container, boundPorts]: Parameters<WaitStrategy['waitUntilReady']>): Promise<void> {
    // FlociBaseContainer.startContainer() always pairs containers with ControlPlaneWait so
    // wrapped entrypoints receive the start script before the readiness poll starts.
    const runtimeClient = this.options.host ? undefined : await getContainerRuntimeClient();
    const host = this.options.host ?? runtimeClient!.info.containerRuntime.host;
    const port = boundPorts.getBinding(this.descriptor.port);

    const baseUrlInjection = this.options.baseUrlInjection;
    if (baseUrlInjection?.originalCommand && baseUrlInjection.originalCommand.length > 0 && this.descriptor.baseUrlEnv) {
      const tar = buildStartTarArchive(
        this.descriptor.baseUrlEnv,
        baseUrlFor(this.descriptor, baseUrlInjection.env, port, host),
        baseUrlInjection.originalCommand,
      );
      const client = runtimeClient ?? (await getContainerRuntimeClient());
      await client.container.putArchive(container, Readable.from(tar), '/tmp');
    }

    const deadline = Date.now() + this.startupTimeout;
    const interval = this.options.intervalMs ?? 250;

    let answer: HealthAnswer | undefined;
    let pendingInit: { path: string; answer?: HealthAnswer } | undefined;
    for (;;) {
      let path = this.controlPlane.pathFor('healthPath') as string;
      answer = await httpGet(`http://${host}:${port}${path}`);
      if (answer) {
        const legacyHealth = this.controlPlane.legacyHealthToCheck();
        if (answer.status === 503 && legacyHealth !== undefined && !isFlociHealth(answer.body)) {
          // A 503 without a Floci `status` settles nothing on the contract side: ask the legacy path.
          const old = await httpGet(`http://${host}:${port}${legacyHealth}`);
          if (old && old.status !== 404) {
            this.controlPlane.useLegacy();
            continue;
          }
        } else if (this.controlPlane.observeHealth(answer.status)) {
          continue; // A pre-contract image: poll its legacy health path from now on.
        }
        if (answer.status !== 404) {
          this.checkCloud(answer.body);
        }
        const remaining = deadline - Date.now();
        if (answer.status === 200 && remaining > 0) {
          const init = await this.controlPlane.probeInit(`http://${host}:${port}`, remaining);
          if (!init && Date.now() < deadline) break;
          if (init) {
            pendingInit = init;
            path = init.path;
            answer = init.answer;
            if (answer?.status === 200 && initReady(answer.body) && Date.now() < deadline) break;
          }
        }
      }
      if (Date.now() >= deadline) {
        if (answer?.status === 200 && pendingInit) {
          path = pendingInit.path;
          answer = pendingInit.answer;
        }
        throw this.timeout(path, describeAnswer(answer) + (answer && path !== this.controlPlane.pathFor('healthPath') ? `: ${answer.body.slice(0, 500)}` : ''));
      }
      await sleep(interval);
    }

    if (this.tls) {
      const path = this.controlPlane.pathFor('healthPath') as string;
      let status: number | undefined;
      while ((status = await httpsStatus(`https://${host}:${port}${path}`)) !== 200) {
        if (Date.now() >= deadline) {
          throw this.timeout(`${path} over HTTPS`, status === undefined ? 'no answer' : `HTTP ${status}`);
        }
        await sleep(interval);
      }
    }
  }

  /** Fail when the health answer says it comes from another Floci emulator. */
  private checkCloud(body: string): void {
    const cloud = jsonField(body, 'cloud');
    if (cloud !== undefined && cloud !== this.descriptor.name) {
      throw new Error(
        `port ${this.descriptor.port} answered as ${productName(cloud)}, ` +
          `expected ${productName(this.descriptor.name)} (${this.descriptor.name})`,
      );
    }
  }

  private timeout(path: string, last: string): Error {
    return new Error(
      `${productName(this.descriptor.name)} was not ready on ${path} after ${this.startupTimeout}ms (last answer: ${last})`,
    );
  }
}
