import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { LevelSchema, GrammarListResponseSchema } from '@language-app/shared';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import * as grammarService from '../services/grammar.service';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

const QuerySchema = z.object({
  level: z.coerce.number().pipe(LevelSchema),
});

app.get('/', zValidator('query', QuerySchema), async (c) => {
  const { level } = c.req.valid('query');
  const points = await grammarService.getGrammarByLevel(level);
  return c.json(GrammarListResponseSchema.parse({ grammarPoints: points }));
});

export default app;
