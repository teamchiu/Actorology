import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const args = process.argv.slice(2);
const dist = args.find(arg => !arg.startsWith('--')) ?? 'dist';
const manifestFile = readFileSync(join(dist, '.vite', 'manifest.json'));
const manifest = JSON.parse(manifestFile.toString());
const entry = Object.keys(manifest).find(key => manifest[key].isEntry && key === 'index.html');
if (!entry) throw new Error('Built HTML entry not found.');
const routes = {
  '/me/today': 'src/routes/me/flow.tsx',
  '/me/checkin': 'src/features/checkin/CheckinWizard.tsx',
};

console.log('Build', createHash('sha256').update(manifestFile).digest('hex').slice(0, 16));
for (const [route, page] of Object.entries(routes)) {
  const seen = new Set();
  const assets = new Set();
  const add = key => {
    if (seen.has(key)) return;
    seen.add(key);
    if (/(^|\/)(routes\/(staff|admin)|AdminTopNav)(\/|\.|$)/.test(key)) throw new Error(`Unexpected operations chunk: ${key}`);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Missing manifest key: ${key}`);
    if (chunk.file.endsWith('.js')) assets.add(chunk.file);
    for (const file of chunk.css ?? []) assets.add(file);
    for (const dependency of chunk.imports ?? []) add(dependency);
  };
  add(entry);
  add(page);
  const registration = Object.keys(manifest).find(key => key.includes('/workbox-window.prod.'));
  if (registration) add(registration);
  const totals = { js: 0, css: 0 };
  console.log(route);
  for (const file of [...assets].sort()) {
    const ext = file.endsWith('.css') ? 'css' : 'js';
    const bytes = gzipSync(readFileSync(join(dist, file))).length;
    totals[ext] += bytes;
    console.log(`  ${file} ${bytes} bytes gzip`);
  }
  for (const [ext, limit] of Object.entries({ js: 180000, css: 25000 })) {
    const pass = totals[ext] > 0 && totals[ext] <= limit;
    console.log(`  ${ext}: ${totals[ext]} / ${limit} bytes gzip ${pass ? 'PASS' : 'FAIL'}`);
    if (!pass) process.exitCode = 1;
  }
}

if (args.includes('--perf-only') && !process.exitCode) {
  if (dist !== 'dist') throw new Error('Browser performance measurement uses the default dist directory.');
  if (!existsSync(join(dist, 'sw.js'))) throw new Error('Run npm run build to generate the service worker before browser measurement.');
  await import('./protocol-browser-acceptance.mjs');
}
