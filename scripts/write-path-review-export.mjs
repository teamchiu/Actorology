import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bullets, loadReviewSources, notice, root, table, validateReview } from './write-path-review-lib.mjs'

const checkOnly = process.argv.includes('--check')
const title = name => `# ${name}\n\n${notice}`
const yesNo = value => value ? 'YES' : 'NO'

export async function buildOutputs() {
  const sources = await loadReviewSources()
  const { review } = sources
  const errors = await validateReview(sources)
  if (errors.length) throw new Error(errors.join('\n'))
  const docs = new Map()
  docs.set('IMPLEMENTATION_REVIEW_OVERVIEW.md', `${title('Implementation Review Overview')}AWPIR-001 ${review.metadata.reviewVersion} is a repository-grounded authorization review. It grants no implementation authority. Baseline: \`${review.metadata.baselineCommit}\`; branch: \`${review.metadata.branch}\`.\n\n## Decision\n\n${review.finalGate.result}\n\n${review.finalGate.eligibility}\n\nPRODUCTION WRITE AUTHORIZATION = ${review.finalGate.productionWriteAuthorization}\n\nMIGRATION AUTHORIZATION = ${review.finalGate.migrationAuthorization}\n`)
  docs.set('EXISTING_WRITE_PATH.md', `${title('Existing Write Path')}## Inventory\n\n${table(review.existingWritePath,['order','stage','filePath','symbol','responsibility','inputType','outputType','authority','sideEffect','testCoverage'])}\n## Exact entry point\n\n${table(Object.entries(review.exactEntryPoint).map(([item,value])=>({item,value})),['item','value'])}`)
  docs.set('SECURITY_BOUNDARY_INVENTORY.md', `${title('Security Boundary Inventory')}${table(review.securityBoundaries,['boundary','status','evidence'])}`)
  docs.set('IDEMPOTENCY_GAP_ANALYSIS.md', `${title('Idempotency Gap Analysis')}## Existing runtime\n\n${table(review.idempotencyInventory,['element','status','evidence'])}\n## Canonical five-element gap\n\n${table(review.canonicalIdempotencyGap,['element','status','gap'])}`)
  docs.set('PROPOSED_IMPLEMENTATION_ARCHITECTURE.md', `${title('Proposed Implementation Architecture')}## Logical flow\n\n\`\`\`mermaid\nflowchart LR\n  A["Existing Client"] --> B["Existing Endpoint"]\n  B --> C["Server Authority Gate"]\n  C --> D["Canonical Validation"]\n  D --> E["Idempotency Gate"]\n  E --> F["Canonical Write Coordinator"]\n  F --> G["Emulator Canonical Store"]\n\`\`\`\n\n${review.proposedArchitecture.decision}\n\n- Legacy write removed: ${yesNo(review.proposedArchitecture.legacyWriteRemoved)}\n- Production canonical store enabled: ${yesNo(review.proposedArchitecture.productionCanonicalStoreEnabled)}\n- Implementation performed: ${yesNo(review.proposedArchitecture.implementationPerformed)}\n`)
  docs.set('FEATURE_GATE_DESIGN.md', `${title('Feature Gate Design')}${table(review.featureGates,['name','default','serverBoundary','clientMutable'])}\nClient payload values never control these gates. A future implementation must also hard-refuse any non-emulator project.\n`)
  docs.set('IMPLEMENTATION_FILE_MATRIX.md', `${title('Implementation File Matrix')}${table(review.implementationFileMatrix,['classification','filePath','symbol','changePurpose','changeType','riskLevel','requiresRulesChange','requiresEmulatorTest','requiresE2E','rollbackImpact'])}`)
  docs.set('FUNCTIONS_SCOPE.md', `${title('Functions Scope')}## ADR: ${review.functionsScope.decision}\n\n${review.functionsScope.adr}\n\n${table(Object.entries(review.functionsScope).filter(([key])=>key!=='decision'&&key!=='adr').map(([item,value])=>({item,value})),['item','value'])}`)
  docs.set('FIRESTORE_CANDIDATE_DESIGN.md', `${title('Firestore Candidate Design')}${table(Object.entries(review.firestoreCandidateDesign).map(([item,value])=>({item,value})),['item','value'])}`)
  docs.set('RULES_IMPACT_REVIEW.md', `${title('Rules Impact Review')}Decision: **${review.rulesImpact.decision}**. Rules changed in this review: **${yesNo(review.rulesImpact.changedInThisReview)}**.\n\n## Minimum future requirements\n\n${bullets(review.rulesImpact.minimumFutureRequirements)}\n`)
  docs.set('EMULATOR_TEST_PLAN.md', `${title('Emulator Test Plan')}Status: **NOT RUN**. These synthetic-only tests require a separate implementation authorization.\n\n${table(review.emulatorTestPlan,['id','scenario','expected'])}`)
  docs.set('E2E_TEST_PLAN.md', `${title('E2E Test Plan')}Status: **NOT RUN**. Browser E2E is prohibited during this review.\n\n${table(review.e2eTestPlan,['id','scenario','expected'])}`)
  docs.set('ROLLBACK_RECONCILIATION_PLAN.md', `${title('Rollback and Reconciliation Plan')}Operator-reviewed only: **${yesNo(review.rollbackReconciliation.operatorReviewedOnly)}**. Automatic destructive rollback: **${yesNo(review.rollbackReconciliation.automaticDestructiveRollback)}**.\n\n## Forbidden actions\n\n${bullets(review.rollbackReconciliation.forbiddenActions)}\n\n## Candidate locations\n\n${bullets(review.rollbackReconciliation.candidateFiles)}\n\n## States\n\n${bullets(review.rollbackReconciliation.states)}\n\n## Procedure\n\n${review.rollbackReconciliation.procedure}\n`)
  docs.set('BODY_REGION_IMPLEMENTATION_GATE.md', `${title('Body Region Implementation Gate')}Approved region codes: **${review.bodyRegionGate.approvedRegionCodeCount}**. \`${review.bodyRegionGate.blockedQuestionId}\` ANSWERED write: **${yesNo(review.bodyRegionGate.bodyRegionAnsweredWrite)}** (${review.bodyRegionGate.answeredDisposition}). Other 10 canonical questions blocked by this gate: **${yesNo(review.bodyRegionGate.otherCanonicalQuestionImplementationBlocked)}**.\n\n${review.bodyRegionGate.reason}\n`)
  docs.set('SUPPORT_IMPLEMENTATION_DECISION.md', `${title('Support Implementation Decision')}Decision: **${review.supportImplementationDecision.decision}**.\n\n${review.supportImplementationDecision.reason}\n\n${table(Object.entries(review.supportImplementationDecision).filter(([key])=>!['decision','reason'].includes(key)).map(([factor,finding])=>({factor,finding})),['factor','finding'])}`)
  docs.set('IMPLEMENTATION_ALLOWLIST_CANDIDATE.md', `${title('Implementation Allowlist Candidate')}This is a candidate for a future Product Owner approval. It does not alter the production manifest allowlist.\n\n${Object.entries(review.implementationAllowlistCandidate).map(([key,value])=>`## ${key}\n\n${Array.isArray(value)?bullets(value):typeof value==='object'?table(Object.entries(value).map(([name,setting])=>({name,setting})),['name','setting']):String(value)}\n`).join('\n')}`)
  docs.set('THREAT_REVIEW.md', `${title('Threat Review')}## Scope and assumptions\n\n${review.threatModel.scope}\n\n${bullets(review.threatModel.assumptions)}\n\n## Trust boundaries\n\n\`\`\`mermaid\nflowchart LR\n  U["Untrusted Browser"] --> H["HTTPS / Auth / App Check"]\n  H --> A["Server Authority Gate"]\n  A --> V["ACRDC Validator"]\n  V --> I["Idempotency Transaction"]\n  I --> S["Emulator-only Store"]\n  S --> R["Minimal Response"]\n\`\`\`\n\n## Assets\n\n${bullets(review.threatModel.assets)}\n\n## Prioritized risks\n\n${table(review.threatModel.priorityRisks,['priority','risk','likelihood','impact','requiredControl'])}\n## Scenarios\n\n${table(review.threatScenarios,['threatId','attackSurface','expectedDefense','currentDefense','implementationRequirement','testRequirement'])}\n## Risk summary\n\n${review.threatModel.riskSummary}\n`)
  docs.set('IMPLEMENTATION_PRECONDITIONS.md', `${title('Implementation Preconditions')}${bullets(review.implementationPreconditions)}\n`)
  docs.set('STEP-2E-LIMITATIONS.md', `${title('Step 2E Limitations')}${bullets(review.limitations)}\n`)
  const outputs = new Map()
  outputs.set(path.join(root,'artifacts','write-path-implementation-review','write-path-implementation-review.awpir-0.1-draft.json'),`${JSON.stringify(review,null,2)}\n`)
  for (const [name, content] of docs) outputs.set(path.join(root,'docs','actorlogy','write-path-implementation-review',name),content)
  return outputs
}

export async function mismatches(outputs) {
  const bad=[]
  for (const [target, expected] of outputs) {
    let actual
    try { actual=await readFile(target,'utf8') } catch { bad.push(path.relative(root,target).replaceAll(path.sep,'/')); continue }
    if (actual!==expected) bad.push(path.relative(root,target).replaceAll(path.sep,'/'))
  }
  return bad
}

async function main() {
  const outputs=await buildOutputs()
  if(checkOnly){const bad=await mismatches(outputs);if(bad.length){bad.forEach(item=>console.error(`DRIFT: ${item}`));process.exitCode=1;return}console.log(`Write review drift PASS (${outputs.size} files)`);return}
  for(const [target,content] of outputs){await mkdir(path.dirname(target),{recursive:true});await writeFile(target,content)}
  console.log(`Write review outputs exported (${outputs.size} files)`)
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main()
