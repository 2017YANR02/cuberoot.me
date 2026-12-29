import { astorFinish } from './space-bund-astor-finish';
import { pair, pitch, radius } from './space-bund-astor-kit';
import { angle, cornerBay } from './space-shanghai-astor-exhibit-plan';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huangpu Road and Daming Road views in design/space/references/bund-astor.md.
// Keep the current museum name, earlier brass letters and nine rows of lights.
// The offsets below refer to the street grid before the baked rotation.
const entrance = localFace(radius + 8 * pitch, 0, 0);

function fascia(enamel: Members) {
  // The flat canopy stops 42–45 mm behind the two rows of letters. Fold the
  // return around the front corners, stopping ahead of the red sunshades.
  const ring = (r: number): Point[] => {
    const end: Point[] = [[4.269, 1.341], [4.267 + r, 1.373]];
    for (let i = 0; i <= 7; i++) {
      const a = i * Math.PI / 14;
      end.push([4.267 + r * Math.cos(a), 2.433 + r * Math.sin(a)]);
    }
    return [...end.map(([x, z]): Point => [-x, z]), ...end.reverse()];
  };
  let rim = ring(.004), h = 3.417;
  for (const [y, r] of [
    [3.401, .106], [3.414, .116], [3.508, .116], [3.524, .098],
    [3.533, .115], [4.306, .115], [4.324, .098], [4.334, .116],
    [4.443, .116], [4.456, .105], [4.444, .004],
  ]) {
    const next = ring(r);
    const p = (i: number) => entrance(rim[i][0], h, rim[i][1]);
    const q = (i: number) => entrance(next[i][0], y, next[i][1]);
    for (let i = 0; i < rim.length - 1; i++) enamel.quad(p(i), p(i + 1), q(i + 1), q(i));
    h = y;
    rim = next;
  }
}

function signBrackets(iron: Members) {
  // The roof is at 4.4495 m. Close the exposed top and sides of each seat.
  const seat = (x: number, half: number, near: number, far: number) => {
    const feet = (y: number) => [
      entrance(x - half, y, far), entrance(x + half, y, far),
      entrance(x + half, y, near), entrance(x - half, y, near),
    ];
    const lower = feet(4.437), upper = feet(4.477);
    iron.quad(upper[0], upper[1], upper[2], upper[3]);
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      iron.quad(lower[i], lower[next], upper[next], upper[i]);
    }
  };
  // The two outer tension rods are part of the original canopy. The inner
  // stays and the open frame behind the emblem are visible obliquely.
  for (const s of pair) {
    const socket = (u: number, v: number, d: number) => entrance(s * 1.432 + u, 5.823 + v, d);
    const a = socket(0, 0, .127);
    const b = entrance(s * 1.511, 4.426, 2.079);
    iron.strut(a, b, .067, 8);
    const plate = (i: number) => socket(.069 * Math.cos(i * Math.PI / 4), .069 * Math.sin(i * Math.PI / 4), .154);
    const front = socket(0, 0, .154);
    iron.strut(front, socket(0, 0, .091), .138, 8);
    for (let i = 0; i < 8; i++) iron.triangle(front, plate(i), plate(i + 1));
    seat(s * 1.516, .071, 1.937, 2.164);
    const x = s * .217;
    iron.strut(entrance(x, 4.426, 2.121), entrance(x, 4.711, 2.121), .048);
    iron.strut(entrance(x, 4.422, 1.752), entrance(x, 4.697, 2.106), .04);
    seat(x, .0415, 1.736, 2.225);
  }
  // One rear pin per disconnected brass stroke. Sample the insets on
  // the actual baked letter backs, so the dots of 浦 and 江 are held too.
  const pins = [
    [[-.11, 11.104], [-.309, 11.502], [-.346, 11.249], [-.289, 10.883], [.32, 11.525]],
    [[-.109, 11.497], [-.312, 11.517], [-.348, 11.259], [-.292, 10.888]],
    [[.025, 11.198], [-.114, 11.321], [-.27, 11.207]],
    [[.027, 11.013], [-.319, 11.415]],
  ];
  pins.forEach((contacts, i) => {
    const f = localFace(radius + (i + 6) * pitch, 0, 0);
    iron.strut(f(0, 10.599, .473), f(0, 10.599, .714), .059);
    iron.strut(f(0, 11.329, .468), f(0, 11.329, .714), .052);
    iron.strut(f(0, 10.179, .471), f(0, 10.608, .721), .042);
    for (const [dx, y] of contacts) {
      iron.strut(f(0, Math.min(y, 11.375), .742), f(dx, y, .742), .018);
      iron.strut(f(dx, y, .736), f(dx, y, .859), .032, 6);
    }
  });
}

// Pairs of bent straps beneath the top rail, including the two returns.
// Use the same counts and camber as grille() on the existing bowed rail.
function scrolls(iron: Members, f: Face, w: number) {
  const count = Math.round(w / .145);
  const step = w / count;
  // Cross the centre rod and curl back to the underside of the rail.
  // Sharing the four corners of each section closes the bends at eye level.
  const strap = [
    [0, .214, .041], [.58, .231, .031], [.879, .285, .016],
    [.935, .356, .013], [.716, .427, .027], [0, .48, .06],
    [-.606, .593, .023], [-.756, .643, .011], [-.721, .71, 0],
  ];
  for (let i = 3; i < count - 1; i += 6) for (const side of pair) {
    let prev: Vec3[] | undefined;
    for (let j = 0; j < strap.length; j++) {
      const [a, h, out] = strap[j];
      const start = strap[Math.max(0, j - 1)], end = strap[Math.min(j + 1, strap.length - 1)];
      const dx = side * step * (end[0] - start[0]), dy = end[1] - start[1];
      const half = .009 / Math.hypot(dx, dy);
      const edge = (s: number, depth: number) => {
        const x = (i + side * a) * step - w / 2 - s * dy * half;
        const u = 2 * x / w;
        return f(x, 9.78 + h + s * dx * half, .175 + (.313 + out) * (1 - u * u) + depth);
      };
      const ring = [edge(1, .008), edge(-1, .008), edge(-1, -.008), edge(1, -.008)];
      if (prev) for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4;
        iron.quad(prev[k], prev[next], ring[next], ring[k]);
      }
      prev = ring;
    }
  }
}

// Return the intermediate sill band onto each pier. The three upper
// window faces are flat chords, while the masonry projects in a true arc.
function bend(stone: Members, cove: Members, f: Face) {
  const chord = radius * Math.cos(Math.PI / 12);
  const line = (y: number, d: number) => (i: number): Vec3 => {
    const a = (i - 4) * .058;
    const r = radius + d;
    return f(r * Math.sin(a), y, d < 0 ? -.012 : r * Math.cos(a) - chord);
  };
  let a = line(13.745, -.012);
  for (const [y, depth, m] of [
    [13.792, .048, cove], [13.855, .095, stone], [13.956, .095, stone],
    [13.982, .059, cove], [14.057, .059, cove], [14.093, .116, stone],
    [14.168, .116, stone], [14.183, -.012, stone],
  ] as const) {
    const b = line(y, depth);
    for (let i = 0; i < 8; i++) m.quad(a(i), a(i + 1), b(i + 1), b(i));
    a = b;
  }
}

export const astor26: ShanghaiSite = {
  key: 'astorStreetIronwork',
  ways: [],
  requires: [293504494],
  build(lots, material) {
    const { g, finish, group } = block('Astor House street joinery', [-1240, 812], lots, material);
    const enamel = new Members(g, finish('satin fascia', 0xccc9bf, .073, .71, .27));
    const iron = new Members(g, finish('blued iron', 0x343330, .46, .47, .03));
    const stone = new Members(g, astorFinish(finish('rounded sills', 0xcec1a9, .039, .83, .039), 'trim'));
    const cove = new Members(g, astorFinish(finish('bed courses', 0x95816b, .035, .79, .105), 'trim'));
    fascia(enamel);
    signBrackets(iron);
    for (let i = 4; i < 12; i++) scrolls(iron, localFace(radius + (i + .5) * pitch, 0, 0), 2.49);
    for (let i = 0; i < 3; i++) {
      const f = cornerBay(i);
      scrolls(iron, f, 1.595);
      bend(stone, cove, f);
    }
    for (const batch of [enamel, iron, stone, cove]) batch.flush(geometry => geometry.rotateY(-angle));
    return group();
  },
};
