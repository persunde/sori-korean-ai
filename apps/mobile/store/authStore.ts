import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  token: string | null;
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>(() => ({
  token: null,
  user: null,
  session: null,
  loading: true,
  signOut: async () => {
    await supabase.auth.signOut();
  },
}));

supabase.auth.getSession().then(({ data }) => {
  useAuthStore.setState({
    token: data.session?.access_token ?? null,
    user: data.session?.user ?? null,
    session: data.session ?? null,
    loading: false,
  });
});

supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.setState({
    token: session?.access_token ?? null,
    user: session?.user ?? null,
    session: session ?? null,
    loading: false,
  });
});
