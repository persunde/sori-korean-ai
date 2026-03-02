import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  CreateChatSchema,
  UpdateChatSchema,
  ChatResponseSchema,
  ChatListResponseSchema,
} from '@language-app/shared';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import * as chatService from '../services/chat.service';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

app.get('/', async (c) => {
  const userId = c.get('userId');
  const userChats = await chatService.listChats(userId);

  return c.json(
    ChatListResponseSchema.parse({
      chats: userChats.map((chat) => ({
        ...chat,
        createdAt: chat.createdAt.toISOString(),
        updatedAt: chat.updatedAt.toISOString(),
      })),
    })
  );
});

app.post('/', zValidator('json', CreateChatSchema), async (c) => {
  const userId = c.get('userId');
  const body = c.req.valid('json');
  const chat = await chatService.createChat(userId, body);

  return c.json(
    ChatResponseSchema.parse({
      ...chat,
      createdAt: chat.createdAt.toISOString(),
      updatedAt: chat.updatedAt.toISOString(),
    }),
    201
  );
});

app.get('/:id', async (c) => {
  const userId = c.get('userId');
  const chat = await chatService.getChat(c.req.param('id'), userId);
  if (!chat) return c.json({ error: 'Chat not found' }, 404);

  return c.json(
    ChatResponseSchema.parse({
      ...chat,
      createdAt: chat.createdAt.toISOString(),
      updatedAt: chat.updatedAt.toISOString(),
    })
  );
});

app.patch('/:id', zValidator('json', UpdateChatSchema), async (c) => {
  const userId = c.get('userId');
  const updated = await chatService.updateChat(c.req.param('id'), userId, c.req.valid('json'));
  if (!updated) return c.json({ error: 'Chat not found' }, 404);

  return c.json(
    ChatResponseSchema.parse({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    })
  );
});

app.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const deleted = await chatService.deleteChat(c.req.param('id'), userId);
  if (!deleted) return c.json({ error: 'Chat not found' }, 404);
  return c.json({ success: true });
});

export default app;
