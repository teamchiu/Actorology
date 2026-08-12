import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const designPath = path.join(root, 'shared', 'write-migration-design', 'write-migration-design.v0.1.json')
export const executionFlags = ['runtimeDualReadAuthorized','runtimeDualWriteAuthorized','canonicalWriteAuthorized','legacyWriteDisableAuthorized','backfillAuthorized','migrationExecutionAuthorized','rollbackExecutionAuthorized','productionDeploymentAuthorized','productionDataAccessAuthorized']
export async function readJson(target) { return JSON.parse(await readFile(target, 'utf8')) }
export async function sha256(target) { return createHash('sha256').update(await readFile(target)).digest('hex') }
export function jsonSha(value) { return createHash('sha256').update(JSON.stringify(value)).digest('hex') }

export async function loadDesignSources() {
  const design = await readJson(designPath)
  const frozen = {}
  for (const [key,pin] of Object.entries(design.frozenSources)) {
    const target=path.join(root,...pin.path.split('/'))
    frozen[key]={pin,target,actualSha256:await sha256(target),content:await readJson(target)}
  }
  const manifest=await readJson(path.join(root,'docs','actorlogy','spec-manifest.json'))
  return {design,frozen,manifest}
}

const keyOf=(entry)=>`${entry.legacyField ?? 'null'}=>${entry.canonicalField ?? 'null'}`
const pii=new Set(['name','email','phone','raw support note','raw questionnaire answer','body region raw actor data','auth token'])
const requiredFailures=['AUTHENTICATION_NOT_VERIFIED','ROLE_NOT_VERIFIED','APPROVAL_NOT_VERIFIED','PROJECT_MEMBERSHIP_NOT_VERIFIED','CONSENT_NOT_VERIFIED','CONSENT_VERSION_MISMATCH','IDEMPOTENCY_CONFLICT','CANONICAL_VALIDATION_FAILED','LEGACY_COMPATIBILITY_FAILED','UNSAFE_FIELD_MAPPING','AMBIGUOUS_MISSINGNESS','BODY_REGION_DICTIONARY_UNAVAILABLE','DUAL_WRITE_PARTIAL_FAILURE','WRITE_TIMEOUT','RETRY_EXHAUSTED','VERSION_MISMATCH']

export function validateDesign({design,frozen,manifest}) {
  const errors=[]
  if(design.metadata.designId!=='AWMD-001'||design.metadata.designVersion!=='AWMD-0.1-DRAFT')errors.push('DESIGN_METADATA_INVALID')
  if(design.metadata.currentState!=='DESIGN_ONLY')errors.push('CURRENT_STATE_NOT_DESIGN_ONLY')
  const flagCodes={runtimeDualWriteAuthorized:'RUNTIME_DUAL_WRITE_AUTHORIZED',canonicalWriteAuthorized:'CANONICAL_WRITE_AUTHORIZED',backfillAuthorized:'BACKFILL_AUTHORIZED',migrationExecutionAuthorized:'MIGRATION_EXECUTION_AUTHORIZED',productionDeploymentAuthorized:'PRODUCTION_DEPLOYMENT_AUTHORIZED'}
  for(const flag of executionFlags)if(design.metadata[flag]!==false)errors.push(flagCodes[flag]??'EXECUTION_FLAG_AUTHORIZED')
  for(const [key,item] of Object.entries(frozen))if(item.pin.sha256!==item.actualSha256)errors.push(`FROZEN_${key}_DRIFT`)
  if(frozen.SHADOW.content.metadata.assessmentVersion!==design.metadata.shadowCompatibilityVersion)errors.push('SHADOW_VERSION_MISMATCH')
  if(jsonSha(manifest.implementation_allowlist)!==design.governance.implementationAllowlistSha256||design.governance.implementationAllowlistChangeAuthorized!==false||design.implementationAllowlistChanged)errors.push('IMPLEMENTATION_ALLOWLIST_CHANGE_FORBIDDEN')
  if(design.migrationPhaseModel.length!==5||design.migrationPhaseModel.some(p=>p.currentlyAuthorized!==false))errors.push('MIGRATION_PHASE_AUTHORIZED')
  const shadow=new Map(frozen.SHADOW.content.mappingEntries.map(e=>[keyOf(e),e]))
  const mappings=new Map(design.mappingDispositions.map(e=>[keyOf(e),e]))
  if(mappings.size!==shadow.size||[...shadow.keys()].some(k=>!mappings.has(k)))errors.push('SHADOW_MAPPING_COVERAGE_MISMATCH')
  for(const entry of design.mappingDispositions){
    const evidence=shadow.get(keyOf(entry)); if(!evidence||evidence.classification!==entry.shadowClassification)errors.push('SHADOW_CLASSIFICATION_DRIFT')
    if(entry.automaticMigrationAuthorized!==false)errors.push('UNSAFE_FIELD_MAPPING')
    if(entry.historicalBackfillAuthorized!==false)errors.push('BACKFILL_AUTHORIZED')
    if(entry.newCaptureAuthorized!==false)errors.push('CANONICAL_WRITE_AUTHORIZED')
  }
  const byLegacy=new Map(design.mappingDispositions.map(e=>[e.legacyField,e]))
  const expected={fatigue:'MANUAL_REVIEW_REQUIRED',mentalTension:'BLOCKED',sceneDemand:'BLOCKED',perceivedRecovery:'BLOCKED',energyLevel:'BLOCKED',focusArea:'BLOCKED','metrics.readiness':'DEPRECATE_NO_MIGRATION','metrics.sceneRisk':'DEPRECATE_NO_MIGRATION','metrics.actionLevel':'DEPRECATE_NO_MIGRATION'}
  for(const [field,disposition] of Object.entries(expected))if(byLegacy.get(field)?.mappingDisposition!==disposition)errors.push('UNSAFE_FIELD_MAPPING')
  for(const field of ['metrics.readiness','metrics.sceneRisk','metrics.actionLevel','metrics.sceneStrain','metrics.status','metrics.color'])if(byLegacy.get(field)?.canonicalField!==null)errors.push('LEGACY_COMPOSITE_MAPPING')
  if(design.historicalBackfillPolicy.historicalBackfillAuthorized!==false||design.historicalBackfillPolicy.unknownAbsencePolicy!=='DO_NOT_CREATE_MISSING_CODE'||design.historicalBackfillPolicy.neverInferFrom.length!==7)errors.push('AMBIGUOUS_MISSINGNESS')
  if(design.serverAuthorityGate.clientAuthorityAccepted.length)errors.push('CLIENT_AUTHORITY_FORBIDDEN')
  if(design.serverAuthorityGate.required.length!==7||design.serverAuthorityGate.failureResult!=='WRITE_REJECTED_BY_AUTHORITY_GATE')errors.push('SERVER_AUTHORITY_GATE_INCOMPLETE')
  if(design.idempotencyDesign.scope.join('|')!=='authenticatedActorId|verifiedProjectId|productionDayKey|questionnaireVersion|idempotencyKey'||design.idempotencyDesign.storeImplementationAuthorized!==false)errors.push('IDEMPOTENCY_DESIGN_INVALID')
  if(design.dualWriteDesign.length!==8)errors.push('DUAL_WRITE_MATRIX_INCOMPLETE')
  if(design.sourceOfTruthPolicy.currentAuthority!=='LEGACY_RUNTIME_UNCHANGED'||design.sourceOfTruthPolicy.futureCanonicalAuthority!=='NOT_AUTHORIZED'||design.sourceOfTruthPolicy.authorityTransitionInThisStep!==false)errors.push('SOURCE_OF_TRUTH_INVALID')
  if(design.bodyRegionGate.approvedRegionCodeCount!==0||design.bodyRegionGate.bodyRegionCanonicalWriteAuthorized!==false||design.bodyRegionGate.legacyFocusAreaMigration!=='BLOCKED'||design.bodyRegionGate.automaticUnlockAuthorized!==false)errors.push('BODY_REGION_DICTIONARY_UNAVAILABLE')
  if(design.supportNewCapturePolicy.inferNoFromAbsence||design.supportNewCapturePolicy.inferUnsureFromAbsence)errors.push('SUPPORT_INFERENCE_FORBIDDEN')
  const codes=new Set(design.failureTaxonomy.map(row=>row[0]));for(const code of requiredFailures)if(!codes.has(code))errors.push('FAILURE_TAXONOMY_INCOMPLETE')
  if(design.rollbackDesign.operatorApprovalRequired!==true)errors.push('ROLLBACK_OPERATOR_REQUIRED')
  if(design.rollbackDesign.privacyBoundaryViolationAction!=='IMMEDIATE_BLOCK')errors.push('PRIVACY_ROLLBACK_INVALID')
  if(design.observabilityContract.allowed.some(v=>pii.has(v)))errors.push('PII_OBSERVABILITY_FORBIDDEN')
  if(design.observabilityContract.prohibited.some(v=>!pii.has(v))||design.observabilityContract.telemetryImplementationAuthorized!==false)errors.push('OBSERVABILITY_CONTRACT_INVALID')
  if(design.migrationStateMachine.automaticTransitionAuthorized!==false)errors.push('AUTOMATIC_TRANSITION_FORBIDDEN')
  if(design.validScenarioDefinitions.length<20)errors.push('VALID_SCENARIO_COUNT_LOW')
  if(design.invalidScenarioDefinitions.length<20)errors.push('INVALID_SCENARIO_COUNT_LOW')
  return [...new Set(errors)]
}

export function applyFixtureMutation(design, mutation={}) {
  const clone=structuredClone(design)
  if(mutation.flag)clone.metadata[mutation.flag]=mutation.value
  if(mutation.mapping){const e=clone.mappingDispositions.find(x=>x.legacyField===mutation.mapping.legacyField);Object.assign(e,mutation.mapping.changes)}
  if(mutation.backfill)Object.assign(clone.historicalBackfillPolicy,mutation.backfill)
  if(mutation.bodyRegion)Object.assign(clone.bodyRegionGate,mutation.bodyRegion)
  if(mutation.clientAuthorityAdd)clone.serverAuthorityGate.clientAuthorityAccepted.push(mutation.clientAuthorityAdd)
  if(mutation.support)Object.assign(clone.supportNewCapturePolicy,mutation.support)
  if(mutation.stateMachine)Object.assign(clone.migrationStateMachine,mutation.stateMachine)
  if(mutation.rollback)Object.assign(clone.rollbackDesign,mutation.rollback)
  if(mutation.observabilityAllowedAdd)clone.observabilityContract.allowed.push(mutation.observabilityAllowedAdd)
  if(mutation.implementationAllowlistChanged)clone.implementationAllowlistChanged=true
  return clone
}

export const notice='> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.\n\n'
export function table(rows,columns){const clean=v=>String(v??'—').replaceAll('|','\\|').replaceAll('\n',' ');return `| ${columns.join(' | ')} |\n| ${columns.map(()=> '---').join(' | ')} |\n${rows.map(r=>`| ${columns.map(c=>clean(r[c])).join(' | ')} |`).join('\n')}\n`}
export function failureRows(design){return design.failureTaxonomy.map(row=>Object.fromEntries(design.failureTaxonomyColumns.map((c,i)=>[c,row[i]])))}
