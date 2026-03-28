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

/** Tailwind classes used for level cards (backgrounds, borders, text, progress bar). */
export const LEVEL_CARD_COLORS: Record<number, { bg: string; border: string; text: string; bar: string }> = {
  1: { bg: 'bg-green-50',  border: 'border-green-300',  text: 'text-green-800',  bar: 'bg-green-500'  },
  2: { bg: 'bg-blue-50',   border: 'border-blue-300',   text: 'text-blue-800',   bar: 'bg-blue-500'   },
  3: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-800', bar: 'bg-yellow-500' },
  4: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-800', bar: 'bg-orange-500' },
  5: { bg: 'bg-red-50',    border: 'border-red-300',    text: 'text-red-800',    bar: 'bg-red-500'    },
  6: { bg: 'bg-purple-50', border: 'border-purple-300', text: 'text-purple-800', bar: 'bg-purple-500' },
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
