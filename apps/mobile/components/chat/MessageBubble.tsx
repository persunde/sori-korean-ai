import { View, Text } from "react-native";
import type { UIMessage, TextUIPart } from "ai";

export function MessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  const text = message.parts
    .filter((p): p is TextUIPart => p.type === "text")
    .map((p) => p.text)
    .join("");

  if (!text) return null;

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
          {text}
        </Text>
      </View>
    </View>
  );
}
