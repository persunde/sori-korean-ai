import { ENV } from '@/constants/env';
import { useAuthStore } from '@/store/authStore';
import {
  ChatListResponseSchema,
  ChatResponseSchema,
  MessagesListResponseSchema,
  WordGroupListResponseSchema,
  WordGroupSchema,
  WordGroupItemListResponseSchema,
  WordGroupItemSchema,
  PracticeSessionSchema,
  SentenceCheckResponseSchema,
  type ChatListResponse,
  type ChatResponse,
  type CreateChat,
  type MessagesListResponse,
  type UpdateChat,
  type WordGroupListResponse,
  type WordGroup,
  type WordGroupItemListResponse,
  type WordGroupItem,
  type AddWordToGroupBody,
  type PracticeSession,
  type RecordResultBody,
  type SentenceCheckResponse,
} from '@language-app/shared';

const BACKEND_URL = ENV.EXPO_PUBLIC_BACKEND_URL;

if (!BACKEND_URL) {
  throw new Error('Missing EXPO_PUBLIC_BACKEND_URL');
}

export function getAccessToken(): string {
  const token = useAuthStore.getState().token;
  if (!token) throw new Error('Not authenticated');
  return token;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit,
  schema: { parse: (data: unknown) => T }
): Promise<T> {
  const token = getAccessToken();
  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `Request failed: ${res.status}`);
  }

  const data = await res.json();
  return schema.parse(data);
}

export const apiClient = {
  chats: {
    list: (): Promise<ChatListResponse> =>
      apiFetch('/chats', { method: 'GET' }, ChatListResponseSchema),

    get: (id: string): Promise<ChatResponse> =>
      apiFetch(`/chats/${id}`, { method: 'GET' }, ChatResponseSchema),

    create: (body: CreateChat): Promise<ChatResponse> =>
      apiFetch('/chats', { method: 'POST', body: JSON.stringify(body) }, ChatResponseSchema),

    update: (id: string, body: UpdateChat): Promise<ChatResponse> =>
      apiFetch(`/chats/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, ChatResponseSchema),

    delete: (id: string): Promise<void> =>
      apiFetch(
        `/chats/${id}`,
        { method: 'DELETE' },
        {
          parse: () => undefined,
        }
      ),
  },

  messages: {
    list: (chatId: string): Promise<MessagesListResponse> =>
      apiFetch(`/chats/${chatId}/messages`, { method: 'GET' }, MessagesListResponseSchema),
  },

  wordGroups: {
    list: (): Promise<WordGroupListResponse> =>
      apiFetch('/words/groups', { method: 'GET' }, WordGroupListResponseSchema),

    create: (name: string): Promise<WordGroup> =>
      apiFetch(
        '/words/groups',
        { method: 'POST', body: JSON.stringify({ name }) },
        WordGroupSchema
      ),

    delete: (id: string): Promise<void> =>
      apiFetch(
        `/words/groups/${id}`,
        { method: 'DELETE' },
        {
          parse: () => undefined,
        }
      ),

    words: {
      list: (groupId: string): Promise<WordGroupItemListResponse> =>
        apiFetch(
          `/words/groups/${groupId}/words`,
          { method: 'GET' },
          WordGroupItemListResponseSchema
        ),

      add: (groupId: string, body: AddWordToGroupBody): Promise<WordGroupItem> =>
        apiFetch(
          `/words/groups/${groupId}/words`,
          { method: 'POST', body: JSON.stringify(body) },
          WordGroupItemSchema
        ),

      remove: (groupId: string, itemId: string): Promise<void> =>
        apiFetch(
          `/words/groups/${groupId}/words/${itemId}`,
          { method: 'DELETE' },
          { parse: () => undefined }
        ),
    },
  },

  practice: {
    session: (params: { level?: number; groupId?: string }): Promise<PracticeSession> => {
      const qs = params.level != null ? `?level=${params.level}` : `?groupId=${params.groupId}`;
      return apiFetch(`/words/practice/session${qs}`, { method: 'GET' }, PracticeSessionSchema);
    },

    record: (body: RecordResultBody): Promise<void> =>
      apiFetch(
        '/words/practice/record',
        { method: 'POST', body: JSON.stringify(body) },
        { parse: () => undefined }
      ),

    checkSentence: (body: {
      korean: string;
      english: string;
      sentence: string;
      level?: number;
    }): Promise<SentenceCheckResponse> =>
      apiFetch(
        '/words/practice/check-sentence',
        { method: 'POST', body: JSON.stringify(body) },
        SentenceCheckResponseSchema
      ),
  },
};
