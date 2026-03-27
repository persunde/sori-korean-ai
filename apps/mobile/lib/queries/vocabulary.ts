import { useQueries, useQuery } from '@tanstack/react-query';
import { VocabularyListResponseSchema } from '@language-app/shared';
import { axiosClient } from '../api';
import { validateOrThrow } from './utils';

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

export function useAllVocabulary() {
  return useQueries({
    queries: ([1, 2, 3, 4, 5, 6] as const).map((level) => ({
      queryKey: ['vocabulary', level] as const,
      queryFn: async () => {
        const { data } = await axiosClient.get(`/words/vocabulary?level=${level}`);
        return validateOrThrow('useVocabulary', VocabularyListResponseSchema, data);
      },
    })),
  });
}
