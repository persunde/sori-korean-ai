import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { ChatResponse } from "@language-app/shared";
import { ChatModeLabels } from "@language-app/shared";
import { apiClient } from "@/lib/api-client";

const MODE_ICONS: Record<string, string> = {
  conversation: "💬",
  translation: "🔄",
  improve: "✍️",
  word_learning: "📚",
};

const LEVEL_COLORS: Record<number, string> = {
  1: "bg-green-100 text-green-700",
  2: "bg-blue-100 text-blue-700",
  3: "bg-yellow-100 text-yellow-700",
  4: "bg-orange-100 text-orange-700",
  5: "bg-red-100 text-red-700",
  6: "bg-purple-100 text-purple-700",
};

function ChatCard({ chat }: { chat: ChatResponse }) {
  const levelColor = LEVEL_COLORS[chat.level] ?? "bg-gray-100 text-gray-700";
  const [bg, textColor] = levelColor.split(" ");

  return (
    <Pressable
      className="bg-white rounded-2xl p-4 mb-3 shadow-sm border border-gray-100"
      onPress={() => router.push(`/chat/${chat.id}`)}
    >
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-x-2 flex-1">
          <Text className="text-xl">{MODE_ICONS[chat.mode]}</Text>
          <Text className="text-gray-900 font-semibold text-base flex-1" numberOfLines={1}>
            {chat.title}
          </Text>
        </View>
        <View className={`${bg} rounded-full px-2 py-0.5`}>
          <Text className={`${textColor} text-xs font-medium`}>
            Level {chat.level}
          </Text>
        </View>
      </View>
      <Text className="text-gray-400 text-sm">{ChatModeLabels[chat.mode]}</Text>
    </Pressable>
  );
}

export default function ChatsScreen() {
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadChats() {
    try {
      const result = await apiClient.chats.list();
      setChats(result.chats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load chats");
    }
  }

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadChats().finally(() => setLoading(false));
    }, [])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await loadChats();
    setRefreshing(false);
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 px-4 pt-4">
      {error && (
        <View className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
          <Text className="text-red-700 text-sm">{error}</Text>
        </View>
      )}

      <FlatList
        data={chats}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChatCard chat={item} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-20">
            <Text className="text-5xl mb-4">🇰🇷</Text>
            <Text className="text-gray-900 text-xl font-semibold mb-2">
              No chats yet
            </Text>
            <Text className="text-gray-500 text-center">
              Start a new chat to begin your Korean learning journey!
            </Text>
          </View>
        }
      />
    </View>
  );
}
