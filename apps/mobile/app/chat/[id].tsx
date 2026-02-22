import { useEffect, useMemo, useRef, useState } from "react";
import { fetch } from 'expo/fetch';
import {
  View,
  Text,
  FlatList,
  KeyboardAvoidingView,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";
import { experimental_useObject, useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import type { ChatResponse, MessageResponse } from "@language-app/shared";
import { ChatModeLabels, FlashcardSetSchema } from "@language-app/shared";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { FlashcardView } from "@/components/chat/FlashcardView";
import { LevelPicker } from "@/components/ui/LevelPicker";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { chat, history, load, updateLevel, reset } = useChatStore();
  const { token: accessToken } = useAuthStore();
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!id) return;
    load(id);
    return reset;
  }, [id, load, reset]);

  if (!chat || !accessToken) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (chat.mode === "word_learning") {
    return (
      <WordLearningChat
        chat={chat}
        onLevelChange={(level) => updateLevel(id!, level as 1 | 2 | 3 | 4 | 5 | 6)}
      />
    );
  }

  return (
    <StandardChat
      chat={chat}
      history={history}
      flatListRef={flatListRef}
      onLevelChange={(level) => updateLevel(id!, level as 1 | 2 | 3 | 4 | 5 | 6)}
    />
  );
}

function ThinkingIndicator() {

  return (
    <View className="px-4 py-2">
      <View className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 self-start flex-row items-baseline">
        <Text className="text-gray-400 text-sm italic animate-pulse">{"Thinking..."}</Text>
      </View>
    </View>
  );
}

function ChatHeader({
  chat,
  onLevelPress,
}: {
  chat: ChatResponse;
  onLevelPress: () => void;
}) {
  return (
    <Stack.Screen
      options={{
        headerShown: true,
        title: chat.title,
        headerRight: () => (
          <Pressable onPress={onLevelPress} className="mr-2">
            <View className="bg-primary-100 rounded-full px-3 py-1">
              <Text className="text-primary-700 text-sm font-medium">
                {ChatModeLabels[chat.mode]} · L{chat.level}
              </Text>
            </View>
          </Pressable>
        ),
      }}
    />
  );
}

function StandardChat({
  chat,
  history,
  flatListRef,
  onLevelChange,
}: {
  chat: ChatResponse;
  history: MessageResponse[];
  flatListRef: React.RefObject<FlatList>;
  onLevelChange: (level: number) => void;
}) {
  const [inputText, setInputText] = useState("");
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const { token: accessToken } = useAuthStore();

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
      console.error("ERROR in useChat:", error)
    }
  });

  const isLoading = status === "submitted" || status === "streaming";

  const lastMessage = messages[messages.length - 1];
  const isThinking = isLoading && (
    !lastMessage ||
    lastMessage.role === "user" ||
    !lastMessage.parts.some((p) => p.type === "text" && "text" in p && (p as { type: "text"; text: string }).text.length > 0)
  );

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
        <View className="absolute inset-0 bg-black/50 z-10 justify-end">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Change Level
            </Text>
            <LevelPicker
              selected={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
              onSelect={handleLevelChange}
            />
            <Pressable
              className="mt-4 py-3 items-center"
              onPress={() => setShowLevelPicker(false)}
            >
              <Text className="text-gray-500">Cancel</Text>
            </Pressable>
          </View>
        </View>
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

function WordLearningChat({
  chat,
  onLevelChange,
}: {
  chat: ChatResponse;
  onLevelChange: (level: number) => void;
}) {
  const { token: accessToken } = useAuthStore();
  const [topic, setTopic] = useState("");
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  function handleLevelChange(level: number) {
    onLevelChange(level);
    setShowLevelPicker(false);
  }
  const { object, submit, isLoading, error } = experimental_useObject({
    api: `${BACKEND_URL}/stream`,
    schema: FlashcardSetSchema,
    headers: { Authorization: `Bearer ${accessToken}` },
    onError: (error) => {
      console.error("ERROR in experimental_useObject:", error)
    }
  });


  function handleGenerate() {
    if (!topic.trim()) return;
    submit({
      chatId: chat.id,
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: "user" as const,
          parts: [{ type: "text" as const, text: topic }],
        },
      ],
    });
    setTopic("");
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior="padding"
      keyboardVerticalOffset={90}
    >
      <ChatHeader chat={chat} onLevelPress={() => setShowLevelPicker(true)} />

      {showLevelPicker && (
        <View className="absolute inset-0 bg-black/50 z-10 justify-end">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Change Level
            </Text>
            <LevelPicker
              selected={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
              onSelect={handleLevelChange}
            />
            <Pressable
              className="mt-4 py-3 items-center"
              onPress={() => setShowLevelPicker(false)}
            >
              <Text className="text-gray-500">Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View className="flex-1 px-4 py-4">
        {isLoading && (
          <View className="items-center py-8">
            <ActivityIndicator size="large" color="#0ea5e9" />
            <Text className="text-gray-400 mt-3">Generating flashcards...</Text>
          </View>
        )}

        {object && <FlashcardView flashcardSet={object} />}

        {!object && !isLoading && (
          <View className="flex-1 items-center justify-center">
            <Text className="text-5xl mb-4">📚</Text>
            <Text className="text-gray-900 text-xl font-semibold mb-2">
              Word Learning
            </Text>
            <Text className="text-gray-500 text-center px-8">
              Enter a topic below (e.g. "food", "travel", "emotions") to
              generate flashcards at Level {chat.level}.
            </Text>
          </View>
        )}
      </View>

      {error && (
        <View className="mx-4 mb-2 px-4 py-3 bg-red-50 rounded-xl border border-red-200">
          <Text className="text-red-600 text-sm">{error.message}</Text>
        </View>
      )}

      <ChatInput
        value={topic}
        onChange={setTopic}
        onSubmit={handleGenerate}
        disabled={isLoading}
        mode={chat.mode}
        placeholder="Enter a topic (e.g. food, travel)..."
      />
    </KeyboardAvoidingView>
  );
}
