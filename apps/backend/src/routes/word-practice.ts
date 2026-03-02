import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { LevelSchema, PracticeSessionSchema, RecordResultBodySchema } from '@language-app/shared';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import * as wordPracticeService from '../services/word-practice.service';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

const SessionQuerySchema = z.union([
  z.object({ level: z.coerce.number().pipe(LevelSchema) }),
  z.object({ groupId: z.string().uuid() }),
]);

app.get('/session', zValidator('query', SessionQuerySchema), async (c) => {
  const userId = c.get('userId');
  const query = c.req.valid('query');

  const filter = 'level' in query ? { level: query.level } : { groupId: query.groupId };
  const words = await wordPracticeService.buildPracticeSession(userId, filter);

  if (words === null) return c.json({ error: 'Group not found' }, 404);
  return c.json(PracticeSessionSchema.parse({ words }));
});

app.post('/record', zValidator('json', RecordResultBodySchema), async (c) => {
  const body = c.req.valid('json');

  if (!body.vocabularyId && !body.wordGroupItemId) {
    return c.json({ error: 'vocabularyId or wordGroupItemId required' }, 400);
  }

  await wordPracticeService.recordPracticeResult(c.get('userId'), body);
  return c.json({ ok: true });
});

const CheckSentenceBodySchema = z.object({
  korean: z.string(),
  english: z.string(),
  sentence: z.string().min(1),
  level: z.number().int().min(1).max(6).optional(),
});

app.post('/check-sentence', zValidator('json', CheckSentenceBodySchema), async (c) => {
  const result = await wordPracticeService.checkSentence(c.req.valid('json'));
  return c.json(result);
});

export default app;
