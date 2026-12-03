import { chromium } from 'playwright';

async function capture() {
  const browser = await chromium.launch({ headless: true });

  // 1. Actor Mobile Vitality (Actor)
  const actorPage = await browser.newPage({
    viewport: { width: 440, height: 1050 },
  });

  await actorPage.goto('http://localhost:5173/me/today');
  await actorPage.waitForFunction(() => typeof window.__useAuthStore !== 'undefined');
  
  await actorPage.evaluate(() => {
    window.__useAuthStore.setState({
      user: { uid: 'mock-actor-uid', email: 'actor@example.com' },
      profile: {
        id: 'mock-actor-uid',
        role: 'actor',
        status: 'approved',
        displayName: '한소희',
        productionIds: ['PROD-1'],
        activeProductionId: 'PROD-1',
        consentVersion: 'v1',
      },
      isLocked: false,
      loading: false,
    });
  });

  await actorPage.waitForTimeout(1500);
  await actorPage.screenshot({ path: 'captured_actor_whoop_real.png', fullPage: true });
  console.log('Saved captured_actor_whoop_real.png');

  // 2. Trainer Console (Staff)
  const staffPage = await browser.newPage({
    viewport: { width: 1520, height: 950 },
  });

  await staffPage.goto('http://localhost:5173/staff');
  await staffPage.waitForFunction(() => typeof window.__useAuthStore !== 'undefined');

  await staffPage.evaluate(() => {
    window.__useAuthStore.setState({
      user: { uid: 'mock-trainer-uid', email: 'trainer@example.com' },
      profile: {
        id: 'mock-trainer-uid',
        role: 'trainer',
        status: 'approved',
        displayName: '수석 트레이너',
        productionIds: ['PROD-1'],
        activeProductionId: 'PROD-1',
        consentVersion: 'v1',
      },
      isLocked: false,
      loading: false,
    });
  });

  await staffPage.waitForTimeout(1500);
  await staffPage.screenshot({ path: 'captured_trainer_kitman_real.png', fullPage: false });
  console.log('Saved captured_trainer_kitman_real.png');

  await browser.close();
}

capture().catch((err) => {
  console.error(err);
  process.exit(1);
});
