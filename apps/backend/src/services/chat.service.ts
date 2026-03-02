import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db';
import { chats } from '../db/schema';

type ChatMode = 'conversation' | 'translation' | 'improve';

export async function listChats(userId: string) {
  return db.select().from(chats).where(eq(chats.userId, userId)).orderBy(desc(chats.updatedAt));
}

export async function createChat(
  userId: string,
  data: { title: string; mode: ChatMode; level: number }
) {
  const [chat] = await db.insert(chats).values({ userId, ...data }).returning();
  return chat;
}

export async function getChat(id: string, userId: string) {
  const [chat] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, id), eq(chats.userId, userId)))
    .limit(1);
  return chat ?? null;
}

export async function updateChat(
  id: string,
  userId: string,
  data: Partial<{ title: string; mode: ChatMode; level: number }>
) {
  const existing = await getChat(id, userId);
  if (!existing) return null;
  const [updated] = await db
    .update(chats)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(chats.id, id))
    .returning();
  return updated;
}

export async function deleteChat(id: string, userId: string) {
  const existing = await getChat(id, userId);
  if (!existing) return false;
  await db.delete(chats).where(eq(chats.id, id));
  return true;
}
