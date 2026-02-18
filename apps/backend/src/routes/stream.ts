import { streamObject, streamText } from "ai";
import { openai } from "@ai-sdk/openai";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { and, eq } from "drizzle-orm";
import { ChatRequestSchema, FlashcardSetSchema } from "@language-app/shared";
import { db } from "../db";
import { chats, messages } from "../db/schema";
import { buildSystemPrompt } from "../ai/prompts";
import { authMiddleware, type AuthVariables } from "../middleware/auth";

const app = new Hono<{ Variables: AuthVariables }>();

app.post(
  "/",
  authMiddleware,
  zValidator("json", ChatRequestSchema),
  async (c) => {
    const { chatId, messages: clientMessages } = c.req.valid("json");
    const userId = c.get("userId");

    const [chat] = await db
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);

    if (!chat) {
      return c.json({ error: "Chat not found" }, 404);
    }

    const systemPrompt = await buildSystemPrompt(chat.mode, chat.level);

    // Persist the latest user message
    const lastMessage = clientMessages[clientMessages.length - 1];
    if (lastMessage?.role === "user") {
      await db.insert(messages).values({
        chatId,
        role: "user",
        content: lastMessage.content,
      });
    }

    if (chat.mode === "word_learning") {
      const result = streamObject({
        model: openai("gpt-4o"),
        schema: FlashcardSetSchema,
        system: systemPrompt,
        prompt:
          lastMessage?.content ??
          "Generate a flashcard set appropriate for my level.",
      });
      return result.toTextStreamResponse();
    }

    const result = streamText({
      model: openai("gpt-4o"),
      system: systemPrompt,
      messages: clientMessages,
      onFinish: async ({ text }) => {
        await db.insert(messages).values({
          chatId,
          role: "assistant",
          content: text,
        });
        // Update chat updatedAt
        await db
          .update(chats)
          .set({ updatedAt: new Date() })
          .where(eq(chats.id, chatId));
      },
    });

    return result.toDataStreamResponse();
  }
);

export default app;
