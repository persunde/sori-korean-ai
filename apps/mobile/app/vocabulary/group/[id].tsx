import { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import type { WordGroupItem, VocabularyResponse } from '@language-app/shared';
import {
  useWordGroupItems,
  useAddWordToGroup,
  useRemoveWordFromGroup,
} from '@/lib/queries/word-groups';
import { useVocabulary } from '@/lib/queries/vocabulary';

function WordItemRow({ item, onRemove }: { item: WordGroupItem; onRemove: (id: string) => void }) {
  return (
    <View className="flex-row items-center bg-white rounded-xl border border-gray-100 px-4 py-3 mb-2">
      <View className="flex-1">
        <Text className="text-gray-900 font-medium">{item.korean}</Text>
        <Text className="text-gray-500 text-sm">{item.english}</Text>
        {item.partOfSpeech && (
          <Text className="text-gray-400 text-xs mt-0.5">{item.partOfSpeech}</Text>
        )}
      </View>
      <Pressable
        onPress={() =>
          Alert.alert('Remove Word', `Remove "${item.korean}" from this group?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: () => onRemove(item.id) },
          ])
        }
        hitSlop={8}
        className="p-2"
      >
        <Text className="text-gray-400">✕</Text>
      </Pressable>
    </View>
  );
}

type AddMode = 'search' | 'custom';

function VocabularySearch({
  groupId,
  onAdd,
}: {
  groupId: string;
  onAdd: (vocabId: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch all levels eagerly; React Query caches them automatically
  const level1 = useVocabulary(1);
  const level2 = useVocabulary(2);
  const level3 = useVocabulary(3);
  const level4 = useVocabulary(4);
  const level5 = useVocabulary(5);
  const level6 = useVocabulary(6);

  const isLoading = [level1, level2, level3, level4, level5, level6].some((q) => q.isLoading);

  const allWords = useMemo<VocabularyResponse[]>(() => {
    return [level1, level2, level3, level4, level5, level6].flatMap(
      (q) => q.data?.vocabulary ?? []
    );
  }, [level1.data, level2.data, level3.data, level4.data, level5.data, level6.data]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const lower = searchQuery.toLowerCase();
    return allWords
      .filter(
        (w) =>
          w.korean.includes(searchQuery) ||
          w.english.toLowerCase().includes(lower) ||
          (w.romanization?.toLowerCase().includes(lower) ?? false)
      )
      .slice(0, 20);
  }, [allWords, searchQuery]);

  return (
    <View>
      <TextInput
        className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 mb-3"
        placeholder="Search Korean or English..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        autoFocus
      />
      {isLoading ? (
        <ActivityIndicator color="#0ea5e9" />
      ) : (
        <ScrollView style={{ maxHeight: 280 }} keyboardShouldPersistTaps="handled">
          {searchResults.map((word) => (
            <Pressable
              key={word.id}
              onPress={() => onAdd(word.id)}
              className="flex-row items-center py-3 border-b border-gray-100"
            >
              <View className="flex-1">
                <Text className="text-gray-900 font-medium">{word.korean}</Text>
                <Text className="text-gray-500 text-sm">{word.english}</Text>
              </View>
              <Text className="text-gray-400 text-xs">L{word.level}</Text>
            </Pressable>
          ))}
          {searchQuery.length > 0 && searchResults.length === 0 && !isLoading && (
            <Text className="text-gray-400 text-sm text-center py-4">No results found</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>('search');
  const [customKorean, setCustomKorean] = useState('');
  const [customEnglish, setCustomEnglish] = useState('');

  const itemsQuery = useWordGroupItems(id);
  const addWord = useAddWordToGroup();
  const removeWord = useRemoveWordFromGroup();

  const items = itemsQuery.data?.items ?? [];

  async function handleAddVocabWord(vocabId: string) {
    if (!id) return;
    try {
      await addWord.mutateAsync({ groupId: id, body: { vocabularyId: vocabId } });
      setShowAddModal(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to add word');
    }
  }

  async function handleAddCustomWord() {
    if (!id || !customKorean.trim() || !customEnglish.trim()) return;
    try {
      await addWord.mutateAsync({
        groupId: id,
        body: { korean: customKorean.trim(), english: customEnglish.trim() },
      });
      setShowAddModal(false);
      setCustomKorean('');
      setCustomEnglish('');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to add word');
    }
  }

  async function handleRemoveWord(itemId: string) {
    if (!id) return;
    try {
      await removeWord.mutateAsync({ groupId: id, itemId });
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to remove word');
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Word Group',
          headerRight:
            items.length > 0
              ? () => (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/vocabulary/practice',
                        params: { groupId: id },
                      })
                    }
                    className="mr-2"
                  >
                    <View className="bg-primary-100 rounded-full px-3 py-1">
                      <Text className="text-primary-700 text-sm font-medium">Practice</Text>
                    </View>
                  </Pressable>
                )
              : undefined,
        }}
      />

      <ScrollView
        className="flex-1 bg-gray-50"
        contentContainerClassName="px-4 py-4"
        refreshControl={
          <RefreshControl
            refreshing={itemsQuery.isRefetching}
            onRefresh={() => itemsQuery.refetch()}
          />
        }
      >
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-gray-500 text-sm">
            {items.length} {items.length === 1 ? 'word' : 'words'}
          </Text>
          <Pressable
            onPress={() => setShowAddModal(true)}
            className="bg-primary-600 rounded-full px-4 py-2"
          >
            <Text className="text-white text-sm font-medium">+ Add Word</Text>
          </Pressable>
        </View>

        {itemsQuery.isLoading ? (
          <ActivityIndicator color="#0ea5e9" className="mt-8" />
        ) : items.length === 0 ? (
          <View className="items-center py-12">
            <Text className="text-4xl mb-3">📝</Text>
            <Text className="text-gray-600 font-medium mb-1">No words yet</Text>
            <Text className="text-gray-400 text-sm text-center px-8">
              Add words from the preset vocabulary or enter your own Korean-English pairs.
            </Text>
          </View>
        ) : (
          items.map((item) => <WordItemRow key={item.id} item={item} onRemove={handleRemoveWord} />)
        )}
      </ScrollView>

      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable className="flex-1" onPress={() => setShowAddModal(false)} />
          <View className="bg-white rounded-t-3xl px-4 pt-4 pb-8" style={{ minHeight: 480 }}>
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-gray-900">Add Word</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Text className="text-gray-400 text-base">✕</Text>
              </Pressable>
            </View>

            <View className="flex-row bg-gray-100 rounded-xl p-1 mb-4">
              {(['search', 'custom'] as AddMode[]).map((mode) => (
                <Pressable
                  key={mode}
                  onPress={() => setAddMode(mode)}
                  className="flex-1 items-center py-2 rounded-lg"
                  style={addMode === mode ? { backgroundColor: 'white' } : undefined}
                >
                  <Text
                    className={
                      addMode === mode
                        ? 'text-gray-900 font-medium text-sm'
                        : 'text-gray-500 text-sm'
                    }
                  >
                    {mode === 'search' ? 'Search Vocabulary' : 'Custom Word'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {addMode === 'search' ? (
              <VocabularySearch groupId={id} onAdd={handleAddVocabWord} />
            ) : (
              <View>
                <TextInput
                  className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 mb-3"
                  placeholder="Korean word (e.g. 사랑)"
                  value={customKorean}
                  onChangeText={setCustomKorean}
                  autoFocus
                />
                <TextInput
                  className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 mb-4"
                  placeholder="English translation (e.g. love)"
                  value={customEnglish}
                  onChangeText={setCustomEnglish}
                />
                <Pressable
                  onPress={handleAddCustomWord}
                  disabled={addWord.isPending || !customKorean.trim() || !customEnglish.trim()}
                  className="bg-primary-600 rounded-xl py-3 items-center"
                >
                  {addWord.isPending ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="text-white font-semibold">Add Word</Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
