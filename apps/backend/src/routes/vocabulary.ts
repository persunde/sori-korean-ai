import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";
import { LevelSchema, VocabularyListResponseSchema } from "@language-app/shared";
import { db } from "../db";
import { vocabulary } from "../db/schema";
import { authMiddleware, type AuthVariables } from "../middleware/auth";

const app = new Hono<{ Variables: AuthVariables }>();

app.use("*", authMiddleware);

const QuerySchema = z.object({
  level: z.coerce.number().pipe(LevelSchema),
});

app.get("/", zValidator("query", QuerySchema), async (c) => {
  const { level } = c.req.valid("query");

  const words = await db
    .select()
    .from(vocabulary)
    .where(eq(vocabulary.level, level));

  const validated = VocabularyListResponseSchema.parse({ vocabulary: words });

  return c.json(validated);
});

export default app;
