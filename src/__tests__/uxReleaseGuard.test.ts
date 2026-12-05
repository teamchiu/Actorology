import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkinSlideTransform } from '../utils/checkinMotion';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('UX stabilization guardrails', () => {
  it('keeps the session lifecycle and protected-draft update boundary active', () => {
    const app = read('src/App.tsx');
    const updatePrompt = read('src/components/ui/AppUpdatePrompt.tsx');
    expect(app).toContain('useAppLifecycle();');
    expect(app).toContain('if (user && isLocked) return <SessionLockScreen />');
    expect(updatePrompt).toContain("const finishFirst = ['/me/consent', '/me/health']");
    const flush = updatePrompt.indexOf('await flushMorningDraftSession()');
    expect(flush).toBeGreaterThanOrEqual(0);
    expect(flush).toBeLessThan(updatePrompt.indexOf("type: 'SKIP_WAITING'"));
  });

  it('computes forward, backward, and reduced-motion slide transforms', () => {
    expect(checkinSlideTransform(1, false)).toBe('translateX(12px)');
    expect(checkinSlideTransform(-1, false)).toBe('translateX(-12px)');
    expect(checkinSlideTransform(1, true)).toBe('none');
  });

  it('uses a tween for a three-keyframe selection animation', () => {
    const checkin = read('src/routes/me/checkin.tsx');
    expect(checkin).toContain('scale: [0.95, 1.02, 1]');
    expect(checkin).toContain("transition={{ type: 'tween'");
    expect(checkin).not.toContain("transition={{ type: 'spring', damping: 20");
  });

  it('keeps actor and staff surfaces on the neutral legacy-record presentation', () => {
    const staff = read('src/routes/staff/dashboard.tsx');
    const detail = read('src/routes/staff/actorDetail.tsx');
    expect(read('src/components/dashboard/TodayFrame.tsx')).toContain('data-legacy-metrics-hidden');
    expect(staff).toContain('data-legacy-ranking-disabled');
    expect(staff).not.toContain('item.metrics.');
    expect(staff).not.toContain('.sort(');
    expect(detail).toContain('useSubmissionStatus(productionId, 7)');
    expect(detail).toContain('submittedDates');
    expect(detail).not.toMatch(/\.(?:answers|metrics|support_request_note|body_region_events)\b/);
    expect(detail).not.toContain('record.metrics.');
  });

  it('retains keyboard and dialog accessibility contracts', () => {
    const members = read('src/routes/admin/members.tsx');
    const productDesign = read('src/styles/protocol.css');
    expect(members).toContain('role="alertdialog"');
    expect(members).toContain('aria-modal="true"');
    expect(members).toContain("event.key === 'Escape'");
    expect(productDesign).toContain(':focus-visible');
  });
});
