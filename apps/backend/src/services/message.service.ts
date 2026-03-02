import { and, asc, eq } from 'drizzle-orm';
import { db } from '../db';
import { chats, messages } from '../db/schema';

type MessageRole = 'user' | 'assistant' | 'system';

export async function listMessages(chatId: string, userId: string) {
  const [chat] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);
  if (!chat) return null;
  return db.select().from(messages).where(eq(messages.chatId, chatId)).orderBy(asc(messages.createdAt));
}

export async function insertMessage(chatId: string, role: MessageRole, content: string) {
  const [message] = await db.insert(messages).values({ chatId, role, content }).returning();
  return message;
}

export async function touchChatTimestamp(chatId: string) {
  await db.update(chats).set({ updatedAt: new Date() }).where(eq(chats.id, chatId));
}
