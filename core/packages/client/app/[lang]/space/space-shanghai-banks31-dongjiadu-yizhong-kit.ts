import type { Material } from 'three';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { centre, grade, type OutdoorStair } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { block, localFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export function campus(name: string, lots: Lot, material: MaterialFactory, slat = 0x8b5741) {
  const k = block(name, centre, lots, material);
  const { finish } = k;
  const batch = (m: Material) => new Members(k.g, m);
  const m = {
    terra: batch(exteriorFinish(finish('Terracotta', 0xc76e4d, .053, .729, .054), 'cladding')),
    grey: batch(exteriorFinish(finish('Granite', 0x92918d, .048, .738, .057), 'cladding')),
    concrete: batch(exteriorFinish(finish('Exposed concrete', 0x646567, .048, .779, .049), 'cladding')),
    case: batch(finish('Mullions', 0x303639, .337, .392, .063)),
    rail: batch(finish('Pressed steel', 0x767877, .461, .368, .082)),
    slat: batch(finish('Sunscreens', slat, .173, .665, .044)),
    vent: batch(exteriorFinish(finish('Plant deck', 0x4c4c4b, .29, .497, .076), 'louvre')),
    tile: batch(exteriorFinish(finish('Paved landing', 0xbab7aa, .051, .733, .084), 'square')),
    pane: batch(curtain(finish('Classrooms', 0x566871, .317, .224, .001), 'laminate')),
    lobby: batch(curtain(finish('Entrance', 0x485b60, .343, .195, .001), 'entrance')),
    light: batch(finish('Lobby lights', 0xffe3ad, .058, .584, .738)),
  };
  const complete = () => {
    for (const paint of Object.values(m)) paint.flush();
    return k.group();
  };
  return { ...k, m, complete };
}
export type Campus = ReturnType<typeof campus>;
export type Palette = Campus['m'];

export function windows(m: Palette, f: Face, x: number, bottom: number, top: number, width: number,
  count: number, depth = .059) {
  const half = width / 2;
  sheet(m.pane, f, bottom, top, x - half, x + half, depth, 0, 0, count, 1);
  for (let j = 0; j <= count; j++)
    panel(m.case, x + (j / count - .5) * width, (bottom + top) / 2, depth + .063, .087, top - bottom, f);
  for (const y of [bottom + .032, top - .041, top - .412])
    panel(m.case, x, y, depth + .079, width, .084, f);
  box(m.concrete, x, bottom - .064, depth + .064, width + .161, .144, .32, f);
}

// Separate horizontal blades with an open sightline to the deep shadow
// and inner glazing. Each storey has short vertical aluminium joints.
export function screen(m: Palette, f: Face, w: number, low: number, high: number, bronze: boolean) {
  const span = w - .241, middle = (high + low) / 2;
  const n = Math.round(span / 1.596), rows = Math.round((high - low) / .217);
  const blades = bronze ? m.slat : m.rail;
  sheet(m.pane, f, low, high, -span / 2, span / 2, .068, 0, 0, n, 2);
  for (let i = 0; i <= n; i++) {
    const x = span * (i / n - .5);
    box(m.case, x, middle, .361, .072, high - low, .486, f);
    if (i % 3 === 0)
      box(m.rail, x, middle, .634, .046, high - low, .081, f);
  }
  for (let j = 0; j < rows; j++) {
    const y = low + (j + .5) / rows * (high - low);
    box(blades, 0, y, .549, span, .101, .115, f);
  }
  for (const y of [low, high]) box(m.case, 0, y, .345, w - .072, .089, .691, f);
}

export function doors(m: Palette, f: Face, x: number, w: number, bottom: number, top: number, count: number) {
  sheet(m.lobby, f, bottom, top, x - w / 2, x + w / 2, .077, 0, 0, count * 2, 1);
  for (let j = 0; j <= count * 2; j++) {
    const u = x + w * (j / (count * 2) - .5);
    jamb(m.case, f, u, bottom, top, j % 2 ? .072 : .132, .228);
    if (j % 2 === 1) {
      for (const s of both) {
        box(m.rail, u + s * .154, bottom + 1.152, .277, .051, 1.038, .046, f);
        for (const y of [.766, 1.536]) box(m.rail, u + s * .154, bottom + y, .189, .057, .051, .179, f);
      }
    }
  }
  box(m.case, x, top - .57, .192, w, .079, .159, f);
  box(m.rail, x, bottom + .069, .102, w, .122, .071, f);
}

export function stair(m: Pick<Palette, 'grey' | 'tile' | 'case' | 'rail'>, { axis, width, treads }: OutdoorStair) {
  const f = localFace(...axis.centre, axis.angle);
  for (const { start, end, height } of treads) {
    const w = width / 2 - .089;
    box(m.grey, 0, height / 2 - .124, (start + end) / 2, width, height + .165, end - start + .004, f);
    box(m.tile, 0, height - .037, (start + end) / 2 + .016, width + .019, .074, end - start + .018, f);
    m.case.quad(f(-w, height + .004, end - .039), f(w, height + .004, end - .039),
      f(w, height + .004, end - .074), f(-w, height + .004, end - .074));
  }
  const last = treads[treads.length - 1];
  for (const s of both) {
    const u = s * (width / 2 - .193);
    const at = (i: number) => f(u, treads[i].height + .962, treads[i].end - .062);
    m.rail.strut(f(u, last.height + .962, .111), at(treads.length - 1), .065, 6);
    m.rail.strut(at(0), at(treads.length - 1), .065, 6);
    for (let j = 0; j < treads.length; j += 2)
      m.rail.strut(f(u, grade - .048, treads[j].end - .062), at(j), .064, 5);
  }
}
