import { getCanonicalWriteFeatureGates, projectIdFrom } from './featureGates';
import type {
  AppCheckOutcome,
  EnvironmentGuardOutcome,
  FeatureGateOutcome,
  HardeningFailureCode,
  ProjectGuardOutcome,
} from './types';

type Environment = Readonly<Record<string, string | undefined>>;
type RuntimeEnvironment = 'EMULATOR' | 'PRODUCTION_CANDIDATE' | 'MISSING' | 'UNKNOWN';

export type PreproductionHardeningDecision = Readonly<{
  canonicalCandidateEligible: boolean;
  productionProjectConfigured: false;
  productionPilotEligible: false;
  productionCanonicalWriteEligible: false;
  appCheckOutcome: AppCheckOutcome;
  environmentGuardOutcome: EnvironmentGuardOutcome;
  projectGuardOutcome: ProjectGuardOutcome;
  featureGateOutcome: FeatureGateOutcome;
  failureCode: HardeningFailureCode | null;
}>;

export function resolveRuntimeEnvironment(env: Environment = process.env): RuntimeEnvironment {
  const projectId = projectIdFrom(env);
  const functionsEmulator = env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB);
  const firestoreEmulator = Boolean(env.FIRESTORE_EMULATOR_HOST);
  const explicitLocalGate = env.ACTOROLOGY_CANONICAL_WRITE_ENABLED === 'true';
  if (functionsEmulator && firestoreEmulator && explicitLocalGate && /^demo-[A-Za-z0-9_-]+$/.test(projectId)) {
    return 'EMULATOR';
  }

  const configured = env.ACTOROLOGY_RUNTIME_ENVIRONMENT;
  if (configured === undefined || configured === '') return 'MISSING';
  if (configured === 'preproduction' || configured === 'production') return 'PRODUCTION_CANDIDATE';
  return 'UNKNOWN';
}

export function resolveApprovedProject(env: Environment = process.env) {
  const runtimeEnvironment = resolveRuntimeEnvironment(env);
  const projectId = projectIdFrom(env);
  if (runtimeEnvironment === 'EMULATOR' && /^demo-[A-Za-z0-9_-]+$/.test(projectId)) {
    return { allowed: true, projectId, outcome: 'DEMO_PROJECT_ALLOWED' as const };
  }
  if (!projectId) return { allowed: false, projectId: '', outcome: 'MISSING_PROJECT_BLOCKED' as const };
  if (runtimeEnvironment === 'PRODUCTION_CANDIDATE') {
    return { allowed: false, projectId: '', outcome: 'PRODUCTION_PROJECT_UNRESOLVED' as const };
  }
  return { allowed: false, projectId: '', outcome: 'PROJECT_MISMATCH_BLOCKED' as const };
}

export function evaluatePreproductionHardeningGate(input: {
  env?: Environment;
  appCheckOutcome: AppCheckOutcome;
  authorityVerified: boolean;
  versionMatches: boolean;
}): PreproductionHardeningDecision {
  const env = input.env ?? process.env;
  const gates = getCanonicalWriteFeatureGates(env);
  const base = {
    productionProjectConfigured: false as const,
    productionPilotEligible: false as const,
    productionCanonicalWriteEligible: false as const,
    appCheckOutcome: input.appCheckOutcome,
  };
  const blocked = (
    failureCode: HardeningFailureCode,
    environmentGuardOutcome: EnvironmentGuardOutcome,
    projectGuardOutcome: ProjectGuardOutcome,
  ): PreproductionHardeningDecision => ({
    ...base,
    canonicalCandidateEligible: false,
    environmentGuardOutcome,
    projectGuardOutcome,
    featureGateOutcome: gates.canonicalWriteEnabled ? 'HARDENING_BLOCKED' : 'DEFAULT_OFF',
    failureCode,
  });

  if (!gates.canonicalWriteEnabled) {
    return blocked('FEATURE_DISABLED', 'NOT_EVALUATED', 'NOT_EVALUATED');
  }

  const appCheckFailure: Partial<Record<AppCheckOutcome, HardeningFailureCode>> = {
    CONFIG_MISSING: 'APP_CHECK_CONFIG_MISSING',
    CONFIG_MALFORMED: 'APP_CHECK_CONFIG_MALFORMED',
    TOKEN_MISSING: 'APP_CHECK_TOKEN_MISSING',
    TOKEN_INVALID: 'APP_CHECK_TOKEN_INVALID',
    VERIFICATION_ERROR: 'APP_CHECK_VERIFICATION_ERROR',
    ENFORCEMENT_DISABLED: 'APP_CHECK_ENFORCEMENT_DISABLED',
    NOT_EVALUATED: 'APP_CHECK_CONFIG_MISSING',
  };
  const appCheckFailureCode = appCheckFailure[input.appCheckOutcome];
  if (appCheckFailureCode) return blocked(appCheckFailureCode, 'NOT_EVALUATED', 'NOT_EVALUATED');

  const runtimeEnvironment = resolveRuntimeEnvironment(env);
  const project = resolveApprovedProject(env);
  const partialEmulatorEvidence = Boolean(env.FIRESTORE_EMULATOR_HOST) ||
    env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB);
  if (runtimeEnvironment === 'MISSING' && partialEmulatorEvidence && !project.allowed) {
    return blocked(
      project.outcome === 'MISSING_PROJECT_BLOCKED' ? 'PROJECT_ID_MISSING' : 'PROJECT_ID_MISMATCH',
      'UNKNOWN_ENVIRONMENT_BLOCKED',
      project.outcome,
    );
  }
  if (runtimeEnvironment === 'MISSING') {
    return blocked('ENVIRONMENT_CONFIG_MISSING', 'MISSING_ENVIRONMENT_BLOCKED', project.outcome);
  }
  if (runtimeEnvironment === 'UNKNOWN') {
    return blocked('UNKNOWN_ENVIRONMENT', 'UNKNOWN_ENVIRONMENT_BLOCKED', project.outcome);
  }
  if (runtimeEnvironment === 'PRODUCTION_CANDIDATE') {
    return blocked('PRODUCTION_PROJECT_UNRESOLVED', 'PRODUCTION_CANDIDATE_BLOCKED', 'PRODUCTION_PROJECT_UNRESOLVED');
  }
  if (!project.allowed) {
    return blocked(project.outcome === 'MISSING_PROJECT_BLOCKED' ? 'PROJECT_ID_MISSING' : 'PROJECT_ID_MISMATCH', 'EMULATOR_ALLOWED', project.outcome);
  }
  if (!input.authorityVerified) {
    return blocked('AUTHORITY_FAILURE', 'EMULATOR_ALLOWED', project.outcome);
  }
  if (!input.versionMatches) {
    return blocked('VERSION_MISMATCH', 'EMULATOR_ALLOWED', project.outcome);
  }

  return {
    ...base,
    canonicalCandidateEligible: true,
    environmentGuardOutcome: 'EMULATOR_ALLOWED',
    projectGuardOutcome: 'DEMO_PROJECT_ALLOWED',
    featureGateOutcome: 'EMULATOR_CANDIDATE_ALLOWED',
    failureCode: null,
  };
}
