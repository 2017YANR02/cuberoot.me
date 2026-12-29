import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import { parkGrade, parkPaths, pathSide } from './space-xuhui-land';
import type { Plot } from './space-xuhui-plot';
import { drums, mix, polar3, right, tankWays } from './space-xuhui-survey';

// OPEN, TANK Shanghai: ground plan, exploded drums and section on pp. 4, 6.
// The stair is between the shells. Only the projecting round entrance
// faces the west approach, with the two leaves recessed behind the lip.
// https://jzgc.cug.edu.cn/__local/E/56/19/3ECAEF222A746F3A7FCE632F9E9_2AE4A50E_3A1AB3.pdf?e=.pdf#page=6
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=4
// Folds and mount depths are estimates fitted to tube() in space-xuhui-entrances.
const { x, z, r, base } = drums[0];
const wall = x - r, axis = base + 1.04, foot = -Math.asin(1.055 / 1.895);

function sleeves(p: Plot) {
  // Stay on the existing 44 chords. The outer seat follows the round
  // steel tank, while the inner glass stop lies in the flat door plane.
  const fold = (finish: string, outer: boolean, r0: number, d0: number, r1: number, d1: number) =>
    p.patch(finish, 44, 1, (u, v): Vec3 => {
      const t = mix(foot, Math.PI - foot, u), radius = mix(r0, r1, v);
      const dz = radius * Math.cos(t), depth = mix(d0, d1, v);
      const a = outer ? x - Math.sqrt(r * r - dz * dz) - depth : wall + depth;
      return [a, axis + radius * Math.sin(t), z + dz];
    });
  fold('graphite', true, 2.103, -.012, 2.103, .021);
  fold('zinc', true, 2.103, .021, 2.068, .029);
  fold('chalk', true, 2.068, .029, 2.017, .106);
  fold('zinc', true, 2.017, .106, 2.001, .106);
  fold('zinc', false, 1.904, .275, 1.876, .246);
  fold('graphite', false, 1.876, .246, 1.876, .314);
}

function frame(p: Plot) {
  // Connect the old rectangular frame and lamp to the fanlight backing.
  p.box('graphite', wall + .267, base + 2.36, z, .088, .075, 2.535);
  p.box('graphite', wall + .262, base + 2.592, z, .109, .117, 1.729);
  for (const side of [-1, 1]) {
    const edge = z + side * 1.26;
    p.box('graphite', wall + .266, base + 1.186, edge, .094, 2.344, .055);
    for (const level of [.344, 1.97]) {
      p.box('graphite', wall + .215, base + level, z + side * 1.293, .152, .088, .028);
      p.box('zinc', wall + .143, base + level, z + side * 1.266, .032, .156, .054);
    }
    // The four existing handle stems stop 23 mm short of the two panes.
    const cz = z + side * .123;
    for (const level of [.81, 1.41]) {
      p.box('graphite', wall + .212, base + level, cz, .024, .073, .053);
      p.box('zinc', wall + .1875, base + level, cz, .033, .043, .043);
    }
    for (const end of [-1, 1]) {
      const y = base + 1.12 + end * .359;
      const cap = (i: number) => polar3(wall + .084, cz, .0176, end * i * tau / 8, y);
      for (let i = 1; i < 7; i++) p.tri('zinc', cap(0), cap(i), cap(i + 1));
    }
  }
  // Back the existing extruded numerals. Keep the plaque and its three
  // small lines visible without duplicating any text or adding a light.
  p.radial('graphite', x, z, r + .084, -right - .246, base + 1.49, .374, .294, .039);
}

function threshold(p: Plot) {
  // Bed the five existing entrance strips into the granite slab.
  p.box('graphite', wall - .504, base + .011, z, .335, .017, 2.598);
  for (const side of [-1, 1])
    p.box('zinc', wall - .504, base + .017, z + side * 1.299, .346, .025, .034);
}

// The west approach ends above the door slab. Follow the same grade and
// uninterrupted pair of kerbs as walks(), leaving the paved surface alone.
function approach(p: Plot) {
  const index = parkPaths.findIndex(({ plan }) => plan[0][1] === z && plan[0][0] < wall);
  if (index < 0) return;
  const { plan, width } = parkPaths[index];
  const lift = .044 + .005 * (parkPaths.length - index);
  const at = ([a, b]: Point, h: number): Vec3 => [a, parkGrade(a, b) + h, b];
  const face = (a: Point, b: Point, h: number) =>
    p.quad('zinc', at(a, h), at(b, h), at(b, -.012), at(a, -.012));
  const kerb = (side: number) => {
    const line = pathSide(plan, side * (width / 2 + .052));
    // Inset 2 mm under the 122 mm lip, stopping at the park boundary.
    const edge = pathSide(line, side * .059);
    const start = pathSide(line, -side * .061)[0];
    edge[0][0] -= .002;
    start[0] -= .002;
    edge[edge.length - 1][0] = Math.max(-40, edge[edge.length - 1][0]);
    if (side > 0) face(edge[0], start, lift + .011);
    else face(start, edge[0], lift + .011);
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1], b = edge[i];
      if (side > 0) face(b, a, lift + .011);
      else face(a, b, lift + .011);
    }
    return start;
  };
  face(kerb(1), kerb(-1), lift);
}

export const xuhuiFirstEntrance: ShanghaiSite = {
  key: 'xuhuiFirstEntrance', ways: [], requires: tankWays,
  build: tankPlot('TANK 1 entrance', [x, z], p => {
    sleeves(p);
    frame(p);
    threshold(p);
    approach(p);
  }),
};
