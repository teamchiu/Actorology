import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const design = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/write-migration-design/write-migration-design.v0.1.json'), 'utf8'))
const flags = ['runtimeDualReadAuthorized','runtimeDualWriteAuthorized','canonicalWriteAuthorized','legacyWriteDisableAuthorized','backfillAuthorized','migrationExecutionAuthorized','rollbackExecutionAuthorized','productionDeploymentAuthorized','productionDataAccessAuthorized']

describe('Step 2D write migration architecture design only', () => {
  it('is pinned to AWMD design-only metadata', () => expect(design.metadata).toMatchObject({designId:'AWMD-001',designVersion:'AWMD-0.1-DRAFT',currentState:'DESIGN_ONLY',status:'DEVELOPMENT_MIGRATION_DESIGN_DRAFT'}))
  it('keeps every execution authorization flag false', () => expect(flags.every((flag) => design.metadata[flag] === false)).toBe(true))
  it('keeps every migration phase unauthorized', () => expect(design.migrationPhaseModel.every((phase: { currentlyAuthorized: boolean }) => phase.currentlyAuthorized === false)).toBe(true))
  it('covers all 26 shadow mapping dispositions', () => expect(design.mappingDispositions).toHaveLength(26))
  it('allows no automatic mapping, historical backfill or current new capture', () => expect(design.mappingDispositions.every((entry: { automaticMigrationAuthorized: boolean, historicalBackfillAuthorized: boolean, newCaptureAuthorized: boolean }) => !entry.automaticMigrationAuthorized && !entry.historicalBackfillAuthorized && !entry.newCaptureAuthorized)).toBe(true))
  it('preserves fixed unsafe mapping decisions', () => {
    const byLegacy = new Map(design.mappingDispositions.map((entry: { legacyField: string }) => [entry.legacyField, entry]))
    expect(byLegacy.get('fatigue')).toMatchObject({mappingDisposition:'MANUAL_REVIEW_REQUIRED'})
    for (const field of ['mentalTension','sceneDemand','perceivedRecovery','energyLevel','focusArea']) expect(byLegacy.get(field)).toMatchObject({mappingDisposition:'BLOCKED'})
  })
  it('never maps legacy composites to canonical fields', () => {
    const composites=design.mappingDispositions.filter((entry: { legacyField: string }) => entry.legacyField?.startsWith('metrics.'))
    expect(composites.every((entry: { canonicalField: unknown, mappingDisposition: string }) => entry.canonicalField === null && entry.mappingDisposition === 'DEPRECATE_NO_MIGRATION')).toBe(true)
  })
  it('defines canonical five-element idempotency', () => expect(design.idempotencyDesign.scope).toEqual(['authenticatedActorId','verifiedProjectId','productionDayKey','questionnaireVersion','idempotencyKey']))
  it('keeps body region blocked with zero approved codes', () => expect(design.bodyRegionGate).toMatchObject({approvedRegionCodeCount:0,bodyRegionCanonicalWriteAuthorized:false,legacyFocusAreaMigration:'BLOCKED',newBodyRegionCapture:'BLOCKED_PENDING_DICTIONARY',automaticUnlockAuthorized:false}))
  it('forbids support inference from legacy absence', () => expect(design.supportNewCapturePolicy).toMatchObject({inferNoFromAbsence:false,inferUnsureFromAbsence:false,newCaptureAuthorized:false}))
  it('defines complete scenario coverage', () => { expect(design.validScenarioDefinitions.length).toBeGreaterThanOrEqual(20); expect(design.invalidScenarioDefinitions.length).toBeGreaterThanOrEqual(20) })
  it('keeps state transitions explicit and operator rollback required', () => { expect(design.migrationStateMachine.automaticTransitionAuthorized).toBe(false); expect(design.rollbackDesign.operatorApprovalRequired).toBe(true) })
  it('keeps PII outside observability allowlist', () => expect(design.observabilityContract.allowed).not.toEqual(expect.arrayContaining(design.observabilityContract.prohibited)))
})
