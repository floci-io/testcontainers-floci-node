/** Identity aliases accepted by core; retained for images predating canonical settings. */
export const ENVIRONMENT_ALIASES: Readonly<Record<string, string>> = {
  "FLOCI_DOCKER_NETWORK": "FLOCI_SERVICES_DOCKER_NETWORK",
  "FLOCI_AZ_DOCKER_NETWORK": "FLOCI_AZ_SERVICES_DOCKER_NETWORK",
  "FLOCI_GCP_DOCKER_NETWORK": "FLOCI_GCP_SERVICES_DOCKER_NETWORK",
  "FLOCI_OCI_DOCKER_NETWORK": "FLOCI_OCI_SERVICES_DOCKER_NETWORK",
  "FLOCI_DOCKER_HOST_OVERRIDE": "FLOCI_SERVICES_LAMBDA_DOCKER_HOST_OVERRIDE",
  "FLOCI_AZ_DOCKER_HOST_OVERRIDE": "FLOCI_AZ_SERVICES_FUNCTIONS_DOCKER_HOST_OVERRIDE",
  "FLOCI_TLS_HTTPS_PORT": "FLOCI_TLS_AWS_HTTPS_PORT"
};

export function canonicalEnvironmentKey(key: string): string {
  return Object.entries(ENVIRONMENT_ALIASES).find(([, legacy]) => legacy === key)?.[0] ?? key;
}

export function compatibleEnvironment(env: Readonly<Record<string, string>>): Record<string, string> {
  const result = { ...env };
  for (const [canonical, legacy] of Object.entries(ENVIRONMENT_ALIASES)) {
    const value = env[canonical] ?? env[legacy];
    if (value !== undefined) {
      result[canonical] = value;
      result[legacy] = value;
    }
  }
  return result;
}
