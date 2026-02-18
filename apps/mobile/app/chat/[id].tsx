import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { useChat } from "@ai-sdk/react";
import { useObject } from "@ai-sdk/react";
import type { ChatResponse, MessageResponse } from "@language-app/shared";
import { ChatModeLabels, FlashcardSetSchema } from "@language-app/shared";
import { apiClient, createAuthenticatedFetch } from "@/lib/api-client";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { FlashcardView } from "@/components/chat/FlashcardView";
import { LevelPicker } from "@/components/ui/LevelPicker";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [chat, setChat] = useState<ChatResponse | null>(null);
  const [history, setHistory] = useState<MessageResponse[]>([]);
  const [authFetch, setAuthFetch] = useState<typeof fetch | null>(null);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      apiClient.chats.get(id),
      apiClient.messages.list(id),
      createAuthenticatedFetch(),
    ]).then(([chatData, messagesData, fetchFn]) => {
      setChat(chatData);
      setHistory(messagesData.messages);
      setAuthFetch(() => fetchFn);
    });
  }, [id]);

  async function handleLevelChange(level: number) {
    if (!chat || !id) return;
    const updated = await apiClient.chats.update(id, { level: level as 1 | 2 | 3 | 4 | 5 | 6 });
    setChat(updated);
    setShowLevelPicker(false);
  }

  if (!chat || !authFetch) {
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
        authFetch={authFetch}
        onLevelPress={() => setShowLevelPicker(true)}
        showLevelPicker={showLevelPicker}
        onLevelChange={handleLevelChange}
        onLevelPickerClose={() => setShowLevelPicker(false)}
      />
    );
  }

  return (
    <StandardChat
      chat={chat}
      history={history}
      authFetch={authFetch}
      flatListRef={flatListRef}
      onLevelPress={() => setShowLevelPicker(true)}
      showLevelPicker={showLevelPicker}
      onLevelChange={handleLevelChange}
      onLevelPickerClose={() => setShowLevelPicker(false)}
    />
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
  authFetch,
  flatListRef,
  onLevelPress,
  showLevelPicker,
  onLevelChange,
  onLevelPickerClose,
}: {
  chat: ChatResponse;
  history: MessageResponse[];
  authFetch: typeof fetch;
  flatListRef: React.RefObject<FlatList>;
  onLevelPress: () => void;
  showLevelPicker: boolean;
  onLevelChange: (level: number) => void;
  onLevelPickerClose: () => void;
}) {
  const { messages, input, setInput, handleSubmit, isLoading } = useChat({
    api: `${BACKEND_URL}/stream`,
    body: { chatId: chat.id },
    fetch: authFetch,
    initialMessages: history.map((m) => ({
      id: m.id,
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    onFinish: () => {
      flatListRef.current?.scrollToEnd({ animated: true });
    },
  });

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <ChatHeader chat={chat} onLevelPress={onLevelPress} />

      {showLevelPicker && (
        <View className="absolute inset-0 bg-black/50 z-10 justify-end">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Change Level
            </Text>
            <LevelPicker
              selected={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
              onSelect={onLevelChange}
            />
            <Pressable
              className="mt-4 py-3 items-center"
              onPress={onLevelPickerClose}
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

      {isLoading && (
        <View className="px-4 py-2">
          <View className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 self-start">
            <ActivityIndicator size="small" color="#0ea5e9" />
          </View>
        </View>
      )}

      <ChatInput
        value={input}
        onChange={setInput}
        onSubmit={handleSubmit}
        disabled={isLoading}
        mode={chat.mode}
      />
    </KeyboardAvoidingView>
  );
}

function WordLearningChat({
  chat,
  authFetch,
  onLevelPress,
  showLevelPicker,
  onLevelChange,
  onLevelPickerClose,
}: {
  chat: ChatResponse;
  authFetch: typeof fetch;
  onLevelPress: () => void;
  showLevelPicker: boolean;
  onLevelChange: (level: number) => void;
  onLevelPickerClose: () => void;
}) {
  const [topic, setTopic] = useState("");
  const { object, submit, isLoading } = useObject({
    api: `${BACKEND_URL}/stream`,
    schema: FlashcardSetSchema,
    fetch: authFetch,
  });

  function handleGenerate() {
    if (!topic.trim()) return;
    submit({
      chatId: chat.id,
      messages: [{ role: "user", content: topic }],
    });
    setTopic("");
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <ChatHeader chat={chat} onLevelPress={onLevelPress} />

      {showLevelPicker && (
        <View className="absolute inset-0 bg-black/50 z-10 justify-end">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Change Level
            </Text>
            <LevelPicker
              selected={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
              onSelect={onLevelChange}
            />
            <Pressable
              className="mt-4 py-3 items-center"
              onPress={onLevelPickerClose}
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
