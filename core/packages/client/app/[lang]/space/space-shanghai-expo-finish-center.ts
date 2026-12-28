import { expoKit, grade, type Expo } from './space-shanghai-expo-center-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The south elevation in the 2025 venue guide shows four low groups of
// shrubs in the gaps between the west wing's five recessed entrances.
// https://d1.awsstatic.com/whitepapers/summit2025-0610.pdf#page=4
export const expoFinishCenter: ShanghaiSite = {
  key: 'expoCenterWestHedges',
  ways: [],
  requires: [301872135],
  build(lots, material, font) {
    const kit = expoKit(lots, material, font);
    // Estimate the planting widths and heights from the 10.8 m canopies.
    // Keep the beds against the stone piers, outside the covered entries.
    for (const [i, x] of [-122, -95, -68, -41].entries()) {
      bed(kit, x);
      for (let j = -1; j <= 1; j++) {
        const seed = 3 * i + j;
        shrub(kit, x + 2.94 * j, 46.33 + .06 * Math.sin(seed), seed);
      }
    }
    const group = kit.group();
    group.name = 'Shanghai Expo Center west entrance hedges';
    return group;
  },
};

const soil = grade + .164;

// The dark edging sits directly on the existing paved apron. Turn it
// inward around the soil, with no bottom face against the pavement.
function bed({ m }: Expo, x: number) {
  const ring = (w: number, d: number, y: number): Vec3[] => [
    [w, d - .24], [w - .24, d], [-w + .24, d], [-w, d - .24],
    [-w, .24 - d], [.24 - w, -d], [w - .24, -d], [w, .24 - d],
  ].map(([u, v]): Vec3 => [x + u, y, 46.33 + v]);
  const foot = ring(4.56, .926, grade), edge = ring(4.595, .961, grade + .206);
  const lip = ring(4.522, .888, grade + .206), earth = ring(4.522, .888, soil);
  for (let i = 0; i < foot.length; i++) {
    const j = (i + 1) % foot.length;
    m.metal.quad(foot[i], edge[i], edge[j], foot[j]);
    m.metal.quad(edge[i], lip[i], lip[j], edge[j]);
    m.metal.quad(lip[i], earth[i], earth[j], lip[j]);
    m.recess.triangle([x, soil, 46.33], earth[j], earth[i]);
  }
}

function shrub({ m }: Expo, x: number, z: number, seed: number) {
  // Start the clipped skirt in the soil and vary the shoulder outlines
  // independently. Each pair of new leaves springs from a ring vertex.
  const height = 2.83 + .33 * Math.sin(2.31 * seed + .9);
  const profile = [[0, .49], [.11, .81], [.32, .99], [.59, 1], [.8, .84], [.94, .51]];
  const count = 14;
  const sections = profile.map(([h, r], k) => Array.from({ length: count }, (_, j): Vec3 => {
    const a = j * Math.PI * 2 / count + seed + k * .098;
    const wave = Math.sin(5 * a + k * 1.43 + seed);
    const radius = r * (1 + .068 * wave + .032 * Math.cos(3 * a));
    return [x + 1.58 * radius * Math.cos(a), soil + h * (height + .087 * wave),
      z + .926 * radius * Math.sin(a)];
  }));
  const top: Vec3 = [x, soil + height, z];
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    for (let k = 1; k < sections.length; k++) {
      const a = sections[k - 1], b = sections[k];
      m.leaf.quad(a[i], b[i], b[j], a[j]);
      const skew = Math.sin(i * 7.91 + seed * 3.14 + k * 5.15);
      if (k < 2 || skew < -.49) continue;
      const [u, y, v] = b[i], dx = (u - x) * .068, dz = (v - z) * .109;
      for (const side of [-1, 1]) {
        const lean = side * (.94 + skew * .43);
        const tip: Vec3 = [u + dx - lean * dz, y + .15 + .067 * side * skew, v + dz + lean * dx];
        const mid: Vec3 = [u + dx * .86, y + .094, v + dz * .86];
        const edge: Vec3 = [u + .55 * dx - lean * dz, y + .062, v + .55 * dz + lean * dx];
        const leaf = side * skew > .21 ? m.shoots : m.leaf;
        leaf.triangle(b[i], mid, tip);
        leaf.triangle(b[i], tip, edge);
      }
    }
    const crown = sections[sections.length - 1];
    m.leaf.triangle(crown[i], top, crown[j]);
  }
}
