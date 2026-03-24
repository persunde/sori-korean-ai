import { useState } from 'react';
import { View, ActivityIndicator, Pressable, Text } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { ChatModeLabels } from '@language-app/shared';
import { StandardChat } from '@/components/chat/StandardChat';
import { LevelPickerModal } from '@/components/chat/LevelPickerModal';
import { useChat, useUpdateChat } from '@/lib/queries/chats';
import { useChatMessages } from '@/lib/queries/messages';

function useLevelPicker(id: string) {
  const [show, setShow] = useState(false);
  const updateChat = useUpdateChat();
  return {
    show,
    open: () => setShow(true),
    close: () => setShow(false),
    handleChange: (level: number) => {
      updateChat.mutate({ id, body: { level: level as 1 | 2 | 3 | 4 | 5 | 6 } });
      setShow(false);
    },
  };
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token: accessToken } = useAuthStore();

  const chatQuery = useChat(id);
  const messagesQuery = useChatMessages(id);
  const levelPicker = useLevelPicker(id);

  const chat = chatQuery.data;
  const history = messagesQuery.data?.messages ?? [];

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: chat?.title ?? '',
          headerRight: chat
            ? () => (
                <Pressable onPress={levelPicker.open}>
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
          {levelPicker.show && (
            <LevelPickerModal
              currentLevel={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
              onSelect={levelPicker.handleChange}
              onCancel={levelPicker.close}
            />
          )}
          <StandardChat chat={chat} history={history} />
        </View>
      )}
    </>
  );
}
