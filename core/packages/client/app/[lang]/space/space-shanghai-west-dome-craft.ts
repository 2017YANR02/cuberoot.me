import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { centre, fanAngle, pitch, sides, skirt } from './space-xuhui-dome-shell';
import { facade, type Facade } from './space-xuhui-elements';
import { plot, type Plot } from './space-xuhui-plot';
import { plaza, polar } from './space-xuhui-survey';

// SHL describes recycled-glass aggregate and pressed waste-glass panels
// at the entrances: https://www.archdaily.cn/cn/1017864/xi-an-qiong-ding-yi-zhu-zhong-xin-shljian-zhu-shi-wu-suo
// Fit the exposed GRC noses in dome-bays, leaving the central glass and
// light strips visible. The joint spacing follows alternate 906 mm courses
// of the existing concrete finish. The bevel and relief are estimates.
const levels = [plaza + .04, .906, 3 * .906, 5 * .906, plaza + 6.13];

function pierCaps(p: Plot, f: Facade, depth: number, inner: number, outer: number) {
  for (const side of [-1, 1]) {
    const x = side * (inner + outer) / 2;
    const half = (outer - inner) / 2 - .004;
    for (let i = 1; i < levels.length; i++) {
      const low = levels[i - 1] + .006, high = levels[i] - .006;
      const edge = (inset: number, v: number) => [
        f.at(x - half + inset, low + inset, v), f.at(x + half - inset, low + inset, v),
        f.at(x + half - inset, high - inset, v), f.at(x - half + inset, high - inset, v),
      ];
      // Seat the bevel inside the concrete. Vary the pressed face slightly
      // so its highlights separate as the viewer walks around the building.
      const back = edge(0, depth - .003);
      const face = edge(.009, depth + .019);
      const crown = f.at(x + (p.random() - .5) * half * .56,
        low + (high - low) * (.32 + p.random() * .36), depth + .022 + p.random() * .002);
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4;
        p.quad('glass-edge', back[j], back[next], face[next], face[j]);
        p.tri('pressed-glass', face[j], face[next], crown);
      }
    }
  }
}

export const westDomeCraft: ShanghaiSite = {
  key: 'westDomeCraft', ways: [], requires: [321093879],
  build: plot('West Bund Dome pressed glass', centre, p => {
    p.paint('pressed-glass', 0xa9bfba, .19, .29, .035);
    p.paint('glass-edge', 0x708f88, .24, .21, .019);
    const radius = skirt / Math.cos(pitch / 2);
    for (let i = 0; i < sides; i++) {
      const angle = fanAngle(i), corner = angle + pitch / 2;
      // Paired 137 mm webs at mid-bay, then the two narrow shoulders of
      // the shared 310 mm fin beside its 166 mm illuminated inlay.
      pierCaps(p, facade(p, ...centre, -angle), skirt + .051, .231 - .137 / 2, .231 + .137 / 2);
      pierCaps(p, facade(p, ...polar(...centre, radius, corner), -corner), .09, .166 / 2, .31 / 2);
    }
  }),
};
