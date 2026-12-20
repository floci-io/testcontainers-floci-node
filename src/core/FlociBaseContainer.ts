import { ENVIRONMENT_ALIASES, canonicalEnvironmentKey, compatibleEnvironment } from './EnvironmentAliases';
import crypto from 'crypto';
import { GenericContainer, Network, getContainerRuntimeClient } from 'testcontainers';
import type { ExecResult, StartedNetwork, StartedTestContainer, WaitStrategy } from 'testcontainers';
import {
  CloudDescriptor,
  NAMESPACE_LABEL,
  dockerSocketRequired,
  networkEnv,
  resourceNamespaceEnv,
  serviceEnabled,
  serviceEnv,
  shouldSetBaseUrl,
  tlsEnabled,
} from './CloudDescriptor';
import {
  ControlPlane,
  ControlPlaneWait,
  START_SCRIPT_PATH,
  START_SCRIPT_READY,
  productName,
} from './ControlPlane';
import type { BaseUrlInjection } from './ControlPlane';

export const DOCKER_SOCKET = '/var/run/docker.sock';

/** Valid log levels for a Floci emulator. */
export type LogLevel = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

const LOG_LEVELS: LogLevel[] = ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR'];

/** What a service config writes into: env vars and, for some services, exposed ports. */
export interface FlociContainerTarget {
  withEnv(key: string, value: string): unknown;
  withExposedPort(port: number): unknown;
  /** Final TLS mode, used for listeners that exist only while TLS is enabled. */
  isTlsEnabled?(): boolean;
}

/** An owned configuration file copied into the emulator before startup. */
export interface ContainerFile {
  readonly content: string;
  readonly target: string;
  readonly envKey: string;
}

/** A per-service config: writes its env vars, and exposes ports when the service needs them. */
export interface ServiceConfig {
  applyEnvVarsTo(container: FlociContainerTarget): void;
  applyExposedPortsTo(container: FlociContainerTarget): void;
}

export interface BindMount {
  source: string;
  target: string;
  mode: 'rw' | 'ro';
}

function normalizeCommandPart(part: string | string[] | null | undefined): string[] {
  if (Array.isArray(part)) {
    return [...part];
  }
  return typeof part === 'string' && part.length > 0 ? [part] : [];
}

/** Internal container subclass that wraps entrypoint/cmd once the image is pulled and before creation. */
export class FlociGenericContainer extends GenericContainer {
  constructor(
    image: string,
    private readonly descriptor: CloudDescriptor,
    private readonly baseUrlInjection?: BaseUrlInjection,
  ) {
    super(image);
  }

  protected override async beforeContainerCreated(): Promise<void> {
    if (!this.baseUrlInjection || !this.descriptor.baseUrlEnv) {
      return;
    }
    let entrypoint = normalizeCommandPart(this.createOpts.Entrypoint);
    let cmd = normalizeCommandPart(this.createOpts.Cmd);
    if (entrypoint.length === 0) {
      try {
        const client = await getContainerRuntimeClient();
        const info = await client.image.inspect(this.imageName);
        const cfg = (info as { Config?: { Entrypoint?: string | string[] | null; Cmd?: string[] | null } }).Config;
        entrypoint = normalizeCommandPart(cfg?.Entrypoint);
        if (cmd.length === 0) {
          cmd = normalizeCommandPart(cfg?.Cmd);
        }
      } catch (err) {
        // Leave the container unwrapped so startup still proceeds without FLOCI_BASE_URL.
        console.warn(
          `testcontainers-floci: skipping ${this.descriptor.baseUrlEnv} wrapper; could not inspect image ${this.imageName.string}: ${err instanceof Error ? err.message : String(err)}`,
        );
        return;
      }
    }
    const original = [...entrypoint, ...cmd];
    if (original.length === 0) {
      return;
    }
    this.baseUrlInjection.originalCommand = original;
    this.createOpts.Entrypoint = ['sh'];
    this.createOpts.Cmd = [
      '-c',
      `while [ ! -f ${START_SCRIPT_READY} ]; do sleep 0.1; done; exec sh ${START_SCRIPT_PATH}`,
    ];
  }
}

/** The env vars a config writes, without touching a container. */
function envOf(cfg: ServiceConfig): Record<string, string> {
  const env: Record<string, string> = {};
  cfg.applyEnvVarsTo({ withEnv: (key, value) => (env[key] = value), withExposedPort: () => undefined });
  return env;
}

/**
 * A Floci emulator container configured by its cloud's {@link CloudDescriptor}.
 *
 * Owns what every cloud shares: env and port plumbing, readiness on the health path, Docker
 * socket detection from the final env, a dedicated network, a unique resource namespace and the
 * log level. A cloud module adds its typed service configs and builds its own started container.
 */
export abstract class FlociBaseContainer {
  static readonly STARTUP_TIMEOUT_MS: number = 120_000;

  protected readonly image: string;
  protected readonly envVars: Record<string, string> = {};
  private readonly explicitAliases: Record<string, string> = {};
  private readonly explicitFilePaths: Record<string, string> = {};
  private readonly exposedPorts: Set<number>;
  private readonly manualExposedPorts: Set<number> = new Set();
  private readonly configuredPortServices: Map<string, ServiceConfig> = new Map();
  /** `undefined`: detect from the env at start; `null`: never mount; a path: always mount it. */
  private dockerSocket: string | null | undefined = undefined;
  protected dedicatedNetworkName?: string;
  protected logLevel: LogLevel = 'WARN';

  protected constructor(protected readonly descriptor: CloudDescriptor, image?: string) {
    this.image = image ?? descriptor.defaultImage;
    this.exposedPorts = new Set([descriptor.port]);
    for (const [key, value] of Object.entries(descriptor.defaultEnv ?? {})) {
      this.applyGeneratedEnv(key, value);
    }
    // Sibling containers are named after the resource; a unique namespace per container keeps
    // parallel test runs from colliding and makes leftovers attributable.
    this.withEnv(resourceNamespaceEnv(descriptor), `tc-${crypto.randomBytes(4).toString('hex')}`);
    this.withEnv(descriptor.logLevelEnv, this.logLevel);
  }

  withEnv(key: string, value: string): this {
    const canonical = canonicalEnvironmentKey(key);
    this.validateNetworkValue(canonical, value);
    if (['FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH', 'FLOCI_AZ_SERVICES_ENTRA_SEED_FILE',
      'FLOCI_AZ_SERVICES_SERVICE_BUS_TOPOLOGY_FILE', 'FLOCI_SERVICES_EC2_IMAGE_CATALOG_PATH', 'FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE'].includes(canonical)) {
      this.explicitFilePaths[canonical] = value;
    }
    if (ENVIRONMENT_ALIASES[canonical]) {
      this.explicitAliases[canonical] = value;
    }
    Object.assign(this.envVars, compatibleEnvironment({ [canonical]: value }));
    return this;
  }

  private applyGeneratedEnv(key: string, value: string): void {
    const canonical = canonicalEnvironmentKey(key);
    const effective = this.explicitFilePaths[canonical] ?? this.explicitAliases[canonical] ?? value;
    this.validateNetworkValue(canonical, effective);
    Object.assign(this.envVars, compatibleEnvironment({ [canonical]: effective }));
  }

  withExposedPort(port: number): this {
    this.manualExposedPorts.add(port);
    this.exposedPorts.add(port);
    return this;
  }

  /**
   * Always mount the host Docker socket (from `path`), overriding detection. By default it is
   * mounted only while an enabled, non-mocked service spawns sibling containers.
   */
  withDockerSocket(path = DOCKER_SOCKET): this {
    if (!path.trim()) {
      throw new Error('Docker socket path must not be empty');
    }
    this.dockerSocket = path;
    return this;
  }

  /**
   * Never mount the host Docker socket, overriding detection; for hosts where it cannot be
   * mounted (rootless Podman with SELinux, some CI sandboxes).
   */
  withoutDockerSocket(): this {
    this.dockerSocket = null;
    return this;
  }

  /** The socket path `start()` will mount, decided from the env as it is now, or `undefined`. */
  getDockerSocketMount(): string | undefined {
    if (this.dockerSocket === null) {
      return undefined;
    }
    if (this.dockerSocket !== undefined) {
      return this.dockerSocket;
    }
    return dockerSocketRequired(this.descriptor, this.envVars) ? DOCKER_SOCKET : undefined;
  }

  /**
   * Create an isolated Docker network shared with the containers the emulator spawns.
   * Reject conflicting explicit network settings before changing network state.
   */
  withDedicatedNetwork(): this {
    if (this.dedicatedNetworkName !== undefined) {
      this.validateDedicatedNetwork();
      return this;
    }
    const canonical = networkEnv(this.descriptor);
    const legacy = ENVIRONMENT_ALIASES[canonical];
    if (this.envVars[canonical] !== undefined || (legacy && this.envVars[legacy] !== undefined)) {
      throw new Error('Docker network is already configured; cannot also create a dedicated network');
    }
    const name = `floci-network-${crypto.randomBytes(4).toString('hex')}`;
    this.dedicatedNetworkName = name;
    this.applyGeneratedEnv(networkEnv(this.descriptor), name);
    return this;
  }

  private validateNetworkValue(key: string, value: string): void {
    if (key === networkEnv(this.descriptor) && this.dedicatedNetworkName !== undefined
        && value !== this.dedicatedNetworkName) {
      throw new Error('Docker network setting conflicts with the dedicated network');
    }
  }

  private validateDedicatedNetwork(): void {
    if (this.dedicatedNetworkName === undefined) return;
    const canonical = networkEnv(this.descriptor);
    const legacy = ENVIRONMENT_ALIASES[canonical];
    if (this.envVars[canonical] !== this.dedicatedNetworkName
        || (legacy && this.envVars[legacy] !== this.dedicatedNetworkName)) {
      throw new Error('Docker network setting conflicts with the dedicated network');
    }
  }

  getDedicatedNetworkName(): string | undefined {
    return this.dedicatedNetworkName;
  }

  /** Override the generated namespace that prefixes sibling container names. */
  withResourceNamespace(namespace: string): this {
    return this.withEnv(resourceNamespaceEnv(this.descriptor), namespace);
  }

  getResourceNamespace(): string {
    return this.envVars[resourceNamespaceEnv(this.descriptor)];
  }

  withLogLevel(level: LogLevel): this {
    if (!LOG_LEVELS.includes(level)) {
      throw new Error(`Invalid log level "${level}". Must be one of: ${LOG_LEVELS.join(', ')}`);
    }
    this.logLevel = level;
    return this.withEnv(this.descriptor.logLevelEnv, level);
  }

  getLogLevel(): LogLevel {
    return this.logLevel;
  }

  /** Record a service config that may publish ports, and recompute the exposed ports. */
  protected updatePortConfig(name: string, config: ServiceConfig): void {
    this.configuredPortServices.set(name, config);
    this.refreshExposedPorts();
  }

  protected refreshExposedPorts(): void {
    this.exposedPorts.clear();
    this.exposedPorts.add(this.descriptor.port);
    for (const port of this.manualExposedPorts) {
      this.exposedPorts.add(port);
    }
    const target: FlociContainerTarget = {
      withEnv: (key, value) => this.withEnv(key, value),
      withExposedPort: (port) => this.exposedPorts.add(port),
      isTlsEnabled: () => tlsEnabled(this.descriptor, this.envVars),
    };
    for (const config of this.configuredPortServices.values()) {
      config.applyExposedPortsTo(target);
    }
  }

  /**
   * Apply `next` in place of `previous`, the config that last wrote these settings. A key only
   * `previous` wrote is dropped, so a setting never outlives its config, and falls back to the
   * descriptor's default when it has one (e.g. the TLS https-port every container needs). A key
   * the caller has since changed with `withEnv` is left alone.
   */
  protected replaceConfigEnv(previous: ServiceConfig | undefined, next: ServiceConfig): void {
    const before = previous ? compatibleEnvironment(envOf(previous)) : {};
    for (const key of ['FLOCI_GCP_SERVICES_COMPUTE_IMAGE_CATALOG_PATH', 'FLOCI_AZ_SERVICES_ENTRA_SEED_FILE',
      'FLOCI_AZ_SERVICES_SERVICE_BUS_TOPOLOGY_FILE', 'FLOCI_SERVICES_EC2_IMAGE_CATALOG_PATH', 'FLOCI_SERVICES_STEPFUNCTIONS_MOCK_CONFIG_FILE']) {
      if (this.envVars[key] === undefined) delete this.explicitFilePaths[key];
      else if (key in before && this.envVars[key] !== before[key]) this.explicitFilePaths[key] = this.envVars[key];
    }
    const after = compatibleEnvironment(envOf(next));
    const defaults = this.descriptor.defaultEnv ?? {};
    for (const [key, value] of Object.entries(before)) {
      if (key in after || this.envVars[key] !== value || canonicalEnvironmentKey(key) in this.explicitAliases || key in this.explicitFilePaths) {
        continue;
      }
      if (key in defaults) {
        this.envVars[key] = defaults[key];
      } else {
        delete this.envVars[key];
      }
    }
    for (const [key, value] of Object.entries(after)) {
      this.applyGeneratedEnv(key, value);
    }
  }

  /** Extra bind mounts a cloud needs besides the Docker socket (e.g. persistent storage). */
  protected extraContainerFiles(): readonly ContainerFile[] { return []; }

  protected extraBindMounts(): BindMount[] {
    return [];
  }

  /**
   * The env the container starts with: the configured env plus every unset host setting of an
   * enabled service pointed at the Docker host. Without it Floci advertises sibling containers'
   * bridge addresses (e.g. RDS endpoints), which only a Linux host can reach.
   */
  private async environmentAtStart(): Promise<Record<string, string>> {
    const env = { ...this.envVars };
    const missing = (this.descriptor.hostSettings ?? [])
      .map((hs) => ({ token: hs.token, key: serviceEnv(this.descriptor, hs.token, hs.setting) }))
      .filter((hs) => env[hs.key] === undefined && serviceEnabled(this.descriptor, env, hs.token));
    if (missing.length > 0) {
      try {
        const host = (await getContainerRuntimeClient()).info.containerRuntime.host;
        for (const hs of missing) {
          if (host) {
            env[hs.key] = host;
          }
        }
      } catch {
        // No runtime to ask: the start below fails on its own, so leave Floci's default.
      }
    }
    return env;
  }

  /**
   * What "ready" means for a container started with `env`: the health path answers 200 over plain
   * HTTP and, when TLS is enabled, over HTTPS on the same port too. The emulators accept
   * connections on the shared port a few hundred milliseconds before their HTTPS backend
   * listens, so a TLS handshake right after the plain-HTTP health check would be reset. The
   * HTTPS probe does not validate the certificate.
   *
   * The wait polls the contract's `/_floci/health` and records in `controlPlane` whether the image
   * predates the contract (a 404 there), switching to the cloud's legacy health path if so.
   */
  protected readinessWait(
    env: Readonly<Record<string, string>>,
    controlPlane: ControlPlane = new ControlPlane(this.descriptor),
    baseUrlInjection?: BaseUrlInjection,
  ): WaitStrategy {
    return new ControlPlaneWait(this.descriptor, controlPlane, tlsEnabled(this.descriptor, env), {
      baseUrlInjection,
    }).withStartupTimeout(FlociBaseContainer.STARTUP_TIMEOUT_MS);
  }

  /**
   * Start the emulator and wait until its health path answers 200, over HTTPS as well when TLS
   * is enabled. `controlPlane` holds what the wait learnt about the image's control plane; hand it
   * to the started container. `tlsEnabled` says whether the container's final env turned TLS on,
   * however it was set (a TLS config or a raw `withEnv`).
   */
  protected async startContainer(): Promise<{
    container: StartedTestContainer;
    network?: StartedNetwork;
    controlPlane: ControlPlane;
    tlsEnabled: boolean;
  }> {
    this.validateDedicatedNetwork();
    this.refreshExposedPorts();
    let network: StartedNetwork | undefined;
    if (this.dedicatedNetworkName) {
      const networkName = this.dedicatedNetworkName;
      network = await new Network({ nextUuid: () => networkName }).start();
    }

    const bindMounts: BindMount[] = [];
    const socket = this.getDockerSocketMount();
    if (socket) {
      bindMounts.push({ source: socket, target: DOCKER_SOCKET, mode: 'rw' });
    }
    bindMounts.push(...this.extraBindMounts());

    const env = await this.environmentAtStart();
    const controlPlane = new ControlPlane(this.descriptor);
    const baseUrlInjection: BaseUrlInjection | undefined = shouldSetBaseUrl(this.descriptor, env)
      ? { env }
      : undefined;
    let container: GenericContainer = new FlociGenericContainer(this.image, this.descriptor, baseUrlInjection)
      .withExposedPorts(...Array.from(this.exposedPorts))
      .withEnvironment(env)
      .withBindMounts(bindMounts)
      .withWaitStrategy(this.readinessWait(env, controlPlane, baseUrlInjection));
    const files = this.extraContainerFiles().filter(file => env[file.envKey] === file.target && !(file.envKey in this.explicitFilePaths));
    if (files.length) container = container.withCopyContentToContainer(files.map(({ content, target }) => ({ content, target })));
    if (network) {
      container = container.withNetwork(network);
    }
    return { container: await container.start(), network, controlPlane, tlsEnabled: tlsEnabled(this.descriptor, env) };
  }
}

/** A running Floci emulator: endpoint, ports, exec, state reset, TLS certificate and cleanup. */
export class StartedFlociBaseContainer {
  /** The emulator's control plane: the `/_floci` contract, or an older image's legacy paths. */
  protected readonly controlPlane: ControlPlane;

  constructor(
    protected readonly container: StartedTestContainer,
    protected readonly descriptor: CloudDescriptor,
    protected readonly network?: StartedNetwork,
    private readonly dedicatedNetworkName?: string,
    private readonly resourceNamespace?: string,
    controlPlane?: ControlPlane,
  ) {
    // Without what the readiness wait learnt, the first control call decides.
    this.controlPlane = controlPlane ?? new ControlPlane(descriptor);
  }

  /** Prefix of the sibling containers' names; their `floci_namespace` label holds it. */
  getResourceNamespace(): string | undefined {
    return this.resourceNamespace;
  }

  /** Base URL of the emulator, e.g. `http://localhost:32768`. */
  getEndpoint(): string {
    return `http://${this.container.getHost()}:${this.container.getMappedPort(this.descriptor.port)}`;
  }

  getMappedPort(port: number): number {
    return this.container.getMappedPort(port);
  }

  getDedicatedNetworkName(): string | undefined {
    return this.dedicatedNetworkName;
  }

  async exec(command: string[]): Promise<ExecResult> {
    return this.container.exec(command);
  }

  /**
   * Wipe all emulator state (buckets, queues, tables, ...) without restarting. POSTs to
   * `/_floci/state/reset`, or to the cloud's legacy reset path on an image older than the contract;
   * any 2xx is success.
   */
  async reset(): Promise<void> {
    if (!this.descriptor.resetPath) {
      throw new Error(`the ${this.descriptor.name} emulator has no state reset`);
    }
    const res = await this.controlPlane.request(this.getEndpoint(), 'resetPath', { method: 'POST' });
    if (!res) {
      throw new Error(`this ${productName(this.descriptor.name)} image has no state reset`);
    }
    if (!res.ok) {
      throw new Error(`state reset failed with HTTP ${res.status}`);
    }
  }

  /**
   * The PEM certificate to trust for the emulator's HTTPS endpoint, from `/_floci/tls-cert` (or the
   * cloud's legacy path on an image older than the contract). Fails unless TLS is enabled, and on an
   * image that serves no certificate (floci-oci before 0.7.0).
   */
  async getTlsCertificate(): Promise<string> {
    const res = await this.controlPlane.request(this.getEndpoint(), 'tlsCertPath');
    if (!res) {
      throw new Error(
        this.controlPlane.getMode() === 'legacy'
          ? `TLS certificate not available: this ${productName(this.descriptor.name)} image predates /_floci/tls-cert`
          : `TLS certificate not available: the ${this.descriptor.name} emulator serves none`,
      );
    }
    const body = await res.text();
    if (res.status !== 200) {
      throw new Error(`TLS certificate not available (HTTP ${res.status}): ${body}`);
    }
    return body;
  }

  /**
   * Stop the emulator, then remove the sibling containers it spawned (those labelled with its
   * resource namespace), then the dedicated network. Floci manages the siblings and the
   * testcontainers reaper does not track them, so without this they outlive the run; a leaked one
   * with a fixed host port, such as the AWS ECR registry, blocks the next run. Containers sharing
   * a namespace set with `withResourceNamespace` lose their siblings too.
   */
  async stop(): Promise<void> {
    await this.container.stop();
    if (this.resourceNamespace) {
      await removeSiblings(this.resourceNamespace);
    }
    if (this.network) {
      await this.network.stop();
    }
  }
}

/** Remove every container labelled with `namespace`. Best effort: teardown never fails over leftovers. */
async function removeSiblings(namespace: string): Promise<void> {
  try {
    const dockerode = (await getContainerRuntimeClient()).container.dockerode;
    const siblings = await dockerode.listContainers({
      all: true,
      filters: { label: [`${NAMESPACE_LABEL}=${namespace}`] },
    });
    await Promise.all(
      siblings.map((sibling) => dockerode.getContainer(sibling.Id).remove({ force: true, v: true }).catch(() => undefined)),
    );
  } catch {
    // The runtime is unreachable or the list failed: nothing more to do during teardown.
  }
}
