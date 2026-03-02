import { useQuery } from '@tanstack/react-query';
import { VocabularyListResponseSchema } from '@language-app/shared';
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

export function useVocabulary(level: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['vocabulary', level],
    queryFn: async () => {
      const { data } = await axiosClient.get(`/words/vocabulary?level=${level}`);
      return validateOrThrow('useVocabulary', VocabularyListResponseSchema, data);
    },
    enabled: options?.enabled ?? true,
  });
}
