import { BeachPage } from './pages/BeachPage';
import { LoginPage } from './pages/LoginPage';
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { observeSession } from './services/authApi';

export default function App() {
  const [account, setAccount] = useState(window.location.hash === '#account');
  const [auth, setAuth] = useState<{ session: Session | null; restoring: boolean; error?: string }>({ session: null, restoring: true });
  useEffect(() => observeSession((session, error) => setAuth({ session, restoring: false, error })), []);
  useEffect(() => {
    const navigate = () => setAccount(window.location.hash === '#account');
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  return <>
    <nav aria-label="Main navigation" className="mx-auto flex max-w-5xl gap-4 px-4 sm:px-6">
      <a href="#beaches" aria-current={!account ? 'page' : undefined} className="inline-flex min-h-11 items-center underline">Beaches</a>
      <a href="#account" aria-current={account ? 'page' : undefined} className="inline-flex min-h-11 items-center underline">{auth.session ? 'Account' : 'Log in / Register'}</a>
    </nav>
    {account ? <LoginPage session={auth.session} restoring={auth.restoring} sessionError={auth.error} /> : <BeachPage />}
  </>;
}

