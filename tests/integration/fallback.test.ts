import {
  FlociAzContainer,
  FlociContainer,
  FlociGcpContainer,
  FlociOciContainer,
  StartedFlociBaseContainer,
  TlsConfig,
  az,
  gcp,
  oci,
} from '../../src';
import { httpsGetOnce } from './https';
import { PRE_CONTRACT_IMAGES } from './images';

/**
 * The legacy fallback, against the pinned pre-contract images (the
 * second set in .github/docker-images.txt): each container starts, becomes ready, resets and reads
 * its TLS certificate on the paths an image older than the /_floci contract serves.
 */

/** What the started container learnt about its image's control plane. */
const mode = (floci: StartedFlociBaseContainer) => floci['controlPlane'].getMode();

describe('legacy control-plane fallback (integration, pre-contract images)', () => {
  let floci: StartedFlociBaseContainer | undefined;

  afterEach(async () => {
    await floci?.stop();
    floci = undefined;
  });

  it(`aws ${PRE_CONTRACT_IMAGES.aws}: starts, resets and hands out its certificate`, async () => {
    floci = await new FlociContainer(PRE_CONTRACT_IMAGES.aws).withTlsConfig(new TlsConfig(true)).start();
    await floci.reset();
    expect(await floci.getTlsCertificate()).toContain('-----BEGIN CERTIFICATE-----');
  });

  it(`az ${PRE_CONTRACT_IMAGES.az}: starts, resets on /_admin/reset and hands out its certificate`, async () => {
    const started = await new FlociAzContainer(PRE_CONTRACT_IMAGES.az).withTlsConfig(new az.TlsConfig(true)).start();
    floci = started;
    await started.reset();
    expect(mode(started)).toBe('legacy');
    const certificate = await started.getTlsCertificate();
    expect(certificate).toContain('-----BEGIN CERTIFICATE-----');
    expect(await httpsGetOnce(`${started.getHttpsEndpoint()}/_floci/health`, certificate)).toBe(200);
  });

  it(`gcp ${PRE_CONTRACT_IMAGES.gcp}: becomes ready on /_floci-gcp, resets and hands out its certificate`, async () => {
    const started = await new FlociGcpContainer(PRE_CONTRACT_IMAGES.gcp).withTlsConfig(new gcp.TlsConfig(true)).start();
    floci = started;
    expect(mode(started)).toBe('legacy');
    await started.reset();
    const certificate = await started.getTlsCertificate();
    expect(certificate).toContain('-----BEGIN CERTIFICATE-----');
    expect(await httpsGetOnce(`${started.getHttpsEndpoint()}/_floci-gcp/health`, certificate)).toBe(200);
  });

  it(`oci ${PRE_CONTRACT_IMAGES.oci}: becomes ready on /_floci-oci, resets, and has no certificate to hand out`, async () => {
    const started = await new FlociOciContainer(PRE_CONTRACT_IMAGES.oci).withTlsConfig(new oci.TlsConfig(true)).start();
    floci = started;
    expect(mode(started)).toBe('legacy');
    await started.reset();
    await expect(started.getTlsCertificate()).rejects.toThrow('this floci-oci image predates /_floci/tls-cert');
    expect(await httpsGetOnce(`${started.getHttpsEndpoint()}/_floci-oci/health`)).toBe(200);
  });
});
