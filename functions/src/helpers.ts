import * as admin from 'firebase-admin';
import type { RequesterProfile, TrustedRole } from './types';

export function db() {
  return admin.firestore();
}

export function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export function toRecordList(value: unknown): FirebaseFirestore.DocumentData[] {
  return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') as FirebaseFirestore.DocumentData[] : [];
}

export function sanitizeHealthValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (typeof value === 'string') return value.trim().slice(0, 2000);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (Array.isArray(value)) {
    return value.slice(0, 120)
      .map((item) => sanitizeHealthValue(item, depth + 1))
      .filter((item) => item !== undefined);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key))
        .slice(0, 50)
        .map(([key, item]) => [key, sanitizeHealthValue(item, depth + 1)])
        .filter(([, item]) => item !== undefined),
    );
  }
  return undefined;
}

export function localDateStr(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

export function currentWeekStartKst(date = new Date()) {
  const today = localDateStr(date);
  const day = new Date(`${today}T00:00:00.000Z`);
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - daysSinceMonday);
  return day.toISOString().slice(0, 10);
}

export function getClientIp(req: { ip?: string; socket?: { remoteAddress?: string } }) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function apiError(message: string, status: number) {
  const error = new Error(message) as Error & { status?: number };
  error.status = status;
  return error;
}

export function isApprovedAdmin(profile: RequesterProfile | null) {
  return profile?.role === 'admin' && profile.status === 'approved';
}

export function canUseStaffGateway(profile: RequesterProfile | null) {
  return !!profile &&
    (profile.role === 'staff' || profile.role === 'trainer' || profile.role === 'admin') &&
    profile.status === 'approved';
}

export function isNonActorRole(profile: RequesterProfile | null) {
  return profile?.role === 'staff' || profile?.role === 'trainer' || profile?.role === 'admin';
}

export async function loadRequesterProfile(uid: string, claimRole: unknown): Promise<RequesterProfile> {
  const snap = await db().doc(`users/${uid}`).get();
  const data = snap.exists ? snap.data() || {} : {};
  const profileRole = data.role;
  const role: TrustedRole | null = profileRole === 'admin' || profileRole === 'trainer' || profileRole === 'staff' || profileRole === 'actor'
    ? profileRole
    : (claimRole === 'admin' || claimRole === 'trainer' || claimRole === 'staff' || claimRole === 'actor' ? claimRole : null);

  return {
    uid,
    role,
    status: typeof data.status === 'string' ? data.status : null,
    productionIds: toStringList(data.productionIds),
    ...(typeof data.activeProductionId === 'string' ? { activeProductionId: data.activeProductionId } : {}),
    ...(typeof data.displayName === 'string' ? { displayName: data.displayName } : {}),
  };
}

export async function canAccessProduction(profile: RequesterProfile | null, productionId: string) {
  if (!profile || !canUseStaffGateway(profile)) return false;
  if (!productionId) return false;
  if (profile.role !== 'admin' && !profile.productionIds.includes(productionId)) return false;

  const productionSnap = await db().doc(`productions/${productionId}`).get();
  return productionSnap.exists && productionSnap.data()?.status !== 'archived';
}

export async function canAccessActor(profile: RequesterProfile | null, actorId: string) {
  if (!canUseStaffGateway(profile)) return false;
  if (profile?.role === 'admin') return true;

  const actorSnap = await db().doc(`users/${actorId}`).get();
  if (!actorSnap.exists) return false;

  const actorProductionIds = toStringList(actorSnap.data()?.productionIds);
  return actorProductionIds.some((productionId) => profile?.productionIds.includes(productionId));
}

export async function canAccessActorInProduction(
  profile: RequesterProfile | null,
  actorId: string,
  productionId: string,
) {
  if (!canUseStaffGateway(profile) || !productionId) return false;
  if (!(await canAccessProduction(profile, productionId))) return false;
  const actorSnap = await db().doc(`users/${actorId}`).get();
  if (!actorSnap.exists) return false;
  return toStringList(actorSnap.data()?.productionIds).includes(productionId);
}
