import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { router, Link } from 'expo-router';
// Google sign-in imports — uncomment to re-enable
// import * as WebBrowser from 'expo-web-browser';
// import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from '@/lib/supabase';

// WebBrowser.maybeCompleteAuthSession();

function friendlyAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials') || lower.includes('invalid email or password')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address before signing in.';
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Too many sign-in attempts. Please wait a moment and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Network error. Please check your connection and try again.';
  }
  return 'Unable to sign in. Please try again.';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signInWithEmail() {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) {
      console.error('[signInWithEmail]', error);
      Alert.alert('Sign In Error', friendlyAuthError(error));
    } else {
      router.replace('/(tabs)');
    }
  }

  // Google sign-in — uncomment to re-enable
  // async function signInWithGoogle() {
  //   try {
  //     if (Platform.OS === 'web') {
  //       const { error } = await supabase.auth.signInWithOAuth({
  //         provider: 'google',
  //         options: { redirectTo: window.location.origin },
  //       });
  //       if (error) throw error;
  //       return;
  //     }
  //
  //     const redirectTo = makeRedirectUri();
  //     const { data, error } = await supabase.auth.signInWithOAuth({
  //       provider: 'google',
  //       options: { redirectTo, skipBrowserRedirect: true },
  //     });
  //     if (error) throw error;
  //     if (!data.url) throw new Error('No OAuth URL returned');
  //
  //     const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  //     if (result.type !== 'success') return;
  //
  //     const params = new URLSearchParams(
  //       result.url.includes('#') ? result.url.split('#')[1] : (result.url.split('?')[1] ?? '')
  //     );
  //     const accessToken = params.get('access_token');
  //     const refreshToken = params.get('refresh_token');
  //     if (!accessToken || !refreshToken) throw new Error('No tokens in redirect URL');
  //
  //     const { error: sessionError } = await supabase.auth.setSession({
  //       access_token: accessToken,
  //       refresh_token: refreshToken,
  //     });
  //     if (sessionError) throw sessionError;
  //     router.replace('/(tabs)');
  //   } catch (error) {
  //     console.error('[signInWithGoogle]', error);
  //     Alert.alert('Google Sign In Error', friendlyAuthError(error));
  //   }
  // }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-white"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-center px-6 py-12"
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-10">
          <Text className="text-4xl font-bold text-gray-900 mb-2">안녕하세요!</Text>
          <Text className="text-lg text-gray-500">Sign in to continue learning Korean</Text>
        </View>

        <View className="gap-y-4">
          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Email</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base text-gray-900 bg-gray-50"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-gray-700 mb-1">Password</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base text-gray-900 bg-gray-50"
              placeholder="Your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
            />
          </View>

          <Pressable
            className="bg-primary-600 rounded-xl py-4 items-center mt-2"
            onPress={signInWithEmail}
            disabled={loading}
          >
            <Text className="text-white font-semibold text-base">
              {loading ? 'Signing in...' : 'Sign In'}
            </Text>
          </Pressable>

          {/* Google sign-in hidden — uncomment to re-enable
          <View className="flex-row items-center my-2">
            <View className="flex-1 h-px bg-gray-200" />
            <Text className="px-4 text-gray-400 text-sm">or</Text>
            <View className="flex-1 h-px bg-gray-200" />
          </View>

          <Pressable
            className="border border-gray-300 rounded-xl py-4 items-center flex-row justify-center gap-x-2"
            onPress={signInWithGoogle}
          >
            <Text className="text-gray-700 font-medium text-base">Continue with Google</Text>
          </Pressable>
          */}
        </View>

        <View className="flex-row justify-center mt-8">
          <Text className="text-gray-500">Don&apos;t have an account? </Text>
          <Link href="/(auth)/register">
            <Text className="text-primary-600 font-medium">Sign up</Text>
          </Link>
        </View>

        {Platform.OS === 'web' && (
          <Text className="text-center text-sm text-amber-600 mt-6">
            The web version is a little buggy, try the real app instead
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
