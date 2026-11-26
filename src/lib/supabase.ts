import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

function envValue(name: "VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY") {
  const value = import.meta.env[name];
  return typeof value === "string" && value.length > 0 ? value : "";
}

export function supabaseConfigError() {
  if (envValue("VITE_SUPABASE_URL") && envValue("VITE_SUPABASE_ANON_KEY")) return null;
  return "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart the dev server.";
}

export function getSupabase() {
  const url = envValue("VITE_SUPABASE_URL");
  const key = envValue("VITE_SUPABASE_ANON_KEY");
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}
