import { config } from 'dotenv';
import { z } from 'zod';

config();

const EnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  SUPABASE_JWT_SECRET: z.string().min(1),
  SUPABASE_PROJECT_URL: z.string().url(),
  OPENAI_API_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  AI_CHAT_MODEL: z.string().default('gpt-5-mini'),
  AI_PRACTICE_MODEL: z.string().default('gpt-4o-mini'),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

export const env = EnvSchema.parse(process.env);
