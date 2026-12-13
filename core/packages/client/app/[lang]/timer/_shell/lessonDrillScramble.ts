import { platformDrillCanStart, platformDrillScramble } from '@cuberoot/shared/platform-drill-state';
import { createTimerWorkerRpc, timerEventIdFromSelector, type EventId } from '@cuberoot/shared/timer';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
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
const stages: readonly EventId[] = ['cross', 'f2l', 'oll', 'pll', 'll', 'coll', 'zbll', 'cmll', 'lse'];

async function localCase(event: EventId, drill: string, signal: AbortSignal): Promise<string | undefined> {
  if (event === '222') {
    if (drill === 'cll' || drill === 'eg' || drill === 'eg1' || drill === 'eg2') {
      return nextCube222SpecialScramble(drill, signal);
    }
    if (drill === 'face' || drill === 'layer') return fromTimer(event, signal);
  }
  if (event === '333' || event === '333oh') {
    const stage = stages.find(item => item === drill);
    if (stage) return normalizeWcaScramble(await fromTimer(stage, signal)) ?? '';
  }
  if (event === '444' || event === '555' || event === '666' || event === '777') {
    if (drill === 'centers') return fromTimer(event, signal);
    if (drill === 'edges') return edges.request(event, signal, 60_000);
    if (drill === 'reduced') return fromTimer('333', signal);
  }
}

export async function generateLessonDrill(eventId: string, drill: string, signal: AbortSignal, issuedScramble?: string): Promise<string> {
  signal.throwIfAborted();
  if (issuedScramble && platformDrillCanStart(eventId, drill, issuedScramble)) return issuedScramble;
  const event = timerEventIdFromSelector(eventId);
  if (event && drill === 'full') return fromTimer(event, signal);
  for (let attempt = 0; event && attempt < 3; attempt++) {
    const scramble = await localCase(event, drill, signal).catch(() => undefined);
    signal.throwIfAborted();
    if (scramble === undefined) break;
    if (platformDrillCanStart(eventId, drill, scramble)) return scramble;
  }
  // Preserve the requested exercise even if the timer worker is unavailable.
  return platformDrillScramble(eventId, drill, Math.random);
}
