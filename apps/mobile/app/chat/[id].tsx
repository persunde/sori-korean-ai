import { useEffect, useState } from "react";
import { View, ActivityIndicator, Pressable, Text } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { ChatModeLabels } from "@language-app/shared";
import { StandardChat } from "@/components/chat/StandardChat";
import { WordLearningChat } from "@/components/chat/WordLearningChat";

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { chat, history, load, updateLevel, reset } = useChatStore();
  const { token: accessToken } = useAuthStore();
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  useEffect(() => {
    if (!id) return;
    load(id);
    return reset;
  }, [id, load, reset]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: chat?.title ?? "",
          headerRight: chat
            ? () => (
                <Pressable onPress={() => setShowLevelPicker(true)}>
                  <View className="bg-primary-100 rounded-full px-3 py-1 mr-2">
                    <Text className="text-primary-700 text-sm font-medium">
                      {ChatModeLabels[chat.mode]} · L{chat.level}
                    </Text>
                  </View>
                </Pressable>
              )
            : undefined,
        }}
      />

      {!chat || !accessToken ? (
        <View className="flex-1 items-center justify-center bg-white">
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <View className="flex-1">
          {chat.mode === "word_learning" ? (
            <WordLearningChat
              chat={chat}
              showLevelPicker={showLevelPicker}
              onLevelPickerClose={() => setShowLevelPicker(false)}
              onLevelChange={(level) =>
                updateLevel(id!, level as 1 | 2 | 3 | 4 | 5 | 6)
              }
            />
          ) : (
            <StandardChat
              chat={chat}
              history={history}
              showLevelPicker={showLevelPicker}
              onLevelPickerClose={() => setShowLevelPicker(false)}
              onLevelChange={(level) =>
                updateLevel(id!, level as 1 | 2 | 3 | 4 | 5 | 6)
              }
            />
          )}
        </View>
      )}
    </>
  );
}
