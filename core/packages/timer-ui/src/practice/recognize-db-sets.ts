/** Live banks share the library projection and fixed setups. ZBLL and 1LLL
 * accept a subgroup answer. The other banks require the exact case. */
import { loadAlg, type AlgCase } from '@cuberoot/shared/alg';
import { RECOGNITION_TRAINING_SETS, type RecognizeSetId } from '@cuberoot/shared/timer/training-set-metadata';
import { invertSq1Alg } from '@cuberoot/shared/sq1-notation';
import { recognitionChoices } from './recognition-choices';
import { cubeThumbParams } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { displayZbllToken, OLL_NAME_BY_NUMBER, primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import type { KeyStep, RecognizeButton, RecognizeImage, RecognizeSet } from './recognize-sets';

/** ZBLL / 1LLL 一轮抽几题。整套过一遍是 472 / 3397 题,没人做得完。 */
export const ROUND_LIMIT = 60;

export type DbRecognizeSetId = Exclude<RecognizeSetId, 'pll' | 'oll' | 'sq1-shape'>;

interface DbSpec {
  id: DbRecognizeSetId;
  exactChoices?: boolean;
  groupLabel?: (c: AlgCase) => string;
  /** 一轮抽几题;不给 = 整套。 */
  roundLimit?: number;
  /** case → 要答的东西。不给 = 答 case 名本身。 */
  answerFor?: (c: AlgCase) => string;
  /** 答案 → 按钮。不给 = 每个 case 一个按钮。 */
  buttonsFor?: (cases: AlgCase[]) => RecognizeButton[];
  /** 摊牌提示里怎么称呼那个答案;不给 = 答案原文。必须和按钮上的字对得上。 */
  answerLabelFor?: (answer: string) => string;
  /** 物理键盘输入(只有 1LLL 有:编号)。 */
  step?: (pending: string | null, key: string, answers: Set<string>) => KeyStep;
  prompt: { zh: string; en: string };
}

const uniqueInOrder = (xs: string[]): string[] => [...new Set(xs)];

/** ZBLL 子组 `AS/ASF` → 展示名 `S-F`(库页子组卡片上写的那个)。 */
const zbllSubgroupLabel = (subgroup: string): string =>
  displayZbllToken(subgroup.split('/').pop() ?? subgroup);

/** `1LLL` 的子组就是 OLL 编号(`'01'`..`'57'`,缺号的不出现)。 */
const ollNumberStep = (pending: string | null, key: string, answers: Set<string>): KeyStep => {
  const submit = (n: number): KeyStep => {
    const v = String(n).padStart(2, '0');
    return answers.has(v) ? { kind: 'answer', answer: v } : { kind: 'ignore' };
  };
  if (key === 'Enter') {
    const n = pending ? Number(pending) : NaN;
    return n >= 1 ? submit(n) : { kind: 'ignore' };
  }
  if (!/^[0-9]$/.test(key)) return { kind: 'ignore' };
  const next = (pending ?? '') + key;
  const n = Number(next);
  if (n < 1 || n > 57) return { kind: 'ignore' };
  // 6..9 开头当场唯一(没有 60+),1..5 还可能再接一位,停在 pending 等回车。
  if (next.length >= 2 || n > 5) return submit(n);
  return { kind: 'pending', pending: next };
};

function exact(id: DbRecognizeSetId, title: string): DbSpec {
  return { id, exactChoices: true, prompt: { zh: `这是哪个 ${title} 情况？`, en: `Which ${title} case is this?` } };
}

const SPECS: Record<DbRecognizeSetId, DbSpec> = {
  cll: exact('cll', 'CLL'),
  eg1: exact('eg1', 'EG1'),
  eg2: exact('eg2', 'EG2'),
  f2l: exact('f2l', 'F2L'),
  cmll: exact('cmll', 'CMLL'),
  zbls: { ...exact('zbls', 'ZBLS'), roundLimit: ROUND_LIMIT, groupLabel: c => c.subgroup },
  ollcp: { ...exact('ollcp', 'OLLCP'), roundLimit: ROUND_LIMIT,
    groupLabel: c => `${OLL_NAME_BY_NUMBER[Number(c.subgroup)] ?? 'OLL'} (${c.subgroup})` },
  pbl: { ...exact('pbl', 'SQ1 PBL'), roundLimit: ROUND_LIMIT, groupLabel: c => c.subgroup.split('/')[1] },
  coll: {
    id: 'coll',
    prompt: { zh: '这是哪个 COLL？', en: 'Which COLL is this?' },
  },
  ell: {
    id: 'ell',
    prompt: { zh: '这是哪个 ELL？', en: 'Which ELL is this?' },
  },
  zbll: {
    id: 'zbll',
    roundLimit: ROUND_LIMIT,
    // 顶层形状 + 角块换位 = 选哪条公式真正要认的东西;棱块排列决定组内第几条,不进答案。
    answerFor: (c) => c.subgroup,
    // 按钮只写换位那半截(`AS/ASF` → `S-F`):换位名本来就带着形状字母,不会重名;
    // 展示走 displayZbllToken —— 库页的子组卡片写的就是 `S-F`,两处必须是同一个字。
    buttonsFor: (cases) => uniqueInOrder(cases.map((c) => c.subgroup)).map((v) => ({
      value: v, label: zbllSubgroupLabel(v),
    })),
    answerLabelFor: zbllSubgroupLabel,
    prompt: {
      zh: '这是哪个 ZBLL 子组？(顶层形状 + 角块换位)',
      en: 'Which ZBLL group is this? (OLL shape + corner permutation)',
    },
  },
  '1lll': {
    id: '1lll',
    roundLimit: ROUND_LIMIT,
    answerFor: (c) => c.subgroup,
    buttonsFor: (cases) => uniqueInOrder(cases.map((c) => c.subgroup))
      .sort()
      .map((v) => ({ value: v, label: OLL_NAME_BY_NUMBER[Number(v)] ?? v, sub: String(Number(v)) })),
    answerLabelFor: (a) => {
      const n = Number(a);
      return OLL_NAME_BY_NUMBER[n] ? `${OLL_NAME_BY_NUMBER[n]} (${n})` : a;
    },
    step: ollNumberStep,
    prompt: { zh: '这是哪个 OLL 形状？输入编号', en: 'Which OLL shape is this? Type its number' },
  },
};

interface Loaded {
  byName: Map<string, AlgCase>;
  buttons: RecognizeButton[];
  answers: Set<string>;
}

const loaded: Partial<Record<DbRecognizeSetId, Loaded>> = {};
const inFlight: Partial<Record<DbRecognizeSetId, Promise<void>>> = {};

// ZBLS names such as EO and Line occur in several different F2L groups.
const caseKey = (spec: DbSpec, c: AlgCase) => spec.id === 'zbls' ? String(c.id) : c.name;
const answerOf = (spec: DbSpec, c: AlgCase) => spec.answerFor?.(c) ?? caseKey(spec, c);

function caseLabel(spec: DbSpec, c: AlgCase) {
  if (spec.id === 'zbls' && !c.name.includes(' ')) return `${c.subgroup} ${c.name}`;
  if (spec.id === 'ollcp') return c.name.replace(/^OLLCP(\d+) (\d+)$/, '$1-$2');
  return primaryCaseName(RECOGNITION_TRAINING_SETS[spec.id].puzzle, spec.id, c);
}

/** 拉一次题库(已拉过 / 拉取中都不会重复发请求)。失败交给训练器提示并允许重试。 */
export function ensureDbRecognizeCases(id: DbRecognizeSetId): Promise<void> {
  if (loaded[id]) return Promise.resolve();
  const pending = inFlight[id];
  if (pending) return pending;
  const spec = SPECS[id];
  const p = loadAlg(RECOGNITION_TRAINING_SETS[id].puzzle, id, { practiceCache: true })
    .then((file) => {
      const cases = file.cases;
      if (!cases.length) throw new Error('Empty recognition set: ' + id);
      loaded[id] = {
        byName: new Map(cases.map((c) => [caseKey(spec, c), c])),
        buttons: spec.buttonsFor
          ? spec.buttonsFor(cases)
          : cases.map((c) => ({ value: caseKey(spec, c), label: caseLabel(spec, c) })),
        answers: new Set(cases.map((c) => answerOf(spec, c))),
      };
    })
    .finally(() => { delete inFlight[id]; });
  inFlight[id] = p;
  return p;
}

const firstAlg = (c: AlgCase | undefined): string =>
  c?.algs.flat()[0]?.alg ?? c?.standard ?? '';

function makeSet(spec: DbSpec): RecognizeSet {
  const data = () => loaded[spec.id];
  const puzzle = RECOGNITION_TRAINING_SETS[spec.id].puzzle;
  const caseOf = (name: string) => data()?.byName.get(name);
  return {
    id: spec.id,
    storageKey: `cuberoot-session-store-${spec.id}`,
    load: () => ensureDbRecognizeCases(spec.id),
    allKeys: () => Array.from(data()?.byName.keys() ?? [], key => `${key}/`),
    compareCases: spec.exactChoices,
    compactChoices: spec.exactChoices,
    scopeGroup: spec.groupLabel && (name => {
      const target = caseOf(name);
      return target ? spec.groupLabel!(target) : name;
    }),
    roundLimit: spec.roundLimit,
    // AUF 会换掉 case 名(见文件头注),所以只有「不 AUF」这一个选项。
    turnOptions: [''],
    includeNoAuf: true,
    image: (c): RecognizeImage => {
      const target = caseOf(c.name);
      if (puzzle === 'sq1') {
        return { renderer: 'sq1-pbl', setup: target?.setup || invertSq1Alg(firstAlg(target)), view: 'iso', size: 260 };
      }
      const p = cubeThumbParams(puzzle, spec.id, target?.sticker);
      return { setup: target?.setup ?? '', view: puzzle === '2x2' ? 'iso' : p.view, mask: p.mask,
        puzzleSize: p.puzzleSize, scheme: p.scheme, hideGreySides: p.hideGreySides, size: 260 };
    },
    // 名字不自己拼:走公式库那条(`meta.ollcp` 优先,其次 set 的展示变换),
    // 摊牌写的字和库里卡片上的字一模一样。
    label: (name) => {
      const target = caseOf(name);
      return target ? caseLabel(spec, target) : name.trim();
    },
    // 答案就是 case 名的集合(COLL / ELL),提示行写的必须是按钮上那个展示名(`T4`),
    // 不是 DB 原名(`T 4`)。
    answerLabel: (name) => {
      const target = caseOf(name);
      if (!target) return name.trim();
      return spec.answerLabelFor
        ? spec.answerLabelFor(answerOf(spec, target))
        : caseLabel(spec, target);
    },
    solution: (name) => firstAlg(caseOf(name)),
    buttons: current => {
      const all = data()?.buttons ?? [];
      const target = current && caseOf(current.name);
      if (!spec.exactChoices || !current || !target) return all;
      return recognitionChoices(all, current.name, 6, name => {
        const other = caseOf(name);
        return other?.subgroup === target.subgroup
          || (spec.id === 'pbl' && other?.name.split('/')[1] === target.name.split('/')[1]);
      });
    },
    prompt: spec.prompt,
    step: (pending, key) =>
      spec.step ? spec.step(pending, key, data()?.answers ?? new Set()) : { kind: 'ignore' },
    answerFor: (name) => {
      const target = caseOf(name);
      return target ? answerOf(spec, target) : name;
    },
  };
}

export const DB_RECOGNIZE_SETS = Object.fromEntries(
  Object.values(SPECS).map(spec => [spec.id, makeSet(spec)]),
) as Record<DbRecognizeSetId, RecognizeSet>;

export const isDbRecognizeSetId = (v: string): v is DbRecognizeSetId =>
  Object.prototype.hasOwnProperty.call(DB_RECOGNIZE_SETS, v);
