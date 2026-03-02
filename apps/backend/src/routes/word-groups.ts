import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { and, count, eq } from 'drizzle-orm';
import {
  WordGroupListResponseSchema,
  WordGroupItemListResponseSchema,
  WordGroupSchema,
  WordGroupItemSchema,
  AddWordToGroupBodySchema,
} from '@language-app/shared';
import { db } from '../db';
import { wordGroups, wordGroupItems, vocabulary } from '../db/schema';
import { authMiddleware, type AuthVariables } from '../middleware/auth';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

// GET /word-groups — list user's custom groups with word counts
app.get('/', async (c) => {
  const userId = c.get('userId');

  const groups = await db.select().from(wordGroups).where(eq(wordGroups.userId, userId));

  const groupsWithCounts = await Promise.all(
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

  return c.json(WordGroupListResponseSchema.parse({ groups: groupsWithCounts }));
});

// POST /word-groups — create a new group
app.post('/', zValidator('json', z.object({ name: z.string().min(1).max(100) })), async (c) => {
  const userId = c.get('userId');
  const { name } = c.req.valid('json');

  const [group] = await db.insert(wordGroups).values({ userId, name }).returning();

  return c.json(
    WordGroupSchema.parse({ ...group, wordCount: 0, createdAt: group.createdAt.toISOString() }),
    201
  );
});

// DELETE /word-groups/:id — delete a group
app.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const { id } = c.req.param();

  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, id), eq(wordGroups.userId, userId)))
    .limit(1);

  if (!group) return c.json({ error: 'Group not found' }, 404);

  await db.delete(wordGroups).where(eq(wordGroups.id, id));
  return c.body(null, 204);
});

// GET /word-groups/:id/words — list words in a group
app.get('/:id/words', async (c) => {
  const userId = c.get('userId');
  const { id } = c.req.param();

  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, id), eq(wordGroups.userId, userId)))
    .limit(1);

  if (!group) return c.json({ error: 'Group not found' }, 404);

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
    .where(eq(wordGroupItems.wordGroupId, id));

  const mapped = items.map((item) => ({
    id: item.id,
    wordGroupId: item.wordGroupId,
    vocabularyId: item.vocabularyId ?? null,
    korean: item.vocabKorean ?? item.itemKorean ?? '',
    english: item.vocabEnglish ?? item.itemEnglish ?? '',
    partOfSpeech: item.vocabPartOfSpeech ?? null,
    romanization: item.vocabRomanization ?? null,
  }));

  return c.json(WordGroupItemListResponseSchema.parse({ items: mapped }));
});

// POST /word-groups/:id/words — add a word to a group
app.post('/:id/words', zValidator('json', AddWordToGroupBodySchema), async (c) => {
  const userId = c.get('userId');
  const { id } = c.req.param();
  const body = c.req.valid('json');

  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, id), eq(wordGroups.userId, userId)))
    .limit(1);

  if (!group) return c.json({ error: 'Group not found' }, 404);

  let newItem: typeof wordGroupItems.$inferInsert;

  if ('vocabularyId' in body) {
    const [vocab] = await db
      .select()
      .from(vocabulary)
      .where(eq(vocabulary.id, body.vocabularyId))
      .limit(1);
    if (!vocab) return c.json({ error: 'Vocabulary word not found' }, 404);

    newItem = { wordGroupId: id, vocabularyId: body.vocabularyId };
  } else {
    newItem = { wordGroupId: id, korean: body.korean, english: body.english };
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

  return c.json(
    WordGroupItemSchema.parse({
      id: inserted.id,
      wordGroupId: inserted.wordGroupId,
      vocabularyId: inserted.vocabularyId ?? null,
      korean: vocabRow?.korean ?? inserted.korean ?? '',
      english: vocabRow?.english ?? inserted.english ?? '',
      partOfSpeech: vocabRow?.partOfSpeech ?? null,
      romanization: vocabRow?.romanization ?? null,
    }),
    201
  );
});

// DELETE /word-groups/:id/words/:itemId — remove a word from a group
app.delete('/:id/words/:itemId', async (c) => {
  const userId = c.get('userId');
  const { id, itemId } = c.req.param();

  const [group] = await db
    .select()
    .from(wordGroups)
    .where(and(eq(wordGroups.id, id), eq(wordGroups.userId, userId)))
    .limit(1);

  if (!group) return c.json({ error: 'Group not found' }, 404);

  const [item] = await db
    .select()
    .from(wordGroupItems)
    .where(and(eq(wordGroupItems.id, itemId), eq(wordGroupItems.wordGroupId, id)))
    .limit(1);

  if (!item) return c.json({ error: 'Word not found' }, 404);

  await db.delete(wordGroupItems).where(eq(wordGroupItems.id, itemId));
  return c.body(null, 204);
});

export default app;
