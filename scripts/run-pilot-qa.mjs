#!/usr/bin/env node
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium, devices } from '@playwright/test';

const baseUrl = process.env.ACTOROLOGY_WEB_URL || 'http://127.0.0.1:5173';
const password = process.env.ACTOROLOGY_DEMO_PASSWORD || '';
const screenshotDir = path.join(process.cwd(), 'docs', 'qa', 'screenshots');

if (!password) {
  throw new Error('ACTOROLOGY_DEMO_PASSWORD is required for local pilot QA.');
}

const accounts = {
  actor: 'demo.actor.ready@actorology.local',
  staff: 'demo.staff@actorology.local',
  admin: 'demo.admin@actorology.local',
};

const blockedFragments = [
  '占',
  '夷',
  '塋',
  '獄',
  '疫',
  '椰',
  '嚥',
  '筌',
  '沃섎챷',
  '?꾩',
  '?댁',
  '?쇰',
  '諛',
  '臾대',
];

const actorBlockedTerms = [
  'RED',
  'Red',
  'Orange',
  'Breakdown Point',
  'Action Required',
  '출연 가능',
  '부상 예측',
  '진단',
];

const results = [];

function pass(name, detail = '') {
  results.push({ status: 'PASS', name, detail });
}

function fail(name, detail = '') {
  results.push({ status: 'FAIL', name, detail });
}

async function checkText(page, name, { actorSafe = false } = {}) {
  const text = await page.locator('body').innerText({ timeout: 10000 });
  const mojibakeHit = blockedFragments.find((fragment) => text.includes(fragment));
  if (mojibakeHit) {
    fail(`${name}: no mojibake`, mojibakeHit);
  } else {
    pass(`${name}: no mojibake`);
  }

  if (actorSafe) {
    const actorHit = actorBlockedTerms.find((term) => text.includes(term));
    if (actorHit) {
      fail(`${name}: actor-safe wording`, actorHit);
    } else {
      pass(`${name}: actor-safe wording`);
    }
  }
}

async function clickFirstVisible(page, labels) {
  for (const label of labels) {
    const locator = page.getByRole('button', { name: label }).first();
    if (await locator.isVisible().catch(() => false)) {
      await locator.click();
      return true;
    }
  }
  return false;
}

async function login(page, email) {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  const startButton = page.getByRole('button', { name: '본인 확인', exact: true });
  if (await startButton.count() !== 1) throw new Error('Landing sign-in button is not uniquely available');
  await startButton.click();
  try {
    await page.locator('input[type="email"]').waitFor({ state: 'visible', timeout: 10000 });
  } catch (error) {
    console.error('[pilot-qa] login form did not appear');
    console.error(await page.locator('body').innerText().catch(() => 'body unavailable'));
    console.error(await page.locator('button').evaluateAll((buttons) => buttons.map((button) => button.innerText)).catch(() => []));
    await screenshot(page, `debug-login-${Date.now()}`).catch(() => {});
    throw error;
  }
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /본인 확인|Sign In/i }).click();
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  if (new URL(page.url()).pathname === '/') throw new Error(`Login did not leave landing page: ${email}`);
}

async function screenshot(page, name) {
  await page.screenshot({
    path: path.join(screenshotDir, `${name}.png`),
    fullPage: true,
  });
}

async function ensureConsentIfNeeded(page) {
  if (!page.url().includes('/me/consent')) return;
  const checkbox = page.getByRole('checkbox').first();
  if (await checkbox.isVisible().catch(() => false)) {
    await checkbox.check();
    await clickFirstVisible(page, [/동의|Agree/i]);
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(500);
  }
}

async function visit(page, route, name, options = {}) {
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(800);
  await ensureConsentIfNeeded(page);
  const actualPath = new URL(page.url()).pathname;
  if (actualPath !== route) {
    fail(`${name}: expected route`, `${route} -> ${actualPath}`);
    throw new Error(`${name} did not reach ${route}`);
  }
  if (options.expectedSelector) {
    const surface = page.locator(options.expectedSelector);
    if (await surface.count() !== 1 || !await surface.isVisible()) {
      fail(`${name}: expected product surface`, options.expectedSelector);
      throw new Error(`${name} surface is missing`);
    }
    pass(`${name}: expected product surface`, options.expectedSelector);
  }
  await checkText(page, name, options);
  await screenshot(page, name);
}

async function runActorMobile(browser) {
  const context = await browser.newContext({
    ...devices['iPhone 14'],
    locale: 'ko-KR',
  });
  const page = await context.newPage();
  await login(page, accounts.actor);
  await visit(page, '/me/today', 'actor-mobile-today', { actorSafe: true, expectedSelector: '.actor-home-screen' });
  await visit(page, '/me/trends', 'actor-mobile-trends', { actorSafe: true, expectedSelector: '.trend-screen' });
  await visit(page, '/me/checkin', 'actor-mobile-checkin', { actorSafe: true, expectedSelector: '.clinical-checkin-screen' });
  await context.close();
}

async function runStaffDesktop(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
    locale: 'ko-KR',
  });
  const page = await context.newPage();
  await login(page, accounts.staff);
  await visit(page, '/staff', 'staff-desktop-dashboard', { expectedSelector: '.staff-bento-layout' });
  await visit(page, '/staff/report', 'staff-desktop-report', { expectedSelector: '.report-screen' });
  await context.close();
}

async function runAdminDesktop(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
    locale: 'ko-KR',
  });
  const page = await context.newPage();
  await login(page, accounts.admin);
  await visit(page, '/admin', 'admin-desktop-dashboard', { expectedSelector: '.admin-brief-screen' });
  await visit(page, '/admin/members', 'admin-desktop-members', { expectedSelector: '.admin-screen' });
  await context.close();
}

async function launchBrowser() {
  try {
    return await chromium.launch({ channel: 'msedge' });
  } catch {
    return chromium.launch();
  }
}

async function main() {
  console.log('[pilot-qa] ACTOROLOGY browser pilot rehearsal');
  console.log(`[pilot-qa] web=${baseUrl}`);
  await mkdir(screenshotDir, { recursive: true });

  const browser = await launchBrowser();
  try {
    await runActorMobile(browser);
    await runStaffDesktop(browser);
    await runAdminDesktop(browser);
  } finally {
    await browser.close();
  }

  const failed = results.filter((item) => item.status === 'FAIL');
  for (const item of results) {
    const suffix = item.detail ? ` - ${item.detail}` : '';
    console.log(`[${item.status}] ${item.name}${suffix}`);
  }

  if (failed.length) {
    console.error(`[pilot-qa] FAILED ${failed.length}/${results.length}`);
    process.exit(1);
  }

  console.log(`[pilot-qa] PASS ${results.length}/${results.length}`);
  console.log(`[pilot-qa] screenshots=${screenshotDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
