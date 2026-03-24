import type { PracticeWord, SentenceCheckResponse } from '@language-app/shared';

export type PracticePhase =
  | 'loading'
  | 'translation_prompt'
  | 'translation_result'
  | 'sentence_prompt'
  | 'checking_sentence'
  | 'sentence_result'
  | 'done';

export type PracticeState = {
  words: PracticeWord[];
  phase: PracticePhase;
  wordIndex: number;
  completed: number;
  showDirection: 'ko_to_en' | 'en_to_ko';
  translationInput: string;
  translationCorrect: boolean;
  sentenceInput: string;
  sentenceResult: SentenceCheckResponse | null;
};

export type PracticeAction =
  | { type: 'SESSION_LOADED'; words: PracticeWord[] }
  | { type: 'SESSION_ERROR' }
  | { type: 'SET_TRANSLATION_INPUT'; text: string }
  | { type: 'TRANSLATION_CHECKED'; correct: boolean }
  | { type: 'GO_TO_SENTENCE' }
  | { type: 'SET_SENTENCE_INPUT'; text: string }
  | { type: 'SENTENCE_CHECKING' }
  | { type: 'SENTENCE_RESULT'; result: SentenceCheckResponse }
  | { type: 'SENTENCE_FAILED' }
  | { type: 'ADVANCE_WORD' }
  | { type: 'RESTART' };

export const initialPracticeState: PracticeState = {
  words: [],
  phase: 'loading',
  wordIndex: 0,
  completed: 0,
  showDirection: 'ko_to_en',
  translationInput: '',
  translationCorrect: false,
  sentenceInput: '',
  sentenceResult: null,
};

export function practiceReducer(state: PracticeState, action: PracticeAction): PracticeState {
  switch (action.type) {
    case 'SESSION_LOADED':
      if (action.words.length === 0) return { ...state, words: [], phase: 'done' };
      return {
        ...state,
        words: action.words,
        wordIndex: 0,
        completed: 0,
        phase: 'translation_prompt',
        showDirection: Math.random() < 0.5 ? 'ko_to_en' : 'en_to_ko',
        translationInput: '',
        sentenceInput: '',
        sentenceResult: null,
        translationCorrect: false,
      };

    case 'SESSION_ERROR':
      return { ...state, phase: 'done' };

    case 'SET_TRANSLATION_INPUT':
      return { ...state, translationInput: action.text };

    case 'TRANSLATION_CHECKED':
      return { ...state, phase: 'translation_result', translationCorrect: action.correct };

    case 'GO_TO_SENTENCE':
      return { ...state, phase: 'sentence_prompt', sentenceInput: '', sentenceResult: null };

    case 'SET_SENTENCE_INPUT':
      return { ...state, sentenceInput: action.text };

    case 'SENTENCE_CHECKING':
      return { ...state, phase: 'checking_sentence' };

    case 'SENTENCE_RESULT':
      return { ...state, phase: 'sentence_result', sentenceResult: action.result };

    case 'SENTENCE_FAILED':
      return { ...state, phase: 'sentence_prompt' };

    case 'ADVANCE_WORD': {
      const next = state.wordIndex + 1;
      if (next >= state.words.length) {
        return { ...state, completed: state.words.length, phase: 'done' };
      }
      return {
        ...state,
        wordIndex: next,
        completed: state.completed + 1,
        phase: 'translation_prompt',
        showDirection: Math.random() < 0.5 ? 'ko_to_en' : 'en_to_ko',
        translationInput: '',
        sentenceInput: '',
        sentenceResult: null,
        translationCorrect: false,
      };
    }

    case 'RESTART':
      return { ...initialPracticeState };

    default:
      return state;
  }
}
