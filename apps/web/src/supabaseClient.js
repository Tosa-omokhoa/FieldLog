import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// Every authenticated fetch call in the app looks the same because of this.
// Returns an empty object if there is no session, so callers can always
// spread the result into their headers without a conditional. Reading the
// session works offline too, since Supabase caches it in localStorage after
// the first sign in, which matters for an offline-first app.
export async function getAuthHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
