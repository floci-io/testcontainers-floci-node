/**
 * Normalizes a runner mode or backend setting the way Floci reads it: trimmed and lowercased.
 * Shared by the config helpers (`requiresDockerSocket()`) and the descriptor's socket rule, so
 * both give the same answer for the same value.
 */
export const normalizeMode = (value: string | undefined): string => (value ?? '').trim().toLowerCase();
