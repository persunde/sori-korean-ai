import {z} from 'zod';

const envSchema = z.object(
    {
        EXPO_PUBLIC_BACKEND_URL: z.string().url(),
    }
)

export const ENV = envSchema.parse(process.env);