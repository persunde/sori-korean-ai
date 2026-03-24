import { useQuery } from '@tanstack/react-query';
import { MessagesListResponseSchema } from '@language-app/shared';
import { axiosClient } from '../api';
import { validateOrThrow } from './utils';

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
