import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface AuthUser { id: string; email?: string }

@Injectable()
export class AuthService {
  private client?: SupabaseClient;

  async verifyToken(token: string): Promise<AuthUser> {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key?.startsWith('sb_publishable_')) throw new ServiceUnavailableException('Authentication is not configured');
    // Verify with the issuing server. Client IDs and decoded JWT claims are not identity proof.
    let result: Awaited<ReturnType<SupabaseClient['auth']['getUser']>>;
    try {
      this.client ??= createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }) },
      });
      result = await this.client.auth.getUser(token);
    }
    catch { throw new ServiceUnavailableException('Authentication provider unavailable'); }
    const { data, error } = result;
    if (error && (!error.status || error.status === 429 || error.status >= 500)) throw new ServiceUnavailableException('Authentication provider unavailable');
    if (error || !data.user?.id || data.user.is_anonymous) throw new UnauthorizedException('Invalid or expired credentials');
    return { id: data.user.id, ...(data.user.email ? { email: data.user.email } : {}) };
  }
}
