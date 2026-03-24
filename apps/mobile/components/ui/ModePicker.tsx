import { View, Text, Pressable } from 'react-native';
import { ChatModeLabels, ChatModeDescriptions, type ChatMode } from '@language-app/shared';
import { MODE_ICONS, MODE_COLORS, MODE_SELECTED_COLORS } from '@/constants/ui-lookups';

const MODES: ChatMode[] = ['conversation', 'translation', 'improve'];

type Props = {
  selected: ChatMode;
  onSelect: (mode: ChatMode) => void;
};

export function ModePicker({ selected, onSelect }: Props) {
  return (
    <View className="gap-y-3">
      {MODES.map((mode) => {
        const isSelected = mode === selected;
        const colorClass = isSelected ? MODE_SELECTED_COLORS[mode] : MODE_COLORS[mode];
        return (
          <Pressable
            key={mode}
            className={`flex-row items-center rounded-2xl px-4 py-4 border-2 ${colorClass}`}
            onPress={() => onSelect(mode)}
          >
            <Text className="text-3xl mr-4">{MODE_ICONS[mode]}</Text>
            <View className="flex-1">
              <Text className="font-semibold text-gray-900 text-base">{ChatModeLabels[mode]}</Text>
              <Text className="text-gray-500 text-sm mt-0.5">{ChatModeDescriptions[mode]}</Text>
            </View>
            {isSelected && (
              <View className="w-6 h-6 rounded-full bg-primary-600 items-center justify-center">
                <Text className="text-white text-sm font-bold">✓</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
