import '../global.css';
import { Stack } from 'expo-router';
import { AuthProvider } from '@/lib/auth-context';
import { StatusBar } from 'expo-status-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { QueryProvider } from '@/providers/QueryProvider';

export default function RootLayout() {
  return (
    <QueryProvider>
      <AuthProvider>
        <KeyboardProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              headerStyle: { backgroundColor: '#ffffff' },
              headerTintColor: '#0ea5e9',
              headerTitleStyle: { fontWeight: '600', color: '#111827' },
              headerBackButtonDisplayMode: 'minimal',
            }}
          />
        </KeyboardProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
