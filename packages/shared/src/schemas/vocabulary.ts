import { z } from 'zod';
import { LevelSchema, PartOfSpeechSchema } from './ai';

const isoDateString = z.union([
  z.date().transform((d) => d.toISOString()),
  z.string().datetime(),
]);

export const VocabularyResponseSchema = z.object({
  id: z.string().uuid(),
  level: LevelSchema,
  korean: z.string(),
  english: z.string(),
  romanization: z.string(),
  exampleSentence: z.string().nullable(),
  partOfSpeech: PartOfSpeechSchema,
});
export type VocabularyResponse = z.infer<typeof VocabularyResponseSchema>;

export const VocabularyListResponseSchema = z.object({
  vocabulary: z.array(VocabularyResponseSchema),
});
export type VocabularyListResponse = z.infer<typeof VocabularyListResponseSchema>;

// ─── Word Groups ──────────────────────────────────────────────────────────────

export const WordGroupSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  wordCount: z.number().int(),
  createdAt: isoDateString,
});
export type WordGroup = z.infer<typeof WordGroupSchema>;

export const WordGroupListResponseSchema = z.object({
  groups: z.array(WordGroupSchema),
});
export type WordGroupListResponse = z.infer<typeof WordGroupListResponseSchema>;

export const WordGroupItemSchema = z.object({
  id: z.string().uuid(),
  wordGroupId: z.string().uuid(),
  vocabularyId: z.string().uuid().nullable(),
  korean: z.string(),
  english: z.string(),
  partOfSpeech: PartOfSpeechSchema.nullable(),
  romanization: z.string().nullable(),
});
export type WordGroupItem = z.infer<typeof WordGroupItemSchema>;

export const WordGroupItemListResponseSchema = z.object({
  items: z.array(WordGroupItemSchema),
});
export type WordGroupItemListResponse = z.infer<typeof WordGroupItemListResponseSchema>;

export const AddWordToGroupBodySchema = z.union([
  z.object({ vocabularyId: z.string().uuid() }),
  z.object({ korean: z.string().min(1), english: z.string().min(1) }),
]);
export type AddWordToGroupBody = z.infer<typeof AddWordToGroupBodySchema>;

// ─── Practice Session ─────────────────────────────────────────────────────────

export const PracticeWordSchema = z.object({
  id: z.string(),
  korean: z.string(),
  english: z.string(),
  romanization: z.string().nullable(),
  partOfSpeech: PartOfSpeechSchema.nullable(),
  source: z.enum(['vocabulary', 'custom']),
  vocabularyId: z.string().uuid().nullable(),
  wordGroupItemId: z.string().uuid().nullable(),
  correctCount: z.number().int(),
  wrongCount: z.number().int(),
  skipCount: z.number().int(),
});
export type PracticeWord = z.infer<typeof PracticeWordSchema>;

export const PracticeSessionSchema = z.object({
  words: z.array(PracticeWordSchema),
});
export type PracticeSession = z.infer<typeof PracticeSessionSchema>;

export const RecordResultBodySchema = z.object({
  vocabularyId: z.string().uuid().optional(),
  wordGroupItemId: z.string().uuid().optional(),
  result: z.enum(['correct', 'wrong', 'skip']),
});
export type RecordResultBody = z.infer<typeof RecordResultBodySchema>;

export const SentenceCheckResponseSchema = z.object({
  correctedSentence: z.string(),
  isAcceptable: z.boolean(),
  feedback: z.string().nullable(),
});
export type SentenceCheckResponse = z.infer<typeof SentenceCheckResponseSchema>;
