import { z } from 'zod';

const envSchema = z.object({
  EXPO_PUBLIC_BACKEND_URL: z.string().url(),
  EXPO_OS: z.string().nullish(), // "web", "ios", "android"
  EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string(),
});

export const ENV = envSchema.parse({
  EXPO_PUBLIC_BACKEND_URL: process.env.EXPO_PUBLIC_BACKEND_URL,
  EXPO_OS: process.env.EXPO_OS,
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
});
