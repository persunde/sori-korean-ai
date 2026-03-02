import { useState } from 'react';
import { View, ActivityIndicator, Pressable, Text } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { ChatModeLabels } from '@language-app/shared';
import { StandardChat } from '@/components/chat/StandardChat';
import { useChat, useUpdateChat } from '@/lib/queries/chats';
import { useChatMessages } from '@/lib/queries/messages';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token: accessToken } = useAuthStore();
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const chatQuery = useChat(id);
  const messagesQuery = useChatMessages(id);
  const updateChat = useUpdateChat();

  const chat = chatQuery.data;
  const history = messagesQuery.data?.messages ?? [];

  function handleLevelChange(level: number) {
    if (!id) return;
    updateChat.mutate({ id, body: { level: level as 1 | 2 | 3 | 4 | 5 | 6 } });
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: chat?.title ?? '',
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

      {!chat || !accessToken || messagesQuery.isLoading ? (
        <View className="flex-1 items-center justify-center bg-white">
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <View className="flex-1">
          <StandardChat
            chat={chat}
            history={history}
            showLevelPicker={showLevelPicker}
            onLevelPickerClose={() => setShowLevelPicker(false)}
            onLevelChange={handleLevelChange}
          />
        </View>
      )}
    </>
  );
}
