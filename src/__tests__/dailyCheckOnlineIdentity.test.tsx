import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { User } from 'firebase/auth';
import CheckinPage from '../routes/me/checkin';
import { readCheckinSlot } from '../features/records/recordsGateway';
import { getMorningServerDate } from '../services/morningCheck';
import { useAppUpdateState } from '../stores/useAppUpdateState';
import { useAuthStore } from '../stores/useAuthStore';
import { useMorningDraftStore } from '../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { clearMorningDraft, saveMorningDraft, type MorningDraft } from '../utils/encryptedMorningDraft';

vi.unmock('../services/checkinSubmission');
vi.mock('../features/records/recordsGateway', () => ({ readCheckinSlot: vi.fn() }));
vi.mock('../utils/encryptedMorningDraft', () => ({
  loadMorningDraft: vi.fn().mockResolvedValue(null),
  saveMorningDraft: vi.fn().mockResolvedValue(undefined),
  clearMorningDraft: vi.fn(),
}));

const date = '2026-09-20';
const user = { uid: 'actor', getIdToken: async () => 'synthetic' } as User;
const draft: MorningDraft = {
  format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: 'ASDC_MORNING_V1',
  actorId: user.uid, productionId: 'B', instanceId: 'instance', revision: 'revision',
  step: 3, answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 480 } },
  draftCreatedAt: 1, lastEditedAt: 2, localUxDate: date, serverSubmissionDay: date,
};

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  useAppUpdateState.setState({ required: false, activating: false });
  useAuthStore.setState({ user,
    profile: { role: 'actor', status: 'approved', productionIds: ['B'], activeProductionId: 'B', consentVersion: 'v1' } as never,
    isLocked: false, loading: false, contextSource: 'ONLINE_SERVER_VERIFIED_NOW', offlineContext: {
      schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1', actorUid: user.uid, productionId: 'B',
      membershipVerified: true, consentVersion: 'v1', lastVerifiedAt: Date.now(), serverSubmissionDay: date,
    } });
  useSettingsStore.setState({ activeProductionId: 'B', lang: 'en' });
  useMorningDraftStore.setState({ draft, loading: false, storageFailed: false, restored: false });
  vi.mocked(getMorningServerDate).mockResolvedValue(date);
  vi.mocked(readCheckinSlot).mockResolvedValue({ legacy: false });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  useAppUpdateState.setState({ required: false, activating: false });
});

it.each([
  { status: 200, body: { success: true, userId: user.uid, productionId: 'A', date,
    questionnaireVersion: 'ASDC_MORNING_V1', metrics: { date } }, message: /could not be confirmed/i },
  { status: 429, body: { error_code: 'RATE_LIMITED' }, message: /try again in a moment/i },
  { status: 503, body: { error_code: 'CLIENT_UPGRADE_REQUIRED' }, message: /update the app/i },
])('keeps the exact draft and rejects completion after an unverified response ($status)', async ({ status, body, message }) => {
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue');
  const post = vi.fn().mockResolvedValue({ ok: status === 200, status, json: async () => body });
  vi.stubGlobal('fetch', post);
  render(<MemoryRouter><CheckinPage /></MemoryRouter>);
  const submit = screen.getByRole('button', { name: /submit today/i });
  fireEvent.click(submit);

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(post).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/\/me\/daily-check$/), expect.objectContaining({ method: 'POST' }));
  expect(saveMorningDraft).toHaveBeenCalledWith(draft, expect.any(Function));
  expect(useMorningDraftStore.getState().draft).toEqual(draft);
  expect(clearMorningDraft).not.toHaveBeenCalled();
  expect(enqueue).not.toHaveBeenCalled();
  expect(sessionStorage.length).toBe(0);
  expect(screen.queryByRole('button', { name: /go to today/i })).toBeNull();
  if (status === 503) {
    expect(submit).toBeDisabled();
    expect(useAppUpdateState.getState().required).toBe(true);
  } else {
    expect(submit).toBeEnabled();
  }
});
