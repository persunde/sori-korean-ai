import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import type { ChatMode, Level } from "@language-app/shared";
import {
  ChatModeLabels,
  ChatModeDescriptions,
  LevelDescriptions,
} from "@language-app/shared";
import { apiClient } from "@/lib/api-client";
import { ModePicker } from "@/components/ui/ModePicker";
import { LevelPicker } from "@/components/ui/LevelPicker";

export default function NewChatScreen() {
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<ChatMode>("conversation");
  const [level, setLevel] = useState<Level>(2);
  const [loading, setLoading] = useState(false);

  async function createChat() {
    const chatTitle = title.trim() || ChatModeLabels[mode];

    setLoading(true);
    try {
      const chat = await apiClient.chats.create({
        title: chatTitle,
        mode,
        level,
      });
      router.replace(`/chat/${chat.id}`);
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Failed to create chat"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerClassName="px-4 py-6">
      <Text className="text-2xl font-bold text-gray-900 mb-6">New Chat</Text>

      <View className="mb-6">
        <Text className="text-sm font-medium text-gray-700 mb-2">
          Chat Title (optional)
        </Text>
        <TextInput
          className="border border-gray-300 rounded-xl px-4 py-3 bg-white text-gray-900"
          placeholder={`e.g. ${ChatModeLabels[mode]}`}
          value={title}
          onChangeText={setTitle}
          maxLength={200}
        />
      </View>

      <View className="mb-6">
        <Text className="text-sm font-medium text-gray-700 mb-3">Mode</Text>
        <ModePicker selected={mode} onSelect={setMode} />
      </View>

      <View className="mb-8">
        <Text className="text-sm font-medium text-gray-700 mb-3">Level</Text>
        <LevelPicker selected={level} onSelect={setLevel} />
      </View>

      <Pressable
        className="bg-primary-600 rounded-xl py-4 items-center"
        onPress={createChat}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white font-semibold text-base">
            Start Chat
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}
