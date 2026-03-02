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
          <Text key={i} style={{ color: '#dc2626', textDecorationLine: 'line-through' }}>
            {op.text}
          </Text>
        ) : op.op === 'insert' ? (
          <Text key={i} style={{ color: '#16a34a', backgroundColor: '#dcfce7' }}>
            {op.text}
          </Text>
        ) : (
          <Text key={i} style={{ color: '#374151' }}>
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
