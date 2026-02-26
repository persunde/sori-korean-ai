import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetch as expoFetch } from "expo/fetch";
import { View, Text, FlatList } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import {
  KeyboardGestureArea,
  KeyboardStickyView,
  useKeyboardState,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage, type TextUIPart } from "ai";

import type { ChatResponse, MessageResponse } from "@language-app/shared";

import { MessageBubble } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { LevelPickerModal } from "@/components/chat/LevelPickerModal";
import { ThinkingIndicator } from "@/components/chat/ThinkingIndicator";
import { FormalitySelector, type FormalityLevel } from "@/components/chat/FormalitySelector";
import { useAuthStore } from "@/store/authStore";
import { ENV } from "@/constants/env";

const BACKEND_URL = ENV.EXPO_PUBLIC_BACKEND_URL;
const BOTTOM_MARGIN = 12;

/**
 * Grows in sync with the keyboard so the last messages aren't hidden
 * behind the translated input. `height` from useReanimatedKeyboardAnimation
 * is a SharedValue that goes 0 → -keyboardHeight, updated on the native
 * thread every frame — unlike useKeyboardState, which only updates
 * after the animation via a React re-render.
 */
function KeyboardBottomSpacer() {
  const { height } = useReanimatedKeyboardAnimation();
  const { bottom } = useSafeAreaInsets();
  // Must match KeyboardStickyView's `opened` offset: the spacer should equal
  // the distance the input actually travels, not the full keyboard height.
  const stickyOffset = Math.max(bottom - BOTTOM_MARGIN, 0);

  const spacerStyle = useAnimatedStyle(() => ({
    height: Math.max(-height.value - stickyOffset, 0),
  }));

  return <Animated.View style={spacerStyle} />;
}

export function StandardChat({
  chat,
  history,
  showLevelPicker,
  onLevelPickerClose,
  onLevelChange,
}: {
  chat: ChatResponse;
  history: MessageResponse[];
  showLevelPicker: boolean;
  onLevelPickerClose: () => void;
  onLevelChange: (level: number) => void;
}) {
  const [inputText, setInputText] = useState("");
  const [formality, setFormality] = useState<FormalityLevel>("polite");
  // Ref so the fetch closure always reads the latest formality without
  // needing to recreate the DefaultChatTransport on every state change.
  const formalityRef = useRef<FormalityLevel>("polite");
  const { token: accessToken } = useAuthStore();
  const flatListRef = useRef<FlatList<UIMessage>>(null);
  const { bottom } = useSafeAreaInsets();
  // isVisible only flips on open/close — far fewer re-renders than height
  const isKeyboardVisible = useKeyboardState((state) => state.isVisible);

  useEffect(() => {
    formalityRef.current = formality;
  }, [formality]);

  function handleLevelChange(level: number) {
    onLevelChange(level);
    onLevelPickerClose();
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
      // Wrap expoFetch so we can inject formality into the request body at send time.
      fetch: async (url: RequestInfo | URL, init?: RequestInit) => {
        type ExpoInit = Parameters<typeof expoFetch>[1];
        if (init?.body && typeof init.body === "string") {
          const body = JSON.parse(init.body) as Record<string, unknown>;
          body.formality = formalityRef.current;
          return expoFetch(url as string, { ...init, body: JSON.stringify(body) } as ExpoInit);
        }
        return expoFetch(url as string, init as ExpoInit);
      },
      body: { chatId: chat.id },
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    messages: initialMessages,
    onError: (error) => {
      console.error("ERROR in useChat:", error);
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  const lastMessage = messages[messages.length - 1];
  const isThinking =
    isLoading &&
    (!lastMessage ||
      lastMessage.role === "user" ||
      !lastMessage.parts.some(
        (p) =>
          p.type === "text" &&
          "text" in p &&
          (p as { type: "text"; text: string }).text.length > 0
      ));

  useEffect(() => {
    if (error) console.error("Chat error:", error);
  }, [error]);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToEnd({ animated });
    });
  }, []);

  useEffect(() => {
    if (messages.length > 0) scrollToBottom();
  }, [messages.length, scrollToBottom]);

  useEffect(() => {
    if (isKeyboardVisible) scrollToBottom(true);
  }, [isKeyboardVisible, scrollToBottom]);

  function handleSubmit() {
    if (!inputText.trim() || isLoading) return;
    sendMessage({ text: inputText });
    setInputText("");
  }

  return (
    <View className="flex-1 bg-gray-50">
      {showLevelPicker && (
        <LevelPickerModal
          currentLevel={chat.level as 1 | 2 | 3 | 4 | 5 | 6}
          onSelect={handleLevelChange}
          onCancel={onLevelPickerClose}
        />
      )}

      <KeyboardGestureArea
        interpolator="ios"
        style={{ flex: 1 }}
        textInputNativeID="chat-input"
      >
        <FlatList
          ref={flatListRef}
          className="flex-1"
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item, index }) => {
            const prev = index > 0 ? messages[index - 1] : null;
            const userText =
              item.role === "assistant" && prev?.role === "user"
                ? prev.parts
                    .filter((p): p is TextUIPart => p.type === "text")
                    .map((p) => p.text)
                    .join("")
                : undefined;
            return (
              <MessageBubble message={item} mode={chat.mode} userText={userText} />
            );
          }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
          }}
          ListFooterComponent={KeyboardBottomSpacer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => scrollToBottom(true)}
        />

        {/* Everything that must stay visible above the keyboard goes
            inside the sticky view, so it translates together */}
        <KeyboardStickyView
          offset={{
            closed: 0,
            opened: Math.max(bottom - BOTTOM_MARGIN, 0),
          }}
        >
          {isThinking && <ThinkingIndicator />}

          {error && (
            <View className="mx-4 mb-2 px-4 py-3 bg-red-50 rounded-xl border border-red-200">
              <Text className="text-red-600 text-sm">{error.message}</Text>
            </View>
          )}

          <FormalitySelector value={formality} onChange={setFormality} />

          <ChatInput
            value={inputText}
            onChange={setInputText}
            onSubmit={handleSubmit}
            disabled={isLoading}
            mode={chat.mode}
          />
        </KeyboardStickyView>
      </KeyboardGestureArea>
    </View>
  );
}
