import { useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import type { FlashcardSet, Flashcard } from "@language-app/shared";

function FlashCard({ card }: { card: Partial<Flashcard> }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <Pressable
      className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100 min-h-[160px] items-center justify-center"
      onPress={() => setFlipped((f) => !f)}
    >
      {!flipped ? (
        <View className="items-center">
          <Text className="text-4xl font-bold text-gray-900 mb-2">
            {card.korean ?? "…"}
          </Text>
          <Text className="text-gray-400 text-base">{card.romanization}</Text>
          {card.partOfSpeech && (
            <View className="mt-3 bg-gray-100 rounded-full px-3 py-1">
              <Text className="text-gray-500 text-xs">{card.partOfSpeech}</Text>
            </View>
          )}
          <Text className="text-gray-300 text-sm mt-4">Tap to reveal</Text>
        </View>
      ) : (
        <View className="items-center">
          <Text className="text-2xl font-semibold text-gray-900 mb-3">
            {card.english ?? "…"}
          </Text>
          {card.exampleSentence && (
            <View className="mt-2 bg-blue-50 rounded-xl p-3 w-full">
              <Text className="text-primary-700 text-sm text-center">
                {card.exampleSentence}
              </Text>
              <Text className="text-gray-400 text-xs text-center mt-1">
                {card.exampleTranslation}
              </Text>
            </View>
          )}
          <Text className="text-gray-300 text-sm mt-4">Tap to flip back</Text>
        </View>
      )}
    </Pressable>
  );
}

export function FlashcardView({
  flashcardSet,
}: {
  flashcardSet: Partial<FlashcardSet>;
}) {
  const cards = flashcardSet.cards ?? [];

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      {flashcardSet.topic && (
        <View className="mb-4">
          <Text className="text-xl font-bold text-gray-900">
            {flashcardSet.topic}
          </Text>
          <Text className="text-gray-400 text-sm">{cards.length} cards</Text>
        </View>
      )}
      {cards.map((card, index) => (
        <FlashCard key={index} card={card} />
      ))}
    </ScrollView>
  );
}
