import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChatListResponseSchema,
  ChatResponseSchema,
  type CreateChat,
  type UpdateChat,
} from '@language-app/shared';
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

export function useChats() {
  return useQuery({
    queryKey: ['chats'],
    queryFn: async () => {
      const { data } = await axiosClient.get('/chats');
      return validateOrThrow('useChats', ChatListResponseSchema, data);
    },
  });
}

export function useChat(id: string) {
  return useQuery({
    queryKey: ['chats', id],
    queryFn: async () => {
      const { data } = await axiosClient.get(`/chats/${id}`);
      return validateOrThrow('useChat', ChatResponseSchema, data);
    },
    enabled: !!id,
  });
}

export function useCreateChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateChat) => {
      const { data } = await axiosClient.post('/chats', body);
      return validateOrThrow('useCreateChat', ChatResponseSchema, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });
}

export function useUpdateChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateChat }) => {
      const { data } = await axiosClient.patch(`/chats/${id}`, body);
      return validateOrThrow('useUpdateChat', ChatResponseSchema, data);
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['chats', updated.id] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });
}

export function useDeleteChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await axiosClient.delete(`/chats/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });
}
