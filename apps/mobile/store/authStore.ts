import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

interface AuthState {
  token: string | null;
}

export const useAuthStore = create<AuthState>(() => ({ token: null }));

supabase.auth.getSession().then(({ data }) => {
  useAuthStore.setState({ token: data.session?.access_token ?? null });
});

supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.setState({ token: session?.access_token ?? null });
});
