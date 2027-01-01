import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

function ramp(k: Street, f: Face, wood: Members) {
  const at = (t: number, side: number, rise = 0) => {
    const dx = 5.913, dz = -3.331 + 3.481 * t;
    const radius = side / Math.hypot(dx, dz);
    return f(.587 + dx * t - dz * radius, 1.621 - 1.368 * t + rise,
      .029 - 3.331 * t + 1.7405 * t * t + dx * radius);
  };
  for (let j = 0; j < 29; j++) {
    const l = j / 29, r = (j + .94) / 29;
    wood.quad(at(l, .391), at(r, .391), at(r, -.391), at(l, -.391));
    wood.quad(at(l, -.391, -.067), at(r, -.391, -.067), at(r, .391, -.067), at(l, .391, -.067));
    for (const s of [-1, 1]) {
      const a = .391 * s;
      wood.quad(at(l, a), at(r, a), at(r, a, -.067), at(l, a, -.067));
      k.frame.strut(at(l + .018, s * .338, -.051), at(l + .018, s * .338, .011), .039, 6);
    }
  }
  for (const s of [-1, 1]) {
    const d = .314 * s;
    for (let j = 0; j < 6; j++) {
      const u = j / 6;
      k.dark.strut(at(u, d, -.116), at(u + 1 / 6, d, -.116), .111, 4, .129);
      const [x, , z] = at(u, d);
      wood.strut([x, .136, z], at(u, d, -.117), .11, 7);
    }
    for (let j = 0; j < 18; j++) {
      const u = (j + .5) / 18;
      const [x, , z] = at(u, s * .483);
      wood.strut([x, .161, z], at(u, s * .483, .048), .25);
    }
  }
}

function chute(f: Face, vermilion: Members, saffron: Members) {
  const path = [[.69, 1.62], [1.031, 1.61], [1.279, 1.528], [1.814, 1.184],
    [2.319, .806], [2.912, .463], [3.12, .424], [3.498, .423]];
  const point = (s: number, i: number, h: number) => f(s, path[i][1] + h, path[i][0]);
  for (let i = 0; i < path.length - 1; i++) {
    const m = i === 0 || i === 2 || i === 4 ? saffron : vermilion;
    m.quad(point(-.378, i, 0), point(-.378, i + 1, 0), point(.378, i + 1, 0), point(.378, i, 0));
    m.quad(point(.378, i, -.084), point(.378, i + 1, -.084), point(-.378, i + 1, -.084), point(-.378, i, -.084));
    for (const a of [-.362, .362]) {
      m.strut(point(a, i, .096), point(a, i + 1, .096), .161, 6, .268);
      m.strut(point(a, i, .021), point(a, i + 1, .021), .16, 6, .219);
    }
  }
  for (const x of [-.277, .277]) {
    saffron.strut(f(x, .157, 2.136), point(x, 4, -.053), .075, 6);
    vermilion.strut(f(x, .166, 3.121), point(x, 6, -.039), .118, 6);
  }
}

function tyre(k: Street, g: Face) {
  const p = (i: number, d: number) => {
    const a = i * Math.PI / 9;
    return g(.18 * Math.cos(a), .218 + .18 * Math.sin(a), d);
  };
  for (let j = 0; j < 9; j++) {
    for (const d of [-.046, .046]) k.pier.strut(p(j, d), p(j + 1, d), .083);
    k.pier.quad(p(j, -.046), p(j + 1, -.046), p(j + 1, .046), p(j, .046));
  }
}

export function slide(k: Street, wood: Members, vermilion: Members, saffron: Members) {
  const f = shift(k.f, -1.669, 6.131, .122);
  box(f, wood, -.015, 1.543, .016, 1.542, .165, 1.592);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      k.pavingBlock(f, k.dark, s * .669, 2.436, t * .681, .102, .101);
      box(f, saffron, s * .669, 2.428, t * .68, .136, .136, .136);
    }
    saffron.strut(f(s * .659, 2.368, .669), f(s * .432, 2.29, .909), .074, 6);
    saffron.strut(f(s * .432, 2.29, .909), f(s * .424, 1.662, .918), .076, 6);
  }
  for (let i = -5; i <= 5; i++)
    box(f, wood, i * .12, 1.989, -.647, .11, .815, .073);
  box(f, wood, -.69, 2.042, 0, .081, .822, 1.274);
  ramp(k, f, wood);
  chute(f, vermilion, saffron);
  for (let i = 0; i < 6; i++)
    tyre(k, shift(f, -2.828 + .435 * i, 1.692, .031));
}
