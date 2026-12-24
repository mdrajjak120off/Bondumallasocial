import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isSupabaseBrowserConfigured = Boolean(supabaseUrl && supabasePublishableKey);

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a browser-safe Supabase client using only the public publishable key.
 * Returns null gracefully when VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY are not set.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseBrowserConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
