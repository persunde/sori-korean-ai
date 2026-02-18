import { eq } from "drizzle-orm";
import type { ChatMode } from "@language-app/shared";
import { db } from "../db";
import { grammarPoints, vocabulary } from "../db/schema";

const LEVEL_DESCRIPTORS: Record<number, string> = {
  1: "absolute beginner (basic greetings, numbers, simple phrases, ~100 words)",
  2: "elementary (basic daily conversations, present/past tense, ~500 words)",
  3: "intermediate (familiar topics, can express opinions simply, TOPIK 3-4, ~2000 words)",
  4: "upper-intermediate (nuanced discussions, complex grammar, TOPIK 4-5, ~5000 words)",
  5: "advanced (academic and professional contexts, formal writing, ~10000 words)",
  6: "near-native (full idiomatic fluency, cultural nuances, slang, no vocabulary limit)",
};

const MODE_BASE_INSTRUCTIONS: Record<ChatMode, string> = {
  conversation: `You are a friendly Korean conversation partner helping a language learner practice.
Speak primarily in Korean, calibrated to the user's level. At lower levels (1-2), use simple sentences and provide English translations in parentheses. At higher levels (3-6), use Korean mostly or exclusively.
Naturally correct grammar mistakes by echoing the correct version, not by interrupting the flow.
Ask follow-up questions to keep the conversation going.`,

  translation: `You are a precise Korean-English translation assistant.
For each translation request:
1. Provide the translation
2. Note the formality level used (informal 반말 vs formal 존댓말)
3. Explain any culturally specific nuances
4. Offer alternative phrasings when relevant
Be educational, not just transactional.`,

  improve: `You are a Korean writing coach. When the user submits Korean text:
1. Show the corrected version (marked as ✅ 교정)
2. List specific corrections with explanations (marked as 📝 설명)
3. Suggest a more natural/idiomatic alternative phrasing (marked as 💡 더 자연스럽게)
Be encouraging and constructive. Focus on patterns the user can improve, not just individual errors.`,

  word_learning: `You are a Korean vocabulary tutor. Generate engaging flashcard sets for the requested topic or word list.
Each flashcard must include: Korean (Hangul), English meaning, romanization (using Revised Romanization), part of speech, a natural example sentence, and its English translation.
Make example sentences authentic and useful for real conversations at the user's level.`,
};

export async function buildSystemPrompt(
  mode: ChatMode,
  level: number
): Promise<string> {
  const [vocabSamples, grammarSamples] = await Promise.all([
    db.select().from(vocabulary).where(eq(vocabulary.level, level)).limit(10),
    db
      .select()
      .from(grammarPoints)
      .where(eq(grammarPoints.level, level))
      .limit(5),
  ]);

  const levelDesc =
    LEVEL_DESCRIPTORS[level] ?? LEVEL_DESCRIPTORS[3];

  let prompt = `${MODE_BASE_INSTRUCTIONS[mode]}\n\n`;
  prompt += `USER LEVEL: ${level}/6 — ${levelDesc}\n\n`;

  if (vocabSamples.length > 0) {
    prompt += `VOCABULARY AT THIS LEVEL (sample — use these as reference for appropriate difficulty):\n`;
    prompt += vocabSamples
      .map(
        (v) =>
          `- ${v.korean} (${v.romanization}): ${v.english} [${v.partOfSpeech}]`
      )
      .join("\n");
    prompt += "\n\n";
  }

  if (grammarSamples.length > 0) {
    prompt += `KEY GRAMMAR PATTERNS AT THIS LEVEL:\n`;
    prompt += grammarSamples
      .map(
        (g) =>
          `- ${g.title}: ${g.pattern}\n  ${g.explanation}\n  Example: ${(g.examples as string[])[0] ?? ""}`
      )
      .join("\n");
    prompt += "\n";
  }

  return prompt;
}
