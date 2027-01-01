import { bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { auditorium, fences, room, schoolOrigin } from './space-shanghai-banks31-dongjiadu-shangwen-plan';
import { both, jamb, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, localFace, sides, type Face, type Point } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

type Paint = Wharf['m'];
const local = ([x, z]: Point): Point => [x - schoolOrigin[0], z - schoolOrigin[1]];

export function schoolWindow(m: Paint, f: Face, x: number, y: number, width: number,
  h: number, count: number, divided = false) {
  const half = width / 2;
  panel(m.pale, x, y + h / 2, .074, width + .171, h + .157, f);
  sheet(m.glass, f, y, y + h, x - half, x + half, .098, 0, 0, count, 1);
  for (let j = 1; j < count; j++) {
    const u = x - half + j * width / count;
    if (divided && j === 2) {
      panel(m.red, u, y + h / 2, .161, .937, h, f);
      for (const s of both) panel(m.pale, u + s * .468, y + h / 2, .183, .086, h, f);
    } else {
      panel(m.pale, u, y + h / 2, .157, .079, h + .023, f);
    }
  }
  panel(m.iron, x, y + h - .33, .123, width, .049, f);
  box(m.pale, x, y - .082, .122, width + .288, .119, .332, f);
  for (const s of both)
    jamb(m.pale, f, x + s * (half + .053), y - .14, y + h + .072, .098, .136);
}

function hall(k: Wharf, b: Survey, auditorium: boolean) {
  const { m } = k, p = bayRect(b).map(local);
  k.g.extrude({ points: p }, -.377, b.h + .283, m.red.material);
  k.g.extrude({ points: p }, b.h - .095, .096, m.blue.material);
  sides(p, (a, b2, i, w) => {
    const f = front(a, b2);
    box(m.blue, 0, .303, .056, w, .746, .173, f);
    box(m.pale, 0, b.h - .31, .107, w + .116, .471, .438, f);
    const n = auditorium ? (i % 2 ? 5 : 2) : (i % 2 ? 3 : 1);
    for (let j = 0; j < n; j++) {
      const x = (j + .5 - n / 2) * w / n;
      const door = auditorium ? i === 1 && j === 0 : i === 0 || i === 1 && j === 1;
      if (door) {
        sheet(m.shop, f, .194, 3.124, x - 1.37, x + 1.37, .116, 0, 0, 2, 1);
        for (let r = -1; r <= 1; r++)
          jamb(m.iron, f, x + r * 1.312, .12, 3.181, .121, .213);
        box(m.pale, x, 3.224, .533, 3.28, .232, 1.451, f);
        box(m.light, x, 3.104, .994, 2.543, .103, .084, f);
      } else {
        schoolWindow(m, f, x, .917, w / n * .681, auditorium ? 2.467 : 1.883, 4);
      }
      if (auditorium)
        schoolWindow(m, f, x, 5.123, w / n * .721, 2.463, 4);
    }
    if (auditorium) {
      box(m.pale, 0, 4.683, .099, w, .194, .231, f);
      for (const s of both) jamb(m.pale, f, s * (w / 2 - .233), .114, b.h - .395, .381, .196);
    }
  });
}

function scallop(m: Paint, f: Face, w: number) {
  const y = (t: number) => .589 + .41 * t * t;
  const edge = (t: number, s: number, high: number) => f(t * w / 2, high, s * .119);
  box(m.red, 0, .094, 0, w, .876, .238, f);
  for (let j = 0; j < 8; j++) {
    const a = j * .25 - 1, b = a + .25;
    const l = y(a), r = y(b);
    for (const side of both) {
      const [u, v] = side === 1 ? [a, b] : [b, a];
      m.red.quad(edge(u, side, .532), edge(v, side, .532), edge(v, side, y(v)), edge(u, side, y(u)));
      m.pale.quad(edge(u, side, y(u)), edge(v, side, y(v)), edge(v, side, y(v) + .089), edge(u, side, y(u) + .089));
    }
    m.pale.quad(edge(a, 1, l + .089), edge(b, 1, r + .089), edge(b, -1, r + .089), edge(a, -1, l + .089));
  }
  for (const h of [1.319, 2.228, 2.406])
    box(m.iron, 0, h, 0, w, .061, .077, f);
  const n = Math.ceil(w / .216);
  for (let j = 1; j < n; j++) {
    const t = j * 2 / n - 1, x = t * w / 2, low = y(t);
    const h = j % 2 === 0 ? 2.527 : 2.474;
    m.iron.strut(f(x, low), f(x, h), .062, 3);
  }
}

function screen(k: Wharf) {
  const { m } = k;
  for (const [index, b] of fences.entries()) {
    const f = localFace(...local(b.centre), b.angle);
    const n = Math.round(b.w / 4.19), w = b.w / n;
    for (let i = 0; i <= n; i++) {
      const u = i * w - b.w / 2;
      if (i < n) scallop(m, turn(f, u + w / 2, 0, 0), w - .268);
      if (i === 0 && index !== 0 && index !== 5) continue;
      box(m.pale, u, 1.097, 0, .367, 2.887, .326, f);
      box(m.pale, u, 2.547, 0, .392, .132, .392, f);
      box(m.red, u, 1.208, 0, .192, 2.614, .379, f);
    }
  }
}

export function schoolExtras(k: Wharf) {
  hall(k, room, false);
  hall(k, auditorium, true);
  screen(k);
}
