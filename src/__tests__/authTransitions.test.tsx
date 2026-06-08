// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { AuthScreen } from '../components/auth/AuthScreen';

// Mock Firebase Config
vi.mock('../firebase/config', () => ({
  auth: { currentUser: null },
  db: {} as any
}));

// Mock Auth Store actions
const mockSignIn = vi.fn();
const mockSignUp = vi.fn();

vi.mock('../stores/useAuthStore', () => ({
  useAuthStore: vi.fn(() => ({
    signIn: mockSignIn,
    signUp: mockSignUp,
    user: null,
    profile: null,
    loading: false,
  }))
}));

describe('AuthScreen Transitions and Intermediate Cards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('renders landing page initially and allows navigating to login', async () => {
    render(<AuthScreen />);

    // Verify landing page content
    expect(screen.getByText(/TEAM CHIU/i)).toBeInTheDocument();
    expect(screen.getByText(/접속하기/i)).toBeInTheDocument();

    // Go to login form
    fireEvent.click(screen.getByText(/접속하기/i));
    
    // Verify login form elements (use waitFor since state updates are async)
    await waitFor(() => {
      expect(screen.getByText(/로그인/i)).toBeInTheDocument();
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

    // Wait for the full-screen error card to show up
    await waitFor(() => {
      expect(screen.getByText('비밀번호가 맞지 않습니다. 다시 확인해주세요.')).toBeInTheDocument();
      expect(screen.getByText('접근 확인')).toBeInTheDocument();
    });

    // Click retry to go back to form
    expect(screen.getByText('본인 확인')).toBeInTheDocument();

    // Form should be visible again
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/이메일 입력/i)).toBeInTheDocument();
    });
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

    // Wait for the full-screen error card to show up
    await waitFor(() => {
      expect(screen.getByText('등록된 계정이 없습니다. 먼저 신규가입을 진행해주세요.')).toBeInTheDocument();
    });

    // Click register button on the error card
    fireEvent.click(screen.getAllByText('신규가입')[0]);

    // Sign up form should be visible
    await waitFor(() => {
      expect(screen.getByText('프로필 생성')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/이름 입력/i)).toBeInTheDocument();
    });
  });
});
