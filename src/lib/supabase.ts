import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const isPlaceholder = (value: string): boolean => {
  if (!value) return true;
  const upper = value.toUpperCase();
  return (
    upper.includes('YOUR_SUPABASE') ||
    upper.includes('YOUR_PROJECT') ||
    (value.startsWith('[') && value.endsWith(']'))
  );
};

export const isSupabaseConfigured: boolean =
  !isPlaceholder(supabaseUrl) &&
  !isPlaceholder(supabaseAnonKey) &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(supabaseUrl);

/**
 * Browser Supabase client using ONLY the public anon key.
 * Never expose the Supabase service_role key in frontend code.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

export const BLOG_IMAGES_BUCKET = 'blog-images';
