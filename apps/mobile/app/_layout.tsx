import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { QueryProvider } from '@/providers/QueryProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <QueryProvider>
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
      </QueryProvider>
    </ErrorBoundary>
  );
}
