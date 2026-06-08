import {
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  query, 
  orderBy, 
  limit, 
  getDocs,
  where,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import type { DayMetrics, DailyAnswers } from '../utils/scienceEngine';

export const normalizeProductionName = (value: string) =>
  value.trim().replace(/\s+/g, ' ').replace(/[\/\\]/g, '-');

export interface FirestoreCheckin {
  userId: string;
  date: string;
  answers: DailyAnswers;
  metrics: DayMetrics;
  productionId: string;
  createdAt: Timestamp;
}

export interface ProductionCheckinSummary {
  id: string;
  userId: string;
  actorName?: string;
  actorEmail?: string;
  photoURL?: string;
  date: string;
  productionId: string;
  answers: DailyAnswers;
  metrics: DayMetrics;
  createdAt: Timestamp | null;
  healthSummary?: ActorHealthSummary;
}

export interface UserProfileSummary {
  id: string;
  displayName?: string;
  photoURL?: string;
  email?: string;
  role?: 'actor' | 'staff' | 'trainer' | 'admin';
  status?: 'pending' | 'approved' | 'rejected';
  activeProductionId?: string;
  productionIds?: string[];
  privacySettings?: {
    shareDetailedPain?: boolean;
    shareCoachingMessage?: boolean;
    healthDataConsent?: boolean;
    shareHealthDetailsWithAdmin?: boolean;
    shareWorkSummaryWithStaff?: boolean;
    allowAnonymizedHealthInsights?: boolean;
  };
}

export interface ProductionSummary {
  id: string;
  title: string;
  status: 'active' | 'archived';
  createdAt?: Timestamp;
}

export type InjuryStatus = 'active' | 'managed' | 'resolved';
export type CarePlanStatus = 'active' | 'paused' | 'completed';
export type RehabPhase = 'acute' | 'restore-range' | 'strength' | 'return-to-work' | 'maintenance';

export interface InjuryHistoryEntry {
  id: string;
  area: string;
  diagnosis?: string;
  mechanism?: string;
  occurredAt?: string;
  status: InjuryStatus;
  recurrenceRisk?: 'low' | 'medium' | 'high';
  notes?: string;
}

export interface CarePlan {
  id: string;
  title: string;
  status: CarePlanStatus;
  focusAreas: string[];
  restrictions?: string[];
  dailyActions?: string[];
  updatedAt?: Timestamp;
}

export interface TreatmentLogEntry {
  id: string;
  type: 'manual-therapy' | 'rehab' | 'medical' | 'recovery' | 'other';
  area?: string;
  summary?: string;
  performedAt: string;
  provider?: string;
}

export interface RehabProgressEntry {
  id: string;
  area: string;
  phase: RehabPhase;
  progress: number;
  updatedAt: string;
  criteria?: string[];
}

export interface HealthBaseline {
  chronicConditions?: string;
  medicalHistory?: string;
  medications?: string;
  allergies?: string;
  recurringPainAreas?: string[];
  workLimitations?: string;
  sleepConcerns?: string;
  mentalStressSignals?: string;
  emergencyContact?: string;
  updatedAt?: string;
}

export interface HealthEventEntry {
  id: string;
  date: string;
  type: 'annual-checkup' | 'clinic-visit' | 'illness' | 'injury' | 'medication-change' | 'other';
  title: string;
  summary?: string;
  workImpact?: string;
  followUp?: string;
  visibility: 'private' | 'admin-detail' | 'staff-summary';
}

export interface HealthSharingConsent {
  healthDataConsent: boolean;
  shareDetailsWithAdmin: boolean;
  shareWorkSummaryWithStaff: boolean;
  allowAnonymizedInsights: boolean;
  agreedAt?: string;
}

export interface ActorHealthRecord {
  actorId: string;
  productionIds: string[];
  baseline?: HealthBaseline;
  sharingConsent?: HealthSharingConsent;
  injuryHistory: InjuryHistoryEntry[];
  carePlans: CarePlan[];
  treatmentLog: TreatmentLogEntry[];
  rehabProgress: RehabProgressEntry[];
  healthEvents?: HealthEventEntry[];
  updatedAt?: Timestamp;
}

export interface ActorHealthSummary {
  injuryCount: number;
  activeCarePlan: boolean;
  activeCarePlanCount: number;
  baselineComplete: boolean;
  healthEventCount: number;
  rehabPhase?: RehabPhase;
  lastTreatmentAt?: string;
  lastHealthEventAt?: string;
  riskAreas: string[];
  careStatus: 'baseline' | 'active-care' | 'rehab' | 'history-watch';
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
  const baselineComplete = Boolean(
    baseline &&
    (
      baseline.chronicConditions ||
      baseline.medicalHistory ||
      baseline.medications ||
      baseline.allergies ||
      baseline.workLimitations ||
      baseline.recurringPainAreas?.length
    )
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

export const firebaseService = {
  /**
   * Save a daily check-in to a top-level unified collection
   */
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
  async getTodayCheckin(userId: string, date: string): Promise<FirestoreCheckin | null> {
    const docId = `${userId}_${date}`;
    const checkinRef = doc(db, 'checkins', docId);
    const snap = await getDoc(checkinRef);
    if (!snap.exists()) return null;
    return snap.data() as FirestoreCheckin;
  },

  /**
   * Fetch recent check-ins for a specific user
   */
  async getRecentCheckins(userId: string, productionId: string = 'DEFAULT_PROD', count: number = 14): Promise<DayMetrics[]> {
    const q = query(
      collection(db, 'checkins'), 
      where('userId', '==', userId),
      where('productionId', '==', productionId),
      orderBy('createdAt', 'desc'), 
      limit(count)
    );
    
    const snap = await getDocs(q);
    
    return snap.docs
      .map(d => (d.data() as FirestoreCheckin).metrics)
      .reverse(); 
  },

  async getProductionLatestCheckins(productionId: string = 'DEFAULT_PROD', count: number = 120): Promise<ProductionCheckinSummary[]> {
    const q = query(
      collection(db, 'checkins'),
      where('productionId', '==', productionId),
      orderBy('createdAt', 'desc'),
      limit(count)
    );

    const snap = await getDocs(q);
    const latestByUser = new Map<string, ProductionCheckinSummary>();

    snap.docs.forEach((docSnap) => {
      const data = docSnap.data() as FirestoreCheckin;
      if (!data.userId || latestByUser.has(data.userId)) return;

      latestByUser.set(data.userId, {
        id: docSnap.id,
        userId: data.userId,
        date: data.date,
        productionId: data.productionId,
        answers: data.answers,
        metrics: data.metrics,
        createdAt: data.createdAt ?? null,
      });
    });

    return Array.from(latestByUser.values());
  },

  async getActorHealthRecord(actorId: string): Promise<ActorHealthRecord | null> {
    const recordRef = doc(db, 'actor_health_records', actorId);
    const snap = await getDoc(recordRef);
    if (!snap.exists()) return null;
    return snap.data() as ActorHealthRecord;
  },

  async saveActorHealthRecord(actorId: string, record: Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>) {
    const recordRef = doc(db, 'actor_health_records', actorId);
    await setDoc(recordRef, {
      actorId,
      ...record,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  },

  async getProductionHealthSummaries(productionId: string): Promise<Record<string, ActorHealthSummary>> {
    const q = query(
      collection(db, 'actor_health_records'),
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
    if (!file.type.startsWith('image/')) {
      throw new Error('INVALID_IMAGE_TYPE');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('IMAGE_TOO_LARGE');
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'profile.jpg';
    const photoRef = ref(storage, `profile_photos/${uid}/${Date.now()}_${safeName}`);
    await uploadBytes(photoRef, file, {
      contentType: file.type,
      customMetadata: { owner: uid },
    });
    return getDownloadURL(photoRef);
  },

  async createProduction(productionId: string, title: string) {
    const normalizedId = normalizeProductionName(productionId);
    const productionRef = doc(db, 'productions', normalizedId);
    await setDoc(productionRef, {
      title: normalizeProductionName(title) || normalizedId,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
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

  async getActorList() {
    const q = query(
      collection(db, 'users'),
      where('role', '==', 'actor'),
      where('status', '==', 'approved')
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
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

  async updateUserStatus(uid: string, status: 'approved' | 'rejected') {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { status });
  },

  async approveUserForProduction(uid: string, productionId: string, role?: 'actor' | 'staff' | 'trainer' | 'admin') {
    const normalizedId = normalizeProductionName(productionId);
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    const current: UserProfileSummary = snap.exists()
      ? ({ id: snap.id, ...snap.data() } as UserProfileSummary)
      : { id: uid };
    const productionIds = Array.from(new Set([...(current.productionIds ?? []), normalizedId]));

    await updateDoc(userRef, {
      status: 'approved',
      ...(role ? { role } : {}),
      activeProductionId: current.activeProductionId && productionIds.includes(current.activeProductionId)
        ? current.activeProductionId
        : normalizedId,
      productionIds,
      updatedAt: serverTimestamp(),
    });
  },

  async removeUserFromProduction(uid: string, productionId: string) {
    const normalizedId = normalizeProductionName(productionId);
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const current = snap.data() as UserProfileSummary;
    const productionIds = (current.productionIds ?? []).filter(id => id !== normalizedId);

    await updateDoc(userRef, {
      productionIds,
      activeProductionId: current.activeProductionId === normalizedId ? (productionIds[0] ?? '') : current.activeProductionId,
      updatedAt: serverTimestamp(),
    });
  },

  async updateActiveProduction(uid: string, activeProductionId: string) {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { activeProductionId });
  },

  async deleteUser(uid: string) {
    const userRef = doc(db, 'users', uid);
    await deleteDoc(userRef);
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

  async bootstrapAdmin(uid: string) {
    const q = query(collection(db, 'users'), where('role', '==', 'admin'), where('status', '==', 'approved'));
    const snap = await getDocs(q);
    
    if (snap.empty) {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { 
        role: 'admin', 
        status: 'approved' 
      });
      return true;
    }
    return false;
  }
};
