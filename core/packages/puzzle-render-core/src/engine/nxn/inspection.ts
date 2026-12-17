import type { FactoryHardware } from '../turnFeel';
import type { SpeedMold } from './speedCubeGeometry';

export const inspectionParts = [
  'center', 'adjuster', 'corner', 'edge', 'core', 'guide', 'anchor', 'contact',
  'wing', 'innerWing', 'tCenter', 'xCenter', 'innerT', 'innerX', 'obliqueX', 'obliqueY',
  'tip', 'runner', 'equator', 'gears', 'wheel', 'pin',
] as const;
export type InspectionPart = typeof inspectionParts[number];

/** Only loose mouldings with a separate skin can be stripped. The fixed
 * 3x3 centre has its own lid and dial inspection mode. */
export function removableSkin(hw?: FactoryHardware, part?: InspectionPart) {
  if (!part || part === 'guide' || part === 'adjuster' || part === 'core'
    || (part === 'center' && hw?.id.startsWith('333-'))) return;
  // Only plates which are distinct meshes can come off. Several other
  // assemblies have a cap that lifts together with its carrier on spread.
  if (hw && !/^\d{3}-/.test(hw.id)) {
    if (part !== 'center' && part !== 'corner' && part !== 'edge') return;
    if (hw.id === 'fto-galaxy-neo' || hw.id === 'fto-qiyi' || (hw.id === 'fto-shengshou' && part !== 'edge')) return 'tile';
    return;
  }
  if (hw?.surface?.splitEdges && (part === 'edge' || part === 'wing' || part === 'innerWing')) return;
  const form = hw?.surface?.form;
  if (form === 'tile' || form === 'sticker') return form;
}

/** An isolated solid cannot be separated further. Allow the ESTAR
 * spindle springs even though they are part of the central assembly. */
export function canSpreadPart(hw?: FactoryHardware, part?: InspectionPart, bare?: boolean) {
  if (!part) return true;
  if (part === 'core') return hw?.id === 'sq1-estar';
  if (!hw) return true;
  switch (hw.id.split('-')[0]) {
    case 'clock': return part !== 'wheel';
    case 'minx': return part === 'center';
    case 'sq1': return part === 'equator';
    case 'skewb': return part === 'corner' || part === 'runner';
    case 'pyram': return part === 'corner' || (part === 'tip'
      && ((hw.id === 'pyram-solar-s' && hw.edition === 'm') || (hw.id === 'pyram-bell-v2' && hw.cap === 2)));
    case 'fto':
      if (part === 'guide') return hw.id === 'fto-shengshou';
      return !!removableSkin(hw, part) && (!bare || (hw.id === 'fto-shengshou' && hw.edition === 'magnetic'));
    default: return true;
  }
}

export const hasAnchor = (hw?: FactoryHardware) => hw?.brand === 'GAN' || hw?.id === '222-flare';

/** Entries offered by the selector and accepted from a shared link. */
export function inspectableParts(order: number, hw?: FactoryHardware): InspectionPart[] {
  if (order === 0 && hw) {
    switch (hw.id.split('-')[0]) {
      case 'clock': return ['gears', 'wheel', 'center', 'pin'];
      case 'pyram': return ['tip', 'corner', 'edge', 'core'];
      case 'minx': return ['center', 'corner', 'edge', 'core'];
      case 'skewb': return ['center', 'corner', 'runner', 'core'];
      case 'sq1': return ['corner', 'edge', 'equator', 'core'];
      case 'fto': return ['center', 'corner', 'edge', 'guide', 'core'];
    }
  }
  if (order === 3) return ['center', 'adjuster', 'corner', 'edge', 'core'];
  if (!hw || !Number.isInteger(order) || order < 2 || order > 7) return [];
  const parts: InspectionPart[] = ['corner'];
  if (order === 2) {
    if (hasAnchor(hw)) parts.push('anchor');
    if (hw.id === '222-weipo-v5-ai') parts.push('contact');
  } else {
    parts.push('edge');
    if (order === 7) parts.push('innerWing');
    if (order >= 5) parts.push('wing');
    parts.push('center');
    if (order === 7) parts.push('innerT', 'innerX');
    if (order % 2 === 1) parts.push('tCenter');
    if (order >= 5) parts.push('xCenter');
    if (order >= 6) parts.push('obliqueX', 'obliqueY');
  }
  if (order % 2 === 0) parts.push('guide');
  parts.push('core');
  return parts;
}

// A centre at (1,2) has a different foot from its mirror at (2,1).
// Use the original slots in the mould axes. A scrambled puzzle still
// presents the same physical piece, including its printed face.
export function inspectionKind(order: number, kind: SpeedMold, key: string,
                               offsetX: number, offsetY: number): InspectionPart {
  if (key === 'anchor') return 'anchor';
  if (key.startsWith('socket-')) return 'contact';
  if (order <= 4 || (kind !== 'edge' && kind !== 'center')) return kind;
  const x = Math.floor(Math.abs(offsetX)), y = Math.floor(Math.abs(offsetY));
  const outer = Math.floor((order - 3) / 2);
  if (kind === 'edge') return y === 0 ? 'edge' : y === outer ? 'wing' : 'innerWing';
  if (x === y) return x === 0 ? 'center' : x === outer ? 'xCenter' : 'innerX';
  if (order % 2 === 1 && !Math.min(x, y)) return Math.max(x, y) === outer ? 'tCenter' : 'innerT';
  return x > y ? 'obliqueX' : 'obliqueY';
}
