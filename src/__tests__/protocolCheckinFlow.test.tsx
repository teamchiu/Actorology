// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { User } from 'firebase/auth';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CheckinWizard from '../features/checkin/CheckinWizard';
import { changeAnswer, serializeMorning } from '../features/checkin/checkinRules';
import { createDraftPersistence } from '../features/checkin/draftPersistence';
import { useCheckin } from '../features/checkin/useCheckin';
import { submitDailyCheck } from '../services/checkinSubmission';
import { readCheckinSlot } from '../features/records/recordsGateway';
import { getMorningServerDate } from '../services/morningCheck';
import { useAuthStore } from '../stores/useAuthStore';
import { useMorningDraftStore } from '../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { clearMorningDraft, loadMorningDraft, saveMorningDraft, type MorningDraft } from '../utils/encryptedMorningDraft';

vi.mock('../features/records/recordsGateway', () => ({ readCheckinSlot: vi.fn() }));
vi.mock('../utils/encryptedMorningDraft', () => ({
  saveMorningDraft: vi.fn(), loadMorningDraft: vi.fn(), clearMorningDraft: vi.fn(), clearMorningDraftsForActor: vi.fn(),
}));

const uid = 'synthetic-protocol-checkin';
const productionId = 'synthetic-production';
const nextProductionId = 'synthetic-production-next';
const day = '2026-12-03';
const nextDay = '2026-12-04';
const save = vi.mocked(saveMorningDraft);
const load = vi.mocked(loadMorningDraft);
const send = vi.mocked(submitDailyCheck);
const serverDay = vi.mocked(getMorningServerDate);

function draft(overrides: Partial<MorningDraft> = {}): MorningDraft {
  return {
    format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: 'ASDC_MORNING_V1', actorId: uid, productionId,
    instanceId: 'instance', revision: 'initial', step: 3, draftCreatedAt: 1, lastEditedAt: 2,
    localUxDate: day, serverSubmissionDay: day, answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 0 } },
    ...overrides,
  };
}

function deferredSave() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

function wizard() {
  return render(<MemoryRouter><CheckinWizard /></MemoryRouter>);
}

async function hook() {
  const view = renderHook(() => useCheckin(uid, productionId));
  await act(async () => {});
  return view.result;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  useAuthStore.setState({ user: { uid } as User,
    profile: { role: 'actor', status: 'approved', productionIds: [productionId, nextProductionId], activeProductionId: productionId } as NonNullable<ReturnType<typeof useAuthStore.getState>['profile']>,
    isLocked: false, loading: false, contextSource: 'ONLINE_SERVER_VERIFIED_NOW', offlineContext: null });
  useMorningDraftStore.setState({ draft: draft(), loading: false, storageFailed: false, restored: false });
  save.mockReset().mockResolvedValue(undefined);
  load.mockReset().mockResolvedValue(null);
  serverDay.mockReset().mockResolvedValue(day);
  send.mockReset().mockImplementation(async (payload, expectedDate = day) => ({
    success: true, existing: true, userId: payload.userId, productionId: payload.productionId, date: expectedDate,
    questionnaireVersion: payload.questionnaireVersion, metrics: { date: expectedDate } as Awaited<ReturnType<typeof submitDailyCheck>>['metrics'],
  }));
  vi.mocked(readCheckinSlot).mockResolvedValue({ legacy: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('starts a new check-in without selected answers or plaintext draft storage', async () => {
  useMorningDraftStore.setState({ draft: null });
  const current = await hook();
  expect(current.current.answers).toEqual({});
  expect(current.current.step).toBe(0);
  expect(save).not.toHaveBeenCalled();

  await act(async () => {
    current.current.answer('sleep_duration_min', { responseState: 'ANSWERED', value: 480 });
    await current.current.onNextStep(1);
  });
  expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    actorId: uid, productionId, step: 1,
    answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 480 } },
  }), expect.any(Function));
  expect(localStorage.getItem('checkinDraft')).toBeNull();
});

it('keeps the check-in render stable when the window confirms the verified bootstrap day', async () => {
  useAuthStore.setState({ offlineContext: {
    schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1', actorUid: uid, productionId,
    membershipVerified: true, consentVersion: 'v1', lastVerifiedAt: Date.now(), serverSubmissionDay: day,
  } });
  let confirmDay!: (date: string) => void;
  serverDay.mockImplementationOnce(() => new Promise(resolve => { confirmDay = resolve; }));
  const view = renderHook(() => useCheckin(uid, productionId));
  expect(view.result.current.crossover).toBe(false);
  const beforeConfirmation = view.result.current;
  await act(async () => confirmDay(day));
  expect(view.result.current).toBe(beforeConfirmation);
});

it('updates the slider immediately and saves only the latest revision after 350 ms of inactivity', async () => {
  vi.useFakeTimers();
  useMorningDraftStore.setState({ draft: draft({ step: 0 }) });
  wizard();
  const slider = screen.getByRole('slider');
  fireEvent.change(slider, { target: { value: '420' } });
  expect(slider).toHaveValue('420');
  await act(() => vi.advanceTimersByTimeAsync(200));
  fireEvent.change(slider, { target: { value: '455' } });
  expect(slider).toHaveValue('455');
  await act(() => vi.advanceTimersByTimeAsync(349));
  expect(save).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 455 } },
  }), expect.any(Function));
});

it('navigates immediately and flushes the latest text and next step without waiting for the debounce', async () => {
  vi.useFakeTimers();
  useMorningDraftStore.setState({ draft: draft({ step: 2, answers: { support_request_status: { responseState: 'ANSWERED', value: 'YES' } } }) });
  const pending = deferredSave();
  save.mockReturnValueOnce(pending.promise);
  wizard();
  const note = screen.getByRole('textbox');
  fireEvent.change(note, { target: { value: 'A' } });
  fireEvent.change(note, { target: { value: 'AB' } });
  expect(note).toHaveValue('AB');
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button').at(-1)!);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4');
  await act(async () => {});
  expect(save).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(24));
  expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ step: 3,
    answers: expect.objectContaining({ support_request_note: { responseState: 'ANSWERED', value: 'AB' } }),
  }), expect.any(Function));
  await act(async () => { pending.resolve(); });
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4');
  await act(() => vi.advanceTimersByTimeAsync(350));
  expect(save).toHaveBeenCalledTimes(1);
});

it('shows a storage warning without blocking the next step or discarding answers', async () => {
  useMorningDraftStore.setState({ draft: draft({ step: 0 }) });
  save.mockRejectedValueOnce(new Error('synthetic disk failure'));
  wizard();
  fireEvent.change(screen.getByRole('slider'), { target: { value: '420' } });
  fireEvent.click(screen.getByRole('button', { name: '다음', exact: true }));
  expect(screen.getByRole('progressbar', { name: '2 / 4' })).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('기기 저장을 확인하지 못했어요. 화면의 답변은 유지됩니다.');
  expect(screen.getByRole('progressbar', { name: '2 / 4' })).toBeInTheDocument();
  expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ step: 1,
    answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 420 } },
  }), expect.any(Function));
});

it('returns to Sleep while the next-step write is in flight and restores the latest step after remount', async () => {
  vi.useFakeTimers();
  const previousLang = useSettingsStore.getState().lang;
  useSettingsStore.getState().setLang('en');
  useMorningDraftStore.setState({ draft: draft({ step: 0 }) });
  const pending = deferredSave();
  let persisted: MorningDraft | null = null;
  save.mockImplementation(async snapshot => {
    if (snapshot.step === 1) await pending.promise;
    persisted = snapshot;
  });
  try {
    const view = wizard();
    const preset = screen.getByRole('button', { name: '8 hr', exact: true });
    fireEvent.click(preset);
    fireEvent.click(screen.getByRole('button', { name: 'Next', exact: true }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
    expect(screen.queryByRole('button', { name: '8 hr', exact: true })).not.toBeInTheDocument();
    expect(view.container.querySelector('.morning-check__condition-rest')).toHaveAttribute('data-prioritize-first', 'true');
    await act(() => vi.advanceTimersByTimeAsync(24));
    expect(view.container.querySelector('.morning-check__condition-rest')).toHaveAttribute('data-prioritize-first', 'true');
    expect(save.mock.calls.map(([value]) => value.step)).toEqual([1]);

    fireEvent.click(screen.getByRole('button', { name: 'Back', exact: true }));
    expect(screen.getByRole('heading', { name: 'Sleep', exact: true })).toBeVisible();
    expect(view.container.querySelector('.morning-check__condition-rest')).toHaveAttribute('data-prioritize-first', 'false');
    expect(screen.getByRole('button', { name: '8 hr', exact: true })).toBe(preset);
    expect(save.mock.calls.map(([value]) => value.step)).toEqual([1]);
    await act(async () => {
      pending.resolve();
      await vi.advanceTimersByTimeAsync(24);
    });
    expect(save.mock.calls.map(([value]) => value.step)).toEqual([1, 0]);
    expect(persisted).toMatchObject({ step: 0, answers: { sleep_duration_min: { value: 480 } } });

    view.unmount();
    useMorningDraftStore.getState().resetSession();
    load.mockImplementation(async () => persisted);
    wizard();
    await act(async () => {});
    expect(screen.getByRole('button', { name: '8 hr', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Sleep', exact: true })).toBeVisible();
  } finally {
    act(() => useSettingsStore.getState().setLang(previousLang));
  }
});

it('cancels the deferred cards when Back is clicked before the reveal', async () => {
  vi.useFakeTimers();
  const previousLang = useSettingsStore.getState().lang;
  useSettingsStore.getState().setLang('en');
  useMorningDraftStore.setState({ draft: draft({ step: 0 }) });
  try {
    const view = wizard();
    const condition = () => view.container.querySelector('.morning-check__condition-rest');

    fireEvent.click(screen.getByRole('button', { name: 'Next', exact: true }));
    await act(() => vi.advanceTimersByTimeAsync(24));
    fireEvent.click(screen.getByRole('button', { name: 'Back', exact: true }));
    await act(() => vi.advanceTimersByTimeAsync(24));
    fireEvent.click(screen.getByRole('button', { name: 'Next', exact: true }));

    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(condition()).toHaveAttribute('data-prioritize-first', 'true');
    await act(() => vi.advanceTimersByTimeAsync(50));
    expect(condition()).toHaveAttribute('data-prioritize-first', 'false');
  } finally {
    act(() => useSettingsStore.getState().setLang(previousLang));
  }
});

it('keeps the step flush pending through the animation frame and until the write completes', async () => {
  vi.useFakeTimers();
  let frame!: FrameRequestCallback;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { frame = callback; return 1; });
  const write = deferredSave();
  const saveAfterPaint = vi.fn(() => write.promise);
  const persistence = createDraftPersistence(() => true, vi.fn(), { save: saveAfterPaint });
  const completed = vi.fn();
  const flush = persistence.flushNow(draft({ step: 0 }), { deferUntilPaint: true }).then(completed);

  await vi.advanceTimersByTimeAsync(120);
  frame(120);
  await Promise.resolve();
  expect(saveAfterPaint).not.toHaveBeenCalled();
  expect(completed).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(saveAfterPaint).toHaveBeenCalledOnce();
  expect(completed).not.toHaveBeenCalled();

  write.resolve();
  await flush;
  expect(completed).toHaveBeenCalledOnce();
  persistence.dispose();
});

it('pagehide releases queued step writes without waiting for an animation frame', async () => {
  vi.useFakeTimers();
  const current = await hook();
  let next!: Promise<void>;
  act(() => { next = current.current.onNextStep(0); });
  await act(async () => {});
  expect(save).not.toHaveBeenCalled();

  await act(async () => {
    window.dispatchEvent(new Event('pagehide'));
    await next;
  });
  expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ step: 0 }), expect.any(Function));
});

it.each(['online', 'offline'] as const)('locks %s submission through a delayed flush and permits retry after failure', async mode => {
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue').mockResolvedValue(undefined);
  const transport = mode === 'online' ? send : enqueue;
  transport.mockRejectedValueOnce(new Error('synthetic transport failure'));
  if (mode === 'offline') useAuthStore.setState({ contextSource: 'OFFLINE_VERIFIED_CONTEXT' });
  const current = await hook();
  const pending = deferredSave();
  save.mockReturnValueOnce(pending.promise);
  let submission!: Promise<void>;
  act(() => { submission = current.current.submit(); void current.current.submit(); });
  expect(current.current.submitting).toBe(true);
  expect(transport).not.toHaveBeenCalled();
  await act(async () => { pending.resolve(); await submission; });
  expect(transport).toHaveBeenCalledTimes(1);
  expect(mode === 'online' ? enqueue : send).not.toHaveBeenCalled();
  expect(current.current.completion).toBeNull();
  expect(current.current.submitting).toBe(false);
  await act(async () => { await current.current.submit(); });
  expect(transport).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenCalledTimes(1);
  expect(current.current.completion?.pending).toBe(mode === 'offline');
});

it('reports an online flush failure and submits once anyway', async () => {
  const current = await hook();
  save.mockRejectedValueOnce(new Error('synthetic disk failure'));
  await act(async () => { await current.current.submit(); });
  expect(current.current.storageError).toBeTruthy();
  expect(send).toHaveBeenCalledTimes(1);
  expect(current.current.completion).toMatchObject({ pending: false, notice: expect.stringContaining(current.current.storageError) });
});

it('blocks offline enqueue and pending success after a flush failure and allows retry', async () => {
  useAuthStore.setState({ contextSource: 'OFFLINE_VERIFIED_CONTEXT' });
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue').mockResolvedValue(undefined);
  const current = await hook();
  save.mockRejectedValueOnce(new Error('synthetic disk failure'));
  await act(async () => { await current.current.submit(); });
  expect(enqueue).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
  expect(current.current.storageError).toBeTruthy();
  expect(current.current.completion).toBeNull();
  expect(current.current.submitting).toBe(false);
  await act(async () => { await current.current.submit(); });
  expect(enqueue).toHaveBeenCalledTimes(1);
  expect(current.current.completion).toMatchObject({ pending: true });
});

it.each(['scope change', 'unmount'])('disposes the debounce on %s without storing another revision', async action => {
  vi.useFakeTimers();
  useMorningDraftStore.setState({ draft: draft({ step: 0 }) });
  const view = wizard();
  fireEvent.change(screen.getByRole('slider'), { target: { value: '390' } });
  if (action === 'unmount') view.unmount();
  else await act(async () => {
    const profile = useAuthStore.getState().profile;
    if (!profile) throw new Error('Missing synthetic profile');
    useAuthStore.setState({ profile: { ...profile, activeProductionId: nextProductionId } });
  });
  await act(() => vi.advanceTimersByTimeAsync(351));
  expect(save).not.toHaveBeenCalled();
  if (action === 'scope change') expect(load).toHaveBeenCalledWith(uid, nextProductionId);
});

it('deduplicates hidden and pagehide flushes for the same revision', async () => {
  vi.useFakeTimers();
  useMorningDraftStore.setState({ draft: draft({ step: 0 }) });
  wizard();
  const pending = deferredSave();
  save.mockReturnValueOnce(pending.promise);
  fireEvent.change(screen.getByRole('slider'), { target: { value: '390' } });
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
  });
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => { pending.resolve(); });
  await act(() => vi.advanceTimersByTimeAsync(350));
  expect(save).toHaveBeenCalledTimes(1);
});

it('serializes a newer flush behind a failed old write without retrying the obsolete revision', async () => {
  const firstSave = deferredSave();
  const write = vi.fn<(value: MorningDraft) => Promise<void>>().mockReturnValueOnce(firstSave.promise).mockResolvedValue(undefined);
  const persistence = createDraftPersistence(() => true, vi.fn(), { save: write });
  const first = persistence.flushNow(draft({ revision: 'older' }));
  const failure = expect(first).rejects.toThrow('older write failed');
  await Promise.resolve();
  await Promise.resolve();
  const second = persistence.flushNow(draft({ revision: 'newer' }));
  expect(write.mock.calls.map(([value]) => value.revision)).toEqual(['older']);
  firstSave.reject(new Error('older write failed'));
  await failure;
  await second;
  await persistence.flushNow();
  expect(write.mock.calls.map(([value]) => value.revision)).toEqual(['older', 'newer']);
  persistence.dispose();
});

it('clears YES-only support answers on NO and does not resurrect them on YES', () => {
  const yes = { responseState: 'ANSWERED', value: 'YES' } as const;
  const no = { responseState: 'ANSWERED', value: 'NO' } as const;
  const note = { responseState: 'ANSWERED', value: 'actor-authored only' } as const;
  let answers = changeAnswer(draft().answers, 'support_request_status', yes);
  answers = changeAnswer(answers, 'support_request_note', note);
  answers = changeAnswer(answers, 'preferred_support_timing', { responseState: 'ANSWERED', value: 'DURING_BREAK' });
  expect(serializeMorning(draft({ answers })).answers.support_request_note).toEqual(note);
  answers = changeAnswer(answers, 'support_request_status', no);
  expect(answers).not.toHaveProperty('support_request_note');
  expect(answers).not.toHaveProperty('preferred_support_timing');
  expect(changeAnswer(answers, 'support_request_status', yes)).toEqual({ ...draft().answers, support_request_status: yes });
});

it('preserves zero, missing and omitted answers identically online and in the offline queue, without synthesizing notes', async () => {
  const answers = { ...draft().answers, sleep_quality: { responseState: 'MISSING', missingCode: 'SL_NO_MAIN_SLEEP' },
    support_request_status: { responseState: 'ANSWERED', value: 'YES' },
    support_request_note: { responseState: 'ANSWERED', value: 'actor-authored only' } } satisfies MorningDraft['answers'];
  const original = draft({ answers, bodyCondition: { regions: ['neck'], symptoms: ['tightness'], impacts: ['movement'] } });
  useMorningDraftStore.setState({ draft: original });
  const current = await hook();
  await act(async () => { await current.current.submit(); });
  const [online] = send.mock.calls[0];
  expect(online.answers).toEqual(answers);
  expect(online.answers).not.toHaveProperty('fatigue_current');
  expect(online).not.toHaveProperty('bodyCondition');
  cleanup();
  useAuthStore.setState({ contextSource: 'OFFLINE_VERIFIED_CONTEXT' });
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue').mockResolvedValue(undefined);
  const offline = await hook();
  await act(async () => { await offline.current.submit(); });
  expect(enqueue).toHaveBeenCalledExactlyOnceWith({ ...online, partialDraftRevision: original.revision,
    partialDraftInstanceId: original.instanceId, serverSubmissionDay: original.serverSubmissionDay });
});

it('requires a fresh review after midnight and keeps the original UX date in the payload', async () => {
  const current = await hook();
  serverDay.mockResolvedValue(nextDay);
  await act(async () => { await current.current.submit(); });
  expect(current.current.crossover).toBe(true);
  expect(current.current.crossoverReviewed).toBe(false);
  expect(send).not.toHaveBeenCalled();
  await act(async () => { await current.current.submit(); });
  expect(send).not.toHaveBeenCalled();
  act(() => current.current.reviewDate(true));
  await act(async () => { await current.current.submit(); });
  expect(send).toHaveBeenCalledExactlyOnceWith(serializeMorning(draft()), nextDay);
});

it('reports unreadable ciphertext without overwriting or deleting it and can restore a readable draft', async () => {
  useMorningDraftStore.setState({ draft: null });
  load.mockRejectedValueOnce(new Error('DECRYPTION_FAILED')).mockResolvedValueOnce(draft({ step: 0 }));
  const view = wizard();
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(useMorningDraftStore.getState().restored).toBe(false);
  expect(clearMorningDraft).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
  view.unmount();
  wizard();
  expect(await screen.findByRole('slider')).toHaveValue('0');
  expect(useMorningDraftStore.getState().restored).toBe(true);
  expect(screen.queryByRole('alert')).toBeNull();
});
