import { View, Text, Pressable, ScrollView } from "react-native";

export const FORMALITY_LEVELS = [
  { key: "formal", korean: "합쇼체", english: "Formal" },
  { key: "polite", korean: "해요체", english: "Polite" },
  { key: "casual", korean: "해체", english: "Casual" },
  { key: "banmal", korean: "반말", english: "Informal" },
] as const;

export type FormalityLevel = typeof FORMALITY_LEVELS[number]["key"];

type Props = {
  value: FormalityLevel;
  onChange: (level: FormalityLevel) => void;
};

export function FormalitySelector({ value, onChange }: Props) {
  return (
    <View className="px-4 py-1.5 bg-white border-t border-gray-100">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {FORMALITY_LEVELS.map((level) => {
          const selected = value === level.key;
          return (
            <Pressable
              key={level.key}
              onPress={() => onChange(level.key)}
              className={`px-3 py-1 rounded-full border ${
                selected
                  ? "bg-primary-600 border-primary-600"
                  : "bg-white border-gray-200"
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  selected ? "text-white" : "text-gray-500"
                }`}
              >
                {level.korean}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
