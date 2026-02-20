import { streamObject, streamText, convertToModelMessages, type UIMessage } from "ai";
import { openai } from "@ai-sdk/openai";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { and, eq } from "drizzle-orm";
import { ChatRequestSchema, FlashcardSetSchema } from "@language-app/shared";
import { db } from "../db";
import { chats, messages } from "../db/schema";
import { buildSystemPrompt } from "../ai/prompts";
import { authMiddleware, type AuthVariables } from "../middleware/auth";
import { chatValidator } from "../middleware/aiChatValidator";

const app = new Hono<{ Variables: AuthVariables }>();

function getTextFromParts(parts: Array<{ type: string; [key: string]: unknown }>): string {
  return parts
    .filter((p) => p.type === "text")
    .map((p) => (p.text as string) ?? "")
    .join("");
}

app.post(
  "/",
  authMiddleware,
  chatValidator,
  async (c) => {
    const chatId = c.get("chatId");
    const clientMessages = c.get("messages");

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

    const lastMessage = clientMessages[clientMessages.length - 1];
    const lastMessageText = lastMessage ? getTextFromParts(lastMessage.parts) : "";

    if (lastMessage?.role === "user" && lastMessageText) {
      await db.insert(messages).values({
        chatId,
        role: "user",
        content: lastMessageText,
      });
    }

    // if (chat.mode === "word_learning") {
    //   const result = streamObject({
    //     model: openai("gpt-4o"),
    //     schema: FlashcardSetSchema,
    //     system: systemPrompt,
    //     prompt: lastMessageText || "Generate a flashcard set appropriate for my level.",
    //   });
    //   return result.toTextStreamResponse();
    // }

    const result = streamText({
      model: openai("gpt-5-mini"),
      system: systemPrompt,
      messages: await convertToModelMessages(clientMessages),
      onFinish: async ({ text }) => {
        await db.insert(messages).values({
          chatId,
          role: "assistant",
          content: text,
        });

        console.log(`ChatID: ${chatId}:`, text);
        await db
          .update(chats)
          .set({ updatedAt: new Date() })
          .where(eq(chats.id, chatId));
      },
    });

    return result.toUIMessageStreamResponse();
  }
);

export default app;
