import { box, drum, pi, type Cssc, type Face, type Members, type Plan, type Vec3 } from './space-shanghai-bund-cssc-kit';

// A rolled lip instead of a hard-edged box. Re-use the same profile on
// upholstery and veneered panels, with a lean on the chair backs.
export function rounded(b: Members, f: Face, x: number, y: number, z: number, w: number, h: number, t: number,
  radius: number, roll = .016, lean = 0) {
  const outline = (s: number): Plan => {
    const l = -w / 2 + s, r = w / 2 - s, a = -t / 2 + s, d = t / 2 - s, c = radius;
    return [[l + c, a], [r - c, a], [r, a + c], [r, d - c], [r - c, d], [l + c, d], [l, d - c], [l, a + c]];
  };
  const ring = (v: number, inset: number) => outline(inset).map(([u, d]) => f(x + u, y + v, z + d + lean * v));
  const half = h * .5;
  const sections = roll > 0
    ? [ring(-half, roll), ring(-half + roll, 0), ring(half - roll, 0), ring(half, roll)]
    : [ring(-half, 0), ring(half, 0)];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    for (let q = 1; q < sections.length; q++) {
      const a = sections[q - 1], c = sections[q];
      b.quad(a[i], c[i], c[j], a[j]);
    }
    const top = sections[sections.length - 1];
    b.triangle(f(x, y + half, z + lean * half), top[j], top[i]);
    b.triangle(f(x, y - half, z - lean * half), sections[0][i], sections[0][j]);
  }
}

export function pot(k: Cssc, f: Face, x: number, y: number, z: number, scale = 1) {
  const { m } = k;
  drum(m.chrome, f, x, z, y, y + .062 * scale, .21 * scale, .224 * scale, 10);
  drum(m.ivory, f, x, z, y + .051 * scale, y + .587 * scale, .219 * scale, .316 * scale, 12, false, false);
  drum(m.bark, f, x, z, y + .548 * scale, y + .574 * scale, .307 * scale, .31 * scale, 12);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.401, c = Math.cos(a), s = Math.sin(a);
    const bend = .325 + (i % 5) * .049;
    const reach = 1.14 + (i % 4) * .173;
    const pt = (r: number, h: number, offset: number): Vec3 =>
      f(x + scale * (r * c - s * offset), y + scale * h, z + scale * (r * s + c * offset));
    const stem = pt(.107, .556, 0), base = pt(.58 * bend, .71 * reach, 0);
    m.green.strut(stem, base, .013 * scale);
    const left = pt(bend, reach * .945, .095), right = pt(bend, reach * .945, -.095);
    const vein = pt(bend, reach, .001), tip = pt(bend * 1.435, reach - .056, 0);
    m.lawn.triangle(base, left, vein); m.lawn.triangle(base, vein, right);
    m.lawn.triangle(vein, left, tip); m.lawn.triangle(vein, tip, right);
  }
}

export function display(k: Cssc, f: Face, x: number, y: number, z: number, w: number, h: number) {
  const { m } = k;
  box(m.leather, f, x, y, z, w, h, .07);
  box(m.glassBand, f, x, y, z + .043, w - .055, h - .064, .024);
  box(m.blue, f, x + w * .419, y - h * .5 + .017, z + .045, .019, .008, .01);
}

export function teacup(k: Cssc, f: Face, x: number, y: number, z: number) {
  const { m } = k;
  drum(m.ivory, f, x, z, y, y + .104, .033, .044, 8, false, false);
  drum(m.ivory, f, x, z, y + .104, y + .117, .048, .031, 8);
  drum(m.ivory, f, x, z, y + .117, y + .132, .013, .009, 6);
  const handle = Array.from({ length: 6 }, (_, i) => f(
    x + .035 + .033 * Math.sin(i * pi / 5), y + .06 + .036 * Math.cos(i * pi / 5), z));
  m.ivory.chain(handle, .0084);
}
