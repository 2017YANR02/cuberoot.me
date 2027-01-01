import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Hall } from './space-shanghai-banks31-shiliupu-qianye-kit';
import { backYard, frontHall, inner, qianyeWidth, rearHall, teaHall }
  from './space-shanghai-banks31-shiliupu-qianye-plan';

// The boards below the shutters are taller in the wings, where there
// is a continuous lime-washed sill. Most blinds are lowered in the court.
function panelling(k: Hall, f: Face, w: number, count: number, door: boolean, shade: boolean) {
  const { ink, wood, mat, glass, gold } = k;
  const wing = !door, floor = wing ? .872 : -.057, base = 1.024;
  const pitch = w / count;
  sheet(ink, f, floor, 3.427, -w / 2, w / 2, .022);
  for (let i = 0; i < count; i++) {
    const x = (i - count / 2 + .5) * pitch;
    const a = x - pitch * .427, b = x + pitch * .427;
    if (door) {
      sheet(wood, f, .151, .831, a, b, .038);
      sheet(ink, f, .244, .752, a + .064, b - .064, .043);
      sheet(wood, f, .281, .708, a + .097, b - .097, .055);
    }
    const blind = shade || i % 4 === 1;
    sheet(blind ? mat : glass, f, base, 2.912, a, b, .047);
    if (blind) {
      for (let j = 0; j < 10; j++) sheet(wood, f, 1.096 + .177 * j, 1.108 + .177 * j, a, b, .068);
    } else {
      sheet(wood, f, base, 2.923, x - .014, x + .014, .072);
      for (const v of [1.33, 1.427, 2.638, 2.757]) sheet(wood, f, v, v + .029, a, b, .081);
    }
    sheet(mat, f, 3.077, 3.284, a, b, .041);
    for (let j = -2; j <= 2; j++) {
      const p = x + j * pitch * .166;
      sheet(wood, f, 3.064, 3.31, p - .018, p + .018, .057);
    }
    if (door && !(i % 2)) {
      box(f, gold, b - .005, 1.216, .073, .029, .151, .074);
    }
  }
  for (let j = 0; j <= count; j++) {
    const x = j * pitch - .5 * w;
    cap(f, wood, x, (floor + 3.412) / 2, .066, j % 2 ? .066 : .093, 3.422 - floor, .119);
  }
  for (const h of door ? [.091, .898, 1.007, 2.979, 3.357] : [.897, 1.016, 2.971, 3.364]) {
    box(f, wood, 0, h, .087, w + .069, h > 3 ? .154 : .106, .124);
  }
  box(f, wood, 0, 3.747, .083, w + .116, .476, .167);
  sheet(ink, f, 3.612, 3.848, -.477 * w, .477 * w, .171);
  for (let j = 0; j < count; j++) {
    const x = (j - count / 2 + .5) * pitch;
    const d = pitch / 4;
    wood.quad(f(x, 3.596, .174), f(x + d, 3.725, .174), f(x, 3.84, .174), f(x - d, 3.725, .174));
  }
}

function wall(k: Hall, side: number) {
  const f = k.f, d = Math.PI / 2 * side;
  for (const [north, south] of [[teaHall, frontHall], [backYard, teaHall], [rearHall, backYard]]) {
    const w = south - north;
    const g = shift(f, inner * side, (north + south) / 2, d);
    panelling(k, g, w - .719, 6, false, north !== backYard);
    for (const s of [-1, 1]) {
      box(g, k.wood, s * (w * .5 - .318), 1.985, .104, .242, 4.255, .233);
    }
    box(g, k.grey, 0, .132, .024, w - .331, .42, .106);
  }
  // Continue the blank outer wall round the rear. Only the private
  // flanking rooms have high lattice vents through the side walls.
  const ext = shift(f, qianyeWidth * side, -15.817, -d);
  box(ext, k.tile, 0, .224, .034, 30.396, .622, .091);
  box(ext, k.grey, 0, .552, .067, 30.518, .097, .154);
  for (let j = 0; j < 5; j++) {
    const x = (-12.597 + j * 3.419) * side;
    box(ext, k.grey, x, 2.773, .031, 1.677, .881, .146);
    sheet(k.ink, ext, 2.413, 3.145, x - .72, x + .72, .112);
    for (let i = -3; i <= 3; i++) cap(ext, k.ridge, x + i * .172, 2.781, .137, .034, .751, .053);
    cap(ext, k.ridge, x, 2.809, .135, 1.486, .063, .067);
    box(ext, k.tile, x, 2.319, .044, 1.734, .093, .263);
  }
}

export function panels(k: Hall) {
  const { f, wood, ink } = k;
  for (const s of [-1, 1]) {
    wall(k, s);
    const g = shift(f, s * inner, (frontHall - .613) * .5, s * Math.PI / 2);
    panelling(k, g, 4.016, 6, true, false);
  }
  for (const d of [teaHall, backYard, rearHall]) {
    const end = d === rearHall ? 8.989 : inner;
    box(f, wood, 0, 3.682, d, 3.023, .517, .314);
    for (const side of [-1, 1]) {
      const g = shift(f, 0, d + side * .167, side === 1 ? 0 : Math.PI);
      box(g, ink, 0, 3.662, .046, 2.744, .324, .082);
      for (let j = -6; j <= 6; j++) cap(g, wood, j * .192, 3.662, .099, .086, .331, .064);
      for (const sign of [-1, 1]) {
        const x = sign * (end + 1.46) * .5;
        panelling(k, shift(g, x, 0), end - 1.83, d === rearHall ? 10 : 6, true, false);
      }
    }
    for (const s of [-1, 1]) {
      box(f, wood, s * 1.527, 1.936, d, .241, 4.103, .523);
      box(f, k.grey, s * 1.527, .064, d, .304, .307, .546);
      if (d === rearHall) {
        box(f, wood, s * 5.483, 1.956, d, .214, 4.174, .507);
      }
    }
  }
}
