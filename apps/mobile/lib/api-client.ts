import { supabase } from "./supabase";
import {
  ChatListResponseSchema,
  ChatResponseSchema,
  MessagesListResponseSchema,
  type ChatListResponse,
  type ChatResponse,
  type CreateChat,
  type MessagesListResponse,
  type UpdateChat,
} from "@language-app/shared";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

if (!BACKEND_URL) {
  throw new Error("Missing EXPO_PUBLIC_BACKEND_URL");
}

async function getAccessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not authenticated");
  return token;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit,
  schema: { parse: (data: unknown) => T }
): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error ?? `Request failed: ${res.status}`
    );
  }

  const data = await res.json();
  return schema.parse(data);
}

export const apiClient = {
  chats: {
    list: (): Promise<ChatListResponse> =>
      apiFetch("/chats", { method: "GET" }, ChatListResponseSchema),

    get: (id: string): Promise<ChatResponse> =>
      apiFetch(`/chats/${id}`, { method: "GET" }, ChatResponseSchema),

    create: (body: CreateChat): Promise<ChatResponse> =>
      apiFetch(
        "/chats",
        { method: "POST", body: JSON.stringify(body) },
        ChatResponseSchema
      ),

    update: (id: string, body: UpdateChat): Promise<ChatResponse> =>
      apiFetch(
        `/chats/${id}`,
        { method: "PATCH", body: JSON.stringify(body) },
        ChatResponseSchema
      ),

    delete: (id: string): Promise<void> =>
      apiFetch(`/chats/${id}`, { method: "DELETE" }, {
        parse: () => undefined,
      }),
  },

  messages: {
    list: (chatId: string): Promise<MessagesListResponse> =>
      apiFetch(
        `/chats/${chatId}/messages`,
        { method: "GET" },
        MessagesListResponseSchema
      ),
  },
};

/**
 * Returns a fetch-compatible function with the Supabase Bearer token pre-injected.
 * Used by useChat / useObject so streaming requests are authenticated.
 * Must be called once and the result memoized — creating it repeatedly will cause
 * useChat to reinitialize on every render.
 */
export async function createAuthenticatedFetch(): Promise<typeof fetch> {
  const token = await getAccessToken();
  return (url: RequestInfo | URL, init?: RequestInit) =>
    fetch(url, {
      ...init,
      headers: {
        ...(init?.headers ?? {}),
        Authorization: `Bearer ${token}`,
      },
    });
}
