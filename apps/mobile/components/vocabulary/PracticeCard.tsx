import { useEffect } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

export type CardState =
  | 'translation_prompt'
  | 'translation_result_correct'
  | 'translation_result_wrong'
  | 'sentence_prompt'
  | 'checking_sentence'
  | 'sentence_result';

export function PracticeCard({
  children,
  state,
  onSkip,
}: {
  children: React.ReactNode;
  state: CardState;
  onSkip: () => void;
}) {
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);

  // Reset position when card state resets to translation_prompt (new word)
  useEffect(() => {
    if (state === 'translation_prompt') {
      translateX.value = withTiming(0, { duration: 0 });
      opacity.value = withTiming(1, { duration: 0 });
    }
  }, [state]);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (state !== 'translation_prompt') return;
      if (e.translationX < 0) {
        translateX.value = e.translationX;
        opacity.value = 1 + e.translationX / 200;
      }
    })
    .onEnd((e) => {
      if (state !== 'translation_prompt') return;
      if (e.translationX < -80) {
        translateX.value = withTiming(-400, { duration: 200 });
        opacity.value = withTiming(0, { duration: 200 }, () => {
          runOnJS(onSkip)();
        });
      } else {
        translateX.value = withTiming(0);
        opacity.value = withTiming(1);
      }
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  if (Platform.OS === 'web') {
    return (
      <View className="bg-white rounded-2xl shadow-sm border border-gray-100">
        {children}
        {state === 'translation_prompt' && (
          <Pressable
            onPress={onSkip}
            className="mx-6 mb-4 py-2 rounded-xl border border-gray-200 items-center"
          >
            <Text className="text-gray-400 text-sm">Skip →</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={animStyle}
        className="bg-white rounded-2xl shadow-sm border border-gray-100"
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

export function SuccessFlash({ visible }: { visible: boolean }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      scale.value = withSequence(
        withTiming(1.08, { duration: 150 }),
        withTiming(1, { duration: 150 })
      );
    }
  }, [visible]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={animStyle} />;
}

export function PartOfSpeechBadge({ pos }: { pos: string | null }) {
  if (!pos) return null;
  return (
    <View className="bg-gray-100 rounded-full px-3 py-1 self-center">
      <Text className="text-gray-500 text-xs">{pos}</Text>
    </View>
  );
}
