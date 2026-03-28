import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { wordDiff, hasDifferences } from '@/lib/diff';

export function DiffDisplay({ original, corrected }: { original: string; corrected: string }) {
  const ops = useMemo(() => wordDiff(original, corrected), [original, corrected]);

  if (!hasDifferences(ops)) {
    return (
      <Text className="text-sm leading-5 text-gray-500 italic">
        No changes — your sentence was already correct!
      </Text>
    );
  }

  return (
    <Text className="text-sm leading-6" selectable>
      {ops.map((op, i) =>
        op.op === 'delete' ? (
          <Text key={i} className="text-red-600 line-through">
            {op.text}
          </Text>
        ) : op.op === 'insert' ? (
          <Text key={i} className="text-green-600 bg-green-100">
            {op.text}
          </Text>
        ) : (
          <Text key={i} className="text-gray-700">
            {op.text}
          </Text>
        )
      )}
    </Text>
  );
}

export function DiffSection({
  original,
  corrected,
  feedback,
}: {
  original: string;
  corrected: string;
  feedback?: string;
}) {
  return (
    <View className="bg-gray-50 rounded-xl p-4 gap-y-3">
      <DiffDisplay original={original} corrected={corrected} />
      {feedback && <Text className="text-xs text-gray-500 italic">{feedback}</Text>}
    </View>
  );
}
