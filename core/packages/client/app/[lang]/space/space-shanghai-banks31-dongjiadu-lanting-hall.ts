import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bake, colours, type Site } from './space-shanghai-banks31-dongjiadu-lanting';
import {
  arcadeTop, footprint, hallGrade, hallRadius, places, porticoes, rooms, type Arcade, type Place, type Rect,
} from './space-shanghai-banks31-dongjiadu-lanting-place';
import { ruyi } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import { course, type Paint } from './space-shanghai-banks31-dongjiadu-lanting-skin';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { zhongfuWay } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

const ceiling = 4.621;

function lantern(m: Paint, f: Face, x: number, base: number) {
  const bottom = base + .131, high = base + 1.286;
  box(m.bronze, x, base + .701, .118, .283, 1.52, .248, f);
  m.light.strut(f(x, bottom, .287), f(x, high, .287), .196, 9);
  for (const s of both) box(m.gold, x + .095 * s, base + .711, .377, .022, 1.236, .024, f);
  for (const y of [bottom, base + .69, high]) {
    m.gold.strut(f(x, y - .044, .287), f(x, y + .021, .287), .258, 9);
    box(m.iron, x, y, .224, .085, .088, .316, f);
  }
}

function grille(m: Paint, f: Face, lo: number, h: number, w: number) {
  const n = Math.max(1, Math.round(w / .229));
  for (const s of both) {
    box(m.gold, s * w / 2, lo + h / 2, .163, .068, h, .072, f);
    box(m.bronze, 0, lo + h * (.5 + .5 * s), .152, w, .092, .092, f);
  }
  for (let i = 0; i < n; i++) {
    const x = w * ((i + .5) / n - .5);
    box(m.bronze, x, lo + h / 2, .126, .045, h, .078, f);
    if (i === n - 1) continue;
    for (const side of both) {
      const y = lo + h * .5;
      const t = side * h * .276;
      m.gold.strut(f(x, y, .193), f(x + w / n, y + t, .193), .027);
    }
  }
}

// The bright edges, glowing wall lanterns and thin bronze screens
// are based on the built courtyard. The four enclosures are approximate.
// https://static.goa.com.cn/f1f1fa3f4f0f48678bd5322c6b330f9b.jpg
function corner(k: Site, m: Paint, font: Font, p: Place, r: Rect) {
  const points = footprint(r);
  k.g.extrude({ points }, .091, ceiling - .064, m.stone.material);
  const outer = r.x < p.hall.x ? 3 : 1;
  sides(points, (a, b, i, w) => {
    const f = front(a, b);
    const entrance = i === outer;
    const internal = (i === 0 && r.z > p.hall.z) || (i === 2 && r.z < p.hall.z);
    const half = w / 2;
    if (!(internal && r.x < p.hall.x)) {
      const n = Math.max(2, Math.round(w / 1.396));
      sheet(m.lobby, f, .286, ceiling - .184, -half + .172, half - .171, .046, 0, 0, n, 1);
      for (let j = 1; j < n; j++) jamb(m.iron, f, w * (j / n - .5), .244, ceiling - .119, .066, .113);
      box(m.bronze, 0, 3.162, .086, w, .094, .148, f);
      if (i % 2 && !entrance) grille(m, turn(f, 0, .071, 0), .371, 3.96, w - .649);
    } else {
      panel(m.stone, 0, 2.384, .071, w - .135, 4.174, f);
      box(m.bronze, 0, 2.081, .132, w - .711, 1.084, .148, f);
      const caption = r.z < p.hall.z ? '外滩兰庭' : '蓝海公寓';
      inscription(k, f, font, caption, [0, 2.135, .234], w - 1.061, .331, m.pale, '外滩');
      box(m.light, 0, 1.772, .214, w - .874, .039, .076, f);
    }
    for (const s of both) {
      const x = s * (half - .138);
      jamb(m.stone, f, x, hallGrade, ceiling, .317, .154, -.038);
      box(m.gold, x - s * .147, 2.367, .161, .052, 4.451, .076, f);
    }
    for (const y of [.251, ceiling - .128]) {
      box(m.bronze, 0, y, .081, w + .102, .19, .212, f);
      panel(m.gold, 0, y + .062, .212, w + .081, .045, f);
    }
    if (entrance) {
      const g = turn(f, 0, .144, 0);
      for (const s of both) {
        box(m.stone, s * 1.828, 2.281, -.057, .623, 4.731, .263, g);
        lantern(m, g, s * 1.838, 1.475);
        box(m.gold, s * .117, 1.547, .093, .057, 1.263, .065, g);
      }
      panel(m.iron, 0, 1.651, .053, .067, 2.95, g);
      panel(m.gold, 0, .326, .092, 2.995, .115, g);
    }
  });
}

function roof(k: Site, m: Paint, p: Place) {
  const b = p.hall, h = b.h;
  const f = localFace(b.x, b.z, 0), plan = footprint(b, hallRadius);
  k.g.extrude({ points: plan }, -.363, hallGrade + .363, m.slab.material);
  k.g.extrude({ points: plan }, ceiling, h - ceiling - .062, m.stone.material);
  k.g.extrude({ points: footprint(b, hallRadius, .043) }, h - .116, .123, m.slab.material);
  course(b, h, hallRadius, 5, [
    [0, -1.35, m.stone], [-.36, -1.35, m.bronze], [-.368, -1.263, m.light],
    [-.321, -1.209, m.gold], [-.248, -1.19, m.iron], [-.248, -.345, m.glow],
    [-.288, -.315, m.iron], [-.294, -.269, m.gold], [-.136, -.238, m.iron],
    [-.136, -.142, m.glow], [-.301, -.079, m.gold], [-.301, .031, m.bronze],
    [.305, .032, m.stone], [.305, .251, m.bronze], [.539, .255, m.gold], [.539, -.048, m.stone],
  ], [b.x, b.z]);
  for (const y of [h - 1.042, h - .717])
    course(b, y, hallRadius, 5, [[-.259, -.026, m.iron], [-.259, .026, m.bronze]], [b.x, b.z]);
  const r = b.w / 2, d = b.d / 2;
  for (const s of both) {
    for (const y of [h - 1.151, h - .834, h - .513])
      box(m.bronze, s * (r - 1.464), y, 0, .041, .039, b.d + .513, f);
    top(m.iron, s * 2.316 - 1.721, s * 2.316 + 1.721, -4.531, 4.531, h + .091, f);
    for (let i = 0; i < 9; i++) {
      const z = i * .997 - 4.019;
      box(m.louvre, s * 2.316, h + .132, z, 3.149, .091, .877, f);
    }
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 1.82;
    box(m.bronze, x, ceiling - .039, 0, .044, .091, b.d - .477, f);
    if (Math.abs(j) < 2) for (let t = -3; t <= 3; t++) {
      const z = t * 2.103;
      box(m.iron, x + .383, ceiling - .051, z, .254, .114, .226, f);
      box(m.light, x + .383, ceiling - .103, z, .146, .041, .137, f);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = i * 2.147;
    box(m.bronze, 0, ceiling - .031, z, b.w - .39, .073, .05, f);
    box(m.stone, 0, hallGrade, z, b.w - .366, .031, .053, f);
  }
  for (const s of both) {
    box(m.gold, s * 1.772, hallGrade, 0, .047, .041, b.d - .063, f);
    top(m.stone, -r + .047, r - .047, s * 2.191 - .031, s * 2.191 + .031, hallGrade + .017, f);
    for (let i = -1; i <= 1; i++)
      box(m.gold, i * (r - 1.764), h - .681, s * (d + .259), .037, 1.016, .057, f);
  }
}

function link(m: Paint, a: Arcade) {
  const f = localFace(a.x, a.z, 0), w = a.w, d = a.d, top = arcadeTop;
  box(m.stone, 0, -.11, 0, w, hallGrade * 2 + .22, d, f);
  box(m.bronze, 0, top - .323, 0, w, .373, d + .084, f);
  box(m.slab, 0, top - .171, 0, w + .137, .185, d + .116, f);
  box(m.iron, 0, top - .046, 0, w + .192, .113, d + .106, f);
  const count = Math.ceil(d / .231);
  for (let i = 0; i < count; i++) {
    const z = d * ((i + .5) / count - .5);
    box(m.gold, 0, top - .537, z, w - .48, .071, .098, f);
  }
  for (const side of both) {
    const x = w * .5 * side;
    box(m.light, x * .845, top - .531, 0, .057, .047, d, f);
    box(m.light, x, hallGrade - .036, 0, .047, .063, d - .118, f);
    for (const y of [top - .421, top - .329, top - .228])
      box(m.gold, x, y, 0, .087, .043, d, f);
    box(m.pale, side * .937, hallGrade + .009, 0, .017, .009, d - .14, f);
  }
  for (const [x, z] of a.piers) {
    const g = localFace(x, z, 0);
    box(m.bronze, 0, 1.928, 0, .249, 3.719, .247, g);
    for (const s of both) panel(m.gold, 0, 1.923, .141, .139, 3.456, turn(g, 0, 0, s > 0 ? 0 : Math.PI));
    for (const y of [.241, 3.581]) box(m.iron, 0, y, 0, .314, .174, .308, g);
  }
}

export const lantingHalls: ShanghaiSite[] = places.map(p => ({
  key: p.hallKey, ways: [], requires: [zhongfuWay],
  build(lots, material, font) {
    const k = block('Lanting ' + (p.west ? 'west' : 'east') + ' hall', ruyi.centre, lots, material);
    const m = colours(k);
    roof(k, m, p);
    for (const room of rooms(p)) corner(k, m, font, p, room);
    for (const arc of porticoes(p)) link(m, arc);
    return bake(k, m, ruyi.angle);
  },
}));
