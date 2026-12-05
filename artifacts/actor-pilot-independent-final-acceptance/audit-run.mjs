// Audit-only evidence capture. Never edits implementation/tests or selects a cloud project.
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
const root = process.cwd();
const out = path.join(root, 'artifacts/actor-pilot-independent-final-acceptance');
const git = args => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { encoding: 'utf8' }).trim();
const hash = data => createHash('sha256').update(data).digest('hex');
const action = process.argv[2]; await mkdir(out, { recursive: true });
if (action === 'baseline') {
  const paths = [...new Set(git(['ls-files', '--cached', '--others', '--exclude-standard']).split('\n'))]
    .filter(p => p && !p.startsWith('artifacts/actor-pilot-independent-final-acceptance/') && !p.startsWith('docs/actorlogy/actor-pilot-independent-final-acceptance/')).sort();
  const files = [];
  for (const p of paths) { try { files.push({ path: p, sha256: hash(await readFile(p)) }); } catch (e) { if (e.code !== 'ENOENT') throw e; files.push({ path: p, sha256: null }); } }
  const manifest = JSON.parse(await readFile('docs/actorlogy/spec-manifest.json', 'utf8'));
  const mismatches = [], missing = [];
  for (const entry of manifest.document_registry) {
    try { const current = hash(await readFile(entry.path)); if (current !== entry.sha256.toLowerCase()) mismatches.push({ path: entry.path, registered: entry.sha256, current }); }
    catch (e) { if (e.code !== 'ENOENT') throw e; missing.push(entry.path); }
  }
  const result = { branch: git(['branch', '--show-current']), head: git(['rev-parse', 'HEAD']), staged: git(['diff', '--cached', '--name-only']),
    status: git(['status', '--short', '--untracked-files=all']), diffNameStatus: git(['diff', '--name-status']), diffStat: git(['diff', '--stat']),
    manifest: { entries: manifest.document_registry.length, missing, mismatches, implementationAllowlist: manifest.implementation_allowlist }, files };
  await writeFile(path.join(out, 'baseline.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ files: files.length, branch: result.branch, head: result.head, staged: result.staged, manifest: result.manifest }));
} else if (action === 'verify') {
  const baseline = JSON.parse(await readFile(path.join(out, 'baseline.json'), 'utf8'));
  const drift = [];
  for (const entry of baseline.files) { try { if (hash(await readFile(entry.path)) !== entry.sha256) drift.push(entry.path); } catch { drift.push(entry.path); } }
  const result = { drift, staged: git(['diff', '--cached', '--name-only']), head: git(['rev-parse', 'HEAD']), baselineFiles: baseline.files.length };
  await writeFile(path.join(out, 'audit-drift.json'), JSON.stringify(result, null, 2)); console.log(JSON.stringify(result));
  if (drift.length || result.staged || result.head !== baseline.head) process.exitCode = 1;
} else {
  const temp = await mkdtemp(path.join(tmpdir(), 'actorology-independent-audit-'));
  const pilot = action === 'stress';
  const source = pilot ? 'scripts/pilot-daily-check-rate-limit-run.mjs' : 'scripts/pilot-daily-check-rate-limit-regression.mjs';
  let text = await readFile(source, 'utf8');
  text = text.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');", `const root = ${JSON.stringify(root)};`)
    .replaceAll('artifacts/pilot-daily-check-rate-limit-correction/', 'artifacts/actor-pilot-independent-final-acceptance/')
    .replaceAll("'artifacts/pilot-daily-check-rate-limit-correction'", JSON.stringify(out));
  const wrapper = path.join(temp, 'output-relocated-runner.mjs'); await writeFile(wrapper, text);
  const child = spawn(process.execPath, [wrapper, pilot ? process.argv[3] ?? 'SCOPED_DC2' : action], { cwd: root, stdio: 'inherit' });
  process.exitCode = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
}
