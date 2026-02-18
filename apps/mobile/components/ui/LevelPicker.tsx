import { View, Text, Pressable } from "react-native";
import type { Level } from "@language-app/shared";
import { LevelDescriptions } from "@language-app/shared";

const LEVELS: Level[] = [1, 2, 3, 4, 5, 6];

const LEVEL_EMOJIS: Record<Level, string> = {
  1: "🌱",
  2: "🌿",
  3: "🌳",
  4: "⭐",
  5: "🔥",
  6: "👑",
};

type Props = {
  selected: Level;
  onSelect: (level: Level) => void;
};

export function LevelPicker({ selected, onSelect }: Props) {
  return (
    <View className="gap-y-2">
      {LEVELS.map((level) => {
        const isSelected = level === selected;
        return (
          <Pressable
            key={level}
            className={`flex-row items-center rounded-xl px-4 py-3 border ${
              isSelected
                ? "border-primary-500 bg-primary-50"
                : "border-gray-200 bg-white"
            }`}
            onPress={() => onSelect(level)}
          >
            <Text className="text-xl mr-3">{LEVEL_EMOJIS[level]}</Text>
            <View className="flex-1">
              <Text
                className={`font-semibold ${
                  isSelected ? "text-primary-700" : "text-gray-900"
                }`}
              >
                Level {level}
              </Text>
              <Text className="text-gray-400 text-xs" numberOfLines={1}>
                {LevelDescriptions[level]}
              </Text>
            </View>
            {isSelected && (
              <View className="w-5 h-5 rounded-full bg-primary-600 items-center justify-center">
                <Text className="text-white text-xs">✓</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
