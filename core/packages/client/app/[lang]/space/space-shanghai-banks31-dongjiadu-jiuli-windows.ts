import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import type { Face } from './space-shanghai-block';
import { box, panel, post, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

export const sill = 4.962;

// Upper arcade and the fan over the lobby entrance. The arched head
// shares the same span and spring point as the two stone reveals.
export function arched(k: StreetBlock, f: Face, u: number, floor: number, depth: number,
  span: number, height: number, lobby = false) {
  const { m } = k;
  const r = span / 2, h = Math.min(height * .314, r * .791);
  const spring = floor + height - h, s = lobby ? m.door : m.glass;
  const point = (i: number) => f(u + r * Math.cos(i * Math.PI / 7),
    spring + h * Math.sin(i * Math.PI / 7), depth);
  for (let i = 0; i < 7; i++) s.triangle(f(u, spring, depth), point(i), point(i + 1));
  sheet(s, f, floor, spring, u - r, u + r, depth, 0, 0, 3, 1);
  arc(m.trim, f, u, spring, depth + .113, r, h, .177, 7);
  for (const side of both)
    panel(m.trim, u + (r + .084) * side, (spring + floor) / 2, depth + .095, .177, spring - floor, f);
  panel(m.bronze, u, spring, depth + .062, span, .112, f);
  panel(m.iron, u, floor + height / 2, depth + .053, .078, height, f);
  panel(m.trim, u, floor + height + .045, depth + .123, .241, .429, f);
}

export function vestibule(k: StreetBlock, f: Face, wide: boolean) {
  const { m } = k;
  const radius = wide ? 3.64 : 2.603;
  box(m.stone, 0, 2.644, .498, radius * 2 + 1.379, 5.61, 1.124, f);
  box(m.trim, 0, 5.411, .682, radius * 2 + 1.876, .312, 1.516, f);
  arched(k, f, 0, .389, 1.098, 2 * radius - 1.31, 4.433, true);
  box(m.iron, 0, 3.437, 1.883, radius * 2 - .986, .13, 1.879, f);
  box(m.bronze, 0, 3.544, 1.906, radius * 2 - .846, .088, 1.929, f);
  box(m.lamp, 0, 3.348, 2.604, radius * 2 - 1.528, .071, .112, f);
  for (const sign of both) {
    const x = radius * sign;
    post(m.trim, x, 2.832, 1.241, .284, 4.436, 7, .235, f);
    for (const h of [.637, 4.987]) box(m.trim, x, h, 1.211, .781, .494, .777, f);
    box(m.bronze, x, 2.41, 1.519, .271, .895, .286, f);
    panel(m.lamp, x, 2.436, 1.672, .144, .618, f);
    box(m.bronze, sign * .157, 1.651, 1.257, .039, .862, .129, f);
    jamb(m.bronze, f, sign * 1.263, .381, 3.416, .091, 1.184, 1.094);
  }
  for (let i = 0; i < 3; i++) {
    const h = .421 - i * .144;
    box(i === 1 ? m.stone : m.trim, 0, h / 2 - .194, 1.739 + i * .462,
      radius * 2 + .69 * i + 1.353, h + .389, i ? .471 : .963, f);
  }
}

// The recessed stacks read as two horizontal lines per storey. Keep a
// real soffit, guard and narrow returns without boxing every short sill.
export function stack(k: StreetBlock, f: Face, u: number, width: number,
  levels: number, pitch: number, deep = true) {
  const { m } = k;
  const reach = deep ? 1.432 : .783;
  const a = u - width / 2, b = u + width / 2;
  const hi = sill + pitch * levels;
  sheet(m.glass, f, sill, hi, a, b, .328, 3, 0, 6, levels);
  for (const x of [a, b])
    jamb(m.stone, f, x, sill - .42, hi + .088, .328, reach + .037, .107);
  for (let j = 0; j < levels; j++) {
    const y = sill + j * pitch;
    const z = reach + .154 + (deep && j % 4 === 2 ? .246 : 0);
    top(m.roof, a, b, .269, z, y + .126, f);
    m.stone.quad(f(a, y - .192, .258), f(b, y - .192, .258), f(b, y - .192, z), f(a, y - .192, z));
    panel(m.trim, u, y - .031, z, width + .254, .344, f);
    panel(deep ? m.bronze : m.plant, u, y + .542, reach, width, .869, f);
    panel(m.iron, u, y + 1.034, reach + .041, width, .127, f);
  }
  box(m.trim, u, hi, reach / 2, width + .681, .324, reach + .498, f);
}

export function stoneBays(k: StreetBlock, f: Face, w: number, height: number, storeys: number,
  narrow: boolean, axis: boolean, hotel: boolean, id: number) {
  const { m } = k;
  const n = Math.max(1, Math.round(w / (hotel ? 2.89 : axis ? 3.279 : 3.752)));
  const pitch = (height - sill) / storeys, cap = height - pitch;
  if (narrow) {
    sheet(m.stone, f, .202, height - .039, -w / 2, w / 2, 0, 0, 0, w, height);
    if (w > 3.048) sheet(m.plant, f, sill, cap, -.718, .718, .138, 0, 0, 2, storeys - 1);
    return;
  }
  sheet(m.door, f, .194, sill, -w / 2, w / 2, 0, 1, 0, n * 2 + 1, 1);
  const panes = n * (hotel ? 1 : 2);
  sheet(m.glass, f, sill, height, -w / 2, w / 2, 0, id * 42, 0, id * 42 + panes, storeys);
  const pier = Math.min(1.64, w / n * (hotel ? .476 : axis ? .371 : .535));
  const step = (w - pier) / n;
  for (let j = 0; j <= n; j++) {
    const u = (j / n - .5) * (w - pier);
    const edge = !j || j === n;
    const strong = edge || (axis && n > 6 && j % 4 === 2);
    const width = strong ? pier * 1.136 : pier * .953;
    jamb(m.stone, f, u, .174, height, width, strong ? .508 : .294);
    if (strong) {
      panel(m.trim, u, height / 2, .531, .236, height, f);
      box(m.trim, u, .457, .19, width + .287, .729, .844, f);
    }
    if (j < n && !hotel && axis)
      panel(m.iron, u + step / 2, height / 2, .077, .088, height - .471, f);
  }
  panel(m.stone, 0, .488, .185, w, .631, f);
  panel(m.trim, 0, 3.661, .197, w, .169, f);
  for (let j = 0; j < storeys; j++) {
    const y = sill + j * pitch;
    const wide = j === 0 || j === 2 || j === storeys - 3;
    const infill = hotel ? 1.287 : axis ? .952 : 1.323;
    panel(m.stone, 0, y + infill / 2 - .171, .184, w, infill, f);
    if (!wide && !axis) continue;
    panel(wide ? m.trim : m.roof, 0, y + infill - .237, wide ? .626 : .229, w + .073,
      wide ? .226 : .069, f);
  }
  if (!axis) return;
  // Deep arch crowns above the large windows and a stepped limestone
  // string course immediately below the final two duplex storeys.
  box(m.trim, 0, cap - pitch - .269, .298, w + .323, .421, .866, f);
  panel(m.stone, 0, cap + pitch * .493, .393, w, pitch, f);
  const bays = Math.max(1, Math.round(w / 5.333));
  for (let i = 0; i < bays; i++) {
    const x = (i + .5 - bays / 2) * w / bays;
    arched(k, f, x, cap + .543, .52, Math.min(2.924, w / bays * .519), pitch - .988);
  }
}
