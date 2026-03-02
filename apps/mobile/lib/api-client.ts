import { useAuthStore } from '@/store/authStore';

export function getAccessToken(): string {
  const token = useAuthStore.getState().token;
  if (!token) throw new Error('Not authenticated');
  return token;
}
