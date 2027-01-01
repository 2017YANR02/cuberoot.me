import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { sheds } from './space-shanghai-banks31-laobaidu-zhang-sheds-plan';
import { length, localFace, panel, planPoint, type block, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const frame = localFace(0, 0, sheds.heading);
export const at = (x: number, z: number, a = 0) => localFace(...planPoint(frame, x, z), sheds.heading + a);
export const edge = ([a, b]: Point, [c, d]: Point) => at((a + c) / 2, (b + d) / 2, Math.atan2(d - b, c - a));
export const both = [-1, 1] as const;

export function shedKit(site: ReturnType<typeof block>) {
  const { finish, g } = site;
  const coat = (...args: Parameters<typeof finish>) => new Members(g, finish(...args));
  const materials = {
    paint: new Members(g, exteriorFinish(finish('Sand render', 0xd3c7af, .053, .723, .036), 'dash')),
    ivory: coat('Cream frames', 0xf0eadd, .178, .525, .047),
    aluminium: coat('Metal sheets', 0x8b8d8d, .236, .479, .041),
    charcoal: coat('Window recess', 0x383334, .115, .641, .024),
    enamel: coat('Blue sheet', 0x2c5896, .274, .468, .048),
    blue: coat('Light blue roof', 0x759cbe, .183, .538, .058),
    tile: new Members(g, exteriorFinish(finish('Red tile', 0x925044, .084, .661, .041), 'tile')),
    red: new Members(g, exteriorFinish(finish('Brown brick', 0x985649, .064, .742, .039), 'brick')),
    pane: new Members(g, curtain(finish('Windows', 0x475762, .182, .237, .011), 'apartment')),
    lamp: coat('Door lights', 0xf7cd91, .132, .437, 1.174),
  };
  function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [x, y + h / 2, d], m.material);
  }
  function slab(m: Members, plan: Plan, bottom: number, top: number) {
    g.extrude({ points: plan.map(([x, z]) => planPoint(frame, x, z)) }, bottom, top - bottom, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, at, box, slab, site, done };
}
export type ShedKit = ReturnType<typeof shedKit>;

export function door(k: ShedKit, f: Face, x: number, w: number, h: number) {
  const { charcoal, aluminium, ivory, enamel, box, lamp } = k;
  box(charcoal, f, x, .047, .024, w + .238, h + .156, .068);
  if (w >= 2.712) {
    box(k.blue, f, x, .1, .074, w, h, .061);
    for (let i = 0; i < 18; i++) {
      const y = .162 + i * h / 18;
      sheet(ivory, f, y, y + .031, x - w / 2, x + w / 2, .119);
    }
    box(ivory, f, x, .082, .151, w, .083, .112);
    box(enamel, f, x, h - .02, .159, w + .421, .301, .346);
  } else {
    for (const s of both) {
      const u = x + s * w / 4;
      box(enamel, f, u, .094, .089, w / 2 - .044, h, .092);
      sheet(k.pane, f, 1.243, 2.227, u - w * .174, u + w * .174, .144);
      box(ivory, f, x + s * .137, .787, .184, .043, .456, .091);
    }
    box(aluminium, f, x, h + .364, .611, w + .996, .106, 1.311);
    for (const s of both) aluminium.strut(f(x + s * .816, h + .077, .021), f(x + s * .816, h + .361, .974), .061);
  }
  for (const s of both) box(ivory, f, x + s * (w + .182) / 2, .026, .119, .114, h + .168, .241);
  box(lamp, f, x, h + .341, .114, .653, .076, .143);
}

export function elevation(k: ShedKit, a: Point, b: Point, eaves: number, count: number,
  doorIndex = -1, storeys = 2, shutter = false) {
  const f = edge(a, b), w = length(a, b), pitch = (w - .415) / count;
  const h = (eaves - .205) / storeys;
  for (let j = 0; j < count; j++) {
    const x = (j + .5 - count / 2) * pitch;
    for (let i = 0; i < storeys; i++) {
      if (!i && j === doorIndex) {
        door(k, f, x, Math.min(pitch - .581, shutter ? 4.18 : 2.184), Math.min(h - .631, shutter ? 3.393 : 2.692));
        continue;
      }
      const lo = .17 + h * i + .285 * h, panes = pitch > 3.1 ? 3 : 2;
      windowBay(k, f, x, lo, Math.min(pitch - .654, 3.318), .443 * h, panes, i + 7 * j, k.ivory, true);
      if (storeys <= 2 && i === 1 && pitch > 2.94 && (j + 1) % 3 === 0)
        cooler(k, f, x + .527, lo - .839, j + 1);
    }
    if (shutter) k.box(k.ivory, f, x + pitch / 2, .067, .042, .191, eaves - .093, .138);
  }
  for (let i = 1; i < storeys; i++) k.box(k.ivory, f, 0, i * h + .021, .04, w, .185, .164);
  for (const s of both) k.aluminium.strut(f(s * (w / 2 - .144), .066, .128), f(s * (w / 2 - .144), eaves, .128), .111, 6);
}
