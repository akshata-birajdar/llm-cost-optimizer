import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** True when both private Supabase variables are set. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);
}

let client: SupabaseClient | undefined;

/** Server-only Supabase client using the service key. Never import in client code. */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
