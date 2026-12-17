import type { FactoryHardware } from '../turnFeel';

type Outline = Partial<{
  corner: number; wing: number; center: number; gap: number; shoulder: number; rim: number; hub: number; cut: number;
}>;

// Both Spark V2 and QiYi M Pro specify the outer-to-inner ratio as 1.6:1.
const qiyiSeven = 31 * 5 / (5 + 2 * 1.6);

// Approximate inboard radii in the nominal speedDimensions frame, before
// subtracting the lip inset. Fit from perspective-corrected product photos
// with a same-size render as a low-resolution control. The 4x4 offsets and
// the fixed centre on 5x5+ are applied separately by the face builder.
// cut is the half-width of all inner rows combined, from the same face
// measurements or the stated outer-to-inner width ratio where available.
// Reflections usually obscure the true mechanical gap and outer bevel.
const estimates: Readonly<Record<string, Outline>> = {
  '222-flare': { corner: 7.85 },
  '222-gan251-m': { corner: 7.3 },
  '222-gan251-ui': { corner: 7.85 },
  '222-gan251-v2': { corner: 7.4 },
  '222-mgc2-beta': { corner: 7.85 },
  '222-mosheng': { corner: 8.45 },
  '222-qiyi-m-pro': { corner: 8.2 },
  '222-solar': { corner: 6.05 },
  '222-solar-s': { corner: 7.15 },
  '222-stellar': { corner: 7.65, gap: .16, rim: .41 },
  '222-tengyun-plus': { corner: 7.35 },
  '222-vin-v2': { corner: 7.4 },
  '222-warrior': { corner: 6.5 },
  '222-weipo-v5': { corner: 7.85 },
  '222-weipo-v5-ai': { corner: 8.85 },
  '222-yufeng': { corner: 8.15 },
  '222-yupo-ii': { corner: 8.1 },
  '444-ambition': { corner: 2.5, wing: 3.85, center: 3, cut: 14.5 },
  '444-aosu-v7': { corner: 1.85, wing: 3.55, center: 3.3, cut: 14.2 },
  '444-gan460-v2': { corner: 2.75, wing: 4.75, center: 2.8, cut: 14.75 },
  '444-jinghong': { corner: 1.9, wing: 3.5, center: 3.2, cut: 14.2 },
  '444-mgc4': { corner: 3.45, wing: 3.8, center: 3.15, cut: 14.8 },
  '444-mgc4-elite': { corner: 3.3, wing: 3.25, center: 2.85, cut: 14.8 },
  '444-mosheng': { corner: 2.7, wing: 2.7, center: 2.25, cut: 14.7 },
  '444-pocket': { corner: 2.75, wing: 3.5, center: 3.05, cut: 14.85 },
  '444-qiyi-m-pro-v2': { corner: 3.2, wing: 3.75, center: 2.95, cut: 14.6 },
  '444-solar': { corner: 3.05, wing: 2.8, center: 2.75, cut: 15.3 },
  '444-solar-s4m': { corner: 2.35, wing: 3.9, center: 2.6, cut: 15.3 },
  '444-stellar': { corner: 3.9, wing: 3.15, center: 2.45, cut: 14.8, gap: .12, rim: .28 },
  '444-vin-v2': { corner: 2.55, wing: 3.2, center: 3.05, cut: 14.75 },
  '444-warrior': { corner: 3.1, wing: 2.95, center: 2.7, cut: 15 },
  '444-yufeng': { corner: 3.05, wing: 3.35, center: 2.95, cut: 14.8 },
  '444-yusu-ii': { corner: 3.75, wing: 3.25, center: 2.55, cut: 14.8 },
  '444-zhilong': { corner: 2.75, wing: 3.45, center: 3.1, cut: 14.85 },
  '555-aochuang-v6': { corner: 2.75, wing: 3, center: 2.48, hub: 2.5, cut: 17 },
  '555-gan562-m': { corner: 1.95, wing: 3.55, center: 2.85, hub: 2.95, cut: 17.4 },
  '555-hong': { corner: 2.85, wing: 2.95, center: 2.45, hub: 2.9, cut: 17.4 },
  '555-mgc5': { corner: 2.4, wing: 2.95, center: 2.4, hub: 2.65, cut: 17.7 },
  '555-mosheng': { corner: 3.35, wing: 2.55, center: 1.95, hub: 2.15, cut: 18.4 },
  '555-nezha': { corner: 3.05, wing: 2.65, center: 2.25, hub: 2.45, cut: 17.6 },
  '555-pocket': { corner: 2.95, wing: 3, center: 2.4, hub: 2.35, cut: 17.75 },
  '555-qiyi-m-pro': { corner: 3.1, wing: 3.4, center: 2.65, hub: 2.45, cut: 17.4 },
  '555-solar': { corner: 3.15, wing: 2.8, center: 2.35, hub: 2.45, cut: 17.2 },
  '555-solar-s5m-plus': { corner: 3.55, wing: 2.85, center: 2.55, hub: 2.75, cut: 18.85 },
  '555-stellar': { corner: 3.2, wing: 2.85, center: 2.15, hub: 2.4, cut: 17.7, gap: .12, rim: .28 },
  '555-vin': { corner: 2.5, wing: 2.85, center: 2.3, hub: 2.55, cut: 17.45 },
  '555-warrior': { corner: 2.5, wing: 2.95, center: 2.35, hub: 2.3, cut: 17 },
  '555-yufeng': { corner: 2.75, wing: 2.95, center: 2.48, hub: 2.5, cut: 17.75 },
  '555-zhilong': { corner: 2.95, wing: 3.25, center: 2.6, hub: 2.6, cut: 17.75 },
  '666-aoshi-v4': { corner: 2.7, wing: 2.4, center: 1.85, cut: 17.7 },
  '666-meilong-v2': { corner: 2.35, wing: 2.05, center: 1.65, cut: 17.7 },
  '666-mgc6': { corner: 2.8, wing: 2.35, center: 1.85, cut: 18.3 },
  '666-mosheng': { corner: 2.35, wing: 2.25, center: 1.95, cut: 17.6 },
  '666-qiyi-m-pro': { corner: 2.6, wing: 2.35, center: 2.05, cut: 18.15 },
  '666-shadow-v3': { corner: 2.3, wing: 2.45, center: 1.95, cut: 18.35 },
  '666-solar': { corner: 2.4, wing: 2.05, center: 1.75, cut: 18.7 },
  '666-stellar': { corner: 3.15, wing: 2.35, center: 1.85, cut: 18.3, gap: .12, rim: .28 },
  '666-warrior': { corner: 2.35, wing: 2.35, center: 1.75, cut: 17.4 },
  '777-aofu-v5': { corner: 2.65, wing: 2.25, center: 1.7, hub: 1.85, cut: 18.2 },
  '777-meilong-v2': { corner: 2, wing: 1.95, center: 1.5, hub: 1.45, cut: 18.9 },
  '777-mgc7': { corner: 3.15, wing: 1.85, center: 1.45, hub: 1.55, cut: 19.3 },
  '777-mosheng': { corner: 2.45, wing: 1.95, center: 1.6, hub: 1.6, cut: 19.3 },
  '777-pocket': { corner: 2.55, wing: 1.95, center: 1.45, hub: 1.4, cut: 17.4 },
  '777-qiyi-m-pro': { corner: 2.85, wing: 2.2, center: 1.45, hub: 1.8, cut: qiyiSeven },
  '777-smc': { corner: 2.35, wing: 2.05, center: 1.55, hub: 1.6, cut: 17.35 },
  '777-solar': { corner: 2.15, wing: 1.75, center: 1.4, hub: 1.4, cut: 19.35 },
  '777-spark-v2': { corner: 2.5, wing: 1.9, center: 1.35, hub: 1.55, cut: qiyiSeven },
  '777-stellar': { corner: 3.3, wing: 1.75, center: 1.25, hub: 1.4, cut: 19.3, gap: .12, rim: .28 },
  '777-warrior': { corner: 3.25, wing: 2.1, center: 1.6, hub: 1.85, cut: 18.9 },
  '777-xiaosheng': { corner: 2.35, wing: 1.75, center: 1.55, hub: 1.95, cut: 17.45, gap: .11, rim: .26 },
};

export function layerOutline(hw: FactoryHardware): Outline | undefined {
  // ShengShou 7502A-1 has a tighter opening than its magnetic sibling.
  if (hw.id === '222-mosheng' && hw.edition === 'plain') return { corner: 5.5 };
  return estimates[hw.id];
}
