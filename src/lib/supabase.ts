import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface SupabaseConfigStatus {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  weatherBaseUrl: string;
  message: string;
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const weatherBaseUrl =
    import.meta.env.VITE_OPEN_METEO_BASE_URL?.trim() ||
    'https://api.open-meteo.com/v1/forecast';

  if (isSupabaseConfigured) {
    return {
      configured: true,
      hasUrl: true,
      hasAnonKey: true,
      weatherBaseUrl,
      message: 'Supabase environment variables detected and client initialized.',
    };
  }

  return {
    configured: false,
    hasUrl: Boolean(supabaseUrl),
    hasAnonKey: Boolean(supabaseAnonKey),
    weatherBaseUrl,
    message:
      'Supabase credentials missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env to enable live database persistence.',
  };
}
