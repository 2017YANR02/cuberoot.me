import { Alg } from 'cubing/alg';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { toWca } from '@cuberoot/shared/skewb-notation';
import { convertKilominxAlg, KILOMINX_FACE_MOVES } from '@cuberoot/shared/kilominx-notation';
import { parseClockAlgorithm } from '@cuberoot/shared/recon-completion';
import { DEFAULT_EDGE_CH, DEFAULT_CORNER_CH, nearedge, nearcorner } from '@cuberoot/shared/bld/lettering';

const references = {
  sarah: ['斜转播放器记号', '/sim?puzzle=skewb'],
  toCubing: ['二阶五魔 cubing.js 记号', '/sim?puzzle=kilominx&kiloNotation=cubing'],
  toCsTimer: ['二阶五魔 csTimer 记号', '/sim?puzzle=kilominx&kiloNotation=cstimer'],
  clock: ['魔表复盘动作', '/sim?puzzle=clock'],
  edge: ['默认彳亍棱编码', '/alg/3bld/edge'],
  corner: ['默认彳亍角编码', '/alg/3bld/corner'],
} as const;
type Operation = keyof typeof references;
type Turn = { role: string; content: string };

function operationFor(question: string, history: readonly Turn[]): Operation | undefined {
  if (/Sarah/i.test(question)) {
    if (/(?:斜转|Skewb)/i.test(question) && /WCA|cubing|播放器/i.test(question)
      && !/(?:WCA|cubing(?:\.js)?)[^。？！]{0,24}?(?:转[到成为]?|换成|改成|写成|译成|→)\s*Sarah/i.test(question)) return 'sarah';
    return;
  }
  if (/二阶五魔|Kilominx/i.test(question)) {
    const target = /(?:转到|转成|改成|换成|转写为|转换为|粘到|→|->)\s*(csTimer|cubing(?:\.js)?)/i.exec(question)?.[1];
    if (target && /csTimer/i.test(question) && /cubing/i.test(question)) return /^csTimer$/i.test(target) ? 'toCsTimer' : 'toCubing';
    return;
  }
  if (/ClockDB/i.test(question)) return /播放器|播放|复盘/.test(question) ? 'clock' : undefined;
  if (/彳亍|Chichu/i.test(question)) {
    if (/棱/.test(question) && !/角/.test(question) && /另一|另一个|翻过|同一块/.test(question)) return 'edge';
    if (/角/.test(question) && !/棱/.test(question) && /两[个张]|两枚/.test(question)) return 'corner';
    return;
  }
  const last = history.at(-1);
  if (last?.role !== 'assistant' || !/^(那|再|换|这一?(段|条|个)|也按)/.test(question)) return;
  const lines = last.content.split('\n');
  return (Object.keys(references) as Operation[]).find(key => {
    const [title, href] = references[key];
    return lines.includes(title + ' (' + href + ')');
  });
}

function operandFor(question: string) {
  // Keep ASCII brackets, commas, signs and letter case. A second operand or
  // an unknown Latin word must not disappear during extraction.
  const prose = question.replace(/Sarah|Skewb|WCA|cubing(?:\.js)?|csTimer|Kilominx|ClockDB|Chichu/gi, '')
    .replace(/->|→/g, '').replace(/[′’]/g, "'").replace(/（/g, '(').replace(/）/g, ')')
    .replace(/(?<=[\d+-])，(?=[\d+-])/g, ',');
  const parts = prose.replace(/[?!。.]\s*$/, '').split(/[\p{Script=Han}，。？！：；、…「」“”`]+/u).map(v => v.trim()).filter(Boolean);
  return parts.length === 1 ? parts[0] : undefined;
}

const nativeFaces = new Set<string>(KILOMINX_FACE_MOVES);
const csTimerFaces = new Set(KILOMINX_FACE_MOVES.map(move => convertKilominxAlg(move, 'cubing', 'cstimer')));

function convertOuterFaces(alg: string, toCubing: boolean) {
  const faces = toCubing ? csTimerFaces : nativeFaces;
  // Alg checks grouping and commutators; the shared relabeler deliberately
  // passes unknown face names through, so validate its whole move tokens too.
  if (!/^[A-Z0-9'()[\],:\s]+$/.test(alg)) return;
  const words = alg.split(/[()[\],:\s]+/).filter(Boolean);
  if (!words.some(word => /^[A-Z]/.test(word)) || words.some(word => {
    if (/^\d+'?$|^'$/.test(word)) return false;
    const move = /^([A-Z]+)\d*'?$/.exec(word);
    return !move || !faces.has(move[1]);
  })) return;
  try { Alg.fromString(alg); } catch { return; }
  return convertKilominxAlg(alg, toCubing ? 'cstimer' : 'cubing', toCubing ? 'cubing' : 'cstimer');
}

export function puzzleNotationAnswer(question: string, history: readonly Turn[] = []): AssistantAnswer | undefined {
  if (question.length > 650 || /为什么|为何|解释|比较|对比|几步|镜像|周期|逆公式|入口|在哪里|带我|打开|怎么用|支持吗|是不是|是否|能否|原理|如何操作|自定义|Speffz|缓冲|逆序|倒序|再算|同时求|以及|另外|并且|而且|顺便/i.test(question)) return;
  const operation = operationFor(question.trim(), history);
  if (!operation) return;
  const raw = operandFor(question);
  if (!raw || raw.length > 350) return;
  let output: string | undefined;
  let label: string;
  switch (operation) {
    case 'sarah': {
      const tokens = raw.match(/[FBRLrlbdfSHxyz](?:2'?|')?/g);
      if (!tokens || tokens.join('') !== raw.replace(/\s/g, '')) return;
      output = toWca(tokens.join(' '), 'sarah');
      label = '换成站内斜转播放器的 WCA 记号为';
      break;
    }
    case 'toCubing':
    case 'toCsTimer':
      output = convertOuterFaces(raw, operation === 'toCubing');
      label = operation === 'toCubing' ? '换成 cubing.js 记号为' : '换成 csTimer 记号为';
      break;
    case 'clock': {
      if (!raw.includes('(') || /\/\/|\d{4}/.test(raw)) return;
      const parsed = parseClockAlgorithm(raw);
      if (parsed.invalid) return;
      output = parsed.alg || '无转动';
      label = '这段魔表记号在播放器中的动作是';
      break;
    }
    default: {
      const sticker = raw.toUpperCase();
      const edge = operation === 'edge';
      if (!/^[A-Z]$/.test(sticker) || !(edge ? DEFAULT_EDGE_CH : DEFAULT_CORNER_CH).includes(sticker)) return;
      const next = edge ? nearedge(sticker) : nearcorner(sticker);
      output = edge ? next : next + ' ' + nearcorner(next);
      label = edge ? '默认彳亍表中，棱贴纸 ' + sticker + ' 的另一面是' : '默认彳亍表中，角贴纸 ' + sticker + ' 后面的两张依次是';
    }
  }
  if (!output) return;
  const [title, href] = references[operation];
  const id = 'page:' + href;
  return { answer: label + ' `' + output + '`。 [[' + id + ']]', sources: [{ id, title, href, read: true }] };
}
