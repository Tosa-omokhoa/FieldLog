import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

// Service role key, not the anon key. This client is only ever used
// server-side to verify tokens the frontend sends, never exposed to it.
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
