import { createMiddleware } from 'hono/factory';
import { jwtVerify, createRemoteJWKSet } from 'jose';
import { db } from '../db';
import { users } from '../db/schema';
import { env } from '../env';
import { eq } from 'drizzle-orm';

const urlMatch = env.SUPABASE_PROJECT_URL.match(/https:\/\/([^.]+)\.supabase\.co/);
if (!urlMatch) {
  throw new Error(
    'Invalid SUPABASE_PROJECT_URL format. Expected: https://<project-ref>.supabase.co'
  );
}

const PROJECT_REF = urlMatch[1];
const JWKS = createRemoteJWKSet(
  new URL(`https://${PROJECT_REF}.supabase.co/auth/v1/.well-known/jwks.json`)
);

export type AuthVariables = {
  userId: string;
  supabaseId: string;
  userEmail: string;
};

interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  aud: string;
  exp: number;
  [key: string]: unknown;
}

export const authMiddleware = createMiddleware<{
  Variables: AuthVariables;
}>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const token = authHeader.slice(7);
  let payload: SupabaseJwtPayload;

  try {
    const { payload: decoded } = await jwtVerify(token, JWKS, {
      issuer: `https://${PROJECT_REF}.supabase.co/auth/v1`,
      audience: 'authenticated',
    });
    payload = decoded as SupabaseJwtPayload;
  } catch (err) {
    console.error(err);
    return c.json({ error: 'Invalid token' }, 401);
  }

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.supabaseId, payload.sub))
    .limit(1);

  let user = existingUser;

  if (!user) {
    const [newUser] = await db
      .insert(users)
      .values({
        supabaseId: payload.sub,
        email: payload.email ?? '',
      })
      .returning();
    user = newUser;
  }

  c.set('userId', user.id);
  c.set('supabaseId', payload.sub);
  c.set('userEmail', payload.email ?? '');

  await next();
});
