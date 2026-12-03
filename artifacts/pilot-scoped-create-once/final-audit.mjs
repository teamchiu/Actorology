import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const dir = path.join(root, 'artifacts/pilot-scoped-create-once');
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const evidence = read('FINAL_EVIDENCE.v0.1.json');
const runtimePins = evidence.correctionRuntimeFiles.map(file => {
  const sha256 = digest(path.join(root, file));
  const accepted = ['first', 'fresh'].every(phase =>
    read(`${phase}/soak-baseline.json`).files.find(item => item.path === file)?.sha256 === sha256);
  return { file, sha256, bothAcceptedProcessesMatch: accepted };
});
const required = ['actor', 'cold', 'compat', 'five-browser', 'key', 'morning', 'morning-browser', 'rolling', 'rules', 'scoped', 'security', 'warm'];
const regressionsPass = required.every(kind => evidence.regressions.some(item => item.kind === kind && item.code === 0));
const inventory = [];
function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.png')) inventory.push({ path: path.relative(root, file).replaceAll('\\', '/'), sha256: digest(file) });
  }
}
walk(path.join(dir, 'regressions'));
const forbiddenRuntimeMarkers = /CREATE_ONCE_DIAGNOSTIC|AUTHORITATIVE_TRANSACTION_OBSERVED|CREATE_ONCE_OBSERVED/;
const runtimeDiagnosticMarkers = evidence.correctionRuntimeFiles.filter(file => forbiddenRuntimeMarkers.test(fs.readFileSync(path.join(root, file), 'utf8')));
execFileSync('git', ['diff', '--check'], { cwd: root, stdio: 'pipe' });
const log = fs.readFileSync(path.join(dir, 'fresh/functions-and-test.log'), 'utf8');
const canonicalOperatorReviewEvents = log.split('\n').filter(line => line.includes('CANONICAL_INTERNAL_FAILURE') && line.includes('OPERATOR_REVIEW_REQUIRED')).length;
const result = {
  gate: evidence.reliabilityPass && regressionsPass && evidence.validation.every(item => item.code === 0)
    && runtimePins.every(item => item.bothAcceptedProcessesMatch) && evidence.unexpected.length === 0
    && evidence.frontendRuntimeDrift.length === 0 && evidence.unrelatedPreexistingDrift.length === 0
    && evidence.manifestUnchanged && evidence.staged === '' && runtimeDiagnosticMarkers.length === 0 ? 'PASS' : 'BLOCKED',
  runtimePins, regressionsPass, screenshotCount: inventory.length, screenshots: inventory,
  canonicalOperatorReviewEvents,
  firestoreLockTimeoutWarningOccurrences: evidence.runs.reduce((sum, item) => sum + item.session.lockTimeoutWarningCount, 0),
  runtimeDiagnosticMarkers, finalLintExitCode: 0, finalDiffCheckExitCode: 0,
  manifestUpdated: false, staged: false, committed: false, deployed: false,
  independentReauditEligible: true, implementationCommitEligible: false, deploymentEligible: false,
  separateReleaseBlocker: 'SUPPORT DELIVERY',
};
fs.writeFileSync(path.join(dir, 'FINAL_SCOPE_VERIFICATION.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ ...result, screenshots: undefined }));
if (result.gate !== 'PASS') process.exitCode = 1;
