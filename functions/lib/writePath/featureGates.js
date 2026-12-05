"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enabled = enabled;
exports.projectIdFrom = projectIdFrom;
exports.getCanonicalWriteFeatureGates = getCanonicalWriteFeatureGates;
exports.assertEmulatorOnlyWriteEnvironment = assertEmulatorOnlyWriteEnvironment;
const types_1 = require("./types");
function enabled(value) {
    return value === 'true';
}
function projectIdFrom(env) {
    if (env.GCLOUD_PROJECT)
        return env.GCLOUD_PROJECT;
    if (env.GOOGLE_CLOUD_PROJECT)
        return env.GOOGLE_CLOUD_PROJECT;
    if (!env.FIREBASE_CONFIG)
        return '';
    try {
        const config = JSON.parse(env.FIREBASE_CONFIG);
        return typeof config.projectId === 'string' ? config.projectId : '';
    }
    catch (_a) {
        return '';
    }
}
function getCanonicalWriteFeatureGates(env = process.env) {
    return {
        canonicalWriteEnabled: enabled(env.ACTOROLOGY_CANONICAL_WRITE_ENABLED),
        dualWriteEnabled: false,
        canonicalReadEnabled: false,
        productionCanonicalWriteEnabled: false,
    };
}
function assertEmulatorOnlyWriteEnvironment(gates, env = process.env) {
    const projectId = projectIdFrom(env);
    const emulatorRuntime = env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB);
    const allowed = gates.canonicalWriteEnabled &&
        !gates.productionCanonicalWriteEnabled &&
        Boolean(env.FIRESTORE_EMULATOR_HOST) &&
        emulatorRuntime &&
        /^demo-[A-Za-z0-9_-]+$/.test(projectId);
    if (!allowed)
        throw new types_1.CanonicalWriteError('CANONICAL_WRITE_EMULATOR_ONLY', 403);
    return { projectId, outcome: 'EMULATOR_ONLY_ALLOWED' };
}
//# sourceMappingURL=featureGates.js.map