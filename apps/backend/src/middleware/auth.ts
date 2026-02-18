import { createMiddleware } from "hono/factory";
import { verify } from "jsonwebtoken";
import { db } from "../db";
import { users } from "../db/schema";
import { env } from "../env";
import { eq } from "drizzle-orm";

export type AuthVariables = {
  userId: string;
  supabaseId: string;
  userEmail: string;
};

interface SupabaseJwtPayload {
  sub: string;
  email: string;
  aud: string;
  exp: number;
}

export const authMiddleware = createMiddleware<{
  Variables: AuthVariables;
}>(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const token = authHeader.slice(7);
  let payload: SupabaseJwtPayload;

  try {
    payload = verify(token, env.SUPABASE_JWT_SECRET) as SupabaseJwtPayload;
  } catch {
    return c.json({ error: "Invalid token" }, 401);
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
        email: payload.email,
      })
      .returning();
    user = newUser;
  }

  c.set("userId", user.id);
  c.set("supabaseId", payload.sub);
  c.set("userEmail", payload.email);

  await next();
});
