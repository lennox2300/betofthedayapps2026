import { createClient } from '@supabase/supabase-js';

// Project URL from Supabase dashboard (betofday)
const SUPABASE_PROJECT_URL = 'https://ionezxlqdjhviugozwme.supabase.co';

const env = (import.meta as any).env || {};
const cleanEnvVal = (v: unknown) =>
  String(v || '')
    .trim()
    .replace(/^["']|["']$/g, '');

export const supabaseUrl = cleanEnvVal(env.VITE_SUPABASE_URL) || SUPABASE_PROJECT_URL;
export const supabaseAnonKey = cleanEnvVal(env.VITE_SUPABASE_ANON_KEY);

// Create and export the Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey || 'dummy-anon-key-placeholder');

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl && 
    supabaseAnonKey && 
    supabaseAnonKey !== 'dummy-anon-key-placeholder' &&
    supabaseAnonKey.length > 20
  );
}

/**
 * Initiates Google OAuth Sign-In via Supabase
 */
export async function signInWithGoogle() {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Clé Supabase non configurée. Veuillez ajouter VITE_SUPABASE_ANON_KEY dans vos variables d'environnement (ou dans Netlify)."
    );
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin
    }
  });

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Disconnects current session
 */
export async function signOutFromSupabase() {
  if (isSupabaseConfigured()) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Erreur lors de la déconnexion Supabase:", e);
    }
  }
}
