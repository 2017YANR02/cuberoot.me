import '@/app/globals.css';
import '@/app/[lang]/timer/timer.css';
import '@/app/[lang]/timer/_shell/shell.css';
import '@/app/[lang]/timer/_shell/timer-training-workspace.css';
import '@/app/[lang]/timer/_shell/timer-toolbar-spacing.css';
import { TimerMenuHighlights } from '@cuberoot/timer-ui';
import { createRoot } from 'react-dom/client';
import MobileEmbedBridge from '@/components/MobileEmbedBridge';
import TimerTrainingWorkspace from '@/app/[lang]/timer/_shell/TimerTrainingWorkspace';
import { TimerPracticeUrlProvider } from '@/lib/timer-practice-url-adapter';
import { TimerState, useTrainerStore } from '@/lib/trainer-store';
import type { AlgCase } from '@cuberoot/shared/alg';

const mix = new URLSearchParams(location.search).get('content') === 'mix';
localStorage.setItem('trainer:prefs', JSON.stringify({
  multiScramble: mix, showStageThumb: !mix, timing: false, showStats: true, showPrevCard: true,
}));

// Use the real history and progress counters without fetching an algorithm library.
const algorithm = "R U R' U' R' F R2 U' R' U' R U R' F'";
const cases = Array.from({ length: mix ? 493 : 472 }, (_, i): AlgCase => ({
  id: i + 1, name: 'Case' + i, subgroup: '',
  setup: "F R U' R' U R U R2 F' R U R U' R'", standard: algorithm, algs: [[{ alg: algorithm }]],
  sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' },
  ...(mix && { srcSet: i < 21 ? 'pll' : 'zbll' }),
}));
const store = useTrainerStore.getState();
if (mix) store.loadMixSession('3x3', ['pll', 'zbll'], cases);
else store.loadSession('3x3', 'zbll', cases, { defaultAll: true });

if (new URLSearchParams(location.search).has('timed')) {
  store.setTiming(true);
  const now = Date.now();
  store.startTimer(now - 1234);
  store.stopTimer(now);
  store.setTimerState(TimerState.NOT_RUNNING);
}

createRoot(document.getElementById('app')!).render(
  <TimerPracticeUrlProvider>
    <MobileEmbedBridge />
    <TimerMenuHighlights.Provider value><TimerTrainingWorkspace /></TimerMenuHighlights.Provider>
  </TimerPracticeUrlProvider>,
);
