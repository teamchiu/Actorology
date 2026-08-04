import { createHash } from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from './helpers';
import type { RateLimitPolicy } from './types';

export const CHECK_EMAIL_IP_RATE_LIMIT: RateLimitPolicy = {
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  lockoutMs: 30 * 60 * 1000,
};

export const CHECK_EMAIL_ACCOUNT_RATE_LIMIT: RateLimitPolicy = {
  windowMs: 60 * 60 * 1000,
  maxRequests: 8,
  lockoutMs: 30 * 60 * 1000,
};

export const DAILY_CHECK_RATE_LIMIT: RateLimitPolicy = {
  windowMs: 60 * 60 * 1000,
  maxRequests: 12,
  lockoutMs: 15 * 60 * 1000,
};

export const HEALTH_RECORD_RATE_LIMIT: RateLimitPolicy = {
  windowMs: 60 * 60 * 1000,
  maxRequests: 30,
  lockoutMs: 15 * 60 * 1000,
};

export const GROWTH_RATE_LIMIT: RateLimitPolicy = {
  windowMs: 60 * 60 * 1000,
  maxRequests: 60,
  lockoutMs: 15 * 60 * 1000,
};

function stableHash(value: string) {
  return createHash('sha256').update(value).digest('hex').slice(0, 40);
}

function rateLimitError() {
  const err = new Error('TOO_MANY_REQUESTS');
  (err as Error & { status?: number }).status = 429;
  return err;
}

export async function pruneExpiredRateLimits() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const expired = await db().collection('_rate_limits')
    .where('updatedAt', '<', FieldValue.serverTimestamp())
    .limit(20)
    .get();
  if (expired.empty) return;
  const batch = db().batch();
  expired.docs.forEach((doc) => {
    const data = doc.data();
    if (data.lockedUntil && data.lockedUntil < cutoff) {
      batch.delete(doc.ref);
    }
  });
  await batch.commit();
}

export async function assertRateLimit(scope: string, rawKey: string, policy: RateLimitPolicy) {
  const now = Date.now();
  const key = stableHash(`${scope}:${rawKey}`);
  const ref = db().doc(`_rate_limits/${scope}_${key}`);

  const blocked = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() || {} : {};
    const windowStart = typeof data.windowStart === 'number' ? data.windowStart : now;
    const count = typeof data.count === 'number' ? data.count : 0;
    const lockedUntil = typeof data.lockedUntil === 'number' ? data.lockedUntil : 0;

    if (lockedUntil > now) {
      return true;
    }

    const windowExpired = now - windowStart >= policy.windowMs;
    const nextWindowStart = windowExpired ? now : windowStart;
    const nextCount = windowExpired ? 1 : count + 1;

    if (nextCount > policy.maxRequests) {
      tx.set(ref, {
        scope,
        windowStart: nextWindowStart,
        count: nextCount,
        lockedUntil: now + policy.lockoutMs,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      return true;
    }

    tx.set(ref, {
      scope,
      windowStart: nextWindowStart,
      count: nextCount,
      lockedUntil: 0,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return false;
  });

  if (Math.random() < 0.02) {
    pruneExpiredRateLimits().catch(() => undefined);
  }

  if (blocked) throw rateLimitError();
}
