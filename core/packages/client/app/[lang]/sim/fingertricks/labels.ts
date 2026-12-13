import type { useT } from '@/hooks/useT';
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
  return compact ? t(name[letter === 'W' ? 1 : 0], letter) : name;
}

export function laneLabel(lane: string, t: T) {
  return (lane[0] === 'R' ? t('右', 'R · ') : t('左', 'L · ')) + digit(lane[1], t, false);
}

export function label(stroke: Stroke, t: T, compact = false) {
  const { lanes, technique, push } = stroke;
  if (lanes.length > 1 && lanes[0][0] !== lanes[1][0]) {
    return compact ? t('双手', 'LR') : t('双手转体', 'Both hands');
  }
  const hand = lanes[0][0] === 'R' ? t('右', compact ? 'R·' : 'Right ') : t('左', compact ? 'L·' : 'Left ');
  const detail = push ? t('推', 'push') : technique === 'nail' ? t('甲', 'nail')
    : technique === 'under' ? t('下拨', 'down') : '';
  const name = lanes.map(lane => digit(lane[1], t, compact)).join(compact ? '' : ' + ');
  if (compact) return hand + name + (detail ? t(detail[0], push ? 'p' : technique === 'nail' ? 'n' : '↓') : '');
  return hand + name + (detail ? ' · ' + (technique === 'nail' ? t('指甲', 'nail') : detail) : '');
}

export function colorSide(stroke: Stroke) {
  return stroke.driver.kind === 'weld' && stroke.driver.hands.length > 1 ? 'both' : stroke.lanes[0][0];
}
