import { localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { lobbyGlass } from './space-shanghai-west-tank-plan';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { plaza, tankWays } from './space-xuhui-survey';

// OPEN, street view of the two silver eaves meeting above the entrance.
// https://www.openarch.com/sites/default/files/pdf/2019-08/2019_07_TA.pdf#page=2
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=3
// Keep the original glazed bays, vertical joints, strip lights and sign.
// The folds and lamp saddles are estimated to fit the existing soffit.
const [north, east] = lobbyGlass;
const eastBays = 38, southEnd = east.z + east.pitch * eastBays;
type Fold = [depth: number, height: number];
type Metal = 'graphite' | 'zinc';

function foldedEdge(p: Plot, finish: Metal, section: Fold[]) {
  // Both legs meet on the same diagonal. Stop the returns at the piers.
  const endGap = .018;
  const path = ([d, h]: Fold): Vec3[] => [
    [north.x + endGap, h, north.z + d], [east.x - d, h, north.z + d], [east.x - d, h, southEnd - endGap],
  ];
  const first = path(section[0]);
  let prev = first;
  for (let j = 1; j < section.length; j++) {
    const next = path(section[j]);
    for (const i of [0, 1]) p.quad(finish, prev[i], prev[i + 1], next[i + 1], next[i]);
    if (j > 1) {
      p.tri(finish, first[0], prev[0], next[0]);
      p.tri(finish, first[2], next[2], prev[2]);
    }
    prev = next;
  }
}

function soffit(p: Plot) {
  // Continue the two-bay joints under the soffit. Each alternate joint
  // stops on either side of a light. Its shoe fills the 6.5 mm head gap.
  const joint = (a: Vec3, b: Vec3) => {
    const dx = b[0] - a[0], dz = b[2] - a[2];
    const scale = .0095 / Math.hypot(dx, dz); // Match the existing 19 mm seams.
    const edge = ([x, y, z]: Vec3, side: number): Vec3 =>
      [x + side * dz * scale, y + .014, z - side * dx * scale];
    p.quad('graphite', edge(a, -1), a, b, edge(b, -1));
    p.quad('graphite', a, edge(a, 1), edge(b, 1), b);
  };
  for (const wing of lobbyGlass) {
    const { x, z, turn, pitch } = wing;
    const at = localFace(x, z, turn);
    const count = turn ? eastBays : north.last;
    for (let j = 2; j < count; j += 2) {
      const u = pitch * j;
      const cut = (a: number, b: number) => joint(at(u, 3.792, a), at(u, 3.792, b));
      if (j % 4 === 2) {
        p.box('zinc', ...at(u, plaza + 4.133, 1.53), .156, .036, .174, turn);
        cut(.975, 1.45);
        cut(1.61, 2.057);
      } else cut(.975, 2.057);
    }
  }
  const corner = (d: number): Vec3 => [east.x - d, 3.792, north.z + d];
  joint(corner(1.024), corner(2.047));
}

export const xuhuiPlazaCanopy: ShanghaiSite = {
  key: 'xuhuiPlazaCanopy', ways: [], requires: tankWays,
  build: tankPlot('TANK plaza eave folds and downlight seats', [52, 58], p => {
    // Return into the lip behind the existing outer edge. Keep the
    // continuous light at 2.058 m clear along the inside of the fold.
    foldedEdge(p, 'zinc', [
      [2.122, 3.908], [2.122, 3.889], [2.153, 3.876],
      [2.293, 3.876], [2.338, 3.887], [2.338, 3.926],
    ]);
    // Close the 8.5 mm slit between the concrete head and the fascia
    // liner with a recessed dark return. Keep the cap above it distinct.
    foldedEdge(p, 'graphite', [[2.291, 4.463], [2.291, 4.513], [2.253, 4.513], [2.253, 4.463]]);
    foldedEdge(p, 'zinc', [[2.286, 4.541], [2.32, 4.564], [2.32, 4.599], [2.265, 4.622]]);
    soffit(p);
  }),
};
