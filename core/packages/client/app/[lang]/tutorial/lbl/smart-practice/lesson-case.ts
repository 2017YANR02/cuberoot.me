import { cubeMove, SOLVED_3X3 as solved } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { AllFaces, CubeData } from '@cuberoot/visualcube';
import { buildCompleteDemo, demoGoalReachedOnCube, type DemoContent, type DemoPhase } from '../complete-demo-state';
import { LBL_LESSON_STAGE_IDS, type LblLessonStageId } from '../lesson-runs';
import { practiceCenterAlignment } from '../practice-state';
import { smartPracticeCases, type SmartPracticeCase } from '../smart-practice-cases';
import { YELLOW_CROSS_DEMO_SETUPS, yellowCrossCaseForPattern } from '../yellow-cross-demo-state';

type Goal = (state: string) => boolean;
type CaseGuide = { alg: string; phases: DemoPhase[]; done: DemoContent['text']; reached: Goal; targetPiece?: string };
const topTurns = ['', 'U', 'U2', "U'"];
const rotations = ['', 'y', 'y2', "y'"];
const sides = [9, 18, 36, 45];
const topCorners = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11]];
const bottomCorners = [[29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
const middleEdges = [[23, 12], [21, 41], [50, 39], [48, 14]];
const topEdges = [[7, 19], [5, 10], [3, 37], [1, 46]];
const bottomEdges = [[28, 25], [32, 16], [30, 43], [34, 52]];
const allEdges = [...topEdges, ...middleEdges, ...bottomEdges].flat();
const allTopCorners = topCorners.flat();
const text = (zh: string, en: string) => ({ zh, en });
const join = (...algs: string[]) => algs.filter(Boolean).join(' ');
const norm = (alg: string) => normalizeWcaScramble(alg)!;
const moves = (alg: string) => alg.split(' ').filter(Boolean);
const apply = (state: string, alg: string) => moves(norm(alg)).reduce(cubeMove, state);
const home = (state: string, slot: readonly number[]) => slot.every(i => state[i] === solved[i]);
const key = (state: string, slot: readonly number[]) => slot.map(i => state[i]).sort().join('');
const yellowPattern = (state: string, slots: readonly number[]) => slots.map(i => state[i] === 'U' ? '1' : '0').join('');
const crossPattern = (state: string) => yellowCrossCaseForPattern(yellowPattern(state, [1, 3, 5, 7]));
const grayCount = (state: string) => [0, 2, 6, 8].filter(i => state[i] !== 'U').length;
const eyeCount = (state: string) => sides.filter(side => state[side] === state[side + 2]).length;
const isWall = (state: string, side: number) => state[side] === state[side + 1] && state[side] === state[side + 2];
const hasWall = (state: string) => sides.some(side => isWall(state, side));

function stageGoal(stage: LblLessonStageId): Goal {
  const cube = new CubeData(3);
  return state => {
    AllFaces.forEach((face, index) => {
      for (let sticker = 0; sticker < 9; sticker++) cube.faces[face][sticker] = state[index * 9 + sticker];
    });
    return demoGoalReachedOnCube(stage, cube);
  };
}

function lateCase(stage: LblLessonStageId, id: number, seeds: readonly string[]) {
  const complete = stageGoal(stage);
  let matches: Goal;
  let reached = complete;
  let done: DemoContent['text'] | undefined;
  switch (stage) {
    case 'yellow-cross':
      matches = state => crossPattern(state) === (['line', 'elbow', 'dot'] as const)[id];
      if (id === 2) {
        const keepF2L = stageGoal('middle');
        reached = state => keepF2L(state) && crossPattern(state) === 'line';
        done = text('两条黄色顶棱已连成直线。', 'Two yellow top edges now form a line.');
      }
      break;
    case 'yellow-face': {
      const signature = new Set(topTurns.map(turn => yellowPattern(apply(solved, join(seeds[0], turn)), allTopCorners)));
      matches = state => id < 2 ? signature.has(yellowPattern(state, allTopCorners)) : grayCount(state) === (id === 2 ? 2 : 4);
      if (id >= 2) {
        const keepCross = stageGoal('yellow-cross');
        reached = state => keepCross(state) && grayCount(state) === 3;
        done = text('已变成小鱼。', 'A Sune case is ready.');
      }
      break;
    }
    case 'corner-position':
      matches = state => id === 0 ? eyeCount(state) > 0 : eyeCount(state) === 0;
      if (id === 1) {
        const keepYellow = stageGoal('yellow-face');
        reached = state => keepYellow(state) && eyeCount(state) === 1;
        done = text('已造出一对眼。', 'A pair of headlights is ready.');
      }
      break;
    default:
      matches = state => {
        const cycle = [18, 9, 45, 36];
        const wall = cycle.findIndex(side => isWall(state, side));
        if (id === 2) return wall < 0;
        if (wall < 0) return false;
        const opposite = cycle[(wall + 2) % 4];
        const target = cycle[(wall + (id === 0 ? 1 : 3)) % 4];
        // The top corner colors act as centers before the final AUF is aligned.
        return state[opposite + 1] === state[target];
      };
      if (id === 2) {
        const keepCorners = stageGoal('corner-position');
        reached = state => keepCorners(state) && hasWall(state) && !complete(state);
        done = text('已造出一面墙。', 'A solid wall is ready.');
      }
  }
  return { matches, reached, done };
}

function earlyCase(stage: LblLessonStageId, id: SmartPracticeCase, before: string, alg: string) {
  const after = apply(before, alg);
  if (id === 'white-edge') {
    // The setup depends on the four white edges. Corners and the other edges are free.
    const white = allEdges.filter(i => before[i] === 'D');
    const matches: Goal = state => white.every(i => state[i] === 'D') &&
      bottomEdges.filter(slot => home(before, slot)).every(slot => home(state, slot)) &&
      topEdges.filter(slot => before[slot[0]] === 'D').every(slot => key(state, slot) === key(before, slot));
    const slot = bottomEdges.find(slot => !home(before, slot) && home(after, slot));
    if (!slot) throw new Error('Missing target white edge');
    return { matches, goal: () => stageGoal(stage), targetPiece: key(solved, slot),
      done: text('目标白棱已归位，侧色与中心对齐。', 'The white edge is in place and matches its side center.') };
  }
  const corners = stage === 'corners';
  const layer = corners ? bottomCorners : middleEdges;
  const upper = corners ? topCorners : topEdges;
  const eject = corners ? id === 1 : Number(id) >= 2;
  const slot = eject
    ? layer.find(slot => !home(before, slot) && upper.some(top => key(before, slot) === key(after, top)))
    : layer.find(slot => !home(before, slot) && home(after, slot));
  if (!slot) throw new Error(`Missing target piece for ${stage}/${id}`);
  const piece = eject ? key(before, slot) : key(solved, slot);
  const source = eject ? slot : upper.find(top => key(before, top) === piece)!;
  const matches: Goal = state => source.every(i => state[i] === before[i]);
  const keep = stageGoal(corners ? 'cross' : 'corners');
  const goal = (start: string): Goal => {
    const protectedSlots = layer.filter(slot => home(start, slot));
    return state => keep(state) && protectedSlots.every(slot => home(state, slot)) && (eject
      ? upper.some(top => key(state, top) === piece) : home(state, slot));
  };
  const done = eject ? corners ? text('目标白角已取到顶层。', 'The target white corner is now on top.')
    : text('目标中棱已取到顶层。', 'The target middle edge is now on top.')
    : corners ? text('目标白角已归位。', 'The target white corner is in place.')
      : text('目标中棱已归位。', 'The target middle edge is in place.');
  return { matches, goal, done, targetPiece: piece };
}

const caseCache = new Map<string, ReturnType<typeof createCase>>();

export function lessonCase(stage: LblLessonStageId, id: SmartPracticeCase) {
  const cacheKey = `${stage}/${id}`;
  const found = caseCache.get(cacheKey);
  if (found) return found;
  const created = createCase(stage, id);
  caseCache.set(cacheKey, created);
  return created;
}

function createCase(stage: LblLessonStageId, id: SmartPracticeCase) {
  const { example } = smartPracticeCases(stage).find(item => item.id === id)!;
  const rawSetup = example.setup ?? invertAlg(example.alg);
  const setup = norm(rawSetup);
  const previous = LBL_LESSON_STAGE_IDS[LBL_LESSON_STAGE_IDS.indexOf(stage) - 1];
  const prerequisite = id === 'white-edge' || !previous ? () => true : stageGoal(previous);
  if (stage === 'cross' || stage === 'corners' || stage === 'middle') {
    const pose = invertAlg(practiceCenterAlignment(rawSetup));
    const variants = rotations.flatMap(rotation => topTurns.map(auf => {
      const scramble = norm(join(rotation, setup, auf));
      const alg = join(invertAlg(auf), rotation, pose, example.alg);
      return { scramble, alg, ...earlyCase(stage, id, apply(solved, scramble), alg) };
    }));
    const find = (state: string) => prerequisite(state) && variants.find(variant => variant.matches(state));
    return {
      presets: [...new Set(variants.map(v => v.scramble))],
      matches: (state: string) => Boolean(find(state)),
      guide: (state: string): CaseGuide => {
        const variant = find(state);
        if (!variant) throw new Error('The cube does not match the selected lesson case');
        const reached = variant.goal(state);
        return { alg: variant.alg, phases: [], done: variant.done, reached, targetPiece: variant.targetPiece };
      },
    };
  }
  const seeds = stage === 'yellow-cross' ? YELLOW_CROSS_DEMO_SETUPS : [setup];
  const rule = lateCase(stage, Number(id), stage === 'yellow-face' ? [setup] : seeds);
  const complete = stageGoal(stage);
  const matches: Goal = state => prerequisite(state) && !complete(state) && rule.matches(state);
  return {
    presets: [...new Set(seeds.flatMap(seed => rotations.flatMap(rotation => topTurns.map(turn => norm(join(rotation, seed, turn))))))]
      .filter(scramble => matches(apply(solved, scramble))),
    matches,
    guide: (_state: string, opening?: string): CaseGuide => {
      const demo = buildCompleteDemo(stage, opening!, { livePractice: true });
      return { ...demo, reached: rule.reached, done: rule.done ?? demo.done };
    },
  };
}
