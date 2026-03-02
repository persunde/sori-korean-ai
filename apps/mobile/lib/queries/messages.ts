import { useQuery } from '@tanstack/react-query';
import { MessagesListResponseSchema } from '@language-app/shared';
import { axiosClient } from '../api';

function validateOrThrow<T>(
  hookName: string,
  schema: { safeParse: (data: unknown) => { success: true; data: T } | { success: false; error: { message: string } } },
  data: unknown
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(`[${hookName}] Response validation failed: ${result.error.message}`);
  }
  return result.data;
}

export function useChatMessages(chatId: string) {
  return useQuery({
    queryKey: ['messages', chatId],
    queryFn: async () => {
      const { data } = await axiosClient.get(`/chats/${chatId}/messages`);
      return validateOrThrow('useChatMessages', MessagesListResponseSchema, data);
    },
    enabled: !!chatId,
  });
}
