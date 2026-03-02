import { and, count, eq } from 'drizzle-orm';
import { db } from '../db';
import { wordGroups, wordGroupItems, vocabulary } from '../db/schema';

export async function listWordGroups(userId: string) {
  const groups = await db.select().from(wordGroups).where(eq(wordGroups.userId, userId));

  return Promise.all(
    groups.map(async (group) => {
      const [{ value }] = await db
        .select({ value: count() })
        .from(wordGroupItems)
        .where(eq(wordGroupItems.wordGroupId, group.id));

      return {
        id: group.id,
        name: group.name,
        wordCount: Number(value),
        createdAt: group.createdAt.toISOString(),
      };
    })
  );
}

export async function createWordGroup(userId: string, name: string) {
  const [group] = await db.insert(wordGroups).values({ userId, name }).returning();
  return group;
}

export async function deleteWordGroup(id: string, userId: string) {
  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, id), eq(wordGroups.userId, userId)))
    .limit(1);
  if (!group) return false;
  await db.delete(wordGroups).where(eq(wordGroups.id, id));
  return true;
}

export async function listGroupWords(groupId: string, userId: string) {
  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, groupId), eq(wordGroups.userId, userId)))
    .limit(1);
  if (!group) return null;

  const items = await db
    .select({
      id: wordGroupItems.id,
      wordGroupId: wordGroupItems.wordGroupId,
      vocabularyId: wordGroupItems.vocabularyId,
      itemKorean: wordGroupItems.korean,
      itemEnglish: wordGroupItems.english,
      vocabKorean: vocabulary.korean,
      vocabEnglish: vocabulary.english,
      vocabPartOfSpeech: vocabulary.partOfSpeech,
      vocabRomanization: vocabulary.romanization,
    })
    .from(wordGroupItems)
    .leftJoin(vocabulary, eq(wordGroupItems.vocabularyId, vocabulary.id))
    .where(eq(wordGroupItems.wordGroupId, groupId));

  return items.map((item) => ({
    id: item.id,
    wordGroupId: item.wordGroupId,
    vocabularyId: item.vocabularyId ?? null,
    korean: item.vocabKorean ?? item.itemKorean ?? '',
    english: item.vocabEnglish ?? item.itemEnglish ?? '',
    partOfSpeech: item.vocabPartOfSpeech ?? null,
    romanization: item.vocabRomanization ?? null,
  }));
}

type AddWordBody =
  | { vocabularyId: string }
  | { korean: string; english: string };

export async function addWordToGroup(groupId: string, userId: string, body: AddWordBody) {
  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, groupId), eq(wordGroups.userId, userId)))
    .limit(1);
  if (!group) return 'group-not-found' as const;

  let newItem: typeof wordGroupItems.$inferInsert;

  if ('vocabularyId' in body) {
    const [vocab] = await db
      .select()
      .from(vocabulary)
      .where(eq(vocabulary.id, body.vocabularyId))
      .limit(1);
    if (!vocab) return 'vocab-not-found' as const;
    newItem = { wordGroupId: groupId, vocabularyId: body.vocabularyId };
  } else {
    newItem = { wordGroupId: groupId, korean: body.korean, english: body.english };
  }

  const [inserted] = await db.insert(wordGroupItems).values(newItem).returning();

  const vocabRow = inserted.vocabularyId
    ? await db
        .select()
        .from(vocabulary)
        .where(eq(vocabulary.id, inserted.vocabularyId))
        .limit(1)
        .then((r) => r[0] ?? null)
    : null;

  return {
    id: inserted.id,
    wordGroupId: inserted.wordGroupId,
    vocabularyId: inserted.vocabularyId ?? null,
    korean: vocabRow?.korean ?? inserted.korean ?? '',
    english: vocabRow?.english ?? inserted.english ?? '',
    partOfSpeech: vocabRow?.partOfSpeech ?? null,
    romanization: vocabRow?.romanization ?? null,
  };
}

export async function removeWordFromGroup(groupId: string, itemId: string, userId: string) {
  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, groupId), eq(wordGroups.userId, userId)))
    .limit(1);
  if (!group) return 'group-not-found' as const;

  const [item] = await db
    .select()
    .from(wordGroupItems)
    .where(and(eq(wordGroupItems.id, itemId), eq(wordGroupItems.wordGroupId, groupId)))
    .limit(1);
  if (!item) return 'item-not-found' as const;

  await db.delete(wordGroupItems).where(eq(wordGroupItems.id, itemId));
  return 'ok' as const;
}
