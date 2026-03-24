import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { PracticeWord } from '@language-app/shared';
import { usePracticeSession, useCheckSentence, useRecordResult } from '@/lib/queries/practice';
import { PracticeCard } from '@/components/vocabulary/PracticeCard';
import { ProgressBar } from '@/components/vocabulary/ProgressBar';
import { DiffSection } from '@/components/vocabulary/DiffDisplay';

type PracticePhase =
  | 'translation_prompt'
  | 'translation_result'
  | 'sentence_prompt'
  | 'checking_sentence'
  | 'sentence_result'
  | 'done';

const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[.,!?~]/g, '');

export default function PracticeScreen() {
  const params = useLocalSearchParams<{ level?: string; groupId?: string }>();
  const level = params.level ? parseInt(params.level, 10) : undefined;
  const groupId = params.groupId;

  const title = level != null ? `Level ${level} Practice` : 'Group Practice';

  const sessionParams =
    level != null ? { level } : groupId ? { groupId } : null;

  const sessionQuery = usePracticeSession(sessionParams);
  const checkSentence = useCheckSentence();
  const recordResult = useRecordResult();

  const [words, setWords] = useState<PracticeWord[]>([]);
  const [phase, setPhase] = useState<PracticePhase | 'loading'>('loading');
  const [wordIndex, setWordIndex] = useState(0);
  const [completed, setCompleted] = useState(0);

  const [practiceLevel, setPracticeLevel] = useState(level ?? 3);
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const [showDirection, setShowDirection] = useState<'ko_to_en' | 'en_to_ko'>('ko_to_en');
  const [translationInput, setTranslationInput] = useState('');
  const [translationCorrect, setTranslationCorrect] = useState(false);

  const [sentenceInput, setSentenceInput] = useState('');
  const [sentenceResult, setSentenceResult] = useState<{
    correctedSentence: string;
    isAcceptable: boolean;
    feedback: string | null;
  } | null>(null);

  const cardBg = useSharedValue('#ffffff');
  const shakeX = useSharedValue(0);

  const cardStyle = useAnimatedStyle(() => ({
    backgroundColor: cardBg.value,
  }));
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  useEffect(() => {
    if (sessionQuery.isLoading) {
      setPhase('loading');
      return;
    }
    if (sessionQuery.data) {
      const { words: sessionWords } = sessionQuery.data;
      if (sessionWords.length === 0) {
        setPhase('done');
        return;
      }
      setWords(sessionWords);
      setWordIndex(0);
      setCompleted(0);
      setPhase('translation_prompt');
      setShowDirection(Math.random() < 0.5 ? 'ko_to_en' : 'en_to_ko');
    }
    if (sessionQuery.isError) {
      setPhase('done');
    }
  }, [sessionQuery.isLoading, sessionQuery.data, sessionQuery.isError]);

  const currentWord = words[wordIndex];

  function handleCheckTranslation() {
    if (!currentWord || !translationInput.trim()) return;

    const correct =
      showDirection === 'ko_to_en'
        ? normalize(translationInput) === normalize(currentWord.english)
        : normalize(translationInput) === normalize(currentWord.korean);

    setTranslationCorrect(correct);
    setPhase('translation_result');

    if (correct) {
      cardBg.value = withSequence(
        withTiming('#f0fdf4', { duration: 200 }),
        withTiming('#ffffff', { duration: 600 })
      );
      fireRecord('correct');
    } else {
      shakeX.value = withSequence(
        withTiming(-10, { duration: 60 }),
        withTiming(10, { duration: 60 }),
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
      cardBg.value = withSequence(
        withTiming('#fef2f2', { duration: 200 }),
        withTiming('#ffffff', { duration: 600 })
      );
      fireRecord('wrong');
    }
  }

  function fireRecord(result: 'correct' | 'wrong' | 'skip') {
    if (!currentWord) return;
    recordResult.mutate({
      vocabularyId: currentWord.vocabularyId ?? undefined,
      wordGroupItemId: currentWord.wordGroupItemId ?? undefined,
      result,
    });
  }

  function handleContinueToSentence() {
    setPhase('sentence_prompt');
    setSentenceInput('');
    setSentenceResult(null);
  }

  async function handleCheckSentence() {
    if (!currentWord || !sentenceInput.trim()) return;
    setPhase('checking_sentence');
    try {
      const result = await checkSentence.mutateAsync({
        korean: currentWord.korean,
        english: currentWord.english,
        sentence: sentenceInput.trim(),
        level: practiceLevel,
      });
      setSentenceResult(result);
      setPhase('sentence_result');
    } catch {
      setPhase('sentence_prompt');
    }
  }

  function handleNextWord() {
    setCompleted((c) => c + 1);
    setTranslationInput('');
    setSentenceInput('');
    setSentenceResult(null);
    cardBg.value = withTiming('#ffffff', { duration: 0 });

    const next = wordIndex + 1;
    if (next >= words.length) {
      setCompleted(words.length);
      setPhase('done');
    } else {
      setWordIndex(next);
      setPhase('translation_prompt');
      setShowDirection(Math.random() < 0.5 ? 'ko_to_en' : 'en_to_ko');
    }
  }

  function handleSkip() {
    fireRecord('skip');
    handleNextWord();
  }

  function handlePracticeAgain() {
    setPhase('loading');
    sessionQuery.refetch();
  }

  const levelPickerButton = (
    <Pressable
      onPress={() => setShowLevelPicker(true)}
      className="mr-2 bg-primary-100 rounded-full px-3 py-1"
    >
      <Text className="text-primary-700 text-sm font-semibold">L{practiceLevel}</Text>
    </Pressable>
  );

  if (phase === 'loading') {
    return (
      <>
        <Stack.Screen
          options={{ headerShown: true, title, headerRight: () => levelPickerButton }}
        />
        <View className="flex-1 items-center justify-center bg-gray-50">
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text className="text-gray-400 mt-3">Loading words…</Text>
        </View>
      </>
    );
  }

  if (phase === 'done') {
    return (
      <>
        <Stack.Screen
          options={{ headerShown: true, title, headerRight: () => levelPickerButton }}
        />
        <View className="flex-1 items-center justify-center bg-gray-50 px-8">
          <Text className="text-5xl mb-4">🎉</Text>
          <Text className="text-2xl font-bold text-gray-900 mb-2">Session Complete!</Text>
          <Text className="text-gray-500 text-center mb-2">
            {words.length > 0
              ? `You practiced ${words.length} word${words.length !== 1 ? 's' : ''}.`
              : 'No words available for this group.'}
          </Text>
          <View className="flex-row gap-x-3 mt-6">
            <Pressable onPress={handlePracticeAgain} className="bg-primary-600 rounded-xl px-6 py-3">
              <Text className="text-white font-semibold">Practice Again</Text>
            </Pressable>
            <Pressable onPress={() => router.back()} className="bg-gray-200 rounded-xl px-6 py-3">
              <Text className="text-gray-700 font-semibold">Done</Text>
            </Pressable>
          </View>
        </View>
      </>
    );
  }

  if (!currentWord) return null;

  const prompt = showDirection === 'ko_to_en' ? currentWord.korean : currentWord.english;
  const promptLabel = showDirection === 'ko_to_en' ? 'Korean → English' : 'English → Korean';
  const correctAnswer = showDirection === 'ko_to_en' ? currentWord.english : currentWord.korean;
  const inputPlaceholder =
    showDirection === 'ko_to_en' ? 'Type the English translation…' : 'Type in Korean…';

  const cardState =
    phase === 'translation_prompt'
      ? 'translation_prompt'
      : phase === 'translation_result'
        ? translationCorrect
          ? 'translation_result_correct'
          : 'translation_result_wrong'
        : phase === 'sentence_prompt' || phase === 'checking_sentence'
          ? 'sentence_prompt'
          : 'sentence_result';

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title, headerRight: () => levelPickerButton }} />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={90}
        >
          <ScrollView
            className="flex-1 bg-gray-50"
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="px-4 pt-4 pb-2">
              <ProgressBar completed={completed} total={words.length} />
              <Text className="text-gray-400 text-xs mt-1 text-right">
                {completed} / {words.length}
              </Text>
            </View>

            <View className="px-4 flex-1">
              {phase === 'translation_prompt' && (
                <Text className="text-gray-400 text-xs text-center mb-2">← Swipe left to skip</Text>
              )}

              <PracticeCard key={wordIndex} state={cardState} onSkip={handleSkip}>
                <Animated.View style={[cardStyle, shakeStyle]} className="rounded-2xl p-6">
                  {(phase === 'translation_prompt' || phase === 'translation_result') && (
                    <View>
                      <Text className="text-xs text-gray-400 text-center mb-4 uppercase tracking-wide">
                        {promptLabel}
                      </Text>
                      <Text className="text-4xl font-bold text-gray-900 text-center mb-1">
                        {prompt}
                      </Text>
                      {showDirection === 'ko_to_en' && currentWord.romanization && (
                        <Text className="text-gray-400 text-base text-center mb-2">
                          {currentWord.romanization}
                        </Text>
                      )}
                      {currentWord.partOfSpeech && (
                        <View className="bg-gray-100 rounded-full px-3 py-1 self-center mb-4">
                          <Text className="text-gray-500 text-xs">{currentWord.partOfSpeech}</Text>
                        </View>
                      )}

                      {phase === 'translation_prompt' && (
                        <>
                          <TextInput
                            className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 mt-2"
                            placeholder={inputPlaceholder}
                            value={translationInput}
                            onChangeText={setTranslationInput}
                            returnKeyType="done"
                            onSubmitEditing={handleCheckTranslation}
                            autoCapitalize="none"
                          />
                          <Pressable
                            onPress={handleCheckTranslation}
                            disabled={!translationInput.trim()}
                            className="bg-primary-600 rounded-xl py-3 items-center mt-3"
                          >
                            <Text className="text-white font-semibold">Check</Text>
                          </Pressable>
                        </>
                      )}

                      {phase === 'translation_result' && (
                        <View className="mt-2">
                          {translationCorrect ? (
                            <View className="items-center py-2">
                              <Text className="text-3xl">✅</Text>
                              <Text className="text-green-700 font-semibold mt-1">Correct!</Text>
                            </View>
                          ) : (
                            <View className="bg-red-50 rounded-xl p-4">
                              <Text className="text-red-600 text-xs font-medium mb-1">
                                Your answer
                              </Text>
                              <Text className="text-red-700 line-through mb-2">
                                {translationInput}
                              </Text>
                              <Text className="text-gray-500 text-xs font-medium mb-1">
                                Correct answer
                              </Text>
                              <Text className="text-gray-900 font-semibold">{correctAnswer}</Text>
                            </View>
                          )}
                          <Pressable
                            onPress={handleContinueToSentence}
                            className="bg-primary-600 rounded-xl py-3 items-center mt-3"
                          >
                            <Text className="text-white font-semibold">Write a sentence →</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  )}

                  {(phase === 'sentence_prompt' ||
                    phase === 'checking_sentence' ||
                    phase === 'sentence_result') && (
                    <View>
                      <Text className="text-xs text-gray-400 text-center mb-3 uppercase tracking-wide">
                        Write a sentence
                      </Text>
                      <View className="bg-primary-50 rounded-xl px-4 py-2 mb-4 self-center">
                        <Text className="text-primary-700 font-semibold text-lg">
                          {currentWord.korean}
                        </Text>
                        <Text className="text-primary-500 text-sm text-center">
                          {currentWord.english}
                        </Text>
                      </View>
                      <Text className="text-gray-500 text-sm text-center mb-3">
                        Use this word in a Korean sentence (Level {practiceLevel})
                      </Text>

                      {phase !== 'sentence_result' && (
                        <>
                          <TextInput
                            className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 mt-1"
                            placeholder="Write a sentence in Korean…"
                            value={sentenceInput}
                            onChangeText={setSentenceInput}
                            multiline
                            numberOfLines={3}
                            style={{ minHeight: 80 }}
                            editable={phase === 'sentence_prompt'}
                            returnKeyType="done"
                          />
                          {phase === 'sentence_prompt' && (
                            <Pressable
                              onPress={handleCheckSentence}
                              disabled={!sentenceInput.trim()}
                              className="bg-primary-600 rounded-xl py-3 items-center mt-3"
                            >
                              <Text className="text-white font-semibold">Check Sentence</Text>
                            </Pressable>
                          )}
                          {phase === 'checking_sentence' && (
                            <View className="items-center py-4">
                              <ActivityIndicator color="#0ea5e9" />
                              <Text className="text-gray-400 text-sm mt-2">
                                Checking your sentence…
                              </Text>
                            </View>
                          )}
                        </>
                      )}

                      {phase === 'sentence_result' && sentenceResult && (
                        <View className="mt-2 gap-y-3">
                          {sentenceResult.isAcceptable ? (
                            <View className="items-center">
                              <Text className="text-3xl">✅</Text>
                              <Text className="text-green-700 font-semibold mt-1">
                                Great sentence!
                              </Text>
                            </View>
                          ) : (
                            <View className="items-center">
                              <Text className="text-3xl">📝</Text>
                              <Text className="text-orange-600 font-semibold mt-1">
                                Here&apos;s a correction
                              </Text>
                            </View>
                          )}

                          <DiffSection
                            original={sentenceInput}
                            corrected={sentenceResult.correctedSentence}
                            feedback={sentenceResult.feedback ?? ''}
                          />

                          <Pressable
                            onPress={handleNextWord}
                            className="bg-primary-600 rounded-xl py-3 items-center"
                          >
                            <Text className="text-white font-semibold">Next Word →</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  )}
                </Animated.View>
              </PracticeCard>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>

      <Modal
        visible={showLevelPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLevelPicker(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.4)',
            justifyContent: 'center',
            alignItems: 'center',
          }}
          onPress={() => setShowLevelPicker(false)}
        >
          <View className="bg-white rounded-2xl p-6 mx-8 w-72">
            <Text className="text-gray-900 font-semibold text-base text-center mb-4">
              Sentence difficulty
            </Text>
            <View className="flex-row flex-wrap justify-center gap-3">
              {([1, 2, 3, 4, 5, 6] as const).map((lvl) => (
                <Pressable
                  key={lvl}
                  onPress={() => {
                    setPracticeLevel(lvl);
                    setShowLevelPicker(false);
                  }}
                  className={`w-14 h-14 rounded-full items-center justify-center ${practiceLevel === lvl ? 'bg-primary-600' : 'bg-gray-100'}`}
                >
                  <Text
                    className={`font-bold text-lg ${practiceLevel === lvl ? 'text-white' : 'text-gray-700'}`}
                  >
                    {lvl}
                  </Text>
                  <Text
                    className={`text-xs ${practiceLevel === lvl ? 'text-primary-200' : 'text-gray-400'}`}
                  >
                    {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'][lvl - 1]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
