import { readFileSync } from 'fs';
import { join } from 'path';

/** The two pinned image sets of `.github/docker-images.txt`. */
export type ImageSet = 'contract' | 'pre-contract';

/** Every pinned image of `.github/docker-images.txt`, with the set its `# [section]` marker puts it in. */
export function pinnedImages(): { set: ImageSet | undefined; image: string }[] {
  const lines = readFileSync(join(__dirname, '..', '..', '.github', 'docker-images.txt'), 'utf8').split('\n');
  const images: { set: ImageSet | undefined; image: string }[] = [];
  let set: ImageSet | undefined;
  for (const raw of lines) {
    const line = raw.trim();
    const marker = /^#\s*\[(contract|pre-contract)\]$/.exec(line);
    if (marker) {
      set = marker[1] as ImageSet;
    } else if (line && !line.startsWith('#')) {
      images.push({ set, image: line });
    }
  }
  return images;
}

/** The pinned image of `set` starting with `prefix`, from `.github/docker-images.txt`, the one place it is declared. */
export function pinnedImage(prefix: string, set: ImageSet = 'contract'): string {
  const found = pinnedImages().find((p) => p.set === set && p.image.startsWith(prefix));
  if (!found) {
    throw new Error(`no ${prefix} image in the ${set} set of .github/docker-images.txt`);
  }
  return found.image;
}

/** The pinned floci/floci tag every integration test runs against. */
export const TEST_IMAGE = pinnedImage('floci/floci:');

/** The pinned floci/floci-az tag the Azure integration tests run against. */
export const AZ_TEST_IMAGE = pinnedImage('floci/floci-az:');

/** The pinned floci/floci-gcp tag the GCP integration tests run against. */
export const GCP_TEST_IMAGE = pinnedImage('floci/floci-gcp:');

/** The pinned floci/floci-oci tag the OCI integration tests run against. */
export const OCI_TEST_IMAGE = pinnedImage('floci/floci-oci:');

/** The pre-contract images the fallback test runs against, one per cloud. */
export const PRE_CONTRACT_IMAGES = {
  aws: pinnedImage('floci/floci:', 'pre-contract'),
  az: pinnedImage('floci/floci-az:', 'pre-contract'),
  gcp: pinnedImage('floci/floci-gcp:', 'pre-contract'),
  oci: pinnedImage('floci/floci-oci:', 'pre-contract'),
} as const;
