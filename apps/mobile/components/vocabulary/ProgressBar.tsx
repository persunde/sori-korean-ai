import { View } from 'react-native';

export function ProgressBar({ completed, total }: { completed: number; total: number }) {
  const pct = total > 0 ? Math.min(100, (completed / total) * 100) : 0;

  return (
    <View className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
      <View className="h-full bg-primary-500 rounded-full" style={{ width: `${pct}%` }} />
    </View>
  );
}
