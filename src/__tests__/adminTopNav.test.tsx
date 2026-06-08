// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminTopNav from '../components/ui/AdminTopNav';

const mockLogout = vi.fn();
let mockRole: 'admin' | 'staff' = 'staff';

vi.mock('../stores/useAuthStore', () => ({
  useAuthStore: () => ({
    logout: mockLogout,
    profile: {
      role: mockRole,
      displayName: '강민균',
    },
  }),
}));

describe('AdminTopNav role-aware links', () => {
  it('shows staff-safe Korean navigation for staff users', () => {
    mockRole = 'staff';

    render(
      <MemoryRouter>
        <AdminTopNav />
      </MemoryRouter>,
    );

    expect(screen.getByText(/스태프/)).toBeInTheDocument();
    expect(screen.queryByText('멤버')).not.toBeInTheDocument();
    expect(screen.getByText('모니터').closest('a')).toHaveAttribute('href', '/staff');
    expect(screen.getByText('리포트').closest('a')).toHaveAttribute('href', '/staff/report');
    expect(screen.queryByText('마이데이')).not.toBeInTheDocument();
    expect(screen.queryByText('오늘')).not.toBeInTheDocument();
    expect(screen.queryByText('개인')).not.toBeInTheDocument();
    expect(screen.getByText('설정').closest('a')).toHaveAttribute('href', '/me/settings');
  });

  it('keeps admin-only Korean links for admin users', () => {
    mockRole = 'admin';

    render(
      <MemoryRouter>
        <AdminTopNav />
      </MemoryRouter>,
    );

    expect(screen.getByText(/관리자/)).toBeInTheDocument();
    expect(screen.getByText('멤버').closest('a')).toHaveAttribute('href', '/admin/members');
    expect(screen.getByText('리포트').closest('a')).toHaveAttribute('href', '/staff/report');
    expect(screen.getByText('설정').closest('a')).toHaveAttribute('href', '/admin/settings');
  });
});
