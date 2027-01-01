import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

const surface = .225;
export function basket(k: Pick<Street, 'frame' | 'dark'>, f: Face,
  white: Members, blue: Members, rust: Members, floor = surface) {
  const { frame, dark } = k;
  box(f, dark, 0, floor + .068, 1.512, 1.193, .164, 1.154);
  box(f, blue, 0, floor + .989, 1.496, .597, 1.764, .599);
  frame.strut(f(0, floor + 1.78, 1.497), f(0, floor + 3.444, -.131), .224, 6);
  for (const s of [-1, 1]) {
    frame.strut(f(s * .099, floor + 2.746, .539), f(s * .592, floor + 3.145, -1.151), .091, 6);
    frame.strut(f(0, floor + 3.401, -.122), f(s * .592, floor + 3.786, -1.151), .074, 6);
  }
  box(f, white, 0, floor + 3.478, -1.201, 1.799, 1.057, .093);
  for (const h of [3.034, 3.497])
    box(f, rust, 0, floor + h, -1.268, .609, .041, .056);
  for (const x of [-.294, .294])
    box(f, rust, x, floor + 3.266, -1.268, .041, .488, .057);
  box(f, rust, 0, floor + 3.041, -1.377, .131, .086, .223);
  const net = (i: number, j: number) => {
    const r = .226 - .037 * j;
    const a = (i + .5 * (j % 2)) * Math.PI / 6;
    return f(r * Math.cos(a), floor + 3.05 - j * .132, -1.684 + r * Math.sin(a));
  };
  for (let i = 0; i < 12; i++) {
    rust.strut(net(i, 0), net(i + 1, 0), .031, 6);
    for (let j = 0; j < 3; j++)
      for (const q of [0, j % 2 ? 1 : -1]) white.strut(net(i, j), net(i + q, j + 1), .009);
  }
}

function lines(f: Face, m: Members) {
  const y = surface + .014;
  const rule = (x: number, z: number, w: number, d: number) => {
    const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
    m.quad(f(l, y, b), f(r, y, b), f(r, y, a), f(l, y, a));
  };
  const arc = (x: number, r: number, a: number, b: number, n: number) => {
    const vertex = (i: number, dr: number) => {
      const angle = a + (b - a) * i / n;
      return f(x + (r + dr) * Math.cos(angle), y, (r + dr) * Math.sin(angle));
    };
    for (let i = 0; i < n; i++)
      m.quad(vertex(i, -.035), vertex(i + 1, -.035), vertex(i + 1, .035), vertex(i, .035));
  };
  const theta = Math.asin(6.586 / 6.75);
  arc(-1.684, 6.75, Math.PI - theta, Math.PI + theta, 29);
  arc(-5.829, 1.795, 0, Math.PI * 2, 24);
  rule(-5.829, 0, .071, 4.924);
  rule(0, 0, .073, 15.051);
  for (const s of [-1, 1]) {
    rule(-7, s * 7.496, 14.021, .073);
    rule(-2.914, s * 2.442, 5.824, .064);
    rule(-1.585, s * 6.586, 3.171, .068);
    for (const x of [-1.721, -2.704, -3.676, -4.553])
      rule(x, 2.506 * s, .071, .284);
  }
}

export function basketball(k: Street, white: Members, rust: Members) {
  const blue = k.add(k.finish('Court blue', 0x42599a, .013, .782, .063));
  const field = shift(k.f, 18.917, 15.446);
  const y = surface + .014;
  k.pavingBlock(field, blue, 0, surface, 0, 33.718, 22.332);
  for (const s of [-1, 1]) {
    const end = shift(field, s * 14, 0, -s * Math.PI / 2);
    // Along this face positive depth points out behind each basket.
    basket(k, end, white, blue, rust);
    lines(shift(field, 14 * s, 0, s > 0 ? 0 : Math.PI), white);
  }
  white.quad(field(-.04, y, 7.648), field(.04, y, 7.648), field(.04, y, -7.648), field(-.04, y, -7.648));
  const ring = (i: number, r: number) => field(r * Math.cos(i * Math.PI / 16), y, r * Math.sin(i * Math.PI / 16));
  for (let i = 0; i < 32; i++)
    white.quad(ring(i, 1.761), ring(i + 1, 1.761), ring(i + 1, 1.836), ring(i, 1.836));
}
