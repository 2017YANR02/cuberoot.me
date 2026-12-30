import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { litColumn, mallFinishes, panel, segment, shops } from './space-xuhui-dome-mall-common';
import { steps } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';
import { plaza } from './space-xuhui-survey';

// Arup's podium entrance photograph and description show a 13.2 m inclined
// glass box with corner ribs raking in two directions.
// https://www.gooood.cn/structure-analysis-of-lumina-shanghai-china-by-arup.htm
// The fork shape and 112 mm pad diameter are estimates scaled to the existing
// 146 mm corner cover and the six courses in lumina-gateway's glassWall.
export const westFinishPodium: ShanghaiSite = {
  key: 'westFinishPodium',
  ways: [],
  requires: [863990735],
  build: plot('Lumina podium corner glass clamps', [-193, 334], p => {
    mallFinishes(p);
    // The existing podium has the complete inclined wall, but its Long'ai /
    // Yunxiu edge still reads as a blank sheet at pedestrian height. Keep
    // this increment on that edge so the shopfront and arrival can be
    // reviewed independently from the authored gateway and skybridge.
    // Long'ai / Yunxiu entrance, edge 7 of lumina-podium's retail footprint.
    const f = segment(p, [-157.795, 379.405], [-142.642, 363.222]);
    const height = 13.2, rake = 1.157 / height;
    const depth = (h: number) => 2.054 + h * rake;
    const corner = (h: number) => 8.294 - .23 - .31 * h / height;
    const sill = plaza + 5.391;

    p.paint('entry steel', 0x68737a, .57, .31, .12);
    p.paint('entry bronze', 0xb58a62, .59, .32, .23);
    const entryGlass = p.paint('entry glass', 0x6f929d, .31, .18, .14);
    entryGlass.transparent = true;
    entryGlass.opacity = .42;
    entryGlass.depthWrite = false;
    p.paint('entry glow', 0xffd9a9, .07, .34, 2.76);

    // Low retail bays follow the survey edge and stop below the inclined
    // screen. The regular bays give the street a readable commercial scale
    // without adding a second building footprint.
    shops(p, [[-157.795, 379.405], [-142.642, 363.222]], sill, plaza + 9.82, 1.91);

    // A recessed double-door portal sits behind the centre of the canopy.
    // Keep the clear panel shallow so it does not seal the original opening.
    const doorHalf = 2.76;
    panel(p, f, 'entry glass', -doorHalf, doorHalf, sill + .06, sill + 3.32, .182);
    panel(p, f, 'entry bronze', -doorHalf - .075, doorHalf + .075, sill + 3.28, sill + 3.40, .164);
    for (const u of [-doorHalf, 0, doorHalf]) {
      f.box('entry steel', u, sill + 1.67, .229, .068, 3.18, .108);
      f.box('entry bronze', u, sill + 3.33, .205, .11, .11, .18);
    }
    f.box('entry steel', 0, sill + .118, .214, doorHalf * 2 + .14, .09, .26);

    // A thin rain hood projects over the threshold. The shallow underside
    // strip is emissive for the same warm entry cue used by the other mall
    // portals, while the outer folded lip stays metal in daylight.
    const canopyY = sill + 3.68;
    const canopyDepth = 1.52;
    p.slab('entry bronze', [
      f.pt(-4.06, .08), f.pt(4.06, .08),
      f.pt(4.06, canopyDepth), f.pt(-4.06, canopyDepth),
    ], canopyY, .115);
    f.box('entry glow', 0, canopyY - .073, .63, 7.72, .045, .82);
    f.box('entry steel', 0, canopyY + .006, canopyDepth - .045, 8.18, .062, .075);
    for (const u of [-3.72, 3.72]) {
      f.box('entry bronze', u, canopyY - .008, .09, .112, .115, .16);
      f.box('entry steel', u, canopyY - .008, canopyDepth - .08, .09, .115, .16);
    }

    // Two square-edged piers set the arrival width. Their lower collars
    // remain above the sill so the existing paving and collision opening
    // stay unchanged.
    for (const u of [-3.63, 3.63]) {
      litColumn(p, f.pt(u, .29), sill - .02, canopyY + .02, .295);
      f.box('entry bronze', u, sill + .13, .275, .71, .14, .66);
      f.box('entry glow', u, canopyY - .16, .29, .26, .036, .23);
    }

    // Six shallow granite treads bridge the forecourt to the raised sill.
    // They face the door and sit outside the glazed wall, leaving the shop
    // bays at either side untouched.
    steps(p, f.pt(0, 2.12), f.pt(0, .24), sill - .01, sill + .71, 5.58, 6, true);

    for (const side of [-1, 1]) {
      for (let row = 1; row < 6; row++) {
        const h = height * row / 6;
        const u = side * corner(h);
        f.box('steel', u, sill + h, depth(h) + .081, .124, .154, .096);
        // Straddle each transom. Offset the shoes along the pane normal,
        // keeping the dark gasket against the glass at both ends of the rake.
        for (const sign of [-1, 1]) {
          const y = h + sign * .139;
          const x = side * (corner(y) - .219);
          const point = (d: number, angle = 0, r = 0) => {
            const dy = r * Math.sin(angle);
            return f.at(x + r * Math.cos(angle), sill + y + dy - rake * d, depth(y + dy) + d);
          };
          p.beam('silver', f.at(u, sill + h, depth(h) + .092), point(.053), .049);
          const ring = (i: number) => {
            const angle = i * Math.PI / 4;
            return [point(-.007, angle, .056), point(.042, angle, .056), point(.081, angle, .043)];
          };
          let a = ring(0);
          for (let i = 1; i <= 8; i++) {
            const b = ring(i);
            p.tri('graphite', point(-.007), b[0], a[0]);
            p.quad('graphite', a[0], b[0], b[1], a[1]);
            p.quad('silver', a[1], b[1], b[2], a[2]);
            p.tri('silver', point(.081), a[2], b[2]);
            a = b;
          }
        }
      }
    }
  }),
};
