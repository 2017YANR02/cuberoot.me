import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { offset } from './space-xuhui-kit';
import { Elevation, fillet, mediaFinishes } from './space-xuhui-media-bays';
import { plot } from './space-xuhui-plot';
import { between, heading, mix, plaza, right } from './space-xuhui-survey';

// RLP's west entrance street photograph and notes on the rose-gold frames:
// https://www.pinsupinsheji.com/h-nd-2786.html
// https://www.sohu.com/a/392233718_803109
// The tall ground-floor windows have a narrow division inside each folded
// frame. Measure centre depths at the two storey rings of the existing
// Tencent cassettes, in metres. Bays 50–53 are behind the entrance box.
const streetBays: [bay: number, foot: number, head: number][] = [
  [44, .089, .49717], [45, .44346, .089], [46, .34656, .089],
  [47, .089, .48547], [48, .43928, .089], [49, .33571, .089],
  [54, .089, .33911], [55, .28547, .089], [56, .089, .089],
  [57, .089, .089], [58, .089, .31645], [59, .089, .29129],
  [0, .39980, .089], [1, .089, .48870], [2, .089, .46282],
];

function streetGlazing(tower: Elevation) {
  const base = plaza - .39, top = 6.83;
  const sill = fillet(tower, 53.64, 34.95, 8.43, 14, 6, 5);
  const head = fillet(tower, 54.19847, 35.39099, 8.52946, 14, 6, 5);
  // Estimated 48 mm face on a wider dark gasket. The return folds into
  // each pane so the mullion follows both the tower swell and pane tilt.
  const profile = [[-.042, -.006], [-.042, .016], [-.024, .016], [-.024, .055],
    [.024, .055], [.024, .016], [.042, .016], [.042, -.006]];
  for (const [i, d0, d1] of streetBays) {
    const j = (i + 1) % sill.length;
    const yaw = heading(sill[i], sill[j]);
    const low = between(sill[i], sill[j], .5), high = between(head[i], head[j], .5);
    const section = (y: number) => {
      const v = (y - base) / (top - base);
      const centre = between(low, high, v);
      return profile.map(([u, depth]): Vec3 => {
        const [x, z] = offset(...centre, yaw, u, -mix(d0, d1, v) - depth);
        return [x, y, z];
      });
    };
    const foot = section(plaza - .01), cap = section(top - .089);
    for (let k = 0; k + 1 < profile.length; k++) {
      tower.p.quad(k < 2 || k > 4 ? 'liner' : 'champagne', foot[k], cap[k], cap[k + 1], foot[k + 1]);
    }
  }
}

function portal(f: Elevation) {
  // The existing flared cheeks run from 0.54 to 2.43 m projection.
  // Estimate ten cladding courses from the oblique street photograph.
  for (const u of [-5.71, 5.71]) {
    for (let i = 1; i < 10; i++) {
      const y = mix(plaza, 18.25, i / 10), nose = mix(.54, 2.43, i / 10);
      f.block('liner', u, y, (nose - 1.1) / 2, .478, .023, nose + 1.126);
    }
  }
  // The seven panes already have their left mullions and clamp plates.
  // Close only the right return and run fine seals between those plates.
  const edge = 7 * 1.52 / 2;
  f.block('brushed', edge, 10.341, -.049, .057, 13.91, .135);
  for (const y of [6.66, 9.72, 12.83, 15.91]) {
    f.block('silver', edge, y, .044, .087, .337, .066);
    for (let i = 0; i < 7; i++) {
      const u = i * 1.52 - edge;
      f.block('liner', u + .76, y, -.096, 1.467, .026, .026);
    }
  }
  // Fold a fine metal lip round the existing canopy above the downlights.
  f.block('champagne', 0, 3.81, 4.077, 12.238, .063, .031);
  for (const u of [-6.108, 6.108]) f.block('champagne', u, 3.81, 2.14, .027, .063, 3.842);
}

export const westShoreTencent: ShanghaiSite = {
  key: 'westBundTencentPortal', ways: [], requires: [863990737],
  build: plot('Tencent west portal and corner glazing', [-317, 428], p => {
    mediaFinishes(p);
    const tower = new Elevation(p, -316.68, 424.97, .087);
    streetGlazing(tower);
    portal(tower.side(-28.55, -.11, right));
  }),
};
