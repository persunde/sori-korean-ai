import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import './sqlite-localStorage-install';
import { Platform } from 'react-native';
import { ENV } from '@/constants/env';

const supabaseUrl = ENV.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = ENV.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

const isWeb = Platform.OS === 'web';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // On native the SQLite-backed localStorage polyfill is installed via sqlite-localStorage-install.native.ts.
    // On web we omit storage so Supabase uses window.localStorage by default (safe during SSR too).
    storage: isWeb ? undefined : localStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Must be true on web so Supabase picks up OAuth tokens from the redirect URL hash.
    detectSessionInUrl: isWeb,
  },
});
