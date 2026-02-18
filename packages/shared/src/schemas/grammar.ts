import { z } from "zod";
import { LevelSchema } from "./ai";

export const GrammarPointResponseSchema = z.object({
  id: z.string().uuid(),
  level: LevelSchema,
  title: z.string(),
  explanation: z.string(),
  pattern: z.string(),
  examples: z.array(z.string()),
});
export type GrammarPointResponse = z.infer<typeof GrammarPointResponseSchema>;

export const GrammarListResponseSchema = z.object({
  grammarPoints: z.array(GrammarPointResponseSchema),
});
export type GrammarListResponse = z.infer<typeof GrammarListResponseSchema>;
