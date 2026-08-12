import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/shadow-compatibility/shadow-compatibility.v0.1.json'), 'utf8'))

describe('synthetic-only shadow compatibility gate', () => {
  it('never authorizes writes, migration, Firebase, real data or production', () => {
    expect(source.metadata).toMatchObject({ shadowOnly:true, writeAuthorized:false, migrationAuthorized:false, realUserDataAuthorized:false, firebaseAccessAuthorized:false, productionDeploymentAuthorized:false, automaticMigrationAuthorized:false })
  })
  it('keeps every mapping automatic-migration disabled', () => expect(source.mappingEntries.every((entry: { automaticMigrationAuthorized: boolean }) => entry.automaticMigrationAuthorized === false)).toBe(true))
  it('preserves all required AMR alias policies', () => {
    const byLegacy = new Map(source.mappingEntries.map((entry: { legacyField: string }) => [entry.legacyField, entry]))
    expect(byLegacy.get('fatigue')).toMatchObject({canonicalField:'fatigue_current',classification:'SEMANTIC_REVIEW_REQUIRED'})
    for (const field of ['mentalTension','sceneDemand','perceivedRecovery','energyLevel']) expect(byLegacy.get(field)).toMatchObject({classification:'BLOCKED_UNSAFE_MAPPING'})
    expect(byLegacy.get('focusArea')).toMatchObject({canonicalField:'body_region_events',classification:'BLOCKED_UNSAFE_MAPPING'})
  })
  it('quarantines legacy composites', () => {
    const composites = source.mappingEntries.filter((entry: { legacyField: string }) => entry.legacyField?.startsWith('metrics.'))
    expect(composites.every((entry: { classification: string, canonicalField: unknown }) => entry.classification === 'LEGACY_ONLY' && entry.canonicalField === null)).toBe(true)
  })
  it('defines at least 25 explicit synthetic scenarios', () => expect(source.fixtureScenarios.length).toBeGreaterThanOrEqual(25))
  it('marks canonical support fields as new without inferring legacy absence', () => {
    const support = source.mappingEntries.filter((entry: { canonicalField: string }) => ['support_request_status','preferred_support_timing','support_request_note'].includes(entry.canonicalField))
    expect(support.every((entry: { classification: string }) => entry.classification === 'CANONICAL_ONLY')).toBe(true)
  })
  it('blocks incompatible idempotency scope', () => expect(source.idempotencyComparison).toMatchObject({compatible:false}))
})
