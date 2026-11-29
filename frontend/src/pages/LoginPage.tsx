import { useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isAuthConfigured, login, logout, register } from '../services/authApi';

export function LoginPage({ session, restoring, sessionError }: { session: Session | null; restoring: boolean; sessionError?: string }) {
  const [registering, setRegistering] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const configured = isAuthConfigured();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true); setError(''); setMessage('');
    try {
      if (registering) {
        const signedIn = await register(email, password);
        setMessage(signedIn ? 'Account created.' : 'Check your email to confirm your account before logging in.');
      } else {
        await login(email, password);
        setMessage('Logged in.');
      }
      setPassword('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Account request failed. Please try again.');
    } finally { setPending(false); }
  }

  async function signOut() {
    setPending(true); setError(''); setMessage('');
    try { await logout(); setPassword(''); setMessage('Logged out on this browser.'); }
    catch { setError('Unable to log out. Please try again.'); }
    finally { setPending(false); }
  }

  return <main className="mx-auto max-w-lg space-y-4 p-4 sm:p-6">
    <h1 className="text-2xl font-bold">{session ? 'Your account' : registering ? 'Create an account' : 'Log in'}</h1>
    <p>Accounts are optional. Beach information is available without logging in.</p>
    {restoring && <p role="status">Restoring session...</p>}
    {!configured && <p role="status">Account access is not configured. You can still browse beaches.</p>}
    {sessionError && <p role="alert">{sessionError}</p>}
    {error && <p role="alert">{error}</p>}
    <p role="status">{pending ? 'Please wait...' : message}</p>
    {session ? <>
      <p>Signed in as {session.user.email ?? 'a registered user'}.</p>
      <button className="min-h-11 rounded border border-slate-500 px-4 py-2" disabled={pending} onClick={() => void signOut()}>Log out</button>
    </> : <form onSubmit={event => void submit(event)} aria-busy={pending} className="space-y-4">
      <fieldset disabled={pending || restoring || !configured} className="space-y-4">
        <label className="block">Email
          <input className="mt-1 block min-h-11 w-full rounded border border-slate-500 px-3 py-2" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
        </label>
        <label className="block">Password
          <input className="mt-1 block min-h-11 w-full rounded border border-slate-500 px-3 py-2" type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required value={password} onChange={event => setPassword(event.target.value)} />
        </label>
        {registering && <p className="text-sm">Use at least 8 characters. Email confirmation may be required.</p>}
        <button className="min-h-11 rounded border border-slate-500 px-4 py-2" type="submit">{registering ? 'Register' : 'Log in'}</button>
        <button className="ml-3 min-h-11 px-2 underline" type="button" onClick={() => { setRegistering(!registering); setPassword(''); setError(''); setMessage(''); }}>
          {registering ? 'Use an existing account' : 'Create an account'}
        </button>
      </fieldset>
    </form>}
    <a className="inline-flex min-h-11 items-center underline" href="#beaches">Back to beaches</a>
  </main>;
}
