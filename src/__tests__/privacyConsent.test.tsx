// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import SettingsPage from '../routes/me/settings';
import { useAuthStore } from '../stores/useAuthStore';
import { firebaseService } from '../services/firebaseService';

// Mock routing
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

// Mock settings store
vi.mock('../stores/useSettingsStore', () => ({
  useSettingsStore: () => ({
    activeProductionId: 'DEFAULT_PROD',
    setActiveProductionId: vi.fn(),
  }),
}));

// Mock i18n
vi.mock('../i18n', () => ({
  useT: () => (key: string) => key,
  useI18nStore: () => ({
    lang: 'ko',
    setLang: vi.fn(),
  }),
}));

describe('SettingsPage - Privacy Consent Shield', () => {
  const mockUser = { uid: 'actor_test_123', email: 'actor@example.com' };
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders privacy toggle controls when the logged in user is an actor', async () => {
    // Setup Zustand store state for an actor
    useAuthStore.setState({
      user: mockUser as any,
      profile: {
        displayName: '배우테스트',
        role: 'actor',
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD'],
        privacySettings: {
          shareDetailedPain: true,
          shareCoachingMessage: false,
        },
      },
      loading: false,
    });

    render(<SettingsPage />);

    // Verify elements are present
    expect(screen.getByText('데이터 공유 동의')).toBeInTheDocument();
    expect(screen.getByText('상세 통증 부위 공유')).toBeInTheDocument();
    expect(screen.getByText('상세 코칭 피드백 공유')).toBeInTheDocument();

    // Verify initial values reflect privacySettings
    expect(screen.getByText('공유 중')).toBeInTheDocument(); // shareDetailedPain = true
    expect(screen.getByText('비공개')).toBeInTheDocument(); // shareCoachingMessage = false
  });

  it('updates state and syncs to firebase when privacy toggle is clicked', async () => {
    useAuthStore.setState({
      user: mockUser as any,
      profile: {
        displayName: '배우테스트',
        role: 'actor',
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD'],
        privacySettings: {
          shareDetailedPain: true,
          shareCoachingMessage: true,
        },
      },
      loading: false,
    });

    const syncSpy = vi.spyOn(firebaseService, 'syncUserProfile');

    render(<SettingsPage />);

    // Toggle detailed pain sharing (currently '공유 중' -> '비공개')
    const painToggle = screen.getByText('상세 통증 부위 공유');
    fireEvent.click(painToggle);

    await waitFor(() => {
      // Should invoke syncUserProfile on firebaseService
      expect(syncSpy).toHaveBeenCalledWith(mockUser.uid, expect.objectContaining({
        privacySettings: {
          shareDetailedPain: false,
          shareCoachingMessage: true,
        }
      }));
      // Should show success message
      expect(screen.getByText('개인정보 공유 설정이 저장되었습니다.')).toBeInTheDocument();
    });
  });

  it('hides privacy consent section if user is staff or admin', () => {
    // Setup Zustand store state for a staff
    useAuthStore.setState({
      user: mockUser as any,
      profile: {
        displayName: '스태프테스트',
        role: 'staff',
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD'],
      },
      loading: false,
    });

    render(<SettingsPage />);

    // Privacy consent section should not be rendered for staff/admin
    expect(screen.queryByText('데이터 공유 동의')).not.toBeInTheDocument();
  });
});
