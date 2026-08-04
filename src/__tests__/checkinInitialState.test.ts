import { describe, expect, it } from 'vitest';
import { createInitialCheckinAnswers } from '../utils/checkinInitialState';
import { useCheckinDraftStore } from '../stores/useCheckinDraftStore';

describe('daily check initial state', () => {
  it('does not preselect any visible survey answer', () => {
    const answers = createInitialCheckinAnswers();

    expect(answers).not.toHaveProperty('perceivedRecovery');
    expect(answers).not.toHaveProperty('fatigue');
    expect(answers).not.toHaveProperty('mentalTension');
    expect(answers).not.toHaveProperty('energyLevel');
    expect(answers).not.toHaveProperty('focusArea');
    expect(answers).not.toHaveProperty('sceneDemand');
  });

  it('keeps interrupted answers only in volatile memory', () => {
    useCheckinDraftStore.getState().setDraft({
      actorId: 'actor-1',
      productionId: 'prod-1',
      step: 2,
      answers: { perceivedRecovery: 4, fatigue: 2 },
      customFocusArea: '',
    });

    expect(useCheckinDraftStore.getState().draft?.step).toBe(2);
    expect(localStorage.getItem('checkinDraft')).toBeNull();
    useCheckinDraftStore.getState().clearDraft();
    expect(useCheckinDraftStore.getState().draft).toBeNull();
  });
});
