import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { LoginPage } from './LoginPage';
import { isAuthConfigured, login, logout, register } from '../services/authApi';

vi.mock('../services/authApi', () => ({ isAuthConfigured: vi.fn(), login: vi.fn(), logout: vi.fn(), register: vi.fn() }));
beforeEach(() => { vi.clearAllMocks(); vi.mocked(isAuthConfigured).mockReturnValue(true); });
const fill = () => {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'fixture@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'fixture password' } });
};

it('provides accessible pending and successful login states', async () => {
  let complete!: () => void;
  vi.mocked(login).mockReturnValue(new Promise(resolve => { complete = resolve; }));
  render(<LoginPage session={null} restoring={false} />);
  fill(); fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(screen.getByText('Please wait...')).toHaveAttribute('role', 'status');
  expect(screen.getByLabelText('Password')).toBeDisabled();
  complete();
  expect(await screen.findByText('Logged in.')).toBeVisible();
  expect(screen.getByLabelText('Password')).toHaveValue('');
});
it('shows login errors and permits retry', async () => {
  vi.mocked(login).mockRejectedValue(new Error('Unable to log in.'));
  render(<LoginPage session={null} restoring={false} />);
  fill(); fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to log in.');
  expect(screen.getByLabelText('Email')).toBeEnabled();
});
it('explains confirmation when registration has no session', async () => {
  vi.mocked(register).mockResolvedValue(false);
  render(<LoginPage session={null} restoring={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fill(); fireEvent.click(screen.getByRole('button', { name: 'Register' }));
  expect(await screen.findByText(/Check your email to confirm/)).toBeVisible();
  expect(register).toHaveBeenCalledWith('fixture@example.test', 'fixture password');
});
it('offers logout for restored accounts', async () => {
  vi.mocked(logout).mockResolvedValue();
  render(<LoginPage session={{ user: { email: 'fixture@example.test' } } as Session} restoring={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(await screen.findByText('Logged out on this browser.')).toBeVisible();
});
it('disables login while restoring a session or when unconfigured', () => {
  const view = render(<LoginPage session={null} restoring />);
  expect(screen.getByLabelText('Email')).toBeDisabled();
  expect(screen.getByText('Restoring session...').closest('[role="status"]')).toBeInTheDocument();
  vi.mocked(isAuthConfigured).mockReturnValue(false);
  view.rerender(<LoginPage session={null} restoring={false} />);
  expect(screen.getByLabelText('Email')).toBeDisabled();
  expect(screen.getByRole('link', { name: 'Back to beaches' })).toHaveAttribute('href', '#beaches');
});
