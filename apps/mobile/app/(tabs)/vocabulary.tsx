import { useState } from 'react';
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
import { router } from 'expo-router';
import { LevelDescriptions, type WordGroup } from '@language-app/shared';
import { useWordGroups, useCreateWordGroup, useDeleteWordGroup } from '@/lib/queries/word-groups';

const LEVEL_EMOJIS: Record<number, string> = {
  1: '🌱',
  2: '📗',
  3: '📘',
  4: '📙',
  5: '📕',
  6: '👑',
};

const LEVEL_COLORS: Record<number, { bg: string; border: string; text: string; bar: string }> = {
  1: { bg: '#f0fdf4', border: '#86efac', text: '#166534', bar: '#22c55e' },
  2: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', bar: '#3b82f6' },
  3: { bg: '#fefce8', border: '#fde047', text: '#854d0e', bar: '#eab308' },
  4: { bg: '#fff7ed', border: '#fdba74', text: '#9a3412', bar: '#f97316' },
  5: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b', bar: '#ef4444' },
  6: { bg: '#faf5ff', border: '#d8b4fe', text: '#6b21a8', bar: '#a855f7' },
};

function LevelCard({ level }: { level: number }) {
  const colors = LEVEL_COLORS[level];
  const emoji = LEVEL_EMOJIS[level];
  const desc = LevelDescriptions[level] ?? '';

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: '/vocabulary/practice', params: { level: String(level) } })
      }
      style={{ backgroundColor: colors.bg, borderColor: colors.border }}
      className="rounded-2xl border p-4 mb-3"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-x-3 flex-1">
          <Text style={{ fontSize: 28 }}>{emoji}</Text>
          <View className="flex-1">
            <Text style={{ color: colors.text }} className="font-semibold text-base">
              Level {level}
            </Text>
            <Text className="text-gray-500 text-xs mt-0.5" numberOfLines={1}>
              {desc}
            </Text>
          </View>
        </View>
        <Text className="text-gray-400 text-lg">›</Text>
      </View>
    </Pressable>
  );
}

function GroupCard({ group, onDelete }: { group: WordGroup; onDelete: (id: string) => void }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/vocabulary/group/[id]', params: { id: group.id } })}
      className="bg-white rounded-2xl border border-gray-100 p-4 mb-3"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-gray-900 font-semibold text-base">{group.name}</Text>
          <Text className="text-gray-400 text-xs mt-0.5">
            {group.wordCount} {group.wordCount === 1 ? 'word' : 'words'}
          </Text>
        </View>
        <View className="flex-row items-center gap-x-2">
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/vocabulary/practice',
                params: { groupId: group.id },
              })
            }
            className="bg-primary-100 rounded-full px-3 py-1.5"
          >
            <Text className="text-primary-700 text-xs font-medium">Practice</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              Alert.alert('Delete Group', `Delete "${group.name}"?`, [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => onDelete(group.id),
                },
              ])
            }
            hitSlop={8}
            className="p-1"
          >
            <Text className="text-gray-400">✕</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export default function VocabularyScreen() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const groupsQuery = useWordGroups();
  const createGroup = useCreateWordGroup();
  const deleteGroup = useDeleteWordGroup();

  async function handleCreateGroup() {
    if (!newGroupName.trim()) return;
    try {
      const group = await createGroup.mutateAsync(newGroupName.trim());
      setNewGroupName('');
      setShowCreateModal(false);
      router.push({ pathname: '/vocabulary/group/[id]', params: { id: group.id } });
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create group');
    }
  }

  async function handleDeleteGroup(id: string) {
    try {
      await deleteGroup.mutateAsync(id);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to delete group');
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      contentContainerClassName="px-4 py-6"
      refreshControl={
        <RefreshControl
          refreshing={groupsQuery.isRefetching}
          onRefresh={() => groupsQuery.refetch()}
        />
      }
    >
      <Text className="text-2xl font-bold text-gray-900 mb-1">Vocabulary Practice</Text>
      <Text className="text-gray-500 text-sm mb-6">
        Flashcard-style drills — translate words and write sentences.
      </Text>

      <Text className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
        Level Groups
      </Text>
      {[1, 2, 3, 4, 5, 6].map((level) => (
        <LevelCard key={level} level={level} />
      ))}

      <View className="flex-row items-center justify-between mt-6 mb-3">
        <Text className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          My Groups
        </Text>
        <Pressable
          onPress={() => setShowCreateModal(true)}
          className="bg-primary-600 rounded-full px-3 py-1.5"
        >
          <Text className="text-white text-xs font-medium">+ New Group</Text>
        </Pressable>
      </View>

      {groupsQuery.isLoading ? (
        <ActivityIndicator color="#0ea5e9" className="mt-4" />
      ) : (groupsQuery.data?.groups ?? []).length === 0 ? (
        <View className="items-center py-8">
          <Text className="text-3xl mb-2">📝</Text>
          <Text className="text-gray-500 text-sm text-center">
            No custom groups yet. Create one to add your own words.
          </Text>
        </View>
      ) : (
        (groupsQuery.data?.groups ?? []).map((group) => (
          <GroupCard key={group.id} group={group} onDelete={handleDeleteGroup} />
        ))
      )}

      <Modal
        visible={showCreateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 items-center justify-center px-6"
          onPress={() => setShowCreateModal(false)}
        >
          <Pressable
            className="bg-white rounded-2xl p-6 w-full"
            onPress={(e) => e.stopPropagation()}
          >
            <Text className="text-lg font-semibold text-gray-900 mb-4">New Word Group</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 mb-4"
              placeholder="Group name (e.g. Travel, Business)"
              value={newGroupName}
              onChangeText={setNewGroupName}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleCreateGroup}
            />
            <Pressable
              onPress={handleCreateGroup}
              disabled={createGroup.isPending || !newGroupName.trim()}
              className="bg-primary-600 rounded-xl py-3 items-center"
            >
              {createGroup.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold">Create Group</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}
