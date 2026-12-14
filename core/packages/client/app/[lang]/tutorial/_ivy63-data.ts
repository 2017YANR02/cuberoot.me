import { invertMoveString } from '@cuberoot/shared/alg-notation';
import type { Demo, Text } from './components/course-template/lesson';
import { printIvyReading, readIvyFinish } from './_ivy63-recognition';

export function practiceLink(setup: string, alg: string) {
  return `/sim?${new URLSearchParams({ puzzle: 'ivy', setup, alg, anchor: 'start' })}`;
}

export const IVY_63_VIDEOS = {
  blind: 'https://www.bilibili.com/video/BV1QDTv66ERq/',
  overview: 'https://www.bilibili.com/video/BV13bAFz5E3s/',
  speed: 'https://www.bilibili.com/video/BV17HMy6LEQc/',
};

// BV1QDTv66ERq, camera frame. The equivalent setups are derived from the
// reconstructions. Independent sticker observations live in the replay test.
type Reconstruction = {
  seconds: number;
  grip: Text;
  title: Text;
  note: Text;
  opening: string;
  finish: readonly string[];
};

const commonCycle = "L R' L' R";
export const IVY_63_EXAMPLES = ([
  {
    seconds: 5,
    grip: { zh: '橙顶白前', en: 'Orange up, white front' },
    title: { zh: '1. 底面已经拼好', en: '1. Start with a solved base' },
    opening: '',
    finish: ["L' R'", commonCycle],
    note: {
      zh: "底面不用动。顶色朝前、朝后，用 L' R' 对齐。前右两面随之完成，顶面中心却要去后面，接四步三心换。",
      en: "Keep the base. The top stickers face front and back. L' R' aligns them and completes front and right. The top center belongs at the back, so finish with a four-turn cycle.",
    },
  },
  {
    seconds: 15,
    grip: { zh: '黄顶绿前', en: 'Yellow up, green front' },
    title: { zh: '2. 先转上角，再做底', en: '2. Turn an upper corner before making the base' },
    opening: "L B'",
    finish: ["R L' R L'"],
    note: {
      zh: "B' 能直接做底，但会留下八步。先用 L 把左面中心送上去，再 B'。顶面中心与右后角同色，接两遍 R L'。",
      en: "B' alone leaves eight turns. Use L to bring the left center up first, then B'. The top center matches the back-right corner. Repeat R L' twice.",
    },
  },
  {
    seconds: 24,
    grip: { zh: '绿顶红前', en: 'Green up, red front' },
    title: { zh: '3. 换个开头，接回第 1 例', en: '3. Reach the same finish as in solve 1' },
    opening: "B D'",
    finish: ["L' R", commonCycle],
    note: {
      zh: "前面有底色中心，先 B 对好左后下角，再 D' 送中心下去。两个顶色朝前、朝右，做 L' R 就回到第 1 例的四步收尾。",
      en: "The base center is at the front. Orient the back corner with B before D' places the center. Top stickers face front and right. L' R leads to the four-turn finish in solve 1.",
    },
  },
  {
    seconds: 35,
    grip: { zh: '白顶蓝前', en: 'White up, blue front' },
    title: { zh: '4. 把中心送过两个位置', en: '4. Route one center through two positions' },
    opening: "R' B'",
    finish: ["L' R' L' R'"],
    note: {
      zh: "右前下角已对好，直接 D 会拆开它。R' 把右面中心绕到后面，再用尚未对好的左后下角做 B'，角和中心一起到底。",
      en: "D would disturb the aligned lower front-right corner. R' routes the right center to the back. B' then solves both the other lower corner and the center.",
    },
  },
  {
    seconds: 50,
    grip: { zh: '红顶黄前', en: 'Red up, yellow front' },
    title: { zh: '5. 顶面同色，改换侧面中心', en: '5. Spot the side cycle under a solved top' },
    opening: "B'",
    finish: ["L' R", "L R' L R L"],
    note: {
      zh: "后面的底色中心和角能一起转下去，直接 B'。顶色朝向与第 3 例相同，顶面中心却属于前面。L' R 后看前、后、左三心。",
      en: "B' brings the back center and corner down together. The top stickers point as in solve 3, but the top center belongs at the front. After L' R, cycle front, back and left.",
    },
  },
] satisfies Reconstruction[]).map(example => {
  const groups = [example.opening, ...example.finish].filter(Boolean);
  const alg = groups.join(' ');
  const setup = invertMoveString(alg);
  const reading = readIvyFinish([setup, example.opening].join(' '));
  return { ...example, groups, alg, setup, reading };
});

export const IVY_63_DEMO: Demo = {
  title: { zh: '五次蒙眼复原', en: 'Five blindfolded solves' },
  intro: { zh: '', en: '' },
  focus: {},
  setup: IVY_63_EXAMPLES[0].setup,
  phases: IVY_63_EXAMPLES.map(({ title, note, groups, setup, reading }, i) => ({
    title, moves: groups, setup: i === 0 ? undefined : setup,
    note: {
      zh: `做底后读作 ${printIvyReading(reading)}。${note.zh}`,
      en: `After the opening, read ${printIvyReading(reading)}. ${note.en}`,
    },
  })),
};

// Teaching alternatives composed by CubeRoot, all in the same camera grip.
export const IVY_ALTERNATIVES = {
  keepFront1: "L' B' R' B",
  direct2: "B' L' R' L' R' L' R' L' R'",
  keepFront4: "R' L B R B",
};

// With both upper corners twisted, two turns must correct each corner
// once. For four alternating turns each axis must go twice in the
// opposite direction. Derive the sticker readings from those two choices.
export const IVY_PAIR_FINISHES = [
  ["L'", "R'"], ["L'", 'R'], ['L', "R'"], ['L', 'R'],
].map(([left, right]) => {
  const bySide = [[left, right], [right, left]].map(([first, second]) => {
    const pair = first + ' ' + second;
    const reverse = invertMoveString(second + ' ' + first);
    return [pair, reverse + ' ' + reverse].map(alg => {
      const setup = invertMoveString(alg);
      return { alg, setup, reading: readIvyFinish(setup) };
    });
  });
  return { corners: bySide[0][0].reading.slice(0, 2), bySide };
});

// Each triple is the path of the pieces, not the order of the colors in a net.
// The inverse covers the other direction for the same three face positions.
export const IVY_CENTER_CYCLES = [
  ['URL', "L R L' R'"],
  ['UBL', commonCycle],
  ['URF', "L' R L R'"],
  ['UBF', "L' R' L R"],
  ['FBL', "L R' L R L"],
  ['RLF', "L R L R' L"],
  ['RBL', "R L R L' R"],
  ['RBF', "R L' R L R"],
  ['UBR', "L R' L' R' L R' L'"],
  ['UFL', "R L' R' L' R L' R'"],
].map(([cycle, alg]) => ({ cycle, alg, inverse: invertMoveString(alg) }));
