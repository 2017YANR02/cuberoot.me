// Ported from packages/client-vite/src/stores/sessionStore.ts
'use client';

import { practiceStorage } from './services';
import { useEffect, useState } from 'react';
import { create, type StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PllCaseInstance } from './scramble-generator';
import { petReact } from './services';
import {
  keysToCases,
  shuffle,
  resultsToEvalResults,
  evalResultsToNewQueue,
  DEFAULT_ALLOWED_CROSS_COLORS,
  randomCrossColor,
  type RecognitionResult,
} from './pll-helpers';
import { RECOGNIZE_SETS, type RecognizeSet, type RecognizeSetId } from './recognize-sets';

export type GameState = 'paused' | 'playing' | 'evaluationDone';
export type TrainMode = 'recognition' | 'timer';

interface SessionState {
  gameState: GameState;
  trainMode: TrainMode;
  queue: PllCaseInstance[];
  results: RecognitionResult[];
  mistake: string;
  currentRecognitionStarted: string;
  allowedCrossColors: string[];
  /** null keeps the full set, including cases added in future updates. */
  selectedKeys: string[] | null;
  timerStartMs: number | null;
  timerElapsedMs: number;
}

interface SessionActions {
  setInitial: () => void;
  pausePlay: () => void;
  resumePlay: () => void;
  /** `answer` 是 case 的 DB 名(`Aa` / `OLL 27`),按钮和键盘输入都归一到它。 */
  submitAnswer: (answer: string) => 'correct' | 'wrong' | null;
  giveUpOnCase: () => void;
  restartEvaluation: () => void;
  startPersonalized: () => void;
  setAllowedCrossColors: (colors: string[]) => void;
  setTrainMode: (mode: TrainMode) => void;
  setSelectedKeys: (keys: string[]) => boolean;

  startTimer: () => void;
  stopTimer: () => number;
  nextTimerCase: () => void;

  currentCase: () => PllCaseInstance | null;
  totalCases: () => number;
}

const generateEvaluationQueue = (
  recog: RecognizeSet, allowedCrossColors: string[], selectedKeys: string[] | null,
): PllCaseInstance[] => {
  const keys = evaluationKeys(recog, selectedKeys);
  return keysToCases(keys, allowedCrossColors, recog.includeNoAuf, recog.turnOptions);
};

export const evaluationKeys = (recog: RecognizeSet, selectedKeys: string[] | null) =>
  shuffle([...availableKeys(recog, selectedKeys)]).slice(0, recog.roundLimit);

const availableKeys = (recog: RecognizeSet, selectedKeys: string[] | null): string[] => {
  const all = recog.allKeys();
  if (selectedKeys === null) return all;
  const selected = new Set(selectedKeys);
  const valid = all.filter((key) => selected.has(key));
  return valid.length > 0 ? valid : all;
};

const sessionState = (recog: RecognizeSet): StateCreator<SessionState & SessionActions> =>
    (set, get) => ({
      gameState: 'paused',
      trainMode: 'recognition',
      queue: [],
      results: [],
      mistake: '',
      currentRecognitionStarted: new Date().toISOString(),
      allowedCrossColors: [...DEFAULT_ALLOWED_CROSS_COLORS],
      selectedKeys: null,
      timerStartMs: null,
      timerElapsedMs: 0,

      currentCase: () => {
        const s = get();
        return s.gameState === 'playing' && s.queue.length > 0 ? s.queue[0] : null;
      },

      totalCases: () => {
        const s = get();
        return s.queue.length + s.results.length - (s.mistake === '' ? 0 : 1);
      },

      setInitial: () => {
        const s = get();
        if (s.mistake !== '') {
          set({
            mistake: '',
            queue: s.queue.slice(1),
          });
        }

        const updatedQueue = s.mistake !== '' ? s.queue.slice(1) : s.queue;
        if (updatedQueue.length === 0 && s.results.length === 0) {
          set({
            queue: generateEvaluationQueue(recog, s.allowedCrossColors, s.selectedKeys),
            gameState: 'paused',
          });
        } else {
          set({
            gameState: updatedQueue.length === 0 ? 'evaluationDone' : 'paused',
            queue: shuffle([...updatedQueue]),
          });
        }
      },

      pausePlay: () => {
        const s = get();
        if (s.gameState !== 'playing') return;
        if (s.mistake) {
          set({
            mistake: '',
            queue: s.queue.slice(1),
            gameState: s.queue.length <= 1 ? 'evaluationDone' : 'paused',
          });
        } else {
          set({
            queue: shuffle([...s.queue]),
            gameState: 'paused',
          });
        }
      },

      resumePlay: () => {
        const s = get();
        if (s.gameState !== 'paused') return;
        if (!s.queue.length) {
          if (s.results.length) set({ gameState: 'evaluationDone' });
          return;
        }
        set({
          gameState: 'playing',
          currentRecognitionStarted: new Date().toISOString(),
        });
      },

      submitAnswer: (answer: string) => {
        const s = get();
        if (s.gameState !== 'playing' || s.queue.length === 0) return null;
        const current = s.queue[0];

        // 答子组的集合(ZBLL / 1LLL)在这里把 case 名折成子组;其余集合 answerFor 就是原名。
        const isCorrect = (recog.answerFor?.(current.name) ?? current.name) === answer;

        if (!s.mistake) {
          const currentMistake = isCorrect ? '' : answer;
          const newResult: RecognitionResult = {
            pllCase: current,
            started: s.currentRecognitionStarted,
            finished: new Date().toISOString(),
            mistake: currentMistake,
          };
          set({
            results: [newResult, ...s.results],
            mistake: currentMistake,
          });
        }

        if (isCorrect) {
          const newQueue = s.queue.slice(1);
          set({
            mistake: '',
            queue: newQueue,
            gameState: newQueue.length === 0 ? 'evaluationDone' : 'playing',
            currentRecognitionStarted: new Date().toISOString(),
          });
        }

        petReact(isCorrect ? 'happy' : 'reactAnnoyed');
        return isCorrect ? 'correct' : 'wrong';
      },

      giveUpOnCase: () => {
        const s = get();
        if (s.gameState !== 'playing' || s.queue.length === 0 || s.mistake) return;
        const current = s.queue[0];
        const newResult: RecognitionResult = {
          pllCase: current,
          started: s.currentRecognitionStarted,
          finished: new Date().toISOString(),
          mistake: '-',
        };
        set({
          results: [newResult, ...s.results],
          mistake: '-',
        });
      },

      restartEvaluation: () => {
        set({
          queue: generateEvaluationQueue(recog, get().allowedCrossColors, get().selectedKeys),
          results: [],
          mistake: '',
          gameState: 'paused',
        });
      },

      startPersonalized: () => {
        const s = get();
        // Repeat the actual round, including its weak cases, without resampling the bank.
        if (!s.results.length) return;
        set({
          queue: evalResultsToNewQueue(
            resultsToEvalResults(s.results),
            s.allowedCrossColors,
            recog.turnOptions,
          ),
          results: [],
          mistake: '',
          gameState: 'paused',
        });
      },

      setAllowedCrossColors: (colors: string[]) => {
        const s = get();
        if (s.mistake !== '') {
          set({
            mistake: '',
            queue: s.queue.slice(1),
          });
        }
        const currentColors = s.allowedCrossColors;
        if (
          currentColors.length === colors.length &&
          currentColors.every((v, i) => v === colors[i])
        ) {
          return;
        }
        const updatedQueue = s.mistake !== '' ? s.queue.slice(1) : s.queue;
        set({
          allowedCrossColors: colors,
          queue: updatedQueue.map((c) => ({ ...c, crossColor: randomCrossColor(colors) })),
        });
      },

      setTrainMode: (mode: TrainMode) => {
        set({ trainMode: mode });
      },

      setSelectedKeys: (keys: string[]) => {
        const requested = new Set(keys);
        const all = recog.allKeys();
        const valid = all.filter((key) => requested.has(key));
        if (valid.length === 0) return false;
        const selectedKeys = valid.length === all.length ? null : valid;
        set({
          selectedKeys,
          queue: generateEvaluationQueue(recog, get().allowedCrossColors, selectedKeys),
          results: [],
          mistake: '',
          gameState: 'paused',
          timerStartMs: null,
          timerElapsedMs: 0,
        });
        return true;
      },

      startTimer: () => {
        set({
          timerStartMs: performance.now(),
          timerElapsedMs: 0,
        });
      },

      stopTimer: () => {
        const s = get();
        if (s.timerStartMs === null) return 0;
        const elapsed = performance.now() - s.timerStartMs;
        set({ timerStartMs: null, timerElapsedMs: elapsed });
        return elapsed;
      },

      nextTimerCase: () => {
        const s = get();
        if (s.queue.length <= 1) {
          set({
            gameState: 'evaluationDone',
            queue: [],
            timerStartMs: null,
          });
        } else {
          set({
            queue: s.queue.slice(1),
            currentRecognitionStarted: new Date().toISOString(),
            timerStartMs: null,
            timerElapsedMs: 0,
          });
        }
      },
    });

// A room owns its queue and results only until leave. Never hydrate or persist
// those assignments under the user's individual evaluation key.
export const createRoomSession = (recog: RecognizeSet) =>
  create<SessionState & SessionActions>()(sessionState(recog));

function createSessionStore(recog: RecognizeSet) {
  return create<SessionState & SessionActions>()(
  persist(
    sessionState(recog),
    {
      name: recog.storageKey,
      storage: createJSONStorage(() => practiceStorage),
      // Skip auto-hydration so SSR and first client render both see defaults
      // (no React hydration mismatch). Components call useSessionHydrated()
      // and gate render on it; the hook rehydrates from localStorage in effect.
      skipHydration: true,
      partialize: (state) => ({
        gameState: state.gameState,
        trainMode: state.trainMode,
        queue: state.queue,
        results: state.results,
        mistake: state.mistake,
        currentRecognitionStarted: state.currentRecognitionStarted,
        allowedCrossColors: state.allowedCrossColors,
        selectedKeys: state.selectedKeys,
      }),
    }
  )
  );
}

export type SessionStore = ReturnType<typeof createSessionStore>;

const createStores = () => Object.fromEntries(
  Object.entries(RECOGNIZE_SETS).map(([id, recog]) => [id, createSessionStore(recog)]),
) as Record<RecognizeSetId, SessionStore>;

let STORE_BY_SET = createStores();
export function resetRecognitionProfile() { STORE_BY_SET = createStores(); }

/** 路由段 → 该集合的 store。不认识的段落回 PLL,和 {@link recognizeSetFor} 一致。 */
export function sessionStoreFor(setId: string): SessionStore {
  return STORE_BY_SET[setId as RecognizeSetId] ?? STORE_BY_SET.pll;
}

export function useSessionHydrated(store: SessionStore = STORE_BY_SET.pll): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(false);
    store.persist.rehydrate();
    setHydrated(true);
  }, [store]);
  return hydrated;
}
