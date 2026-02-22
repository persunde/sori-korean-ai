import { View, Text } from "react-native";

export function ThinkingIndicator() {
  return (
    <View className="px-4 py-2">
      <View className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 self-start flex-row items-baseline">
        <Text className="text-gray-400 text-sm italic animate-pulse">{"Thinking..."}</Text>
      </View>
    </View>
  );
}
