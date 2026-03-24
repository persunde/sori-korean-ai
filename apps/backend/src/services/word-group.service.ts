import { and, count, eq, inArray } from 'drizzle-orm';
import { db } from '../db';
import { wordGroups, wordGroupItems, vocabulary } from '../db/schema';

type Err<T extends string> = { ok: false; code: T };
type Ok<T = void> = T extends void ? { ok: true } : { ok: true; data: T };

type WordGroupItemShape = {
  id: string;
  wordGroupId: string;
  vocabularyId: string | null;
  korean: string;
  english: string;
  partOfSpeech: string | null;
  romanization: string | null;
};

export async function listWordGroups(userId: string) {
  const groups = await db.select().from(wordGroups).where(eq(wordGroups.userId, userId));

  if (groups.length === 0) return [];

  const counts = await db
    .select({ groupId: wordGroupItems.wordGroupId, total: count() })
    .from(wordGroupItems)
    .where(inArray(wordGroupItems.wordGroupId, groups.map((g) => g.id)))
    .groupBy(wordGroupItems.wordGroupId);

  const countMap = Object.fromEntries(counts.map((c) => [c.groupId, Number(c.total)]));

  return groups.map((group) => ({
    id: group.id,
    name: group.name,
    wordCount: countMap[group.id] ?? 0,
    createdAt: group.createdAt.toISOString(),
  }));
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

export async function addWordToGroup(
  groupId: string,
  userId: string,
  body: AddWordBody
): Promise<Err<'group-not-found' | 'vocab-not-found'> | Ok<WordGroupItemShape>> {
  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, groupId), eq(wordGroups.userId, userId)))
    .limit(1);
  if (!group) return { ok: false, code: 'group-not-found' };

  let newItem: typeof wordGroupItems.$inferInsert;

  if ('vocabularyId' in body) {
    const [vocab] = await db
      .select()
      .from(vocabulary)
      .where(eq(vocabulary.id, body.vocabularyId))
      .limit(1);
    if (!vocab) return { ok: false, code: 'vocab-not-found' };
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
    ok: true,
    data: {
      id: inserted.id,
      wordGroupId: inserted.wordGroupId,
      vocabularyId: inserted.vocabularyId ?? null,
      korean: vocabRow?.korean ?? inserted.korean ?? '',
      english: vocabRow?.english ?? inserted.english ?? '',
      partOfSpeech: vocabRow?.partOfSpeech ?? null,
      romanization: vocabRow?.romanization ?? null,
    },
  };
}

export async function removeWordFromGroup(
  groupId: string,
  itemId: string,
  userId: string
): Promise<Err<'group-not-found' | 'item-not-found'> | Ok> {
  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, groupId), eq(wordGroups.userId, userId)))
    .limit(1);
  if (!group) return { ok: false, code: 'group-not-found' };

  const [item] = await db
    .select()
    .from(wordGroupItems)
    .where(and(eq(wordGroupItems.id, itemId), eq(wordGroupItems.wordGroupId, groupId)))
    .limit(1);
  if (!item) return { ok: false, code: 'item-not-found' };

  await db.delete(wordGroupItems).where(eq(wordGroupItems.id, itemId));
  return { ok: true };
}
