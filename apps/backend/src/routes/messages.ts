import { Hono } from 'hono';
import { MessagesListResponseSchema } from '@language-app/shared';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import * as messageService from '../services/message.service';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

app.get('/:chatId/messages', async (c) => {
  const chatMessages = await messageService.listMessages(c.req.param('chatId'), c.get('userId'));
  if (!chatMessages) return c.json({ error: 'Chat not found' }, 404);
  return c.json(MessagesListResponseSchema.parse({ messages: chatMessages }));
});

export default app;
