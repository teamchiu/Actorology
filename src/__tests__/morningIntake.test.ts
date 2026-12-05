import { describe, expect, it } from 'vitest';
import { normalizeMorningAnswers } from '../../functions/src/morningIntake';
import { morningQuestions } from '../features/checkin/morningPresentation';

const answered = (value: unknown) => ({ responseState: 'ANSWERED', value });
describe('canonical Morning intake', () => {
  it('uses exactly the ten registry Morning identifiers and no APEX', () => {
    expect(morningQuestions).toHaveLength(10);
    expect(morningQuestions.every(q => q.questionId.startsWith('ASDC-'))).toBe(true);
  });
  it('preserves minutes and canonical values without legacy mapping or metrics', () => {
    const values = { sleep_duration_min: answered(487), sleep_quality: answered(4), fatigue_current: answered(3),
      physical_discomfort_current: answered(2), shooting_related_burden: answered(5), global_condition_anchor: answered(7),
      support_request_status: answered('YES'), body_region_events: { responseState: 'MISSING', missingCode: 'DC_DECLINED' },
      preferred_support_timing: answered('DURING_BREAK'), support_request_note: answered('SYNTHETIC_NOTE') };
    expect(normalizeMorningAnswers(values)).toEqual(values);
  });
  it('does not invent required answers or populate defaults', () => expect(normalizeMorningAnswers({})).toEqual({}));
  it.each([
    null, [], { sleep_duration_min: answered('480') }, { sleep_duration_min: answered(1441) },
    { sleep_duration_min: answered(1.5) }, { sleep_quality: answered(0) }, { fatigue_current: answered(11) },
    { fatigue_current: answered(NaN) }, { support_request_status: answered('MAYBE') },
    { preferred_support_timing: answered('NOW') }, { readiness: answered(99) }, { perceived_production_load: answered(2) },
    { body_region_events: answered([]) }, { body_region_events: answered('Left ankle') },
    { fatigue_current: { responseState: 'MISSING', missingCode: 'SL_NO_MAIN_SLEEP' } },
    { sleep_quality: { responseState: 'MISSING', missingCode: 'DK_DONT_KNOW', value: 3 } },
    { fatigue_current: { responseState: 'ANSWERED', value: 3, actorId: 'spoof' } },
    { support_request_status: answered('NO'), support_request_note: answered('SYNTHETIC') },
    { support_request_status: answered('UNSURE'), preferred_support_timing: answered('AFTER_SHOOT') },
    { support_request_status: answered('YES'), support_request_note: answered('x'.repeat(501)) },
  ])('rejects malformed input with a sterile 422', raw => {
    try { normalizeMorningAnswers(raw); throw new Error('unexpected acceptance'); }
    catch (error) { expect(error).toMatchObject({ message: 'INVALID_DAILY_CHECK_MORNING_INPUT', status: 422 }); }
  });
  it('allows only field-approved missing codes', () => {
    expect(normalizeMorningAnswers({ sleep_quality: { responseState: 'MISSING', missingCode: 'SL_NO_MAIN_SLEEP' } }))
      .toEqual({ sleep_quality: { responseState: 'MISSING', missingCode: 'SL_NO_MAIN_SLEEP' } });
  });
});
