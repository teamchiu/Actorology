import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const review = JSON.parse(readFileSync(resolve('shared/write-path-implementation-review/write-path-implementation-review.v0.1.json'), 'utf8'))

describe('Step 2E implementation authorization review', () => {
  it('keeps every execution authority false and every runtime feature default off', () => {
    for (const flag of ['implementationAuthorized','runtimeWriteAuthorized','rulesChangeAuthorized','emulatorWriteAuthorized','productionWriteAuthorized','deploymentAuthorized','migrationAuthorized','backfillAuthorized']) expect(review.metadata[flag]).toBe(false)
    expect(Object.fromEntries(review.featureGates.map((gate: {name:string;default:boolean}) => [gate.name, gate.default]))).toEqual({ canonicalWriteEnabled:false, dualWriteEnabled:false, canonicalReadEnabled:false, productionCanonicalWriteEnabled:false })
  })

  it('records exact inventory, body-region isolation, allowlist shape, and threat coverage', () => {
    expect(review.existingWritePath).toHaveLength(12)
    expect(review.exactEntryPoint.serviceLayer).toBe('NOT_FOUND')
    expect(review.bodyRegionGate.bodyRegionAnsweredWrite).toBe(false)
    expect(review.bodyRegionGate.otherCanonicalQuestionImplementationBlocked).toBe(false)
    expect(review.supportImplementationDecision.decision).toBe('DEFER_TO_SEPARATE_IMPLEMENTATION')
    expect(review.threatScenarios.length).toBeGreaterThanOrEqual(20)
    expect(review.implementationAllowlistCandidate.manifestImplementationAllowlistModified).toBe(false)
  })
})
