import { type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Hall } from './space-shanghai-banks31-shiliupu-qianye-kit';

// Along a ridge the last few rafters kick up. Across it the profile
// steepens towards the centre. The courses, tips, tile noses and underside
// share the two curves so a corner can be inspected from below.
export function roof(k: Hall, f: Face, width: number, depth: number, eave: number, rise: number,
  left = 0, right = 0, ornate = false) {
  const { tile, ridge, wood } = k;
  const pitch = ornate ? .213 : .308;
  const n = Math.ceil(width / pitch), w = width / n;
  const t = (i: number) => (i - n / 2) * w;
  const curve = (x: number) => Math.pow(Math.max(0, (Math.abs(x) - width * .282) / (width * .218)), 2.482)
    * (x < 0 ? left : right);
  const p = (x: number, v: number, y = 0) => f(x, eave + curve(x) * (1 - .243 * Math.abs(v)) +
    rise * Math.pow(1 - Math.abs(v), 1.594) + y, v * depth * .5);
  const count = ornate ? n : 12;
  for (let j = 0; j < count; j++) {
    const a = t(j * n / count), b = t((j + 1) * n / count);
    for (const s of [-1, 1]) {
      const u = s === 1 ? b : a, v = s === 1 ? a : b;
      for (let l = 0; l < 4; l++) {
        const x = l / 4 * s, z = (l + 1) / 4 * s;
        tile.quad(p(u, x), p(v, x), p(v, z), p(u, z));
        if (ornate || l === 3) {
          wood.quad(p(v, x, -.121), p(u, x, -.121), p(u, z, -.121), p(v, z, -.121));
        }
      }
      ridge.quad(p(v, s, -.121), p(u, s, -.121), p(u, s), p(v, s));
    }
  }
  for (let i = 0; i < n; i++) {
    const x = t(i) + .5 * w;
    for (const s of [-1, 1]) {
      if (ornate && s < 0) continue;
      const m = i % 7 === 1 ? tile : ridge;
      m.strut(p(x, 0, .037), p(x, .574 * s, -.022 * rise + .026), .087, 5);
      m.strut(p(x, .57 * s, -.022 * rise + .026), p(x, s, .027), .096, 5);
      if (!ornate) continue;
      const peak = eave + curve(x) * .757 + .011;
      const g = shift(f, x, s * depth / 2);
      const q = (j: number) => g(.078 * Math.cos(j * Math.PI / 3), peak + .078 * Math.sin(j * Math.PI / 3), .038);
      for (let j = 0; j < 6; j++) tile.triangle(g(0, peak, .053), q(j), q(j + 1));
    }
  }
  const line = Array.from({ length: count + 1 }, (_, i) => p(t(i * n / count), 0, .141));
  ridge.chain(line, ornate ? .162 : .157, 5);
  for (const s of [-1, 1]) {
    const x = width / 2 * s;
    for (let j = 0; j < 8; j++) {
      const a = s * (j - 4) / 4, b = a + .25 * s;
      ridge.quad(p(x, a), p(x, b), p(x, b, -.121), p(x, a, -.121));
    }
    const horn = s < 0 ? left : right;
    if (!horn) continue;
    const tip = f(x + s * .216, eave + horn + rise + .578);
    tile.strut(p(x, 0, .073), tip, .168, 5);
    ridge.strut(p(x, 0), p(x, .912), .157, 6);
    tile.strut(p(x, .539), tip, .199, 5);
  }
}

function bracket(f: Face, m: Members, capstone: Members, y: number) {
  box(f, m, 0, y - .587, .284, .173, .405, .516);
  cap(f, m, 0, y - .534, .461, .122, .342, .508);
  box(f, capstone, 0, y - .368, .561, .409, .083, .316);
  box(f, m, 0, y - .437, .624, .232, .147, .27);
  m.strut(f(0, y - .668, .236), f(0, y - .238, .745), .109);
  box(f, m, 0, y - .177, .549, .149, .243, .862);
}

export function portalRoof(k: Hall) {
  const { f, tile, ridge } = k;
  // The triangular kicks of the middle roof are higher than those of
  // the two outer sections. Short low tile caps tie these to the wall.
  roof(k, shift(f, 0, .176), 7.352, 1.717, 7.251, .388, .895, .895, true);
  for (const s of [-1, 1]) {
    const g = shift(f, s * 5.436, .104);
    roof(k, g, 4.896, 1.629, 6.337, .32, s < 0 ? .768 : 0, s > 0 ? .768 : 0, true);
    box(g, ridge, 0, 6.059, .391, 4.376, .173, .699);
    box(g, tile, 0, 5.934, .342, 4.376, .133, .509);
    roof(k, shift(f, s * 8.46, -.114), 2.611, 1.157, 5.471, .229);
  }
  box(f, ridge, 0, 6.909, .396, 6.421, .179, .666);
  box(f, tile, 0, 6.754, .317, 6.146, .136, .486);
}

export function brackets(k: Hall) {
  const { f, tile, ridge } = k;
  for (const s of [-1, 1]) {
    const g = shift(f, s * 5.436, .104);
    for (const x of [-1.53, -.781, 0, .781, 1.53]) bracket(shift(g, x, 0), tile, ridge, 6.364);
  }
  for (let i = -4; i <= 4; i++) bracket(shift(f, i * .716, .078), tile, ridge, 7.251);
}
