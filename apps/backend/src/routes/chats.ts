import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { and, desc, eq } from 'drizzle-orm';
import {
  CreateChatSchema,
  UpdateChatSchema,
  ChatResponseSchema,
  ChatListResponseSchema,
} from '@language-app/shared';
import { db } from '../db';
import { chats } from '../db/schema';
import { authMiddleware, type AuthVariables } from '../middleware/auth';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

app.get('/', async (c) => {
  const userId = c.get('userId');

  const userChats = await db
    .select()
    .from(chats)
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.updatedAt));

  const validated = ChatListResponseSchema.parse({
    chats: userChats.map((chat) => ({
      ...chat,
      createdAt: chat.createdAt.toISOString(),
      updatedAt: chat.updatedAt.toISOString(),
    })),
  });

  return c.json(validated);
});

app.post('/', zValidator('json', CreateChatSchema), async (c) => {
  const userId = c.get('userId');
  const body = c.req.valid('json');

  const [chat] = await db
    .insert(chats)
    .values({
      userId,
      title: body.title,
      mode: body.mode,
      level: body.level,
    })
    .returning();

  const validated = ChatResponseSchema.parse({
    ...chat,
    createdAt: chat.createdAt.toISOString(),
    updatedAt: chat.updatedAt.toISOString(),
  });

  return c.json(validated, 201);
});

app.get('/:id', async (c) => {
  const userId = c.get('userId');
  const chatId = c.req.param('id');

  const [chat] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  if (!chat) {
    return c.json({ error: 'Chat not found' }, 404);
  }

  const validated = ChatResponseSchema.parse({
    ...chat,
    createdAt: chat.createdAt.toISOString(),
    updatedAt: chat.updatedAt.toISOString(),
  });

  return c.json(validated);
});

app.patch('/:id', zValidator('json', UpdateChatSchema), async (c) => {
  const userId = c.get('userId');
  const chatId = c.req.param('id');
  const body = c.req.valid('json');

  const [existing] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  if (!existing) {
    return c.json({ error: 'Chat not found' }, 404);
  }

  const [updated] = await db
    .update(chats)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(chats.id, chatId))
    .returning();

  const validated = ChatResponseSchema.parse({
    ...updated,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });

  return c.json(validated);
});

app.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const chatId = c.req.param('id');

  const [existing] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  if (!existing) {
    return c.json({ error: 'Chat not found' }, 404);
  }

  await db.delete(chats).where(eq(chats.id, chatId));

  return c.json({ success: true });
});

export default app;
