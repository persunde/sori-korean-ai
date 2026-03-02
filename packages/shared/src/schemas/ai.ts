import { z } from 'zod';

export const ChatModeSchema = z.enum([
  'conversation',
  'translation',
  'improve',
  // "word_learning",
]);
export type ChatMode = z.infer<typeof ChatModeSchema>;

export const LevelSchema = z.number().int().min(1).max(6);
export type Level = z.infer<typeof LevelSchema>;

export const PartOfSpeechSchema = z.enum([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'particle',
  'other',
]);
export type PartOfSpeech = z.infer<typeof PartOfSpeechSchema>;

export const FlashcardSchema = z.object({
  korean: z.string(),
  english: z.string(),
  romanization: z.string(),
  partOfSpeech: PartOfSpeechSchema,
  exampleSentence: z.string(),
  exampleTranslation: z.string(),
  difficulty: LevelSchema,
});
export type Flashcard = z.infer<typeof FlashcardSchema>;

export const FlashcardSetSchema = z.object({
  cards: z.array(FlashcardSchema),
  topic: z.string(),
});
export type FlashcardSet = z.infer<typeof FlashcardSetSchema>;

export const ChatModeLabels: Record<ChatMode, string> = {
  conversation: 'Conversation',
  translation: 'Translation',
  improve: 'Improve My Korean',
  // word_learning: "Word Learning",
};

export const ChatModeDescriptions: Record<ChatMode, string> = {
  conversation: 'Chat freely in Korean at your level',
  translation: 'Translate between Korean and English',
  improve: 'Write Korean and get corrections',
  // word_learning: "Learn vocabulary with flashcards",
};

export const LevelDescriptions: Record<number, string> = {
  1: 'Beginner — basic greetings, simple sentences',
  2: 'Elementary — basic daily conversations',
  3: 'Intermediate — familiar topics, TOPIK 3-4',
  4: 'Upper-Intermediate — nuanced discussions, TOPIK 4-5',
  5: 'Advanced — academic and professional contexts',
  6: 'Near-Native — full idiomatic fluency',
};
