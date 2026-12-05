// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import SettingsPage from '../routes/me/settings';
import { firebaseService } from '../services/firebaseService';
import { useAuthStore } from '../stores/useAuthStore';

const navigate = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
}));

const mockSettings = {
    activeProductionId: 'DEFAULT_PROD',
    setActiveProductionId: vi.fn(),
};

vi.mock('../stores/useSettingsStore', () => ({
  useSettingsStore: <T,>(selector: (state: typeof mockSettings) => T) => selector(mockSettings),
}));

vi.mock('../i18n', () => ({
  useT: () => (key: string) => key,
  useI18nStore: () => ({
    lang: 'ko',
    setLang: vi.fn(),
  }),
}));

describe('SettingsPage - Privacy and Health Sharing Entry', () => {
  const mockUser = { uid: 'actor_test_123', email: 'actor@example.com' };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('routes actor privacy controls through the health notes screen', () => {
    useAuthStore.setState({
      user: mockUser as unknown,
      profile: {
        displayName: '배우테스트',
        role: 'actor',
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD'],
      },
      loading: false,
    });

    render(<SettingsPage />);

    expect(screen.getByText('건강 메모와 공유 범위')).toBeInTheDocument();
    expect(screen.getByText('건강 메모 열기')).toBeInTheDocument();
    expect(screen.getByText('개인정보 원칙')).toBeInTheDocument();
    expect(screen.getByText(/다른 배우에게 공개하거나 순위 비교에 사용하지 않습니다/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('건강 메모 열기'));
    expect(navigate).toHaveBeenCalledWith('/me/health');
  });

  it('keeps the privacy principle visible for staff users', () => {
    useAuthStore.setState({
      user: mockUser as unknown,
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

    expect(screen.getByText('개인정보 원칙')).toBeInTheDocument();
    expect(screen.getByText(/다른 배우에게 공개하거나 순위 비교에 사용하지 않습니다/)).toBeInTheDocument();
  });

  it.each(['actor', 'trainer', 'admin'] as const)('uploads and saves a profile photo for %s accounts', async (role) => {
    useAuthStore.setState({
      user: mockUser as unknown,
      profile: {
        displayName: `${role} 테스트`,
        role,
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD'],
      },
      loading: false,
    });

    const { container } = render(<SettingsPage />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const photo = new File(['image'], 'profile.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [photo] } });

    await screen.findByText('프로필 사진이 저장되었습니다.');
    await waitFor(() => {
      expect(firebaseService.uploadUserPhoto).toHaveBeenCalledWith(mockUser.uid, photo);
      expect(firebaseService.syncUserProfile).toHaveBeenCalledWith(mockUser.uid, { photoURL: 'https://example.com/profile.jpg' });
    });
    expect(container.querySelector('.settings-avatar-img')).toHaveAttribute('src', 'https://example.com/profile.jpg');
  });
});
