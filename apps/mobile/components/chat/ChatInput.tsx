import { View, TextInput, Pressable, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ChatMode } from "@language-app/shared";

const PLACEHOLDERS: Record<ChatMode, string> = {
  conversation: "Message in Korean or English...",
  translation: "Enter text to translate...",
  improve: "Write Korean text to improve...",
  word_learning: "Enter a topic (e.g. food, travel)...",
};

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  mode: ChatMode;
  placeholder?: string;
};

export function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  mode,
  placeholder,
}: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-end px-4 pt-3 bg-white border-t border-gray-100 gap-x-3"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
    >
      <TextInput
        className="flex-1 border border-gray-200 rounded-2xl px-4 py-3 bg-gray-50 text-gray-900 text-base max-h-32"
        placeholder={placeholder ?? PLACEHOLDERS[mode]}
        placeholderTextColor="#9ca3af"
        value={value}
        onChangeText={onChange}
        multiline
        editable={!disabled}
        returnKeyType="default"
      />
      <Pressable
        className={`w-11 h-11 rounded-full items-center justify-center ${
          disabled || !value.trim()
            ? "bg-gray-200"
            : "bg-primary-600"
        }`}
        onPress={onSubmit}
        disabled={disabled || !value.trim()}
      >
        <Text className="text-white text-lg">↑</Text>
      </Pressable>
    </View>
  );
}
