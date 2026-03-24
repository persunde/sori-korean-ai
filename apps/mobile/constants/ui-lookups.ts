import type { ChatMode } from '@language-app/shared';

export const LEVEL_EMOJIS: Record<number, string> = {
  1: '🌱',
  2: '🌿',
  3: '🌳',
  4: '⭐',
  5: '🔥',
  6: '👑',
};

/** Tailwind classes used for badge/pill chips (e.g. chat list cards). */
export const LEVEL_BADGE_COLORS: Record<number, string> = {
  1: 'bg-green-100 text-green-700',
  2: 'bg-blue-100 text-blue-700',
  3: 'bg-yellow-100 text-yellow-700',
  4: 'bg-orange-100 text-orange-700',
  5: 'bg-red-100 text-red-700',
  6: 'bg-purple-100 text-purple-700',
};

/** Hex palette used for level cards (backgrounds, borders, text, progress bar). */
export const LEVEL_CARD_COLORS: Record<number, { bg: string; border: string; text: string; bar: string }> = {
  1: { bg: '#f0fdf4', border: '#86efac', text: '#166534', bar: '#22c55e' },
  2: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', bar: '#3b82f6' },
  3: { bg: '#fefce8', border: '#fde047', text: '#854d0e', bar: '#eab308' },
  4: { bg: '#fff7ed', border: '#fdba74', text: '#9a3412', bar: '#f97316' },
  5: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b', bar: '#ef4444' },
  6: { bg: '#faf5ff', border: '#d8b4fe', text: '#6b21a8', bar: '#a855f7' },
};

export const MODE_ICONS: Record<ChatMode, string> = {
  conversation: '💬',
  translation: '🔄',
  improve: '✍️',
};

export const MODE_COLORS: Record<ChatMode, string> = {
  conversation: 'border-blue-400 bg-blue-50',
  translation: 'border-green-400 bg-green-50',
  improve: 'border-orange-400 bg-orange-50',
};

export const MODE_SELECTED_COLORS: Record<ChatMode, string> = {
  conversation: 'border-blue-600 bg-blue-100',
  translation: 'border-green-600 bg-green-100',
  improve: 'border-orange-600 bg-orange-100',
};
