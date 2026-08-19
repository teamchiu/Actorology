import type { CanonicalFeatureGates } from './types';
import { CanonicalWriteError } from './types';

export type Environment = Readonly<Record<string, string | undefined>>;

export function enabled(value: string | undefined) {
  return value === 'true';
}

export function projectIdFrom(env: Environment) {
  if (env.GCLOUD_PROJECT) return env.GCLOUD_PROJECT;
  if (env.GOOGLE_CLOUD_PROJECT) return env.GOOGLE_CLOUD_PROJECT;
  if (!env.FIREBASE_CONFIG) return '';
  try {
    const config = JSON.parse(env.FIREBASE_CONFIG) as { projectId?: unknown };
    return typeof config.projectId === 'string' ? config.projectId : '';
  } catch {
    return '';
  }
}

export function getCanonicalWriteFeatureGates(env: Environment = process.env): CanonicalFeatureGates {
  return {
    canonicalWriteEnabled: enabled(env.ACTOROLOGY_CANONICAL_WRITE_ENABLED),
    dualWriteEnabled: false,
    canonicalReadEnabled: false,
    productionCanonicalWriteEnabled: false,
  };
}

export function assertEmulatorOnlyWriteEnvironment(
  gates: CanonicalFeatureGates,
  env: Environment = process.env,
) {
  const projectId = projectIdFrom(env);
  const emulatorRuntime = env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB);
  const allowed = gates.canonicalWriteEnabled &&
    !gates.productionCanonicalWriteEnabled &&
    Boolean(env.FIRESTORE_EMULATOR_HOST) &&
    emulatorRuntime &&
    /^demo-[A-Za-z0-9_-]+$/.test(projectId);
  if (!allowed) throw new CanonicalWriteError('CANONICAL_WRITE_EMULATOR_ONLY', 403);
  return { projectId, outcome: 'EMULATOR_ONLY_ALLOWED' as const };
}
