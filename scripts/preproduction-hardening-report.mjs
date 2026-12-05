import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { artifactPath, bullets, documentRoot, loadReview, notices, root, settings, table, validateReview } from './preproduction-hardening-lib.mjs'

const checkOnly = process.argv.includes('--check')
const title = (review, value) => `# ${value}\n\n${notices(review)}`
const statusLine = 'Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.\n\n'

function buildThreatModel(review) {
  const model = review.threatModel
  const entryPoints = review.threatModel.focusPaths.map(row => ({ surface: row.path, howReached: row.reason, trustBoundary: 'See system boundary mapping', notes: 'Manual review focus', evidence: row.path }))
  const threatRows = review.threatScenarios.map(row => ({
    threatId: row.threatId,
    threatSource: row.surface,
    prerequisites: 'Public reach, a scoped account, or an operator/configuration error as applicable',
    threatAction: row.threat,
    impact: row.expectedFailClosedBehavior,
    impactedAssets: 'Responses, authority evidence, Legacy/Canonical integrity, or configuration',
    existingControls: row.currentControl,
    gaps: row.requiredFutureControl,
    recommendedMitigations: row.requiredFutureControl,
    detectionIdeas: `Privacy-safe ${row.threatId} reason code and alert correlation`,
    likelihood: row.likelihood,
    impactSeverity: row.impact,
    priority: row.priority.toLowerCase(),
  }))
  return `${title(review, 'Actorology Pre-Production Security Threat Model')}## Executive summary\n\n${model.executiveSummary}\n\n## Scope and assumptions\n\n### In scope\n\n${bullets(model.inScope)}\n\n### Out of scope\n\n${bullets(model.outOfScope)}\n\n### Open questions\n\n${bullets(model.openQuestions)}\n\n## System model\n\n### Primary components\n\n${bullets(model.components)}\n\n### Data flows and trust boundaries\n\n${table(model.trustBoundaries, ['boundary','data','channel','guarantees','validation'])}\n#### Diagram\n\n\`\`\`mermaid\nflowchart LR\n  B["Public Web PWA"] --> H["Firebase Hosting"]\n  B --> A["HTTPS Functions API"]\n  A --> C["App Check and Auth"]\n  C --> V["Authority and ACRDC"]\n  V --> L["Legacy Store"]\n  V --> P["Canonical Placeholder"]\n  P --> O["Operator Review"]\n\`\`\`\n\n## Assets and security objectives\n\n${table(model.assets,['asset','why','objective'])}\n## Attacker model\n\n### Capabilities\n\n${bullets(model.attackerCapabilities)}\n\n### Non-capabilities\n\n${bullets(model.attackerNonCapabilities)}\n\n## Entry points and attack surfaces\n\n${table(entryPoints,['surface','howReached','trustBoundary','notes','evidence'])}\n## Top abuse paths\n\n${model.topAbusePaths.map((item,index)=>`${index+1}. ${item}`).join('\n')}\n\n## Threat model table\n\n${table(threatRows,['threatId','threatSource','prerequisites','threatAction','impact','impactedAssets','existingControls','gaps','recommendedMitigations','detectionIdeas','likelihood','impactSeverity','priority'])}\n## Criticality calibration\n\n${settings(model.riskCalibration)}\n\n- Critical examples: public cross-project response exposure; unauthorized Production Canonical writes; destructive loss of Legacy authority.\n- High examples: App Check bypass; project-membership bypass; unexplained Canonical/Legacy divergence.\n- Medium examples: contained idempotency conflict; blocked research request without consent; scoped availability abuse.\n- Low examples: noisy rejected probes; safe configuration validation failures; alerts with no data effect.\n\n## Focus paths for security review\n\n${table(model.focusPaths,['path','reason','threatIds'])}\n## Quality check\n\n- All discovered protected HTTP, client Rules, Admin SDK, configuration and operator entry points are represented.\n- Every documented trust boundary maps to at least one threat.\n- Runtime behavior is separated from design-only scripts and future tests.\n- Product Owner assumptions are reflected; unresolved decisions remain explicit.\n- Native clients, Production implementation, deployment and real data are out of scope.\n`
}

export async function buildOutputs() {
  const review = await loadReview()
  const errors = await validateReview(review)
  if (errors.length) throw new Error(errors.join('\n'))
  const docs = new Map()
  docs.set('PREPRODUCTION_HARDENING_OVERVIEW.md', `${title(review,'Pre-Production Hardening Overview')}${statusLine}## Review metadata\n\n${settings(review.metadata)}\n## Product Owner assumptions\n\n${settings(review.productOwnerAssumptions)}\n## Frozen pins\n\n${table(Object.entries(review.frozenPins).map(([name,pin])=>({name,...pin})),['name','path','sha256'])}\n## Final review gate\n\n${settings(review.finalGate)}`)
  docs.set('APP_CHECK_REVIEW.md', `${title(review,'Current App Check Review')}${statusLine}Overall status: **${review.appCheckReview.overallStatus}**. Production Pilot blocker: **${review.appCheckReview.productionPilotBlocker}**.\n\n${table(review.appCheckReview.inventory,['filePath','symbol','environmentCondition','enforcementMode','emulatorBehavior','productionBehavior','failureBehavior','fallbackBehavior','testCoverage','classification'])}`)
  docs.set('APP_CHECK_TARGET_DESIGN.md', `${title(review,'App Check Target Design')}${statusLine}${settings(review.appCheckTargetDesign)}\nProduction enforcement is mandatory; an explicit local Emulator bypass is the only permitted bypass design.`)
  docs.set('FIRESTORE_RULES_REVIEW.md', `${title(review,'Firestore Rules Review')}${statusLine}${table(review.firestoreRulesInventory,['resource','actorSelfRead','actorCrossUserRead','teamChiuStaffRead','productionRoleRead','researchRead','serverWrite','clientWrite','defaultDeny','evidence'])}`)
  docs.set('DIRECT_READ_POLICY.md', `${title(review,'Direct Read Policy')}${statusLine}${table(review.directReadPolicy,['policy','decision','scope','conditions'])}`)
  docs.set('CANONICAL_RULES_DESIGN.md', `${title(review,'Canonical Rules Design')}${statusLine}Production path placeholder: \`${review.canonicalRulesDesign.collectionPlaceholder}\`. No collection or Rules change is authorized.\n\n## Minimum Rules\n\n${bullets(review.canonicalRulesDesign.minimumRules)}\n\n## Recommendations\n\n${table(review.canonicalRulesDesign.recommendations,['candidate','benefit','privacyRisk','implementationComplexity','testRequirement','authorizationRequirement'])}`)
  docs.set('FEATURE_GATE_HARDENING.md', `${title(review,'Feature Gate Hardening')}${statusLine}${settings({serverOwned:review.featureGateHardening.serverOwned,clientMutable:review.featureGateHardening.clientMutable,default:review.featureGateHardening.default,privacySafeReasonCodesRequired:review.featureGateHardening.privacySafeReasonCodesRequired,implementationStatus:review.featureGateHardening.implementationStatus})}\n${table(review.featureGateHardening.failureMatrix,['condition','decision','reasonCode'])}\nClient activation: ${JSON.stringify(review.featureGateHardening.clientActivationChannels)}.`)
  docs.set('ENVIRONMENT_PROJECT_GUARD.md', `${title(review,'Environment and Project Guard')}${statusLine}${table(review.environmentProjectGuard,['environment','allowedProjectClass','canonicalWriteCandidateAllowed','readCandidateAllowed','appCheckRequirement','rulesRequirement','dataPolicy'])}\n## Collection boundary\n\n${settings(review.collectionBoundary)}`)
  docs.set('SERVER_WRITE_AUTHORITY.md', `${title(review,'Server Write Authority')}${statusLine}${settings(review.serverWriteAuthority)}`)
  docs.set('IDEMPOTENCY_HARDENING.md', `${title(review,'Idempotency Hardening')}${statusLine}${settings(review.idempotencyHardening)}\nNo retention period or retry window is inferred.`)
  docs.set('ROLLBACK_RUNBOOK.md', `${title(review,'Rollback Runbook')}${statusLine}${table(review.rollbackRunbook,['step','action','owner','evidence'])}\nAutomatic destructive rollback is prohibited.`)
  docs.set('RECONCILIATION_OPERATING_MODEL.md', `${title(review,'Reconciliation Operating Model')}${statusLine}${table(review.reconciliationOperatingModel,['stage','owner','input','allowedAction','prohibitedAction','evidence','escalation'])}`)
  docs.set('OBSERVABILITY_CONTRACT.md', `${title(review,'Observability Contract')}${statusLine}## Allowed metadata\n\n${bullets(review.observabilityContract.allowed)}\n\n## Prohibited data\n\n${bullets(review.observabilityContract.prohibited)}\n\n${settings({freeTextAllowed:review.observabilityContract.freeTextAllowed,unknownFieldBehavior:review.observabilityContract.unknownFieldBehavior,retention:review.observabilityContract.retention})}`)
  docs.set('ALERTING_AND_INCIDENT_RESPONSE.md', `${title(review,'Alerting and Incident Response')}${statusLine}${table(review.alerting,['eventClass','severityClass','operatorAction','automaticGateAction','productOwnerEscalation'])}\nQuantitative thresholds remain PRODUCT_OWNER_DECISION_REQUIRED.`)
  docs.set('THREAT_MODEL.md', buildThreatModel(review))
  docs.set('EMULATOR_HARDENING_MATRIX.md', `${title(review,'Emulator Hardening Matrix')}${statusLine}Execution status: **NOT RUN — DESIGN REVIEW ONLY**.\n\n${table(review.emulatorHardeningMatrix,['id','scenario','expected'])}`)
  docs.set('BROWSER_E2E_MATRIX.md', `${title(review,'Browser E2E Matrix')}${statusLine}Execution status: **NOT RUN — DESIGN REVIEW ONLY**.\n\n${table(review.browserE2EMatrix,['id','scenario','expected'])}`)
  docs.set('DEPLOYMENT_PREFLIGHT.md', `${title(review,'Deployment Preflight')}${statusLine}${review.deploymentPreflight.map(item=>`- [ ] ${item}`).join('\n')}\n\nIf any item is incomplete: **NO_DEPLOY**.`)
  docs.set('PILOT_ENTRY_CRITERIA.md', `${title(review,'Pilot Entry Criteria')}${statusLine}These are future criteria, not a current-state PASS assessment.\n\n${review.pilotEntryCriteria.map(item=>`- [ ] ${item}`).join('\n')}`)
  docs.set('PILOT_STOP_CRITERIA.md', `${title(review,'Pilot Stop Criteria')}${statusLine}${bullets(review.pilotStopCriteria)}\n\nDefault containment: Canonical gate OFF; Legacy authority preserved.`)
  docs.set('PILOT_ROLLBACK_CRITERIA.md', `${title(review,'Pilot Rollback Criteria')}${statusLine}${settings(review.pilotRollbackCriteria)}\nAutomatic data deletion is prohibited.`)
  docs.set('BODY_REGION_AND_SUPPORT_LIMITATIONS.md', `${title(review,'Body Region and Support Limitations')}${statusLine}${settings(review.bodyRegionAndSupport)}\nNeither capability enters a future Pilot automatically.`)
  docs.set('STEP-2G-LIMITATIONS.md', `${title(review,'Step 2G Limitations')}${statusLine}- Current App Check is PARTIAL and remains a Pilot blocker.\n- Current production deployment configuration was not accessed or verified.\n- Exact production project, retention, alert thresholds and participant count remain Product Owner decisions.\n- Rules, App Check, Runtime, Firebase configuration and feature gates were not changed.\n- Emulator and Browser E2E matrices were designed but not executed.\n- Production access, migration, backfill, deployment, push, PR and merge remain prohibited.\n`)
  const outputs = new Map([[artifactPath, `${JSON.stringify(review,null,2)}\n`]])
  for (const [name,content] of docs) outputs.set(path.join(documentRoot,name),content)
  return outputs
}

async function mismatches(outputs) {
  const bad=[]
  for (const [target,expected] of outputs) {
    let actual
    try { actual=await readFile(target,'utf8') } catch { bad.push(path.relative(root,target).replaceAll(path.sep,'/')); continue }
    if (actual!==expected) bad.push(path.relative(root,target).replaceAll(path.sep,'/'))
  }
  return bad
}

const outputs = await buildOutputs()
if (checkOnly) {
  const bad=await mismatches(outputs)
  if (bad.length) { bad.forEach(item=>console.error(`DRIFT: ${item}`)); process.exitCode=1 }
  else console.log(`APPHR report drift PASS (${outputs.size} files)`)
} else {
  for (const [target,content] of outputs) { await mkdir(path.dirname(target),{recursive:true}); await writeFile(target,content) }
  console.log(`APPHR deterministic report generated (${outputs.size} files)`)
}
