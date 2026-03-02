import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { and, eq, inArray } from 'drizzle-orm';
import { generateText, Output } from 'ai';
import { openai } from '@ai-sdk/openai';
import { LevelSchema, PracticeSessionSchema, RecordResultBodySchema } from '@language-app/shared';

import { db } from '../db';
import { vocabulary, wordGroups, wordGroupItems, wordProgress } from '../db/schema';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import z4 from 'zod/v4';

const app = new Hono<{ Variables: AuthVariables }>();

app.use('*', authMiddleware);

// ─── Weighted selection helpers ───────────────────────────────────────────────

type ProgressMap = Record<string, { correctCount: number; wrongCount: number; skipCount: number }>;

function getWeight(correctCount: number, wrongCount: number, skipCount: number): number {
  const score = correctCount - wrongCount;
  let weight: number;
  if (correctCount === 0 && wrongCount === 0) weight = 4;
  else if (score <= -2) weight = 6;
  else if (score === -1) weight = 5;
  else if (score === 0) weight = 4;
  else if (score <= 2) weight = 3;
  else if (score <= 4) weight = 2;
  else weight = 1;

  if (skipCount >= 3) weight = Math.min(weight, 2);
  return weight;
}

function weightedSample<T>(items: T[], weights: number[], n: number): T[] {
  if (items.length <= n) return [...items];

  const selected: T[] = [];
  const remaining = [...items];
  const remainingWeights = [...weights];

  while (selected.length < n && remaining.length > 0) {
    const total = remainingWeights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < remainingWeights.length; i++) {
      rand -= remainingWeights[i];
      if (rand <= 0) {
        idx = i;
        break;
      }
    }
    selected.push(remaining[idx]);
    remaining.splice(idx, 1);
    remainingWeights.splice(idx, 1);
  }

  return selected;
}

// ─── GET /word-practice/session ───────────────────────────────────────────────

const SessionQuerySchema = z.union([
  z.object({ level: z.coerce.number().pipe(LevelSchema) }),
  z.object({ groupId: z.string().uuid() }),
]);

app.get('/session', zValidator('query', SessionQuerySchema), async (c) => {
  const userId = c.get('userId');
  const query = c.req.valid('query');

  type RawWord = {
    id: string;
    korean: string;
    english: string;
    romanization: string | null;
    partOfSpeech: string | null;
    source: 'vocabulary' | 'custom';
    vocabularyId: string | null;
    wordGroupItemId: string | null;
  };

  let rawWords: RawWord[] = [];

  if ('level' in query) {
    const vocabRows = await db.select().from(vocabulary).where(eq(vocabulary.level, query.level));

    rawWords = vocabRows.map((v) => ({
      id: v.id,
      korean: v.korean,
      english: v.english,
      romanization: v.romanization ?? null,
      partOfSpeech: v.partOfSpeech,
      source: 'vocabulary' as const,
      vocabularyId: v.id,
      wordGroupItemId: null,
    }));
  } else {
    const [group] = await db
      .select()
      .from(wordGroups)
      .where(and(eq(wordGroups.id, query.groupId), eq(wordGroups.userId, userId)))
      .limit(1);

    if (!group) return c.json({ error: 'Group not found' }, 404);

    const items = await db
      .select({
        itemId: wordGroupItems.id,
        itemKorean: wordGroupItems.korean,
        itemEnglish: wordGroupItems.english,
        vocabularyId: wordGroupItems.vocabularyId,
        vocabKorean: vocabulary.korean,
        vocabEnglish: vocabulary.english,
        vocabRomanization: vocabulary.romanization,
        vocabPartOfSpeech: vocabulary.partOfSpeech,
      })
      .from(wordGroupItems)
      .leftJoin(vocabulary, eq(wordGroupItems.vocabularyId, vocabulary.id))
      .where(eq(wordGroupItems.wordGroupId, query.groupId));

    rawWords = items.map((item) => ({
      id: item.itemId,
      korean: item.vocabKorean ?? item.itemKorean ?? '',
      english: item.vocabEnglish ?? item.itemEnglish ?? '',
      romanization: item.vocabRomanization ?? null,
      partOfSpeech: item.vocabPartOfSpeech ?? null,
      source: item.vocabularyId ? ('vocabulary' as const) : ('custom' as const),
      vocabularyId: item.vocabularyId ?? null,
      wordGroupItemId: item.vocabularyId ? null : item.itemId,
    }));
  }

  if (rawWords.length === 0) return c.json({ words: [] });

  // Fetch progress for all words in one query each
  const vocabIds = rawWords.filter((w) => w.vocabularyId).map((w) => w.vocabularyId as string);

  const itemIds = rawWords.filter((w) => w.wordGroupItemId).map((w) => w.wordGroupItemId as string);

  const progressMap: ProgressMap = {};

  if (vocabIds.length > 0) {
    const rows = await db
      .select()
      .from(wordProgress)
      .where(and(eq(wordProgress.userId, userId), inArray(wordProgress.vocabularyId, vocabIds)));
    for (const row of rows) {
      if (row.vocabularyId) {
        progressMap[`v:${row.vocabularyId}`] = {
          correctCount: row.correctCount,
          wrongCount: row.wrongCount,
          skipCount: row.skipCount,
        };
      }
    }
  }

  if (itemIds.length > 0) {
    const rows = await db
      .select()
      .from(wordProgress)
      .where(and(eq(wordProgress.userId, userId), inArray(wordProgress.wordGroupItemId, itemIds)));
    for (const row of rows) {
      if (row.wordGroupItemId) {
        progressMap[`i:${row.wordGroupItemId}`] = {
          correctCount: row.correctCount,
          wrongCount: row.wrongCount,
          skipCount: row.skipCount,
        };
      }
    }
  }

  const weights = rawWords.map((w) => {
    const key = w.vocabularyId ? `v:${w.vocabularyId}` : `i:${w.wordGroupItemId}`;
    const prog = progressMap[key] ?? { correctCount: 0, wrongCount: 0, skipCount: 0 };
    return getWeight(prog.correctCount, prog.wrongCount, prog.skipCount);
  });

  const selected = weightedSample(rawWords, weights, 15);

  const words = selected.map((w) => {
    const key = w.vocabularyId ? `v:${w.vocabularyId}` : `i:${w.wordGroupItemId}`;
    const prog = progressMap[key] ?? { correctCount: 0, wrongCount: 0, skipCount: 0 };
    return {
      id: w.vocabularyId ?? w.wordGroupItemId ?? w.id,
      korean: w.korean,
      english: w.english,
      romanization: w.romanization,
      partOfSpeech: w.partOfSpeech,
      source: w.source,
      vocabularyId: w.vocabularyId,
      wordGroupItemId: w.wordGroupItemId,
      correctCount: prog.correctCount,
      wrongCount: prog.wrongCount,
      skipCount: prog.skipCount,
    };
  });

  return c.json(PracticeSessionSchema.parse({ words }));
});

// ─── POST /word-practice/record ───────────────────────────────────────────────

app.post('/record', zValidator('json', RecordResultBodySchema), async (c) => {
  const userId = c.get('userId');
  const body = c.req.valid('json');

  if (!body.vocabularyId && !body.wordGroupItemId) {
    return c.json({ error: 'vocabularyId or wordGroupItemId required' }, 400);
  }

  const increment =
    body.result === 'correct'
      ? { correctCount: 1, wrongCount: 0, skipCount: 0 }
      : body.result === 'wrong'
        ? { correctCount: 0, wrongCount: 1, skipCount: 0 }
        : { correctCount: 0, wrongCount: 0, skipCount: 1 };

  const existing = body.vocabularyId
    ? await db
        .select()
        .from(wordProgress)
        .where(
          and(eq(wordProgress.userId, userId), eq(wordProgress.vocabularyId, body.vocabularyId))
        )
        .limit(1)
    : await db
        .select()
        .from(wordProgress)
        .where(
          and(
            eq(wordProgress.userId, userId),
            eq(wordProgress.wordGroupItemId, body.wordGroupItemId!)
          )
        )
        .limit(1);

  if (existing.length > 0) {
    const row = existing[0];
    await db
      .update(wordProgress)
      .set({
        correctCount: row.correctCount + increment.correctCount,
        wrongCount: row.wrongCount + increment.wrongCount,
        skipCount: row.skipCount + increment.skipCount,
        lastSeen: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(wordProgress.id, row.id));
  } else {
    await db.insert(wordProgress).values({
      userId,
      vocabularyId: body.vocabularyId,
      wordGroupItemId: body.wordGroupItemId,
      correctCount: increment.correctCount,
      wrongCount: increment.wrongCount,
      skipCount: increment.skipCount,
      lastSeen: new Date(),
    });
  }

  return c.json({ ok: true });
});

// ─── POST /word-practice/check-sentence ──────────────────────────────────────

const CheckSentenceBodySchema = z.object({
  korean: z.string(),
  english: z.string(),
  sentence: z.string().min(1),
  level: z.number().int().min(1).max(6).optional(),
});

const sentenceCheckSchema = z4.object({
  correctedSentence: z.string(),
  isAcceptable: z.boolean(),
  feedback: z.string().optional(),
});

const LEVEL_LABELS: Record<number, string> = {
  1: 'A1 (beginner)',
  2: 'A2',
  3: 'B1',
  4: 'B2',
  5: 'C1',
  6: 'C2 (advanced)',
};

app.post('/check-sentence', zValidator('json', CheckSentenceBodySchema), async (c) => {
  const { korean, english, sentence, level } = c.req.valid('json');
  const levelLabel = level != null ? (LEVEL_LABELS[level] ?? `Level ${level}`) : null;

  const response = await generateText({
    model: openai('gpt-4o-mini'),
    output: Output.object({ schema: sentenceCheckSchema }),
    prompt: `You are a Korean language teacher. The student is practicing the word "${korean}" (${english}).
They wrote this Korean sentence: "${sentence}"

Check if the sentence is grammatically correct Korean and uses the word "${korean}" appropriately.${levelLabel ? `\nThe student is at ${levelLabel} level. The sentence must match this level — flag it as unacceptable if it is too simple (e.g. a one-word or trivially short sentence at B1+ level).` : ''}

Return:
- correctedSentence: the corrected sentence (identical to input if already correct)
- isAcceptable: true if the sentence is grammatically correct, uses the word properly, and matches the expected complexity
- feedback: a brief note (1 sentence) on the main issue, or omit if the sentence is fully correct`,
  });

  return c.json(response.output);
});

export default app;
