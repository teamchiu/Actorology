import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref as storageRef, uploadString } from 'firebase/storage';
import { app } from '../firebase/config';
import { db } from '../firebase/database';
import { apiClient } from '../api/apiClient';
import type { DayMetrics, DailyAnswers } from '../utils/scienceEngine';
import type { ActorHealthRecord, ActorHealthSummary, ProductionCheckinSummary, FirestoreCheckin, UserProfileSummary, ProductionSummary, SceneSummary } from '../types';

export const normalizeProductionName = (value: string) =>
  value.trim().replace(/\s+/g, ' ').replace(/[/\\?*:"<>|]/g, '-');

export type AdminAuditLog = {
  id: string;
  actorUid: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  requestId: string;
  createdAt: string | null;
};

export type AdminControlCenter = {
  summary: {
    pendingUsers: number;
    approvedUsers: number;
    administrators: number;
    activeProductions: number;
  };
  security: {
    serverEnforcedAdminWrites: boolean;
    immutableAuditLog: boolean;
    recentAuthentication: boolean;
    authenticationAgeSeconds: number;
  };
  auditLogs: AdminAuditLog[];
};

const PROFILE_PHOTO_MAX_DATA_LENGTH = 180_000;

async function createProfilePhotoDataUrl(file: File): Promise<string> {
  const objectURL = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('INVALID_IMAGE_TYPE'));
      element.src = objectURL;
    });
    const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
    const sourceX = Math.max(0, (image.naturalWidth - sourceSize) / 2);
    const sourceY = Math.max(0, (image.naturalHeight - sourceSize) / 2);

    for (const size of [320, 256, 192]) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('IMAGE_PROCESSING_FAILED');
      context.fillStyle = '#121516';
      context.fillRect(0, 0, size, size);
      context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, size, size);
      const dataURL = canvas.toDataURL('image/jpeg', size >= 320 ? 0.82 : 0.74);
      if (dataURL.length <= PROFILE_PHOTO_MAX_DATA_LENGTH) return dataURL;
    }
    throw new Error('IMAGE_TOO_LARGE');
  } finally {
    URL.revokeObjectURL(objectURL);
  }
}

export * from '../types';

function mapOperationalCheckin(
  raw: Record<string, unknown>,
  productionId: string,
): ProductionCheckinSummary {
  const rawMetrics = (raw.metrics && typeof raw.metrics === 'object' ? raw.metrics : {}) as Record<string, unknown>;
  const rawSubscores = (rawMetrics.subscores && typeof rawMetrics.subscores === 'object' ? rawMetrics.subscores : {}) as Record<string, number>;
  const rawBurden = (rawMetrics.burden && typeof rawMetrics.burden === 'object' ? rawMetrics.burden : {}) as Record<string, number>;
  const rawAnswers = (raw.answers && typeof raw.answers === 'object' ? raw.answers : {}) as Record<string, unknown>;
  const userId = String(raw.actor_id || raw.userId || '');
  const operationalDate = raw.date;
  const date = typeof operationalDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(operationalDate) &&
    Number.isFinite(Date.parse(`${operationalDate}T00:00:00Z`)) &&
    new Date(`${operationalDate}T00:00:00Z`).toISOString().slice(0, 10) === operationalDate
    ? operationalDate : 'MISSING';
  const hasCheckin = Boolean(raw.last_checkin || raw.metrics || raw.answers || raw.scores || operationalDate);
  const metrics = {
    date,
    readiness: Number(rawMetrics.readiness || 0),
    sceneRisk: Number(rawMetrics.scene_risk || 0),
    sceneStrain: Number(rawMetrics.scene_strain || 0),
    confidence: Number(rawMetrics.confidence || 0),
    actionLevel: rawMetrics.action_level || 'Green',
    status: raw.status === 'Focus' || raw.status === 'Watch' || raw.status === 'OK'
      ? raw.status
      : Number(rawMetrics.readiness || 0) < 55 ? 'Focus' : Number(rawMetrics.readiness || 0) < 75 ? 'Watch' : 'OK',
    subscores: {
      sleepRecovery: Number(rawSubscores.sleep_recovery || 0),
      bodyReadiness: Number(rawSubscores.body_readiness || 0),
      mentalReadiness: Number(rawSubscores.mental_readiness || 0),
      strainReserve: Number(rawSubscores.strain_reserve || 0),
      sceneTolerance: Number(rawSubscores.scene_tolerance || 0),
    },
    burden: {
      fatigue: Number(rawBurden.fatigue || 0),
      pain: Number(rawBurden.pain || 0),
      mental: Number(rawBurden.mental || 0),
      illness: Number(rawBurden.illness || 0),
      scene: Number(rawBurden.scene || 0),
    },
    riskFlags: Array.isArray(rawMetrics.risk_flags) ? rawMetrics.risk_flags : [],
    drivers_top3: Array.isArray(raw.drivers_top3) ? raw.drivers_top3 : [],
    context_sentence: typeof raw.context_sentence === 'string' ? raw.context_sentence : '',
  } as unknown as DayMetrics;
  const answers = {
    focusArea: typeof rawAnswers.focus_area === 'string' ? rawAnswers.focus_area : 'General',
    demandingScene: typeof rawAnswers.demanding_scene === 'string' ? rawAnswers.demanding_scene : 'Standard',
    painType: typeof rawAnswers.pain_type === 'string' ? rawAnswers.pain_type : 'none',
  } as unknown as DailyAnswers;

  return {
    id: `${userId}_${date}`,
    userId,
    actorName: typeof raw.actor_name === 'string' ? raw.actor_name : '',
    actorEmail: typeof raw.actor_email === 'string' ? raw.actor_email : '',
    photoURL: typeof raw.photo_url === 'string' ? raw.photo_url : '',
    date,
    productionId,
    dateUnavailable: date === 'MISSING' && hasCheckin,
    answers,
    metrics,
    createdAt: null,
    healthSummary: raw.health_summary as ActorHealthSummary | undefined,
    trendSummary: raw.trend_summary && typeof raw.trend_summary === 'object' ? (() => {
      const source = raw.trend_summary as Record<string, unknown>;
      return {
        count: Number(source.count || 0),
        direction: source.direction as ProductionCheckinSummary['trendSummary'] extends { direction: infer T } ? T : never,
        label: typeof source.label === 'string' ? source.label : '기록 부족',
        recoveryDelta: Number(source.recovery_delta || 0),
        fatigueDelta: Number(source.fatigue_delta || 0),
        mentalDelta: Number(source.mental_delta || 0),
        sceneDelta: Number(source.scene_delta || 0),
        loadDelta: Number(source.load_delta || 0),
      };
    })() : undefined,
  };
}


export function summarizeActorHealthRecord(record?: Partial<ActorHealthRecord> | null): ActorHealthSummary {
  const baseline = record?.baseline;
  const injuryHistory = record?.injuryHistory ?? [];
  const carePlans = record?.carePlans ?? [];
  const treatmentLog = record?.treatmentLog ?? [];
  const rehabProgress = record?.rehabProgress ?? [];
  const healthEvents = record?.healthEvents ?? [];
  const activeCarePlans = carePlans.filter(plan => plan.status === 'active');
  const activeInjuries = injuryHistory.filter(injury => injury.status !== 'resolved');
  const baselineRiskAreas = baseline?.recurringPainAreas ?? [];
  const riskAreas = Array.from(new Set([
    ...baselineRiskAreas,
    ...activeInjuries.map(injury => injury.area),
    ...activeCarePlans.flatMap(plan => plan.focusAreas),
  ].filter(Boolean))).slice(0, 4);
  const latestRehab = [...rehabProgress].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const latestTreatment = [...treatmentLog].sort((a, b) => b.performedAt.localeCompare(a.performedAt))[0];
  const latestHealthEvent = [...healthEvents].sort((a, b) => b.date.localeCompare(a.date))[0];
  const structuredBaselineComplete = Boolean(
    baseline?.currentStatus &&
    baseline.exertionalWarningSigns?.length &&
    baseline.recurringPainStatus &&
    baseline.significantHistoryStatus &&
    baseline.medicalStatus &&
    baseline.workStatus &&
    baseline.recoveryFactors?.length
  );
  const baselineComplete = Boolean(
    structuredBaselineComplete ||
    (baseline &&
    (
      baseline.chronicConditions ||
      baseline.medicalHistory ||
      baseline.medications ||
      baseline.allergies ||
      baseline.workLimitations ||
      baseline.recurringPainAreas?.length
    ))
  );
  const careStatus: ActorHealthSummary['careStatus'] = latestRehab
    ? 'rehab'
    : activeCarePlans.length > 0
      ? 'active-care'
      : activeInjuries.length > 0
        ? 'history-watch'
        : 'baseline';

  return {
    injuryCount: injuryHistory.length,
    activeCarePlan: activeCarePlans.length > 0,
    activeCarePlanCount: activeCarePlans.length,
    baselineComplete,
    healthEventCount: healthEvents.length,
    rehabPhase: latestRehab?.phase,
    lastTreatmentAt: latestTreatment?.performedAt,
    lastHealthEventAt: latestHealthEvent?.date,
    riskAreas,
    careStatus,
  };
}

export function buildActorHealthSharedView(
  actorId: string,
  record: Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>,
): Omit<ActorHealthRecord, 'updatedAt'> {
  const consent = record.sharingConsent;
  const healthSharingEnabled = consent?.healthDataConsent === true;
  const detailSharingEnabled = healthSharingEnabled && consent?.shareDetailsWithAdmin === true;
  const workSummaryEnabled = healthSharingEnabled && consent?.shareWorkSummaryWithStaff === true;
  const baseline = detailSharingEnabled
    ? record.baseline
    : workSummaryEnabled && record.baseline
      ? {
          currentStatus: record.baseline.currentStatus,
          recurringPainStatus: record.baseline.recurringPainStatus,
          recurringPainAreas: record.baseline.recurringPainAreas,
          workStatus: record.baseline.workStatus,
          recentLoadChanges: record.baseline.recentLoadChanges,
          workLimitations: record.baseline.workLimitations,
          recoveryFactors: record.baseline.recoveryFactors,
          updatedAt: record.baseline.updatedAt,
        }
      : undefined;
  const sharedEvents = healthSharingEnabled
    ? (record.healthEvents ?? []).filter((event) =>
        event.visibility === 'staff-summary' || (detailSharingEnabled && event.visibility === 'admin-detail'))
    : [];

  return {
    actorId,
    productionIds: record.productionIds,
    baseline,
    sharingConsent: consent,
    injuryHistory: detailSharingEnabled ? record.injuryHistory : [],
    carePlans: detailSharingEnabled ? record.carePlans : [],
    treatmentLog: detailSharingEnabled ? record.treatmentLog : [],
    rehabProgress: detailSharingEnabled ? record.rehabProgress : [],
    healthEvents: sharedEvents,
  };
}

export const firebaseService = {
  /**
   * @deprecated Non-authoritative legacy helper. No production caller uses it;
   * Firestore Rules deny direct client writes to checkins. Daily Check must use
   * the verified Functions submission path. Removal requires a separate gate.
   */
  /** @deprecated Legacy direct-write helper. Do not call: submit through submitDailyCheck / Functions instead. */
  async saveCheckin(userId: string, date: string, answers: DailyAnswers, metrics: DayMetrics, productionId: string = 'DEFAULT_PROD') {
    // Unique ID combining userId and date to prevent duplicate entries for the same day
    const docId = `${userId}_${date}`;
    const checkinRef = doc(db, 'checkins', docId);

    await setDoc(checkinRef, {
      userId,
      date,
      answers,
      metrics,
      productionId,
      createdAt: serverTimestamp(),
    });
  },

  /**
   * Fetch today's check-in from unified collection
   */
  async getTodayCheckin(userId: string, date: string, productionId: string): Promise<FirestoreCheckin | null> {
    const scopedId = `dc2:${encodeURIComponent(userId)}:${encodeURIComponent(productionId)}:${date}`;
    // Query only this actor/production/date. A direct GET of an absent scoped
    // document cannot satisfy the resource-based Rules, blocking legacy fallback.
    const snapshots = await getDocs(query(collection(db, 'checkins'),
      where('userId', '==', userId), where('productionId', '==', productionId), where('date', '==', date)));
    for (const id of [scopedId, `${userId}_${date}`]) {
      const snap = snapshots.docs.find((candidate) => candidate.id === id);
      if (!snap) continue;
      const record = snap.data() as FirestoreCheckin;
      if (id !== scopedId && record.productionId !== productionId) continue;
      if (record.userId !== userId || record.productionId !== productionId || record.date !== date) {
        throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
      }
      return record;
    }
    return null;
  },

  /**
   * Fetch recent check-ins for a specific user
   */
  async getRecentCheckins(userId: string, productionId: string = 'DEFAULT_PROD', count: number = 14): Promise<DayMetrics[]> {
    const q = query(
      collection(db, 'checkins'), 
      where('userId', '==', userId),
      where('productionId', '==', productionId),
      limit(Math.max(count, 120))
    );
    
    const snap = await getDocs(q);
    
    return snap.docs
      .map(d => (d.data() as Partial<FirestoreCheckin>).metrics)
      .filter((metrics): metrics is DayMetrics => Boolean(metrics && Number.isFinite(metrics.readiness) && metrics.date))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-count);
  },

  async getRecentSubmissionDates(userId: string, productionId: string): Promise<Array<{ date: string }>> {
    let snap;
    try {
      snap = await getDocs(query(collection(db, 'checkins'), where('userId', '==', userId),
        where('productionId', '==', productionId), orderBy('date', 'desc'), limit(28)));
    } catch {
      try {
        snap = await getDocs(query(collection(db, 'checkins'), where('userId', '==', userId),
          where('productionId', '==', productionId), limit(50)));
      } catch {
        return [];
      }
    }
    return snap.docs.map(doc => doc.data()).filter(record => record.userId === userId && record.productionId === productionId &&
      typeof record.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.date))
      .map(record => ({ date: record.date as string })).sort((a, b) => a.date.localeCompare(b.date)).slice(-28);
  },

  async getProductionLatestCheckins(productionId: string = 'DEFAULT_PROD', count: number = 120): Promise<ProductionCheckinSummary[]> {
    const normalizedId = normalizeProductionName(productionId);
    const payload = await apiClient(`/api/staff/production/${encodeURIComponent(normalizedId)}/checkins`);
    if (!Array.isArray(payload)) throw new Error('INVALID_OPERATIONAL_CHECKIN_RESPONSE');
    return payload.slice(0, count).map((item) => mapOperationalCheckin(item as Record<string, unknown>, normalizedId));
  },

  async getActorHealthRecord(actorId: string): Promise<ActorHealthRecord | null> {
    const recordRef = doc(db, 'actor_health_records', actorId);
    const snap = await getDoc(recordRef);
    if (!snap.exists()) return null;
    return snap.data() as ActorHealthRecord;
  },

  async saveActorHealthRecord(_actorId: string, record: Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>) {
    await apiClient('/api/me/health-record', {
      method: 'PUT',
      body: JSON.stringify(record),
    });
  },

  async getActorSharedHealthRecord(actorId: string): Promise<ActorHealthRecord | null> {
    const recordRef = doc(db, 'actor_health_shared_views', actorId);
    const snap = await getDoc(recordRef);
    if (!snap.exists()) return null;
    return snap.data() as ActorHealthRecord;
  },

  async getProductionHealthSummaries(productionId: string): Promise<Record<string, ActorHealthSummary>> {
    const q = query(
      collection(db, 'actor_health_shared_views'),
      where('productionIds', 'array-contains', productionId),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.reduce<Record<string, ActorHealthSummary>>((acc, docSnap) => {
      acc[docSnap.id] = summarizeActorHealthRecord(docSnap.data() as ActorHealthRecord);
      return acc;
    }, {});
  },

  async syncUserProfile(uid: string, profile: {
    displayName?: string;
    photoURL?: string;
    role?: 'actor' | 'staff' | 'trainer' | 'admin';
    requestedRole?: 'actor' | 'staff';
    status?: string;
    activeProductionId?: string;
    productionIds?: string[];
    email?: string;
    privacySettings?: UserProfileSummary['privacySettings'];
  }) {
    const userRef = doc(db, 'users', uid);
    await setDoc(userRef, {
      ...profile,
      updatedAt: serverTimestamp()
    }, { merge: true });
  },

  async uploadUserPhoto(uid: string, file: File): Promise<string> {
    if (file.type && !file.type.startsWith('image/')) {
      throw new Error('INVALID_IMAGE_TYPE');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('IMAGE_TOO_LARGE');
    }

    const dataURL = await createProfilePhotoDataUrl(file);
    const avatarRef = storageRef(getStorage(app), `profile_photos/${uid}/avatar.jpg`);
    await uploadString(avatarRef, dataURL, 'data_url', {
      contentType: 'image/jpeg',
      cacheControl: 'private,max-age=3600',
    });
    return getDownloadURL(avatarRef);
  },

  async createProduction(productionId: string, title: string) {
    const normalizedId = normalizeProductionName(productionId);
    await apiClient('/admin/productions', {
      method: 'POST',
      body: JSON.stringify({
        productionId: normalizedId,
        title: normalizeProductionName(title) || normalizedId,
      }),
    });
  },

  async getProductions(): Promise<ProductionSummary[]> {
    const q = query(collection(db, 'productions'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data() as Omit<ProductionSummary, 'id'>;
      return {
        id: docSnap.id,
        title: data.title || docSnap.id,
        status: data.status || 'active',
        createdAt: data.createdAt,
      };
    });
  },

  async getUserProfile(uid: string) {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    return snap.exists() ? snap.data() : null;
  },

  async getActorList(activeProductionId?: string) {
    let q;
    if (activeProductionId) {
      q = query(
        collection(db, 'users'),
        where('role', '==', 'actor'),
        where('status', '==', 'approved'),
        where('productionIds', 'array-contains', activeProductionId)
      );
    } else {
      q = query(
        collection(db, 'users'),
        where('role', '==', 'actor'),
        where('status', '==', 'approved')
      );
    }
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async saveConsentRecord(userId: string, record: Partial<import('../types').ConsentRecord>) {
    const batch = writeBatch(db);
    // Use the explicit version or fallback to the constant
    const versionId = record.id || record.consentVersion || 'v1';
    const acceptedAt = record.acceptedAt || new Date().toISOString();
    const consentRef = doc(db, 'users', userId, 'consents', versionId);
    batch.set(consentRef, {
      ...record,
      acceptedAt
    });
    
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    const consentProfilePatch = {
      consentVersion: record.consentVersion || 'v1',
      consentAcceptedAt: acceptedAt,
      noticeVersion: record.noticeVersion || 'v1',
      privacyVersion: record.privacyVersion || 'v1',
      updatedAt: serverTimestamp(),
    };

    if (userSnap.exists()) {
      batch.set(userRef, consentProfilePatch, { merge: true });
    } else {
      const projectId = record.projectId || '';
      batch.set(userRef, {
        role: 'actor',
        status: 'pending',
        activeProductionId: projectId,
        productionIds: projectId ? [projectId] : [],
        privacySettings: {
          shareDetailedPain: false,
          shareCoachingMessage: false,
        },
        ...consentProfilePatch,
      });
    }

    await batch.commit();
  },

  async getPendingUsers() {
    const q = query(
      collection(db, 'users'),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getAllUsers(): Promise<UserProfileSummary[]> {
    const q = query(collection(db, 'users'));
    const snap = await getDocs(q);
    return snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as UserProfileSummary));
  },

  async getStaffRoster(): Promise<{
    productions: ProductionSummary[];
    users: UserProfileSummary[];
  }> {
    return apiClient('/staff/roster');
  },

  async getStaffProductions(): Promise<ProductionSummary[]> {
    const response = await apiClient('/staff/productions');
    return Array.isArray(response?.productions) ? response.productions : [];
  },

  async getAdminControlCenter(): Promise<AdminControlCenter> {
    return apiClient('/admin/control-center');
  },

  async updateUserStatus(uid: string, status: 'approved' | 'rejected') {
    await apiClient(`/staff/users/${encodeURIComponent(uid)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async approveUserForProduction(uid: string, productionId: string) {
    const normalizedId = normalizeProductionName(productionId);
    await apiClient(`/staff/users/${encodeURIComponent(uid)}/status`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'approved',
        productionId: normalizedId,
      }),
    });
  },

  async removeUserFromProduction(uid: string, productionId: string) {
    const normalizedId = normalizeProductionName(productionId);
    await apiClient(`/admin/users/${encodeURIComponent(uid)}/production`, {
      method: 'POST',
      body: JSON.stringify({
        action: 'remove',
        productionId: normalizedId,
      }),
    });
  },

  async addUserToProduction(uid: string, productionId: string) {
    const normalizedId = normalizeProductionName(productionId);
    await apiClient(`/admin/users/${encodeURIComponent(uid)}/production`, {
      method: 'POST',
      body: JSON.stringify({
        action: 'add',
        productionId: normalizedId,
      }),
    });
  },

  async updateActiveProduction(activeProductionId: string) {
    await apiClient('/me/active-production', {
      method: 'POST',
      body: JSON.stringify({ productionId: activeProductionId }),
    });
  },

  async getProjectsForActor(actorId: string): Promise<string[]> {
    const q = query(
      collection(db, 'projects'),
      where('members', 'array-contains', actorId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(docSnap => docSnap.id);
  },

  async getActorCheckins(uid: string) {
    const q = query(
      collection(db, 'checkins'),
      where('userId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getScenes(projectId: string): Promise<SceneSummary[]> {
    try {
      const normalizedId = normalizeProductionName(projectId);
      const q = query(collection(db, `projects/${normalizedId}/scenes`));
      const snap = await getDocs(q);

      // FALLBACK MOCK DATA: Only active in development if DB is empty
      if (snap.empty && import.meta.env.DEV) {
        return [
          { id: 'scene_001', title: '[Mock] S#24 창고 격투 씬', date: '2026-06-24' },
          { id: 'scene_002', title: '[Mock] S#30 야간 차량 추격 씬', date: '2026-06-25' },
          { id: 'scene_003', title: '[Mock] S#45 병원 감정 씬', date: '2026-06-27' },
        ];
      }

      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SceneSummary));
    } catch {
      return [];
    }
  },

  async getSceneCheckins(projectId: string, sceneId: string): Promise<ProductionCheckinSummary[]> {
    const checkins = await this.getProductionLatestCheckins(projectId, 200);
    return checkins.filter((item) => item.answers.demandingScene === sceneId || sceneId === 'all');
  },

  async getWeeklyCheckins(projectId: string): Promise<ProductionCheckinSummary[]> {
    const checkins = await this.getProductionLatestCheckins(projectId, 500);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const cutOffStr = sevenDaysAgo.toISOString().split('T')[0];

    return checkins.filter(item => item.date !== 'MISSING' && item.date >= cutOffStr);
  }
};
