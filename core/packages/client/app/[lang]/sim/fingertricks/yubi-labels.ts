import type { useFingerT as useT } from './finger-locale';
import { laneCode, laneLabel } from './labels';
import type { Lane, Regrip, Turn } from './yubi-types';

type T = ReturnType<typeof useT>;
export function cubeStyles(t: T, compare?: boolean) {
  return [
    { value: 'stickered', label: t('贴纸', 'Stickered') },
    { value: 'stickerless', label: t('免贴纸', 'Stickerless') },
    ...(compare ? [{ value: 'legacy', label: t('旧版对照', 'Legacy', '旧モデル') } as const] : []),
  ] as const;
}
export const digit: Record<string, string> = { wrist: 'W', thumb: 'T', index: 'I', middle: 'M', ring: 'R', pinky: 'P' };
export function trick(turn: Pick<Turn, 'hand' | 'row'>, t: T, compact = false) {
  const { hand, row } = turn;
  if (hand === 'BOTH') return compact ? 'LR' : t('双手转体', 'Both hands');
  const fingers = row.driving.length ? row.driving : [row.finger];
  const codes = [...fingers.map(f => hand + digit[f]), ...row.companion_driving.map(f => f[0] + digit[f.split('.')[1]])];
  if (codes.some(c => c.length !== 2)) return t('背面指', 'Back fingers');
  if (compact) return codes.map(c => t(laneCode(c), laneCode(c),
    (c[0] === 'R' ? '右' : '左') + ({ T: '親', I: '人', M: '中', R: '薬', P: '小', W: '腕' }[c[1]] ?? c[1]))).join('+');
  const variant = techniques(t);
  return [codes.map(c => laneLabel(c, t)).join(' + '), variant[row.variant]].filter(Boolean).join(' ');
}
export function techniques(t: T): Record<string, string> {
  return {
    push: t('推', 'push'), pull: t('拉', 'pull'), flick: t('拨', 'flick'), reverse_flick: t('反拨', 'reverse flick'),
    double_flick: t('连拨', 'double flick'), double_flick_same_finger: t('单指连拨', 'same-finger double flick'),
    double_pull: t('连拉', 'double pull'), assist: t('辅助', 'assist'),
  };
}
export const side = (m: Turn) => m.hand === 'BOTH' ? 'both' : m.hand;

export const fingers = ['thumb', 'index', 'middle', 'ring', 'pinky', 'wrist'];
export const handName = (h: string, t: T) => h === 'R' ? t('右手', 'Right hand')
  : h === 'L' ? t('左手', 'Left hand') : t('双手', 'Both hands', '両手');
export function roleOf(e: Lane) {
  // A wrist can rotate or stay anchored without exclusively occupying a finger.
  if (e.kind === 'recovery' || e.kind === 'regrip') return e.kind;
  return e.role || (e.exclusive === false ? 'free' : e.kind);
}
export function boundaryLabel(after: number, t: T) {
  return after ? t('第 ' + after + ' 步之后', 'After move ' + after, after + '手目の後') : t('开头', 'Start', '先頭');
}
// A regrip and a turn by the opposite hand can overlap. Identify the
// logical boundary separately from the order of events on the play clock.
export function regripLabel(rg: Regrip, t: T) {
  const position = rg.initial_setup ? t('起手准备', 'Setup', '開始準備') : boundaryLabel(rg.after_pos + 1, t);
  return [position, rg.hand, rg.hold_from, '→', rg.hold_to].join(' ');
}
export function gripChange({ holds_before: from, holds_after: to }: Turn) {
  return (['L', 'R'] as const).map(hand =>
    hand + ' ' + from[hand] + (from[hand] === to[hand] ? '' : ' → ' + to[hand])).join('　');
}
export function pauseText(move: Turn, t: T) {
  if (!(move.wait > 1e-9)) return '';
  const cause = causeLabel(move.wait_cause, t);
  return t('停顿', 'Pause', '停止') + ' +' + move.wait.toFixed(2) + (cause ? ' / ' + cause : '');
}
export function causeLabel(causes: string[] | undefined, t: T) {
  return causes?.map(c => {
    if (c === 'startup') return t('起手', 'Start', '開始');
    if (c === 'cube') return t('转层', 'Turning', '回転');
    if (c.startsWith('hand:')) return handName(c.slice(5), t);
    const match = c.match(/^finger:([RL])\.(\w+)$/);
    return match && digit[match[2]] ? laneLabel(match[1] + digit[match[2]], t) : c;
  }).join(', ');
}
export function roles(t: T): Record<string, string> {
  return {
    driving: t('发力', 'Drive', '駆動'), supporting: t('支撑', 'Support', '支持'),
    repositioning: t('调整', 'Reposition', '位置調整'), anchor: t('固定', 'Anchor', '固定'),
    wrist_motion: t('转腕', 'Wrist motion', '手首動作'), preserve: t('保持', 'Hold', '保持'),
    regrip: t('换手', 'Regrip'), recovery: t('回位', 'Recovery', '回復'),
    free: t('空闲', 'Free', '自由'), wait: t('停顿', 'Pause', '停止'),
    preparation: t('准备', 'Prepare'), startup: t('起手', 'Start'), carry: t('衔接', 'Transition', '接続'),
  };
}
