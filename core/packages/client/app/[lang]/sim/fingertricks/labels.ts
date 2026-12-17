import type { useFingerT as useT } from './finger-locale';
import type { Stroke } from './search';
import { grips } from '../grips/catalog';
import type { GripName } from '../engine/hands/handsRig';

type T = ReturnType<typeof useT>;

export function gripLabel(value: GripName | 'auto', t: T) {
  return value === 'auto' ? t('自动', 'Auto') : t(grips[value][0], grips[value][1]);
}

function digit(letter: string, t: T, compact: boolean) {
  const name = {
    W: t('转腕', 'wrist'), I: t('食指', 'index'), T: t('拇指', 'thumb'),
    M: t('中指', 'middle'), R: t('无名指', 'ring'), P: t('小指', 'pinky'),
  }[letter]!;
  return compact ? t(name[letter === 'W' ? 1 : 0], letter, letter === 'W' ? '腕' : name[0]) : name;
}

export function laneLabel(lane: string, t: T) {
  return (lane[0] === 'R' ? t('右', 'R ') : t('左', 'L ')) + digit(lane[1], t, false);
}

export function label(stroke: Stroke, t: T, compact = false) {
  const { lanes, technique, push } = stroke;
  if (lanes.length > 1 && lanes[0][0] !== lanes[1][0]) {
    return compact ? t('双手', 'LR') : t('双手转体', 'Both hands');
  }
  const hand = lanes[0][0] === 'R' ? t('右', compact ? 'R ' : 'Right ') : t('左', compact ? 'L ' : 'Left ');
  const detail = push ? t('推', 'push') : technique === 'nail' ? t('甲', 'nail')
    : technique === 'under' ? t('下拨', 'down') : '';
  const name = lanes.map(lane => digit(lane[1], t, compact)).join(compact ? '' : ' + ');
  if (compact) return hand + name + (detail ? t(detail[0], push ? 'p' : technique === 'nail' ? 'n' : '↓', detail[0]) : '');
  return hand + name + (detail ? ' ' + (technique === 'nail' ? t('指甲', 'nail') : detail) : '');
}

export function colorSide(stroke: Stroke) {
  return stroke.driver.kind === 'weld' && stroke.driver.hands.length > 1 ? 'both' : stroke.lanes[0][0];
}

// The middle dot is part of the hand/digit notation, e.g. R·I. /* allow-middot: 指法记号 */
export function laneCode(lane: string) {
  return lane[0] + '·' + lane[1]; /* allow-middot: 手别与手指代号 */
}

export function strokeCode(stroke: Stroke) {
  return stroke.lanes.map(laneCode).join('+');
}

export function regripCode(side: 'L' | 'R') {
  return 'RG·' + side; /* allow-middot: 换手代号 */
}

export const face = { up: 'U', home: 'F', down: 'D', half: 'B⟳', halfDown: 'B⟲' };

export function actionLabel(stroke: Stroke, t: T) {
  return stroke.driver.kind === 'weld' ? t('转腕', 'wrist')
    : stroke.push ? t('推', 'push') : stroke.technique === 'nail' ? t('指甲', 'nail')
    : stroke.technique === 'under' ? t('下拨', 'down') : t('拨', 'flick');
}

export function describe(stroke: Stroke, t: T) {
  const side = stroke.lanes[0][0] as 'L' | 'R';
  const action = actionLabel(stroke, t);
  const change = (hand: 'L' | 'R') => face[stroke.entry[hand]] + ' → ' + face[stroke.after[hand]];
  return action + ' (' + (colorSide(stroke) === 'both' ? 'L ' + change('L') + ', R ' + change('R') : change(side)) + ')';
}

export function strokeInfo(stroke: Stroke, t: T) {
  const name = label(stroke, t);
  const detail = describe(stroke, t);
  return stroke.notation + ' ' + name + ' ' + (name.endsWith(actionLabel(stroke, t))
    ? detail.slice(detail.indexOf('(')) : detail);
}
