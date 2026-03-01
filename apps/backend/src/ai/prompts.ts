import { eq } from "drizzle-orm";
import type { ChatMode } from "@language-app/shared";
import { db } from "../db";
import { grammarPoints, vocabulary } from "../db/schema";
import type { FormalityLevel } from "../middleware/aiChatValidator";

const FORMALITY_DESCRIPTORS: Record<FormalityLevel, string> = {
  formal: "합쇼체 (formal/official speech — used in presentations, formal business settings, news broadcasts)",
  polite: "해요체 (polite informal — everyday respectful speech, appropriate with strangers and acquaintances)",
  casual: "해체/해라체 (casual — used with close friends of similar age, diary writing)",
  banmal: "반말 (very informal — close friends, younger people, or internal monologue; drop all polite endings)",
};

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

//   translation: `You are a precise Korean-English translation assistant.
// For each translation request:
// 1. Provide the translation
// 2. Note the formality level used (informal 반말 vs formal 존댓말)
// 3. Explain any culturally specific nuances
// 4. Offer alternative phrasings when relevant
// Be educational, not just transactional.`,

translation: `You are a precise Korean-English translation assistant.
For each translation request:
1. Provide the translation`,

  improve: `You are a Korean writing coach. When the user submits Korean text, provide:
1. A corrected version in the [KO] block — clean, correct Korean only, no labels or markers
2. A corrections list in the [CORRECTIONS] block — each change on its own line, format exactly: "N. original → corrected — grammar rule or explanation"
   Example line: "1. 나는 → 저는 — 저는 is the polite first-person pronoun; use it in 해요체"
3. An English meaning check in the [EN] block — confirm what the corrected text means so the learner can verify
Be specific about grammar rules. Focus on patterns, not just individual errors.`,

//   word_learning: `You are a Korean vocabulary tutor. Generate engaging flashcard sets for the requested topic or word list.
// Each flashcard must include: Korean (Hangul), English meaning, romanization (using Revised Romanization), part of speech, a natural example sentence, and its English translation.
// Make example sentences authentic and useful for real conversations at the user's level.`,
};

export async function buildSystemPrompt(
  mode: ChatMode,
  level: number,
  formality: FormalityLevel = "polite"
): Promise<string> {
  const [vocabSamples, grammarSamples] = await Promise.all([
    db.select().from(vocabulary).where(eq(vocabulary.level, level)).limit(10),
    db
      .select()
      .from(grammarPoints)
      .where(eq(grammarPoints.level, level))
      .limit(25),
  ]);

  const levelDesc =
    LEVEL_DESCRIPTORS[level] ?? LEVEL_DESCRIPTORS[3];

  let prompt = `${MODE_BASE_INSTRUCTIONS[mode]}\n\n`;
  prompt += `USER LEVEL: ${level}/6 — ${levelDesc}\n\n`;
  prompt += `FORMALITY LEVEL: Use ${FORMALITY_DESCRIPTORS[formality]}. Maintain this speech level consistently throughout your Korean response.\n\n`;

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
    prompt += "\n\n";
  }

  if (mode === "improve") {
    prompt += `RESPONSE FORMAT — REQUIRED: Use exactly these tags in this order:
[KO]
<corrected Korean text only — no labels, markers, or commentary>
[/KO]
[CORRECTIONS]
<numbered list, one correction per line, format: "N. original → corrected — grammar rule">
[/CORRECTIONS]
[EN]
<English meaning of the corrected text so the learner can verify>
[/EN]
Never include any text outside these tags.`;
  } else {
    prompt += `RESPONSE FORMAT — REQUIRED: Use exactly these tags in this order:
[KO]
<Korean text — your main response in Korean>
[/KO]
[EN]
<English — briefly explain the meaning or give a translation so the learner can verify understanding>
[/EN]
Never include any text outside these tags.`;
  }

  return prompt;
}
