import { court } from './space-shanghai-banks31-laobaidu-pudian-court-plan';
import { pudianGarden } from './space-shanghai-banks31-laobaidu-pudian-garden';
import { both, drain, pudianKit, right as eastward, sash, type PudianKit } from './space-shanghai-banks31-laobaidu-pudian-kit';
import { hip } from './space-shanghai-banks31-laobaidu-pudian-roof';
import { cage, cooler } from './space-shanghai-banks31-laobaidu-windows';
import { block, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Two perpendicular tiled wings and a blue roof in the recessed court.
// The imagery does not establish the building's use or its name.
// https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214248/439106
// https://oss.gooood.cn/uploads/2023/10/026-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x925.jpg
const { key, anchor, heading, requires, footprint, east, west, turn, front, back,
  north, south, porch, left, right, columns } = court;
const eave = 6.731, mid = 3.535;

function windows(k: PudianKit, f: Face, n: number, pitch: number, seed: number) {
  const { box, stone, ivory, charcoal } = k;
  for (let j = 0; j < n; j++) {
    const x = pitch * (j - (n - 1) / 2);
    const i = j + seed;
    for (const y of [1.126, 4.428]) {
      const w = Math.min(pitch - .836, 2.124);
      sash(k, f, x, y, w, 1.657, i + y, y > 2 && i % 3 === 0);
      box(ivory, f, x, y + 1.778, .066, w + .333, .132, .278);
      if (y < 2 && i % 2) cage(k, f, x, y - .029, w + .128, 1.697);
      else if (y > 2 && i % 2) cooler(k, f, x + .477, y - .907, i);
      for (const s of both) {
        const u = x + s * w / 4;
        sheet(charcoal, f, y, y + 1.657, u - .024, u + .024, .074);
      }
    }
  }
  const w = n * pitch;
  box(stone, f, 0, mid - .256, .066, w, .173, .239);
  box(ivory, f, 0, mid - .139, .088, w, .089, .291);
  for (const s of both) drain(k, f, s * (w / 2 - .374), eave - .123);
}

function canopy(k: PudianKit) {
  const { at, frame, box, charcoal, ivory, aluminium, enamel, pane, stone, lamp } = k;
  const centre = (left + right) / 2, w = right - left;
  const f = at(centre, front, Math.PI), z = front - porch;
  const blue = (u: number, d: number, depth = 0) => f(u, mid + .489 - d * .119 - depth, d);
  enamel.quad(blue(-w / 2, z + .331), blue(w / 2, z + .331), blue(w / 2, 0), blue(-w / 2, 0));
  enamel.quad(blue(-w / 2, 0, .063), blue(w / 2, 0, .063),
    blue(w / 2, z + .331, .063), blue(-w / 2, z + .331, .063));
  box(enamel, f, 0, mid - .136, z + .282, w + .147, .147, .163);
  for (let j = 0; j <= 8; j++) {
    const u = w * (j / 8 - .5);
    aluminium.strut(blue(u, 0), blue(u, z + .343), .092, 5);
    aluminium.strut(blue(u, 0, .167), blue(u, z + .119, .167), .119);
  }
  for (const t of [.101, z * .492, z + .107])
    aluminium.strut(blue(-w / 2, t, .166), blue(w / 2, t, .166), .113);
  for (const [x, d] of columns) {
    box(stone, frame, x, .014, d, .395, .724, .394);
    box(ivory, frame, x, .683, d, .291, mid - .661, .294);
    box(stone, frame, x, mid - .256, d, .385, .176, .392);
  }
  for (const x of [-3.741, -.042, 3.728]) sash(k, f, x, 4.427, 2.282, 1.597, x + 7);
  for (const s of both) {
    const u = s * .575;
    box(charcoal, f, u, .186, .063, 1.112, 2.724, .157);
    sheet(pane, f, .747, 2.713, u - .469, u + .469, .175, 3 + s, 0, 5 + s, 1);
    box(aluminium, f, u, .258, .156, .934, .427, .071);
    box(ivory, f, s * .14, 1.164, .219, .054, .828, .071);
    sash(k, f, s * 3.527, .965, 2.367, 1.884, s + 9);
    box(lamp, f, s * 2.815, mid - .137, z - .041, 1.673, .068, .143);
  }
  box(stone, f, 0, .014, .368, 3.227, .185, .741);
  box(ivory, f, 0, 2.914, .171, 3.216, .137, .447);
  for (const s of both) {
    box(stone, f, s * 1.276, .121, .148, .237, 2.794, .311);
    box(aluminium, f, s * 1.277, .037, .173, .361, .475, .373);
    box(charcoal, f, s * 1.277, 2.255, .368, .133, .341, .112);
    box(lamp, f, s * 1.277, 2.304, .439, .084, .227, .036);
  }
}

function hall(k: PudianKit) {
  const { slab, paint, ivory, stone, frame, at } = k;
  slab(stone, footprint, -.384, .729);
  slab(paint, footprint, .712, eave - .269);
  slab(ivory, footprint, eave - .344, eave - .089);
  windows(k, at((west + turn) / 2, back), 7, (turn - west) / 7, 2);
  windows(k, at(west, (back + porch) / 2, -eastward), 4, (back - porch) / 4, 8);
  windows(k, at(east, (north + south) / 2, eastward), 9, (south - north) / 9, 7);
  for (const [l, r] of [[west, left], [right, turn]])
    windows(k, at((l + r) / 2, porch, Math.PI), 2, (r - l) / 2, 13);
  for (const [d, angle] of [[north, Math.PI], [south, 0]])
    windows(k, at((turn + east) / 2, d, angle), 2, (east - turn) / 2, 6);
  windows(k, at(turn, (south + back) / 2, -eastward), 3, (south - back) / 3, 8);
  windows(k, at(turn, (north + porch) / 2, -eastward), 2, (porch - north) / 2, 5);
  canopy(k);
  const e = (turn + east) / 2;
  hip(k, at(e, 0, -eastward), north - .266, south + .267, turn - e - .3, east - e + .312, eave, 1.477);
  hip(k, frame, west - .272, turn + 2.233, front - .288, back + .294, eave, 1.629, true, false);
  for (const [l, r] of [[west, left], [right, turn]])
    hip(k, at((l + r) / 2, 0, -eastward), porch - .278, front + 1.674,
      (l - r) / 2 - .247, (r - l) / 2 + .249, eave, 1.054, true, false);
}

export const pudianCourt: ShanghaiSite = {
  key, ways: [], requires,
  build(lots, material) {
    const k = pudianKit(block('Pudian Bridge Court', anchor, lots, material), { heading, first: 23 });
    hall(k);
    pudianGarden(k);
    return k.done();
  },
};
