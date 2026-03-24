import { streamText, convertToModelMessages } from 'ai';
import type { UIMessage } from 'ai';
import { openai } from '@ai-sdk/openai';
import { Hono } from 'hono';
import { buildSystemPrompt } from '../ai/prompts';
import { env } from '../env';
import { authMiddleware, type AuthVariables } from '../middleware/auth';
import { chatValidator, type FormalityLevel } from '../middleware/aiChatValidator';
import * as chatService from '../services/chat.service';
import * as messageService from '../services/message.service';

const app = new Hono<{
  Variables: AuthVariables & { chatId: string; messages: UIMessage[]; formality: FormalityLevel };
}>();

function getTextFromParts(parts: Array<{ type: string; [key: string]: unknown }>): string {
  return parts
    .filter((p) => p.type === 'text')
    .map((p) => (p.text as string) ?? '')
    .join('');
}

app.post('/', authMiddleware, chatValidator, async (c) => {
  const chatId = c.get('chatId');
  const clientMessages = c.get('messages');
  const userId = c.get('userId');

  const chat = await chatService.getChat(chatId, userId);
  if (!chat) return c.json({ error: 'Chat not found' }, 404);

  const formality = c.get('formality');
  const systemPrompt = await buildSystemPrompt(chat.mode, chat.level, formality);

  const lastMessage = clientMessages[clientMessages.length - 1];
  const lastMessageText = lastMessage ? getTextFromParts(lastMessage.parts) : '';

  if (lastMessage?.role === 'user' && lastMessageText) {
    await messageService.insertMessage(chatId, 'user', lastMessageText);
  }

  const result = streamText({
    model: openai(env.AI_CHAT_MODEL),
    system: systemPrompt,
    messages: await convertToModelMessages(clientMessages),
    onFinish: async ({ text }) => {
      await messageService.insertMessage(chatId, 'assistant', text);
      await messageService.touchChatTimestamp(chatId);
    },
  });

  return result.toUIMessageStreamResponse();
});

export default app;
