"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies globals; Functions compiles this synthetic-only fixture.
// @ts-nocheck
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const pilotGate_1 = require("../pilotGate");
const middleware_1 = require("../../middleware");
const localReplayEnv = (overrides = {}) => (Object.assign({ ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true', ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED: 'true', ACTOROLOGY_PREPRODUCTION_TEST_MODE: 'true', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', FUNCTIONS_EMULATOR: 'true', GCLOUD_PROJECT: 'demo-actorology-step2l' }, overrides));
function invokeReplay(input) {
    const originalEnv = process.env;
    process.env = Object.assign({}, localReplayEnv());
    const handlers = [];
    const verifyToken = vi.fn(async (...parameters) => {
        var _a;
        void parameters;
        if (input.verifyError)
            throw input.verifyError;
        return (_a = input.verified) !== null && _a !== void 0 ? _a : {};
    });
    (0, middleware_1.setupAppCheckMiddleware)({ use: (handler) => handlers.push(handler) }, { verifyToken });
    const result = { status: 0, body: null, nextCalled: false, outcome: '' };
    const res = {
        locals: { requestId: 'synthetic-step2l-request' },
        status(status) { result.status = status; return this; },
        json(body) { result.body = body; return this; },
    };
    return handlers[0]({ method: 'POST', path: '/me/daily-check', get: () => input.token }, res, () => {
        result.nextCalled = true;
    }).then(() => {
        result.outcome = String(res.locals.appCheckOutcome || '');
        process.env = originalEnv;
        return Object.assign(Object.assign({}, result), { verifyToken });
    });
}
describe('Step 2L local App Check replay candidate', () => {
    it('keeps replay protection default OFF', () => {
        expect((0, pilotGate_1.evaluatePilotOperationalGate)({})).toMatchObject({
            pilotReplayProtectionEnabled: false,
            pilotProjectConfigured: false,
            hostedAppCheckE2EPassed: false,
            productionPilotEligible: false,
            failureCode: 'DEFAULT_OFF',
        });
    });
    it('permits only the explicit local emulator test envelope', () => {
        expect((0, pilotGate_1.evaluatePilotOperationalGate)(localReplayEnv())).toMatchObject({
            pilotReplayProtectionEnabled: false,
            localReplayTestEligible: true,
            failureCode: 'LOCAL_TEST_ALLOWED',
        });
    });
    it('rejects a consumed token and verifies with consume true', async () => {
        const result = await invokeReplay({ token: 'synthetic-limited-token', verified: { alreadyConsumed: true } });
        expect(result).toMatchObject({ status: 401, outcome: 'REPLAY_REJECTED', nextCalled: false });
        expect(result.body).toMatchObject({ error_code: 'APP_CHECK_REPLAY_REJECT' });
        expect(result.verifyToken).toHaveBeenCalledWith('synthetic-limited-token', { consume: true });
    });
    it('rejects missing and invalid tokens', async () => {
        expect(await invokeReplay({})).toMatchObject({ status: 401, outcome: 'TOKEN_MISSING' });
        expect(await invokeReplay({ token: 'synthetic-invalid', verifyError: { code: 'app-check/invalid-token' } }))
            .toMatchObject({ status: 401, outcome: 'TOKEN_INVALID' });
    });
    it('fails closed for IAM and verification service failures', async () => {
        expect(await invokeReplay({ token: 'synthetic', verifyError: { code: 'app-check/permission-denied' } }))
            .toMatchObject({ status: 503, outcome: 'CONSUMPTION_PERMISSION_DENIED' });
        expect(await invokeReplay({ token: 'synthetic', verifyError: { code: 'app-check/internal-error' } }))
            .toMatchObject({ status: 503, outcome: 'SERVICE_UNAVAILABLE' });
    });
    it('fails closed for unknown environments and wrong projects', () => {
        expect((0, pilotGate_1.evaluatePilotOperationalGate)(localReplayEnv({ FIRESTORE_EMULATOR_HOST: undefined })))
            .toMatchObject({ pilotReplayProtectionEnabled: false, failureCode: 'UNKNOWN_ENVIRONMENT' });
        expect((0, pilotGate_1.evaluatePilotOperationalGate)(localReplayEnv({ GCLOUD_PROJECT: 'team-chiu-os' })))
            .toMatchObject({ pilotReplayProtectionEnabled: false, failureCode: 'WRONG_PROJECT' });
    });
    it('ignores client-controlled gate spoof names', () => {
        expect((0, pilotGate_1.evaluatePilotOperationalGate)({
            BODY_PILOT_REPLAY_ENABLED: 'true',
            QUERY_PILOT_REPLAY_ENABLED: 'true',
            HEADER_PILOT_REPLAY_ENABLED: 'true',
            COOKIE_PILOT_REPLAY_ENABLED: 'true',
            LOCAL_STORAGE_PILOT_REPLAY_ENABLED: 'true',
        })).toMatchObject({ pilotReplayProtectionEnabled: false, failureCode: 'DEFAULT_OFF' });
    });
    it('keeps tokens out of the offline queue and acquires per network attempt', () => {
        const root = path_1.default.resolve(__dirname, '../../../..');
        const queue = (0, fs_1.readFileSync)(path_1.default.join(root, 'src/stores/useOfflineQueueStore.ts'), 'utf8');
        const api = (0, fs_1.readFileSync)(path_1.default.join(root, 'src/api/apiClient.ts'), 'utf8');
        const submission = (0, fs_1.readFileSync)(path_1.default.join(root, 'src/services/checkinSubmission.ts'), 'utf8');
        expect(queue).toContain('OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED');
        expect(queue).not.toContain("appCheckToken: payload");
        expect(api).toContain('await getLimitedUseAppCheckToken()');
        expect(submission).toContain("appCheckTokenMode: 'pilot-limited-use-candidate'");
    });
});
//# sourceMappingURL=appCheckReplay.emulator.test.js.map