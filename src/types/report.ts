// This type is strictly for external production-facing reports
// Individual PII (Personally Identifiable Information) like actorName, actorEmail, photoURL is excluded.

export interface ProductionReportAggregate {
  productionId: string;
  reportDate: string;
  periodType: 'daily' | 'weekly';
  anonymousParticipantCount: number;
  participationRate: number;
  
  // Accumulated signals
  totalOperationalSignals: number;
  fatigueSpikes: number;
  tensionSpikes: number;
  recoveryDrops: number;
  energyDrops: number;
  
  productionGuidance: string;
  confidentialityLabel: string;
  generatedAt: string;
}
