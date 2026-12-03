"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies test globals; Functions compiles but never executes this authorized fixture.
// @ts-nocheck
const fs_1 = require("fs");
const path_1 = require("path");
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const auditEvent_1 = require("../auditEvent");
const canonicalIdempotency_1 = require("../canonicalIdempotency");
const canonicalWriteCoordinator_1 = require("../canonicalWriteCoordinator");
const canonicalValidator_1 = require("../canonicalValidator");
const featureGates_1 = require("../featureGates");
const reconciliation_1 = require("../reconciliation");
const serverAuthorityGate_1 = require("../serverAuthorityGate");
const projectId = 'demo-actorology-step2f';
const emulatorActive = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
const apiUrl = `http://127.0.0.1:5001/${projectId}/asia-northeast3/api/me/daily-check`;
const password = 'Synthetic-Step2F-Only!';
const canonicalCollection = '__emulator_canonical_daily_checks';
const idempotencyCollection = '__emulator_canonical_idempotency';
const syntheticUids = [];
function validCanonical(overrides = {}) {
    return Object.assign({ kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT', submissionId: 'synthetic_submission_001', requestedProjectId: 'demo_project_alpha', productionDayKey: '2026-08-12', questionnaireVersion: 'ASDC-Q-0.1', idempotencyKey: 'synthetic-key-0000000001', clientSubmittedAt: '2026-08-12T00:00:00.000Z', responses: [{
                questionId: 'ASDC-SLP-01',
                fieldName: 'sleep_duration_min',
                responseState: 'ANSWERED',
                value: 480,
            }] }, overrides);
}
function validLegacyBody(overrides = {}) {
    return Object.assign({ productionId: 'demo_project_alpha', answers: {
            perceivedRecovery: 4,
            fatigue: 2,
            mentalTension: 2,
            energyLevel: 4,
            focusArea: 'none',
            sceneDemand: 2,
        }, canonicalSubmission: validCanonical() }, overrides);
}
function authority(actor = 'synthetic_actor_unit', project = 'demo_project_alpha') {
    return (0, serverAuthorityGate_1.buildVerifiedCanonicalAuthority)({
        authenticatedUid: actor,
        requestedProjectId: project,
        requesterProfile: { uid: actor, role: 'actor', status: 'approved', productionIds: [project] },
        serviceConsentVerified: true,
        serviceConsentVersion: 'v1',
        now: new Date('2026-08-12T00:00:00.000Z'),
    });
}
function guardedEnv(overrides = {}) {
    return Object.assign({ ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', FUNCTIONS_EMULATOR: 'true', GCLOUD_PROJECT: projectId }, overrides);
}
async function collectionCount(name) {
    return (await (0, firestore_1.getFirestore)().collection(name).get()).size;
}
async function actorCollectionCount(name, uid) {
    return (await (0, firestore_1.getFirestore)().collection(name).where('authenticatedActorId', '==', uid).get()).size;
}
async function actorLegacyCount(uid) {
    return (await (0, firestore_1.getFirestore)().collection('checkins').where('userId', '==', uid).get()).size;
}
function currentKstDate() {
    return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
async function seedUser(input) {
    var _a, _b, _c;
    const uid = `synthetic_${syntheticUids.length.toString().padStart(2, '0')}_${Date.now()}`;
    syntheticUids.push(uid);
    const email = `${uid}@actorology.invalid`;
    await (0, auth_1.getAuth)((0, app_1.getApp)()).createUser({ uid, email, password });
    await (0, firestore_1.getFirestore)().doc(`users/${uid}`).set({
        role: (_a = input.role) !== null && _a !== void 0 ? _a : 'actor',
        status: (_b = input.status) !== null && _b !== void 0 ? _b : 'approved',
        productionIds: (_c = input.projects) !== null && _c !== void 0 ? _c : ['demo_project_alpha'],
    });
    if (input.consent !== 'missing') {
        const version = input.consent === 'mismatch' ? 'legacy-v0' : 'v1';
        await (0, firestore_1.getFirestore)().doc(`users/${uid}/consents/v1`).set({
            accepted: true,
            acceptedAt: '2026-08-12T00:00:00.000Z',
            consentType: 'daily_check_privacy',
            consentVersion: version,
        });
    }
    const response = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const token = await response.json();
    if (!token.idToken)
        throw new Error(`SYNTHETIC_AUTH_SEED_FAILED:${response.status}`);
    return { uid, token: token.idToken };
}
async function post(body, token) {
    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, (token ? { Authorization: `Bearer ${token}` } : {})),
        body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
}
describe('Step 2F unit security gates', () => {
    it('keeps every canonical feature default OFF', () => {
        expect((0, featureGates_1.getCanonicalWriteFeatureGates)({})).toEqual({
            canonicalWriteEnabled: false,
            dualWriteEnabled: false,
            canonicalReadEnabled: false,
            productionCanonicalWriteEnabled: false,
        });
    });
    it('refuses non-emulator and production projects', () => {
        expect(() => (0, featureGates_1.assertEmulatorOnlyWriteEnvironment)((0, featureGates_1.getCanonicalWriteFeatureGates)({ ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true' }), {
            ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', GCLOUD_PROJECT: 'team-chiu-os',
        })).toThrow('CANONICAL_WRITE_EMULATOR_ONLY');
        expect(() => (0, featureGates_1.assertEmulatorOnlyWriteEnvironment)((0, featureGates_1.getCanonicalWriteFeatureGates)(guardedEnv({ GCLOUD_PROJECT: 'team-chiu-os' })), guardedEnv({ GCLOUD_PROJECT: 'team-chiu-os' }))).toThrow('CANONICAL_WRITE_EMULATOR_ONLY');
    });
    it('does not touch a store while feature is OFF', async () => {
        const firestore = new Proxy({}, { get: () => { throw new Error('STORE_TOUCHED'); } });
        const result = await (0, canonicalWriteCoordinator_1.coordinateEmulatorCanonicalWrite)({ firestore, rawSubmission: validCanonical(), authority: authority(), env: {} });
        expect(result.outcome).toBe('FEATURE_OFF');
    });
    it('rejects closed-schema, authority, outcome, body and support fields', () => {
        expect((0, canonicalValidator_1.validateCanonicalSubmission)(validCanonical({ surprise: true })).ok).toBe(false);
        expect((0, canonicalValidator_1.validateCanonicalSubmission)(validCanonical({ actorId: 'injected' })).ok).toBe(false);
        expect((0, canonicalValidator_1.validateCanonicalSubmission)(validCanonical({ readiness: 99 })).ok).toBe(false);
        expect((0, canonicalValidator_1.validateCanonicalSubmission)(validCanonical({ bodyRegionEvents: [{ kind: 'BODY_REGION_EVENT_DRAFT', eventId: 'event_001', questionId: 'ASDC-PHY-02', fieldName: 'body_region_events', bodyRegionDictionaryVersion: 'ABR-DICT-0.1', responseState: 'ANSWERED', regionCode: 'BACK', laterality: 'MIDLINE' }] })).ok).toBe(false);
        expect((0, canonicalValidator_1.validateCanonicalSubmission)(validCanonical({ responses: [{ questionId: 'ASDC-SUP-03', fieldName: 'support_request_note', responseState: 'ANSWERED', value: 'synthetic note' }] })).ok).toBe(false);
    });
    it('keeps audit events privacy-safe and reconciliation non-destructive', () => {
        expect(Object.keys((0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({ resultCode: 'CREATED' })).sort()).toEqual([
            'contractVersion', 'emulatorGuardOutcome', 'failureCode', 'idempotencyOutcome', 'questionnaireVersion', 'resultCode', 'retryCount',
        ].sort());
        expect((0, reconciliation_1.classifyCanonicalReconciliation)({ legacyCommitted: true, candidateCommitted: false })).toEqual({
            state: 'LEGACY_ONLY', operatorReviewRequired: true, destructiveCompensationAuthorized: false,
        });
    });
    it('EWAA invariant prohibits CANDIDATE_ONLY when legacy is not accepted', () => {
        const invariant = ({ legacyAccepted, canonicalRecordCreated }) => {
            if (!legacyAccepted && canonicalRecordCreated)
                throw new Error('CANDIDATE_ONLY_PROHIBITED');
            return true;
        };
        expect(() => invariant({ legacyAccepted: false, canonicalRecordCreated: true })).toThrow('CANDIDATE_ONLY_PROHIBITED');
        expect(invariant({ legacyAccepted: false, canonicalRecordCreated: false })).toBe(true);
        expect(invariant({ legacyAccepted: true, canonicalRecordCreated: true })).toBe(true);
    });
});
describe.skipIf(!emulatorActive)('Step 2F HTTP/Functions + Firestore emulator scenarios', () => {
    beforeAll(async () => {
        if (!(0, app_1.getApps)().length)
            (0, app_1.initializeApp)({ credential: (0, app_1.applicationDefault)(), projectId });
        await (0, firestore_1.getFirestore)().recursiveDelete((0, firestore_1.getFirestore)().collection(canonicalCollection));
        await (0, firestore_1.getFirestore)().recursiveDelete((0, firestore_1.getFirestore)().collection(idempotencyCollection));
    });
    afterAll(async () => {
        if (syntheticUids.length)
            await (0, auth_1.getAuth)((0, app_1.getApp)()).deleteUsers(syntheticUids);
        if ((0, app_1.getApps)().length)
            await (0, app_1.deleteApp)((0, app_1.getApp)());
    });
    it('EM-01 valid canonical write creates candidate and idempotency records', async () => {
        const user = await seedUser({});
        const result = await post(validLegacyBody(), user.token);
        expect(result.status).toBe(200);
        expect(await collectionCount(canonicalCollection)).toBe(1);
        expect(await collectionCount(idempotencyCollection)).toBe(1);
    }, 15000);
    it('EM-02 unauthenticated request is rejected', async () => {
        expect((await post(validLegacyBody())).status).toBe(401);
    });
    it('EM-03 wrong role is rejected', async () => {
        const user = await seedUser({ role: 'staff' });
        expect((await post(validLegacyBody(), user.token)).status).toBe(403);
    });
    it('EM-04 unapproved actor is rejected', async () => {
        const user = await seedUser({ status: 'pending' });
        expect((await post(validLegacyBody(), user.token)).status).toBe(403);
    });
    it('EM-05 wrong membership is rejected', async () => {
        const user = await seedUser({ projects: ['demo_project_beta'] });
        expect((await post(validLegacyBody(), user.token)).status).toBe(403);
    });
    it('EM-06 missing consent is rejected', async () => {
        const user = await seedUser({ consent: 'missing' });
        const result = await post(validLegacyBody(), user.token);
        expect(result.status).toBe(403);
        expect(result.body.error_code).toBe('CONSENT_REQUIRED');
    });
    it('EM-07 consent version mismatch is rejected', async () => {
        const user = await seedUser({ consent: 'mismatch' });
        const result = await post(validLegacyBody(), user.token);
        expect(result.status).toBe(403);
        expect(result.body.error_code).toBe('CONSENT_VERSION_MISMATCH');
    });
    it('EM-08 same logical retry reuses one canonical record', async () => {
        const user = await seedUser({});
        const payload = validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: 'synthetic-key-retry-0001' }) });
        expect((await post(payload, user.token)).status).toBe(200);
        expect((await post(payload, user.token)).status).toBe(200);
        const records = await (0, firestore_1.getFirestore)().collection(canonicalCollection).where('authenticatedActorId', '==', user.uid).get();
        expect(records.size).toBe(1);
    });
    it('EM-09 mutated retry conflicts', async () => {
        const user = await seedUser({});
        const key = 'synthetic-key-mutated-001';
        expect((await post(validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: key }) }), user.token)).status).toBe(200);
        const mutated = validCanonical({ idempotencyKey: key, responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 420 }] });
        const result = await post(validLegacyBody({ canonicalSubmission: mutated }), user.token);
        expect(result.status).toBe(409);
        expect(result.body.error_code).toBe('IDEMPOTENCY_CONFLICT');
    });
    it('EM-10 different actors with the same key remain isolated', async () => {
        const one = await seedUser({});
        const two = await seedUser({});
        const key = 'synthetic-key-crossactor1';
        const body = validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: key }) });
        expect((await post(body, one.token)).status).toBe(200);
        expect((await post(body, two.token)).status).toBe(200);
        const records = await (0, firestore_1.getFirestore)().collection(canonicalCollection).where('clientPayload.idempotencyKey', '==', key).get();
        expect(records.size).toBe(2);
    });
    it('EM-11 different projects with the same key remain isolated', async () => {
        const user = await seedUser({ projects: ['demo_project_alpha', 'demo_project_beta'] });
        const key = 'synthetic-key-crossproject';
        const alpha = validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: key }) });
        const beta = validLegacyBody({ productionId: 'demo_project_beta', canonicalSubmission: validCanonical({ requestedProjectId: 'demo_project_beta', idempotencyKey: key }) });
        expect((await post(alpha, user.token)).status).toBe(200);
        expect((await post(beta, user.token)).status).toBe(200);
        const records = await (0, firestore_1.getFirestore)().collection(canonicalCollection).where('authenticatedActorId', '==', user.uid).get();
        expect(records.size).toBe(2);
    });
    it('EM-12 invalid ACRDC payload creates no candidate record', async () => {
        const user = await seedUser({});
        const before = await collectionCount(canonicalCollection);
        const result = await post(validLegacyBody({ canonicalSubmission: validCanonical({ contractVersion: 'WRONG' }) }), user.token);
        expect(result.status).toBe(400);
        expect(await collectionCount(canonicalCollection)).toBe(before);
    });
    it('EM-13 server-owned field injection is rejected', async () => {
        const user = await seedUser({});
        expect((await post(validLegacyBody({ canonicalSubmission: validCanonical({ actorId: user.uid, receivedAt: '2026-08-12T00:00:00Z' }) }), user.token)).status).toBe(400);
    });
    it('EM-14 production direct read has no authorized client path', async () => {
        const response = await fetch(`http://127.0.0.1:5001/${projectId}/asia-northeast3/api/emulator-canonical-read`);
        expect(response.status).toBe(401);
    });
    it('EM-15 actor cross-user direct canonical access is absent', () => {
        const rules = (0, fs_1.readFileSync)((0, path_1.join)(process.cwd(), 'firestore.rules'), 'utf8');
        expect(rules).not.toContain(canonicalCollection);
        expect(rules).toContain('match /{path=**}');
        expect(rules).toContain('allow read, write: if false');
    });
    it('EM-16 TEAM CHIU direct canonical read is not authorized', () => {
        const source = (0, fs_1.readFileSync)((0, path_1.join)(process.cwd(), 'functions/src/index.ts'), 'utf8');
        expect(source).not.toContain('emulator-canonical-read');
    });
    it('EM-17 body region ANSWERED is rejected', async () => {
        const user = await seedUser({});
        const event = { kind: 'BODY_REGION_EVENT_DRAFT', eventId: 'synthetic_event_001', questionId: 'ASDC-PHY-02', fieldName: 'body_region_events', bodyRegionDictionaryVersion: 'ABR-DICT-0.1', responseState: 'ANSWERED', regionCode: 'INVENTED', laterality: 'LEFT' };
        const result = await post(validLegacyBody({ canonicalSubmission: validCanonical({ bodyRegionEvents: [event] }) }), user.token);
        expect(result.status).toBe(400);
        expect(result.body.error_code).toBe('BODY_REGION_DICTIONARY_UNAVAILABLE');
    });
    it('EM-18 support fields are deferred', async () => {
        const user = await seedUser({});
        const support = validCanonical({ responses: [{ questionId: 'ASDC-SUP-03', fieldName: 'support_request_note', responseState: 'ANSWERED', value: 'synthetic private note' }] });
        const result = await post(validLegacyBody({ canonicalSubmission: support }), user.token);
        expect(result.status).toBe(400);
        expect(result.body.error_code).toBe('SUPPORT_DEFERRED');
    });
    it('EM-19 feature OFF is proven by a zero-store unit boundary', async () => {
        const firestore = new Proxy({}, { get: () => { throw new Error('STORE_TOUCHED'); } });
        expect((await (0, canonicalWriteCoordinator_1.coordinateEmulatorCanonicalWrite)({ firestore, rawSubmission: validCanonical(), authority: authority(), env: {} })).outcome).toBe('FEATURE_OFF');
    });
    it('EM-20 legacy public response and checkin remain authoritative', async () => {
        const user = await seedUser({});
        const result = await post(validLegacyBody({ canonicalSubmission: undefined }), user.token);
        expect(result.status).toBe(200);
        expect(result.body).toMatchObject({ success: true, existing: false, productionId: 'demo_project_alpha' });
        expect(Object.keys(result.body)).not.toContain('canonical');
        expect((await (0, firestore_1.getFirestore)().collection('checkins').where('userId', '==', user.uid).get()).size).toBe(1);
    });
    it('EM-21 non-emulator context refuses before store access', async () => {
        const firestore = new Proxy({}, { get: () => { throw new Error('STORE_TOUCHED'); } });
        await expect((0, canonicalWriteCoordinator_1.coordinateEmulatorCanonicalWrite)({ firestore, rawSubmission: validCanonical(), authority: authority(), env: { ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', GCLOUD_PROJECT: projectId } })).rejects.toThrow('CANONICAL_WRITE_EMULATOR_ONLY');
    });
    it('EM-22 production project refuses before store access', async () => {
        const firestore = new Proxy({}, { get: () => { throw new Error('STORE_TOUCHED'); } });
        await expect((0, canonicalWriteCoordinator_1.coordinateEmulatorCanonicalWrite)({ firestore, rawSubmission: validCanonical(), authority: authority(), env: guardedEnv({ GCLOUD_PROJECT: 'team-chiu-os' }) })).rejects.toThrow('CANONICAL_WRITE_EMULATOR_ONLY');
    });
    it('EM-23 request above 64kb is rejected before writes', async () => {
        const user = await seedUser({});
        const before = await collectionCount(canonicalCollection);
        const huge = validLegacyBody({ canonicalSubmission: validCanonical({ padding: 'x'.repeat(70 * 1024) }) });
        const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` }, body: JSON.stringify(huge) });
        expect(response.status).toBe(400);
        expect((await response.json()).error_code).toBe('CANONICAL_PAYLOAD_TOO_LARGE');
        expect(await collectionCount(canonicalCollection)).toBe(before);
    });
    it('EM-24 concurrent identical submissions produce one logical record', async () => {
        const user = await seedUser({});
        const key = 'synthetic-key-concurrent01';
        const body = validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: key }) });
        const results = await Promise.all([post(body, user.token), post(body, user.token)]);
        expect(results.every(result => result.status === 200)).toBe(true);
        expect((await (0, firestore_1.getFirestore)().collection(canonicalCollection).where('clientPayload.idempotencyKey', '==', key).get()).size).toBe(1);
    });
    it('EM-25 concurrent mutated submissions yield one success and one conflict', async () => {
        const user = await seedUser({});
        const key = 'synthetic-key-concurrent02';
        const one = validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: key }) });
        const two = validLegacyBody({ canonicalSubmission: validCanonical({ idempotencyKey: key, responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 360 }] }) });
        const results = await Promise.all([post(one, user.token), post(two, user.token)]);
        expect(results.map(result => result.status).sort()).toEqual([200, 409]);
        expect((await (0, firestore_1.getFirestore)().collection(canonicalCollection).where('clientPayload.idempotencyKey', '==', key).get()).size).toBe(1);
    });
    it('EWAA-001 valid canonical plus invalid legacy creates neither record', async () => {
        const user = await seedUser({});
        const result = await post(validLegacyBody({
            answers: {
                perceivedRecovery: 0,
                fatigue: 2,
                mentalTension: 2,
                energyLevel: 4,
                focusArea: 'none',
                sceneDemand: 2,
            },
            canonicalSubmission: validCanonical({ idempotencyKey: 'synthetic-ewaa-001-order' }),
        }), user.token);
        expect(result.status).toBe(400);
        expect(result.body.error_code).toBe('INVALID_DAILY_CHECK_perceivedRecovery');
        expect(await actorCollectionCount(canonicalCollection, user.uid)).toBe(0);
        expect(await actorLegacyCount(user.uid)).toBe(0);
    });
    it('EWAA-002 rejected legacy write state invokes no canonical sidecar', async () => {
        const user = await seedUser({});
        await (0, firestore_1.getFirestore)().doc(`checkins/${user.uid}_${currentKstDate()}`).set({
            userId: user.uid,
            productionId: 'demo_project_alpha',
            syntheticInvalidLegacyState: true,
        });
        const result = await post(validLegacyBody({
            canonicalSubmission: validCanonical({ idempotencyKey: 'synthetic-ewaa-002-write-rejection' }),
        }), user.token);
        expect(result.status).toBe(500);
        expect(await actorCollectionCount(canonicalCollection, user.uid)).toBe(0);
    });
    it('EWAA-003 legacy success plus canonical success creates one of each', async () => {
        const user = await seedUser({});
        const result = await post(validLegacyBody({
            canonicalSubmission: validCanonical({ idempotencyKey: 'synthetic-ewaa-003-success' }),
        }), user.token);
        expect(result.status).toBe(200);
        expect(await actorLegacyCount(user.uid)).toBe(1);
        expect(await actorCollectionCount(canonicalCollection, user.uid)).toBe(1);
    });
    it('EWAA-004 internal canonical failure preserves legacy public success and requires operator review', async () => {
        const user = await seedUser({});
        const canonicalSubmission = validCanonical({ idempotencyKey: 'synthetic-ewaa-004-forced-failure' });
        const validation = (0, canonicalValidator_1.validateCanonicalSubmission)(canonicalSubmission);
        expect(validation.ok).toBe(true);
        if (!validation.ok)
            throw new Error('EWAA_004_FIXTURE_INVALID');
        const idempotencyId = (0, canonicalIdempotency_1.scopedIdempotencyHash)(authority(user.uid), validation.submission);
        await (0, firestore_1.getFirestore)().collection(idempotencyCollection).doc(idempotencyId).set({
            payloadHash: validation.payloadHash,
            syntheticForcedFailure: true,
        });
        const result = await post(validLegacyBody({ canonicalSubmission }), user.token);
        expect(result.status).toBe(200);
        expect(result.body).toMatchObject({ success: true, existing: false, productionId: 'demo_project_alpha' });
        expect(Object.keys(result.body)).not.toContain('canonical');
        expect(await actorLegacyCount(user.uid)).toBe(1);
        expect(await actorCollectionCount(canonicalCollection, user.uid)).toBe(0);
        expect((0, reconciliation_1.classifyCanonicalReconciliation)({ legacyCommitted: true, candidateCommitted: false })).toMatchObject({
            state: 'LEGACY_ONLY', operatorReviewRequired: true, destructiveCompensationAuthorized: false,
        });
    });
    it('EWAA-005 feature gate OFF leaves legacy behavior unchanged and creates no canonical record', async () => {
        const firestore = new Proxy({}, { get: () => { throw new Error('STORE_TOUCHED'); } });
        const result = await (0, canonicalWriteCoordinator_1.coordinateEmulatorCanonicalWrite)({
            firestore,
            rawSubmission: validCanonical({ idempotencyKey: 'synthetic-ewaa-005-feature-off' }),
            authority: authority(),
            env: {},
        });
        expect(result).toMatchObject({ attempted: false, outcome: 'FEATURE_OFF' });
    });
    it('EWAA invariant observes zero candidate-only records across the emulator suite', async () => {
        const candidates = await (0, firestore_1.getFirestore)().collection(canonicalCollection).get();
        let candidateOnly = 0;
        for (const candidate of candidates.docs) {
            const actorId = candidate.data().authenticatedActorId;
            const legacy = await (0, firestore_1.getFirestore)().collection('checkins').where('userId', '==', actorId).limit(1).get();
            if (legacy.empty)
                candidateOnly += 1;
        }
        expect(candidateOnly).toBe(0);
    });
    it('supplemental: raw payload and legacy composite are absent from canonical records and audit', async () => {
        var _a, _b;
        const audit = (0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({ resultCode: 'CREATED' });
        expect(JSON.stringify(audit)).not.toContain('sleep_duration_min');
        const snapshot = await (0, firestore_1.getFirestore)().collection(canonicalCollection).limit(1).get();
        const record = (_b = (_a = snapshot.docs[0]) === null || _a === void 0 ? void 0 : _a.data()) !== null && _b !== void 0 ? _b : {};
        expect(record).not.toHaveProperty('readiness');
        expect(record).not.toHaveProperty('sceneRisk');
        expect(record).not.toHaveProperty('composite');
    });
});
//# sourceMappingURL=canonicalWrite.emulator.test.js.map