import { useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isAuthConfigured, login, logout, register } from '../services/authApi';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet } from '../components/ui/field';

export function LoginPage({ session, restoring, sessionError, children }: { session: Session | null; restoring: boolean; sessionError?: string; children?: ReactNode }) {
  const [registering, setRegistering] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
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

        {restoring && <Alert role="status" className="mt-5"><AlertDescription>Restoring session...</AlertDescription></Alert>}
        {!configured && <Alert role="status" className="mt-5"><AlertDescription>Account access is not configured. You can still browse beaches.</AlertDescription></Alert>}
        {sessionError && <Alert variant="destructive" className="mt-5"><AlertDescription>{sessionError}</AlertDescription></Alert>}
        {error && <Alert variant="destructive" className="mt-5"><AlertDescription>{error}</AlertDescription></Alert>}
        <p role="status" className="account-feedback">{pending ? 'Please wait...' : message}</p>

        {session ? <div className="account-session">
          <p>Signed in as {session.user.email ?? 'a registered user'}.</p>
          {children}
          <Button type="button" variant="outline" disabled={pending} onClick={() => void signOut()}>Log out</Button>
        </div> : <form onSubmit={event => void submit(event)} aria-busy={pending}>
          <FieldSet disabled={pending || restoring || !configured} className="account-fields">
            <FieldGroup className="gap-5">
              <Field data-invalid={!!fieldErrors.email} data-disabled={pending || restoring || !configured}>
                <FieldLabel htmlFor="account-email">Email</FieldLabel>
                <Input id="account-email" type="email" autoComplete="email" placeholder="you@example.com" required value={email}
                  aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? 'account-email-error' : undefined}
                  onInvalid={event => { const email = event.currentTarget.validationMessage; setFieldErrors(previous => ({ ...previous, email })); }}
                  onChange={event => { setEmail(event.target.value); setFieldErrors(previous => ({ ...previous, email: '' })); }} />
                {fieldErrors.email && <FieldError id="account-email-error">{fieldErrors.email}</FieldError>}
              </Field>
              <Field data-invalid={!!fieldErrors.password} data-disabled={pending || restoring || !configured}>
                <FieldLabel htmlFor="account-password">Password</FieldLabel>
                <Input id="account-password" type="password" autoComplete={registering ? 'new-password' : 'current-password'}
                  placeholder={registering ? 'At least 8 characters' : 'Enter your password'} minLength={registering ? 8 : undefined} required value={password}
                  aria-invalid={!!fieldErrors.password} aria-describedby={[registering && 'account-password-hint', fieldErrors.password && 'account-password-error'].filter(Boolean).join(' ') || undefined}
                  onInvalid={event => { const password = event.currentTarget.validationMessage; setFieldErrors(previous => ({ ...previous, password })); }}
                  onChange={event => { setPassword(event.target.value); setFieldErrors(previous => ({ ...previous, password: '' })); }} />
                {registering && <FieldDescription id="account-password-hint">Use at least 8 characters. Email confirmation may be required.</FieldDescription>}
                {fieldErrors.password && <FieldError id="account-password-error">{fieldErrors.password}</FieldError>}
              </Field>
            </FieldGroup>
            <Button type="submit" className="account-primary">{registering ? 'Register' : 'Log in'}</Button>
            <div className="account-switch">
              <span>{registering ? 'Already registered?' : 'New to Beach Monitor?'}</span>
              <Button variant="link" type="button" onClick={() => { setRegistering(!registering); setPassword(''); setError(''); setMessage(''); setFieldErrors({ email: '', password: '' }); }}>
                {registering ? 'Use an existing account' : 'Create an account'}
              </Button>
            </div>
          </FieldSet>
        </form>}
      </section>
    </div>
  </main>;
}
