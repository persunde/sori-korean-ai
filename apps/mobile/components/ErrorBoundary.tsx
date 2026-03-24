import { Component, type ReactNode } from 'react';
import { View, Text, Pressable } from 'react-native';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.error) {
      return (
        <View className="flex-1 items-center justify-center bg-white px-8">
          <Text className="text-4xl mb-4">⚠️</Text>
          <Text className="text-gray-900 text-xl font-semibold mb-2 text-center">
            Something went wrong
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-6">
            {this.state.error.message}
          </Text>
          <Pressable
            onPress={() => this.setState({ error: null })}
            className="bg-primary-600 rounded-xl px-6 py-3"
          >
            <Text className="text-white font-semibold">Try Again</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}
