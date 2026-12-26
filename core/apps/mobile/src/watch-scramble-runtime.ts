import { cubieToFacelet } from '@cuberoot/shared/cube-facelet';
import { smartCubeFixupState, parseHintableSmartCubeScramble } from '@cuberoot/shared/smart-cube/scramble-hint';
import { scramble444RandomMoves, scramble555, scramble666, scramble777 } from '@cuberoot/shared/timer/seeded/nxnxn';
import { generateTimerTrainerScramble, isTimerTrainerEvent } from '@cuberoot/shared/timer/trainer-scramble';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { correction, generate } from './generated/watch-tnoodle.cjs';

declare const __watchRandomUInt32: () => number;
const random = () => __watchRandomUInt32() / 0x100000000;
const wideMoves = new Map([
  ['444', scramble444RandomMoves], ['555', scramble555], ['666', scramble666], ['777', scramble777],
]);
let result: unknown = null;

// QuickJS exposes no console. TeaVM's logging runtime looks it up on first use.
if (!('console' in globalThis)) Object.assign(globalThis, { console: { info() {}, log() {}, warn() {}, error() {} } });
Object.assign(globalThis, { WatchScramble: {
  correction(from: string, target: string) {
    const state = smartCubeFixupState(from, target);
    if (!state) return '';
    const moves = correction(cubieToFacelet(state));
    return parseHintableSmartCubeScramble(moves) ? moves : '';
  },
  start(event = '333') {
    const bigCube = wideMoves.get(event);
    if (bigCube) {
      result = { scramble: bigCube(random), source: 'random-moves' };
    } else if (isTimerTrainerEvent(event) && event !== 'eg1' && event !== 'eg2') {
      const { scramble, caseId } = generateTimerTrainerScramble(event, { random });
      result = { scramble, caseId, facelets: smartCubeTargetFacelets(scramble), source: 'training' };
    } else {
      const three = event === '333' || event === 'cross';
      const scramble = generate(three ? '333' : event, __watchRandomUInt32(), __watchRandomUInt32());
      result = { scramble, source: 'tnoodle', ...(three
        && { facelets: smartCubeTargetFacelets(scramble) }) };
    }
  },
  result: () => JSON.stringify(result),
} });
