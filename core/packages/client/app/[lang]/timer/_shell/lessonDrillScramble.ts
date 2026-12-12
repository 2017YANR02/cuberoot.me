import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { TIMER_DRILL_AUFS, createTimerWorkerRpc, timerEventIdFromSelector, type EventId } from '@cuberoot/shared/timer';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { stepSolvedInFrame, type CubeStep } from '@cuberoot/shared/timer/reconstruct/steps';
import { createRandomScrambleClient } from '@cuberoot/timer-ui/random-scramble';
import { nextCube222SpecialScramble } from '@cuberoot/timer-ui/scramble/cube222-special';

const random = createRandomScrambleClient();
const edges = createTimerWorkerRpc<string, string>({
  createWorker: () => new Worker(new URL('./lessonDrillScramble.worker.ts', import.meta.url), { type: 'module' }),
  makeRequest: (id, event) => ({ id, event }),
  label: 'Lesson edge pairing',
});

async function fromTimer(event: EventId, signal: AbortSignal) {
  const result = await random.generate({ event, cnMode: 'none' }, signal);
  signal.throwIfAborted();
  if (!result.ok || !result.scramble) throw new Error(`Cannot generate lesson scramble for ${event}`);
  return result.scramble;
}

// A few historical formula cases change grip or disturb an earlier step.
// Check the actual starting stickers in the student's frame before showing one.
const stages = {
  cross: [null, 'cross'],
  f2l: ['cross', 'f2l'],
  oll: ['f2l', 'oll'],
  pll: ['oll', 'solved'],
  ll: ['f2l', 'solved'],
  coll: ['eoll', 'cpll'],
  zbll: ['eoll', 'solved'],
  cmll: ['sb', 'cmll'],
  lse: ['cmll', 'solved'],
} as const satisfies Partial<Record<EventId, [CubeStep | null, CubeStep]>>;

async function threeStage(stage: keyof typeof stages, signal: AbortSignal) {
  const [start, end] = stages[stage];
  for (let attempt = 0; attempt < 12; attempt++) {
    const scramble = await fromTimer(stage, signal);
    const state = smartCubeTargetFacelets(scramble);
    if (state && (!start || stepSolvedInFrame(start, state)) && !stepSolvedInFrame(end, state)) return scramble;
  }
  throw new Error(`Cannot find an unfinished ${stage} case`);
}

function pick(items: readonly string[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function lastTwoEdges(size: number) {
  // Offset a slice, flip FR, then restore the slice. Only FL and FR are
  // unpaired. Outer turns move them around without splitting any more edges.
  const depth = size >= 6 && Math.random() < 0.5 ? '3' : '';
  const slice = depth + pick(['Uw', 'Dw']);
  const outer = () => [pick(['R', "R'", 'R2']), pick(TIMER_DRILL_AUFS), pick(['F', "F'", 'F2'])];
  return [...outer(), slice + "'", "R U R' F R' F' R", slice, ...outer()].filter(Boolean).join(' ');
}

// Pure UF flip / UF-UB swap. Write each inner slice as wide + inverse outer
// so both the timer and the student can use unambiguous WCA wide notation.
const flip = "Rw2 R2 B2 U2 Lw L' U2 Rw' R U2 Rw R' U2 F2 Rw R' F2 Lw' L B2 Rw2 R2";
const swap = 'U2 Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2';

export async function generateLessonDrill(eventId: string, drill: string, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  const event = timerEventIdFromSelector(eventId);
  if (event && drill === 'full') return fromTimer(event, signal);
  if (event === '222') {
    if (drill === 'cll' || drill === 'eg' || drill === 'eg1' || drill === 'eg2') {
      return nextCube222SpecialScramble(drill, signal);
    }
    if (drill === 'face' || drill === 'layer') {
      for (let attempt = 0; attempt < 12; attempt++) {
        const scramble = await fromTimer(event, signal);
        if (Object.values(applyScramble(2, scramble)).every(face => new Set(face).size > 1)) return scramble;
      }
      throw new Error('Cannot find a 2x2 case without a completed face');
    }
  }
  if ((event === '333' || event === '333oh') && Object.hasOwn(stages, drill)) {
    return threeStage(drill as keyof typeof stages, signal);
  }
  if (event === '444' || event === '555' || event === '666' || event === '777') {
    if (drill === 'centers') return fromTimer(event, signal);
    if (drill === 'edges') return edges.request(event, signal, 60_000);
    if (drill === 'last-two-edges') return lastTwoEdges(Number(event[0]));
    if (drill === 'reduced') return fromTimer('333', signal);
    if (event === '444' && (drill === 'oll-parity' || drill === 'pll-parity')) {
      const i = Math.floor(Math.random() * 4);
      return [TIMER_DRILL_AUFS[i], drill === 'oll-parity' ? flip : swap, TIMER_DRILL_AUFS[(4 - i) % 4]]
        .filter(Boolean).join(' ');
    }
  }
  throw new Error(`Unsupported lesson drill: ${eventId}/${drill}`);
}
