import {z} from 'zod';

const envSchema = z.object(
    {
        EXPO_PUBLIC_BACKEND_URL: z.string().url(),
        EXPO_OS: z.string().nullish(), // "web", "ios", "android"
        EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
        EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string()
    }
)

export const ENV = envSchema.parse(process.env);