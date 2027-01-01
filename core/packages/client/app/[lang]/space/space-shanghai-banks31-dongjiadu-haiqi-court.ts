import {
  approach, courtKey, flights, grade, landingHalf, landingLength, plate, stairHalf, stairs, type Stair,
} from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { gardenFloor, haiqiTowers } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { between, front, length, localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

const h = gardenFloor;
type Stone = { kerb: Members; tile: Members; riser: Members; slats: Members };

function flight(k: Landscape, { kerb, tile, riser }: Stone, { x, z, side }: Stair) {
  const f = localFace(...k.project([x, z]), side > 0 ? 0 : Math.PI);
  const { light, steel } = k;
  box(tile, 0, grade - .223, approach + landingLength / 2, 2 * landingHalf, .446, landingLength, f);
  const at = (s: number, y: number, distance: number) => f(stairHalf * s, y, distance);
  for (const [i, { a, b, height }] of flights.entries()) {
    const w = stairHalf * 2, t = (a + b) / 2, d = b - a;
    box(riser, 0, height / 2 - .256, t, w, height + .314, d + .004, f);
    box(tile, 0, height - .056, t + .014, w + .048, .112, d + .019, f);
    // Contrast strip and a second, shallow groove before the nosing.
    for (const edge of [.048, .114]) {
      const v = b - edge;
      const l = w / 2 - .159;
      kerb.quad(f(-l, height + .006, v + .014), f(l, height + .006, v + .014),
        f(l, height + .006, v - .014), f(-l, height + .006, v - .014));
    }
    for (const s of both) {
      const u = stairHalf * s;
      box(kerb, u, height * .5 - .09, t, .289, height + .569, d + .012, f);
      if (i === 0 || i % 3 === 2 || i === flights.length - 1)
        steel.strut(at(s, height + .104, a + .053), at(s, height + 1.173, a + .053), .076, 5);
      if (d > 1 || !i || i === flights.length - 1) {
        const atEnd = i === flights.length - 1 ? approach - .04 : a + .165;
        box(steel, u, height + .681, atEnd, .163, 1.038, .17, f);
        box(light, u, height + 1.019, atEnd, .176, .196, .184, f);
      }
      if (i === 0 || i % 12 === 0) {
        const last = flights[Math.min(i + 11, flights.length - 1)];
        for (const rise of [.628, 1.138]) {
          const step = last.a + .339;
          steel.strut(at(s, height + rise, a), at(s, last.height + rise, step), .084, 5);
          if (last.b > step + .076)
            steel.strut(at(s, last.height + rise, step),
              at(s, flights[i + 12].height + rise, last.b), .084, 5);
        }
      }
    }
  }
}

function perimeter(k: Landscape, stone: Stone, a: Point, b: Point, facade: boolean) {
  const w = length(a, b);
  if (w < .04) return;
  const f = front(a, b);
  const { kerb, tile, slats } = stone, { steel, light } = k;
  box(tile, 0, h - .11, -.147, w + .031, .226, .46, f);
  // The deck edge, planter kerb and solid returns all stay below the
  // top handrail. Keep the gaps open at both stair landings.
  box(kerb, 0, h + .184, -.15, w + .043, .384, .446, f);
  const n = Math.max(1, Math.ceil(w / 2.894));
  for (let j = 0; j <= n; j++) {
    const u = (j / n - .5) * (w - .117);
    box(steel, u, h + .812, -.139, .077, .979, .089, f);
    if (j % 3 === 1) box(light, u, h + 1.133, -.139, .104, .115, .114, f);
  }
  for (const y of [.641, .915, 1.236])
    box(steel, 0, h + y, -.139, w, .048, .066, f);
  if (!facade) return;
  const bays = Math.ceil(w / 5.26);
  for (let j = 0; j < bays; j++) {
    const u = (j + .5) * w / bays - w / 2, span = w / bays;
    panel(slats, u, 2.571, .032, span * .746, 1.779, f);
    for (const s of both) box(steel, u + s * span * .375, 2.577, .043, .098, 1.883, .147, f);
    for (const y of [1.679, 3.484]) box(steel, u, y, .049, span * .758, .084, .183, f);
    box(kerb, u + span * .434, 2.553, .048, .262, 5.423, .171, f);
  }
}

export const haiqiCourt: ShanghaiSite = {
  key: courtKey, ways: [], requires: haiqiTowers.map(b => b.way),
  build(lots, material, _font, roads) {
    const k = landscape('Haiqi deck', [0, 3460], 0, lots, material, roads);
    const stone: Stone = {
      tile: k.paint('Calcareous paving', 0xc7bfb2, .061, .735, .097, 'promenade'),
      kerb: k.paint('Low granite', 0x675e60, .044, .714, .059, 'cladding'),
      riser: k.paint('Step face', 0xa69c93, .053, .736, .162),
      slats: k.paint('Garage vents', 0x404747, .279, .604, .073, 'louvre'),
    };
    const edge = plate.map(k.project);
    k.pad(stone.kerb, edge, h - .042);
    k.fill(stone.tile, edge, h);
    for (let i = 0; i < edge.length; i++) {
      const a = edge[i], b = edge[(i + 1) % edge.length];
      const stair = i === 2 ? stairs[1] : i === 8 ? stairs[0] : undefined;
      if (stair) {
        const mid = (stair.x - a[0]) / (b[0] - a[0]);
        const gap = stairHalf / length(a, b);
        perimeter(k, stone, a, between(a, b, mid - gap), true);
        perimeter(k, stone, between(a, b, mid + gap), b, true);
      } else {
        perimeter(k, stone, a, b, [1, 4, 5, 6, 11, 14, 15].includes(i));
      }
    }
    for (const stair of stairs) flight(k, stone, stair);
    return k.build();
  },
};
