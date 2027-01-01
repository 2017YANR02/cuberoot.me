import { between, front, length, planPoint, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { classrooms, sideWall } from './space-shanghai-banks31-shiliupu-zixia-facade';
import { first, galleryDepth, school, schoolKey, schoolWay, top,
  type School } from './space-shanghai-banks31-shiliupu-zixia-kit';

function classroomDoor(k: School, f: Face, w: number, panel: boolean) {
  const { frame, lobby, dark, pier } = k;
  const h = w / 2 - .136;
  sheet(lobby, f, .316, 3.592, -h, h, .052, 0, 0, 4, 1);
  for (let i = -2; i <= 2; i++) box(f, frame, i * h / 2, 1.971, .101, .078, 3.221, .145);
  for (const y of [.339, 2.836, 3.539]) box(f, frame, 0, y, .113, h * 2, .089, .165);
  for (const s of [-1, 1]) {
    frame.strut(f(s * .118, 1.179, .225), f(s * .118, 1.773, .225), .046, 6);
    const x = (h + .027) * s;
    box(f, pier, x, 1.969, .106, .174, 3.882, .25);
    box(f, dark, x, .31, .109, .201, .371, .274);
  }
  k.pavingBlock(f, pier, 0, .3, .328, w + .015, .858);
  if (!panel) return;
  const y = 2.534, r = w * .169;
  box(f, k.wood, 0, 3.182, .158, w + .037, 1.411, .38);
  for (const s of [-1, 1]) {
    const width = w / 2 - r;
    box(f, k.wood, s * (w / 2 - width / 2), 1.342, .166, width, 2.326, .391);
    box(f, k.wood, s * (r + width / 2), .481, .404, width - .18, .179, .098);
  }
  const arch = (i: number) => f(r * Math.cos(i * Math.PI / 14), y + r * Math.sin(i * Math.PI / 14), .363);
  for (let i = 0; i < 14; i++)
    dark.triangle(f(0, y, .363), arch(i), arch(i + 1));
}

function gallery(k: School) {
  const { origin: f, p, frame, dark, pier } = k, w = length(p[1], p[2]);
  // Keep the full upper wing and remove the ground storey wall only
  // behind the colonnade. The ground floor turns at the inside corner.
  const align = between(p[2], p[3], galleryDepth / length(p[2], p[3]));
  const q = planPoint(f, .037, -galleryDepth);
  k.foundation([p[0], p[1], q, align, p[3], p[4], p[5]], top, pier);
  const a = f(0, first), b = f(w, first), c = f(w, top), d = f(0, top);
  const right: [number, number, number] = [align[0], first, align[1]];
  const high: [number, number, number] = [align[0], top, align[1]];
  const left = f(.037, first, -galleryDepth);
  pier.quad(a, b, c, d, 0, 0, w, top - first);
  pier.quad(b, a, left, right, 0, 0, w, galleryDepth);
  pier.quad(d, c, high, f(.037, top, -galleryDepth), 0, 0, w, galleryDepth);
  pier.quad(b, right, high, c, 0, 0, galleryDepth, top - first);
  const step = (w - .52) / 5;
  k.pavingBlock(f, k.roof, w / 2, .289, -.646, w + .034, 2.478);
  for (let i = 0; i <= 5; i++) {
    const u = i * step + .26;
    k.pavingBlock(f, pier, u, first + .048, -.257, .556, .557);
    box(f, dark, u, .444, -.259, .578, .325, .579);
    box(f, frame, u, 3.944, -.324, .581, .373, .733);
    if (i === 5) continue;
    const x = u + step / 2;
    classroomDoor(k, shift(f, x, -galleryDepth), step, false);
    box(f, k.warm, x, first - .033, -1.071, .893, .094, .255);
  }
  box(f, pier, w / 2, 3.881, -.131, w + .053, .527, .52);
}

function roof(k: School) {
  const { p, origin: f, pier, roof, frame, plant } = k;
  k.slab(p, top - .012, .073, roof);
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], g = front(b, a), w = length(a, b);
    box(g, pier, 0, top + .301, -.068, w + .091, .602, .261);
    box(g, roof, 0, top + .634, -.067, w + .223, .105, .347);
  }
  box(f, pier, .783, top + 1.218, -6.996, 4.878, 2.393, 4.204);
  box(f, roof, .777, top + 2.466, -7.016, 5.307, .144, 4.591);
  box(f, plant, .848, top + 1.154, -4.872, 1.288, 2.179, .139);
  box(f, frame, .848, top + 2.204, -4.613, 1.728, .104, .616);
  k.cooling(f, -10.761, -5.335, top + .049, 2, 2.307);
  for (let i = 0; i < 3; i++) {
    const x = 7.263 + i * 5.921;
    box(f, frame, x, top + .165, -1.437, 3.621, .236, 1.791);
    box(f, k.glass, x, top + .318, -1.455, 3.508, .14, 1.65);
    for (let j = -1; j <= 1; j++)
      box(f, frame, x + .899 * j, top + .393, -1.436, .071, .096, 1.691);
  }
}

const zixia: ShanghaiSite = {
  key: schoolKey, ways: [schoolWay],
  build(lots, material, font) {
    const k = school(lots, material, font), p = k.p;
    gallery(k);
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], f = front(b, a), w = length(a, b);
      if (i < 2) classrooms(k, f, w, i === 0);
      else sideWall(k, f, w, i === 2 || i === 5, i === 2);
      if (i === 0) for (let j = 0; j < 4; j++) {
        const g = shift(f, w * (j - 1.5) / 4, j < 2 ? .771 : 0);
        classroomDoor(k, g, w / 4, j === 2);
      }
    }
    roof(k);
    return k.complete();
  },
};

export const shiliupuZixiaSites: ShanghaiSite[] = [zixia];
