import { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import type { UIMessage, TextUIPart } from "ai";
import type { ChatMode } from "@language-app/shared";
import { wordDiff, hasDifferences } from "@/lib/diff";

// ─── Parsing ────────────────────────────────────────────────────────────────

function parseMessage(text: string): {
  korean: string;
  corrections: string | null;
  english: string | null;
} {
  const koMatch = text.match(/\[KO\]([\s\S]*?)(?:\[\/KO\]|$)/);
  const correctionsMatch = text.match(
    /\[CORRECTIONS\]([\s\S]*?)(?:\[\/CORRECTIONS\]|$)/
  );
  const enMatch = text.match(/\[EN\]([\s\S]*?)(?:\[\/EN\]|$)/);

  if (!koMatch) return { korean: text, corrections: null, english: null };

  return {
    korean: koMatch[1].trim(),
    corrections: correctionsMatch ? correctionsMatch[1].trim() : null,
    english: enMatch ? enMatch[1].trim() : null,
  };
}

function parseCorrections(raw: string): string[] {
  return raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ToggleRow({
  label,
  expanded,
  onToggle,
}: {
  label: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable onPress={onToggle} className="mt-2" hitSlop={8}>
      <Text className="text-xs text-gray-400">
        {label} {expanded ? "▲" : "▼"}
      </Text>
    </Pressable>
  );
}

function DiffView({ original, corrected }: { original: string; corrected: string }) {
  const ops = useMemo(() => wordDiff(original, corrected), [original, corrected]);

  if (!hasDifferences(ops)) {
    return (
      <Text className="text-sm leading-5 text-gray-500 italic">
        No changes — your text was already correct!
      </Text>
    );
  }

  return (
    <Text className="text-sm leading-6" selectable>
      {ops.map((op, i) =>
        op.op === "delete" ? (
          <Text
            key={i}
            style={{ color: "#dc2626", textDecorationLine: "line-through" }}
          >
            {op.text}
          </Text>
        ) : op.op === "insert" ? (
          <Text key={i} style={{ color: "#16a34a", backgroundColor: "#dcfce7" }}>
            {op.text}
          </Text>
        ) : (
          <Text key={i} style={{ color: "#374151" }}>
            {op.text}
          </Text>
        )
      )}
    </Text>
  );
}

function CorrectionsView({ raw }: { raw: string }) {
  const items = parseCorrections(raw);
  return (
    <View className="gap-y-1">
      {items.map((item, i) => (
        <Text key={i} className="text-sm leading-5 text-gray-600" selectable>
          {item}
        </Text>
      ))}
    </View>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

type Props = {
  message: UIMessage;
  mode?: ChatMode;
  userText?: string;
};

export function MessageBubble({ message, mode, userText }: Props) {
  const [showDiff, setShowDiff] = useState(false);
  const [showCorrections, setShowCorrections] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);

  const isUser = message.role === "user";
  const text = message.parts
    .filter((p): p is TextUIPart => p.type === "text")
    .map((p) => p.text)
    .join("");

  if (!text) return null;

  if (isUser) {
    return (
      <View className="mb-3 flex-row justify-end">
        <View className="max-w-[80%] rounded-2xl px-4 py-3 bg-primary-600 rounded-tr-sm">
          <Text className="text-base leading-6 text-white" selectable>
            {text}
          </Text>
        </View>
      </View>
    );
  }

  const { korean, corrections, english } = parseMessage(text);
  const canShowDiff = mode === "improve" && !!userText && !!korean;
  const hasCorrections = !!corrections;
  const hasEnglish = !!english;

  return (
    <View className="mb-3 flex-row justify-start">
      <View className="max-w-[80%] rounded-2xl px-4 py-3 bg-white rounded-tl-sm shadow-sm border border-gray-100">
        {/* Primary Korean text */}
        <Text className="text-base leading-6 text-gray-900" selectable>
          {korean}
        </Text>

        {/* Diff toggle — improve mode only */}
        {canShowDiff && (
          <>
            <ToggleRow
              label="What changed"
              expanded={showDiff}
              onToggle={() => setShowDiff((v) => !v)}
            />
            {showDiff && (
              <View className="mt-2 pt-2 border-t border-gray-100">
                <DiffView original={userText} corrected={korean} />
              </View>
            )}
          </>
        )}

        {/* Grammar corrections — improve mode only */}
        {hasCorrections && (
          <>
            <ToggleRow
              label="Corrections"
              expanded={showCorrections}
              onToggle={() => setShowCorrections((v) => !v)}
            />
            {showCorrections && (
              <View className="mt-2 pt-2 border-t border-gray-100">
                <CorrectionsView raw={corrections} />
              </View>
            )}
          </>
        )}

        {/* English translation */}
        {hasEnglish && (
          <>
            <ToggleRow
              label="Translation"
              expanded={showEnglish}
              onToggle={() => setShowEnglish((v) => !v)}
            />
            {showEnglish && (
              <View className="mt-2 pt-2 border-t border-gray-100">
                <Text className="text-sm leading-5 text-gray-500" selectable>
                  {english}
                </Text>
              </View>
            )}
          </>
        )}
      </View>
    </View>
  );
}
