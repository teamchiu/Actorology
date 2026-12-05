import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { bullets, docsDirectory, document, expectedDocs, loadDiscovery, relativePath, table } from './firebase-pilot-gate-a-lib.mjs'

const discovery = await loadDiscovery()
const check = process.argv.includes('--check')
const docs = new Map()
const authRows = Object.entries(discovery.authorization).map(([authority,value]) => ({ authority, value }))
const zeroRows = Object.entries(discovery.zeroMutationProof).map(([operation,count]) => ({ operation, count }))

docs.set('GATE-A1-CLOUD-IDENTITY-DISCOVERY.md', document(discovery, 'Gate A1 Cloud Identity Discovery', `## Authorization Gate

${table(authRows, ['authority','value'])}
## Branch and Baseline

- Branch: \`${discovery.branch}\`
- Baseline: \`${discovery.baseline}\`
- Mode: **${discovery.mode}**

## Tool and Discovery Result

| Area | State | Evidence |
| --- | --- | --- |
| gcloud | ${discovery.tools.gcloud.availability} | no installation performed |
| Firebase CLI | ${discovery.tools.firebase.version} | repository-local existing CLI |
| Active Google account | ${discovery.accounts.activeGoogleAccount.status} | gcloud missing |
| Firebase login | ${discovery.accounts.firebaseLoginAccount.status} | ${discovery.accounts.firebaseLoginAccount.email} |
| Organization | ${discovery.organizationDiscovery.classification} | gcloud missing |
| Billing | ${discovery.billingDiscovery.classification} | gcloud missing |
| Candidate visibility | ${discovery.candidateProject.firebaseVisibleListStatus} | Firebase visible-project list only |
| Global ID availability | ${discovery.candidateProject.globalAvailability} | authoritative check deferred to Gate A2 creation |

## Final Gate

- Result: **${discovery.finalGate.result}**
- Gate A2: **${discovery.finalGate.gateA2Eligibility}**

${bullets(discovery.finalGate.blockers)}`))

docs.set('PROJECT_IDENTITY_DECISION.md', document(discovery, 'Pilot Project Identity Decision', `${table(Object.entries(discovery.productOwnerDecision).map(([field,value]) => ({ field,value })), ['field','value'])}
The exact Project ID is a Product Owner decision. No alternate ID was generated, selected, or guessed. If creation later reports a conflict, the required action is **STOP / PRODUCT_OWNER_NEW_ID_DECISION_REQUIRED**.`))

docs.set('ORGANIZATION_DISCOVERY.md', document(discovery, 'Organization Discovery', `- Command: \`${discovery.organizationDiscovery.command}\`
- Execution: **${discovery.organizationDiscovery.execution}**
- Classification: **${discovery.organizationDiscovery.classification}**
- Visible organization count: **${discovery.organizationDiscovery.organizations.length}**

The empty list is not evidence that no organization exists. Because gcloud is missing, organization visibility remains unresolved and no organization was selected.`))

docs.set('BILLING_DISCOVERY.md', document(discovery, 'Billing Account Discovery', `- Command: \`${discovery.billingDiscovery.command}\`
- Execution: **${discovery.billingDiscovery.execution}**
- Classification: **${discovery.billingDiscovery.classification}**
- Accessible account count established: **${discovery.billingDiscovery.accounts.length}**
- Billing links performed: **${discovery.billingDiscovery.billingLinkCount}**

No account ID, display name, open state, payment instrument, or billing link could be established without gcloud. No billing account was selected or linked.`))

docs.set('CREATION_PRINCIPAL_DISCOVERY.md', document(discovery, 'Creation Principal Discovery', `${table([
  { source:'gcloud active account', email:discovery.accounts.activeGoogleAccount.email, status:discovery.accounts.activeGoogleAccount.status },
  { source:'gcloud configured account', email:discovery.accounts.configuredGoogleAccount.email, status:discovery.accounts.configuredGoogleAccount.status },
  { source:'Firebase CLI login', email:discovery.accounts.firebaseLoginAccount.email, status:discovery.accounts.firebaseLoginAccount.status },
], ['source','email','status'])}
## Candidate

${table(Object.entries(discovery.creationPrincipalCandidate).map(([field,value]) => ({ field,value })), ['field','value'])}
The Firebase-authenticated account is recorded only as **CREATION_PRINCIPAL_CANDIDATE**. Active gcloud account and project-creator permission remain unverified and were not inferred.`))

docs.set('PROJECT_ID_AVAILABILITY_STATUS.md', document(discovery, 'Candidate Project ID Availability Status', `## Candidate

${table(Object.entries(discovery.candidateProject).map(([field,value]) => ({ field,value })), ['field','value'])}
## Firebase-visible Projects

${table(discovery.accessibleProjects.firebaseProjects, ['displayName','projectId','projectNumber','resourceLocationId','localCurrentAlias','pilotAuthority'])}
The existing \`team-chiu-os\` project remains non-authoritative for Pilot. Absence of \`actorlogy-pilot-kr-01\` from this accessible Firebase list is not global availability evidence. The candidate remains **UNVERIFIED** until an authorized Gate A2 creation operation.`))

docs.set('GATE-A1-ZERO-MUTATION-EVIDENCE.md', document(discovery, 'Gate A1 Zero Mutation Evidence', `${table(zeroRows, ['operation','count'])}
Only version, login identity, and visible-project list reads were completed. No project, billing, IAM, Firebase resource, App Check, Hosting, Functions, Firestore, or Production-data mutation was performed.`))

docs.set('GATE-A1-LIMITATIONS.md', document(discovery, 'Gate A1 Limitations', `## Missing Tool Boundary

- gcloud: **${discovery.tools.gcloud.availability}**
- Active Google account: **${discovery.accounts.activeGoogleAccount.status}**
- Organization: **${discovery.organizationDiscovery.classification}**
- Billing: **${discovery.billingDiscovery.classification}**
- Candidate describe: **${discovery.candidateProject.gcloudDescribeStatus}**

## Credential Safety Incident

The Firebase CLI JSON login command unexpectedly emitted a credential object to tool stdout. No credential value was copied into this repository, artifact, or report. Remediation performed in this task: **${discovery.credentialSafety.remediationPerformed}**.

Required before Gate A2 eligibility: ${discovery.credentialSafety.requiredRemediation}.

This task did not install gcloud, revoke credentials, log out, create/select a project, link billing, change IAM, configure Firebase/App Check, deploy, or access Production data.`))

if (docs.size !== expectedDocs.length || expectedDocs.some(name => !docs.has(name))) throw new Error('EXPECTED_DOCUMENT_SET_MISMATCH')

async function emit(name, content) {
  const target = relativePath(...docsDirectory.split('/'), name)
  const normalized = content.endsWith('\n') ? content : `${content}\n`
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => null)
    if (current?.replaceAll('\r\n','\n') !== normalized.replaceAll('\r\n','\n')) throw new Error(`DRIFT:${name}`)
    return
  }
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, normalized, 'utf8')
}

for (const [name, content] of docs) await emit(name, content)
console.log(check ? `Gate A1 report drift PASS (${docs.size} files)` : `Gate A1 reports generated (${docs.size} files)`)
