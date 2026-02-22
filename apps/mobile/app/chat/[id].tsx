import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { StandardChat } from "@/components/chat/StandardChat";
import { WordLearningChat } from "@/components/chat/WordLearningChat";

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { chat, history, load, updateLevel, reset } = useChatStore();
  const { token: accessToken } = useAuthStore();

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
      onLevelChange={(level) => updateLevel(id!, level as 1 | 2 | 3 | 4 | 5 | 6)}
    />
  );
}
