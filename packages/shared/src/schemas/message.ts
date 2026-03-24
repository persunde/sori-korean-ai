import { z } from 'zod';

const isoDateString = z.union([
  z.date().transform((d) => d.toISOString()),
  z.string().datetime(),
]);

export const MessageRoleSchema = z.enum(['user', 'assistant', 'system']);
export type MessageRole = z.infer<typeof MessageRoleSchema>;

export const UIMessagePartSchema = z.object({ type: z.string() }).passthrough();

export const UIMessageSchema = z.object({
  id: z.string().optional(),
  role: MessageRoleSchema,
  parts: z.array(UIMessagePartSchema),
  metadata: z.unknown().optional(),
});
export type UIMessageInput = z.infer<typeof UIMessageSchema>;

export const ChatRequestSchema = z.object({
  chatId: z.string().uuid(),
  messages: z.array(UIMessageSchema).min(1),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const MessageResponseSchema = z.object({
  id: z.string().uuid(),
  chatId: z.string().uuid(),
  role: MessageRoleSchema,
  content: z.string(),
  createdAt: isoDateString,
});
export type MessageResponse = z.infer<typeof MessageResponseSchema>;

export const MessagesListResponseSchema = z.object({
  messages: z.array(MessageResponseSchema),
});
export type MessagesListResponse = z.infer<typeof MessagesListResponseSchema>;
