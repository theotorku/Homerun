/**
 * Environment variable validation
 *
 * This module validates required environment variables at startup
 * and exports a type-safe env object.
 */

interface Env {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
}

/**
 * Validates that a required environment variable is present and non-empty
 * @param key - The environment variable key
 * @returns The validated environment variable value
 * @throws Error if the environment variable is missing or empty
 */
function getRequiredEnv(key: keyof Env): string {
  const value = import.meta.env[key];

  if (!value || typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `Missing required environment variable: ${key}\n` +
      `Please ensure ${key} is set in your .env file.\n` +
      `See .env.example for reference.`
    );
  }

  return value;
}

/**
 * Validated environment variables
 *
 * All required environment variables are validated at module load time.
 * If any are missing, the application will fail fast with a clear error message.
 */
export const env: Env = {
  VITE_SUPABASE_URL: getRequiredEnv('VITE_SUPABASE_URL'),
  VITE_SUPABASE_ANON_KEY: getRequiredEnv('VITE_SUPABASE_ANON_KEY'),
};

/**
 * Validates the Supabase URL format
 * @throws Error if the URL format is invalid
 */
function validateSupabaseUrl(url: string): void {
  try {
    const urlObj = new URL(url);
    if (!urlObj.hostname.includes('supabase')) {
      console.warn('VITE_SUPABASE_URL does not appear to be a Supabase URL');
    }
  } catch {
    throw new Error(
      `Invalid VITE_SUPABASE_URL format: ${url}\n` +
      `Expected a valid URL (e.g., https://your-project.supabase.co)`
    );
  }
}

// Validate URL format at module load time
validateSupabaseUrl(env.VITE_SUPABASE_URL);
