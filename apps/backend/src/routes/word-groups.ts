import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import {
  WordGroupListResponseSchema,
  WordGroupItemListResponseSchema,
  WordGroupSchema,
  WordGroupItemSchema,
  AddWordToGroupBodySchema,
} from '@language-app/shared';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import * as wordGroupService from '../services/word-group.service';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

app.get('/', async (c) => {
  const groups = await wordGroupService.listWordGroups(c.get('userId'));
  return c.json(WordGroupListResponseSchema.parse({ groups }));
});

app.post('/', zValidator('json', z.object({ name: z.string().min(1).max(100) })), async (c) => {
  const { name } = c.req.valid('json');
  const group = await wordGroupService.createWordGroup(c.get('userId'), name);
  return c.json(WordGroupSchema.parse({ ...group, wordCount: 0 }), 201);
});

app.delete('/:id', async (c) => {
  const deleted = await wordGroupService.deleteWordGroup(c.req.param('id'), c.get('userId'));
  if (!deleted) return c.json({ error: 'Group not found' }, 404);
  return c.body(null, 204);
});

app.get('/:id/words', async (c) => {
  const items = await wordGroupService.listGroupWords(c.req.param('id'), c.get('userId'));
  if (!items) return c.json({ error: 'Group not found' }, 404);
  return c.json(WordGroupItemListResponseSchema.parse({ items }));
});

app.post('/:id/words', zValidator('json', AddWordToGroupBodySchema), async (c) => {
  const result = await wordGroupService.addWordToGroup(
    c.req.param('id'),
    c.get('userId'),
    c.req.valid('json')
  );
  if (!result.ok) {
    const message = result.code === 'group-not-found' ? 'Group not found' : 'Vocabulary word not found';
    return c.json({ error: message }, 404);
  }
  return c.json(WordGroupItemSchema.parse(result.data), 201);
});

app.delete('/:id/words/:itemId', async (c) => {
  const result = await wordGroupService.removeWordFromGroup(
    c.req.param('id'),
    c.req.param('itemId'),
    c.get('userId')
  );
  if (!result.ok) {
    const message = result.code === 'group-not-found' ? 'Group not found' : 'Word not found';
    return c.json({ error: message }, 404);
  }
  return c.body(null, 204);
});

export default app;
