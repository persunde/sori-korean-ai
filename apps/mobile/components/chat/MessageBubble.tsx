import { View, Text } from "react-native";
import type { Message } from "@ai-sdk/react";

export function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <View
      className={`mb-3 flex-row ${isUser ? "justify-end" : "justify-start"}`}
    >
      <View
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-primary-600 rounded-tr-sm"
            : "bg-white rounded-tl-sm shadow-sm border border-gray-100"
        }`}
      >
        <Text
          className={`text-base leading-6 ${
            isUser ? "text-white" : "text-gray-900"
          }`}
          selectable
        >
          {message.content}
        </Text>
      </View>
    </View>
  );
}
