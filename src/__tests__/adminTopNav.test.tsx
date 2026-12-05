// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminTopNav from '../components/ui/AdminTopNav';

const mockLogout = vi.fn();
let mockRole: 'admin' | 'staff' = 'staff';

const mockState = () => ({
    logout: mockLogout,
    profile: {
      role: mockRole,
      displayName: '강민균',
    },
});

vi.mock('../stores/useAuthStore', () => ({
  useAuthStore: <T,>(selector: (state: ReturnType<typeof mockState>) => T) => selector(mockState()),
}));

describe('AdminTopNav role-aware links', () => {
  function expectEveryNamedLinkHref(name: string, href: string) {
    const links = screen.getAllByRole('link', { name });
    expect(links.length).toBeGreaterThan(0);
    links.forEach((link) => expect(link).toHaveAttribute('href', href));
  }

  it('shows staff-safe Korean navigation for staff users', () => {
    mockRole = 'staff';

    render(
      <MemoryRouter>
        <AdminTopNav />
      </MemoryRouter>,
    );

    expect(screen.getByText(/TEAM CHIU/)).toBeInTheDocument();
    expectEveryNamedLinkHref('모니터', '/staff');
    expectEveryNamedLinkHref('멤버', '/staff/members');
    expectEveryNamedLinkHref('리포트', '/staff/report');
    expect(screen.queryByText('마이데이')).not.toBeInTheDocument();
    expect(screen.queryByText('오늘')).not.toBeInTheDocument();
    expect(screen.queryByText('개인')).not.toBeInTheDocument();
    expectEveryNamedLinkHref('설정', '/me/settings');
  });

  it('keeps admin-only Korean links for admin users', () => {
    mockRole = 'admin';

    render(
      <MemoryRouter>
        <AdminTopNav />
      </MemoryRouter>,
    );

    expect(screen.getByText(/관리자/)).toBeInTheDocument();
    expectEveryNamedLinkHref('모니터', '/staff');
    expectEveryNamedLinkHref('멤버', '/admin/members');
    expectEveryNamedLinkHref('리포트', '/staff/report');
    expectEveryNamedLinkHref('관리 센터', '/admin/control-center');
    expectEveryNamedLinkHref('설정', '/admin/settings');
  });
});
