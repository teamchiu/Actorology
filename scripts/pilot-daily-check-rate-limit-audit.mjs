// Reproducible local scope pins against the saved pre-correction cold-offline snapshot.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const base = JSON.parse(await readFile('artifacts/actor-cold-offline/local-hash-audit.json', 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex').toUpperCase();
const route = 'functions/src/routes/me.ts';
const pins = [];
for (const pin of base.files) {
  const path = pin.path.replaceAll('\\', '/');
  const current = await readFile(path);
  const after = hash(current);
  let restoredHash;
  if (path === route) {
    const text = current.toString('utf8');
    const restored = text.replace(/^import \{ dailyCheckRateLimitMode \} from '\.\.\/dailyCheckRateLimitMode';\r?\n/m, '')
      .replace(/    if \(dailyCheckRateLimitMode\(\) === 'LEGACY_TRANSACTIONAL'\) \{\r?\n      await assertRateLimit\('daily_check_actor', actorId, DAILY_CHECK_RATE_LIMIT\);\r?\n    \}/,
        "    await assertRateLimit('daily_check_actor', actorId, DAILY_CHECK_RATE_LIMIT);");
    restoredHash = hash(restored);
  }
  pins.push({ path, before: pin.after, after, authorizedChange: path === route,
    matches: path === route ? restoredHash === pin.after : after === pin.after,
    ...(restoredHash ? { inverseNarrowPatchHash: restoredHash } : {}) });
}
const envCurrent = hash(await readFile('.env.example'));
const status = pins.every(pin => pin.matches) && envCurrent === base.envExample.hash ? 'PASS' : 'BLOCKED';
const out = 'artifacts/pilot-daily-check-rate-limit-correction'; await mkdir(out, { recursive: true });
const result = { status, reference: 'saved cold-offline final after-pins (pre-limiter-correction)',
  checkedFiles: pins.length, authorizedExistingChange: route, pins,
  envExample: { current: envCurrent, baseline: base.envExample, matches: envCurrent === base.envExample.hash },
  head: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  stagedPaths: execFileSync('git', ['diff', '--cached', '--name-only'], { encoding: 'utf8' }).trim() };
await writeFile(`${out}/protected-hash-audit.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ status, checkedFiles: pins.length, mismatches: pins.filter(p => !p.matches).map(p => p.path), env: result.envExample }));
if (status !== 'PASS') process.exitCode = 1;
