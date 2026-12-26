import { PLATFORM_COURSE_EVENT_IDS, type PlatformSkillProfile, type PlatformSkillStatus } from '@cuberoot/shared/platform';
import type { CourseTopic } from './platform-course-catalog';
import type { PlatformLocaleText } from './platform-types';

export const platformSkillEvents: ReadonlySet<string> = new Set(PLATFORM_COURSE_EVENT_IDS);
export const skillStatuses = {
  unknown: { zh: '未标记', en: 'Not rated' },
  unlearned: { zh: '还不会', en: 'Not yet' },
  learning: { zh: '学习中', en: 'Learning' },
  mastered: { zh: '已掌握', en: 'Mastered' },
  fluent: { zh: '熟练', en: 'Fluent' },
} satisfies Record<PlatformSkillStatus | 'unknown', PlatformLocaleText>;

export interface SkillDefinition extends PlatformLocaleText {
  id: string;
  topic: CourseTopic;
  level: 'beginner' | 'intermediate' | 'advanced';
  requires: readonly string[];
  methods?: readonly string[];
}

export function knows(status?: PlatformSkillStatus) {
  return status === 'mastered' || status === 'fluent';
}

function skill(id: string, zh: string, en: string, requires = 'solve', methods?: string[]): SkillDefinition {
  return { id, zh, en, requires: requires ? requires.split(' ') : [], methods,
    topic: 'practice', level: !requires ? 'beginner' : requires === 'solve' ? 'intermediate' : 'advanced' };
}

const first: SkillDefinition = { id: 'solve', zh: '独立复原', en: 'Solve without help', topic: 'beginner', level: 'beginner', requires: [] };
const theory: SkillDefinition = { ...skill('theory', '理论知识', 'Theory'), topic: 'theory' };
const practice: SkillDefinition = { ...skill('practice', '整拧提速', 'Full solve practice'), topic: 'speed' };
const cfop = ['lbl', 'cfop', 'cfop-full'];
const lastLayer = [...cfop, 'zz'];
const three = [
  skill('cross', '底面十字', 'Bottom cross', 'solve', cfop),
  skill('cross-plan', '十字规划', 'Cross planning', 'cross', cfop),
  skill('f2l', '基础 F2L', 'Basic F2L', 'solve', lastLayer),
  skill('advanced-f2l', '高级 F2L', 'Advanced F2L', 'f2l', lastLayer),
  skill('lookahead', 'F2L 预判', 'F2L lookahead', 'f2l', lastLayer),
  skill('xcross', '拓展十字', 'Xcross', 'cross f2l', cfop),
  skill('two-oll', '两步 OLL', 'Two-look OLL', 'solve', lastLayer),
  skill('two-pll', '两步 PLL', 'Two-look PLL', 'solve', lastLayer),
  skill('oll', '完整 OLL', 'Full OLL', 'two-oll', lastLayer),
  skill('pll', '完整 PLL', 'Full PLL', 'two-pll', lastLayer),
  skill('oll-recognition', 'OLL 识别', 'OLL recognition', 'oll', lastLayer),
  skill('pll-recognition', 'PLL 两面识别', 'Two-sided PLL recognition', 'pll', lastLayer),
  skill('coll', 'COLL', 'COLL', 'pll', lastLayer),
  skill('zbll', 'ZBLL', 'ZBLL', 'pll oll', lastLayer),
  skill('blocks', '左桥与右桥', 'First and second blocks', 'solve', ['roux']),
  skill('cmll', 'CMLL', 'CMLL', 'blocks', ['roux']),
  skill('lse', 'LSE', 'LSE', 'blocks', ['roux']),
  skill('eo', '棱块色向', 'Edge orientation', 'solve', ['zz']),
  skill('eoline', 'EOLine', 'EOLine', 'eo', ['zz']),
];
// Keep stable skill IDs: both saved profiles and course tags use them.
// Method selection narrows the applicable skills; knowing a method name alone
// does not imply the learner has mastered every step.
const fourAndUp = ['444', '555', '666', '777'];
function bigCube(event: string): SkillDefinition[] {
  const four = event === '444';
  const five = event === '555';
  const even = four || event === '666';
  const yau = five ? ['yau', 'yau5'] : ['yau'];
  const crossFirst = [...yau, 'hoya'];
  return [
    skill('centers', '中心块', 'Centers', ''),
    skill('pairing', '棱块配对', 'Edge pairing', ''),
    skill('reduction', '降阶法', 'Reduction', 'centers pairing', ['reduction']),
    skill('yau', '邱法（Yau）', 'Yau', 'centers pairing', yau),
    skill('l2c', '最后两中心（L2C）', 'Last two centers (L2C)', 'centers'),
    ...(!four ? [
      skill('center-bars', '中心条构筑', 'Center bars', 'centers'),
      skill('freeslice', '自由切片合棱（Freeslice）', 'Freeslice edge pairing', 'pairing'),
      skill('l4e', '最后四棱（L4E）', 'Last four edges (L4E)', 'pairing'),
      skill('l2e', '最后两棱（L2E）', 'Last two edges (L2E)', 'pairing'),
    ] : []),
    skill('first-centers', '前两中心（F2C）', 'First two opposite centers (F2C)', '', ['reduction', ...yau]),
    skill('cross-edges', '底十字前三棱', 'First three cross edges', 'first-centers', yau),
    skill('l4c', '最后四中心（L4C）', 'Last four centers (L4C)', 'centers', yau),
    ...(four || five ? [
      skill('hoya', '霍亚法（Hoya）', 'Hoya', 'centers pairing', ['hoya']),
      skill('hoya-centers', '霍亚法前四中心', 'Hoya first four centers', 'centers', ['hoya']),
      skill('hoya-cross', '霍亚法底十字', 'Hoya cross', 'hoya-centers', ['hoya']),
    ] : []),
    ...(four ? [
      skill('half-centers', '半中心（Half Centers）', 'Half centers', 'centers', yau),
      skill('pair-323', '3-2-3 合棱', '3-2-3 edge pairing', 'pairing', crossFirst),
    ] : []),
    ...(five ? [skill('yau5', 'Yau5 提前完成两组 F2L', 'Yau5 early F2L pairs', 'centers pairing', ['yau5'])] : []),
    ...(!four && !five ? [
      skill('obliques', '斜心配对', 'Oblique center pairing', 'centers'),
      skill('wing-orbits', '内外翼棱分组', 'Inner and outer wing orbits', 'pairing'),
    ] : []),
    ...(even ? [
      skill('parity', '奇偶特殊情况（Parity）', 'Parity', 'pairing'),
      skill('oll-parity', '翻棱特（OLL Parity）', 'OLL parity', 'pairing'),
      skill('pll-parity', '换棱特（PLL Parity）', 'PLL parity', 'pairing'),
    ] : [
      skill('xt-centers', '角心块与棱心块（X / T）', 'X-centers and T-centers', 'centers'),
      skill('midges', '中棱与翼棱配对', 'Midge and wing pairing', 'pairing'),
      skill('edge-parity', '合棱奇偶（L2E Parity）', 'L2E parity', 'pairing'),
    ]),
  ];
}

const blindBasics = [
  skill('memo', '编码与记忆', 'Memo', ''),
  skill('buffer', '缓冲块与循环追踪', 'Buffers and cycle tracing', ''),
  skill('speffz', 'Speffz 编码', 'Speffz lettering', ''),
  skill('chichu', '彳亍编码', 'Chichu lettering', ''),
  skill('letter-pairs', '字母对图像', 'Letter pair images', 'memo'),
  skill('cycle-break', '小循环处理', 'Cycle breaks', 'buffer'),
  skill('execution', '盲拧执行', 'Blindfolded execution', ''),
  skill('commutators', '换位子', 'Commutators', 'execution'),
  skill('parity', '奇偶处理', 'Parity handling', 'execution'),
];
const threeBlind = [
  ...blindBasics,
  skill('op-corners', 'Old Pochmann 角块', 'Old Pochmann corners', '', ['op', 'm2-op']),
  skill('op-edges', 'Old Pochmann 棱块', 'Old Pochmann edges', '', ['op']),
  skill('m2', 'M2 棱块', 'M2 edges', '', ['m2-op']),
  skill('m2-special', 'M2 特殊编码', 'M2 special targets', 'm2', ['m2-op']),
  skill('orozco', '奥罗斯科法（Orozco）', 'Orozco', 'commutators', ['orozco']),
  skill('corner-3style', '角块三循环（3-Style）', 'Corner 3-Style', 'commutators', ['3style']),
  skill('edge-3style', '棱块三循环（3-Style）', 'Edge 3-Style', 'commutators', ['3style']),
  skill('flips-twists', '翻棱与翻角', 'Edge flips and corner twists', 'execution'),
  skill('floating', '浮动缓冲', 'Floating buffers', 'commutators', ['3style']),
];
function bigBlind(five: boolean) {
  const classic = five ? ['u2-r2-m2-op'] : ['u2-r2-op'];
  return [
    ...blindBasics,
    skill('x-centers', '角心块编码（X-Centers）', 'X-center memo', ''),
    ...(five ? [
      skill('t-centers', '棱心块编码（T-Centers）', 'T-center memo', ''),
      skill('midges', '中棱编码（Midges）', 'Midge memo', ''),
      skill('m2', 'M2 中棱', 'M2 midges', 'midges', classic),
      skill('midge-3style', '中棱三循环', 'Midge 3-Style', 'commutators midges', ['3style']),
      skill('t-3style', '棱心块三循环', 'T-center 3-Style', 'commutators t-centers', ['3style']),
    ] : []),
    skill('wings', '翼棱编码（Wings）', 'Wing memo', ''),
    skill('u2', 'U2 中心块', 'U2 centers', 'x-centers', classic),
    skill('r2', 'r2 翼棱', 'r2 wings', 'wings', classic),
    skill('op-corners', 'Old Pochmann 角块', 'Old Pochmann corners', '', classic),
    skill('x-3style', '角心块三循环', 'X-center 3-Style', 'commutators x-centers', ['3style']),
    skill('wing-3style', '翼棱三循环', 'Wing 3-Style', 'commutators wings', ['3style']),
    skill('corner-3style', '角块三循环', 'Corner 3-Style', 'commutators', ['3style']),
  ];
}

const vFirst = ['lbl', 'intuitive-l4e', 'l4e'];
const topFirst = ['keyhole', 'one-flip', 'oka', 'wo'];
const simul = ['7-simul', '7-simul-flip'];
const vandenbergh = ['vandenbergh'];
const lin = ['lin'];
const specific: Record<string, SkillDefinition[]> = {
  '333': three,
  '333oh': [
    skill('oh-turns', '单手指法', 'One-handed finger tricks'),
    skill('oh-regrips', '换手与转体', 'OH regrips and rotations', 'oh-turns'),
    skill('oh-table', '桌面辅助（Table Abuse）', 'Table abuse', 'oh-turns'),
    skill('oh-f2l', '单手 F2L', 'One-handed F2L', 'oh-turns', lastLayer),
    skill('oh-pll', '单手 PLL', 'One-handed PLL', 'oh-turns', lastLayer),
    ...three,
  ],
  '222': [
    skill('layer', '第一层', 'First layer', ''),
    skill('ortega', '面先法（Ortega）', 'Ortega', 'solve', ['ortega']),
    skill('ortega-oll', '面先法 OLL', 'Ortega OLL', 'solve', ['ortega']),
    skill('ortega-pbl', '双层排列（PBL）', 'Ortega PBL', 'ortega-oll', ['ortega']),
    skill('cll', 'CLL', 'CLL', 'layer', ['cll', 'eg']),
    skill('eg', 'EG', 'EG', 'cll', ['eg']),
    skill('eg1', 'EG-1', 'EG-1', 'cll', ['eg']),
    skill('eg2', 'EG-2', 'EG-2', 'cll', ['eg']),
  ],
  '333fm': [
    skill('blocks', '筑砖（Blockbuilding）', 'Blockbuilding'),
    skill('eo', '棱块色向（EO）', 'Edge orientation (EO)'),
    skill('niss', '正逆打乱切换（NISS）', 'Normal-inverse scramble switch (NISS)'),
    skill('skeleton', '骨架（Skeleton）', 'Skeleton'),
    skill('insertion', '插入（Insertion）', 'Insertions', 'blocks'),
    skill('corner-insertion', '角块插入', 'Corner insertions', 'insertion'),
    skill('edge-insertion', '棱块插入', 'Edge insertions', 'insertion'),
    skill('dr', '多米诺降群（DR）', 'Domino reduction (DR)', 'eo', ['dr', 'dr-htr']),
    skill('dr-trigger', 'DR 触发器', 'DR triggers', 'eo', ['dr', 'dr-htr']),
    skill('htr', '半圈转动降群（HTR）', 'Half turn reduction (HTR)', 'dr', ['dr-htr']),
  ],
  '333bf': [...threeBlind, skill('audio', '读码记忆', 'Audio memo', 'memo')],
  '444bf': bigBlind(false),
  '555bf': bigBlind(true),
  '333mbf': [
    ...threeBlind,
    skill('loci', '定桩记忆法', 'Method of loci', ''),
    skill('palaces', '记忆宫殿', 'Memory palaces', 'loci'),
    skill('review', '分组复习', 'Grouped memo review', 'memo'),
    skill('order', '记忆与执行顺序', 'Memo and execution order', 'memo execution'),
  ],
  '333mbo': blindBasics,
  minx: [
    skill('star', '底面五角星（Star）', 'First star', ''),
    skill('f2l', '前两层（F2L）', 'First two layers (F2L)', ''),
    skill('s2l', '第二个两层（S2L）', 'Second two layers (S2L)'),
    skill('westlund', 'Westlund 逐面构筑', 'Westlund S2L', 'f2l', ['westlund']),
    skill('balint', 'Bálint 块构筑', 'Bálint blocks', 'f2l', ['balint']),
    skill('last-layer', '顶层', 'Last layer'),
    skill('eo', '棱块朝向（EO）', 'Edge orientation (EO)'),
    skill('co', '角块朝向（CO）', 'Corner orientation (CO)'),
    skill('cp', '角块排列（CP）', 'Corner permutation (CP)'),
    skill('ep', '棱块排列（EP）', 'Edge permutation (EP)'),
    skill('oll', '完整 OLL', 'Full OLL', 'eo co'),
    skill('pll', '完整 PLL', 'Full PLL', 'cp ep'),
  ],
  pyram: [
    skill('first-layer', '第一层', 'First layer', '', ['lbl']),
    skill('tips', '小角处理', 'Tips'),
    skill('v-first', 'V 先（V-First）', 'V-First', '', vFirst),
    skill('l3e', '最后三棱（L3E）', 'Last three edges (L3E)', 'solve', ['lbl', ...topFirst]),
    skill('l4e', '最后四棱（L4E）', 'Last four edges (L4E)', 'solve', ['intuitive-l4e', 'l4e']),
    skill('intuitive-l4e', '直观 L4E', 'Intuitive L4E', 'v-first', ['intuitive-l4e', 'l4e']),
    skill('alg-l4e', '公式 L4E', 'Algorithmic L4E', 'v-first', ['l4e']),
    skill('top-first', '角先（Top-First）', 'Top-First', '', topFirst),
    skill('keyhole', 'Keyhole', 'Keyhole', 'top-first', ['keyhole']),
    skill('one-flip', '1-Flip', '1-Flip', 'top-first', ['one-flip']),
    skill('oka', '奥卡法（Oka）', 'Oka', 'top-first', ['oka']),
    skill('wo', 'WO（Wedel-Odder）', 'WO (Wedel–Odder)', 'top-first', ['wo']),
  ],
  skewb: [
    skill('face', '第一面', 'First face', ''),
    skill('centers', '中心块', 'Centers', ''),
    skill('sarah', 'Sarah 法', 'Sarah’s method'),
    skill('sledge', 'Sledgehammer', 'Sledgehammer', ''),
    skill('hedge', 'Hedgeslammer', 'Hedgeslammer', ''),
    skill('u-center', '顶面中心块', 'U center', 'face', ['sarah-beginner']),
    skill('l4c', '最后四中心（L4C）', 'Last four centers (L4C)', 'centers', ['sarah-beginner', 'sarah-intermediate']),
    skill('corners-u', '剩余角块与顶面中心块', 'Remaining corners and U center', 'face', ['sarah-intermediate']),
    skill('l2l', '末两层（L2L）', 'Last two layers (L2L)', 'face', ['sarah-advanced']),
    skill('ns', 'NS 公式', 'NS algorithms', 'l2l', ['sarah-advanced']),
  ],
  clock: [
    skill('pins', '拨针与转盘', 'Pins and dials', ''),
    skill('reading', '读盘', 'Dial recognition', ''),
    skill('cross', '十字对齐', 'Cross alignment', ''),
    skill('corners', '四角对齐', 'Corner alignment', ''),
    skill('flip', '翻面衔接', 'Flip transitions', 'pins', ['flip', '7-simul-flip']),
    skill('no-flip', '不翻面', 'No-flip', 'reading', ['sheerin', '7-simul']),
    skill('memo', '背面记忆', 'Back-side memo', 'reading', ['sheerin', ...simul]),
    skill('simul', '双轮同时转动（Simul）', 'Simultaneous turns', 'pins', ['sheerin', ...simul]),
    skill('sheerin', 'Sheerin 记忆与执行', 'Sheerin memo and execution', 'reading pins', ['sheerin']),
    skill('7-simul', '7-Simul 不翻面', '7-Simul no-flip', 'simul', ['7-simul']),
    skill('7-simul-flip', '7-Simul 翻面', '7-Simul Flip', 'simul flip', ['7-simul-flip']),
  ],
  sq1: [
    skill('shape', '复形', 'Cube shape (CS)', ''),
    skill('co', '角块朝向（CO）', 'Corner orientation (CO)', 'solve', vandenbergh),
    skill('eo', '棱块朝向（EO）', 'Edge orientation (EO)', 'solve', vandenbergh),
    skill('cp', '角块排列（CP）', 'Corner permutation (CP)', 'solve', vandenbergh),
    skill('ep', '棱块排列（EP）', 'Edge permutation (EP)', 'solve', vandenbergh),
    skill('csp', '复形奇偶（CSP）', 'Cubeshape parity (CSP)', 'shape'),
    skill('obl', '双层色向（OBL）', 'Orientation of both layers (OBL)', 'co eo', vandenbergh),
    skill('pbl', '双层排列（PBL）', 'Permutation of both layers (PBL)', 'cp ep', vandenbergh),
    skill('parity', '奇偶处理', 'Parity handling', 'shape'),
    skill('blocks', '底层双块构筑', 'Two bottom-layer blocks', 'shape', lin),
    skill('cp-df', '角块排列与底前棱（CP + DF）', 'CP + DF', 'blocks', lin),
    skill('epll', '顶层棱块排列（EPLL）', 'EPLL', 'blocks', lin),
    skill('pll-plus-one', 'PLL + 1', 'PLL + 1', 'blocks csp', lin),
  ],
  '15p': [skill('rows', '行列复原', 'Rows and columns', ''), skill('planning', '路线规划', 'Move planning')],
  fto: [
    skill('centers', '中心块', 'Centers', ''),
    skill('edges', '棱块', 'Edges'),
    skill('corners', '角块', 'Corners'),
    skill('f2t', '前两组角块（F2T）', 'First two triples (F2T)', ''),
    skill('side-centers', '侧中心', 'Side centers', 'centers'),
    skill('pf', '配对成形（PF）', 'Pair formation (PF)', 'f2t', ['bencisco']),
    skill('tl', '顶层（TL）', 'Top layer (TL)', 'pf', ['bencisco']),
    skill('lt', '最后三角（LT）', 'Last triangles (LT)', 'tl', ['bencisco']),
    skill('tcp', '中心块与角块排列（TCP）', 'Triangle and corner permutation (TCP)', 'pf', ['bencisco']),
    skill('1l3t', '一步最后三角（1L3T）', 'One-look last three triples (1L3T)', 'f2t', ['bencisco']),
    skill('f2l', '前两层（F2L）', 'First two layers (F2L)', 'f2t', ['nautilus']),
    skill('last-layer', '末层三角块与角块', 'Last-layer triangles and corners', 'f2l', ['nautilus']),
  ],
};
for (const event of fourAndUp) specific[event] = bigCube(event);
specific['8p'] = specific['15p']!;
const fallback = [skill('turns', '基本操作', 'Basic moves', ''), skill('recognition', '状态识别', 'Recognition'),
  skill('efficiency', '步骤优化', 'Move efficiency', 'turns')];

export function skillDefinitions(eventId: string): readonly SkillDefinition[] {
  if (!platformSkillEvents.has(eventId)) return [];
  const skills = specific[eventId] ?? fallback;
  if (eventId === '333mbf') return [{ ...first, zh: '独立完成多盲', en: 'Complete a multi-blind attempt' }, ...skills,
    { ...practice, zh: '整组计时练习', en: 'Timed multi-blind practice' }, theory];
  if (eventId === '333fm') return [{ ...first, zh: '独立写出解法', en: 'Write a solution' }, ...skills, theory];
  return [first, ...skills, ...(['333', '222', 'sq1'].includes(eventId) ? [skill('finger-tricks', '指法', 'Finger tricks')] : []), practice, theory];
}

const threeMethods = [
  { id: 'lbl', zh: '层先法', en: 'Layer by layer', includes: ['solve'] },
  { id: 'cfop', zh: '简化 CFOP', en: 'Two-look CFOP', includes: ['solve', 'cross', 'f2l', 'two-oll', 'two-pll'] },
  { id: 'cfop-full', zh: '完整 CFOP', en: 'Full CFOP', includes: ['solve', 'cross', 'f2l', 'two-oll', 'two-pll', 'oll', 'pll'] },
  { id: 'roux', zh: '桥式', en: 'Roux', includes: ['solve', 'blocks'] },
  { id: 'zz', zh: 'ZZ', en: 'ZZ', includes: ['solve', 'eo'] },
  { id: 'other', zh: '其他方法', en: 'Other', includes: ['solve'] },
];

type SolvingMethod = PlatformLocaleText & { id: string; includes?: readonly string[]; detail?: PlatformLocaleText };
const method = (id: string, zh: string, en: string, detailZh: string, detailEn: string): SolvingMethod =>
  ({ id, zh, en, detail: { zh: detailZh, en: detailEn } });

const reduction = method('reduction', '降阶法（Redux）', 'Reduction (Redux)',
  '先完成六面中心，再配对全部棱，最后按三阶复原。', 'Solve all six centers, pair the edges, then finish as a 3×3.');
const yau = method('yau', '邱法（Yau）', 'Yau',
  '先做相对的两面中心和三条底十字棱，再完成其余中心和底十字。', 'Solve opposite centers and three cross edges before finishing the remaining centers and cross.');
const hoya = method('hoya', '霍亚法（Hoya）', 'Hoya',
  '先完成四面中心，利用未完成的两面中心配好底十字棱。', 'Solve four centers, using the remaining two faces to pair the cross edges.');
const threeStyle = method('3style', '三循环法（3-Style）', '3-Style',
  '用换位子让缓冲块和两个目标块做三循环。', 'Cycle the buffer and two targets with a commutator.');
const blindMethods = [
  method('op', 'Old Pochmann（OP）', 'Old Pochmann (OP)',
    '角块和棱块都用借位、交换和归位逐个处理。', 'Use a setup, swap and undo sequence for each corner and edge target.'),
  method('m2-op', 'M2 / OP', 'M2 / OP',
    '棱块用 M2，角块用 Old Pochmann。', 'Use M2 for edges and Old Pochmann for corners.'),
  method('orozco', '奥罗斯科法（Orozco）', 'Orozco',
    '借助一个固定的辅助块，依次处理两个目标。', 'Use a fixed helper piece to handle two targets in succession.'),
  threeStyle,
];
const bigMethods = [reduction, yau];
const methodsByEvent: Record<string, readonly SolvingMethod[]> = {
  fto: [
    method('bencisco', 'Bencisco 法', 'Bencisco',
      '先配好前两组角块，完成侧中心和第三组，最后处理剩余三组。', 'Build the first two triples, finish the side centers and third triple, then solve the last three triples.'),
    method('nautilus', 'Nautilus 法', 'Nautilus',
      '先完成前两层，再处理末层的三角块和角块。', 'Complete the first two layers, then solve the last-layer triangles and corners.'),
  ],
  '333': threeMethods,
  '333oh': threeMethods,
  '222': [
    method('lbl', '层先法', 'Layer by layer', '先复原一层，再处理顶层。', 'Solve a full layer before the last layer.'),
    method('ortega', '面先法（Ortega）', 'Ortega', '先完成一面，再做 OLL 和双层排列。', 'Make one face, then solve OLL and PBL.'),
    method('cll', 'CLL', 'CLL', '先完成一层，再用一步公式解决顶层。', 'Solve a layer, then finish the last layer in one algorithm.'),
    method('eg', 'EG', 'EG', '根据第一面的角块排列选择 CLL、EG-1 或 EG-2。', 'Choose CLL, EG-1 or EG-2 from the permutation of the first face.'),
  ],
  '444': [yau, reduction, hoya],
  '555': [reduction, yau, method('yau5', 'Yau5', 'Yau5',
    '在完成所有合棱之前，先完成两组 F2L。', 'Solve two F2L pairs before finishing edge pairing.'), hoya],
  '666': bigMethods,
  '777': bigMethods,
  '333bf': blindMethods,
  '333mbf': blindMethods,
  '444bf': [method('u2-r2-op', 'U2 / r2 / OP', 'U2 / r2 / OP',
    '中心块用 U2，翼棱用 r2，角块用 Old Pochmann。', 'Use U2 for centers, r2 for wings and Old Pochmann for corners.'), threeStyle],
  '555bf': [method('u2-r2-m2-op', 'U2 / r2 / M2 / OP', 'U2 / r2 / M2 / OP',
    '中心块用 U2，翼棱用 r2，中棱用 M2，角块用 Old Pochmann。', 'Use U2 for centers, r2 for wings, M2 for midges and Old Pochmann for corners.'), threeStyle],
  '333fm': [
    method('blocks', '筑砖与插入', 'Blockbuilding and insertions',
      '构筑骨架，寻找能抵消步数的插入位置。', 'Build a skeleton and look for cancellations along it when inserting.'),
    method('dr', '多米诺降群（DR）', 'Domino reduction (DR)',
      '先处理棱块色向，再降到多米诺子群。', 'Orient the edges before reducing to the domino subgroup.'),
    method('dr-htr', 'DR + HTR', 'DR + HTR',
      '完成 DR 后继续降群，使剩余状态只用半圈转动就能复原。', 'After DR, reduce further to a state solvable with half turns alone.'),
  ],
  minx: [
    method('westlund', '韦斯特隆德法（Westlund）', 'Westlund',
      'S2L 从一面开始，逐面放入棱块和角棱对。', 'Work around the S2L faces, inserting edges and pairs as you go.'),
    method('balint', 'Bálint 法', 'Bálint',
      '先构筑五个由两棱一角组成的 Bálint 块，再完成剩下五对。', 'Build five Bálint blocks of two edges and a corner each, then finish the five pairs.'),
  ],
  pyram: [
    method('lbl', '层先法（LBL）', 'Layer by layer (LBL)', '先完成一层，再复原最后三棱。', 'Solve a layer, then finish the last three edges.'),
    method('intuitive-l4e', '直观 L4E', 'Intuitive L4E', '先做出 V，再直观复原最后四棱。', 'Build a V and solve the last four edges intuitively.'),
    method('l4e', '公式 L4E', 'Algorithmic L4E', '先做出 V，再识别最后四棱的公式。', 'Build a V, then recognize the last-four-edges case.'),
    method('keyhole', 'Keyhole', 'Keyhole', '先完成两条棱，利用第三条棱的空位调整中心。', 'Solve two top edges and use the empty slot to align the centers.'),
    method('one-flip', '1-Flip', '1-Flip', '角先时保留一条翻转的棱，再处理剩余部分。', 'Build the top with one flipped edge before finishing.'),
    method('oka', '奥卡法（Oka）', 'Oka', '先复原一棱，把另一棱按正确朝向放在错位，再利用空位调整中心。', 'Solve one top edge, orient another in the wrong slot, then use the open slot to align the centers.'),
    method('wo', 'WO（Wedel-Odder）', 'WO (Wedel–Odder)', '先复原同一角周围的三条棱，保持这三棱不变并一次调整中心。', 'Solve three top edges, then align the centers in one algorithm while preserving the top.'),
  ],
  skewb: [
    method('sarah-beginner', 'Sarah 入门', 'Sarah’s Beginner', '完成第一面后依次处理剩余角块、顶面中心和最后四中心。', 'After the first side, solve the corners, U center and last four centers separately.'),
    method('sarah-intermediate', 'Sarah 中级', 'Sarah’s Intermediate', '同时处理剩余角块和顶面中心，再完成最后四中心。', 'Solve the remaining corners and U center together, then finish the last four centers.'),
    method('sarah-advanced', 'Sarah 高级', 'Sarah’s Advanced', '完成第一面后，一步复原末两层。', 'After the first side, solve the last two layers in one look.'),
  ],
  clock: [
    method('flip', '基础翻面法', 'Basic flip method', '先完成一面，再翻面处理另一面。', 'Solve one side, flip the clock and finish the other side.'),
    method('sheerin', 'Sheerin 不翻面', 'Sheerin', '观察时记忆背面，复原正面时同步处理背面。', 'Memorize the back during inspection and solve both sides without flipping.'),
    method('7-simul', '7-Simul 不翻面', '7-Simul', '观察时完成记忆，用七组双轮同时转动复原两面。', 'Plan during inspection and solve both faces with seven simultaneous turns.'),
    method('7-simul-flip', '7-Simul 翻面', '7-Simul Flip', '在双轮同时转动的过程中翻面一次，减少观察时的记忆量。', 'Flip once during the sequence to reduce the amount of memo.'),
  ],
  sq1: [
    method('vandenbergh', 'Vandenbergh 法', 'Vandenbergh',
      '复形后先解决角棱朝向，再完成角棱排列。', 'After cube shape, solve corner and edge orientation, then permutation.'),
    method('lin', 'Lin 法', 'Lin',
      '复形后构筑底层两块，再用 CP + DF 和 EPLL 或 PLL + 1 收尾。', 'After cube shape, build two bottom blocks and finish with CP + DF and EPLL or PLL + 1.'),
  ],
};

export function solvingMethodsFor(eventId: string): readonly SolvingMethod[] {
  return Object.hasOwn(methodsByEvent, eventId) ? methodsByEvent[eventId]! : [];
}

export function matchesMethod(item: SkillDefinition, method: string | null) {
  return !method || !item.methods || item.methods.includes(method);
}

export function courseSkillId(tags: readonly string[]) {
  const skills = tags.filter(tag => tag.startsWith('skill:'));
  return skills.length === 1 ? skills[0]!.slice(6) : undefined;
}

export function skillCourseTags(eventId: string, skillId: string) {
  const entry = skillDefinitions(eventId).find(item => item.id === skillId);
  return entry ? ['puzzle:' + eventId, 'skill:' + skillId, 'topic:' + entry.topic, 'level:' + entry.level] : [];
}

export function emptySkillProfile(eventId: string): PlatformSkillProfile {
  return { eventId, version: 0, method: null, skills: {}, dismissed: [] };
}
