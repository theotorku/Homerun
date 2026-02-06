import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

/**
 * Supabase client instance
 *
 * This client is configured with validated environment variables
 * and provides access to Supabase services (database, auth, storage, etc.)
 */
export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);