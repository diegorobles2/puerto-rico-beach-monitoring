import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

export function isAuthConfigured(): boolean {
  try {
    const url = new URL(import.meta.env.VITE_SUPABASE_URL);
    return (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
      && /^sb_publishable_/.test(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '');
  } catch { return false; }
}

export function getSupabaseClient(): SupabaseClient {
  if (!isAuthConfigured()) throw new Error('Account access is not configured. You can still browse beaches.');
  client ??= createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  return client;
}

function auth() { return getSupabaseClient().auth; }

export async function login(email: string, password: string): Promise<void> {
  const { error } = await auth().signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error('Unable to log in. Check your email and password, and confirm your email if required.');
}

export async function register(email: string, password: string): Promise<boolean> {
  const { data, error } = await auth().signUp({ email: email.trim(), password });
  if (error) {
    switch (error.code) {
      case 'email_address_invalid':
        throw new Error('This email address was rejected. Use a real email address where you can receive confirmation messages.');
      case 'email_address_not_authorized':
        throw new Error('Confirmation emails cannot currently be sent to this address. Contact the project team.');
      case 'over_email_send_rate_limit':
      case 'over_request_rate_limit':
        throw new Error('Too many registration attempts or confirmation emails. Please wait before trying again.');
      case 'weak_password':
        throw new Error('Your password does not meet the account security requirements. Try a longer password with a mix of characters.');
      case 'signup_disabled':
      case 'email_provider_disabled':
        throw new Error('New account registration is currently unavailable. Please try again later.');
      default:
        throw new Error('Unable to register. Check your details or try again later.');
    }
  }
  return !!data.session;
}

export async function logout(): Promise<void> {
  const { error } = await auth().signOut({ scope: 'local' });
  if (error) throw new Error('Unable to log out. Please try again.');
}

export async function getAccessToken(): Promise<string> {
  const { data, error } = await auth().getSession();
  if (error || !data.session?.access_token) throw new Error('Please log in again before posting.');
  return data.session.access_token;
}

export function observeSession(listener: (session: Session | null, error?: string) => void): () => void {
  if (!isAuthConfigured()) { listener(null); return () => {}; }
  const provider = auth();
  let active = true;
  let updated = false;
  const { data: { subscription } } = provider.onAuthStateChange((_event, session) => {
    updated = true;
    if (active) listener(session);
  });
  // A refresh/sign-out event must win over an older restoration result.
  void provider.getSession().then(({ data, error }) => {
    if (active && !updated) listener(error ? null : data.session, error ? 'Your session could not be restored. Please log in again.' : undefined);
  }).catch(() => {
    if (active && !updated) listener(null, 'Your session could not be restored. Please log in again.');
  });
  return () => { active = false; subscription.unsubscribe(); };
}
