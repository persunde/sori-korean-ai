import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";
import { LevelSchema, GrammarListResponseSchema } from "@language-app/shared";
import { db } from "../db";
import { grammarPoints } from "../db/schema";
import { authMiddleware, type AuthVariables } from "../middleware/auth";

const app = new Hono<{ Variables: AuthVariables }>();

app.use("*", authMiddleware);

const QuerySchema = z.object({
  level: z.coerce.number().pipe(LevelSchema),
});

app.get("/", zValidator("query", QuerySchema), async (c) => {
  const { level } = c.req.valid("query");

  const points = await db
    .select()
    .from(grammarPoints)
    .where(eq(grammarPoints.level, level));

  const validated = GrammarListResponseSchema.parse({ grammarPoints: points });

  return c.json(validated);
});

export default app;
