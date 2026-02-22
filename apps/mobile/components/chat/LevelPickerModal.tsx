import { View, Text, Pressable } from "react-native";
import { LevelPicker } from "@/components/ui/LevelPicker";

export function LevelPickerModal({
  currentLevel,
  onSelect,
  onCancel,
}: {
  currentLevel: 1 | 2 | 3 | 4 | 5 | 6;
  onSelect: (level: number) => void;
  onCancel: () => void;
}) {
  return (
    <View className="absolute inset-0 bg-black/50 z-10 justify-end">
      <View className="bg-white rounded-t-3xl p-6">
        <Text className="text-lg font-semibold text-gray-900 mb-4">
          Change Level
        </Text>
        <LevelPicker selected={currentLevel} onSelect={onSelect} />
        <Pressable className="mt-4 py-3 items-center" onPress={onCancel}>
          <Text className="text-gray-500">Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}
