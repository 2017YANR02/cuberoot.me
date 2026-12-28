import { Vector3 } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fourth, fourthWindows } from './space-shanghai-west-tank-plan';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import { deg, polar3, tankWays } from './space-xuhui-survey';

// Meadow elevation and Tank 4's gallery reveal in OPEN's project coverage:
// https://www.openarch.com/sites/default/files/pdf/2019-08/2019_07_TA.pdf#page=3
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=4
// Section depths are visual estimates. Keep the original glass, mullions,
// welded outer lips and roof fitting on their own sites.
const folds: [finish: string, margin: number, depth: number, drip: number][] = [
  ['chalk', .029, .038, .039], ['chalk', -.012, .038, .039],
  ['zinc', -.053, -.065, .126], ['graphite', -.061, -.076, 0],
  ['graphite', -.063, -.145, 0],
];

export const xuhuiFourthRim: ShanghaiSite = {
  key: 'xuhuiFourthRim', ways: [], requires: tankWays,
  build: tankPlot('TANK 4 meadow window rims', [fourth.x, fourth.z], p => {
    const { x, z, r, base } = fourth;
    const origin = new Vector3(), along = new Vector3(), across = new Vector3();
    for (const [angle, height, width, span] of fourthWindows) {
      if (angle < -90 || angle >= 0) continue;
      const flat = (width - span) / 2;
      // Share the rolled shell's end chords and the stations along its flats.
      // A straight sill between the spring points would dip behind the glass.
      const ends = flat ? 14 : 11, run = Math.ceil(2 * flat / .46);
      const path: [centre: number, dx: number, dy: number][] = [];
      for (const side of [1, -1]) {
        for (let i = 0; i < ends; i++) {
          const a = Math.PI * i / ends;
          path.push([side * flat, side * Math.sin(a), -side * Math.cos(a)]);
        }
        for (let i = 0; i < run; i++) path.push([side * flat * (1 - 2 * i / run), 0, side]);
      }

      // Turn out over the original sill's 30 mm lower edge before tapering
      // into the jambs. The inner seal stops short of both pane depths.
      const ring = (margin: number, depth: number, drip = 0) => {
        // All welds have the same outer shoulder. Only the inboard part
        // narrows on the small portholes, leaving their clear opening.
        const radius = span / 2 + (flat || margin > 0 ? margin : margin * .45);
        return path.map(([centre, dx, dy]) => {
          const projection = flat ? drip * Math.max(0, -dy) ** 4 : 0;
          return polar3(x, z, r + depth + projection, angle * deg + (centre + radius * dx) / r,
            base + height + radius * dy);
        });
      };
      // Balance the short end chords with the long flats. Wrap the tangent
      // across the UV seam so that highlights continue around each fold.
      const n = path.length, station = (u: number) => Math.round(u * n) % n;
      let outer = ring(.032, .012);
      for (const [finish, margin, depth, drip] of folds) {
        const inner = ring(margin, depth, drip);
        p.patch(finish, n, 1, (u, v) => (v ? inner : outer)[station(u)], undefined, (u, v) => {
          const i = station(u), row = v ? inner : outer;
          origin.fromArray(row[i]);
          along.fromArray(row[(i + 1) % n]).sub(origin).normalize();
          along.sub(across.fromArray(row[(i + n - 1) % n]).sub(origin).normalize());
          across.fromArray(inner[i]).sub(origin.fromArray(outer[i]));
          along.cross(across).normalize();
          return [along.x, along.y, along.z];
        });
        outer = inner;
      }
    }
  }),
};
