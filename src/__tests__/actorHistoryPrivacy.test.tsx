import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TrendsPage from '../routes/me/trends';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { firebaseService } from '../services/firebaseService';
import { useI18nStore } from '../i18n';
beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: {uid:'synthetic-A'} as never,
    profile: {role:'actor',consentVersion:'v1',productionIds:['production-A'],activeProductionId:'production-A'} as never });
  useSettingsStore.setState({activeProductionId:'unauthorized-production'});
  useI18nStore.setState({ lang: 'ko' });
});
it('uses the metadata-only projection and never retains or renders health/support payload', async () => {
  vi.mocked(firebaseService.getRecentSubmissionDates).mockResolvedValue([{date:'2026-10-01',
    answers:{fatigue:987,mentalTension:986,energyLevel:985,perceivedRecovery:984,focusArea:'PRIVATE_AREA',sceneDemand:983},
    support_request_note:'PRIVATE_NOTE',readiness:982} as never]);
  const view=render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await screen.findByText('2026-10-01');
  expect(firebaseService.getRecentSubmissionDates).toHaveBeenCalledWith('synthetic-A','production-A');
  expect(firebaseService.getRecentCheckins).not.toHaveBeenCalled();
  expect(view.container.querySelectorAll('dt,dd')).toHaveLength(0);
  expect(view.container.innerHTML).not.toMatch(/PRIVATE_|987|986|985|984|983|982|fatigue|support_request_note|readiness/);
});
it('hides an old actor response immediately on scope switch and rejects its late result', async () => {
  let resolve!: (value: Array<{date:string}>)=>void;
  vi.mocked(firebaseService.getRecentSubmissionDates).mockImplementationOnce(()=>new Promise(done=>{resolve=done;})).mockResolvedValue([]);
  render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await waitFor(()=>expect(resolve).toBeDefined());
  act(()=>useAuthStore.setState({user:{uid:'synthetic-B'} as never,
    profile:{role:'actor',consentVersion:'v1',productionIds:['production-B'],activeProductionId:'production-B'} as never}));
  await act(async()=>resolve([{date:'1999-01-01'}]));
  await screen.findByText('표시할 제출 기록이 없습니다.');
  expect(screen.queryByText('1999-01-01')).toBeNull();
  expect(firebaseService.getRecentSubmissionDates).toHaveBeenCalledWith('synthetic-B','production-B');
});
it('does not read records without an authorized production', async () => {
  useAuthStore.setState({profile:{role:'actor',consentVersion:'v1',productionIds:[]} as never});
  render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await screen.findByText('표시할 제출 기록이 없습니다.');
  expect(firebaseService.getRecentSubmissionDates).not.toHaveBeenCalled();
});

it('renders an existing history error in the new language without fetching again', async () => {
  vi.mocked(firebaseService.getRecentSubmissionDates).mockRejectedValueOnce(new Error('Unavailable'));
  render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await screen.findByText('기록을 불러오지 못했습니다.');
  act(() => useI18nStore.setState({ lang: 'en' }));
  await screen.findByText('Could not load records.');
  expect(firebaseService.getRecentSubmissionDates).toHaveBeenCalledTimes(1);
});
