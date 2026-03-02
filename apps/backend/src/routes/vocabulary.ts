import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { LevelSchema, VocabularyListResponseSchema } from '@language-app/shared';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import * as vocabularyService from '../services/vocabulary.service';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

const QuerySchema = z.object({
  level: z.coerce.number().pipe(LevelSchema),
});

app.get('/', zValidator('query', QuerySchema), async (c) => {
  const { level } = c.req.valid('query');
  const words = await vocabularyService.getVocabularyByLevel(level);
  return c.json(VocabularyListResponseSchema.parse({ vocabulary: words }));
});

export default app;
