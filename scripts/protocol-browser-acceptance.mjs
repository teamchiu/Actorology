import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const dist = resolve('dist');
const files = await readdir(resolve(dist, 'assets'));
const manifest = JSON.parse(await readFile(resolve(dist, '.vite', 'manifest.json'), 'utf8'));
const operationsAssets = new Set(Object.entries(manifest).flatMap(([key, value]) =>
  /^src\/(?:routes\/(?:staff|admin)\/|components\/ui\/AdminTopNav\.tsx)/.test(key) ? [value.file] : []));
const uid = 'protocol-browser-synthetic';
const productionId = 'protocol-browser-production';
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const authKey = (await Promise.all(files.filter(file => file.endsWith('.js')).map(file => readFile(resolve(dist, 'assets', file), 'utf8'))))
  .map(source => source.match(/apiKey:["'`]([^"'`]+)["'`],authDomain:["'`]/)?.[1])
  .find(Boolean);
assert(authKey, 'Built Firebase configuration is missing');
const token = ['{}', JSON.stringify({ sub: uid, user_id: uid, iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 3600, firebase: { sign_in_provider: 'password' } }), '{}']
  .map(value => Buffer.from(value).toString('base64url')).join('.');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let workerRevision = 0;
let upgrade = false;
let revoked = false;
let dailyRequests = 0;
let holdDaily;
let onDaily;
let recordSubmitted = false;

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/__protocol-fixture') {
    return res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }).end('<!doctype html><title>Local fixture</title>');
  }
  const requestPath = extname(pathname) ? pathname : '/index.html';
  const path = resolve(dist, `.${requestPath}`);
  if (!path.startsWith(dist + sep)) return res.writeHead(404).end();
  try {
    const body = await readFile(path);
    const served = pathname === '/sw.js' ? Buffer.concat([body, Buffer.from(`\n/* Local worker revision ${workerRevision} */\n`)]) : body;
    const gzip = /\.(html|css|js)$/.test(path) && req.headers['accept-encoding']?.includes('gzip');
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store',
      ...(gzip ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : {}) });
    res.end(gzip ? gzipSync(served) : served);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: process.env.PROTOCOL_CHROMIUM_CHANNEL || 'chrome', headless: true });

async function context(lang, serviceWorkers = 'block') {
  const ctx = await browser.newContext({ serviceWorkers, viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(12000);
  ctx.setDefaultNavigationTimeout(15000);
  await ctx.addInitScript(({ authKey, uid, token, lang }) => {
    if (localStorage.getItem('protocol-fixture-seeded')) return;
    localStorage.setItem('protocol-fixture-seeded', '1');
    localStorage.setItem('actorology-settings', JSON.stringify({ state: { lang, theme: 'dark' }, version: 0 }));
    localStorage.setItem(`firebase:authUser:${authKey}:[DEFAULT]`, JSON.stringify({ uid, apiKey: authKey, appName: '[DEFAULT]',
      email: 'synthetic@actorology.invalid', emailVerified: true, isAnonymous: false, providerData: [],
      stsTokenManager: { accessToken: token, refreshToken: 'fixture-refresh', expirationTime: Date.now() + 3600000 } }));
  }, { authKey, uid, token, lang });
  await ctx.route('**/*', async route => {
    const url = new URL(route.request().url());
    const json = (data, status = 200) => route.fulfill({ json: data, status, headers: { 'access-control-allow-origin': '*' } });
    if (url.hostname === 'identitytoolkit.googleapis.com') return json({ users: [{ localId: uid, email: 'synthetic@actorology.invalid', emailVerified: true }] });
    if (url.hostname === 'securetoken.googleapis.com') return json({ access_token: token, refresh_token: 'fixture-refresh', expires_in: '3600', user_id: uid, token_type: 'Bearer' });
    if (url.pathname.endsWith('/me/protocol/bootstrap')) return revoked ? json({ error_code: 'CONSENT_REQUIRED' }, 403)
      : json({ uid, productionId, operationalDate: date, consentVersion: 'v1', productionLabel: 'Synthetic Feature Production' });
    if (url.pathname.endsWith('/me/protocol/today')) return json({ operationalDate: date, state: recordSubmitted ? 'submitted' : 'not_submitted' });
    if (url.pathname.endsWith('/me/window')) return json({ serverDate: date });
    if (url.pathname.endsWith('/me/protocol/checkin-slot')) return json({ state: 'empty', legacy: false });
    if (url.pathname.endsWith('/me/daily-check') && route.request().method() === 'POST') {
      dailyRequests++;
      onDaily?.();
      if (holdDaily) await holdDaily;
      if (upgrade) return json({ error_code: 'CLIENT_UPGRADE_REQUIRED' }, 426);
      const existing = recordSubmitted;
      recordSubmitted = true;
      return json({ success: true, existing, userId: uid, productionId, date, metrics: { date }, questionnaireVersion: 'ASDC_MORNING_V1' });
    }
    return url.origin === origin ? route.continue() : route.abort();
  });
  return ctx;
}

async function openPage(ctx, path, heading) {
  const page = await ctx.newPage();
  const assets = new Map();
  let todayReads = 0;
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === origin && /^\/assets\/.+\.(js|css)$/.test(url.pathname) && !assets.has(url.pathname.slice(1))) {
      assets.set(url.pathname.slice(1), request);
    }
    if (request.method() === 'GET' && url.pathname.endsWith('/me/protocol/today')) todayReads++;
  });
  await page.addInitScript(heading => {
    const observer = new MutationObserver(() => {
      if ([...document.querySelectorAll('main h1')].some(element => element.textContent.trim() === heading)) {
        observer.disconnect();
        requestAnimationFrame(() => { window.protocolFirstPaint = performance.timeOrigin + performance.now(); });
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  }, heading);
  await page.goto(origin + path);
  await page.getByRole('heading', { name: heading, exact: true }).waitFor({ timeout: 15000 });
  await page.waitForFunction(() => window.protocolFirstPaint > 0);
  const firstPaint = await page.evaluate(() => window.protocolFirstPaint);
  const firstAssets = [...assets.entries()].filter(([, request]) => {
    const start = request.timing().startTime;
    return start > 0 && start <= firstPaint;
  })
    .map(([asset]) => asset).sort();
  if (path === '/me/today') {
    await page.getByRole('button', { name: /Start today|Continue/ }).waitFor();
    assert.equal(todayReads, 1, 'Actor home must use one protocol-today request per initial entry');
  }
  return { page, firstAssets };
}

async function auditLayout(page) {
  const contrast = await page.evaluate(() => {
    const root = getComputedStyle(document.querySelector('.protocol-ui'));
    const token = name => root.getPropertyValue(name).trim();
    const luminance = hex => {
      const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
      const [r, g, b] = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ['--chiu-text', '--chiu-bg'],
      ['--chiu-muted', '--chiu-surface-solid'],
      ['--chiu-accent', '--chiu-surface-solid'],
    ].map(([text, surface]) => (luminance(token(text)) + 0.05) / (luminance(token(surface)) + 0.05));
  });
  assert(contrast.every(ratio => ratio >= 4.5), 'Core text contrast must be at least 4.5:1');
  for (const width of [390, 320, 195]) {
    await page.setViewportSize({ width, height: 844 });
    const metrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      motion: getComputedStyle(document.querySelector('.protocol-ui')).getPropertyValue('--chiu-motion-short').trim(),
      targets: [...document.querySelectorAll('main button, main a[class], .chiu-bottom-nav button')]
        .filter(e => e.getClientRects().length).map(e => ({ name: e.textContent.trim() || e.ariaLabel, width: e.offsetWidth, height: e.offsetHeight })),
    }));
    assert(metrics.overflow <= 1, `Viewport ${width}: horizontal overflow ${metrics.overflow}px`);
    assert.equal(parseFloat(metrics.motion), 0);
    const small = metrics.targets.filter(target => target.width < 44 || target.height < 44);
    assert.deepEqual(small, [], `Viewport ${width}: interactive target too small`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

async function auditPerformance() {
  const p75 = values => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.75) - 1];
  let pass = true;
  for (const [path, heading] of [['/me/today', 'Today'], ['/me/checkin', 'Sleep']]) {
    const samples = { cold: [], warm: [], interactions: [] };
    const targets = { cold: [], warm: [] };
    const events = [];
    for (let run = 0; run < (process.argv.includes('--timings') ? 1 : 4); run++) {
      const ctx = await context('en', 'allow');
      try {
        await ctx.addInitScript(() => {
          const checkin = location.pathname === '/me/checkin';
          const timing = { lcp: 0, events: {}, target: null, checkinEvents: {}, eventDetails: {}, loafEntries: null };
          window.protocolTiming = timing;
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              window.protocolTiming.lcp = entry.startTime;
              window.protocolTiming.target = {
                tag: entry.element?.tagName,
                className: entry.element?.getAttribute('class'),
                asset: entry.url ? new URL(entry.url).pathname : null,
                size: entry.size,
                text: entry.element?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 40) ?? null,
              };
            }
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) if (entry.interactionId) {
              const events = window.protocolTiming.events;
              events[entry.interactionId] = Math.max(events[entry.interactionId] ?? 0, entry.duration);
              if (checkin) {
                const label = entry.target?.closest?.('button')?.textContent.trim();
                if (label === '8 hr' || label === 'Next' || label === 'Back') {
                  timing.checkinEvents[entry.interactionId] = label;
                }
                (timing.eventDetails[entry.interactionId] ??= []).push(entry);
              }
            }
          }).observe({ type: 'event', durationThreshold: 16, buffered: true });
          if (checkin && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
            timing.loafEntries = [];
            new PerformanceObserver(list => {
              timing.loafEntries.push(...list.getEntries());
            }).observe({ type: 'long-animation-frame', buffered: true });
          }
        });
        const page = await ctx.newPage();
        await page.goto(origin + '/__protocol-fixture');
        // A signed-in browser with cold assets already has an IndexedDB Auth session.
        await page.evaluate(async apiKey => {
          const key = `firebase:authUser:${apiKey}:[DEFAULT]`;
          const value = JSON.parse(localStorage.getItem(key));
          const request = indexedDB.open('firebaseLocalStorageDb', 1);
          request.onupgradeneeded = () => request.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' });
          const db = await new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          try {
            const transaction = db.transaction('firebaseLocalStorage', 'readwrite');
            transaction.objectStore('firebaseLocalStorage').put({ fbase_key: key, value });
            await new Promise((resolve, reject) => {
              transaction.oncomplete = resolve;
              transaction.onabort = () => reject(transaction.error);
            });
            localStorage.removeItem(key);
          } finally { db.close(); }
        }, authKey);
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 85,
          downloadThroughput: 625000, uploadThroughput: 125000, connectionType: 'cellular4g' });
        const title = page.getByRole('heading', { name: heading, exact: true });
        const ready = path === '/me/today'
          ? page.getByRole('button', { name: /Start today|Continue/ })
          : page.getByRole('button', { name: '8 hr', exact: true });
        for (const mode of ['cold', 'warm']) {
          if (mode === 'cold') await page.goto(origin + path);
          else await page.reload();
          await title.waitFor();
          await ready.waitFor();
          await page.waitForFunction(() => window.protocolTiming.lcp > 0);
          await page.waitForTimeout(400);
          const timing = await page.evaluate(() => {
            const fcp = performance.getEntriesByName('first-contentful-paint', 'paint')[0];
            const { lcp, target } = window.protocolTiming;
            return { lcp, target, fcpMs: fcp ? Math.round(fcp.startTime) : null };
          });
          samples[mode].push(Math.round(timing.lcp));
          targets[mode].push({ ...timing.target, fcpMs: timing.fcpMs });
          if (process.argv.includes('--timings')) console.log('TIMING', path, mode, await page.evaluate(() => {
            const { lcp, target, events, checkinEvents } = window.protocolTiming;
            return {
              lcp, target, events, checkinEvents,
              resources: performance.getEntriesByType('resource')
                .map(entry => [new URL(entry.name).pathname, Math.round(entry.startTime), Math.round(entry.responseEnd)]),
            };
          }));
          if (path === '/me/today') {
            await page.getByRole('button', { name: 'Shoulders' }).first().click();
            await page.getByRole('button', { name: 'Neck' }).first().click();
          } else {
            await page.getByRole('button', { name: '8 hr', exact: true }).click();
            await page.getByRole('button', { name: 'Next', exact: true }).click();
            await page.getByRole('button', { name: 'Back', exact: true }).click();
          }
          await page.waitForTimeout(300);
          // Chromium omits Event Timing entries below 16 ms.
          const { inp, byButton, breakdown, loaf } = await page.evaluate(() => {
            const { events, checkinEvents, eventDetails, loafEntries } = window.protocolTiming;
            const byButton = { '8 hr': [], Next: [], Back: [] };
            const breakdown = { '8 hr': [], Next: [], Back: [] };
            const ms = value => Math.round(value * 10) / 10;
            for (const [id, label] of Object.entries(checkinEvents)) {
              byButton[label].push(events[id]);
              breakdown[label].push({
                interactionId: Number(id),
                entries: eventDetails[id].map(entry => ({
                  startTime: ms(entry.startTime),
                  dur: entry.duration,
                  inputDelay: ms(entry.processingStart - entry.startTime),
                  processing: ms(entry.processingEnd - entry.processingStart),
                  presentation: ms(Math.max(0, entry.startTime + entry.duration - entry.processingEnd)),
                  eventType: entry.name,
                })),
              });
            }
            const loaf = loafEntries?.filter(entry => entry.duration >= 50).map(entry => ({
              startTime: ms(entry.startTime),
              duration: ms(entry.duration),
              blockingDuration: ms(entry.blockingDuration),
              scripts: Array.from(entry.scripts ?? []).sort((a, b) => b.duration - a.duration).slice(0, 3).map(script => ({
                duration: ms(script.duration),
                name: script.sourceFunctionName || null,
                invoker: script.invoker,
                source: script.sourceURL?.split(/[?#]/, 1)[0].split('/').pop() || null,
              })),
            })) ?? null;
            return { inp: Math.max(16, ...Object.values(events)), byButton, breakdown, loaf };
          });
          samples.interactions.push(inp);
          if (path === '/me/checkin') events.push({ mode, ...byButton, breakdown, loaf });
          await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
        }
      } finally { await ctx.close(); }
    }
    const result = { coldLcpMs: p75(samples.cold), warmLcpMs: p75(samples.warm), inpMs: p75(samples.interactions) };
    console.log('LAB', path, JSON.stringify({ ...result, samples, targets, ...(path === '/me/checkin' ? { events } : {}) }));
    pass &&= result.coldLcpMs <= 1800 && result.warmLcpMs <= 1800 && result.inpMs <= 100;
  }
  assert(pass, 'Browser lab budgets exceeded');
}

async function completeAnswers(page, hours = '8 hr') {
  await page.getByRole('button', { name: hours, exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const submit = page.getByRole('button', { name: 'Submit today’s check' });
  await submit.waitFor();
  if (await page.getByRole('checkbox').count()) await page.getByRole('checkbox').check();
  return submit;
}

async function storageKeys(page, database, store) {
  return page.evaluate(async ({ database, store }) => {
    if (!(await indexedDB.databases()).some(row => row.name === database)) return [];
    const request = indexedDB.open(database);
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const count = db.transaction(store).objectStore(store).getAllKeys();
      return await new Promise((resolve, reject) => {
        count.onsuccess = () => resolve(count.result);
        count.onerror = () => reject(count.error);
      });
    } finally { db.close(); }
  }, { database, store });
}
const draftCount = async page => (await storageKeys(page, 'actorology-morning-partials', 'drafts')).length;

async function auditWorkerUpdate() {
  const ctx = await context('en', 'allow');
  try {
    const { page: first } = await openPage(ctx, '/me/checkin', 'Sleep');
    await first.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const { page: second } = await openPage(ctx, '/me/checkin', 'Sleep');
    const submit = await completeAnswers(first);
    upgrade = true;
    await submit.click();
    await first.getByText('An app update is required', { exact: true }).waitFor();
    assert.equal(await draftCount(first), 1);
    const beforeRetry = dailyRequests;
    assert(await submit.isDisabled());
    assert.equal(dailyRequests, beforeRetry, 'Skew must pause retries');
    console.log('Browser rejected skewed submission and retained its draft');

    workerRevision++;
    await first.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
    await first.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).waiting));
    console.log('Browser installed the next waiting worker');
    upgrade = false;
    // Set an unsaved answer in the second tab. Another tab's activation must not reload it.
    await second.getByRole('button', { name: '9 hr', exact: true }).click();
    const navigation = first.waitForEvent('framenavigated', { predicate: frame => frame === first.mainFrame() });
    await first.getByRole('button', { name: 'Update now', exact: true }).click();
    await navigation;
    await first.getByRole('heading', { name: /Sleep|Final review/ }).waitFor();
    await second.getByText('An app update is required', { exact: true }).waitFor();
    assert.equal(await second.getByRole('button', { name: '9 hr', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await draftCount(first), 1);
    console.log('Browser activated the worker in the accepting tab');
    assert(await first.evaluate(async () => {
      const keys = await caches.keys();
      if (!keys.some(key => key.includes('precache'))) return false;
      for (const key of keys) if ((await (await caches.open(key)).keys()).some(req => new URL(req.url).pathname.startsWith('/api/'))) return false;
      return true;
    }));

    // The second tab explicitly accepts the already-activated version and flushes its own input.
    const secondReload = second.waitForEvent('framenavigated', { predicate: frame => frame === second.mainFrame() });
    await second.getByRole('button', { name: 'Update now', exact: true }).click();
    await secondReload;
    await second.getByRole('heading', { name: 'Sleep', exact: true }).waitFor();
    assert.equal(await second.getByRole('button', { name: '9 hr', exact: true }).getAttribute('aria-pressed'), 'true');
    await ctx.setOffline(true);
    await second.reload({ waitUntil: 'domcontentloaded' });
    await second.getByRole('heading', { name: 'Sleep', exact: true }).waitFor();
    assert.equal(await second.getByRole('button', { name: '9 hr', exact: true }).getAttribute('aria-pressed'), 'true');
    console.log('Waiting SW, version skew, per-tab draft flush and offline shell PASS');
  } finally { await ctx.close(); }
}

async function auditDuplicateAndRevocation() {
  const ctx = await context('en');
  try {
    const { page: lead } = await openPage(ctx, '/me/checkin', 'Sleep');
    const leadSubmit = await completeAnswers(lead);
    const { page: concurrent } = await openPage(ctx, '/me/checkin', 'Final review');
    await concurrent.getByRole('button', { name: 'Edit', exact: true }).click();
    const concurrentSubmit = await completeAnswers(concurrent, '9 hr');
    let release;
    holdDaily = new Promise(resolve => { release = resolve; });
    const beforeSubmit = dailyRequests;
    const sent = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('POST fixture was never reached')), 10000);
      onDaily = () => { clearTimeout(timeout); resolve(); };
    });
    await Promise.all([
      sent,
      leadSubmit.click(),
    ]).catch(async error => {
      const alerts = await lead.getByRole('alert').allTextContents();
      release();
      throw new Error(`No duplicate-probe submission was sent (requests: ${dailyRequests - beforeSubmit}). UI alerts: ${alerts.join(' | ')}`, { cause: error });
    });
    onDaily = undefined;
    await concurrentSubmit.click();
    try {
      await concurrent.getByRole('alert').filter({ hasText: 'unconfirmed' }).waitFor();
      assert.equal(dailyRequests, beforeSubmit + 1, 'Another tab must not issue a simultaneous POST');
    } finally { release(); holdDaily = undefined; }
    await lead.getByRole('heading', { name: /check.*complete/i }).waitFor();
    revoked = true;
    await concurrent.reload();
    await concurrent.getByRole('heading', { name: 'Check your connection', exact: true }).waitFor();
    assert.equal(await draftCount(concurrent), 1);
    console.log('Two-tab submission, newer draft retention and revocation PASS');
  } finally { await ctx.close(); }
}

async function auditLogout() {
  revoked = false;
  const ctx = await context('en', 'allow');
  try {
    const { page: editing } = await openPage(ctx, '/me/checkin', 'Sleep');
    await editing.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const settings = await ctx.newPage();
    await settings.goto(origin + '/me/settings');
    const signOut = settings.getByRole('button', { name: 'Sign Out', exact: true });
    await signOut.waitFor();
    const before = await settings.evaluate(async () => {
      const req = indexedDB.open('actorology-secure-queue');
      const db = await new Promise(resolve => { req.onsuccess = () => resolve(req.result); });
      const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      const tx = db.transaction('keys', 'readwrite');
      tx.objectStore('keys').put({ userId: 'other-synthetic-uid', key });
      await new Promise(resolve => { tx.oncomplete = resolve; });
      db.close();
      return (await caches.keys()).filter(key => key.includes('precache')).sort();
    });
    assert(before.length > 0);
    await editing.evaluate(() => {
      const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
      crypto.subtle.encrypt = async (...args) => {
        const result = await encrypt(...args);
        await new Promise(resolve => { window.releaseProtocolEncryption = resolve; });
        return result;
      };
    });
    await editing.getByRole('button', { name: '8 hr', exact: true }).click();
    await editing.waitForFunction(() => typeof window.releaseProtocolEncryption === 'function');
    await signOut.click();
    await settings.getByRole('button', { name: /sign in|본인 확인/i }).first().waitFor();
    await editing.evaluate(() => window.releaseProtocolEncryption());
    await editing.getByRole('button', { name: /sign in|본인 확인/i }).first().waitFor();
    assert.equal(await draftCount(editing), 0);
    assert.deepEqual(await storageKeys(editing, 'actorology-offline-bootstrap', 'bootstrap'), []);
    assert.deepEqual(await storageKeys(editing, 'actorology-secure-queue', 'keys'), ['other-synthetic-uid']);
    assert.deepEqual(await settings.evaluate(async () => (await caches.keys()).filter(key => key.includes('precache')).sort()), before);
    console.log('Cross-tab logout, delayed encrypted commit, foreign UID key and precache PASS');
  } finally { await ctx.close(); }
}

try {
  if (!process.argv.includes('--perf-only')) {
  for (const [path, heading] of [['/me/today', 'Today'], ['/me/checkin', 'Sleep']]) {
    const ctx = await context('en');
    const { page, firstAssets } = await openPage(ctx, path, heading);
    assert(!firstAssets.some(asset => operationsAssets.has(asset)), 'Operations-only asset appeared before actor route paint');
    console.log('ASSETS', path, JSON.stringify(firstAssets));
    const totals = { js: 0, css: 0 };
    for (const asset of firstAssets) totals[extname(asset).slice(1)] += gzipSync(await readFile(resolve(dist, asset))).length;
    console.log('GZIP', path, JSON.stringify(totals));
    assert(totals.js > 0 && totals.js <= 180000);
    assert(totals.css > 0 && totals.css <= 25000);
    await auditLayout(page);
    if (path === '/me/checkin') {
      await page.getByRole('button', { name: '8 hr', exact: true }).click();
      await page.getByRole('button', { name: 'Next', exact: true }).click();
      await page.getByRole('heading', { name: 'Today’s condition', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Next', exact: true }).click();
      await page.getByRole('button', { name: 'Yes', exact: true }).click();
      const note = page.getByRole('textbox');
      await note.fill('A long English support request with a long unbroken token: ' + 'W'.repeat(220));
      await note.focus();
      await page.setViewportSize({ width: 390, height: 420 });
      await note.scrollIntoViewIfNeeded();
      assert(await note.evaluate(e => document.activeElement === e && e.getBoundingClientRect().top < innerHeight));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    await ctx.close();
  }
  const korean = await context('ko');
  await openPage(korean, '/me/checkin', '수면');
  await korean.close();
  console.log('Browser layout, contrast, reduced motion, KR/EN and keyboard viewport PASS');
  await auditWorkerUpdate();
  await auditDuplicateAndRevocation();
  await auditLogout();
  }
  if (process.argv.includes('--perf') || process.argv.includes('--perf-only')) await auditPerformance();
} finally {
  await browser.close();
  server.close();
}
