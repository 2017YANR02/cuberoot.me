import * as THREE from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import { either, type Hotel } from './space-bund-peninsula-kit';
import { fountainCentre, gatePools } from './space-bund-peninsula-finish';
import type { Vec3 } from './space-state';

// The two service drives in the survey loop round this island. The hotel
// porte-cochère is on its north axis, the street opening on its south.
export function motorCourt(site: Hotel) {
  const { g, m, quad, cap, box, oval, drum, inscription, outline } = site;
  const east = outline(177929888), southWing = outline(177929845), west = outline(177929846);
  // Match the footway ends on both sides of the driveway. The narrow
  // service lane runs south of the east wing and meets the north wall of
  // No. 29, then turns along the rear wall of No. 28 to Beijing Road.
  const court: Plan = [west[27], [38.61, -2.7], ...east.slice(3, 9), [70.9, 22.8], [11.5, 21.8],
    [11.3, 33], [10.2, 37.1], [10.4234, 59], [-39, 59], [-39, 54.3], southWing[1],
    southWing[2], [-41.6, 30.852], west[0]];
  const ramp: Plan = [[-3.72, 6.74], [13.19, 6.74], [13.19, 12.42], [-3.72, 12.42]];
  cap(court, 0, m.paving, [ramp]);
  // The shared city terrain is continuous. Show the upper ramp and its
  // protected kerbs without cutting a fictitious basement into that mesh.
  quad(m.base, [-3.72, 0, 6.74], [-3.72, 0, 12.42], [13.19, -.169, 12.42], [13.19, -.169, 6.74]);
  for (const z of [6.523, 12.651]) {
    g.box([17.567, 1.339, .462], [4.968, .492, z], m.reveals);
    g.box([17.648, .146, .564], [5.003, 1.211, z], m.base);
    g.box([17.291, .427, .33], [5.07, 1.412, z], m.leaf);
    for (let i = 0; i < 5; i++) {
      g.box([.321, .174, .481], [-2.957 + 3.641 * i, .52, z], m.light);
    }
  }
  g.box([.611, 1.436, 6.668], [13.457, .485, 9.608], m.metal);
  g.box([.778, .159, 6.745], [13.45, 1.196, 9.608], m.reveals);
  g.box([.282, .168, 5.674], [13.089, 1.027, 9.608], m.opal);
  for (let i = 0; i < 12; i++) {
    const x = -2.89 + i * 1.331;
    g.box([.049, .024, 5.541], [x, -.00987 * (x + 3.72), 9.58], m.dark);
  }
  // The pavement team leaves this opening clear in the Beijing Road kerb.
  quad(m.paving, [-23.8, 0, 59], [-23.8, -.2, 67.1], [-15.2, -.2, 67.1], [-15.2, 0, 59]);
  quad(m.paving, [-23.8, -.2, 67.1], [-23.8, -.199, 67.17], [-15.2, -.199, 67.308], [-15.2, -.2, 67.1]);
  for (const s of either) {
    for (const k of [0, 1]) {
      const end = -19.5 + s * (4.296 - k * .192);
      const start = -19.5 + s * (10.702 - k * .192);
      const path: Vec3[] = [[end, .014, 58.992], [-19.5 + s * (4.937 - k * .192), .014, 53.384],
        [-19.5 + s * (8.812 - k * .192), .014, 46.631], [start, .014, 40.652], [start, .014, 16.614]];
      for (let i = 1; i < path.length; i++)
        g.beam(path[i - 1], path[i], .072, k ? m.trim : m.reveals, .037);
    }
  }
  const south = localFace(-19.5, 58.39, 0);
  for (const s of either) {
    for (let k = 0; k < 3; k++) {
      const x = s * (4.716 + 2.341 * k);
      box(south, x, .539, 0, .283, 1.125, .283, m.metal);
      box(south, x, .974, 0, .324, .083, .344, m.brass);
      oval(south(x, 1.163), .107, .14, .107, m.brass, 1);
      if (k === 2) continue;
      const centre = x + s * 1.171;
      for (const y of [.106, .953]) box(south, centre, y, 0, 2.194, .094, .082, m.brass);
      for (let i = -4; i <= 4; i++) {
        const u = centre + i * .218;
        box(south, u, .526, 0, .029, .781, .03, m.metal);
        // The rails are woven strips with a dark pin behind each crossing.
        for (const side of either) {
          const d = (i % 2 ? -.034 : .034) + side * .006;
          for (const j of either) for (const a of either) {
            const b = -.012 * j * side, y = .521 + j * .367;
            quad(m.brass, south(u - b, y, d), south(u + b, y, d),
              south(u + a * .143 + b, .521, d), south(u + a * .143 - b, .521, d));
          }
        }
      }
      for (const j of either) {
        const at = south(centre + .435 * j, .528, .062);
        g.add(new THREE.RingGeometry(.251, .274, 16).rotateX(-Math.PI / 2), m.brass, at);
      }
    }
    const u = s * 4.716;
    if (s < 0) {
      box(south, u, 1.359, -.026, .731, .752, .382, m.metal);
      box(south, u, 1.384, .178, .611, .609, .058, m.trim);
      inscription(localFace(-19.5 + u, 58.39, 0), '32', 1.391, .441, .329, .224, m.dark);
    } else {
      const sign = localFace(-19.5 + u, 58.39, 0);
      box(sign, 0, 1.479, 0, .398, .992, .389, m.metal);
      box(sign, 0, 1.531, .196, .315, .784, .039, m.light);
      box(sign, 0, 1.979, 0, .445, .064, .425, m.brass);
      [...'出租车'].forEach((ch, i) => inscription(sign, ch, 1.769 - i * .236, .183, .193, .227, m.dark));
    }
  }
  const speedHump = localFace(-19.5, 57.738, 0);
  for (let i = -9; i <= 9; i++) {
    const u = i * .42, mat = i % 2 ? m.dark : m.brass;
    box(speedHump, u, .023, 0, .416, .063, .207, mat);
    for (const s of either) {
      const a = u - s * .208, b = u + s * .208;
      quad(mat, speedHump(a, .054, s * .103), speedHump(a, .002, s * .215),
        speedHump(b, .002, s * .215), speedHump(b, .054, s * .103));
    }
  }
  for (const x of [-30.95, -10.494]) for (let j = 0; j < 4; j++) {
    const z = 11.75 + 2.685 * j;
    drum(x, z, -.05, .093, .163, m.metal, .134, 8);
    drum(x, z, .054, .88, .058, m.brass, .055, 8);
    oval([x, .943, z], .095, .104, .095, m.brass);
    if (!j) continue;
    for (let k = 0; k < 5; k++) {
      const rope = (i: number): Vec3 => [x, .71 - .328 * Math.sin(Math.PI * i / 5), z - 2.685 + .537 * i];
      g.beam(rope(k), rope(k + 1), .028, m.dark);
    }
  }
  beds(site);
  fountain(site);
  streetFountains(site);
}

// The two street basins differ. Alongside the apartments a vertical jet
// rises above the hedge. The one by the taxi sign is a dark overflowing disc.
function streetFountains(site: Hotel) {
  const { g, m, oval, drum, inscription } = site;
  const { left, right, z } = gatePools;
  for (const x of [left, right]) {
    const s = x === left ? -1 : 1;
    const outline: Plan = [[x - 5.273, z - 3.659], [x + 5.273, z - 3.659],
      [x + 6.182, z - 2.478], [x + 6.182, z + 3.219],
      [x - 6.182, z + 3.219], [x - 6.182, z - 2.478]];
    g.extrude({ points: outline }, -.041, .238, m.reveals);
    const grass = outline.map(([u, v]): [number, number] => [x + (u - x) * .973, z + (v - z) * .959]);
    g.extrude({ points: grass }, .183, .184, m.leaf);
    for (const side of either) {
      const v = z + side * 2.719;
      g.box([11.647, .49, .724], [x, .513, v], m.leaf);
      g.box([.787, .609, 5.136], [x + side * 5.547, .55, z], m.leaf);
      for (let k = 0; k < 12; k++) {
        const u = x + (k - 5.5) * .969;
        oval([u, .677, v], .774, .213, .37, k % 5 ? m.leaf : m.shoot);
        flowers(site, [u, .76, v + side * .24], 3, .342);
      }
    }
    drum(x, z, .334, .681, 2.305, m.dark, 2.352, 28);
    drum(x, z, .657, .706, 2.14, m.water, 2.176, 28);
    g.add(new THREE.TorusGeometry(2.242, .085, 4, 28).rotateX(Math.PI / 2), m.base, [x, .693, z]);
    for (let k = 0; k < 4; k++) {
      const u = x + (k % 2 ? 1 : -1) * (k < 2 ? 2.738 : 5.04);
      drum(u, z + 2.673, .819, .974, .096, m.metal, .136, 6);
      drum(u, z + 2.673, .947, 1.013, .101, m.opal, .084, 6);
    }
    if (s > 0) {
      drum(x, z, .687, .971, 1.596, m.dark, 1.767, 28);
      drum(x, z, .956, 1.066, 1.777, m.base, 1.654, 28);
      drum(x, z, 1.036, 1.085, 1.601, m.water, 1.663, 28);
    } else {
      const plaque = localFace(x, z + 3.351, 0);
      site.box(plaque, 0, .592, 0, 6.452, .811, .264, m.dark);
      inscription(plaque, 'THE PENINSULA', .659, 4.489, .305, .159, m.light);
      // Different jet heights and fall distances break the outline of the
      // plume. Each arc follows a vertical parabola from the nozzle to impact.
      for (let i = 0; i < 15; i++) {
        const a = i < 7 ? i * .898 : (i - 7) * Math.PI / 4;
        const height = (i < 7 ? 2.417 : .822) + .207 * Math.sin(4.93 * i);
        const start = i < 7 ? .079 : 1.068;
        const width = i < 7 ? .581 : .415;
        const arc = (k: number): Vec3 => {
          const t = k / 6, r = start + t * width;
          return [x + Math.sin(a) * r, .676 + 4 * t * (1 - t) * height, z + Math.cos(a) * r];
        };
        const points = Array.from({ length: 7 }, (_, k) => new THREE.Vector3(...arc(k)));
        const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 8, .074, 5);
        g.add(geo, m.water);
        const peak = arc(3);
        oval(peak, .111, .116, .101, m.water);
        const drop = arc(3 + .417 * Math.cos(i * 3.781));
        oval([drop[0] + .146 * Math.sin(a), drop[1] + .063, drop[2] + .146 * Math.cos(a)],
          .029, .064, .026, m.water);
      }
    }
  }
}

// Lobed flower heads cut the silhouette of the low beds at the kerb.
// Seed their individual pitch and height from the planting station.
function flowers(site: Hotel, at: Vec3, n: number, spread: number) {
  const { m, quad } = site;
  const [x, y, z] = at;
  for (let j = 0; j < n; j++) {
    const a = x * .61 + z * 1.25 + j * 2.399, r = spread * (.17 + .79 * j / n);
    const px = x + r * Math.cos(a), pz = z + r * Math.sin(a);
    const h = y + .04 * Math.cos(a * 2.539);
    const size = (.324 + .069 * Math.cos(3.283 * a)) * spread;
    const petal = (k: number, scale: number, high: number): Vec3 => [
      px + Math.cos(a + k * Math.PI / 4) * size * scale, high,
      pz + Math.sin(a + k * Math.PI / 4) * size * scale];
    const colour = Math.sin(a * 8.6) > .976 ? m.trim : m.red;
    for (let k = 0; k < 8; k += 2)
      quad(colour, [px, h - .049, pz], petal(k + 2, .84, h), petal(k + 1, 1.423, h + .046), petal(k, .84, h));
  }
}

function fountain(site: Hotel) {
  const { g, m, drum, oval } = site;
  const [x, z] = fountainCentre;
  const radius = 5.452;
  const point = (angle: number, r: number, y: number): Vec3 =>
    [x + Math.cos(angle) * r, y, z + Math.sin(angle) * r];
  const row: Plan = [];
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (1 + i / 16);
    row.push([x + radius * Math.cos(a), z + radius * Math.sin(a)]);
  }
  row.push([x + radius, 40.214], [-20.913, 47.52], [x - radius, 40.214]);
  g.extrude({ points: row }, -.084, .302, m.reveals);
  const offset = row.map(([u, v]): [number, number] => [x + (u - x) * .947, 31 + (v - 31) * .978]);
  g.extrude({ points: offset }, .209, .113, m.leaf);
  drum(x, z, .252, .648, 3.936, m.dark, 3.979, 44);
  drum(x, z, .617, .68, 3.808, m.water, 3.798, 44);
  for (const [r, y, size, mat] of [[3.862, .691, .097, m.base], [3.469, .682, .021, m.metal],
    [2.653, .684, .017, m.base], [2.337, .681, .014, m.metal]] as const) {
    g.add(new THREE.TorusGeometry(r, size, 4, 40).rotateX(Math.PI / 2), mat, [x, y, z]);
  }
  const boxwood = [[4.036, .297], [4.036, .705], [4.141, .858],
    [4.336, .836], [4.482, .711], [4.482, .295]];
  g.add(new THREE.LatheGeometry(boxwood.map(([r, y]) => new THREE.Vector2(r, y)), 46), m.leaf, [x, 0, z]);
  drum(x, z, .62, .857, 2.121, m.dark, 2.151, 32);
  drum(x, z, .848, .926, 2.179, m.brass, 2.192, 32);
  drum(x, z, .913, 1.082, 2.148, m.base, 1.982, 32);
  drum(x, z, 1.073, 1.326, 1.676, m.dark, 1.569, 32);
  drum(x, z, 1.318, 1.696, .552, m.brass, .881, 20);
  drum(x, z, 1.681, 1.765, .908, m.metal, .93, 20);
  drum(x, z, 1.744, 5.928, .241, m.metal, .086, 10);
  for (let i = 0; i < 23; i++) {
    const r = .337 - .0097 * i;
    drum(x, z, 1.765 + i * .181, 1.889 + i * .181, r * .638, i % 5 ? m.metal : m.brass, r, 10);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const [u, , v] = point(a, 3.29, 0);
    drum(u, v, .674, .692, .074, m.opal, .076, 6);
    const [px, , pz] = point(a, 1.386, 0);
    drum(px, pz, 1.311, 1.333, .059, m.light, .059, 6);
  }
  // Setts and clipped roses follow the curve of the island, with individual
  // blossom clusters kept separate from the darker evergreen undergrowth.
  for (let j = 0; j < 62; j++) {
    const t = Math.PI * (.836 + 1.328 * j / 61);
    const r = 4.789 + .054 * Math.sin(j * 2.351);
    oval(point(t, r, .343), .423, .241, .429, m.leaf);
    flowers(site, point(t, r, .558), 5, .398);
  }
  for (const s of either) {
    g.box([.683, .51, 16.754], [x + s * 3.971, .538, 32.921], m.leaf);
    const a: Vec3 = [x + s * 3.935, .538, 41.193], b: Vec3 = [x + .012, .538, 46.192];
    g.beam(a, b, .652, m.leaf, .486);
    for (let i = 0; i < 29; i++) {
      const u = x + s * (4.654 + .077 * Math.cos(i * 3.738));
      const v = 24.67 + i * .533;
      oval([u, .367, v], .469, .196, .524, m.leaf);
      flowers(site, [u, .561, v], 4, .444);
    }
  }
  for (const v of [29.381, 37.563]) {
    drum(x, v, .29, .572, 2.792, m.dark, 2.823, 32);
    drum(x, v, .566, .589, 2.58, m.water, 2.613, 32);
    drum(x, v, .58, .706, 1.859, m.metal, 1.917, 24);
    drum(x, v, .689, .882, 1.765, m.base, 1.494, 24);
  }
}

function beds(site: Hotel) {
  const { g, m, drum, oval } = site;
  const y = .394;
  function spray(p: Vec3, w: number, h: number, d: number, seed: number) {
    for (let k = 0; k < 5; k++) {
      const a = seed * .92 + 1.556 * k;
      const radius = k ? .582 : .083;
      const scale = k ? .637 : .839;
      oval([p[0] + w * radius * Math.cos(a), p[1] + .359 * h * Math.sin(1.364 * a), p[2] + d * radius * Math.sin(a)],
        scale * w, h * (k ? .81 : 1), scale * d, k === 3 ? m.shoot : m.leaf);
    }
  }
  function pine(x: number, z: number, h: number) {
    drum(x, z, y, h * .947, .034 * h, m.metal, .014 * h, 8);
    for (let i = 0; i < 9; i++) {
      const u = h * Math.cos(2.416 * i + x) * (.239 - .023 * i);
      const v = h * Math.sin(2.416 * i + x) * (.169 - .018 * i);
      const tip: Vec3 = [x + u, y + h * (.319 + .085 * i), z + v];
      g.beam([x, tip[1] - h * .133, z], tip, .017 * h, m.metal);
      spray(tip, h * (.224 - i * .013), h * .068, h * (.161 - i * .008), x + i);
    }
  }
  for (const s of either) {
    const x = -20.772 + s * 12.892;
    g.box([8.288, .582, 2.522], [x, .204, -.527], m.reveals);
    g.box([8.097, .117, 2.349], [x, .532, -.527], m.leaf);
    for (let j = 0; j < 26; j++) flowers(site, [x + .296 * (j - 12.5), .659, .123], 3, .416);
    pine(x - s * 1.257, -.261, 4.523);
    pine(-20.772 + s * 7.172, -.735, 2.811);
    drum(-20.772 + s * 7.172, -.735, .159, .805, .361, m.base, .509, 10);
    const v = s > 0 ? 48.381 : 31.393;
    const u = s > 0 ? 5.236 : -36.478;
    g.box([3.782, .627, s > 0 ? 18.915 : 5.132], [u, .272, v], m.leaf);
    pine(u, v, 4.241);
  }
  for (const [u, v] of [[3.421, 22.74], [5.31, 32.861], [24.67, 16.472], [-38.16, 22.311]]) {
    g.box([5.307, .491, 5.286], [u, .219, v], m.reveals);
    g.box([5.061, .37, 5.05], [u, .605, v], m.leaf);
    g.beam([u, .573, v], [u, 4.641, v], .314, m.metal, .284, true);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.237;
      const b: Vec3 = [u + Math.cos(a) * 1.337, 4.263 + j * .524, v + Math.sin(a) * 1.282];
      g.beam([u, 2.237 + j * .317, v], b, .138, m.metal);
      spray(b, 1.681, 1.364, 1.517, u + j);
    }
  }
  for (const [x, z] of [[-38.061, 3.019], [-35.89, 26.91], [-35.671, 51.624],
    [-4.612, 4.121], [7.341, 4.323], [18.128, 7.309], [-6.771, 42.485], [-4.702, 51.248]]) {
    drum(x, z, -.061, .524, .164, m.metal, .121, 8);
    drum(x, z, .521, 3.684, .086, m.metal, .049, 8);
    drum(x, z, 3.643, 3.816, .128, m.brass, .194, 8, true);
    drum(x, z, 3.798, 4.186, .163, m.opal, .258, 8);
    drum(x, z, 4.162, 4.33, .317, m.metal, .049, 8, true);
    for (const s of either) g.beam([x + .136 * s, 3.795, z], [x + .239 * s, 4.207, z], .031, m.brass);
  }
}
