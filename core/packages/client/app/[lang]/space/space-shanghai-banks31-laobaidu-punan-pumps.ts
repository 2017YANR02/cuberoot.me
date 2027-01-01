import { digit } from './space-shanghai-banks31-laobaidu-glyphs';
import { at, both, clear, east, frame, type FuelKit } from './space-shanghai-banks31-laobaidu-punan-kit';
import { punan } from './space-shanghai-banks31-laobaidu-punan-plan';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

function hose(k: FuelKit, f: Face, side: number) {
  const { charcoal, red, yellow } = k;
  const arc = [[.456, 2.487], [.868, 2.323], [1.039, 2.102], [1.134, 1.493],
    [1.074, .763], [.995, .511], [.83, .463], [.704, .627], [.626, 1.231]];
  const path = arc.map(([u, y]) => f(u * side, y, .317));
  for (let i = 1; i < path.length; i++) charcoal.strut(path[i - 1], path[i], .038);
  const p = f(.624 * side, 1.408, .317);
  charcoal.strut(path[8], p, .044);
  (side > 0 ? yellow : red).strut(p, f(.522 * side, 1.665, .238), .088);
  charcoal.strut(f(.522 * side, 1.665, .238), f(.47 * side, 1.743, .137), .047);
  charcoal.strut(f(.609 * side, 1.485, .302), f(.448 * side, 1.645, .282), .035);
}

function display(k: FuelKit, f: Face) {
  const { box, charcoal, ivory, aluminium, red, yellow, pane } = k;
  box(charcoal, f, 0, 1.197, .028, .967, .634, .064);
  sheet(pane, f, 1.34, 1.731, -.394, .394, .069, 0, 0, 2, 1);
  for (let i = 0; i < 3; i++) sheet(aluminium, f, 1.41 + .109 * i, 1.445 + .109 * i, -.233, .34, .092);
  sheet(red, f, .46, .792, -.433, .433, .067);
  for (let j = 0; j < 4; j++) sheet(charcoal, f, .882 + .062 * j, .901 + .062 * j, -.347, .347, .056);
  for (const s of both) {
    const color = s === 1 ? yellow : red;
    sheet(color, f, 1.887, 2.147, s * .254 - .177, s * .254 + .177, .049);
    digit(s === 1 ? charcoal : ivory, f, 9, s * .254 - .069, 2.013, .071, .153);
    digit(s === 1 ? charcoal : ivory, f, s === 1 ? 5 : 2, s * .254 + .069, 2.013, .071, .153);
    hose(k, f, s);
  }
}

function bollard(k: FuelKit, u: number, z: number) {
  const { yellow, charcoal } = k;
  yellow.strut(frame(u, .163, z), frame(u, .989, z), .134, 6);
  for (const y of [.348, .678]) charcoal.strut(frame(u, y, z), frame(u, y + .167, z), .143, 6);
}

export function pump(k: FuelKit, i: number) {
  const { box, slab, ivory, aluminium, red, charcoal, yellow } = k;
  const [x, z] = punan.pumps[i];
  slab(aluminium, punan.islands[i], -.227, .21);
  box(ivory, frame, x, .21, z + 1.066, .823, clear - .21, .951);
  box(aluminium, frame, x, .209, z + 1.066, .972, .594, 1.067);
  box(ivory, frame, x, 5.277, z + 1.066, 1.231, 1.031, 1.509);
  box(aluminium, frame, x, 6.087, z + 1.066, 1.437, .229, 1.725);
  box(red, frame, x, 3.713, z + 1.066, 1.264, 1.037, 1.279);
  box(yellow, frame, x, 3.607, z + 1.066, 1.274, .122, 1.285);
  for (const a of [0, east, Math.PI, -east]) digit(ivory, at(x, z + 1.066, a), i + 1, 0, 4.212, .659, .517);
  box(charcoal, frame, x, .21, z - .93, .778, .238, 1.276);
  box(ivory, frame, x, .435, z - .93, .729, 1.761, 1.181);
  box(red, frame, x, 2.196, z - .93, .778, .273, 1.552);
  box(ivory, frame, x, 2.457, z - .93, .739, .099, 1.486);
  box(aluminium, frame, x, 2.523, z - .93, .158, clear - 2.523, .158);
  for (const s of both) {
    display(k, at(x + .365 * s, z - .93, s * east));
    box(yellow, frame, x + .798 * s, .049, z, .075, .161, 5.45);
    for (let j = 0; j < 11; j++) {
      box(charcoal, frame, x + .835 * s, .067, z + 2.513 - .503 * j, .031, .128, .247);
    }
    for (const t of both) bollard(k, x + s * .49, z + t * 2.65);
  }
  box(red, frame, x, .21, z + 1.921, .443, .791, .481);
  box(charcoal, frame, x, .991, z + 1.921, .457, .122, .496);
}
