// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { AuthScreen } from '../components/auth/AuthScreen';

// Mock Firebase Config
vi.mock('../firebase/config', () => ({
  auth: { currentUser: null },
  db: {} as unknown
}));

// Mock Auth Store actions
const mockSignIn = vi.fn();
const mockSignUp = vi.fn();

const mockState = {
    signIn: mockSignIn,
    signUp: mockSignUp,
    user: null,
    profile: null,
    loading: false,
};

vi.mock('../stores/useAuthStore', () => ({
  useAuthStore: vi.fn(<T,>(selector: (state: typeof mockState) => T) => selector(mockState)),
}));

describe('AuthScreen Transitions and Intermediate Cards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('renders landing page initially and allows navigating to login', async () => {
    render(<AuthScreen />);

    // Verify landing page content
    expect(screen.getAllByText(/TEAM CHIU/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: '본인 확인' })).toBeInTheDocument();

    // Go to login form
    fireEvent.click(screen.getByRole('button', { name: '본인 확인' }));
    
    // Verify login form elements (use waitFor since state updates are async)
    await waitFor(() => {
      expect(screen.getAllByText(/로그인/i).length).toBeGreaterThan(0);
      expect(screen.getByPlaceholderText(/이메일 입력/i)).toBeInTheDocument();
    });
  });

  it('displays WRONG PASSWORD error card on invalid password login', async () => {
    // Mock location
    window.history.pushState({}, '', '/login');
    
    // Mock signIn to throw wrong-password error
    mockSignIn.mockRejectedValue({ code: 'auth/wrong-password', message: 'Wrong password' });

    render(<AuthScreen />);

    // Fill form
    fireEvent.change(screen.getByPlaceholderText(/이메일 입력/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText(/비밀번호 입력/i), { target: { value: 'password123' } });

    // Submit
    fireEvent.click(screen.getByText(/본인 확인/i));

    // Wait for the error to show up
    await waitFor(() => {
      expect(screen.getByText('이메일 또는 비밀번호가 맞지 않습니다.')).toBeInTheDocument();
    });

    // Form should be visible
    expect(screen.getByPlaceholderText(/이메일 입력/i)).toBeInTheDocument();
  });

  it('displays IDENTITY NOT FOUND error card and allows navigating to register', async () => {
    // Mock location
    window.history.pushState({}, '', '/login');

    // Mock signIn to throw user-not-found error
    mockSignIn.mockRejectedValue({ code: 'auth/user-not-found', message: 'User not found' });

    render(<AuthScreen />);

    // Fill form
    fireEvent.change(screen.getByPlaceholderText(/이메일 입력/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText(/비밀번호 입력/i), { target: { value: 'password123' } });

    // Submit
    fireEvent.click(screen.getByText(/본인 확인/i));

    // Wait for the error to show up
    await waitFor(() => {
      expect(screen.getByText('등록된 계정이 없습니다. 먼저 접근 요청을 진행해 주세요.')).toBeInTheDocument();
    });

    // Click register button (ModeButton)
    fireEvent.click(screen.getByText('접근 요청'));

    // Sign up form should be visible
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/이름 입력/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/프로덕션명 입력/i)).toBeInTheDocument();
    });
  });

  it('displays EMAIL ALREADY IN USE error and transitions to login mode when signing up with existing email', async () => {
    window.history.pushState({}, '', '/');
    mockSignUp.mockRejectedValue({ code: 'auth/email-already-in-use', message: 'Email already in use' });

    const { container } = render(<AuthScreen />);

    // Go to login form, then click register to go to sign up form
    fireEvent.click(screen.getByRole('button', { name: '본인 확인' }));
    await waitFor(() => {
      expect(screen.getByText('접근 요청')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('접근 요청'));

    // Fill form
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/이름 입력/i)).toBeInTheDocument();
    });
    fireEvent.change(screen.getByPlaceholderText(/이름 입력/i), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByPlaceholderText(/프로덕션명 입력/i), { target: { value: 'Test Prod' } });
    fireEvent.click(screen.getByRole('button', { name: 'TEAM CHIU' }));
    fireEvent.change(screen.getByPlaceholderText(/이메일 입력/i), { target: { value: 'existing@example.com' } });
    fireEvent.change(screen.getByPlaceholderText(/비밀번호 입력/i), { target: { value: 'password123' } });

    // Submit
    const submitBtn = container.querySelector('.auth-primary-btn');
    expect(submitBtn).toBeInTheDocument();
    fireEvent.click(submitBtn!);

    // Wait for the transition to login mode and the error to show up
    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith(
        'existing@example.com',
        'password123',
        'Test User',
        'Test Prod',
        'staff',
      );
      expect(screen.getByText('이미 가입된 이메일입니다. 로그인으로 접속해 주세요.')).toBeInTheDocument();
      expect(screen.getByText('본인 확인')).toBeInTheDocument();
    });
  });
});
