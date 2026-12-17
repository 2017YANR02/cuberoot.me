import type { SpeedOrder } from '../define';
import type { FactoryHardware } from '../turnFeel';
import { layerOutline } from './layerOutlines';
import { speedDimensions } from './speedMold';

export type FaceOutline = Readonly<Record<keyof typeof speedDimensions[3], number> & { hub?: number }>;

// The three radii touch the same junction of four facelets. Estimates fit
// the visible contour of the ABS, not a circle centred in the intervening
// hole. All 3x3s use the renderer's 56-unit envelope. See the junction
// samples and face-on comparisons in the local wca/outline archive.
// Gap is the mould separation. The two edge fillets also contribute to
// the dark band in a reference photo, so their values must be fitted together.
function face(corner: number, wing: number, center: number, gap: number, rim: number) {
  return { corner, wing, center, gap, rim };
}

const three: Record<string, ReturnType<typeof face>> = {
  '333-gan16': face(.98, 5.95, 6.28, .07, .23),
  '333-gan16-ui': face(.6, 6.05, 6.9, .06, .19),
  '333-gan-i4': face(.38, 5.31, 6.23, .07, .25),
  '333-gan17': face(1.06, 5.6, 6.39, .12, .32),
  '333-aolong-v6': face(.83, 5.58, 6.02, .08, .24),
  '333-weilong-v11': face(.84, 5.58, 6.12, .07, .23),
  '333-weilong-v11-ai': face(.82, 5.51, 5.88, .06, .19),
  '333-super-aolong': face(.7, 5.53, 6, .07, .23),
  '333-super-aolong-ai': face(.66, 5.68, 5.9, .07, .23),
  '333-aolong-v5-ai': face(.88, 5.72, 6.03, .07, .23),
  '333-super-weilong-v2': face(.94, 5.77, 6.23, .07, .2),
  '333-super-weilong-v2-ai': face(.84, 5.76, 6.17, .07, .2),
  '333-pb-wr': face(.93, 5.63, 5.99, .06, .19),
  '333-tg-v2': face(1.87, 5.58, 6.24, .07, .23),
  '333-mfg-g3': face(.8, 6.81, 5.96, .07, .22),
  '333-tornado-v4-ai': face(1.47, 5.09, 5.05, .19, .41),
  '333-tornado-v5': face(1.95, 5.1, 5.78, .14, .31),
  '333-m-pro-v3-ai': face(2.45, 5.94, 6.03, .07, .19),
  '333-m-pro-v3': face(1.54, 5.11, 4.69, .12, .31),
  '333-stellar': face(1.08, 5.76, 5.88, .09, .28),
  '333-meta3': face(1.59, 5.02, 5.4, .08, .23),
  '333-mgc3-beta': face(2.78, 4.78, 5.29, .07, .23),
  '333-guhong-pro-plus': face(2.09, 5.3, 5.17, .07, .22),
  '333-zhanchi-v5': face(.89, 5.96, 5.11, .07, .23),
  '333-ms3r': face(1, 5.73, 6.2, .06, .17),
  '333-longlin': face(1.6, 5.91, 6.94, .06, .23),
  '333-waverider-v2': face(.71, 5.22, 5.84, .14, .35),
  '333-vin3': face(1.05, 5.35, 6.1, .07, .22),
  '333-huanglong-v2': face(1.68, 5.52, 5.65, .07, .24),
  '333-tianma-x3-plus-v4': face(1.43, 5.6, 6.11, .08, .26),
};

// Do not scale the slice planes, pivots or hand-turn targets with the
// decorative radius. The light occlusion hull and the visible rim agree.
export function faceOutline(order: SpeedOrder, hw?: FactoryHardware): FaceOutline {
  const base = speedDimensions[order];
  if (!hw || order >= 8) return base;
  if (order === 3 && hw.design) {
    const r = hw.design.rounding / 100;
    const simple = hw.design.edition === 'original';
    const outside = .32 + r * (simple ? 1 : 2.6);
    const junction = simple ? outside + .25 : 1.8 + 4.6 * r;
    return { ...base, ...face(outside, junction, junction + (simple ? .1 : .5),
      simple ? .48 : .18, simple ? .24 : .26 + .27 * r), shoulder: .4 + r * 1.25 };
  }
  if (order === 3 && hw.id === '333-alpha-cc') {
    // Rectified top faces from the two boxed black kits. CC2 is only
    // documented as a combination of parts, so keep the earlier outline.
    const later = hw.edition === 'cc3' || hw.edition === 'cc3-white';
    const radius = later ? 4.1 : 3.8;
    return { ...base, shoulder: later ? 1.55 : 1.4, rim: .32, corner: radius, wing: radius, center: radius };
  }
  if (order === 3 && (hw.id.startsWith('333-alpha-') || hw.id === '333-diansheng-type-e')) {
    return { ...base, shoulder: .46, rim: .28, corner: .89, wing: .89, center: .89 };
  }
  if (hw.id === '333-gan16' && (hw.edition === 'aqualis' || hw.edition === 'amyth')) {
    return { ...base, ...face(1.05, 6.25, 8.69, .1, .28) };
  }
  if (hw.id === '333-stellar' && hw.edition === 'ultra') return { ...base, ...three['333-meta3'] };
  const change = hw.id === '333-gan17' && hw.edition === 'new-black'
    ? face(.9, 5.93, 5, .16, .33)
    : order === 3 ? three[hw.id] : layerOutline(hw);
  return change ? { ...base, ...change } : base;
}
