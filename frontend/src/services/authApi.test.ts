import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';

const sdk = vi.hoisted(() => ({
  signInWithPassword: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), getSession: vi.fn(), onAuthStateChange: vi.fn(), unsubscribe: vi.fn(),
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn(() => ({ auth: sdk })) }));
import { isAuthConfigured, login, logout, observeSession, register } from './authApi';

const session = { access_token: 'fixture-access', user: { id: 'fixture-user' } } as Session;
let event: (event: string, session: Session | null) => void;
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://fixture.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_fixture');
  sdk.onAuthStateChange.mockImplementation(callback => { event = callback; return { data: { subscription: { unsubscribe: sdk.unsubscribe } } }; });
  sdk.getSession.mockResolvedValue({ data: { session }, error: null });
});
afterEach(() => vi.unstubAllEnvs());

describe('auth client', () => {
  it('logs in with the password untouched and trimmed email', async () => {
    sdk.signInWithPassword.mockResolvedValue({ error: null });
    await login(' fixture@example.test ', 'fixture password');
    expect(sdk.signInWithPassword).toHaveBeenCalledWith({ email: 'fixture@example.test', password: 'fixture password' });
  });
  it('reports failed login without exposing raw provider errors', async () => {
    sdk.signInWithPassword.mockResolvedValue({ error: { message: 'raw provider detail' } });
    await expect(login('fixture@example.test', 'wrong')).rejects.toThrow('Unable to log in');
  });
  it.each([null, session])('handles registration with session %s', async value => {
    sdk.signUp.mockResolvedValue({ data: { session: value }, error: null });
    expect(await register('fixture@example.test', 'fixture password')).toBe(!!value);
  });
  it('reports registration failure', async () => {
    sdk.signUp.mockResolvedValue({ data: { session: null }, error: { message: 'failure' } });
    await expect(register('fixture@example.test', 'fixture password')).rejects.toThrow('Unable to register');
  });
  it.each([
    ['email_address_invalid', 'This email address was rejected'],
    ['email_address_not_authorized', 'Confirmation emails cannot currently be sent'],
    ['over_email_send_rate_limit', 'Please wait before trying again'],
    ['over_request_rate_limit', 'Please wait before trying again'],
    ['weak_password', 'password does not meet'],
    ['signup_disabled', 'registration is currently unavailable'],
    ['email_provider_disabled', 'registration is currently unavailable'],
    ['email_exists', 'Unable to register'],
    ['user_already_exists', 'Unable to register'],
  ])('gives safe guidance for %s without echoing provider details', async (code, message) => {
    sdk.signUp.mockResolvedValue({ data: { session: null }, error: { code, message: 'PRIVATE provider detail' } });
    await expect(register('fixture@example.test', 'fixture password')).rejects.toThrow(message);
    await expect(register('fixture@example.test', 'fixture password')).rejects.not.toThrow('PRIVATE');
  });
  it('signs out the current browser and reports failures', async () => {
    sdk.signOut.mockResolvedValue({ error: null });
    await logout();
    expect(sdk.signOut).toHaveBeenCalledWith({ scope: 'local' });
    sdk.signOut.mockResolvedValue({ error: { message: 'failed' } });
    await expect(logout()).rejects.toThrow('Unable to log out');
  });
  it('restores a session, follows refresh and sign-out events, and unsubscribes', async () => {
    const notify = vi.fn();
    const stop = observeSession(notify);
    await vi.waitFor(() => expect(notify).toHaveBeenCalledWith(session, undefined));
    const refreshed = { ...session, access_token: 'renewed' };
    event('TOKEN_REFRESHED', refreshed);
    expect(notify).toHaveBeenLastCalledWith(refreshed);
    event('SIGNED_OUT', null);
    expect(notify).toHaveBeenLastCalledWith(null);
    stop();
    expect(sdk.unsubscribe).toHaveBeenCalledOnce();
    event('SIGNED_IN', session);
    expect(notify).toHaveBeenLastCalledWith(null);
  });
  it('does not restore an old session after logout wins a restoration race', async () => {
    let restore!: (value: unknown) => void;
    sdk.getSession.mockReturnValue(new Promise(resolve => { restore = resolve; }));
    const notify = vi.fn();
    const stop = observeSession(notify);
    event('SIGNED_OUT', null);
    restore({ data: { session }, error: null });
    await Promise.resolve();
    expect(notify).toHaveBeenCalledExactlyOnceWith(null);
    stop();
  });
  it('clears expired/unrestorable sessions and reports a useful message', async () => {
    sdk.getSession.mockResolvedValue({ data: { session: null }, error: { message: 'expired refresh token' } });
    const notify = vi.fn();
    const stop = observeSession(notify);
    await vi.waitFor(() => expect(notify).toHaveBeenCalledWith(null, expect.stringContaining('log in again')));
    stop();
  });
  it('allows public browsing without auth settings and rejects privileged keys', async () => {
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_secret_fixture');
    expect(isAuthConfigured()).toBe(false);
    const notify = vi.fn();
    observeSession(notify)();
    expect(notify).toHaveBeenCalledWith(null);
    await expect(login('fixture@example.test', 'password')).rejects.toThrow('not configured');
    expect(sdk.onAuthStateChange).not.toHaveBeenCalled();
  });
});
