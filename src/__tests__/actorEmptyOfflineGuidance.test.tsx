import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../stores/useAuthStore';
vi.mock('../hooks/useAppLifecycle', () => ({ useAppLifecycle: vi.fn() }));
vi.mock('../hooks/useOfflineSync', () => ({ useOfflineSync: vi.fn() }));
vi.mock('../components/ui/AppUpdatePrompt', () => ({ default: () => null }));
beforeEach(() => {
  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
  useAuthStore.setState({ user: null, profile: null, loading: true, contextSource: 'UNKNOWN', isLocked: true });
});
it('installed shell with no identity gives first-setup guidance before auth finishes', () => {
  render(<App />);
  expect(screen.getByRole('status')).toHaveTextContent('처음 사용하려면 인터넷 연결이 필요해요.');
  expect(screen.queryByText('시스템 연결 중...')).toBeNull();
  expect(screen.queryByText('오늘 체크 완료')).toBeNull();
});
