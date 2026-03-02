import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  WordGroupListResponseSchema,
  WordGroupSchema,
  WordGroupItemListResponseSchema,
  WordGroupItemSchema,
  type AddWordToGroupBody,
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

export function useWordGroups() {
  return useQuery({
    queryKey: ['wordGroups'],
    queryFn: async () => {
      const { data } = await axiosClient.get('/words/groups');
      return validateOrThrow('useWordGroups', WordGroupListResponseSchema, data);
    },
  });
}

export function useWordGroupItems(groupId: string) {
  return useQuery({
    queryKey: ['wordGroups', groupId, 'words'],
    queryFn: async () => {
      const { data } = await axiosClient.get(`/words/groups/${groupId}/words`);
      return validateOrThrow('useWordGroupItems', WordGroupItemListResponseSchema, data);
    },
    enabled: !!groupId,
  });
}

export function useCreateWordGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await axiosClient.post('/words/groups', { name });
      return validateOrThrow('useCreateWordGroup', WordGroupSchema, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wordGroups'] });
    },
  });
}

export function useDeleteWordGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await axiosClient.delete(`/words/groups/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wordGroups'] });
    },
  });
}

export function useAddWordToGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ groupId, body }: { groupId: string; body: AddWordToGroupBody }) => {
      const { data } = await axiosClient.post(`/words/groups/${groupId}/words`, body);
      return validateOrThrow('useAddWordToGroup', WordGroupItemSchema, data);
    },
    onSuccess: (_data, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ['wordGroups', groupId, 'words'] });
      queryClient.invalidateQueries({ queryKey: ['wordGroups'] });
    },
  });
}

export function useRemoveWordFromGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ groupId, itemId }: { groupId: string; itemId: string }) => {
      await axiosClient.delete(`/words/groups/${groupId}/words/${itemId}`);
    },
    onSuccess: (_data, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ['wordGroups', groupId, 'words'] });
      queryClient.invalidateQueries({ queryKey: ['wordGroups'] });
    },
  });
}
