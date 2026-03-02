import { Hono } from 'hono';
import { and, asc, eq } from 'drizzle-orm';
import { MessagesListResponseSchema } from '@language-app/shared';
import { db } from '../db';
import { chats, messages } from '../db/schema';
import { authMiddleware, type AuthVariables } from '../middleware/auth';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

app.get('/:chatId/messages', async (c) => {
  const userId = c.get('userId');
  const chatId = c.req.param('chatId');

  const [chat] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  if (!chat) {
    return c.json({ error: 'Chat not found' }, 404);
  }

  const chatMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(asc(messages.createdAt));

  const validated = MessagesListResponseSchema.parse({
    messages: chatMessages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
  });

  return c.json(validated);
});

export default app;
