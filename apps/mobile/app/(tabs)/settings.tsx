import { View, Text, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

export default function SettingsScreen() {
  const { user, signOut } = useAuthStore();

  async function handleSignOut() {
    if (Platform.OS === 'web') {
      if (!window.confirm('Are you sure you want to sign out?')) return;
      await signOut();
      router.replace('/(auth)/login');
      return;
    }

    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  return (
    <View className="flex-1 bg-gray-50 px-4 pt-6">
      <View className="bg-white rounded-2xl p-4 mb-4 shadow-sm">
        <Text className="text-sm text-gray-500 mb-1">Signed in as</Text>
        <Text className="text-gray-900 font-medium">{user?.email}</Text>
      </View>

      <Pressable
        className="bg-red-50 border border-red-200 rounded-2xl p-4 items-center"
        onPress={handleSignOut}
      >
        <Text className="text-red-600 font-semibold">Sign Out</Text>
      </Pressable>
    </View>
  );
}
