import { create } from 'zustand';
import type { ChatResponse, MessageResponse } from '@language-app/shared';
import { apiClient } from '@/lib/api-client';

interface ChatState {
  chat: ChatResponse | null;
  history: MessageResponse[];
  load: (id: string) => Promise<void>;
  updateLevel: (id: string, level: 1 | 2 | 3 | 4 | 5 | 6) => Promise<void>;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  chat: null,
  history: [],

  load: async (id) => {
    const [chatData, messagesData] = await Promise.all([
      apiClient.chats.get(id),
      apiClient.messages.list(id),
    ]);
    set({ chat: chatData, history: messagesData.messages });
  },

  updateLevel: async (id, level) => {
    const updated = await apiClient.chats.update(id, { level });
    set({ chat: updated });
  },

  reset: () => set({ chat: null, history: [] }),
}));
