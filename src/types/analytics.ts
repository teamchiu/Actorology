import { Timestamp } from 'firebase/firestore';
import type { DayMetrics, DailyAnswers } from '../utils/scienceEngine';
import type { ActorHealthSummary } from './actor';

export interface ProductionSummary {
  id: string;
  title: string;
  status: 'active' | 'archived';
  createdAt?: Timestamp;
}

export interface ProductionCheckinSummary {
  /** A check-in exists, but the server did not supply a valid operational date. */
  dateUnavailable?: boolean;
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
  trendSummary?: {
    count: number;
    direction: 'insufficient' | 'stable' | 'recovery-down' | 'load-up' | 'improving';
    label: string;
    recoveryDelta: number;
    fatigueDelta: number;
    mentalDelta: number;
    sceneDelta: number;
    loadDelta: number;
  };
}
