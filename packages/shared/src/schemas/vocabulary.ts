import { z } from "zod";
import { LevelSchema, PartOfSpeechSchema } from "./ai";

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
