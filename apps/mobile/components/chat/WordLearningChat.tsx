import { useState } from "react";
import { View, Text, KeyboardAvoidingView, ActivityIndicator } from "react-native";
import { experimental_useObject } from "@ai-sdk/react";
import type { ChatResponse } from "@language-app/shared";
import { FlashcardSetSchema } from "@language-app/shared";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { LevelPickerModal } from "@/components/chat/LevelPickerModal";
import { FlashcardView } from "@/components/chat/FlashcardView";
import { useAuthStore } from "@/store/authStore";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export function WordLearningChat({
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
      console.error("ERROR in experimental_useObject:", error);
    },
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
        <LevelPickerModal
          currentLevel={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
          onSelect={handleLevelChange}
          onCancel={() => setShowLevelPicker(false)}
        />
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
