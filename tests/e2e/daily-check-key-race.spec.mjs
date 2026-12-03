import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';

if (process.env.VITEST) {
  const { it } = await import('vitest');
  it.skip('native Edge encryption concurrency uses dedicated Playwright execution', () => {});
} else {
  let server, origin;
  test.beforeAll(async () => {
    const source = transpileModule(readFileSync('src/utils/encryptedQueueStorage.ts', 'utf8'), {
      compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
    }).outputText;
    server = createServer((request, response) => {
      response.setHeader('Content-Type', request.url === '/storage.js' ? 'text/javascript' : 'text/html');
      response.end(request.url === '/storage.js'
        ? 'const exports = {};\n' + source + '\nwindow.queueStorage = exports;'
        : '<!doctype html><title>Synthetic queue test</title><script src="/storage.js"></script>');
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    origin = 'http://127.0.0.1:' + server.address().port;
  });
  test.afterAll(async () => { await new Promise((resolve) => server.close(resolve)); });

  async function pageAt(context) {
    const page = await context.newPage();
    await page.goto(origin);
    return page;
  }
  async function instrument(page, barrier = false) {
    await page.evaluate((wait) => {
      window.probe = { generated: 0, added: 0, replaced: 0, deleted: 0, decryptFailures: 0 };
      const generate = crypto.subtle.generateKey.bind(crypto.subtle);
      crypto.subtle.generateKey = async (...args) => {
        window.probe.generated++;
        if (wait) await window.keyBarrier();
        return generate(...args);
      };
      const decrypt = crypto.subtle.decrypt.bind(crypto.subtle);
      crypto.subtle.decrypt = async (...args) => {
        try { return await decrypt(...args); }
        catch (error) { window.probe.decryptFailures++; throw error; }
      };
      for (const [method, counter] of [['add', 'added'], ['put', 'replaced'], ['delete', 'deleted']]) {
        const original = IDBObjectStore.prototype[method];
        IDBObjectStore.prototype[method] = function (...args) {
          if ((method === 'delete' && this.name === 'queue') ||
              (method !== 'delete' && this.name === 'keys')) window.probe[counter]++;
          return original.apply(this, args);
        };
      }
    }, barrier);
  }
  async function save(page, productions) {
    await page.evaluate(async (ids) => {
      await Promise.all(ids.map((productionId) => window.queueStorage.persistEncryptedQueueItem({
        userId: 'synthetic_key_actor', productionId, date: '2026-09-26',
        enqueuedAt: Date.now(), payload: { marker: 'SYNTHETIC_CIPHERTEXT_ONLY' },
      })));
    }, productions);
  }
  async function state(page) {
    return page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('actorology-secure-queue');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const read = (store) => new Promise((resolve) => {
        const request = db.transaction(store).objectStore(store).getAll();
        request.onsuccess = () => resolve(request.result);
      });
      const keys = await read('keys'), rows = await read('queue');
      db.close();
      const items = await window.queueStorage.loadEncryptedQueue('synthetic_key_actor');
      return { keys: keys.length, stored: rows.length, loaded: items.length,
        unsafeKey: keys.some((row) => row.key.extractable || row.key.algorithm.name !== 'AES-GCM'),
        plaintext: rows.some((row) => 'payload' in row ||
          new TextDecoder().decode(row.ciphertext).includes('SYNTHETIC_CIPHERTEXT_ONLY')) ||
          [...Object.values(localStorage), ...Object.values(sessionStorage)]
            .some((value) => String(value).includes('SYNTHETIC_CIPHERTEXT_ONLY')),
        probe: window.probe };
    });
  }
  for (const count of [2, 20]) {
    test(count + ' concurrent first saves recover after reload, three iterations', async ({ browser }) => {
      for (let run = 0; run < 3; run++) {
        const context = await browser.newContext();
        try {
          const page = await pageAt(context);
          await instrument(page);
          await save(page, Array.from({ length: count }, (_, i) => 'synthetic_P' + i));
          const result = await state(page);
          expect(result).toMatchObject({ keys: 1, stored: count, loaded: count, unsafeKey: false, plaintext: false,
            probe: { added: 1, replaced: 0, deleted: 0, decryptFailures: 0 } });
          await page.reload();
          expect(await state(page)).toMatchObject({ keys: 1, stored: count, loaded: count });
        } finally { await context.close(); }
      }
    });
  }
  test('two pages converge on one winner behind deterministic generation barrier', async ({ browser }) => {
    for (let run = 0; run < 3; run++) {
      const context = await browser.newContext();
      try {
        let arrivals = 0, release;
        const ready = new Promise((resolve) => { release = resolve; });
        await context.exposeBinding('keyBarrier', async () => {
          if (++arrivals === 2) release();
          await ready;
        });
        const a = await pageAt(context), b = await pageAt(context);
        await instrument(a, true); await instrument(b, true);
        await Promise.all([save(a, ['synthetic_A']), save(b, ['synthetic_B'])]);
        const sa = await state(a), sb = await state(b);
        expect(arrivals).toBe(2);
        expect(sa.probe.added + sb.probe.added).toBe(1);
        expect(sa.probe.replaced + sb.probe.replaced).toBe(0);
        for (const page of [a, b]) {
          await page.reload();
          expect(await state(page)).toMatchObject({ keys: 1, stored: 2, loaded: 2, unsafeKey: false, plaintext: false });
        }
      } finally { await context.close(); }
    }
  });
  test('existing key wins with no regeneration or replacement in two pages', async ({ browser }) => {
    const context = await browser.newContext();
    try {
      const a = await pageAt(context), b = await pageAt(context);
      await save(a, ['synthetic_seed']);
      await instrument(a); await instrument(b);
      await Promise.all([save(a, ['synthetic_A']), save(b, ['synthetic_B'])]);
      for (const page of [a, b]) expect(await state(page)).toMatchObject({
        keys: 1, stored: 3, loaded: 3, probe: { generated: 0, added: 0, replaced: 0, deleted: 0 } });
    } finally { await context.close(); }
  });
  async function alter(page, loseKey) {
    await page.evaluate(async (missing) => {
      const db = await new Promise((resolve) => {
        const r = indexedDB.open('actorology-secure-queue'); r.onsuccess = () => resolve(r.result);
      });
      const tx = db.transaction(missing ? 'keys' : 'queue', 'readwrite');
      const done = new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = () => reject(tx.error); });
      if (missing) tx.objectStore('keys').delete('synthetic_key_actor');
      else {
        const store = tx.objectStore('queue'), r = store.get('synthetic_key_actor:synthetic_bad:2026-09-26');
        r.onsuccess = () => { const row = r.result; new Uint8Array(row.ciphertext)[0] ^= 1; store.put(row); };
      }
      await done; db.close();
    }, loseKey);
  }
  for (const missing of [false, true]) {
    test(missing ? 'missing key never replaced when ciphertext exists' : 'decrypt failure preserves ciphertext and healthy drafts', async ({ browser }) => {
      const context = await browser.newContext();
      try {
        const page = await pageAt(context);
        await save(page, ['synthetic_bad', 'synthetic_good']);
        await alter(page, missing);
        await instrument(page);
        const result = await page.evaluate(async () => {
          let code, completed = false;
          try { await window.queueStorage.loadEncryptedQueue('synthetic_key_actor'); completed = true; }
          catch (error) { code = error.code; }
          const db = await new Promise((resolve) => {
            const r = indexedDB.open('actorology-secure-queue'); r.onsuccess = () => resolve(r.result);
          });
          const stored = await new Promise((resolve) => {
            const r = db.transaction('queue').objectStore('queue').count(); r.onsuccess = () => resolve(r.result);
          });
          db.close();
          const healthy = code === 'DECRYPTION_FAILED'
            ? await window.queueStorage.inspectEncryptedQueue('synthetic_key_actor') : null;
          return { code, completed, stored, healthy: healthy?.items.length, failures: healthy?.failures.length,
            probe: window.probe, plaintext: [...Object.values(localStorage), ...Object.values(sessionStorage)]
              .some((value) => String(value).includes('SYNTHETIC_CIPHERTEXT_ONLY')) };
        });
        expect(result).toMatchObject({ code: missing ? 'KEY_UNAVAILABLE' : 'DECRYPTION_FAILED',
          completed: false, stored: 2, plaintext: false, probe: { generated: 0, added: 0, replaced: 0, deleted: 0 } });
        if (!missing) expect(result).toMatchObject({ healthy: 1, failures: 1 });
      } finally { await context.close(); }
    });
  }
}
