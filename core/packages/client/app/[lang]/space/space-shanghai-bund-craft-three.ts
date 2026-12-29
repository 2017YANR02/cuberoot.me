import { threeBays } from './space-bund-three';
import { pair, seq, shift, threeKit, type Kit } from './space-bund-three-kit';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Suicasmo, 1 May 2025, east and Guangdong Road elevations
// https://commons.wikimedia.org/wiki/File:Union_Building,_Shanghai_20250501.jpg
// The rolls on the shop arches measure about 1/4 of a window across. The
// projection and flute depths are estimated from the oblique view. Keep the
// original wedge and its radiating grooves visible below each roll.
function consoleRoll(k: Kit, f: Face, upper: boolean) {
  const { m, quad, stroke } = k;
  // Same local datums and scale as keyStone in showcase and casement.
  const base = upper ? 20.389 - .033 : 5.902;
  const depth = upper ? .204 : .18;
  const scale = upper ? .964 : 1;
  const at: Face = (x, y, z = 0) => f(x * scale, base + (.294 + y) * scale, depth + (.076 + z) * scale);
  const grooveRadius = .127;
  const half: Plan = upper
    ? [[.042, .156], [.071, grooveRadius], [.195, .147]]
    : [[.042, .156], [.071, grooveRadius], [.104, .158], [.172, .158], [.195, .131]];
  const profile: Plan = [...half.slice().reverse().map(([x, r]): [number, number] => [-x, r]), ...half];
  // The back edges of the open sweep terminate inside the host stone.
  const n = upper ? 5 : 7;
  const rings = profile.map(([x, radius]) => seq(n + 1).map(i => {
    const angle = (i / n - .5) * 4.54;
    return at(x, radius * Math.sin(angle), radius * Math.cos(angle));
  }));
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], b = rings[j];
    const finish = Math.min(profile[j - 1][1], profile[j][1]) === grooveRadius ? m.granite : m.trim;
    for (let i = 0; i < n; i++) quad(a[i], b[i], b[i + 1], a[i + 1], finish);
  }
  for (const s of pair) {
    const edge = s < 0 ? rings[0] : rings[rings.length - 1].slice().reverse();
    for (let i = 0; i < (n - 1) / 2; i++) quad(edge[i], edge[i + 1], edge[n - 1 - i], edge[n - i], m.trim);
    if (upper) continue;
    const cheek: Face = (u, y, d = 0) => at(s * (.195 + d), y, -s * u);
    const spiral: Plan = seq(16).map(i => {
      const angle = i * .607, r = .117 - i * .0067;
      return [s * r * Math.sin(angle), r * Math.cos(angle)];
    });
    stroke(cheek, spiral, .004, .019, m.granite);
  }
}

// Paired knotted drops on the existing broad tablets beside the corner
// balcony. The cords cross above the square boss and clear its raised edge.
function pendants({ m, section, lathe, relief }: Kit, f: Face) {
  const cord: Plan = [[.282, 20.39], [.282, 20.694], [.25, 20.749], [.154, 20.761],
    [-.121, 20.612], [-.239, 20.606], [-.239, 20.648], [-.133, 20.655],
    [.142, 20.805], [.278, 20.791], [.326, 20.701], [.326, 20.39]];
  for (const s of pair) {
    section(f, cord.map(([x, y]) => [x * s, y]), .393 + s * .006, .167, m.trim);
    relief(f, .303 * s, 20.565, .347, .09, .446, .121, m.granite);
    lathe(f(.303 * s, 19.975, .32), [[.008, 0], [.061, .066], [.052, .104],
      [.085, .128], [.073, .316], [.084, .346], [.042, .38], [.014, .426]], m.trim, 6);
  }
}

export const threeOnBundCraft: ShanghaiSite = {
  key: 'threeOnBundCraft', ways: [], requires: [178408816],
  build(lots, material, font) {
    const k = threeKit(lots, material, font);
    k.g.group.name = 'Three on the Bund carved consoles';
    const [, , east, corner, north] = k.sides;
    const { riverBays, northBays } = threeBays(east.w, north.w);
    for (const [wall, bays] of [[east, riverBays], [north, northBays]] as const) {
      for (const { x, kind } of bays) {
        // The wing bays have circular lights. The central doorways and
        // the chamfer have their own independent keystones and lintels.
        if (kind !== 'field' && kind !== 'oriel') continue;
        const face = shift(wall.f, x);
        consoleRoll(k, face, false);
        consoleRoll(k, face, true);
      }
    }
    for (const s of pair) pendants(k, shift(corner.f, s * 3.022));
    pendants(k, shift(east.f, east.w / 2 - .664));
    pendants(k, shift(north.f, -north.w / 2 + .562));
    return k.complete();
  },
};
