import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import express from '../functions/node_modules/express';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, documentId, getDoc, getDocs, orderBy, query, setDoc, where } from 'firebase/firestore';
import { setupAuthMiddleware, setupErrorHandler } from '../functions/src/middleware';
import { meRouter } from '../functions/src/routes/me';
import { staffRouter } from '../functions/src/routes/staff';
import { dailyCheckId } from '../functions/src/dailyCheckIdentity';
import indexes from '../firestore.indexes.json';

const fixture = vi.hoisted(() => ({
  reads: [] as string[],
  docs: new Map<string, Record<string, unknown>>(),
  fail: new Set<string>(),
  traces: [] as Array<{
    name: string;
    filters: Array<[string, string, unknown]>;
    order: Array<[unknown, string]>;
    fields: string[];
    cursor?: [string, string];
  }>,
}));
vi.mock('../functions/node_modules/firebase-admin/lib/index.js', () => ({
  auth: () => ({ verifyIdToken: async (token: string) => ({ uid: token }) }),
  firestore: () => ({
    doc: (path: string) => ({ async get() {
      fixture.reads.push(path);
      if (fixture.fail.has(path)) throw new Error('FIXTURE_READ_FAILED');
      const record = fixture.docs.get(path);
      return { exists: Boolean(record), data: () => record };
    } }),
    collection: (name: string) => {
      const filters: Array<[string, string, unknown]> = [];
      const order: Array<[unknown, string]> = [];
      let limit = Infinity;
      let fields: string[] = [];
      let cursor: [string, string] | undefined;
      const query = {
        where(field: string, op: string, value: unknown) { filters.push([field, op, value]); return query; },
        orderBy(field: unknown, dir: string) { order.push([field, dir]); return query; },
        select(...values: string[]) { fields = values; return query; },
        startAfter(day: string, id: string) { cursor = [day, id]; return query; },
        limit(count: number) { limit = count; return query; },
        async get() {
          fixture.traces.push({ name, filters, order, fields, cursor });
          if (fixture.fail.has(name)) throw new Error('FIXTURE_QUERY_FAILED');
          const matches = (source: Record<string, unknown>) => filters.every(([field, op, value]) => {
            const item = source[field];
            if (op === '==') return item === value;
            if (op === 'array-contains') return Array.isArray(item) && item.includes(value);
            if (typeof item !== 'string' || typeof value !== 'string') return false;
            return op === '>=' ? item >= value : item <= value;
          });
          const docs = [...fixture.docs].filter(([path, record]) => path.startsWith(name + '/') &&
            !path.slice(name.length + 1).includes('/') && matches(record))
            .map(([path, record]) => ({ id: path.slice(name.length + 1), get: (field: string) => fields.includes(field) ? record[field] : undefined }));
          return { docs: docs.slice(0, limit), size: Math.min(docs.length, limit) };
        },
      };
      return query;
    },
  }),
}));

let server: Server;
let base: string;
const actor = 'synthetic-actor';
const peer = 'synthetic-peer';
const production = 'production-A';
const day = '2026-12-04';
const prior = '2026-12-03';
function setDocument(path: string, value: Record<string, unknown>) { fixture.docs.set(path, value); }
function record(uid: string, productionId: string, date: string, legacy = false) {
  const id = legacy ? `${uid}_${date}` : dailyCheckId(uid, productionId, date);
  setDocument(`checkins/${id}`, { userId: uid, productionId, date, metrics: { date, actionLevel: 'Green' },
    answers: { support_request_note: 'PRIVATE_NOTE', body_region_events: ['PRIVATE_REGION'], fatigue: 0 } });
  return id;
}
async function get(path: string, uid = actor) {
  const result = await fetch(base + path, { headers: { Authorization: 'Bearer ' + uid } });
  return { status: result.status, body: await result.json() };
}
beforeAll(async () => {
  const app = express();
  setupAuthMiddleware(app);
  app.use(meRouter, staffRouter);
  setupErrorHandler(app);
  await new Promise<void>(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => new Promise<void>((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-03T15:02:00.000Z'));
  fixture.reads.length = 0;
  fixture.traces.length = 0;
  fixture.docs.clear();
  fixture.fail.clear();
  setDocument('users/' + actor, { role: 'actor', status: 'approved', productionIds: [production], displayName: 'Synthetic A' });
  setDocument('users/' + peer, { role: 'actor', status: 'approved', productionIds: [production], displayName: 'Synthetic B' });
  setDocument('users/staff', { role: 'staff', status: 'approved', productionIds: [production] });
  setDocument('productions/' + production, { status: 'active' });
  setDocument('productions/production-B', { status: 'active' });
});
afterEach(() => vi.useRealTimers());

it.each([false, true])('returns the KST status from at most three document reads with legacy=%s', async legacy => {
  record(actor, production, day, legacy);
  expect(await get('/me/protocol/today?productionId=' + production)).toEqual({
    status: 200, body: { operationalDate: day, state: 'submitted' },
  });
  expect(fixture.reads.sort()).toEqual([
    'users/' + actor, 'checkins/' + dailyCheckId(actor, production, day), `checkins/${actor}_${day}`,
  ].sort());
  expect(fixture.traces).toHaveLength(0);
});

it('returns not_submitted only after an authoritative empty read and fails closed on collision or outage', async () => {
  const url = '/me/protocol/today?productionId=' + production;
  expect((await get(url)).body).toEqual({ operationalDate: day, state: 'not_submitted' });
  const id = record(actor, production, day);
  record(actor, production, day, true);
  expect((await get(url)).status).toBe(500);
  fixture.fail.add('checkins/' + id);
  expect((await get(url)).status).toBe(500);
  expect((await get('/me/protocol/today?productionId=production-B')).status).toBe(403);
});

it('queries only this actor, this production and 28 KST dates with a document cursor', async () => {
  const id = record(actor, production, day);
  record(peer, production, day);
  record(actor, 'production-B', day);
  record(actor, production, '2026-10-31');
  const url = '/me/protocol/checkins?productionId=' + production;
  expect(await get(url)).toEqual({ status: 200, body: { operationalDate: day, dates: [day], nextCursor: null } });
  const trace = fixture.traces[0];
  expect(trace.filters).toEqual([['userId', '==', actor], ['productionId', '==', production],
    ['date', '>=', '2026-11-07'], ['date', '<=', day]]);
  expect(trace.order[0]).toEqual(['date', 'desc']);
  expect(trace.order[1][0]).toHaveProperty('formattedName', '__name__');
  expect(trace.order[1][1]).toBe('desc');
  expect(trace.fields).toEqual(['date']);
  await get(url + '&cursorDate=' + day + '&cursorId=' + encodeURIComponent(id));
  expect(fixture.traces[1].cursor).toEqual([day, id]);
  fixture.fail.add('checkins');
  expect((await get(url)).status).toBe(500);
});

it('allows staff only their assigned production and projects only roster labels and KST dates', async () => {
  record(actor, production, day);
  record(actor, production, day, true);
  record(actor, production, prior);
  record(peer, 'production-B', day);
  record('unassigned', production, day);
  const url = '/staff/production/' + production + '/submission-status';
  expect((await get(url, 'staff')).body).toEqual({
    productionId: production, operationalDate: day, start: day, end: day,
    actors: [
      { actorId: actor, label: 'Synthetic A', submittedDates: [day] },
      { actorId: peer, label: 'Synthetic B', submittedDates: [] },
    ],
  });
  const weekly = await get(url + '?days=7', 'staff');
  expect(weekly.body.start).toBe('2026-11-28');
  expect(weekly.body.actors[0].submittedDates).toEqual([day, prior]);
  expect(JSON.stringify(weekly.body)).not.toMatch(/PRIVATE_|Green|MISSING|answers|metrics/);
  expect((await get('/staff/production/production-B/submission-status', 'staff')).status).toBe(403);
  expect((await get(url, actor)).status).toBe(403);
  expect(indexes.indexes).toContainEqual({ collectionGroup: 'checkins', queryScope: 'COLLECTION',
    fields: [{ fieldPath: 'productionId', mode: 'ASCENDING' }, { fieldPath: 'date', mode: 'DESCENDING' }] });
});

it('verifies fresh actor membership, active production and consent at the HTTP bootstrap boundary', async () => {
  const url = '/me/protocol/bootstrap?productionId=' + production;
  const consentPath = 'users/' + actor + '/consents/v1';
  expect((await get('/me/protocol/bootstrap?productionId=production-B')).status).toBe(403);
  expect(fixture.reads).toEqual(['users/' + actor]);
  expect((await get(url)).body).toMatchObject({ error_code: 'CONSENT_REQUIRED' });
  setDocument(consentPath, { accepted: true, acceptedAt: '2026-11-01T00:00:00Z', consentVersion: 'v1', consentType: 'daily_check_privacy' });
  expect(await get(url)).toEqual({ status: 200, body: { uid: actor, productionId: production,
    consentVersion: 'v1', operationalDate: day, displayName: 'Synthetic A' } });
  setDocument('productions/' + production, { status: 'archived' });
  expect((await get(url)).status).toBe(403);
});

describe.skipIf(process.env.PROTOCOL_RECORDS_FIRESTORE !== '127.0.0.1:18128')('local Firestore rules and query shapes', () => {
  const projectId = 'demo-actorology-protocol-records';
  let fixtureEnvironment: Awaited<ReturnType<typeof initializeTestEnvironment>>;
  beforeAll(async () => {
    fixtureEnvironment = await initializeTestEnvironment({ projectId, firestore: {
      host: '127.0.0.1', port: 18128, rules: readFileSync('firestore.rules', 'utf8'),
    } });
    await fixtureEnvironment.withSecurityRulesDisabled(async context => {
      const database = context.firestore();
      await Promise.all([
        setDoc(doc(database, 'users/actor-a'), { role: 'actor', status: 'approved', productionIds: ['A'] }),
        setDoc(doc(database, 'users/actor-b'), { role: 'actor', status: 'approved', productionIds: ['B'] }),
        setDoc(doc(database, 'users/staff-a'), { role: 'staff', status: 'approved', productionIds: ['A'] }),
        setDoc(doc(database, 'checkins/a'), { userId: 'actor-a', productionId: 'A', date: day }),
        setDoc(doc(database, 'checkins/b'), { userId: 'actor-b', productionId: 'B', date: day }),
      ]);
    });
  }, 20000);
  afterAll(async () => { await fixtureEnvironment?.cleanup(); });

  it('executes both record ranges and preserves the actor/date/document ordering', async () => {
    await fixtureEnvironment.withSecurityRulesDisabled(async context => {
      const records = collection(context.firestore(), 'checkins');
      const history = await getDocs(query(records, where('userId', '==', 'actor-a'), where('productionId', '==', 'A'),
        where('date', '>=', prior), where('date', '<=', day), orderBy('date', 'desc'), orderBy(documentId(), 'desc')));
      expect(history.docs.map(entry => entry.id)).toEqual(['a']);
      const status = await getDocs(query(records, where('productionId', '==', 'A'), where('date', '>=', prior),
        where('date', '<=', day), orderBy('date', 'desc')));
      expect(status.docs.map(entry => entry.id)).toEqual(['a']);
    });
  });

  it('denies client bypass of the staff DTO and cross-production actor reads', async () => {
    await assertFails(getDoc(doc(fixtureEnvironment.authenticatedContext('staff-a').firestore(), 'checkins/a')));
    await assertFails(getDoc(doc(fixtureEnvironment.authenticatedContext('actor-a').firestore(), 'checkins/b')));
  });
});
