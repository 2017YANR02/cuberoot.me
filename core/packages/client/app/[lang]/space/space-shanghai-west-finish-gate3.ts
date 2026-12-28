import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { arcade, mallFinishes, segment } from './space-xuhui-dome-mall-common';
import { coping, threeOutline } from './space-xuhui-dome-mall-scales';
import { plot, type Plot } from './space-xuhui-plot';

// HCCH, Gate M No. 3, inner-street photographs and facade detail 037.
// https://www.gooood.cn/west-bund-dream-center-bldg1bldg3-by-hcch-studio.htm
// https://www.archdaily.com/1033606/west-bund-dream-center-bldg1-plus-bldg3-hcch-studio
// Only the projecting gold edge of the silver mesh frame. The folded
// section and keeper sizes are estimated against the existing 112 mm web.
function finEdges(p: Plot, side: number) {
  const f = segment(p, threeOutline[side], threeOutline[side + 1]);
  const bays = Math.round(f.width / 1.914), shelf = 16.804;
  // Match the two tiers in threeVeil and leave the corner returns bare.
  for (let j = 1; j < bays; j++) {
    const u = f.width * (j / bays - .5);
    const fold = [
      f.pt(u - .042, -.012), f.pt(u - .042, .013), f.pt(u - .024, .035),
      f.pt(u + .024, .035), f.pt(u + .042, .013), f.pt(u + .042, -.012),
    ];
    for (const [low, high, knee] of [
      [arcade + .239, shelf - .037, 1.887],
      [shelf + .087, coping - .048, 1.011],
    ]) {
      // Seat the fold 11 mm into the return. Stop below the roof slab
      // and clear of the continuous horizontal trim over the lower tier.
      p.slab('brass', fold, low + .019, Math.min(high - .057, coping - .29));
      for (const y of [low + knee, high - 1.492]) {
        f.box('champagne', u, y, .016, .096, .043, .063);
      }
    }
  }
}

export const westFinishGate3: ShanghaiSite = {
  key: 'westBundGate3FinEdges',
  ways: [],
  requires: [863990757],
  build: plot('Gate M 3 inner street folded fin edges', [137, 396], p => {
    mallFinishes(p);
    finEdges(p, 2);
    finEdges(p, 3);
  }),
};
