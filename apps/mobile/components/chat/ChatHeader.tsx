import { View, Text, Pressable } from "react-native";
import { Stack } from "expo-router";
import type { ChatResponse } from "@language-app/shared";
import { ChatModeLabels } from "@language-app/shared";

export function ChatHeader({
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
