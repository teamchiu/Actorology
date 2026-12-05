import { projectIdFrom } from '../writePath/featureGates';

export type PilotOperationalGateDecision = Readonly<{
  pilotReplayProtectionEnabled: boolean;
  pilotProjectConfigured: false;
  pilotExternalEnvironmentReady: false;
  appCheckEnforcementReady: false;
  replayIamReady: false;
  hostedAppCheckE2EPassed: false;
  productionPilotEligible: false;
  localReplayTestEligible: boolean;
  failureCode:
    | 'DEFAULT_OFF'
    | 'LOCAL_TEST_ALLOWED'
    | 'CONFIG_MALFORMED'
    | 'UNKNOWN_ENVIRONMENT'
    | 'WRONG_PROJECT'
    | 'PILOT_PROJECT_UNRESOLVED';
}>;

const booleanValue = (value: string | undefined) => value === undefined || value === 'true' || value === 'false';

export function evaluatePilotOperationalGate(
  env: Readonly<Record<string, string | undefined>> = process.env,
): PilotOperationalGateDecision {
  const requested = env.ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED;
  const localTestRequested = env.ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED;
  const values = [requested, localTestRequested];
  const base = {
    pilotProjectConfigured: false as const,
    pilotExternalEnvironmentReady: false as const,
    appCheckEnforcementReady: false as const,
    replayIamReady: false as const,
    hostedAppCheckE2EPassed: false as const,
    productionPilotEligible: false as const,
  };

  if (!values.every(booleanValue)) {
    return { ...base, pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'CONFIG_MALFORMED' };
  }
  if (requested !== 'true') {
    return { ...base, pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'DEFAULT_OFF' };
  }

  const emulatorActive = Boolean(env.FIRESTORE_EMULATOR_HOST) &&
    (env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB));
  const localTestEnvelope = localTestRequested === 'true' &&
    env.ACTOROLOGY_PREPRODUCTION_TEST_MODE === 'true' &&
    emulatorActive;
  if (!localTestEnvelope) {
    return { ...base, pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'UNKNOWN_ENVIRONMENT' };
  }

  const projectId = projectIdFrom(env);
  if (!/^demo-[A-Za-z0-9_-]+$/.test(projectId)) {
    return { ...base, pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'WRONG_PROJECT' };
  }

  return {
    ...base,
    pilotReplayProtectionEnabled: false,
    localReplayTestEligible: true,
    failureCode: 'LOCAL_TEST_ALLOWED',
  };
}
