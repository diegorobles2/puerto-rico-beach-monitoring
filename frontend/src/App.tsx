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
    <header className="site-header">
      <nav aria-label="Main navigation" className="site-navigation">
        <a href="#beaches" className="brand">
          <svg aria-hidden="true" viewBox="0 0 32 32" width="30" height="30" fill="none"><path d="M3 12c4-5 8 5 13 0s9 5 13 0M3 20c4-5 8 5 13 0s9 5 13 0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
          <span>Beach Monitor<span className="brand-location">Puerto Rico</span></span>
        </a>
        <div className="navigation-links">
          <a href="#beaches" aria-current={!account ? 'page' : undefined}>Beaches</a>
          <a href="#account" aria-current={account ? 'page' : undefined}>{auth.session ? 'Account' : 'Log in / Register'}</a>
        </div>
      </nav>
    </header>
    {account ? <LoginPage session={auth.session} restoring={auth.restoring} sessionError={auth.error} /> : <BeachPage />}
  </>;
}

