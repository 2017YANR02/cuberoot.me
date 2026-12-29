import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import type { Vec3 } from './space-state';
import { tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { deg, drums, mix, polar3, right, tankWays } from './space-xuhui-survey';

// OPEN's built view, tank axon and section through the courtyard stair:
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_AJ.pdf#page=3
// https://www.openarch.com/sites/default/files/pdf/2019-08/2019_07_TA.pdf#page=4
// Match terraceTwo in space-xuhui-roofs. Keep its treads, both glass
// guards, deck, glazing and grilles. Fold depths and landing run are estimates.
const { x, z, r, eave } = drums[1];
const floor = eave - .30, cx = x - 2.32, cz = z - .24;
const start = -1.85, end = .88, steps = 23, rise = 3.82;
const at = (t: number, radius: number, y: number) => polar3(cx, cz, radius, t, y);

function courtyard(p: Plot) {
  // Close the open inside of the 84-sided rolled coping. The glass and
  // mullions below end at different elevations, inside the two folded shoes.
  p.lathe('chalk', cx, cz, [[4.48, floor + .165], [4.48, floor - .025]], 84);
  p.lathe('graphite', cx, cz, [[4.48, floor - .025], [4.426, floor - .247],
    [4.545, floor - .372]], 84);
  p.lathe('zinc', cx, cz, [[4.548, floor - 3.915], [4.367, floor - 3.915],
    [4.367, floor - 4.04], [4.548, floor - 4.064]], 56);
}

function stair(p: Plot) {
  // The tread slabs follow chords, one chord per riser. The top return
  // of this folded stringer stays inside each 220 mm slab along its run.
  // Recess the end plate 1.5–2.2 mm behind the first vertical riser.
  const run = (u: number, radius: number, delta: number) =>
    at(Math.max(start + .0005, mix(start, end, u)), radius, floor - u * rise - delta);
  const edge = (finish: string, a: number, h: number, b: number, k: number) =>
    p.patch(finish, steps, 1, (u, v) => run(u, mix(a, b, v), mix(h, k, v)));
  edge('zinc', 3.164, .032, 3.081, .032);
  edge('zinc', 3.081, .032, 3.081, .275);
  edge('graphite', 3.081, .275, 3.122, .308);
  edge('chalk', 3.122, .308, 4.337, .308);
  edge('zinc', 4.337, .308, 4.337, .032);
  p.quad('zinc', run(0, 3.081, .032), run(0, 3.081, .275),
    run(0, 4.337, .308), run(0, 4.337, .032));
  p.tri('zinc', run(0, 3.081, .275), run(0, 3.122, .308), run(0, 4.337, .308));
  // One seat above the glass head, the rest against the opaque sector.
  for (const i of [0, 6, 11, 16]) {
    const u = (i + .5) / steps, depth = i ? .214 : .065;
    p.beam('zinc', run(u, 4.315, depth), run(u, 4.555, depth), .137, 4, .112);
  }
}

function landingRail(p: Plot, stop: number, y: number) {
  // The last sloping tube has an oblique end. Match that cross-section,
  // then mitre the two bends so that the horizontal flats meet only once.
  const radius = 3.145, h = y + .92;
  const mid = end - (end - start) / (2 * steps);
  const tilt = Math.atan2(rise / steps, 2 * radius * Math.sin(end - mid));
  const ring = (i: number, v: number): Vec3 => {
    const dr = .023 * Math.cos(v * tau), dy = .023 * Math.sin(v * tau);
    if (i === 0) {
      const [a, , b] = at(end, radius, h), shift = dy * Math.sin(tilt);
      return [a + dr * Math.sin(mid) + shift * Math.cos(mid), h + dy * Math.cos(tilt),
        b + dr * Math.cos(mid) - shift * Math.sin(mid)];
    }
    if (i < 3) return at(mix(end, stop, i / 3), radius + dr, h + dy);
    const [a, j, b] = at(stop, i === 3 ? radius + dr : 4.29 + dy, i === 5 ? y - .01 : h + dy);
    return [a - dr * Math.cos(stop), j, b + dr * Math.sin(stop)];
  };
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 6; k++) {
      const a = k / 6, b = (k + 1) / 6;
      p.quad('zinc', ring(i, a), ring(i + 1, a), ring(i + 1, b), ring(i, b));
    }
  }
  for (const t of [end, stop]) p.beam('zinc', at(t, radius, y - .01), at(t, radius, h), .033, 5);
}

function landing(p: Plot) {
  // One riser below the final tread. Return the outer bearing to the wall
  // below the sill, leaving the panes and the upper guard intact.
  const y = floor - rise, stop = end + .334, bottom = y - .308;
  p.lathe('chalk', cx, cz, [[4.337, bottom], [4.337, y], [3.081, y],
    [3.081, bottom], [4.337, bottom]], 3, end, stop);
  p.quad('zinc', at(stop, 3.081, y), at(stop, 4.337, y),
    at(stop, 4.337, bottom), at(stop, 3.081, bottom));
  // Two folded corbels taper from the lower wall to the exposed edge.
  // The root fits below the glass shoe and reaches the original floor.
  for (const u of [.125, .875]) {
    const t = mix(end, stop, u);
    const side = (k: number): [Vec3, Vec3, Vec3, Vec3] => [
      at(t + k, 3.133, bottom + .014), at(t + k, 4.552, bottom + .014),
      at(t + k, 4.552, floor - 4.701), at(t + k, 3.133, bottom - .126),
    ];
    const [a, b, c, d] = side(.022), [e, f, g, h] = side(-.022);
    p.quad('chalk', a, b, c, d);
    p.quad('chalk', e, h, g, f);
    p.quad('zinc', a, d, h, e);
    p.quad('zinc', d, c, g, h);
    p.quad('zinc', e, f, b, a);
  }
  landingRail(p, stop, y);
}

function shaft(p: Plot) {
  const a = x + 1.1, b = z + 8.48;
  // The section puts the shaft head about two guard heights above the
  // eave. Continue the 64-sided shell from the old bead above the grille.
  p.lathe('chalk', a, b, [[1.99, eave + 1.235], [1.99, eave + 2.377],
    [1.838, eave + 2.39], [1.838, eave + 1.212]], 64);
  // Two short fittings visible in the built elevation. Keep them unlit.
  for (const t of [-right, right]) {
    p.radial('zinc', a, b, 2.063, t, eave + 1.885, .083, .072, .181);
    p.radial('chalk', a, b, 2.209, t, eave + 1.87, .188, .118, .169);
    p.radial('graphite', a, b, 2.209, t, eave + 1.808, .141, .017, .131);
  }
  // The bearing angle below the grille meets every second shaft vertex.
  p.lathe('zinc', a, b, [[1.835, eave + 1.096],
    [1.704, eave + 1.096], [1.835, eave + 1.026]], 32);
}

function deck(p: Plot) {
  // Recess the 11 raised strips into the paving. The first one terminates
  // at the curved parapet before the others reach their common full length.
  for (let i = -5; i <= 5; i++) {
    const u = -2.05 + i * 1.1;
    const far = Math.min(9.31, Math.sqrt((r - .45) ** 2 - u * u));
    const v = z - (7.23 + far) / 2;
    p.beam('graphite', [x + u, floor - .006, v], [x + u, floor + .042, v], far - 7.23, 4, .037);
  }
  // Only the terminal cut of the bent cowl. The old liner and outer skin
  // end 55 mm apart at the same angle, exposing the sky through the rim.
  const t = -73 * deg, s = right - .27;
  const [a, h, b] = polar3(x, z, 11.05 + 1.48 * (1 - Math.cos(s)), t, eave + .44 + 1.48 * Math.sin(s));
  p.patch('zinc', 32, 1, (u, v): Vec3 => {
    const along = Math.cos(u * tau), across = Math.sin(u * tau), radius = .561 + .055 * v;
    return [a + radius * (Math.cos(t) * along + Math.sin(t) * Math.cos(s) * across),
      h - radius * Math.sin(s) * across,
      b + radius * (-Math.sin(t) * along + Math.cos(t) * Math.cos(s) * across)];
  });
}

export const xuhuiSecondSpiral: ShanghaiSite = {
  key: 'xuhuiSecondSpiral', ways: [], requires: tankWays,
  build: tankPlot('TANK 2 courtyard stair and roof bearings', [x, z], p => {
    courtyard(p);
    stair(p);
    landing(p);
    shaft(p);
    deck(p);
  }),
};
