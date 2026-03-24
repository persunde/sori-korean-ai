import { useQuery, useMutation } from '@tanstack/react-query';
import {
  PracticeSessionSchema,
  SentenceCheckResponseSchema,
  type RecordResultBody,
} from '@language-app/shared';
import { axiosClient } from '../api';
import { validateOrThrow } from './utils';

type PracticeSessionParams =
  | { level: number; groupId?: never }
  | { groupId: string; level?: never };

export function usePracticeSession(params: PracticeSessionParams | null) {
  const qs =
    params != null
      ? params.level != null
        ? `?level=${params.level}`
        : `?groupId=${params.groupId}`
      : '';

  return useQuery({
    queryKey: ['practice', 'session', params],
    queryFn: async () => {
      const { data } = await axiosClient.get(`/words/practice/session${qs}`);
      return validateOrThrow('usePracticeSession', PracticeSessionSchema, data);
    },
    enabled: params != null,
    staleTime: 0,
  });
}

export function useCheckSentence() {
  return useMutation({
    mutationFn: async (body: {
      korean: string;
      english: string;
      sentence: string;
      level?: number;
    }) => {
      const { data } = await axiosClient.post('/words/practice/check-sentence', body);
      return validateOrThrow('useCheckSentence', SentenceCheckResponseSchema, data);
    },
  });
}

export function useRecordResult() {
  return useMutation({
    mutationFn: async (body: RecordResultBody) => {
      await axiosClient.post('/words/practice/record', body);
    },
    meta: { silent: true },
  });
}
