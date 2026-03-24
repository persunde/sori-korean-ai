import { z } from 'zod';
import { ChatModeSchema, LevelSchema } from './ai';

const isoDateString = z.union([
  z.date().transform((d) => d.toISOString()),
  z.string().datetime(),
]);

export const CreateChatSchema = z.object({
  title: z.string().min(1).max(200),
  mode: ChatModeSchema,
  level: LevelSchema,
});
export type CreateChat = z.infer<typeof CreateChatSchema>;

export const UpdateChatSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  level: LevelSchema.optional(),
  mode: ChatModeSchema.optional(),
});
export type UpdateChat = z.infer<typeof UpdateChatSchema>;

export const ChatResponseSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string(),
  mode: ChatModeSchema,
  level: LevelSchema,
  createdAt: isoDateString,
  updatedAt: isoDateString,
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const ChatListResponseSchema = z.object({
  chats: z.array(ChatResponseSchema),
});
export type ChatListResponse = z.infer<typeof ChatListResponseSchema>;
