import { Alg, Move } from 'cubing/alg';
import { GRIP_MARK_SPLIT, hasBalancedGrouping, parseGripMark, stripUpstreamMarks } from '@cuberoot/shared/alg-notation';
import { cleanReconAlgForPlayer as cleanForPlayer, expandReconGroupRepeats } from '@cuberoot/shared/recon-completion';
import { TwistAction } from './engine/nxn/twister';
import type { FingerAnnotation } from '@/lib/alg-finger-marks';
import type { Axis, GripName, HandSide, PinSpec } from './engine/hands/handsRig';
import type { FormulaLesson } from './grips/techniqueLessons';
import { FTN_TOKEN, parseFtnPin } from './engine/hands/ftn';
import { PUSH_TOKEN } from './alg-manipulation';

import type { UpperFrontRelay } from './engine/hands/nextFingerPreparation';
import type { WristStroke } from './engine/hands/frontUpperWideGrip';

export type NxnPlayItem = { kind: 'move'; action: TwistAction; inspectionAxis?: Axis; push?: boolean; pin?: PinSpec; ftn?: string; annotation?: FingerAnnotation; lesson?: FormulaLesson; wristStroke?: WristStroke; wristConnection?: 'hold-front-index' | 'land-down'; wideColumnHold?: HandSide; upperFrontRelay?: UpperFrontRelay } | { kind: 'grip'; grip: GripName; side: HandSide };

/** A prescribed finger path or wrist stroke owns its direction during grip reconstruction. */
export function hasWrittenWristArc(item: Extract<NxnPlayItem, { kind: 'move' }>): boolean {
  const mark = item.lesson ? item.lesson.annotation : item.annotation;
  return !!(item.push || item.pin || item.ftn !== undefined || item.wristStroke !== undefined || mark?.finger || mark?.contact);
}

/** Each hand can name one landing grip. A second mark for the same hand starts a separate regrip. */
export function landingGripMarks(items: readonly NxnPlayItem[], index: number) {
  const marks: Extract<NxnPlayItem, { kind: 'grip' }>[] = [];
  for (let item = items[index]; item?.kind === 'grip'; item = items[++index]) {
    if (marks.some(mark => mark.side === item.side)) break;
    marks.push(item);
  }
  return marks;
}

/** A p-marked lower quarter can share a clock with the opposite hand's upper flick or index–middle relay. */
export function oppositePushDirection(upper: NxnPlayItem, lower?: NxnPlayItem): 1 | -1 | undefined {
  if (upper.kind !== 'move' || lower?.kind !== 'move' || upper.push || upper.lesson || !lower.push) return;
  if ([upper, lower].some(item => item.ftn !== undefined || item.pin || item.annotation || item.upperFrontRelay
    || item.wideColumnHold || item.wristStroke !== undefined || item.wristConnection)) return;
  if (lower.lesson && (lower.lesson.entry.L !== 'home' || lower.lesson.entry.R !== 'home')) return;
  if ((upper.action.value === 'U' || upper.action.value === 'U2') && lower.action.value === "D'") return 1;
  if ((upper.action.value === "U'" || upper.action.value === "U2'") && lower.action.value === 'D') return -1;
}

/** NxN 解法串 → 播放项(move + 换手记号)。坏 token 由 Alg 抛错,调用方 catch。
 *  注释先剥(cleanForPlayer 在记号切分之后才跑,注释里的 ↑/↓/· 不能算步)。 */
export function parseNxnItems(text: string): NxnPlayItem[] {
  // Only explicitly labelled opening rotations set the inspection orientation.
  // Keep them on the cube timeline, including when stepping or scrubbing.
  let opening = true;
  let inspectionCount = 0;
  const noComments = text.replace(/[′‘＇’]/g, "'")
    .split(/\r?\n/)
    .map(line => {
      const i = line.indexOf('//');
      const moves = i < 0 ? line : line.slice(0, i);
      if (opening && moves.trim()) {
        opening = i >= 0 && /^(?:insp(?:ection)?|观察)$/i.test(line.slice(i + 2).trim())
          && /^(?:[xyz](?:2'?|'2?)?\s*)+$/i.test(moves.trim());
        if (opening) inspectionCount += moves.match(/[xyz]/gi)?.length ?? 0;
      }
      return moves;
    })
    .join('\n');
  const items: NxnPlayItem[] = [];
  // Expand counted groups before a grip can split their opening and closing parentheses.
  const grouped = /[↑↓·]/.test(noComments) && /\)\d/.test(noComments)
    ? expandReconGroupRepeats(noComments) : noComments;
  const segs = grouped.split(GRIP_MARK_SPLIT);
  // A grip inside a plain group splits its parentheses across two move segments.
  // Keep grip handedness on the original text and remove only grouping punctuation.
  const plainGripGroups = segs.length > 1 && grouped.includes('(')
    && !/\)[\d'′’]/.test(grouped) && hasBalancedGrouping(grouped);
  for (let si = 0; si < segs.length; si++) {
    const seg = segs[si];
    const next = segs[si + 1] ?? '';
    const glued = next ? !/^\s/.test(next) : si + 2 < segs.length;
    const marks = parseGripMark(seg, glued, !next && si + 2 >= segs.length);
    if (marks.length) {
      // 手别空格规则(FINGERTRICKS §2):紧贴后续字符 = 右手;后随空白/串尾 = 左手。
      // split-capture 交替 [文本,记号,文本,…]:后继文本段空 ⇒ 要么紧贴下一记号
      // (还有后续段,右手),要么串尾(左手)。
      for (const { grip, side } of marks) items.push({ kind: 'grip', grip, side });
      continue;
    }
    if (!seg.trim()) continue;
    // p 后缀(推法记号):只认空白分隔的单招 token;无 p 记号时整段一次性
    // 走原路径(行为零变化)。缓冲分段解析保持步序。
    let buf = '';
    const flush = (): void => {
      if (!buf.trim()) { buf = ''; return; }
      const cleaned = cleanForPlayer(stripUpstreamMarks(buf));
      buf = '';
      for (const node of new Alg(cleaned).expand().childAlgNodes()) {
        if (node instanceof Move) items.push({ kind: 'move', action: new TwistAction(node.toString()) });
      }
    };
    const moves = plainGripGroups ? seg.replace(/[()]/g, ' ') : seg;
    for (const chunk of moves.split(/(\s+)/)) {
      // FTN 注解 token(招式尾紧贴 [...],§7):剥块取招式,能解析出 @pin 则挂
      // 到该步;无法识别的块按 §7.4 剥净后招式照播(落回缓冲)。
      // Standalone bracketed AUF is a library note. Commutators and attached FTN keep their grammar.
      if (/^\[U(?:2'?|')?\]$/.test(chunk)) continue;
      const fm = FTN_TOKEN.exec(chunk);
      if (fm) {
        let core = fm[1];
        let push = false;
        const pm = PUSH_TOKEN.exec(core);
        if (pm) { core = pm[1]; push = true; }
        let mv: Move | null = null;
        try {
          const nodes = [...new Alg(core.replace(/′/g, "'")).expand().childAlgNodes()];
          if (nodes.length === 1 && nodes[0] instanceof Move) mv = nodes[0];
        } catch { /* 非法招式:剥块后落回缓冲 */ }
        if (mv) {
          flush();
          // The rig can execute one pin. A recognized clause alongside an
          // unsupported clause still leaves part of the requested path unresolved.
          const pin = fm[2].includes(';') ? undefined : parseFtnPin(fm[2], mv.toString());
          items.push({ kind: 'move', action: new TwistAction(mv.toString()), ftn: fm[2], ...(push ? { push: true } : {}), ...(pin ? { pin } : {}) });
        } else {
          buf += fm[1];
        }
        continue;
      }
      const m = PUSH_TOKEN.exec(chunk);
      if (m) {
        let mv: Move | null = null;
        try {
          const nodes = [...new Alg(m[1].replace(/′/g, "'")).expand().childAlgNodes()];
          if (nodes.length === 1 && nodes[0] instanceof Move) mv = nodes[0];
        } catch { /* 非法招式:当普通文本落回缓冲 */ }
        if (mv) {
          flush();
          items.push({ kind: 'move', action: new TwistAction(mv.toString()), push: true });
          continue;
        }
      }
      buf += chunk;
    }
    flush();
  }
  for (let i = 0; i < inspectionCount && i < items.length; i++) {
    const item = items[i];
    if (item.kind !== 'move') break;
    const axis = item.action.sign;
    if (axis === 'x' || axis === 'y' || axis === 'z') item.inspectionAxis = axis;
  }
  return items;
}
