"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.evaluatePilotOperationalGate = evaluatePilotOperationalGate;
const featureGates_1 = require("../writePath/featureGates");
const booleanValue = (value) => value === undefined || value === 'true' || value === 'false';
function evaluatePilotOperationalGate(env = process.env) {
    const requested = env.ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED;
    const localTestRequested = env.ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED;
    const values = [requested, localTestRequested];
    const base = {
        pilotProjectConfigured: false,
        pilotExternalEnvironmentReady: false,
        appCheckEnforcementReady: false,
        replayIamReady: false,
        hostedAppCheckE2EPassed: false,
        productionPilotEligible: false,
    };
    if (!values.every(booleanValue)) {
        return Object.assign(Object.assign({}, base), { pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'CONFIG_MALFORMED' });
    }
    if (requested !== 'true') {
        return Object.assign(Object.assign({}, base), { pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'DEFAULT_OFF' });
    }
    const emulatorActive = Boolean(env.FIRESTORE_EMULATOR_HOST) &&
        (env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB));
    const localTestEnvelope = localTestRequested === 'true' &&
        env.ACTOROLOGY_PREPRODUCTION_TEST_MODE === 'true' &&
        emulatorActive;
    if (!localTestEnvelope) {
        return Object.assign(Object.assign({}, base), { pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'UNKNOWN_ENVIRONMENT' });
    }
    const projectId = (0, featureGates_1.projectIdFrom)(env);
    if (!/^demo-[A-Za-z0-9_-]+$/.test(projectId)) {
        return Object.assign(Object.assign({}, base), { pilotReplayProtectionEnabled: false, localReplayTestEligible: false, failureCode: 'WRONG_PROJECT' });
    }
    return Object.assign(Object.assign({}, base), { pilotReplayProtectionEnabled: false, localReplayTestEligible: true, failureCode: 'LOCAL_TEST_ALLOWED' });
}
//# sourceMappingURL=pilotGate.js.map