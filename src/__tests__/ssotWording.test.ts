/**
 * T-QA-01.3 — SSOT Wording & Error Sterility Scan
 *
 * Verifies:
 * 1. Banned wording is absent from all user-visible string literals in source.
 * 2. Approved status labels (OK / Watch / Focus) are the only status enum values.
 * 3. Error payloads conform to the sterile StandardError shape only.
 * 4. No stack traces, HTML, or diagnostic fields appear in error objects.
 */

import { describe, it, expect } from 'vitest';
import Ajv from 'ajv';
import apiContract from '../schema/apiContract.json';

const ajv = new Ajv({ strict: false });

// ─── 1. User-visible string pool ────────────────────────────────────────────
// Maintained list of ALL user-facing strings in the actor-visible UI.
// Any new string added to a component MUST be added here for scan coverage.
const ACTOR_UI_STRINGS = [
  // checkin.tsx
  'Daily Check-in',
  'Condition details required for levels above 40.',
  'Function limit placeholder',
  'System Error',
  // flow.tsx
  'Synchronizing Context...',
  'Locking Window...',
  'System integrity anomaly. Window unavailable.',
  // TodayDashboard.tsx
  'Today / Status',
  'UNKNOWN',
  'Recovery',
  'Strain',
  'Sleep',
  'Primary Factors',
  // App.tsx (settings)
  '/me/settings',
  'QA Proof: Click while Locked to verify network 0',
  'Network Attempt',
  'App Locked',
  'Enter PIN (Bypass)',
  // StaffDashboard.tsx (staff-only)
  'Staff Operations',
  'Access Level',
  'Layer A: Operational Staff',
  'Layer B: Privileged Trainer',
  'Actor ID Lookup',
  'Query',
  'Last Check-in',
  'Recovery',
  'Strain',
  'Privileged Context',
  'Primary drivers',
  'Never',
  // Status labels — exhaustive list
  'OK',
  'Watch',
  'Focus',
  'MISSING',
];

// Pattern matches banned words as STATUS LABELS (not CSS colour utilities).
// Excludes matches inside Tailwind class strings like text-red-500, bg-red-900.
// Strategy: match banned word when NOT preceded by a hyphen (CSS utility separator).
const BANNED_PATTERN = /(?<![-\w])(RED|위험|부상|경고)(?![-\w])/i;
const BANNED_WORDS = ['RED', '위험', '부상', '경고'];

describe('[T-QA-01.3] Banned wording: user-visible actor strings', () => {
  ACTOR_UI_STRINGS.forEach((str) => {
    it(`String "${str.substring(0, 50)}" contains no banned words`, () => {
      expect(BANNED_PATTERN.test(str)).toBe(false);
    });
  });
});

describe('[T-QA-01.3] Status enum: only OK / Watch / Focus / MISSING allowed', () => {
  it('TodayResponse schema enforces status enum', () => {
    // @ts-expect-error - intentional test mock
    const todaySchema = apiContract.definitions.TodayResponse;
    const statusProp = todaySchema.properties.status;
    expect(statusProp.enum).toContain('OK');
    expect(statusProp.enum).toContain('Watch');
    expect(statusProp.enum).toContain('Focus');
    BANNED_WORDS.forEach(word => {
      expect(statusProp.enum).not.toContain(word);
    });
  });

  it('StaffTodayLayerA schema enforces status enum', () => {
    // @ts-expect-error - intentional test mock
    const schema = apiContract.definitions.StaffTodayLayerA;
    const statusProp = schema.properties.status;
    expect(statusProp.enum).toContain('OK');
    expect(statusProp.enum).toContain('Watch');
    expect(statusProp.enum).toContain('Focus');
    expect(statusProp.enum).toContain('MISSING');
    BANNED_WORDS.forEach(word => {
      expect(statusProp.enum).not.toContain(word);
    });
  });

  it('HARD FAIL: status value RED is rejected by TodayResponse schema', () => {
    // @ts-expect-error - intentional test mock
    const fn = ajv.compile(apiContract.definitions.TodayResponse);
    expect(fn({ status: 'RED' })).toBe(false);
  });

  it('HARD FAIL: status value 위험 is rejected by TodayResponse schema', () => {
    // @ts-expect-error - intentional test mock
    const fn = ajv.compile(apiContract.definitions.TodayResponse);
    expect(fn({ status: '위험' })).toBe(false);
  });

  it('HARD FAIL: status value 경고 is rejected by TodayResponse schema', () => {
    // @ts-expect-error - intentional test mock
    const fn = ajv.compile(apiContract.definitions.TodayResponse);
    expect(fn({ status: '경고' })).toBe(false);
  });
});

describe('[T-QA-01.3] Sterile error shape: error_code + message + request_id only', () => {
  // @ts-expect-error - intentional test mock
  const validateError = ajv.compile(apiContract.definitions.StandardError);

  it('accepts minimal sterile error', () => {
    expect(validateError({ error_code: '401', message: 'UNAUTHORIZED', request_id: 'abc' })).toBe(true);
  });

  const ILLEGAL_EXTRAS: [string, unknown][] = [
    ['stack', 'Error\n  at Object.<anonymous> (index.js:1:1)'],
    ['html', '<html><body>Internal Server Error</body></html>'],
    ['query', 'SELECT * FROM actors'],
    ['internal_message', 'Firestore connection failed'],
    ['table', 'actors'],
  ];

  ILLEGAL_EXTRAS.forEach(([key, value]) => {
    it(`HARD FAIL: error payload with "${key}" field is rejected`, () => {
      const payload: Record<string, unknown> = {
        error_code: '500',
        message: 'Internal Error',
        request_id: 'req_x',
      };
      payload[key] = value;
      expect(validateError(payload)).toBe(false);
    });
  });

  it('requires all three fields: error_code, message, request_id', () => {
    expect(validateError({ error_code: '400', message: 'Bad' })).toBe(false);
    expect(validateError({ error_code: '400', request_id: 'x' })).toBe(false);
    expect(validateError({ message: 'Bad', request_id: 'x' })).toBe(false);
  });
});

describe('[T-QA-01.3] Banned wording: self-verification (scanner integrity)', () => {
  it('Scanner correctly detects RED as banned', () => {
    expect(BANNED_PATTERN.test('Status: RED')).toBe(true);
  });

  it('Scanner correctly detects 위험 as banned', () => {
    expect(BANNED_PATTERN.test('위험 수준 감지')).toBe(true);
  });

  it('Scanner correctly detects 경고 as banned', () => {
    expect(BANNED_PATTERN.test('경고 메시지')).toBe(true);
  });

  it('Scanner does NOT flag Tailwind CSS class text-red-500 (color utility, not UI word)', () => {
    // The lookbehind (?<![-\w]) ensures that "red" inside "text-red-500" won't match
    // because it is preceded by "-". This confirms the scanner excludes CSS utilities.
    const cssClass = 'className="text-red-500 border-red-900"';
    expect(BANNED_PATTERN.test(cssClass)).toBe(false);
  });

  it('Scanner correctly passes OK, Watch, Focus', () => {
    ['OK', 'Watch', 'Focus'].forEach(label => {
      expect(BANNED_PATTERN.test(label)).toBe(false);
    });
  });
});
