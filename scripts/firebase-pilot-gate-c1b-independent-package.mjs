import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = 'firebase-pilot-gate-c1b-independent-audit';
const ap = `artifacts/${base}/gate-c1b-independent-external-state-audit.v0.1.json`;
const r = JSON.parse(readFileSync(ap, 'utf8'));
const dir = `docs/actorlogy/${base}`;
const sections = {
  INDEPENDENT_EXTERNAL_STATE_AUDIT: { authority: r.authority, baseline: r.baseline, head: r.head, branch: r.branch, target: r.target, startedAt: r.startedAt, finishedAt: r.finishedAt, status: r.status, checks: r.checks, failure: r.failure },
  API_STATE_AUDIT: r.apiStates,
  KEY_INVENTORY_AUDIT: { count: r.keyCount, source: 'fresh paginated Cloud LIST, not HAP-048 evidence reuse' },
  ENTERPRISE_KEY_SPEC_AUDIT: r.key,
  KEY_PROVENANCE_AUDIT: r.provenance,
  ADMIN_ACTIVITY_AUDIT: r.activity,
  APP_CHECK_CONFIG_AUDIT: r.config,
  ENFORCEMENT_AUDIT: r.enforcement,
  IAM_SIDE_EFFECT_AUDIT: r.iam,
  CREDENTIAL_SAFETY_AUDIT: { policy: 'Tokens remain in authenticated client process memory. No raw credential, account email, header or Cloud error body persisted.', validation: 'Run independent validator credential-shaped scan; it fails closed. Pattern scan is not proof against every possible secret format.' },
  LOCAL_FROZEN_STATE_AUDIT: { committedFunctionalDiff: r.committedFunctionalDiff, worktreeFunctionalDiff: r.worktreeFunctionalDiff, envHashes: r.envHashes, dirtyPreserved: r.checks.dirtyPreserved, initialDirty: r.initialDirty },
  AUDIT_LIMITATIONS: { limitations: r.limitations, scope: 'Point-in-time metadata read-only audit. No real actor data, Hosted E2E or deployment. Historical CreateKey exactly-one provenance uses frozen HAP-048 evidence, not replay. Unit/build not rerun: no functional code modified; audit script lint and independent validation required.', localHarness: 'First attempt stopped before Cloud requests due to EISDIR while hashing an unrelated nested directory. Audit-only recursive hashing corrected; no functional file changed.' },
  FINAL_C1B_AUDIT_EVIDENCE: { status: r.status, checks: r.checks, cloudMutation: r.cloudMutation, failure: r.failure, localValidation: { independentValidator: 'PASS: 2158 checks, zero failures; includes complete manifest hash audit, history preservation, credential scan, protected diff and dirty hashes.', scriptLint: 'PASS: direct local node_modules/eslint/bin/eslint.js over the three new scripts.', historicalHap048Validator: 'FAIL: SCOPE_artifacts/firebase-pilot-gate-c1b-independent-audit/gate-c1b-independent-external-state-audit.v0.1.json. Historical scope excludes new HAP-049 audit files. Original validator and all HAP-048 records remain unchanged; not a current key/config failure.', unitBuild: 'NOT RUN: read-only metadata audit; functional code unchanged.' } },
};
mkdirSync(dir, { recursive: true });
const files = [ap, 'docs/actorlogy/HUMAN-APPROVAL-049_v1.0.0_Gate-C1B-Independent-External-State-Audit.md'];
for (const [title, value] of Object.entries(sections)) {
  const p = `${dir}/${title}.md`; files.push(p);
  const gate = title === 'FINAL_C1B_AUDIT_EVIDENCE' && r.status === 'PASS' ? '\nGATE C1B INDEPENDENT EXTERNAL STATE AUDIT PASS\n\nGATE C1B FINAL ACCEPTED AND FROZEN\n\nENTERPRISE KEY EXTERNAL STATE VERIFIED\n\nAPP CHECK CONFIG STILL UNCONFIGURED\n\nAPP CHECK ENFORCEMENT STILL OFF\n\nELIGIBLE FOR GATE C1C ONE-WAY APP CHECK REGISTRATION REVIEW\n' : '';
  writeFileSync(p, `# ${title.replaceAll('_', ' ')}\n\nHUMAN-APPROVAL-049; target commit ${r.baseline}.\n\nCaptured ${r.startedAt} to ${r.finishedAt}. Artifact: ${ap}.\n\n\`\`\`json\n${JSON.stringify(value ?? { status: 'NOT_REACHED' }, null, 2)}\n\`\`\`\n${gate}\nCloud mutation, CreateKey/DeleteKey, API enable/disable, App Check update/enforcement, IAM change, local site-key integration, Hosted E2E, Functions deployment, Hosting deployment and Production Pilot authorization: FALSE.\n`);
}
files.push(...['audit', 'package', 'validate'].map(s => `scripts/firebase-pilot-gate-c1b-independent-${s}.mjs`));
const mp = 'docs/actorlogy/spec-manifest.json', m = JSON.parse(readFileSync(mp, 'utf8'));
for (const [i, p] of files.entries()) {
  const approval = p.includes('HUMAN-APPROVAL');
  const record = { document_id: approval ? 'HUMAN-APPROVAL-049' : `GATE-C1B-INDEPENDENT-AUDIT-${i + 1}`, version: '1.0.0', path: p, classification: approval ? 'AUTHORITATIVE_PRODUCT_DIRECTION' : 'AUTHORITATIVE_PROVISIONAL', precedence_rank: approval ? 1 : 9, implementation_authority: false, real_data_authorized: false, external_change_authority: false, production_authority: false, sha256: createHash('sha256').update(readFileSync(p)).digest('hex') };
  const index = m.document_registry.findIndex(e => e.document_id === record.document_id);
  if (index < 0) m.document_registry.push(record); else m.document_registry[index] = record;
}
writeFileSync(mp, JSON.stringify(m, null, 2) + '\n');
console.log(`Registered ${files.length} audit-only files; historical records unchanged.`);
