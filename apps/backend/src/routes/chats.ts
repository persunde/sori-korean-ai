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
  const userChats = await chatService.listChats(c.get('userId'));
  return c.json(ChatListResponseSchema.parse({ chats: userChats }));
});

app.post('/', zValidator('json', CreateChatSchema), async (c) => {
  const chat = await chatService.createChat(c.get('userId'), c.req.valid('json'));
  return c.json(ChatResponseSchema.parse(chat), 201);
});

app.get('/:id', async (c) => {
  const chat = await chatService.getChat(c.req.param('id'), c.get('userId'));
  if (!chat) return c.json({ error: 'Chat not found' }, 404);
  return c.json(ChatResponseSchema.parse(chat));
});

app.patch('/:id', zValidator('json', UpdateChatSchema), async (c) => {
  const updated = await chatService.updateChat(c.req.param('id'), c.get('userId'), c.req.valid('json'));
  if (!updated) return c.json({ error: 'Chat not found' }, 404);
  return c.json(ChatResponseSchema.parse(updated));
});

app.delete('/:id', async (c) => {
  const deleted = await chatService.deleteChat(c.req.param('id'), c.get('userId'));
  if (!deleted) return c.json({ error: 'Chat not found' }, 404);
  return c.json({ success: true });
});

export default app;
