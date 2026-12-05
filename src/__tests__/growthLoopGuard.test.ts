import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('actor growth loop safety guardrails', () => {
  it('keeps growth state private behind authenticated actor APIs', () => {
    const functions = read('functions/src/index.ts');
    const rules = read('firestore.rules');
    expect(functions).toContain("app.get('/me/growth'");
    expect(functions).toContain("app.put('/me/growth/goal'");
    expect(functions).toContain("app.post('/me/growth/mission'");
    expect(functions).toContain("db.doc(`actor_growth/${requesterProfile.uid}`)");
    expect(functions).toContain("ref.collection('events').doc(today)");
    expect(functions).toContain('GROWTH_CHECKIN_REQUIRED');
    expect(rules).not.toContain('match /actor_growth/');
  });

  it('rewards safe actions and observation rather than readiness scores', () => {
    const component = read('src/components/dashboard/GrowthLoopCard.tsx');
    const types = read('src/types/growth.ts');
    expect(types).toContain("'weekly_rhythm' | 'pre_scene_reset' | 'recovery_choice'");
    expect(component).toContain("'breathing', 'warmup'");
    expect(component).toContain("'hydrate', 'downshift'");
    expect(component).not.toContain('today.readiness >');
    expect(component).not.toContain('leaderboard');
    expect(component).not.toContain('ranking');
  });

  it('keeps the chosen goal aligned with recommended and alternative missions', () => {
    const component = read('src/components/dashboard/GrowthLoopCard.tsx');
    expect(component).toContain("goal === 'pre_scene_reset'");
    expect(component).toContain("goal === 'recovery_choice'");
    expect(component).toContain("['breathing', 'warmup']");
    expect(component).toContain("['hydrate', 'downshift']");
    expect(component).toContain('c.recommended');
    expect(component).toContain('c.alternative');
    expect(component).toContain('setTimerRemaining(c.missions[selectedMission].duration)');
  });

  it('preserves weekly progress and keeps a private 90-day mission history', () => {
    const functions = read('functions/src/index.ts');
    expect(functions).toContain('missionCompletions = data.weekStart === weekStart');
    expect(functions).toContain("collection(`actor_growth/${actorId}/events`)");
    expect(functions).toContain(".limit(90)");
    expect(functions).toContain('pruneGrowthMissionHistory(actorId)');
  });

  it('turns mission history into cautious personal observations without duplicating the action panel', () => {
    const component = read('src/components/dashboard/GrowthLoopCard.tsx');
    const dashboard = read('src/components/dashboard/TodayDashboard.tsx');
    expect(component).toContain('missionObservation');
    expect(component).toContain('효과의 원인으로 단정하지 말고');
    expect(component).toContain('Treat this as a pattern to compare, not proof of cause.');
    expect(dashboard).not.toContain("from './ActionCard'");
  });

  it('uses non-destructive weekly rhythm and staged private insights', () => {
    const component = read('src/components/dashboard/GrowthLoopCard.tsx');
    const styles = read('src/styles/protocol.css');
    expect(component).toContain('[3, 7, 14, 28]');
    expect(component).toContain('효과의 원인으로 단정하지 말고');
    expect(styles).toContain('grid-template-columns: repeat(7, minmax(0, 1fr))');
    expect(component).not.toContain('streak');
  });
});
