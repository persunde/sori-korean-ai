import { z } from 'zod';

export const AuthUserSchema = z.object({
  supabaseId: z.string().min(1),
  email: z.string().email(),
  displayName: z.string().optional(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const UserResponseSchema = z.object({
  id: z.string().uuid(),
  supabaseId: z.string(),
  email: z.string().email(),
  displayName: z.string().nullable(),
  createdAt: z.string().datetime(),
});
export type UserResponse = z.infer<typeof UserResponseSchema>;
