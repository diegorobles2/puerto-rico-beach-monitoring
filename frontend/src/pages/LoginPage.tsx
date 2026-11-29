import { useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isAuthConfigured, login, logout, register } from '../services/authApi';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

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

  return <main className="account-page">
    <a className="account-back" href="#beaches"><span aria-hidden="true">←</span> Back to beaches</a>
    <div className="account-shell">
      <aside className="account-context" aria-label="About Beach Monitor">
        <p className="account-kicker">Explore the coast</p>
        <p className="account-context-title">Puerto Rico,<br />{' '}beach by beach.</p>
        <p className="account-context-description">Water quality, ocean conditions, and forecasts. The information behind your next beach day, with the sources in view.</p>
        <svg className="account-coastline" aria-hidden="true" viewBox="0 0 320 100" fill="none">
          <path d="M0 35C40 5 65 65 110 35S180 65 220 35s65 30 100 0M0 60C40 30 65 90 110 60s70 30 110 0 65 30 100 0" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <p className="account-public-note">Accounts are optional. Beach information is available without logging in.</p>
        <span className="account-sources">Source information from DRNA &amp; NWS</span>
      </aside>

      <section className="account-form-panel" aria-labelledby="account-heading">
        <header className="account-form-heading">
          <p className="eyebrow">Your account</p>
          <h1 id="account-heading">{session ? 'Your account' : registering ? 'Create an account' : 'Log in'}</h1>
          <p>{session ? 'You are signed in to Beach Monitor.' : registering ? 'Enter your details to get started.' : 'Welcome back. Enter your details below.'}</p>
        </header>

        {restoring && <p role="status" className="account-notice">Restoring session...</p>}
        {!configured && <p role="status" className="account-notice">Account access is not configured. You can still browse beaches.</p>}
        {sessionError && <p role="alert" className="account-error">{sessionError}</p>}
        {error && <p role="alert" className="account-error">{error}</p>}
        <p role="status" className="account-feedback">{pending ? 'Please wait...' : message}</p>

        {session ? <div className="account-session">
          <p>Signed in as {session.user.email ?? 'a registered user'}.</p>
          <Button type="button" variant="outline" disabled={pending} onClick={() => void signOut()}>Log out</Button>
        </div> : <form onSubmit={event => void submit(event)} aria-busy={pending}>
          <fieldset disabled={pending || restoring || !configured} className="account-fields">
            <label>Email
              <Input type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={event => setEmail(event.target.value)} />
            </label>
            <label>Password
              <Input type="password" autoComplete={registering ? 'new-password' : 'current-password'} placeholder={registering ? 'At least 8 characters' : 'Enter your password'} minLength={registering ? 8 : undefined} required value={password} onChange={event => setPassword(event.target.value)} />
            </label>
            {registering && <p className="account-password-hint">Use at least 8 characters. Email confirmation may be required.</p>}
            <Button type="submit" className="account-primary">{registering ? 'Register' : 'Log in'}</Button>
            <div className="account-switch">
              <span>{registering ? 'Already registered?' : 'New to Beach Monitor?'}</span>
              <Button variant="link" type="button" onClick={() => { setRegistering(!registering); setPassword(''); setError(''); setMessage(''); }}>
                {registering ? 'Use an existing account' : 'Create an account'}
              </Button>
            </div>
          </fieldset>
        </form>}
      </section>
    </div>
  </main>;
}
