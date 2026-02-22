import { useEffect, useMemo, useRef, useState } from "react";
import { fetch } from "expo/fetch";
import { View, Text, FlatList, KeyboardAvoidingView } from "react-native";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import type { ChatResponse, MessageResponse } from "@language-app/shared";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { LevelPickerModal } from "@/components/chat/LevelPickerModal";
import { ThinkingIndicator } from "@/components/chat/ThinkingIndicator";
import { useAuthStore } from "@/store/authStore";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export function StandardChat({
  chat,
  history,
  onLevelChange,
}: {
  chat: ChatResponse;
  history: MessageResponse[];
  onLevelChange: (level: number) => void;
}) {
  const [inputText, setInputText] = useState("");
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const { token: accessToken } = useAuthStore();
  const flatListRef = useRef<FlatList>(null);

  function handleLevelChange(level: number) {
    onLevelChange(level);
    setShowLevelPicker(false);
  }

  const initialMessages = useMemo(
    () =>
      history.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        parts: [{ type: "text" as const, text: m.content }],
      })),
    [history]
  );

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: `${BACKEND_URL}/stream`,
      // @ts-expect-error expo/fetch interface is slightly different, but works
      fetch: fetch,
      body: { chatId: chat.id },
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    messages: initialMessages,
    onError: (error) => {
      console.error("ERROR in useChat:", error);
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  const lastMessage = messages[messages.length - 1];
  const isThinking =
    isLoading &&
    (!lastMessage ||
      lastMessage.role === "user" ||
      !lastMessage.parts.some(
        (p) =>
          p.type === "text" &&
          "text" in p &&
          (p as { type: "text"; text: string }).text.length > 0
      ));

  useEffect(() => {
    if (error) console.error("Chat error:", error);
  }, [error]);

  function handleSubmit() {
    if (!inputText.trim() || isLoading) return;
    sendMessage({ text: inputText });
    setInputText("");
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior="padding"
      keyboardVerticalOffset={90}
    >
      <ChatHeader chat={chat} onLevelPress={() => setShowLevelPicker(true)} />

      {showLevelPicker && (
        <LevelPickerModal
          currentLevel={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
          onSelect={handleLevelChange}
          onCancel={() => setShowLevelPicker(false)}
        />
      )}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MessageBubble message={item} />}
        contentContainerClassName="px-4 py-4"
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: false })
        }
      />

      {isThinking && <ThinkingIndicator />}

      {error && (
        <View className="mx-4 mb-2 px-4 py-3 bg-red-50 rounded-xl border border-red-200">
          <Text className="text-red-600 text-sm">{error.message}</Text>
        </View>
      )}

      <ChatInput
        value={inputText}
        onChange={setInputText}
        onSubmit={handleSubmit}
        disabled={isLoading}
        mode={chat.mode}
      />
    </KeyboardAvoidingView>
  );
}
