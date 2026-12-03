import { Timestamp } from 'firebase/firestore';
import type { DayMetrics, DailyAnswers } from '../utils/scienceEngine';

export interface BodyConditionData {
  regions: string[];
  symptoms: string[];
  impacts: string[];
}

export interface FirestoreCheckin {
  userId: string;
  date: string;
  answers: DailyAnswers;
  metrics: DayMetrics;
  productionId: string;
  createdAt: Timestamp;
  questionnaireVersion?: string;
  bodyCondition?: BodyConditionData;
}
