import { Timestamp } from 'firebase/firestore';
import type { DayMetrics, DailyAnswers } from '../utils/scienceEngine';

export interface FirestoreCheckin {
  userId: string;
  date: string;
  answers: DailyAnswers;
  metrics: DayMetrics;
  productionId: string;
  createdAt: Timestamp;
}
