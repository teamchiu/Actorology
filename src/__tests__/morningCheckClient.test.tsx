// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MorningCheckPage from '../components/actor/MorningCheckPage';
import { useAuthStore } from '../stores/useAuthStore';
import { useMorningDraftStore } from '../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { submitDailyCheck } from '../services/checkinSubmission';
import { readCheckinSlot } from '../features/records/recordsGateway';
import { ApiError } from '../api/apiClient';
import { getMorningServerDate } from '../services/morningCheck';
import { clearMorningDraft, type MorningDraft } from '../utils/encryptedMorningDraft';

vi.mock('../features/records/recordsGateway', () => ({ readCheckinSlot: vi.fn() }));
vi.mock('../utils/encryptedMorningDraft', () => ({ saveMorningDraft: vi.fn().mockResolvedValue(undefined),
  loadMorningDraft: vi.fn().mockResolvedValue(null), clearMorningDraft: vi.fn().mockResolvedValue(true),
  clearMorningDraftsForActor: vi.fn().mockResolvedValue(undefined) }));
const date = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const draft = (): MorningDraft => ({ format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: 'ASDC_MORNING_V1',
  actorId: 'synthetic-morning-client', productionId: 'synthetic-production', instanceId: 'instance', revision: crypto.randomUUID(),
  step: 3, answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 487 },
    support_request_status: { responseState: 'ANSWERED', value: 'NO' } },
  draftCreatedAt: Date.now(), lastEditedAt: Date.now(), localUxDate: date(), serverSubmissionDay: date() });
beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  useAuthStore.setState({ user: { uid: 'synthetic-morning-client' } as never,
    profile: { role: 'actor', status: 'approved', productionIds: ['synthetic-production'], activeProductionId: 'synthetic-production' } as never,
    isLocked: false, loading: false, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
  useMorningDraftStore.setState({ draft: draft(), loading: false, storageFailed: false, restored: false });
  vi.mocked(readCheckinSlot).mockResolvedValue({ legacy: false });
});
async function start() {
  render(<MemoryRouter><MorningCheckPage /></MemoryRouter>);
  await waitFor(() => expect(screen.queryByRole('checkbox')).toBeNull());
  return screen.getByRole('button', { name: '오늘 체크 완료하기' });
}
for (const status of [429, 422, 503, 500]) it(`SYNTHETIC_MOCK ${status} retains draft and never announces success`, async () => {
  vi.mocked(submitDailyCheck).mockRejectedValueOnce(new ApiError(status, 'SYNTHETIC_ERROR', 'SYNTHETIC_ERROR'));
  fireEvent.click(await start());
  await screen.findByRole('alert');
  expect(useMorningDraftStore.getState().draft?.answers.sleep_duration_min).toEqual({ responseState: 'ANSWERED', value: 487 });
  expect(clearMorningDraft).not.toHaveBeenCalled();
  expect(screen.queryByRole('heading', { name: '오늘 체크 완료', exact: true })).toBeNull();
});
it('SYNTHETIC_MOCK response identity rejection retains the exact draft', async () => {
  vi.mocked(submitDailyCheck).mockRejectedValueOnce(new ApiError(422, 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH'));
  const revision = useMorningDraftStore.getState().draft?.revision;
  fireEvent.click(await start()); await screen.findByRole('alert');
  expect(useMorningDraftStore.getState().draft?.revision).toBe(revision); expect(clearMorningDraft).not.toHaveBeenCalled();
});
it('requires review on date crossover before sending anything', async () => {
  useMorningDraftStore.setState({ draft: { ...draft(), localUxDate: '1999-01-01' } });
  render(<MemoryRouter><MorningCheckPage /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: '오늘 체크 완료하기' }));
  await screen.findByRole('alert'); expect(submitDailyCheck).not.toHaveBeenCalled(); expect(clearMorningDraft).not.toHaveBeenCalled();
});
it('unknown partial day remains a review requirement even when device date matches the server', async () => {
  useMorningDraftStore.setState({ draft: { ...draft(), serverSubmissionDay: undefined } });
  render(<MemoryRouter><MorningCheckPage /></MemoryRouter>);
  await waitFor(() => expect(screen.getByRole('checkbox')).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: '오늘 체크 완료하기' }));
  await screen.findByRole('alert'); expect(submitDailyCheck).not.toHaveBeenCalled(); expect(clearMorningDraft).not.toHaveBeenCalled();
});
it('old-day partial is sent only after explicit review, with a fresh server identity and retained original UX date', async () => {
  useMorningDraftStore.setState({ draft: { ...draft(), localUxDate: '1999-01-01', serverSubmissionDay: '1999-01-01' } });
  vi.mocked(submitDailyCheck).mockResolvedValueOnce({ success: true, existing: false, date: date(), metrics: { date: date() } } as never);
  render(<MemoryRouter><MorningCheckPage /></MemoryRouter>);
  await waitFor(() => expect(screen.getByRole('checkbox')).toBeInTheDocument());
  expect(submitDailyCheck).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: '오늘 체크 완료하기' }));
  await screen.findByRole('heading', { name: '오늘 체크 완료', exact: true });
  expect(submitDailyCheck).toHaveBeenCalledWith(expect.objectContaining({date:'1999-01-01'}),date());
});
it('rechecks the fresh server day before sending if midnight passed after the review rendered', async () => {
  const button = await start();
  vi.mocked(getMorningServerDate).mockResolvedValueOnce('2099-01-01');
  fireEvent.click(button); await screen.findByText('촬영일이 바뀌었어요. 답변을 다시 확인한 뒤 제출해 주세요.');
  expect(submitDailyCheck).not.toHaveBeenCalled(); expect(clearMorningDraft).not.toHaveBeenCalled();
  expect(screen.getByRole('checkbox')).not.toBeChecked(); expect(useMorningDraftStore.getState().draft).not.toBeNull();
});
it('rapid repeated submit has one in-flight request and clears only after verified acknowledgement', async () => {
  let resolve!: (value: unknown) => void;
  vi.mocked(submitDailyCheck).mockImplementationOnce(() => new Promise(done => { resolve = done; }) as never);
  const button = await start(); fireEvent.click(button); fireEvent.click(button);
  await waitFor(() => expect(submitDailyCheck).toHaveBeenCalledTimes(1)); expect(clearMorningDraft).not.toHaveBeenCalled();
  resolve({ success: true, existing: false, userId: 'synthetic-morning-client', productionId: 'synthetic-production',
    date: date(), questionnaireVersion: 'ASDC_MORNING_V1', metrics: { date: date() } });
  await screen.findByRole('heading', { name: '오늘 체크 완료', exact: true }); expect(clearMorningDraft).toHaveBeenCalledTimes(1);
});

it('retains the draft and skips today lookup and submission if the fresh server day is unknown', async () => {
  const button = await start();
  vi.mocked(getMorningServerDate).mockResolvedValueOnce(null);
  fireEvent.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent('서버 촬영일을 확인하지 못했어요');
  expect(readCheckinSlot).not.toHaveBeenCalled();
  expect(submitDailyCheck).not.toHaveBeenCalled();
  expect(clearMorningDraft).not.toHaveBeenCalled();
  expect(useMorningDraftStore.getState().draft).not.toBeNull();
});

it.each([
  ['YES', undefined, undefined],
  ['YES', '사용자가 작성한 노트', '사용자가 작성한 노트'],
  ['NO', '이전 초안에 남은 노트', undefined],
] as const)('uses the same online and queued answers for support %s and note %s', async (support, note, expectedNote) => {
  const original = draft();
  original.answers.support_request_status = { responseState: 'ANSWERED', value: support };
  if (note) original.answers.support_request_note = { responseState: 'ANSWERED', value: note };
  original.bodyCondition = { regions: ['neck'], symptoms: ['tightness'], impacts: ['movement'] };
  useMorningDraftStore.setState({ draft: original });
  vi.mocked(submitDailyCheck).mockResolvedValueOnce({ success: true, userId: original.actorId,
    productionId: original.productionId, date: date(), metrics: { date: date() } } as never);

  fireEvent.click(await start());
  await waitFor(() => expect(submitDailyCheck).toHaveBeenCalledTimes(1));
  const [online] = vi.mocked(submitDailyCheck).mock.calls[0];
  expect(online.answers).toEqual({ sleep_duration_min: original.answers.sleep_duration_min,
    support_request_status: original.answers.support_request_status,
    ...(expectedNote === undefined ? {} : { support_request_note: { responseState: 'ANSWERED', value: expectedNote } }) });
  expect(online).not.toHaveProperty('bodyCondition');
  await screen.findByRole('heading', { name: '오늘 체크 완료', exact: true });
  cleanup();

  useMorningDraftStore.setState({ draft: original });
  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue').mockResolvedValue(undefined);
  try {
    const offline = render(<MemoryRouter><MorningCheckPage /></MemoryRouter>);
    fireEvent.click(await offline.findByRole('checkbox'));
    fireEvent.click(offline.getByRole('button', { name: '오늘 체크 완료하기' }));
    await waitFor(() => expect(enqueue).toHaveBeenCalledTimes(1));
    expect(enqueue).toHaveBeenCalledWith({ ...online, partialDraftRevision: original.revision,
      partialDraftInstanceId: original.instanceId, serverSubmissionDay: original.serverSubmissionDay });
  } finally {
    enqueue.mockRestore();
  }
});
it('existing immutable record does not discard the newly written draft or claim new support capture', async () => {
  vi.mocked(submitDailyCheck).mockResolvedValueOnce({ success: true, existing: true, date: date(), metrics: { date: date() } } as never);
  fireEvent.click(await start()); await screen.findByText(/방금 작성한 변경사항은 추가되지/);
  expect(clearMorningDraft).not.toHaveBeenCalled(); expect(useMorningDraftStore.getState().draft).not.toBeNull();
});
it('verified server success remains success if local cleanup fails, with an explicit notice', async () => {
  vi.mocked(clearMorningDraft).mockRejectedValueOnce(new Error('SYNTHETIC_STORAGE_FAILURE'));
  vi.mocked(submitDailyCheck).mockResolvedValueOnce({ success: true, existing: false, date: date(), metrics: { date: date() } } as never);
  fireEvent.click(await start()); await screen.findByRole('heading', { name: '오늘 체크 완료', exact: true });
  await screen.findByText(/기기에 남은 임시 답변 정리를 확인하지/); expect(useMorningDraftStore.getState().draft).not.toBeNull();
});
