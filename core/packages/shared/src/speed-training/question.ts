import { invertMoveString } from '../alg_notation';

export type Copy = { zh: string; en: string };
export const copy = (zh: string, en: string): Copy => ({ zh, en });

export type Goal = 'cross' | 'half' | 'pair' | 'double' | 'triple' | 'f2l' | 'oll' | 'checkpoint';
export type SlotName = 'FR' | 'FL' | 'BR' | 'BL';
export type Step = { moves: string; label: Copy };
export type Choice = { label: Copy; why: Copy; moves?: string };
export type Question = {
  /** Immutable key for links, retries and classroom evidence. */
  id: string;
  title: Copy;
  angle?: 'left' | 'bottom' | 'backLeft' | 'backRight';
  teacherTitle?: Copy;
  /** A required slot means both pieces, except on a half goal, which asks for its edge. */
  slots?: SlotName[];
  turnPrompt?: Copy;
  setup: string;
  ask: Copy;
  hint: Copy;
  /** First entry is the reference choice. Only display order is shuffled. */
  answers: [Choice, Choice, Choice];
  steps: Step[];
  goal: Goal;
  /** Colour abbreviations accepted by the existing tutorial's piece focus. */
  focus?: { wings: string[]; corners?: string[] };
};

export const choice = (label: Copy | string, why: Copy, moves?: string): Choice => ({
  label: typeof label === 'string' ? copy(label, label) : label, why, moves,
});
export const turn = (moves: string, zh: string, en: string): Step => ({ moves, label: copy(zh, en) });
export const solution = (q: Pick<Question, 'steps'>) => q.steps.map(step => step.moves).join(' ');

// White down and green in front. The extra turns preserve the cross but scatter the
// surrounding pieces, so students cannot locate the target by looking for a solid face.
export const WHITE_DOWN = 'z2';
export const MIX = "R U R' U F' U' F L' U L U B U B'";
export function fromFinish(moves: string, finish = WHITE_DOWN) {
  return finish + ' ' + invertMoveString(moves);
}

export const GOALS: Record<Goal, Copy> = {
  cross: copy('做好底面十字，四条棱都要对准中心。', 'Finish the bottom cross. Match all four edges to the centres.'),
  half: copy('做好黄十字，还要保住左后的红蓝棱。', 'Solve the yellow cross and keep the red–blue edge at back left.'),
  pair: copy('做好十字，把亮着的棱和角一起送回家。', 'Complete the cross and send the highlighted pair home.'),
  double: copy('补上左前角，保住十字和左后那一对。', 'Add the front-left corner. Keep the cross and back-left pair solved.'),
  triple: copy('放好橙绿和红绿这两对，保住十字和左后的红蓝。', 'Insert orange–green and red–green. Keep the cross and the back-left pair solved.'),
  f2l: copy('还原前两层，留着顶层。', 'Complete the first two layers. The top can wait.'),
  oll: copy('顶面变成同一种颜色，前两层保持还原。', 'Make the top one colour and keep both lower layers solved.'),
  checkpoint: copy('复现这段比赛解法，拧到示范结束时的状态。', 'Reproduce this part of the solve. Match the final state of the demo.'),
};

export function turnGoal(q: Question) {
  return q.turnPrompt ?? GOALS[q.goal];
}
