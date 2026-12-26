/**
 * 3x3 记号的单一真源:tokenize / 计步 / 剥离 / 镜像与旋转的规则表。
 *
 * **零依赖**(不过 cubing.js)—— server 和构建脚本都要用,不能拖一个 WASM 求解器进来。
 * 需要真解析(换位子 `[R, U]`、共轭)的地方仍走 cubing.js,但**规则**只有这一份。
 *
 * ## 为什么存在
 *
 * 站上曾有九个各自为政的计步器,其中一个是错的:`lib/recon-stats.ts` 的 `htm` 用字符剥离法
 * (删掉 ` ()'xyz234·↑↓./` 后数剩余字符),剥离集里**没有 `w`** —— 于是 `Rw` 被数成 2 步。
 * 它一直不出事,只因为写小写 `r` 时碰巧对;recon 里 `Rw` 遍地都是。
 * 根因一句话:**字符法只在「宽块写小写」时正确。** 所以这里换成真 tokenizer。
 *
 * ## 度量:照写照执行,**不折 mod 4**
 *
 * `R4` 的群元素是恒等,但它是一个**真实的物理动作**(R 层转满一圈),对指法 / 手部动画 / TPS
 * 全都算数。所以:
 *
 * ```
 * STM   转体 0;其余每个写出来的 token 记 1        →  R4 = 1、R3 = 1、R2 = 1
 * SQTM  转体 0;其余记 |写出来的 amount|            →  R4 = 4、R3 = 3、R2 = 2、R' = 1
 * HTM   转体 0;slice 记 2(M = R' L x');其余记 1
 * QTM   HTM 的每一步再按 |amount| 展开
 * ETM   每个 token 记 1,**转体也算**
 * ```
 *
 * STM / SQTM 逐行复现站长那张 1LLL 表的 `SH` / `SQ` 两列(3915 行)。
 * 表把它们叫 HTM / QTM,但按定义那是 **STM / SQTM** —— 表里 slice 记 1 步,不是 2 步。
 */

export type MoveKind = 'face' | 'wide' | 'slice' | 'rotation';

/** 中起手 U2 连拨方向规则. Unknown grips leave the written direction intact. */
export function resolveU2DoubleFlick(
  written: 'U2' | "U2'",
  grip: { leftHome: boolean | null; rightHome: boolean | null },
): 'U2' | "U2'" {
  if (grip.leftHome === true && grip.rightHome === false) return "U2'";
  if (grip.rightHome === true && grip.leftHome === false) return 'U2';
  return written;
}

/** A timer reports a half turn as 2 in either direction. Keep comments and all other notation verbatim. */
export function timerHalfTurns(text: string): string {
  return text.replace(/(\/\/[^\r\n]*)|([RLUDFBMSExyzrludfbmse]w?2)['’′]/g,
    (_, comment: string | undefined, move: string) => comment ?? move);
}

/** Equality for library entries: ignore grouping parentheses and layout only.
 * Keep primes, turn counts, case, commutators and finger notation significant.
 * Retain the boundary before a group exponent: (R U)2 is not R U2.
 */
export function duplicateAlgKey(alg: string): string {
  return alg
    // Arrow spacing carries hand information, unlike ordinary move layout.
    .replace(/([↑↓·])(?=\s|$)/g, '$1\u0001')
    .replace(/([)）])(?=[0-9'])/g, '$1\u0000')
    .replace(/[()（）\s]/g, '');
}

export function findDuplicateAlgs(entries: readonly { alg: string }[]): Array<{ index: number; first: number }> {
  const seen = new Map<string, number>();
  const duplicates: Array<{ index: number; first: number }> = [];
  entries.forEach((entry, index) => {
    const key = duplicateAlgKey(entry.alg);
    if (!key) return;
    const first = seen.get(key);
    if (first === undefined) seen.set(key, index);
    else duplicates.push({ index, first });
  });
  return duplicates;
}

export interface ParsedMove {
  /** 逐字原文,如 `3Rw2'` / `r` / `M'` */
  raw: string;
  /** 面字母,**原样大小写**:`R` / `r` / `Rw` / `M` / `x` */
  family: string;
  /** 层前缀,如 `2R` 的 `2`、`2-3r` 的 `2-3`;没写就是 undefined */
  layer?: string;
  /** 净转量,**照写不折 mod 4**:`R4'` → −4、`R2` → 2、`R'` → −1 */
  amount: number;
  kind: MoveKind;
}

const ROTATIONS = 'xyz';
/**
 * 中层切,**大小写是两个不同的招式**,别合并:
 *   `M` = 那**一片**正中间的层 —— 只有奇数阶才有(3x3/5x5)。
 *   `m` = `R L' x'` = **全部内层**一起转 —— 任意阶都有定义。
 * 3x3 上只有一片内层,两者恰好相等;**5x5 上 `m` 是三片、`M` 是一片,是两个变换**;
 * 4x4 根本没有正中间的层,只有 `m`(实测:cubing.js 的 4x4 引擎收 `m` 而拒 `M`)。
 * 这里只管切词 —— 哪个阶数认哪个,交给引擎和 lib/alg_normalize 的翻译层。
 */
const SLICES = 'MSEmse';
const WIDE_LOWER = 'rludfb';

/**
 * 三阶宽层统一写成小写面字母:`Rw` → `r`,`Fw2'` → `f2'`。
 *
 * 这里只改记号拼写,不负责判断阶数；调用方必须已经确认公式属于 3x3。
 * 直接替换 family 片段可同时覆盖纯文本、带层前缀和 algHtml 中的公式。
 */
export function canonicalize3x3WideMoves(alg: string): string {
  return alg.replace(/([RLUDFB])w/g, (_, face: string) => face.toLowerCase());
}

/**
 * 层前缀 + 面字母 + 可选 w + 可选量 + 可选撇。**全站唯一的 move 文法。**
 *
 * 导出是为了让别的解析器(如 alg-build 的 sheet_notation)复用而不是各造一份 ——
 * 造第二份的代价实测过:少认一个 `w`,`Lw2` 就被切成 `L` + junk `w2`,整条公式静默作废。
 */
export const MOVE_RE = /^(\d+(?:-\d+)?)?([RLUDFBMSExyzrludfbmse])(w?)(\d*)('?)/;

const OPPOSITE_FACE_PAIRS = new Set(['RL', 'LR', 'UD', 'DU', 'FB', 'BF']);

/** Whether two face turns are on opposite, parallel faces. Wide/lowercase faces use the same axis. */
export function areOppositeParallelFaceMoves(firstBase: string, secondBase: string): boolean {
  return OPPOSITE_FACE_PAIRS.has(`${firstBase.toUpperCase()}${secondBase.toUpperCase()}`);
}

/** Distinct parallel face/slice families can stay joined; rotations cannot. */
export function areParallelCubeMoves(firstBase: string, secondBase: string): boolean {
  const first = firstBase.toUpperCase();
  const second = secondBase.toUpperCase();
  return first !== second && ['RLM', 'UDE', 'FBS'].some(axis => axis.includes(first) && axis.includes(second))
    && first.length === 1 && second.length === 1;
}

export interface IllegalGluedCubeMoves {
  first: string;
  second: string;
  joined: string;
  /** String offset where the second move starts. */
  index: number;
}

/**
 * Finds adjacent cube moves that are missing whitespace. Distinct parallel face/slice moves may stay joined
 * (`RL`, `U'D`, `FS`, `MR`, `ML`); cross-axis moves and rotations must be separated.
 */
export function findIllegalGluedCubeMoves(alg: string): IllegalGluedCubeMoves | null {
  let i = 0;
  let previousRaw = '';
  let previousBase = '';
  let previousEnd = -1;
  while (i < alg.length) {
    if (alg[i] === '/' && alg[i + 1] === '/') {
      const newline = alg.indexOf('\n', i + 2);
      if (newline < 0) return null;
      i = newline + 1;
      previousEnd = -1;
      continue;
    }
    const match = MOVE_RE.exec(alg.slice(i));
    if (match) {
      const [raw, , base] = match;
      if (previousEnd === i && !areParallelCubeMoves(previousBase, base)) {
        return { first: previousRaw, second: raw, joined: previousRaw + raw, index: i };
      }
      i += raw.length;
      previousRaw = raw;
      previousBase = base;
      previousEnd = i;
      continue;
    }
    previousEnd = -1;
    i += 1;
  }
  return null;
}

/** Inserts only the required spaces and preserves permitted parallel face/slice notation verbatim. */
export function spaceIllegalGluedCubeMoves(alg: string): string {
  let fixed = alg;
  while (true) {
    const invalid = findIllegalGluedCubeMoves(fixed);
    if (!invalid) return fixed;
    fixed = `${fixed.slice(0, invalid.index)} ${fixed.slice(invalid.index)}`;
  }
}

/**
 * 能出现在纯 move 串里的字符,**已转义成可直接嵌进字符类的形式**(层前缀的 `-` escape 过 ——
 * 裸的尾随 `-` 拼到 `[^…\s]` 里会被当成区间端点,行为随 `u` flag 变)。
 * 用来判断「这段是招式还是散文」。
 */
export const MOVE_CHARS = "RLUDFBrludfbMSExyzw0-9'\\-";

function kindOf(base: string, wide: boolean, layer: string | undefined): MoveKind {
  if (ROTATIONS.includes(base)) return 'rotation';
  if (SLICES.includes(base)) return 'slice';
  if (wide || WIDE_LOWER.includes(base) || layer) return 'wide';
  return 'face';
}

export interface TokenizeResult {
  moves: ParsedMove[];
  /** 认不出来的片段。**绝不静默丢** —— 调用方要么报错要么原样退回。 */
  junk: string[];
}

/**
 * 把一串招式切成 token。**不展开 `(...)N`** —— 先调 `expandGroups`。
 * 输入应当已经剥净注释 / 标签 / 换手记号(见 `cubeOnly`)。
 */
export function tokenizeMoves(alg: string): TokenizeResult {
  const moves: ParsedMove[] = [];
  const junk: string[] = [];
  let i = 0;
  while (i < alg.length) {
    if (/\s/.test(alg[i])) { i++; continue; }
    const m = MOVE_RE.exec(alg.slice(i));
    if (m) {
      const [raw, layer, base, w, digits, prime] = m;
      const amount = (digits ? Number(digits) : 1) * (prime ? -1 : 1);
      moves.push({
        raw,
        family: base + w,
        ...(layer ? { layer } : {}),
        amount,
        kind: kindOf(base, w === 'w', layer),
      });
      i += raw.length;
      continue;
    }
    let j = i;
    while (j < alg.length && !/\s/.test(alg[j])) j++;
    junk.push(alg.slice(i, j));
    i = j;
  }
  return { moves, junk };
}

// ---------------------------------------------------------------- 剥离

/** Longest mark first; a paired mark explicitly names right then left hand. */
export const GRIP_MARK_SPLIT = /((?:↑↑|↓↓|[↑↓·])(?:[｜|](?:↑↑|↓↓|[↑↓·]))?)/;
export type GripPose = 'home' | 'up' | 'down' | 'half' | 'halfDown';
export interface GripMark {
  grip: GripPose;
  side: 'R' | 'L';
  /** Half-turn route; omitted for non-half grips. */
  halfDirection?: 'up' | 'down';
  start: number;
  end: number;
  text: string;
}
const GRIP_POSES: Record<string, GripPose> = { '↑': 'up', '↓': 'down', '·': 'home', '↑↑': 'half', '↓↓': 'halfDown' };

/** Offsets are relative to the mark; bare terminal ↑↑ / ↓↓ selects right, like a glued mark. */
export function parseGripMark(text: string, glued: boolean, atEnd = false): GripMark[] {
  const parts = text.split(/[｜|]/);
  if (parts.length > 2 || parts.some((part) => !Object.hasOwn(GRIP_POSES, part))) return [];
  let start = 0;
  return parts.map((part, index) => {
    const mark: GripMark = {
      grip: GRIP_POSES[part], side: parts.length === 2 ? (index === 0 ? 'R' : 'L') : (glued || (atEnd && (part === '↑↑' || part === '↓↓')) ? 'R' : 'L'),
      start, end: start + part.length, text: part,
    };
    if (mark.grip === 'half' || mark.grip === 'halfDown') mark.halfDirection = part === '↓↓' ? 'down' : 'up';
    start += part.length + 1;
    return mark;
  });
}

/** Playback/highlight source spans, excluding line comments and preserving CRLF offsets. */
export function findGripMarks(text: string): GripMark[] {
  const result: GripMark[] = [];
  for (const line of text.matchAll(/[^\r\n]+/g)) {
    const instr = line[0].split('//')[0];
    for (const match of instr.matchAll(new RegExp(GRIP_MARK_SPLIT.source, 'g'))) {
      const end = match.index + match[0].length;
      const glued = end < instr.length && !/\s/.test(instr[end]);
      const offset = line.index + match.index;
      const atEnd = end === instr.length && line.index + line[0].length === text.length;
      for (const mark of parseGripMark(match[0], glued, atEnd)) {
        result.push({ ...mark, start: offset + mark.start, end: offset + mark.end });
      }
    }
  }
  return result;
}

/**
 * 换手记号 `↑ ↓ ·` → **一个空格**,不是空串。
 *
 * FINGERTRICKS §7.3 白纸黑字:「换成空格……禁粘连」。剥成空串会把 `R·U` 黏成 `RU`,
 * 而 `new Alg("RU")` **不报错** —— cubing.js 把它当成一个 family 叫 `RU` 的招式静默吃掉。
 */
export function stripGripMarks(s: string): string {
  return s.replace(new RegExp(GRIP_MARK_SPLIT.source, 'g'), ' ');
}

/** FTN 注解块 `[R2:@C>Q]`(紧贴招式) */
export function stripFtnBlocks(s: string): string {
  let out = '';
  let cursor = 0;
  while (cursor < s.length) {
    const open = s.indexOf('[', cursor);
    if (open < 0) break;
    const close = s.indexOf(']', open + 1);
    if (close < 0) break;
    out += s.slice(cursor, open);
    cursor = close + 1;
  }
  return out + s.slice(cursor);
}

/** 推法糖:紧跟招式的尾缀 `p`(`U'p`) */
export function stripPushMarks(s: string): string {
  return s.replace(/(\S)p(?=\s|$)/g, '$1');
}

/** 行注释 `// …` */
export function stripComments(s: string): string {
  return s.replace(/\/\/[^\n]*/g, '');
}

/**
 * 上游公式库的**标注字符**:`=`(本条与上一条等价)、`*`(见 docs/alg-upstream-notation.md)。
 * 它们**不是招式**,只是挂在公式上的记号 —— 引擎(cubing.js / tokenizer)一律先剥掉,
 * 数据库里的原文照留(标注对魔友有用:一眼看出哪几条本质是同一条)。
 */
export function stripUpstreamMarks(s: string): string {
  return s.replace(/[=*]/g, '');
}

/**
 * FINGERTRICKS §7.3 的规范剥离链:invert / mirror / 反推打乱 / recon 手递前统一走它。
 * 顺序有讲究 —— 先剥注解块(里面可能含 `p` 和记号),再剥换手,最后剥推法糖。
 */
export function cubeOnly(s: string): string {
  return stripPushMarks(stripGripMarks(stripUpstreamMarks(stripFtnBlocks(stripComments(s)))))
    .replace(/\s+/g, ' ').trim();
}

/** 一个 move 写回原文:`R` / `R2` / `R2'` / `3Rw4'`。`amount` 照写不折 mod 4。 */
export function renderMove(m: Pick<ParsedMove, 'family' | 'amount'> & { layer?: string }): string {
  const n = Math.abs(m.amount);
  return `${m.layer ?? ''}${m.family}${n === 1 ? '' : n}${m.amount < 0 ? "'" : ''}`;
}

/** 逆序 + 每步取反。输入必须是纯招式串(已展开、已剥净)。认不出的片段 → 抛。 */
export function invertMoveString(s: string): string {
  const { moves, junk } = tokenizeMoves(s);
  if (junk.length) throw new Error(`认不出来的记号:${junk.join(' ')}`);
  return moves.reverse().map(m => renderMove({ ...m, amount: -m.amount })).join(' ');
}

/** 分组括号是否一一配对。只检查 `expandGroups` 有语义的 ASCII 括号。 */
export function hasBalancedGrouping(s: string): boolean {
  let depth = 0;
  for (const char of s) {
    if (char === '(') depth++;
    else if (char === ')' && --depth < 0) return false;
  }
  return depth === 0;
}

/**
 * 递归展开 `(...)N`(**会嵌套**)。括号不配对 → 抛。
 *
 * 重复指数后面可以带撇:`(A)2'` = 「重复两遍再整段取逆」,`(A)'` = 整段取逆。
 * cubedb 抓来的 zbls 里就有(`F' (L' U2 L U')2' F U'`),漏了这一条整条公式会被判成语法错。
 */
export function expandGroups(s: string): string {
  type Tok = { t: 'm'; s: string } | { t: '(' } | { t: ')'; rep: number; inv: boolean };
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '(') { toks.push({ t: '(' }); i++; continue; }
    if (c === ')') {
      i++;
      let d = '';
      while (i < s.length && /\d/.test(s[i])) d += s[i++];
      let inv = false;
      if (s[i] === "'") { inv = true; i++; }
      toks.push({ t: ')', rep: d ? Number(d) : 1, inv });
      continue;
    }
    let j = i;
    while (j < s.length && !'()'.includes(s[j])) j++;
    toks.push({ t: 'm', s: s.slice(i, j) });
    i = j;
  }
  let k = 0;
  const walk = (depth: number): string[] => {
    const out: string[] = [];
    while (k < toks.length) {
      const tk = toks[k];
      if (tk.t === 'm') { out.push(tk.s); k++; continue; }
      if (tk.t === '(') { k++; out.push(...walk(depth + 1)); continue; }
      k++;
      if (depth === 0) throw new Error('多出一个 ")"');
      const body = Array.from({ length: tk.rep }, () => out).flat();
      return tk.inv ? [invertMoveString(body.join(' '))] : body;
    }
    if (depth !== 0) throw new Error('少一个 ")"');
    return out;
  };
  return walk(0).join(' ').replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- 计步

export type Metric = 'stm' | 'sqtm' | 'htm' | 'qtm' | 'etm';

/** 单个 move 在某个度量下值几步。`M` 在 HTM 里是 2 步(M = R' L x'),在 STM 里是 1 步。 */
export function moveCost(m: ParsedMove, metric: Metric): number {
  if (metric === 'etm') return 1;
  if (m.kind === 'rotation') return 0;
  const turns = Math.abs(m.amount);
  switch (metric) {
    case 'stm': return 1;
    case 'sqtm': return turns;
    case 'htm': return m.kind === 'slice' ? 2 : 1;
    case 'qtm': return (m.kind === 'slice' ? 2 : 1) * turns;
  }
}

/**
 * 剥净 + 展开 `(...)N`,产出一串纯招式。**括号不配对时不抛** —— 丢掉括号照常解析。
 * (真实数据里就有:那张 1LLL 表有两行漏配对,都不带重复指数,丢括号后完全等价。)
 * 要严格校验括号,直接调 `expandGroups`,它会抛。
 */
export function flattenAlg(alg: string): string {
  const clean = cubeOnly(alg);
  try {
    return expandGroups(clean);
  } catch {
    return clean.replace(/[()]\d*'?/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

/**
 * 归一成**解析器能直接吃**的招式串:剥净 → 展开 `(...)N` → 按 token 重新用空格拼。
 *
 * `flattenAlg` 干不了这件事 —— 它在字符串层做,**连写原样留着**。而人写的公式里连写很常见
 * (`MR` `UD` `R'M'` `E'U'`,那张 1LLL 表 167 条),`new Alg("MR")` 不报错,它会当成一个
 * 叫 `MR` 的 family 静默吃掉 —— 播出来少一步,还没人知道。tokenizeMoves 是最长匹配,
 * `MR` 只有 `M` + `R` 一种切法,这里把它切开再拼回去。
 *
 * @throws 认不出来的记号 —— **绝不静默丢**。
 */
export function toMoveString(alg: string): string {
  const { moves, junk } = tokenizeMoves(flattenAlg(alg));
  if (junk.length) throw new Error(`认不出来的记号:${junk.join(' ')}`);
  return moves.map((m) => m.raw).join(' ');
}

/** 保存校验用严格版：括号不配对与未知记号都会抛错。 */
export function toMoveStringStrict(alg: string): string {
  const { moves, junk } = tokenizeMoves(expandGroups(cubeOnly(alg)));
  if (junk.length) throw new Error(`认不出来的记号:${junk.join(' ')}`);
  return moves.map((m) => m.raw).join(' ');
}

/**
 * 数步。认不出来的片段**跳过并不计入** —— 计步器不该因为一个杂字符就报错。
 * 要知道有没有杂字符,直接调 `tokenizeMoves` 看 `junk`。
 */
export function countMoves(alg: string, metric: Metric): number {
  if (!alg) return 0;
  return tokenizeMoves(flattenAlg(alg)).moves.reduce((n, m) => n + moveCost(m, metric), 0);
}

export const stm = (alg: string) => countMoves(alg, 'stm');
export const sqtm = (alg: string) => countMoves(alg, 'sqtm');
export const htm = (alg: string) => countMoves(alg, 'htm');
export const qtm = (alg: string) => countMoves(alg, 'qtm');
export const etm = (alg: string) => countMoves(alg, 'etm');

// ---------------------------------------------------------------- 派生

/**
 * 生成元集合:出现过的**非转体** family 字母,大小写不敏感排序。
 *
 * 同一个字母的大小写谁在前,**由它在公式里谁先出现决定**,不是「大写优先」这类规则:
 * `PLL-F` 的 `R' F R f' …` → `FfRSU`(F 先),`PLL-Y` 的 `f' U f R' …` → `fFRU`(f 先)。
 * 靠 `Array.sort` 的稳定性天然拿到 —— 输入已经是「按首次出现去重」的。
 *
 * 转写自表里的 `Self gen`,3915 行逐行吻合。
 */
export function gen(alg: string): string {
  const seen: string[] = [];
  for (const m of tokenizeMoves(flattenAlg(alg)).moves) {
    if (m.kind === 'rotation') continue;
    for (const ch of m.family) if (!seen.includes(ch)) seen.push(ch);
  }
  return seen.sort((a, b) => a.toUpperCase().localeCompare(b.toUpperCase())).join('');
}

/**
 * 合并相邻的同面转动:`U2 U` → `U'`,`U' U` → 整对消掉,`y' y2` → `y`。
 *
 * 为什么需要:上游抓来的公式里,收尾 AUF 是**接**上去的而不是**并**进去的 —— 库里 3,642 条
 * 因此长着 `… U2 U` / `… U' U` / `… U2 U2` 这种尾巴(后两种整对就是废动作)。
 * 人不会这么拧,`stm` 也跟着虚高。issue #54 就是记忆模式把这条尾巴原样揭示出来。
 *
 * 只合并 **family 与 layer 都相同**的相邻两步 —— `M` 与 `m` 是两个不同的转动(5x5 上一片
 * 对三片),`2R` 与 `R` 更是,一律不碰。转量按 4 取模;整对抵消就一起丢,并**继续往回合**
 * (`U U U'` → `U2 U'` → `U`),直到不动点。
 *
 * 输入必须是纯转动串(已 `flattenAlg` 展开、已剥净)。认不出的片段 → 抛,绝不静默丢。
 */
export function mergeAdjacentMoves(s: string): string {
  const { moves, junk } = tokenizeMoves(s);
  if (junk.length) throw new Error(`认不出来的记号:${junk.join(' ')}`);
  const out: ParsedMove[] = [];
  for (const m of moves) {
    if (m.amount % 4 === 0) continue;
    const prev = out[out.length - 1];
    if (prev && prev.family === m.family && (prev.layer ?? '') === (m.layer ?? '')) {
      const amount = ((prev.amount + m.amount) % 4 + 4) % 4;
      out.pop();
      // 0 = 整对抵消,连前一步都不留;留下的那步可能又和更前面一步同面,循环自然接着合
      if (amount !== 0) out.push({ ...prev, amount: amount === 3 ? -1 : amount, raw: '' });
      continue;
    }
    out.push(m);
  }
  return out.map(m => renderMove(m)).join(' ');
}

/** True when the first parsed move is a whole-cube y rotation. */
export function startsWithYRotation(alg: string): boolean {
  const { moves, junk } = tokenizeMoves(flattenAlg(alg));
  return junk.length === 0 && moves[0]?.family === 'y';
}

/**
 * Express a leading y rotation as an equivalent leading and finishing U AUF.
 * This is intended for last-layer formulas, whose result is unchanged up to
 * the same whole-cube rotation.
 */
export function rewriteLeadingYRotationAsAuf(alg: string): string {
  const { moves, junk } = tokenizeMoves(flattenAlg(alg));
  if (junk.length > 0 || moves[0]?.family !== 'y') return alg;

  const leadAmount = moves[0].amount;
  const turn = ((leadAmount % 4) + 4) % 4;
  const bodyMoves = moves.slice(1);
  const body = bodyMoves.map(renderMove);
  // Wide, slice and x/z moves can carry center orientation, so the compact AUF
  // identity is not generally valid. Relabel the body instead; this is always
  // equivalent up to the removed whole-cube rotation.
  if (bodyMoves.some(move => move.kind !== 'face')) {
    return relabelYMoveString(body.join(' '), -leadAmount);
  }
  const before = turn === 1 ? 'U' : turn === 2 ? 'U2' : turn === 3 ? "U'" : '';
  const after = turn === 1 ? "U'" : turn === 2 ? 'U2' : turn === 3 ? 'U' : '';
  return mergeAdjacentMoves([before, ...body, after].filter(Boolean).join(' '));
}

/**
 * 剥掉起手 AUF。**token 感知**,不是正则 —— 表里的 `^U2'?|^U'|^U` 会把 `U3 …` 咬成 `3 …`,
 * 也会把 `Uw …` 咬成 `w …`。其余字符**一个不动**(换手记号周边的空格有语义)。
 */
export function deleteAuf(alg: string): string {
  const m = MOVE_RE.exec(alg.trimStart());
  if (!m || m[1] || m[2] !== 'U' || m[3]) return alg;
  const lead = alg.length - alg.trimStart().length;
  return alg.slice(lead + m[0].length).trimStart();
}

// ---------------------------------------------------------------- 镜像 / 旋转的规则表

/** 每个镜面交换的两个面,把它们的每一种宽度写法都列全。 */
export const MIRROR_SWAP = {
  M: [['R', 'L'], ['r', 'l'], ['Rw', 'Lw']],
  S: [['F', 'B'], ['f', 'b'], ['Fw', 'Bw']],
  E: [['U', 'D'], ['u', 'd'], ['Uw', 'Dw']],
} as const;

/**
 * 落在镜面**法线轴**上的那个 slice 和那个转体:**原样不动,不取反**。
 *
 * 这不是约定,是被 cubing.js 自己的 move 代数逼出来的(已实测,不是假设):
 *
 * ```
 * l = L M   且   r = R M'
 * 镜像把 L 送到 R',把 l 送到 r' = (R M')' = R' M
 * ⟹  R' · mirror(M) = R' M  ⟹  mirror(M) = M
 * 同理 x = R M' L'  ⟹  mirror(x) = L' M' R = x
 * ```
 *
 * 直觉:`M` 的方向跟着 `L` 定,`x` 的方向跟着 `R` 定 —— 而 M 平面镜像交换的正是 L 和 R。
 * 参照方向翻了一次,招式自己又翻一次,**两次抵消**。S/z 和 E/y 在各自的轴上同理。
 *
 * 反过来「全部取反」会毁掉带 `M` 或 `x` 的公式(站上 7771 条 LL 公式里 590 条;
 * 独立几何 oracle 实测 2000 条随机公式只过 1116 条)。这个错犯过两次,别来第三次。
 */
// 小写内层切(`m` = R L' x')落在同一条法线轴上,豁免规则跟大写完全一样 —— 漏掉它,
// 带 `m` 的高阶公式一镜像就被取反,而且不报错。
export const MIRROR_EXEMPT = { M: ['M', 'm', 'x'], S: ['S', 's', 'z'], E: ['E', 'e', 'y'] } as const;

export type MirrorAxis = keyof typeof MIRROR_SWAP;

/** 镜像后的 family(不管 amount)。 */
export function mirrorFamily(family: string, axis: MirrorAxis): string {
  for (const [a, b] of MIRROR_SWAP[axis]) {
    if (family === a) return b;
    if (family === b) return a;
  }
  return family;
}

/** 这个 family 在这个镜面下是否**豁免取反**。 */
export function mirrorKeepsAmount(family: string, axis: MirrorAxis): boolean {
  return (MIRROR_EXEMPT[axis] as readonly string[]).includes(family);
}

/** `y` 一步的 family 重映射(`'` = amount 取反)。转写自表里的 `ROTATEY`。 */
export const ROTATE_Y: Record<string, readonly [string, 1 | -1]> = {
  R: ['F', 1], U: ['U', 1], F: ['L', 1], D: ['D', 1], B: ['R', 1], L: ['B', 1],
  r: ['f', 1], u: ['u', 1], f: ['l', 1], d: ['d', 1], b: ['r', 1], l: ['b', 1],
  Rw: ['Fw', 1], Uw: ['Uw', 1], Fw: ['Lw', 1], Dw: ['Dw', 1], Bw: ['Rw', 1], Lw: ['Bw', 1],
  x: ['z', 1], y: ['y', 1], z: ['x', -1],
  E: ['E', 1], M: ['S', -1], S: ['M', 1],
  // 小写内层切跟着同一套轴规则 —— 缺了它,`ROTATE_Y['m']` 是 undefined,y 一转就静默丢步
  e: ['e', 1], m: ['s', -1], s: ['m', 1],
};

/** Relabel every move by y^k without emitting a whole-cube y prefix. */
export function relabelYMoveString(alg: string, k: number): string {
  const { moves, junk } = tokenizeMoves(flattenAlg(alg));
  if (junk.length) throw new Error(`认不出来的记号:${junk.join(' ')}`);
  const turns = ((Math.trunc(k) % 4) + 4) % 4;
  return moves.map(move => {
    let family = move.family;
    let amount = move.amount;
    for (let i = 0; i < turns; i++) {
      const hit = ROTATE_Y[family];
      if (!hit) throw new Error(`ROTATE_Y 里没有 ${family}`);
      family = hit[0];
      if (hit[1] === -1) amount = -amount;
    }
    return renderMove({ family, amount, layer: move.layer });
  }).join(' ');
}


/** Expand all-inner slice notation without confusing it with a single middle
 * slice (M/E/S). Valid for even and odd NxN cubes. */
export function expandAllInnerSlices(alg: string): string {
  return expandGroups(alg).replace(/(^|\s)([mes])(2'?|')?(?=\s|$)/g, (_, space: string, face: string, suffix: string) => {
    const bases: Record<string, string> = { m: "R L' x'", e: "U D' y'", s: "F' B z" };
    const body = bases[face];
    return space + (suffix?.startsWith('2') ? body + ' ' + body : suffix === "'" ? invertMoveString(body) : body);
  });
}
