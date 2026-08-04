#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const baseUrl = (process.env.ACTOROLOGY_PRODUCTION_URL || 'https://team-chiu-os.web.app').replace(/\/$/, '');
const apiOnly = process.argv.includes('--api-only');
const timeoutMs = Number(process.env.ACTOROLOGY_SMOKE_TIMEOUT_MS || 15000);
const checks = [];

function record(name, passed, detail = '') {
  checks.push({ name, passed, detail });
}

async function request(url, options = {}) {
  return fetch(url, {
    ...options,
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
}

function assetName(html, pattern) {
  return html.match(pattern)?.[1] || '';
}

async function main() {
  const homeResponse = await request(`${baseUrl}/`);
  const homeHtml = await homeResponse.text();
  const cacheControl = homeResponse.headers.get('cache-control') || '';
  const csp = homeResponse.headers.get('content-security-policy') || '';

  record('Hosting is reachable', homeResponse.ok, `${homeResponse.status} ${baseUrl}`);
  record('HTML is not persistently cached', /no-cache|no-store/.test(cacheControl), cacheControl || 'missing header');
  record('Content Security Policy is present', csp.includes("default-src 'self'"), csp ? 'present' : 'missing header');

  const healthResponse = await request(`${baseUrl}/api/healthz`);
  let healthBody = null;
  try {
    healthBody = await healthResponse.json();
  } catch {
    healthBody = null;
  }
  record(
    'Functions health endpoint is live',
    healthResponse.ok && healthBody?.status === 'ok' && healthBody?.service === 'actorology-api',
    `${healthResponse.status} ${JSON.stringify(healthBody)}`,
  );

  const protectedResponse = await request(`${baseUrl}/api/me/daily-check`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  let protectedBody = null;
  try {
    protectedBody = await protectedResponse.json();
  } catch {
    protectedBody = null;
  }
  record(
    'Daily Check API exists and rejects unauthenticated writes',
    protectedResponse.status === 401 && protectedBody?.message === 'UNAUTHORIZED',
    `${protectedResponse.status} ${JSON.stringify(protectedBody)}`,
  );

  if (!apiOnly) {
    const localHtml = await readFile(path.join(root, 'dist', 'index.html'), 'utf8');
    const localScript = assetName(localHtml, /src="\/(assets\/index-[^"]+\.js)"/);
    const remoteScript = assetName(homeHtml, /src="\/(assets\/index-[^"]+\.js)"/);
    const localStyle = assetName(localHtml, /href="\/(assets\/index-[^"]+\.css)"/);
    const remoteStyle = assetName(homeHtml, /href="\/(assets\/index-[^"]+\.css)"/);

    record(
      'Production JavaScript matches the local release build',
      Boolean(localScript) && localScript === remoteScript,
      `local=${localScript || 'missing'} remote=${remoteScript || 'missing'}`,
    );
    record(
      'Production CSS matches the local release build',
      Boolean(localStyle) && localStyle === remoteStyle,
      `local=${localStyle || 'missing'} remote=${remoteStyle || 'missing'}`,
    );
  }

  for (const check of checks) {
    console.log(`[${check.passed ? 'PASS' : 'FAIL'}] ${check.name}${check.detail ? ` - ${check.detail}` : ''}`);
  }

  const failed = checks.filter((check) => !check.passed);
  if (failed.length) {
    console.error(`[production-smoke] FAILED ${failed.length}/${checks.length}`);
    process.exit(1);
  }
  console.log(`[production-smoke] PASS ${checks.length}/${checks.length}`);
}

main().catch((error) => {
  console.error('[production-smoke] Unexpected failure', error);
  process.exit(1);
});
