import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { board, cloth, pillow, tau, type Finish } from './space-shanghai-west-mgm-detail';

// The upholstered back sweeps around to the low arms. The two rails take
// the same plan curve as the fabric, so the ends have no unsupported gaps.
export function clubSeat(k: Studio, x: number, z: number, a: number, fabric: Finish, dining = false) {
  const { m } = k;
  const w = dining ? .29 : .382, d = dining ? .25 : .344;
  const low = dining ? .392 : .273, seat = dining ? .102 : .179;
  k.place(x, 0, z, a, () => {
    for (const sx of both) for (const sz of both) {
      const u = sx * w, v = sz * d;
      k.rod(m.walnut, [u * .791, .005, v * .81], [u * .61, low + .054, v * .625], .042, .057, false);
      k.rod(m.gold, [u * .793, .001, v * .816], [u * .77, .041, v * .79], .043, .058, false);
    }
    k.disc(m.walnut, 0, low - .016, 0, w * .945, .061, d * .955);
    k.box(fabric, 0, low + seat / 2, .037, 1.88 * w, seat, d * 1.93, .076);
    const point = (u: number, v: number, r: number): Vec3 => {
      const t = (u - .5) * 4.14;
      const top = (dining ? .898 : .844) - .286 * Math.pow(Math.abs(2 * u - 1), 1.75);
      return [(w + r + v * .033) * Math.sin(t), low + (top - low) * v,
        -(d + r + v * .056) * Math.cos(t) + .026];
    };
    const depth = dining ? .028 : .057;
    cloth(k, fabric, 18, 3, (u, v) => point(1 - u, v, -depth));
    cloth(k, fabric, 18, 3, (u, v) => point(u, v, depth));
    cloth(k, fabric, 18, 2, (u, v) => point(u, 1 + .06 * Math.sin(pi * v), depth * (1 - 2 * v)));
    for (const s of both) cloth(k, fabric, 2, 2, (u, v) => point((s + 1) / 2, v, s * depth * (1 - 2 * u)));
    k.strip(m.gold, 18, (u, high) => point(u, high ? .109 : .058, depth + .002));
  });
}

export function chaise(k: Studio, x: number, z: number, yaw: number, w: number, fabric: Finish) {
  const { m } = k;
  k.place(x, 0, z, yaw, () => {
    for (const s of both) for (const t of both) {
      const u = s * (w / 2 - .21), v = t * .289;
      k.rod(m.gold, [u, 0, v], [u, .196, v], .043);
    }
    k.box(m.walnut, 0, .165, 0, w - .082, .09, .744, .028);
    k.box(fabric, 0, .25, 0, w, .159, .803, .053);
    k.box(fabric, 0, .379, .085, w - .177, .153, .721, .069);
    const sweep = (u: number, v: number, side: number): Vec3 => {
      const t = (u - .5) * 2;
      const curl = Math.pow(Math.abs(t), 9);
      return [(w / 2 - .127 + .03 * v + side * .046) * Math.sin(t * 1.496),
        .29 + (.528 - .194 * Math.pow(Math.abs(t), 2)) * v,
        -.289 + .569 * curl - v * .066 - side * .076 * (1 - curl)];
    };
    cloth(k, fabric, 28, 4, (u, v) => sweep(1 - u, v, -1));
    cloth(k, fabric, 28, 4, (u, v) => sweep(u, v, 1));
    cloth(k, fabric, 28, 3, (u, v) => sweep(u, 1 + .034 * Math.sin(v * pi), 1 - v * 2));
    for (const s of both) {
      cloth(k, fabric, 2, 4, (u, v) => sweep((s + 1) / 2, v, s * (1 - 2 * u)));
    }
    k.strip(m.gold, 28, (u, high) => sweep(1 - u, high ? .94 : .92, -1.026));
    for (const s of both) {
      const offset = (w / 2 - .422) * s;
      k.place(offset, .648, -.088, s * .278, () => {
        pillow(k, s === 1 ? m.aqua : m.ochre, 0, 0, 0, .441, .414, .18, -.262, s * .165);
      });
    }
    pillow(k, m.silk, w / 2 - .72, .577, .046, .42, .285, .18, -.204, -.107);
  });
}

export function rug(k: Studio, x: number, z: number, w: number, d: number, fabric: Finish) {
  const { m } = k;
  board(k, fabric, x, .0055, z, w, .011, d);
  for (const s of both) {
    board(k, m.grey, x, .012, z + s * (d / 2 - .062), w - .082, .002, .015);
    board(k, m.grey, x + s * (w / 2 - .062), .012, z, .015, .002, d - .139);
    for (let i = 0; i < 7; ++i) {
      const u = w * .5 - .104 - .036 * i;
      board(k, m.ochre, x + s * u, .012, z + s * (d * .5 - .14), .014, .002, .155 - .013 * i);
    }
  }
}

// West Bund silhouettes are cut into the porcelain glaze. A dark rim
// continues behind the tiny handle and the recessed tea surface.
function cup(k: Studio, x: number, y: number, z: number, a: number) {
  k.place(x, y, z, a, () => {
    const { m } = k;
    k.disc(m.satin, 0, .0045, 0, .067, .009, .067, 1.12, 16);
    k.turn(m.satin, 0, .009, 0, [[.026, 0], [.026, .007], [.036, .016], [.042, .061], [.04, .064], [.038, .059], [.032, .012]], 1, 16);
    k.disc(m.bronze, 0, .057, 0, .0366, .002, .0366, 1, 16);
    k.tube(m.satin, [[.037, .059, 0], [.061, .058, 0], [.063, .04, 0], [.039, .027, 0]], .004, 7);
    k.turn(m.gold, 0, .01, 0, [[.042, .058], [.0423, .06]], 1, 16);
    for (const [i, h] of [.016, .02, .009, .027, .012, .014, .021, .01].entries()) {
      const t = (i - 3.5) * .214;
      k.place(.0388 * Math.sin(t), .03 + h / 2, .0388 * Math.cos(t), -t, () => {
        board(k, m.aqua, 0, 0, 0, .0078, h, .0012, .123);
      });
    }
  });
}

export function tea(k: Studio, x: number, y: number, z: number) {
  const { m } = k;
  board(k, m.ochre, x, y + .01, z, .519, .02, .29);
  for (const s of both) {
    board(k, m.ochre, x + s * .255, y + .023, z, .011, .019, .284);
    board(k, m.ochre, x, y + .024, z + s * .14, .50, .018, .011);
    cup(k, x + s * .162, y + .02, z + .044, s * .52);
  }
  const c = z - .046;
  k.turn(m.satin, x, y + .02, c, [[.047, 0], [.079, .027], [.086, .059],
    [.077, .087], [.056, .114], [.049, .119], [.051, .132], [.014, .146]], 1, 18);
  k.turn(m.aqua, x, y + .02, c, [[.081, .033], [.084, .046]], 1, 18);
  k.ball(m.gold, x, y + .171, c, .015, .013, .015, 8);
  k.tube(m.satin, [[-.067 + x, y + .083, c], [x - .104, y + .108, c], [x - .124, y + .147, c]], .016, 7);
  k.tube(m.walnut, [[x - .063, y + .1, c], [x - .071, y + .192, c], [x, y + .223, c],
    [x + .071, y + .192, c], [x + .063, y + .1, c]], .008, 12);
}

export function cloudTable(k: Studio, x: number, z: number, scale: number, filled = false) {
  const { m } = k;
  const path = (s: number): Plan => Array.from({ length: 46 }, (_, i): Point => {
    const t = i * tau / 46;
    const r = scale * s * (1 + .09 * Math.cos(3 * t - .97) - .051 * Math.cos(2 * t + .58) + .05 * Math.sin(5 * t));
    return [x + .57 * r * Math.sin(t), z + .356 * r * Math.cos(t)];
  });
  const h = .36 + scale * .079;
  k.slab(m.gold, path(.988), h - .047, .018);
  k.slab(m.shell, path(1), h - .032, .032);
  for (let i = 0; i < 3; ++i) {
    const a = i * tau / 3 + .481;
    k.place(x + .317 * scale * Math.sin(a), .003, z + .21 * scale * Math.cos(a), -a, () => {
      board(k, m.walnut, 0, h / 2 - .019, 0, .129 * scale, h - .037, .038, -.128);
      board(k, m.gold, 0, .022, .021, .13 * scale, .036, .039, -.128);
    });
  }
  if (filled) tea(k, x, h, z);
}
