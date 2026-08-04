import { Timestamp } from 'firebase/firestore';

export interface ConsentRecord {
  id: string; // e.g., 'v1'
  userId: string;
  projectId: string | null;
  consentType: 'daily_check_privacy';
  consentVersion: string;
  noticeVersion: string;
  privacyVersion: string;
  accepted: boolean;
  acceptedAt: string; // ISO 8601 string
  locale: 'ko' | 'en';
  dataScope: string;
  sharingScope: string;
  appVersion: string;
}

export type UserRole = 'actor' | 'staff' | 'trainer' | 'admin';
export type ActorStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfileSummary {
  id: string;
  displayName?: string;
  photoURL?: string;
  email?: string;
  role?: 'actor' | 'staff' | 'trainer' | 'admin';
  requestedRole?: 'actor' | 'staff';
  status?: 'pending' | 'approved' | 'rejected';
  activeProductionId?: string;
  productionIds?: string[];
  consentVersion?: string;
  consentAcceptedAt?: string;
  noticeVersion?: string;
  privacyVersion?: string;
  privacySettings?: {
    shareDetailedPain?: boolean;
    shareCoachingMessage?: boolean;
    healthDataConsent?: boolean;
    shareHealthDetailsWithAdmin?: boolean;
    shareWorkSummaryWithStaff?: boolean;
    allowAnonymizedHealthInsights?: boolean;
  };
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
  currentStatus?: 'clear' | 'concern';
  currentSymptoms?: string;
  exertionalWarningSigns?: string[];
  recurringPainStatus?: 'none' | 'present';
  significantHistoryStatus?: 'none' | 'present';
  familyCardiacHistory?: 'none' | 'present' | 'unknown' | 'prefer-not';
  medicalStatus?: 'none' | 'present';
  workStatus?: 'none' | 'present';
  recoveryFactors?: string[];
  recentLoadChanges?: string;
  additionalHealthNotes?: string;
  itemNotes?: {
    currentStatus?: string;
    exertionalSafety?: string;
    recurringPain?: string;
    significantHistory?: string;
    medical?: string;
    workLoad?: string;
    recovery?: string;
  };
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
