import { parseCubeAlg } from '@cuberoot/shared/alg-transform';
import { type Alg, Move, Grouping, Commutator, Conjugate } from 'cubing/alg';
import { KTransformation } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import { canonicalize3x3WideMoves, countMoves, tokenizeMoves } from '@cuberoot/shared/alg-notation';
import { getCube3, invertAlg, mirrorAlg, simplifyAlg } from '@cuberoot/shared/recon/cube3';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import type { QueryScope } from './site_assistant_context.js';
import { z } from 'zod';

const sequence = z.string().trim().min(1).max(480);
export const verifyCubeMovesCall = z.object({
  tool: z.literal('verify_cube_moves'),
  setup: sequence.optional(),
  algorithm: sequence,
  comparison: sequence.optional(),
}).strict();

export type VerifyCubeMovesCall = z.infer<typeof verifyCubeMovesCall>;
type CubeOrder = 2 | 3 | 4;

function cubeOrder(question: string): CubeOrder | undefined {
  const orders = new Set<number>();
  for (const [, first, second, third] of question.matchAll(/(?<!\d)(\d{1,2})\s*[x×]\s*(\d{1,2})(?:\s*[x×]\s*(\d{1,2}))?(?!\d)/gi)) {
    if (first !== second || (third && first !== third)) return;
    orders.add(Number(first));
  }
  for (const [, value] of question.matchAll(/([二三四五六七八九十]|\d+)\s*阶/g)) {
    orders.add(/^\d+$/.test(value) ? Number(value) : '一二三四五六七八九十'.indexOf(value)+1);
  }
  if (orders.size > 1 || /SQ-?1|Pyraminx|Skewb|Megaminx|斜转|五魔方|金字塔/i.test(question)) return;
  const [size = 3] = orders;
  if (size === 2 || size === 3 || size === 4) return size;
}

// A reported attempt is context for a diagnosis. Keep operands in an explicit
// check (including "for example, does … solve it?"), and any supplied setup.
function requestedMoveText(question: string) {
  // Source code and mathematical function arguments are not executable cube
  // notation. Keep the surrounding prose so a separate explicit check survives.
  if (/\b(?:python|import random|import pygame)\b/i.test(question)) {
    question=question.replace(/```[\s\S]*?(?:```|$)/g,' ').split(/\r?\n/)
      .filter(line=>!/^\s*(?:import |from \w+ import |(?:class|def) \w+|[\w.]+\s*=|(?:for|if|while) .+:)|^ {4,}/.test(line)).join('\n');
  }
  if (/\b[A-Za-z]\(\s*[URFDLB]['′2]?\s*,/.test(question) && /\bfunction\b|函数/i.test(question) && /order|repetit|how many times|周期|重复/i.test(question) &&
      !/\b(?:verify|simulate|compare|check) (?:this|the|these)|验证这|模拟这/i.test(question)) return '';
  const background = /\b(?:for (?:example|instance)|e\.g\.|(?:I|we) (?:have )?(?:tried|used|found)|(?:cannot|can't|couldn.t) seem to solve it using|the tutorial (?:uses|shows))\b|例如|比如|举例|我(?:之前|刚才|曾经)?(?:试过|尝试|用过)|教程里(?:用|举例)/i;
  if (!background.test(question)) return question;
  const parts = question.split(/(?<=[.!?。！？；;])\s+|(?<=[。！？；;])|[,，]\s*(?=(?:but |now |please |请|现在|再验证|但))/u);
  const operation = /\b(?:verify|check|simulate|test|compare)\b|\b(?:does|will|would)\s+(?:this|that|it|the sequence|doing|applying)\b|\b(?:does|will|would)\s*[`“"(]|\bis (?:it|this|that) equivalent\b|验证|校验|模拟|比较|是否(?:等价|复原)|能否(?:还原|复原)/i;
  const literalQuestion = /\b(?:does|will|would)\s+[URFDLBMES](?:w|2|['′’])?(?=\s|$)/;
  const requested = parts.filter(part => !background.test(part) || operation.test(part) || literalQuestion.test(part) || /(?:starting (?:position|state)|\bsetup\b|起始局面|初始打乱)/i.test(part));
  // A later explicit reference can make an example the requested operand.
  if (requested.some(part => /(?:(?:verify|check|simulate|test) (?:it|that (?:sequence|example))|(?:does|will|would) (?:it|that sequence) (?:solve|restore|return))\b|验证(?:这个例子|上面这串)/i.test(part))
    && parts.length - requested.length === 1) return question;
  return requested.join(' ');
}

export function requestsCubeMoveVerification(question: string) {
  const original = question;
  question = requestedMoveText(question);
  const intent = /(?:验证|校验|核验|检验|检查|对比|比较|等价|能(?:否|不能|不能够)|是否|会不会|一样|试一下)|\b(?:verify|check|test|simulate|compare|equivalent|identical|same|will|does|would|do|can)\b/i;
  const moves = /魔方|[二三四]阶|起始局面|转法|手顺|(?:两套|这[套条]|这[两二]套)公式|\b(?:cube|moves?|algorithms?|scramble|[234]\s*[x×]\s*[234]|[URFDLBMESxyz](?:w)?[2']?)\b/i;
  const goal = /能否还原|能不能还原|是否还原|能还原|还原吗|复原|归位|等价|(?:终态|状态|局面|结果).{0,8}(?:一样|相同|不同|一致|相等)|(?:一样|相同|不同|一致|相等).{0,8}(?:终态|状态|局面|结果)|\b(?:solv(?:e[ds]?|ing)|equivalent|identical|(?:same|different)\s+(?:(?:final|ending)\s+)?(?:state|pattern|result|position|stickers?))\b/i;
  const stateEquality = /\b(?:final|ending)[ -]state (?:equality|equivalence)\b/i;
  if (!intent.test(question) || !moves.test(question) || !(goal.test(question) || stateEquality.test(question))) return false;
  const order = cubeOrder(original);
  if (!order) return false;
  // Establish that the user wants the effect of a concrete operation before
  // asking the notation parser for operands. In prose, x is often a variable
  // and [R,U,...] can be the alphabet of a random walk.
  const request = /验证|校验|核验|模拟|对比|比较|等价|\b(?:verify|test|simulate|compare|equivalent|identical)\b/i.test(question);
  const alphabet = /(?:动作集|候选动作|随机(?:选|抽)|\b(?:set|pool|list|choice) of (?:possible |allowed )?(?:moves|turns)|\b(?:random|sample|pick|choose)\b[^.!?。]{0,100}\b(?:from|set)\b)/i;
  if (alphabet.test(question) && !/(?:验证|模拟|比较)(?:这|下)|\b(?:verify|simulate|compare) (?:this|these|the following)\b/i.test(question)) return false;
  const literal = /[`“「"(（\[]\s*(?:(?:[URFDLBMES]{1,8}|[xyz])(?:w|2|['′’])?(?=[\s,:'′’2)）\]`”」"]|$))/u;
  const action = /(?:这(?:串|套|条)(?:转法|公式|手顺)|从复原态(?:做|转)|\b(?:[Dd]oes|[Ww]ould|[Ww]ill|[Cc]an|[Aa]pply|[Aa]pplying|[Aa]fter|[Ss]etup)\s+(?:the sequence\s+)?[URFDLBMES](?:w|2|['′’])?(?=\s|$))/u;
  const malformedWide = /(?<![a-z0-9])(?:\d+(?:-\d+)?)?[URFDLBMES]w(?:2|['′’])?(?![a-z0-9])/iu;
  // Quoted algebraic variables are not whole-cube rotations unless the
  // question actually asks to turn/verify them.
  const operands = suppliedSequences(question, order);
  if (!request && /(?:number|variable|次数|变量).{0,10}[`“"「]?[xyz][`”"」]?\b|\b[xyz] times\b/i.test(question)
    && !/\b(?:rotate|rotation|apply this sequence)\b|转体|执行这串/i.test(question)) return false;
  const moveText = literal.test(question) || action.test(question) || malformedWide.test(question);
  if (!moveText && /(?:局面|状态|配置|\b(?:states?|positions?|configurations?)\b)/i.test(question)
    && /(?:距离|最少.{0,4}步|最短|\b(?:distance|diameter|complexity|arbitrary|at most|minimum|maximum)\b)/i.test(question)) return false;
  if (operands === undefined) return moveText && (request || /能否|是否|还原吗|\b(?:does|will|would)\b/i.test(question));
  if (!operands.length) return false;
  if (!request && !moveText && !/(?:终态|最后的状态).{0,9}(?:一样|相同|不同|一致)/.test(question)) {
    return operands.some(span => span.alg.includes(' ') && /还原|复原|终态|\bsolve[ds]?\b/i.test(question.slice(span.end,span.end+50)));
  }
  if (operands.every(span => /^[xyz]$/.test(span.alg)) && /变量|任意|次数|\b(?:number|times|variable|any algorithm|arbitrary)\b/i.test(question)
    && !/转体|转动|转法|\b(?:rotation|rotate|verify|simulate)\b/i.test(question)) return false;
  return true;
}

const normalizePrimes = (value: string) => value.replace(/[’′]/g, "'");
const supportedMove = /^(?:[URFDLB]w?|[urfdlbMESmsexyz])(?:[2']|2')?$/;
const pocketTurn = /^(?:2?[URFDLB]w|[URFDLBurfdlbxyz])(?:[2']|2')?$/;
const fourTurn = /^(?:(?:2)?[URFDLB]|(?:[23]|2-3)?[URFDLB]w|[urfdlbxyz])(?:[2']|2')?$/;

function plainCubeAlg(value: string, order: CubeOrder = 3) {
  const legalMove = order === 3 ? supportedMove : order === 2 ? pocketTurn : fourTurn;
  if (/[()[\]]/.test(value)) {
    const normalized = normalizePrimes(value);
    if (normalized.length > 480 || !/^[URFDLBMESurfdlbmesxyzw\d',:\s()[\]-]+$/.test(normalized)) return;
    try {
      const tree = parseCubeAlg(normalized);
      // Bound the expanded leaf count before iterating any repetitions. Reject
      // empty subtrees too: repeating an empty group can consume unbounded work.
      function size(alg: Alg): number {
        let total = 0;
        for (const node of alg.childAlgNodes()) {
          if (node instanceof Move && legalMove.test(node.toString())) total++;
          else if (node instanceof Grouping) total += size(node.alg) * Math.abs(node.amount);
          else if (node instanceof Commutator) total += 2*(size(node.A)+size(node.B));
          else if (node instanceof Conjugate) total += 2*size(node.A)+size(node.B);
          else return Infinity;
          if (total > 120 || !Number.isFinite(total)) return Infinity;
        }
        return total || Infinity;
      }
      if (!(size(tree) <= 120)) return;
      return [...tree.experimentalLeafMoves()].map(move => move.toString()).join(' ');
    } catch { return; }
  }
  const { moves, junk } = tokenizeMoves(normalizePrimes(value));
  if (junk.length || moves.length === 0 || moves.length > 120 || moves.some(move => !legalMove.test(move.raw))) return;
  return moves.map(move => move.raw).join(' ');
}

/** Accept complete sequences only. A model may label the supplied inputs, never rewrite them. */
type SuppliedSequence = { alg: string; start: number; end: number };

// Reserve a supplied operand for the verified executor even when the
// question has additional requirements outside its operation vocabulary.
export function hasMoveOperands(question:string){
  return /[URFDLBMESurfdlbmesxyz]/.test(question) &&
    !!suppliedSequences(question,cubeOrder(question))?.length;
}

function suppliedSequences(question: string, order: CubeOrder = 3) {
  const sequences: SuppliedSequence[] = [];
  let invalidQuote = false;
  let unquoted = normalizePrimes(question).replace(/`([^`\n]+)`|"([^"\n]+)"|“([^”\n]+)”|「([^」\n]+)」/g,
    (match, code: string, double: string, curved: string, angle: string, start: number) => {
      const alg = plainCubeAlg(code || double || curved || angle, order);
      if (alg) sequences.push({ alg, start, end: start + match.length });
      else invalidQuote = true;
      return '|'.padEnd(match.length);
    });
  if (invalidQuote || /[`“”「」]/.test(unquoted)) return;
  if (order !== 3) unquoted = unquoted.replace(/(?<!\d)[24]\s*[x×]\s*[24](?:\s*[x×]\s*[24])?(?!\d)/gi, match => ' '.repeat(match.length));
  const groupStart = /[([](?=\s*(?:(?:\d+(?:-\d+)?)?[URFDLBMESurfdlbmesxyz][URFDLBMESurfdlbmesxyzw2']*(?=[\s,:()[\]]|$)|[([]))/g;
  for (let match; (match = groupStart.exec(unquoted));) {
    const start = match.index;
    let depth = 1, end = start + 1;
    while (depth && end < unquoted.length) {
      const c = unquoted[end++];
      if (c === '(' || c === '[') depth++;
      if (c === ')' || c === ']') depth--;
    }
    if (depth) return;
    end += /^\d*'?/.exec(unquoted.slice(end))![0].length;
    const alg = plainCubeAlg(unquoted.slice(start,end), order);
    if (!alg) return;
    sequences.push({alg,start,end});
    unquoted = unquoted.slice(0,start) + '|'.repeat(end-start) + unquoted.slice(end);
    groupStart.lastIndex = end;
  }
  // Unconsumed notation delimiters could hide a malformed operand.
  const prose = unquoted.replace(/\((?:\s*3\s*[x×]\s*3\s*|[a-z]{3,}(?: [a-z]{2,})*)\)/g,'');
  if (/[()[\]（）［］]/.test(prose)) return;
  // An unsupported standalone move next to a group must not be silently
  // dropped from the verification. English 'I' is a pronoun in prose.
  if (sequences.length && /(?<![A-Za-z0-9])[CGHJKNOPQTVWXYZ](?:2'?|')?(?![A-Za-z0-9])/.test(prose)) return;
  const add = (start: number, end: number) => {
    const alg = plainCubeAlg(unquoted.slice(start, end), order);
    if (alg) sequences.push({ alg, start, end });
  };
  let start = 0, end = 0;
  for (const token of unquoted.matchAll(/[A-Za-z0-9'_-]+/g)) {
    // A prose word such as "use" or "Use" is not a series of compact moves.
    // Recognized single turns such as Rw are still valid outside quotes.
    const wordLike = /^[A-Za-z][a-z]+$/.test(token[0]) && !supportedMove.test(token[0]);
    const alg = wordLike ? undefined : plainCubeAlg(token[0], order);
    if (!alg && order !== 3 && !wordLike && /^(?=.*[URFDLBMESurfdlbmesxyz])[URFDLBMESurfdlbmesxyzw\d'-]+$/.test(token[0])) return;
    if (!alg) {
      if (end > start) add(start, end);
      end = start = token.index + token[0].length;
      continue;
    }
    if (end === start || unquoted.slice(end, token.index).trim()) {
      if (end > start) add(start, end);
      start = token.index;
    }
    end = token.index + token[0].length;
  }
  if (end > start) add(start, end);
  const ordered: SuppliedSequence[] = [];
  for (const span of sequences.sort((a,b)=>a.start-b.start)) {
    const previous = ordered.at(-1);
    const connector = previous && question.slice(previous.end,span.start).trim();
    // "U then F" is ordered notation; plain "U and F" can be two candidates.
    const adjacent = previous && connector === '' && !/[`"“「]/.test(question.slice(previous.start,span.end));
    if (previous && (adjacent || /^(?:(?:and )?then|followed by|后|接着|然后|再(?:转|做)?)$/i.test(connector ?? ''))
      && !suppliesSetup(question,previous)) {
      const alg = plainCubeAlg(previous.alg+' '+span.alg, order);
      if (!alg) return;
      ordered[ordered.length-1]={alg,start:previous.start,end:span.end};
    } else ordered.push(span);
  }
  return ordered;
}

function suppliesSetup(question: string, span: SuppliedSequence) {
  const before = question.slice(Math.max(0, span.start - 60), span.start);
  const after = question.slice(span.end, span.end + 64);
  return /(?:初始|起始|开始)(?:局面|状态)?(?:是|为)?[：:\s]*$|(?:打乱(?:是|为)?|摆成|从)[：:\s]*$|\b(?:setup|scramble|starting (?:state|position))\s*(?:(?:is|from|of|sequence)\s*)?[:：\s]*$/i.test(before)
    || /(?:已(?:经)?|刚(?:刚)?|先)(?:把(?:[二三四]阶|魔方)(?:魔方)?)?\s*(?:摆到|转到|转成|做完)\s*$/i.test(before)
    || (/\b(?:from|after)\s*$/i.test(before) && /\b(?:back to (?:the )?solved|solves?|return(?:s)? to (?:the )?solved|compare)\b/i.test(question))
    || /^\s*(?:作为(?:初始|起始|打乱)|开始|as (?:the |a )?(?:(?:shared|common) )?(?:3\s*[x×]\s*3 )?(?:setup|scramble|starting (?:setup|state|position))\b)/i.test(after);
}

function needsComparison(question: string) {
  return /(?:两|二|2)(?:套|条|组).{0,14}(?:转法|公式|序列)|(?:终态|(?:最终|最后)的?(?:状态|局面|结果)).{0,8}(?:一样|相同|不同|一致|相等)|等价|\b(?:equivalent|compare the two|compare both|(?:two|both) (?:algorithms|sequences))\b/i.test(question)
    && !/(?:与|和|跟|是否与)(?:原|出发|开始|起始|初始)?(?:朝向的)?(?:复原态|复原状态)|\b(?:as|to) (?:a |the )?solved (?:state|position)\b/i.test(question);
}

function suppliedMoveCall(question: string): (VerifyCubeMovesCall & { order: CubeOrder }) | undefined {
  const order = cubeOrder(question);
  if (!order) return;
  question = requestedMoveText(question);
  const supplied = suppliedSequences(question, order);
  if (!supplied) return;
  const setups = supplied.filter(span => suppliesSetup(question, span));
  if (setups.length > 1) return;
  const setup = setups[0]?.alg;
  const moves = supplied.filter(span => span !== setups[0]);
  if (moves.length < 1 || moves.length > 2 || (moves.length === 1 && needsComparison(question))) return;
  if (!setup && !/从复原|\bfrom (?:a |the )?solved\b/i.test(question)
    && /打乱为|摆成|从.{0,12}(?:打乱|当前|照片|局面)|\b(?:given scramble|current state|scrambled state|from the photo|(?:from|after) (?:the )?setup)\b/i.test(question)) return;
  return { tool: 'verify_cube_moves', order, setup, algorithm: moves[0].alg, comparison: moves[1]?.alg };
}

export function moveVerificationInputHelp(lang: 'en' | 'zh', question = ''): AssistantAnswer {
  const order = cubeOrder(question);
  if (order === 2 || order === 4) return { answer: {
    zh: `请用反引号分别标出完整的 ${order}×${order} 转法和起始打乱。支持外层、宽层和转体${order === 4 ? '，四阶也支持 2R 一类的内层记号' : ''}。每串展开后可验证 1–120 步。`,
    en: `Use backticks around each complete ${order}×${order} sequence and setup. Face, wide and rotation moves are supported${order === 4 ? ', including inner turns such as 2R' : ''}. Each expanded sequence may contain 1–120 moves.`,
  }[lang], sources: [] };
  if (/[([（［]\s*[URFDLBMESurfdlbmesxyz](?:w)?(?:2|['’′])?(?=[\s'’′2,:[\])）］])/u.test(question)) {
    return { answer: {
      zh: '请核对转法中的括号、重复次数和动作符号。每串展开后可验证 1–120 步。',
      en: 'Check the delimiters, repeat counts and moves. Each expanded sequence must contain 1–120 moves.',
    }[lang], sources: [] };
  }
  return {
    answer: {
      zh: '请用反引号分别标出要验证的三阶转法，例如 `R U R′ U′`。比较时请给出两套完整转法；如果起始局面不是复原态，也请给出摆出该局面的转法。支持基本转动、宽层、中层和转体。',
      en: 'Put each complete 3×3 sequence in backticks, for example `R U R′ U′`. For a comparison, provide both sequences. If you are starting from a scrambled state, include its setup sequence. Face, wide, slice, and whole-cube turns are supported.',
    }[lang],
    sources: [],
  };
}

export async function verifyAssistantCubeMoves(call: VerifyCubeMovesCall, question: string, lang: 'en' | 'zh', signal: AbortSignal): Promise<AssistantAnswer | undefined> {
  const supplied = suppliedMoveCall(question);
  if (!supplied) return;
  const provided = [supplied.algorithm, supplied.comparison].filter(Boolean).sort();
  const algorithm = plainCubeAlg(call.algorithm, supplied.order);
  const comparison = call.comparison && plainCubeAlg(call.comparison, supplied.order);
  if (!algorithm || (call.comparison && !comparison)
    || (call.setup ? plainCubeAlg(call.setup, supplied.order) : '') !== (supplied.setup ?? '')) return;
  const used = [algorithm, comparison].filter(Boolean).sort();
  if (provided.length !== used.length || provided.some((value, index) => value !== used[index])) return;
  return simulateCubeMoves(supplied, lang, signal, question);
}

export function verifySuppliedCubeMoves(question: string, lang: 'en' | 'zh', signal: AbortSignal) {
  const supplied = suppliedMoveCall(question);
  return supplied && simulateCubeMoves(supplied, lang, signal, question);
}

/** Prove a single cubie orientation constraint from the puzzle's face generators.
 * Only take the standalone diagnostic; compound questions keep their checklist. */
export async function singleOrientationAnswer(question: string, lang: 'en'|'zh', signal: AbortSignal): Promise<AssistantAnswer|undefined> {
  const english = /^(?:why (?:is|isn't)|(?:is|can)) (?:just |exactly )?(?:one|a single) (twisted corner|flipped edge) (?:not (?:a )?|an? |be )?(?:possible|impossible|valid|solvable|solved|fixed)(?: (?:position|state))? (?:on|of) (?:an? |the )?(?:(?:standard )?3\s*[x×]\s*3(?:\s*[x×]\s*3)?(?: (?:rubik['’]s )?cube)?|rubik['’]s cube)(?: (?:with (?:all|the) (?:other pieces|rest) solved|by legal turns))?[?.!]*$/i;
  const chinese = /^(?:为什么)?(?:标准)?三阶(?:魔方)?(?:其余(?:都|全部)?(?:已)?(?:还原|复原)[，,])?(?:只|单独)(翻一(?:个|条)?棱|扭一(?:个)?角)(?:块)?(?:可(?:以|能)吗|能(?:否|不能)复原|为什么无解|不能复原|是否合法)[？?。]*$/u;
  const match = english.exec(question.trim()) ?? chinese.exec(question.trim()) ??
    /^三阶(?:魔方)?用合法转动(?:能否|能不能)(?:只|单独)(翻一(?:个|条)?棱|扭一(?:个)?角)(?:块)?[，,](?:别的|其余)(?:块)?(?:都|全)(?:复原|还原)[？?。]*$/.exec(question.trim());
  if (!match) return;
  const corner = /corner|角/i.test(match[1]);
  const orbit = corner ? 'CORNERS' : 'EDGES';
  const modulus = corner ? 3 : 2;
  const solved = (await getCube3()).defaultPattern();
  signal.throwIfAborted();
  const invariant = ['R','L','F','B','U','D'].every(move =>
    solved.applyAlg(move).patternData[orbit].orientation.reduce((sum,value)=>sum+value,0) % modulus === 0);
  if (!invariant) return;
  return {answer: lang==='en'
    ? 'With everything else solved, '+(corner?'one twisted corner':'one flipped edge')+' is unreachable by legal turns. Each of the six face turns preserves the total '+(corner?'corner twist modulo 3':'edge flip modulo 2')+', so any sequence preserves it too. Check the other pieces first. If this is the only defect, '+(corner?'physically restore the corner’s orientation.':'physically reorient the edge.')
    : '若其他块均已复原，'+(corner?'单角扭转':'单棱翻转')+'无法靠合法转动复原。六个面转都保持'+(corner?'角扭总和模 3':'翻棱总和模 2')+'不变，任意转序也一样。先检查其余块；若这是唯一异常，需要将该块的物理朝向复位。',sources:[]};
}

export function hasExplicitCubeMoveCheck(question: string) {
  const order = cubeOrder(question);
  return (order === 2 || order === 4) && requestsCubeMoveVerification(question);
}

// Verified examples for open-ended explanations. Other user-specified operands
// still go through the planner; these counts describe only these two examples.
export async function notationExampleEvidence(question:string):Promise<string|undefined> {
  if (!/交换子|对易子|commutator/i.test(question) || !/共轭|conjugat/i.test(question)) return;
  const solved=(await getCube3()).defaultPattern();
  const examples=["R U R' U'","R U R'"].map(alg=>{
    const result=solved.applyAlg(alg);
    const counts=['CORNERS','EDGES'].map(orbit=>{
      const before=solved.patternData[orbit], after=result.patternData[orbit];
      return after.pieces.filter((piece,i)=>piece!==before.pieces[i] || after.orientation[i]!==before.orientation[i]).length;
    });
    return alg+' changes '+counts[0]+' corners and '+counts[1]+' edges';
  });
  return 'A commutator [A,B] expands to A B A^-1 B^-1. A conjugate [A:B] expands to A B A^-1. With A=R and B=U, the cube engine verifies: '+examples.join('; ')+'. Use these examples if compatible with the requested operands. Explain that a commutator measures failure to commute: it is the identity if A and B commute, otherwise its support depends on A and B and can be large. A conjugate relocates the action of B under the setup A. Never assert that either construction necessarily changes few pieces or is more localized. Only add piece counts when requested.';
}
function moveAction(alg: string, suffix: string, title: string, setup?: string, order: CubeOrder = 3) {
  return { id: 'cube-move-check:' + suffix, title,
    href: '/sim?' + new URLSearchParams({ puzzle: String(order), anchor: 'start', ...(setup ? { setup } : {}), alg }).toString() };
}

const forEngine = (alg: string) => canonicalize3x3WideMoves(alg).replace(/\b[mse]/g, move => move.toUpperCase());

type FormulaScope = Extract<QueryScope, { kind: 'formula' }>;
type FormulaOperation = FormulaScope['operations'][number];

/** A single verified operation on a standalone user operand. */
export function suppliedFormulaRequest(question: string): { operation: FormulaOperation; alg: string } | undefined {
  const request = formulaConversationRequest(question);
  if (request?.operations.length === 1) return {alg: request.alg, operation: request.operations[0]};
}

const mirrorPlanes = [
  ['M', /左右|left[- /]right/i], ['E', /上下|up[- /]down|top[- /]bottom/i],
  ['S', /前后|front[- /]back/i],
] as const;

// A replacement operand without an explicit metric may inherit the last
// operation only when the remaining words actually request that substitution.
const replacementCue = /换|替|改(?:成|为|练)|同(?:样|方向|口径)|条件(?:相同|不变|照旧)|沿用|仍(?:照|用|按|只看)|照(?:旧|刚才)|刚才.{0,5}方向|方向.{0,4}(?:不变|不动)|还用|镜面不动|再(?:算|数)|其余|其他沿用|照搬|都保留|改算|仍要|两(?:个)?(?:指标|统计项)|同样的两项|方法不动|问题不变|还是数|这个方向|\b(?:instead|replace|same|new sequence)\b/i;
const extraFormulaTask = /为什么|原理|解释|证明|几步|步数|转角|公式名|哪一类|叫什么|哪些(?:块|角|棱)|哪几个|分别是哪|具体(?:位置|编号)|手法|建议|教程|链接|视频|动画|打开|打印|报名|比赛|选手|天气|价格|手表|训练计划|颜色|奇偶性|翻转数量|最短|最优|中心块|顶层|底层|某个|求逆|逆序|等价|时钟|魔表|八面体|计划|HTM|QTM|why|explain|also show me how|inverse|link|algorithm name/i;

// Source references describe operands. Remove them before looking for operations:
// “这次镜像的输入，求周期” asks for a period, not another mirror as well.
const inputReference = /(?:(?:这次|上次|上一步|上一轮|上一问|刚才参与)?(?:第[一二两]次|第[一二两]步)?镜像(?:时用)?的输入(?:公式)?|第[一二两]步的输入|别把上次镜像结果当输入)/g;
// Require a reference to an existing answer or a result explicitly supplied as
// input. “给我一个前后镜像版本” requests a new result, not the previous output.
const answerTime = '(?:上(?:一)?(?:步|次|轮|条|问|回|行|个|句|版)|前一(?:条|版|答|问|步)|上面|此前|方才|先前|前面|最近|最新|最后|刚(?:刚|才)?|这份|这个|那份)';
const artifact = '(?:镜像(?:后)?的?)?(?:成品|产物|结果|输出|答案|版本|公式|手顺|动作串?|转法|底稿|串|条|版|套|行|镜像)';
const article = '(?:的|了|那|这|最后|最新|新|一|份|个|条|版)*';
const speaker = '(?:你(?:的)?|(?:手顺|公式)(?=映出来)|' + answerTime + ')(?:你|的|刚刚?|才|最后|一次|那份|前面|新|最新|回复里)*';
const produced = '(?:返回|返还|返给我|回给我|回我|回|给我|给出|给|生成|产生|所得|得到|得出|加工好|写(?:下|出(?:来)?)?|(?:做|翻|照|算|变换?|映|转|镜像)(?:好|完|出(?:来)?))';
// A possessive phrase or completed action can name the output without saying
// when it was produced. Require a product noun, so a request to produce a new
// mirror ("帮我生成一个镜像") does not silently reuse the last output.
const ownedAnswer = new RegExp('(?:你的?|前一|上(?:一)?|最近的?)' + article + '(?:答案|答复|回复|输出|成品)(?:里|中)?(?:的)?(?:镜像)?');
const completedProduct = new RegExp('(?:(?:做|写|改写?|列|贴|翻|映|算|镜射|镜像|照镜子|变换?)(?:好|出(?:来)?|过|完|到)(?:一次|以后)?|生成|产生|交给我|得到)的' + article + artifact);
// A result described as the object of a calculation names an operand. The
// same noun following "给我一个左右镜像" instead names the requested product.
const referencedProduct = new RegExp(
  '(?:[这那上](?:个|串|份|条|版)|最后一次|当前的?|目前的?|最新那份|第二遍)'
  + '(?:镜像|镜射)(?:出来|之后|后)?(?:的|给出的)?(?:成品|成稿|输出|结果|转序|答案|产物|那份|那版|(?=转一遍|做一遍))'
);
const deliveredSequence = new RegExp(
  '(?:你(?:刚才?|才|上(?:一)?条|上面)?|刚才?|上(?:一)?条)(?:写给我|发(?:给我|回来|过来)?|回给我|给(?:我)?|输出|算(?=的))'
  + '(?:的|过|了)*' + article + '(?:最新)?' + artifact
);
// Resolve references by who supplied the operand. In particular, the verb
// between “你” and “的公式” may be 列、贴、改写 or another description of the
// previous answer. Do not cross a clause, a new subject, or an instruction.
const referenceHead = '(?:镜像(?:后)?的?)?(?:成稿|成品|镜像|结果|输出|答案|版本|公式|手顺|动作串?|转序|转法|整串|串|条|版|套|行)';
const relativeArticle = '(?:那|这|整|新|一|份|个|条|版)*';
const relativeModifier = '(?:(?:给我|回我)|[^你我请帮想要能把将，。；？！,:：]){0,14}';
const assistantOperand = new RegExp('(?<!给)你' + relativeModifier + '的' + article + referenceHead);
const priorOperand = new RegExp('(?:刚才?|方才|先前|上一?(?:步|轮|条|次|回|句))'
  + '(?!的|问的|[^，。；？！,:：]{0,8}(?:输入|录入|贴进|录进|替换|换进))' + relativeModifier + '(?:的|出来)' + relativeArticle + referenceHead);
const mirrorNoun = /(?:插问|问(?:周期|遍数)?)(?:之|以)?前的(?:成品|镜像(?:版|结果|成品)?)|(?:你的|你(?:的)?上一份)镜像(?=出发|开始|再|接着)|(?:^|从|以|用|取|对|拿|看|在|插问前的|之前的|以前的)(?:你(?:的)?|这份|那份|最后的)?镜像(?:后)?的?(?:结果|成品|成稿|输出|版本|手顺|答案|产物)/;
const outputReferences = [
  /(?:最后|最近|之前)?(?:那|这)(?:一)?次(?:镜射|镜像)(?:之后|出来)?的(?:结果|输出|成品)/,
  assistantOperand, priorOperand, mirrorNoun, /镜像后的成稿|镜像回复里的(?:转法|串|公式)/, referencedProduct, deliveredSequence,
  // Consume the entire operand phrase so its noun ("镜像") does not become
  // an additional operation when the user only asks for statistics.
  new RegExp(speaker + produced + '(?:出|来|过)*' + article + artifact),
  new RegExp(answerTime + '(?:的)?(?:回复|回答|答复|答案)(?:(?:里|中)?(?:给出|给我)?的?)?' + article + '(?:' + artifact + ')?'),
  new RegExp(answerTime + article + '(?:镜像|镜射)(?:后|完)?(?:所得|的?(?:结果|答案|输出|成品|产物|版本|公式|串|版)|(?=的?(?:角|棱)|[。，,？?]|$))'),
  new RegExp(answerTime + '(?:的)?(?:输出(?:的镜像公式)?|转法|成品|结果)'),
  /镜像(?:的|后的)?(?:成品|产物)|你的成品|(?:对|用|拿|看|算)(?:刚才的|那份|这份)?成品/,
  /(?:刚才|之前|前)(?:做完|做好)(?:镜像|镜射)?的(?:那|这)(?:版|条|串)(?:镜像)?|(?:做|翻)好的(?:那|这)(?:版|条|串)镜像/,
  /(?:用|拿|把|以)(?:上次的?|刚才的?)?镜像(?:结果|输出)|上(?:一)?(?:轮|次)的?镜像(?=当|作为|为|继续|再)/,
  ownedAnswer, completedProduct, /(?:那个|这个|那份|这份)(?:答案|成品)(?=再|接着|继续|做|转|的角|的棱)/,
  /(?:这|那|上(?:一)?|前一)(?:份|条|个|步|次|回|版)(?:的)?镜像(?:后)?(?:的?(?:手顺|答案|转法|结果|成品|输出)|(?=直接拿|再|接着|继续))/,
  /(?:the )?(?:previous|last) (?:mirror(?:ed)? (?:result|sequence)|output)/i,
];
// Names of the user-supplied operand can survive many derived transforms.
// “刚才镜像的输入” refers to the preceding operation, handled separately above.
const originalReference = /我给你的输入(?:本身)?|(?:换的|新的)输入本身|(?:我手上)?起初那一串|原手顺|(?:刚|新|后)(?:贴进|录进)(?:去|来)的(?:新)?(?:手顺|公式|那条)|源公式|原题(?:那|的)?(?:串|手顺|公式)?|(?:最初那版|第[二两]个)输入|原始(?:的)?(?:那|这)(?:串|条|版)|(?:回|看|用|按|算)(?:到)?新输入|新输入(?:本身|原样)|(?:底稿|原式)|(?:最初|最早)的(?:手顺|公式)|原始(?:手顺|公式|动作|版本)|原(?:串|稿|版|公式)|(?:最初|原先|最开始)(?:的)?输入|我(?:一开始|最初|第二次)(?:给|发|写)的(?:手顺|公式|那串)|(?:我(?:自己|本人)?|最初|原先|最开始|后来|后(?=贴|录|输入|写|发|给|敲|抄)|第二次|一开始)[^你，。；,]{0,9}(?:贴|录入|录|输入|写|敲|打出?|抄给|抄|发|给)(?:下|来|的|进来|进去|过来|给你|过)*(?:第[一二]条)?(?:那|这|一|套|份|个|条|串|手顺|公式|动作|版本|转法){1,7}|第二(?:道题?|套)(?:的)?原版|original (?:sequence|input|algorithm)/i;
const pastMetric = /周期那一问之前|(?:算|问)(?:完)?(?:周期|遍数)(?:之)?前|(?:算(?:完)?|问完|插问完|看完)?周期(?:说完了?|前(?=做)|看完了?|问完了?|算完了?|问题前|[之以]前)|(?:算完|问完|看完|先暂停)周期|周期先放下|先暂停镜像/g;
const periodMetric = /(?:回原样|还原|复原)(?:所需|需要|的)?遍数|周期|几遍|多少遍|哪一遍|第几次|第几遍|几轮|几次|多少次|重复次数|复原(?:所需)?遍数|period|repetitions?/i;
const movedMetric = /位置变了|位移|换了?(?:几|多少)个?位置|移位|挪位|挪动|(?:挪|移)走|换位|错位|离开|不在原|换(?:了)?位置|变了位置|位置变化|(?:挪|移|动)(?:了|动)?(?:几|多少)|(?:位置|动了).{0,8}(?:几|数量)|moved|displaced|out of place/i;
const cycleMetric = /非平凡|几元循环|(?:循环|轮换).{0,5}(?:长度|多长)|长度.{0,5}循环|置换[^。？！]{0,32}长度|cycle lengths?/i;
// Once a concrete replacement is supplied, a reference to the preceding
// columns or question carries the complete operation list onto the new input.
const previousMeasures = /(?:那对|前一个问题的|上问的)统计|两种数|数据项|(?:一样|同样|刚才|上(?:一|个)?(?:问|题)?)(?:的)?(?:数据|问法|两项)|两(?:个|种)?(?:栏|列|项|样|量|指标|统计|(?:统计)?(?:结果|口径))|一对指标|那组统计|(?:同一?个|照上道的)问法|(?:[这那](?:套|组)|同样的?|一样的?|上(?:一|个|面)(?:问|题)?的?|前一(?:题|问)的?)(?:统计|口径|指标|要求|问题|问法)|(?:指标|要求)(?:都)?(?:留着|跟前题|照旧|不变)/;
const negatedMeasure = /(?:先不|不要|不用|不做|不再|不求|不问|不看|别)(?:做|看|算|问|用)?(?:镜像|翻面|遍数|重复|次数|周期)|(?:遍数|次数|周期)先(?:放一放|放下|不问)/g;

// A standalone noun phrase can identify the operand independently of the action
// in the next clause. Do not consume clauses that request a calculation.
function operandClause(clause: string): 'root' | 'output' | undefined {
  if (clause.length > 38 || /求|核对|统计|算一下|给个|帮|做个|多少|周期|移位|长度|前后|左右|上下/.test(clause)) return;
  if (/(?:我(?:自己)?[^你，]{0,10}(?:贴|交|抄|录|敲|输入|写|发)|用户给|没(?:有)?(?:动|翻)|未(?:变换|镜像)|源(?:手顺|动作|算法)|输入原)/.test(clause)) return 'root';
  if (/(?:镜(?:面|像|射)|照镜子|翻(?:过|完|好))[^，]{0,12}(?:稿|品|版|输出|结果|动作|手顺|那条)|(?:从你|你刚|你上|你交)[^，]{0,14}(?:稿|版|行|品|串)/.test(clause)) return 'output';
}

export function formulaConversationRequest(question: string, previous?: FormulaScope): FormulaScope | undefined {
  const explicitPieceStats = movedMetric.test(question) && cycleMetric.test(question);
  if (!previous && !explicitPieceStats && !/镜像|镜面|镜射|反射|对称|合并|约掉|连续|抵消|相邻|角|corners?|mirror|reflect|adjacent|consecutive/i.test(question)) return;
  if (question.length > 1200 || extraFormulaTask.test(question) || cubeOrder(question) !== 3) return;
  const spans = suppliedSequences(question);
  if (!spans || spans.length > 1 || (!previous && !spans.length)) return;
  const span = spans[0];
  if (span && suppliesSetup(question, span) && !(/^\s*(?:出发|起步|开始)/.test(question.slice(span.end))
    && /镜像|镜射|镜面/.test(question) && !/打乱|局面|状态/.test(question))) return;
  let prose = span ? question.slice(0, span.start) + ' ' + question.slice(span.end) : question;
  prose = prose.replace(/3\s*[x×]\s*3(?:\s*[x×]\s*3)?|3\s*阶/gi, '').replace(inputReference, ' ')
    .replace(/第[二两]次(?=镜像|录入|输入的|发的|给的|贴的)/g, '');
  prose = prose.replace(/刚翻第二次的(?=成品|结果|手顺)/g, '刚翻好的');
  const skipMirror = /镜像(?:步骤|变换)?(?:不必|不用|无需|不要)再?做|跳过(?:之前的)?镜像|(?:不(?:用|要|必|再)|别)(?:(?:给它|再|先|做|翻|沿用|重复|重新|前面的|之前的|原来的)\s*)*(?:镜像(?:变换)?|镜射|翻面)/g;
  // Exclusions describe which steps to drop. Strip those clauses before
  // scanning for mirror axes and numerical measures.
  prose = prose.replace(/(?:没(?:有)?|未)(?:照镜子|镜像|镜射)(?:[之以]前)?的(?=原式|原稿|原版)/g, '');
  if (span) prose = prose.replace(/(?:^|[，,。；;])([^，,。；;？?]+)/g, (part, clause: string) => {
    if (/^(?:略过|跳过|无需|不用|不必|不要|别|不再)/.test(clause) && /镜像|镜面|翻面|周期|方向/.test(clause)
      && !/而|但|只|改|再求|再问/.test(clause)) return ' ';
    if (/^(?:镜面|镜像|翻面)(?:处理|那步|步骤|操作)?(?:就|先)?(?:省掉|免掉|免了|不用了)/.test(clause)) return ' ';
    return part;
  });
  const omitsMirror = skipMirror.test(prose) || (!!span && /(?:略过|跳过|无需|不用|不要|不再)[^，。]{0,10}(?:翻面|镜像)|(?:镜像|镜面)[^，。]{0,5}省掉/.test(question));
  prose = prose.replace(skipMirror, '').replace(/第二遍(?=镜像(?:出|完))/, '最新那份');
  if (/第一条|最早那条|一开始的|哪(?:个|种)(?:方向|镜面)|或者|还是.{0,8}(?:镜像|镜面)|更好|还是要|[\d^=+*/]|(?:两|二|三|四|五|多)(?:次|遍)|\b(?:twice|thrice)\b|\b[A-Z]\b/.test(prose)) return;

  prose = prose.replace(/(?:插问|问|算)(?:完)?(?:周期|遍数)?(?:之|以)?前的(?=镜像|成品|输出|结果)/g, '上次的');
  prose = prose.replace(/(?:不用|别用|不要用|不拿)(?:上次|刚才|上一轮)的?镜像(?:结果|输出|版本)/g, '');
  // In “刚才问的是成品，现在改用新原式”, the first operand is background.
  prose = prose.replace(/(?:刚才|上次|上一问)(?:问|算|用|看)的是[^，。；]{1,20}[，,](?=(?:现在|这次|改用|换回))|(?:不用|别用|不要用)(?:我贴的|我的)?原(?:稿|式|串|版)/g, '').replace(pastMetric, '');
  prose = prose.replace(/别回原(?:式|稿|串)|别动原(?:式|稿|串)[，,]|(?:跳过|不用|别用)(?:刚才的|上次的)?(?:镜像)?成品|(?:镜像)?成品先放着|原(?:式|串|稿|版)先放着|(?:(?:作为|当作?)(?:下一步的|新的)?|(?<!改|换|变)为(?:新的|下一步的))(?:原式|原串|底稿)/g, '');
  const subjects = new Set<'root' | 'output'>();
  if (previous && !span) prose = prose.replace(/(?:^|[，,：:；;])([^，,：:；;。？！?]+)(?=[，,：:；;])/g, (part, clause: string) => {
    const subject = operandClause(clause);
    if (!subject) return part;
    subjects.add(subject);
    return '，';
  });
  const outputReference = !span && outputReferences.find(pattern => pattern.test(prose));
  const originalAlg = span?.alg ?? previous?.originalAlg;
  const asksForOriginal = !span && (subjects.has('root') || originalReference.test(prose));
  const usesOutput = !!outputReference || subjects.has('output');
  if (usesOutput && asksForOriginal) return;
  let alg = asksForOriginal ? originalAlg : span?.alg ?? previous?.alg;
  const previousPlanes = previous?.operations.filter(op => op === 'M' || op === 'E' || op === 'S') ?? [];
  const lastMirror = previous && previousPlanes.length === 1
    ? {alg: previous.alg, plane: previousPlanes[0]} : previous?.lastMirror;
  if (usesOutput) {
    if (!lastMirror) return;
    alg = mirrorAlg(lastMirror.alg, lastMirror.plane).replace(/2'/g, '2');
    if (outputReference) prose = prose.replace(outputReference, ' ');
  }
  if (!alg || !plainCubeAlg(alg)) return;
  prose = prose.replace(negatedMeasure, '').replace(/(?:不(?:是|按|用)|从)\s*(?:左右|上下|前后)\s*(?:方向|镜面)?(?=\s*[,，]?\s*(?:而是|改|换|切))/g, '');
  if (/(?:另外|顺便|并且|以及|同时|还要|还想)(?![^。？；]{0,32}(?:角|棱|移|位置|循环|轮换|长度|镜像|镜面|周期))/.test(prose)) return;

  const ops: FormulaOperation[] = [];
  const axes = mirrorPlanes.map(([op, re]) => ({op, index: prose.search(re)}))
    .filter(match => match.index >= 0).sort((a,b) => a.index - b.index).map(match => match.op);
  const mirror = /镜像|镜射|镜面|镜子|对称|互换|反射|mirror|reflect/i.test(prose);
  if (axes.length) {
    // Accept an axis correction in an active mirror task; exclude ordinary
    // uses of the same words (上下班、前后端、左右手疼 etc.).
    if (!mirror && ((!previousPlanes.length && !((usesOutput || asksForOriginal) && /翻|照|方向|再加工|做一次/.test(prose))) || /上下(?:班|文|限|楼)|前后(?:端|台)|左右(?:眼|手疼)|[秒分米]左右/.test(prose))) return;
    ops.push(...axes);
  } else if (mirror) {
    if (!previousPlanes.length) return;
    ops.push(...previousPlanes);
  }
  const both = /角|corner/i.test(prose) && /棱|edge/i.test(prose);
  const oneOrbit = /角|棱|corner|edge/i.test(prose) && !both;
  const refersToPieces = /各|分别|角棱|复原|还原|移位|挪位|错位|净置换|循环长度|轮换长度|块数|同.{0,4}(?:口径|指标)|重复次数|原串|这串|这条|挪了|displaced|cycle lengths/i.test(prose);
  // An explicit new sequence and both permutation metrics are self-contained,
  // even if the preceding model response could not persist a formula scope.
  const pair = both || (!oneOrbit && ((!!previous && (refersToPieces || !!span)) || (!!span && explicitPieceStats)));
  if (pair && periodMetric.test(prose)) ops.push('period');
  if (pair && movedMetric.test(prose)) ops.push('moved');
  if (pair && cycleMetric.test(prose)) ops.push('cycles');
  if (/(?:相邻|挨在一起|连续|连着|adjacent|consecutive)/i.test(prose) && /同一?面|同层|same[- ]face/i.test(prose)
    && /合并|化简|抵消|约掉|simplify|cancel|combin|merge/i.test(prose)) ops.push('reduce');
  const isMeasure = (op: FormulaOperation): op is 'moved' | 'cycles' | 'period' => op === 'moved' || op === 'cycles' || op === 'period';
  const previousMetrics = previous?.operations.filter(isMeasure) ?? [];
  const lastPair = previousMetrics.length === 2 ? previousMetrics : previous?.lastMeasurePair;
  const wantsPair = /(?:[两双](?:个|种|项|列|栏)?(?:项|列|栏|种|指标|统计|数字|块统计)|两项|那对|一对|成对|两个指标)/.test(prose);
  if (!ops.length && span && lastPair && wantsPair) ops.push(...lastPair);
  if (!ops.length) {
    if (!span || !previous || oneOrbit || (!replacementCue.test(prose) && !previousMeasures.test(prose) && !/相同|同一(?:个)?指标|照办|方法不动|操作保留|方向不变|重复次数|^\s*(?:那)?\s*[呢?？。\s]*$/.test(prose))) return;
    // Inherit the requested measurements, never replay a cancelled transform.
    let carried = previous.operations;
    if (/统计|指标|两(?:栏|列)/.test(prose)) {
      carried = carried.filter(op => op === 'moved' || op === 'cycles' || op === 'period');
    } else if (omitsMirror) {
      carried = carried.filter(op => op !== 'M' && op !== 'E' && op !== 'S');
    }
    if (!carried.length) return;
    ops.push(...carried);
  }
  // Retain the last unambiguous mirror across a read of the same formula.
  // Replacing the operand or displaying several mirrors starts a new reference.
  const retainMirror = lastMirror && !span && !axes.length && !ops.some(op => op === 'M' || op === 'E' || op === 'S');
  // Preserve the two-column analysis across an intervening period or mirror.
  // Explicit requests above always determine which operations run this turn.
  const metrics = ops.filter(isMeasure);
  const retainedPair = metrics.length === 2 ? metrics : !span ? lastPair : undefined;
  return {kind: 'formula', alg, operations: ops, ...(retainedPair ? {lastMeasurePair: retainedPair} : {}), ...(originalAlg ? {originalAlg} : {}), ...(retainMirror ? {lastMirror} : {})};
}

// An explicit aggregate has a different operand from the last turn.
// Accept only a contiguous, complete list of user-supplied inputs.
export function combinedInputs(question:string,history:AssistantMessage[],scope?:FormulaScope){
  if(!scope || !/输入|原式|原公式/.test(question) || !/拼|连|合并|串/.test(question) ||
     !/镜像|镜面/.test(question) || /倒序|反过来|逆序|排除|除了|不含|不用|不要|输出|结果的|第/.test(question))return;
  const count=/(?:前|上|这|以上|刚才|最近)([两二三四五六七八九2-9])(?:个|次|条|组|段)/.exec(question)?.[1];
  if(!count)return;
  const size=Number(count)||'〇一二三四五六七八九'.indexOf(count.replace('两','二'));
  const turns=history.slice(-2*size);
  if(turns.length!==2*size)return;
  const inputs:string[]=[];
  for(let i=0;i<turns.length;i+=2){
    const u=turns[i],a=turns[i+1];
    if(u.role!=='user'||a.role!=='assistant'||u.images?.length||!/^(左右|上下|前后)镜像 →/.test(a.content))return;
    const seq=suppliedSequences(u.content);
    if(seq?.length!==1)return;
    inputs.push(seq[0].alg);
  }
  if(inputs.at(-1)!==scope.alg)return;
  const alg=inputs.join(' ');
  if(alg.length>600)return;
  return {...scope,alg,originalAlg:alg};
}

/** Older sessions and stateless clients may have only the displayed history.
 * Reconstruct contiguous, answered formula turns from user operands, never
 * parse a suggested algorithm out of model prose. A topic change resets it. */
export function formulaHistoryScope(history: AssistantMessage[], saved?: FormulaScope): FormulaScope | undefined {
  if (saved?.originalAlg) return saved;
  let scope: FormulaScope | undefined;
  for (let i = Math.max(0, history.length - 12); i + 1 < history.length; i++) {
    const user = history[i], answer = history[i+1];
    if (user.role !== 'user' || answer.role !== 'assistant') continue;
    const rendered = /^(?:(?:左右|上下|前后)镜像 →|合并后为|合并后为空序列|角块首次全部复原需要|做完一遍，有|角块循环长度：|The (?:left–right|up–down|front–back) mirror|After merging adjacent moves:|The sequence cancels completely|Corners first return after|After one pass,|Corner cycle lengths:)/.test(answer.content);
    scope = rendered && !user.images?.length ? formulaConversationRequest(user.content, scope) : undefined;
  }
  if (!saved) return scope;
  // Old snapshots stored only the effective operand. Recover its source from
  // contiguous history when the replay agrees with the persisted calculation.
  if (scope?.originalAlg && scope.alg === saved.alg && scope.operations.join() === saved.operations.join())
    return {...saved, originalAlg: scope.originalAlg};
  return saved;
}

function permutationCycles(permutation: number[]): number[] {
  const visited = new Set<number>();
  const lengths: number[] = [];
  for (let i = 0; i < permutation.length; i++) {
    if (visited.has(i)) continue;
    let length = 0;
    for (let j = i; !visited.has(j); j = permutation[j]) {
      visited.add(j);
      length++;
    }
    if (length > 1) lengths.push(length);
  }
  return lengths.sort((a, b) => a - b);
}

export async function suppliedFormulaAnswer(
  request: NonNullable<ReturnType<typeof suppliedFormulaRequest>>, lang: 'zh' | 'en', signal: AbortSignal,
): Promise<AssistantAnswer> {
  const { operation, alg } = request;
  const zh = lang === 'zh';
  let answer: string;
  if (operation === 'reduce') {
    const result = simplifyAlg(forEngine(alg));
    answer = result ? (zh ? '合并后为' : 'After merging adjacent moves:') + ' `' + result + '`' : (zh ? '合并后为空序列，无需转动。' : 'The sequence cancels completely.');
  } else if (operation === 'M' || operation === 'E' || operation === 'S') {
    const plane = { M: ['左右', 'left–right'], E: ['上下', 'up–down'], S: ['前后', 'front–back'] }[operation];
    const result = mirrorAlg(alg, operation).replace(/2'/g, '2');
    answer = (zh ? plane[0] + '镜像' : 'The ' + plane[1] + ' mirror') + ' → `' + result + '`';
  } else {
    const puzzle = await getCube3();
    signal.throwIfAborted();
    const data = puzzle.algToTransformation(forEngine(alg)).transformationData;
    const [corners, edges] = (['CORNERS', 'EDGES'] as const).map(orbit => {
      if (operation === 'period') {
        const isolated = { ...puzzle.identityTransformation().transformationData, [orbit]: data[orbit] };
        return new KTransformation(puzzle, isolated).repetitionOrder();
      }
      const lengths = permutationCycles(data[orbit].permutation);
      if (operation === 'moved') return lengths.reduce((sum, n) => sum + n, 0);
      return lengths.join(zh ? '、' : ', ') || (zh ? '无' : 'none');
    });
    if (operation === 'period') answer = zh ? `角块首次全部复原需要 ${corners} 遍，棱块需要 ${edges} 遍。两者都计入位置和朝向。` : `Corners first return after ${corners} repetitions and edges after ${edges}, including both position and orientation.`;
    else if (operation === 'moved') answer = zh ? `做完一遍，有 ${corners} 个角块、${edges} 个棱块离开原位。只比较块的位置。` : `After one pass, ${corners} corners and ${edges} edges have changed position.`;
    else answer = zh ? `角块循环长度：${corners}。棱块循环长度：${edges}。已略去固定点。` : `Corner cycle lengths: ${corners}. Edge cycle lengths: ${edges}. Fixed points are omitted.`;
  }
  return { answer, sources: [] };
}

function requestedMoveMetrics(text:string) {
  return (['htm', 'qtm'] as const).filter(metric => metric === 'htm'
    ? /\bhtm\b|面转(?:计数|度量)?|half[- ]turn metric/i.test(text)
    : /\bqtm\b|四分之一转|quarter[- ]turn metric/i.test(text));
}

const movesOnly = /(?:只|仅)(?:要|给|写|列|输出|返回|显示)?(?:一行|逆动作|逆序|逆公式|动作序列)|(?:单行|一行)(?:返回|输出)|\b(?:only (?:output |give |return |print )?(?:the )?(?:inverse|moves|one line)|(?:one|single) line only|(?:on|in) (?:a |one |a single )line|moves only)\b/i;
const noLinks = /(?:不要|不用|别|无需)(?:附|带|给)?(?:上)?链接|(?:no|without) links?/i;
const noExplanation = /(?:不要|不用|别|无需)解释|(?:no|without) explanation/i;

// When the operand parser has already bound exactly one complete algorithm,
// classify the remaining speech acts. Do not let a generic prose writer
// transcribe the computed sequence. A second operation, a modifier with
// unknown semantics or a dangling negation keeps the compound request open.
// Decode operators independently of the operand noun and of the output
// wording. Keep a strict residual check so that a second request (a mirror,
// a comparison, a negation, an explanation, etc.) is never silently dropped.
const inverseOperator=/逆向还原(?:序列|操作|手顺)|(?:求|取)逆|反演|逆(?:公式|手顺|序列|序|操作|动作|转法|算法|串|式)|倒放|(?:公式|手顺|动作|转法|算法|序列)的逆/gu;
function singleInverseIntent(text:string) {
  const phrase=text.normalize('NFKC').replace(/[\s,，:。?!、]/gu,'');
  if (!phrase || phrase.length>96 || phrase.includes('#'))return false;
  // The engine already emits space-delimited cube notation. Those formatting
  // instructions do not require a second, unverified rewrite of the moves.
  const normalized=phrase.replace(/^(?:请)?(?:按原样|按顺序)?逐步(?=求|计算|写出)/,'').replace(/^(请)?(?:用|使用|按)(?:标准)?魔方记号/,'$1')
    .replace(/(?:保留空格|用空格分隔|以空格分隔)$/,'')
    .replace(inverseOperator,'#');
  const roles=/#|麻烦|帮忙|帮我|请问|我想知道|想知道|我需要|需要|一次|一下|还有|能不能|能否|可否|可以|想要|我想|我要|给我|这次|这回|现在|接下来|接着|继续|换成|改成|换用|改用|再来|算出|写出|给出|求出|列出|计算|输入|输出|返回|怎么写|是什么|是多少|怎样写|三阶|魔方|下列|下面|以下|这一?|下一?|一|串|条|段|个|组|套|动作|手顺|公式|转法|转动|序列|算法|操作|倒着还原|逆向还原|逆向操作|如何|怎样|要|试|同样|依然|仍然|然后|也|请|再|换|用|将|把|的|求|算|写|给|对|呢|吗|吧/gyu;
  let operations=0;
  while(roles.lastIndex<normalized.length){
    const word=roles.exec(normalized)?.[0];
    if(!word)return false;
    if(word==='#')operations++;
  }
  return operations===1;
}

// Only shortcut requests whose remaining vocabulary is covered by this renderer.
// Other compound questions go to the planner with the engine-checked inverse.
function supportedInverseWording(text:string) {
  if(singleInverseIntent(text))return true;
  const extra=text
    .replace(/求(?=逆(?:公式|操作|动作|转法|算法|序|串))/g,'')
    .replace(/^(?:请|麻烦)?(?:想知道|请问|帮我)?(?:求|给出|写出|换用|换)?(?:以下|下面|下列|一[组条段套])(?:公式|转法|手顺|动作)?的?(?=逆(?:公式|操作|序|动作|串|转法)|求逆|反演)/,'')
    .replace(/(?:求|给出|写出|请给出)?(?:以下|下面|下列|这[段条组套])?(?:公式|手顺|动作|转法)的逆(?=\s|[：:,，。]|$)/g,'')
    // Allow a demonstrative referring to the supplied sequence only. Unknown
    // operations still require the planner and the verified inverse as evidence.
    .replace(/(?:求|换成?|再选|改用)?(?:这|下一|那|这一)(?:条|组|套|个|段)(?:手顺|公式|操作|动作)?|反演|(?<!逆|原)公式|呢/g,'')
    .replace(/按可执行的顺序写(?:出)?|整条|从还原态(?:开始)?做|我想|回原样|写出(?!来)|解释为什么|给一个|能直接|这段|本站|或对话内演示/g,'')
    .replace(/给出|手顺|逆串|三阶|魔方|求逆|逆序|逆公式|这串公式|这段转法|给我|逆操作|逆动作|逆算法|逆转法|倒放|原动作|原公式|原序列|第一步|最后一步|转多少度|多少度|转角|角度|哪个面|哪一面|哪面|面转计数|四分之一转计数|各有几步|步数|两个数都写出来|再告诉我|告诉我|只写一行|只给一行|一行|不要链接|不要解释|模拟器|播放|链接|另外|按|转的是|转的|转|把|只|请|给|和|的|是|再|并|也|都/g,'')
    .replace(/\b(?:3[x×]3|inverse|invert|undo|moves?|algorithm|sequence|how|do|i|can|you|please|me|this|the|of|on|in|a|an|one|single|line|only|no|without|explanation|give|show|both|and|htm|qtm|counts?|original|first|last|face|angle|degrees?|describe|what|which|turns?|its|is|does|s|links?|replay|simulator)\b/gi,'')
    .replace(/[\s\p{P}]/gu,'');
  return !extra;
}

function describeEndTurn(text:string, algorithm:string, inverse:string, lang:'zh'|'en') {
  const positions=[...text.matchAll(/第一步|最后一步|\b(?:first|last) (?:moves?|turns?)\b/gi)];
  if (!positions.length) return '';
  if (positions.length!==1) return;
  const inverseTurn=/(?:逆(?:序|动作|公式)|逆算法)(?:的)?(?:第一步|最后一步)|\b(?:inverse(?:'s)? (?:first|last)|(?:first|last) (?:move|turn) of the inverse)\b/i.test(text);
  const last=/最后|last/i.test(positions[0][0]);
  const move=tokenizeMoves(inverseTurn?inverse:algorithm).moves.at(last?-1:0);
  if (!move || move.kind!=='face') return;
  const faces:Record<string,[string,string]>={U:['上','upper'],D:['底','bottom'],F:['前','front'],B:['后','back'],L:['左','left'],R:['右','right']};
  const face=faces[move.family];
  const degrees=Math.abs(move.amount)*90;
  const direction=degrees===180?'':move.amount>0?(lang==='zh'?'顺时针':' clockwise'):(lang==='zh'?'逆时针':' counterclockwise');
  return lang==='zh'?(inverseTurn?'逆动作':'原动作')+(last?'最后一步':'第一步')+' '+move.raw+'，从'+face[0]+'面正视'+direction+'转 '+degrees+'°'
    :(inverseTurn?'Inverse':'Original')+(last?' last move ':' first move ')+move.raw+' turns the '+face[1]+' face '+degrees+'°'+direction+' as viewed from that face';
}

/** Undo one complete sequence. Never invert a fragment of malformed notation. */
// Preserve the exact surrounding instructions for an independent scope
// review. The simulator checks the operands and the composition itself.
const inverseChecks=new WeakMap<AssistantAnswer,{request:string;outputs:string[]}>();
export function inverseScope(question:string,answer:AssistantAnswer){
  return inverseChecks.get(answer)??{question,answer:answer.answer};
}

export async function inverseMoveAnswer(question: string, lang: 'en'|'zh', signal: AbortSignal, history:AssistantMessage[]=[], onVerifiedRemainder?:(evidence:string)=>void): Promise<AssistantAnswer|undefined> {
  // Resolve a single explicit edit against the immediately preceding inverse request.
  const edit=/^(?:请)?把原动作的?(第一步|最后一步)(?:换|改)成\s*([URFDLB][2'′]?)\s*[，,。.]?\s*(?:其他条件保持不变|其余不变)?[。.!！]?$/i.exec(question.trim());
  if (edit && history.at(-1)?.role==='assistant') {
    const original=history.at(-2);
    if (original?.role!=='user' || !movesOnly.test(original.content)) return;
    const previous=suppliedSequences(original.content);
    if (previous?.length===1) {
      const span=previous[0], moves=span.alg.split(' ');
      moves[edit[1]==='第一步'?0:moves.length-1]=normalizePrimes(edit[2]);
      return inverseMoveAnswer(original.content.slice(0,span.start)+'`'+moves.join(' ')+'`'+original.content.slice(span.end),lang,signal,[],onVerifiedRemainder);
    }
  }
  if(lang==='zh' && /^(?:将|把|对|再|刚才|刚|上次|刚刚|上轮|生成|得到|输出|给出|那条|这一条|这条|的|逆串|逆序|结果|手顺|本身|视为输入|当输入|[，, ])+(?:再次?|再取一次|再求一次|再做一次|求|取)求?逆(?:序|串)?(?:[，, ]*(?:直接|只)?给手顺)?[。？?]?$/.test(question)){
    const reply=history.at(-1),source=history.at(-2);
    if(reply?.role!=='assistant' || source?.role!=='user'||source.images?.length|| !/逆|撤销|倒放/.test(source.content))return;
    const input=suppliedSequences(source.content);
    if(input?.length!==1)return;
    const reversed=invertAlg(input[0].alg).replace(/2'/g,'2');
    const output=reply.content.trim().match(/^(?:逆序是\s*)?\x60?([URFDLB2' ]+)\x60?(?:。|$)/)?.[1]?.trim();
    if(!output || output!==reversed)return;
    return inverseMoveAnswer('求逆 '+output+'，只给一行。',lang,signal,[]);
  }
  if (!question.match(inverseOperator) && !/倒着(?:做|拧)|\b(?:invert|inverse|undo|play backwards)\b/i.test(question)) return;
  if (/(?:不要|不用|不需要|别).{0,4}(?:逆|倒放|反演)|\b(?:without|do not|don't) (?:undo|invert|reverse)\b/i.test(question)) return;
  const spans = suppliedSequences(question);
  const call = suppliedMoveCall(question);
  if (!call || call.order !== 3 || call.setup || spans?.length !== 1) return;
  // Outside the accepted span, stray notation, group delimiters or an unknown
  // uppercase move can mean that tokenization recovered only part of the input.
  const rest = question.slice(0,spans[0].start)+' '+question.slice(spans[0].end);
  const requestedMetrics = requestedMoveMetrics(rest);
  const notationRest = rest.replace(/\b(?:HTM|QTM)\b/gi, '').replace(/(?<=\w)['’]s\b/g,'');
  if (/[\[\](){}\/'′’]|\b[A-Z][A-Z0-9']*\b|\b\d+[URFDLB]/.test(notationRest.replace(/\bI (?=undo|invert|reverse)/gi,''))) return;
  const algorithm = call.algorithm;
  const inverse = invertAlg(algorithm).replace(/2'/g, '2');
  const cube = await getCube3();
  signal.throwIfAborted();
  const solved = cube.defaultPattern();
  if (!inverse || !solved.applyAlg(forEngine(algorithm)).applyAlg(forEngine(inverse)).isIdentical(solved)) return;
  const detail=describeEndTurn(rest,algorithm,inverse,lang);
  if (detail===undefined || !supportedInverseWording(rest) || (!detail && /哪个面|多少度|角度|\b(?:angle|face|degrees?)\b/i.test(rest))) {
    onVerifiedRemainder?.('The cube engine verified the inverse of '+algorithm+' as '+inverse+'. Complete the remaining tasks in the requested format.');
    return;
  }
  const counts = requestedMetrics.map(metric => metric.toUpperCase() + ' ' + countMoves(algorithm, metric) + (lang === 'zh' ? ' 步' : ' moves')).join(', ');
  const steps=/逐步|分步|一步一步|step.by.step/i.test(rest) && !noExplanation.test(question) && !movesOnly.test(question)
    ? algorithm.split(/\s+/).reverse().map((move,i)=>move+' → '+inverse.split(/\s+/)[i]).join(lang==='zh'?'，':', ') : '';
  const compact = [inverse, counts, detail].filter(Boolean).join(' ');
  const compactOnly=movesOnly.test(question)||noExplanation.test(question);
  const checked=(result:AssistantAnswer)=>{
    inverseChecks.set(result,{
      request:question.slice(0,spans[0].start)+'[原公式]'+question.slice(spans[0].end),
      outputs:['逆公式',...(inverse.includes(' ')?['空格分隔']:[]),...requestedMetrics,...(steps?['逐步求逆']:[]),
        ...(detail?[detail]:[])],
    });
    return result;
  };
  if (movesOnly.test(question) && (noLinks.test(question) || !/链接|播放|模拟器|\b(?:links?|simulator|replay)\b/i.test(rest))) return checked({answer:compact,sources:[]});
  const actions = noLinks.test(question) ? [] : [
    moveAction(algorithm,'forward',{zh:'播放原动作',en:'Play original moves'}[lang]),
    moveAction(inverse,'inverse',{zh:'从原动作的终点倒放',en:'Play the inverse from the final position'}[lang],algorithm),
  ];
  const answer = { zh: '逆序是 `'+inverse+'`。从最后一步开始逐步撤销：顺、逆时针互换，半转仍是半转。已验证原动作接上逆序后回到起点。',
    en: 'The inverse is `'+inverse+'`. Undo the last move first, reverse each quarter turn and keep each half turn. Applying both sequences restores the starting position.' }[lang];
  return checked({answer:compactOnly?compact:[answer, steps, counts, detail].filter(Boolean).join(' '),actions,sources:actions.map(a=>({...a,read:false}))});
}

const pocketRotations: Record<string, string> = { R: 'x', L: "x'", U: 'y', D: "y'", F: 'z', B: "z'" };
const pocketForEngine = (alg: string) => alg.split(' ').map(move => {
  const wide = /^(?:2?([URFDLB])w|([urfdlb]))(2'?|'?)$/.exec(move);
  if (!wide) return move;
  const rotation = pocketRotations[(wide[1] ?? wide[2]).toUpperCase()];
  if (wide[3].startsWith('2')) return rotation[0] + '2';
  return rotation[0] + (rotation.endsWith("'") !== (wide[3] === "'") ? "'" : '');
}).join(' ');

async function simulateCubeMoves({ setup, algorithm, comparison, order }: VerifyCubeMovesCall & { order: CubeOrder }, lang: 'en' | 'zh', signal: AbortSignal, question:string): Promise<AssistantAnswer> {
  const cube = await (order === 3 ? getCube3() : puzzles[order === 2 ? '2x2x2' : '4x4x4'].kpuzzle());
  signal.throwIfAborted();
  const solved = cube.defaultPattern();
  const normalize = order === 3 ? forEngine : order === 2 ? pocketForEngine : (alg: string) => alg.replace(/2'/g,'2');
  let matches: boolean;
  try {
    const start = setup ? solved.applyAlg(normalize(setup)) : solved;
    const result = start.applyAlg(normalize(algorithm));
    matches = result.isIdentical(comparison ? start.applyAlg(normalize(comparison)) : solved);
  } catch {
    return moveVerificationInputHelp(lang, question);
  }
  const outcome = comparison
    ? matches ? { zh: '两套转法的最终状态相同。', en: 'Both sequences produce the same final state.' }
      : { zh: '两套转法的最终状态不同。', en: 'The two sequences produce different final states.' }
    : matches ? { zh: '这套转法能把魔方还原到原朝向。', en: 'This sequence solves the cube in its original orientation.' }
      : { zh: '这套转法的最终状态和原朝向的复原态不同。', en: 'The final state differs from the solved state in the original orientation.' };
  const basis = setup
    ? { zh: '已从你提供的起始局面验证，使用固定朝向。', en: 'Verified from your supplied setup with a fixed orientation.' }
    : { zh: '已从复原态验证，使用固定朝向。', en: 'Verified from a solved starting state with a fixed orientation.' };
  const rotationOnly = !setup && !comparison && !matches && algorithm.split(' ').every(move => /^[xyz]/.test(move));
  const orientation = rotationOnly ? (order === 2
    ? { zh: '各面仍是单色，变化的是整个魔方的朝向。', en: 'Each face is still a single color. The whole cube is facing a different orientation.' }
    : { zh: '方块相对中心仍是复原的，变化的是整个魔方的朝向。', en: 'The pieces are still solved relative to the centers. The whole cube is facing a different orientation.' })[lang] : '';
  const actions = [moveAction(algorithm, 'first', { zh: '在模拟器查看转法', en: 'Open sequence in simulator' }[lang], setup, order)];
  if (comparison) actions.push(moveAction(comparison, 'second', { zh: '在模拟器查看对照转法', en: 'Open comparison in simulator' }[lang], setup, order));
  const details: string[] = [];
  if (/展开|\bexpand(?:ed)?\b/i.test(question)) {
    details.push((lang==='zh'?'第一串展开':'First expansion')+' `'+algorithm+'`');
    if (comparison) details.push((lang==='zh'?'第二串展开':'Second expansion')+' `'+comparison+'`');
  }
  const firstMention = /(?:第一|前)(?:串|套|条)|\bfirst (?:sequence|algorithm)\b/i.test(question);
  const secondMention = /(?:第二|后)(?:串|套|条)|\bsecond (?:sequence|algorithm)\b/i.test(question);
  let measured = [algorithm];
  if (comparison && (secondMention || !firstMention)) {
    measured = secondMention && !firstMention ? [comparison] : [algorithm, comparison];
  }
  for (const metric of requestedMoveMetrics(question)) {
    const counts = measured.map(value => countMoves(value,metric));
    details.push(metric.toUpperCase()+' '+counts.join(' / ')+(lang==='zh'?' 步':' moves'));
  }
  return { answer: [basis[lang], outcome[lang], orientation,...details].filter(Boolean).join(' '), sources: actions.map(action => ({ ...action, read: false })), actions };
}

// Both metrics are invariant under inversion and a change of viewing
// direction. Only reuse a history made entirely of length-preserving
// operations. Cancellation, slicing, repetitions and new operands must
// instead be resolved by the full verifier.
export function faceMetric(rows:string[]){
  if(!rows.length || rows.length>10 || rows.some(q=>q.length>180))return;
  const requested=rows.at(-1)!;
  const metric=requested.match(/\b[HQ]TM\b/gi);
  if(metric?.length!==1 || !/算|步|数|长度|多少|几|呢/.test(requested))return;
  const spans=suppliedSequences(rows[0]);
  if(spans?.length!==1)return;
  const [{alg,start,end}]=spans;
  if(!/^[URFDLB](?:2'?|')?(?:\s+[URFDLB](?:2'?|')?)*$/.test(alg))return;
  const prose=[rows[0].slice(0,start)+rows[0].slice(end),...rows.slice(1)];
  for(const [i,line] of prose.entries()){
    const body=line.replace(/\b[HQ]TM\b/gi,'');
    if(/[a-z0-9]|解释|为什么|区别|过程|分别|只|仅|对比|列出|和|怎么|同时|再加|约|合并|抵消|循环|重复|简化|化简|最少|最短|打乱|复原|网页|链接|证明|手法|展开|动画|展示|执行|变成|换一|不要|举例|还有|以及|加上|去掉|删|次方|几遍|镜像/i.test(body))return;
    if(i<prose.length-1 && !/求(?:一?次)?逆|逆序|逆公式|逆操作|[HQ]TM/i.test(line))return;
    if(i===prose.length-1 && /求逆|逆序|逆公式|逆操作/.test(line))return;
  }
  const moves=alg.split(/\s+/);
  const name=metric[0].toUpperCase();
  const count=moves.reduce((n,m)=>n+(name==='QTM' && m.includes('2')?2:1),0);
  return {state:{alg,metric:name,count},value:name+' 共 '+count+' 步。'};
}
