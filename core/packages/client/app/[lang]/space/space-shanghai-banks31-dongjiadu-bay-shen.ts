import { shen } from './space-shanghai-banks31-dongjiadu-bay-plan';
import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { both, jamb, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';

// The post-relocation southern frontage and interior brick arcades follow
// the published measured elevations by the ECADI heritage team. Both
// courts remain visible from above, with the solid outside door retained.
// https://5b0988e595225.cdn.sohucs.com/images/20200103/7efef07ee6a4482ca0c280ca48a02665.png
type Paint = Wharf['m'];
const eaves = 10.634;

function threshold(m: Paint, f: Face) {
  box(m.blue, 0, .186, .228, 3.941, .369, .685, f);
  box(m.ochre, 0, .191, .791, 3.525, .209, .627, f);
  box(m.pale, 0, .096, 1.318, 3.985, .084, .549, f);
  for (const s of both) {
    box(m.wood, s * .602, 1.781, .097, 1.171, 2.826, .187, f);
    const x = s * 1.324;
    jamb(m.blue, f, x, .126, 3.776, .32, .321);
    box(m.ochre, x, .545, .216, .446, .853, .397, f);
    for (const y of [.917, 2.497, 2.783])
      panel(m.bronze, s * .641, y, .212, 1.002, .047, f);
    arc(m.bronze, f, s * .237, 1.954, .229, .091, .11, .03, 12, Math.PI * 2);
  }
  box(m.blue, 0, 3.786, .128, 3.109, 1.331, .474, f);
  for (const s of both) {
    box(m.ochre, s * 1.161, 3.762, .387, .567, .576, .122, f);
    panel(m.blue, s * 1.161, 3.762, .461, .419, .402, f);
    m.ochre.quad(f(1.161 * s - .152, 3.762, .467), f(1.161 * s, 3.612, .467),
      f(1.161 * s + .152, 3.762, .467), f(1.161 * s, 3.912, .467));
  }
  for (const [y, w, d] of [[3.233, 3.435, .472], [4.126, 3.537, .496], [4.354, 3.801, .632]]) {
    box(m.slate, 0, y, .252, w, .122, d, f);
    panel(m.ochre, 0, y + .062, d / 2 + .262, w - .093, .052, f);
  }
  box(m.blue, 0, 3.738, .368, 1.712, .511, .162, f);
  panel(m.light, 0, 3.197, .499, 1.974, .04, f);
  const crown = (i: number, outside: boolean) => {
    const k = i / 6;
    return f(k * 2.126, (outside ? 4.424 : 4.86) + .197 * k * k, outside ? .973 : -.116);
  };
  for (let i = -6; i < 6; i++) {
    m.slate.quad(crown(i, true), crown(i + 1, true), crown(i + 1, false), crown(i, false));
    m.blue.strut(crown(i, true), crown(i + 1, true), .106, 5);
    m.blue.strut(crown(i, true), crown(i, false), .073);
  }
}

function gallery(m: Paint, f: Face, span: number, base: number) {
  const w = span / 3;
  for (let j = -1; j <= 1; j++) {
    const u = j * w;
    sheet(m.glass, f, base + .415, base + 2.837, u - w / 2, u + w / 2, .046, 0, 0, 4, 1);
    for (let i = -2; i <= 2; i++) {
      const x = u + i * w / 5;
      panel(m.wood, x, base + 1.591, .099, .091, 2.726, f);
    }
    jamb(m.wood, f, u - w / 2, base, base + 2.996, .196, .261);
    for (const y of [.441, .734, 1.483, 2.413, 2.864])
      panel(m.wood, u, base + y, .138, w, .106, f);
    for (let i = -5; i <= 5; i++)
      panel(m.wood, u + i * w / 11, base + .309, .211, .082, .603, f);
    for (const s of both)
      m.wood.strut(f(u + s * (w * .5 - .049), base + 2.376, .217),
        f(u + s * (w * .5 - .561), base + 2.886, .217), .074);
  }
  jamb(m.wood, f, span / 2, base, base + 2.996, .196, .261);
  for (const y of [base, base + .632, base + 2.943])
    box(m.wood, 0, y, .129, span + .253, .125, .291, f);
}

function rearCourt(m: Paint, f: Face, w: number) {
  gallery(m, f, w - .849, 7.276);
  gallery(m, f, w - .719, 4.012);
  const pitch = (w - .562) / 3;
  for (let i = -1; i <= 1; i++) {
    const u = i * pitch, r = pitch * .382, spring = 2.355;
    sheet(m.glass, f, .238, spring, u - r, u + r, .046, 0, 0, 3, 1);
    const pt = (j: number) => f(u + r * Math.cos(j * Math.PI / 10),
      spring + r * .721 * Math.sin(j * Math.PI / 10), .046);
    for (let j = 0; j < 10; j++) m.glass.triangle(f(u, spring, .046), pt(j), pt(j + 1));
    for (const s of both) jamb(m.red, f, u + (r + .1) * s, .218, spring, .237, .172);
    arc(m.red, f, u, spring, .118, r, r * .721, .224, 10);
    arc(m.ochre, f, u, spring, .138, r + .21, r * .721 + .21, .079, 10);
    panel(m.wood, u, 1.487, .103, .135, 2.534, f);
    panel(m.wood, u, spring, .113, 2 * r, .107, f);
  }
}

function courtyardRoof(m: Paint, p: Plan, inner: Plan, seam: number) {
  const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
  const mid = p.map(([x, z], i): Point => [(x + inner[i][0]) / 2, (z + inner[i][1]) / 2]);
  sides(p, (a, b, i) => {
    const j = (i + 1) % 4;
    const outer = front(a, b), w = length(a, b);
    const l = at(mid[i], shen.h), r = at(mid[j], shen.h);
    m.slate.quad(at(b, eaves), at(a, eaves), l, r);
    m.slate.quad(at(inner[i], eaves), at(inner[j], eaves), r, l);
    m.blue.strut(l, r, .189);
    m.blue.strut(at(a, eaves), l, .171);
    m.blue.strut(at(inner[i], eaves), l, .169);
    if (i === seam) return;
    box(m.wood, 0, eaves - .063, .249, w + .737, .185, .548, outer);
    for (const s of both) {
      if (i % 2 && (i + 4 + (s < 0 ? 1 : -1)) % 4 === seam) continue;
      m.slate.strut(outer(s * (w / 2 - .115), eaves, .349),
        outer(s * (w / 2 + .545), eaves + .285, .611), .158);
    }
  });
}

export function shenHouse(k: Wharf, origin: Point) {
  const { m } = k, [x, z] = shen.centre;
  const f = localFace(x - origin[0], z - origin[1], shen.angle);
  const rect = (w: number, d: number, v: number): Plan => [
    planPoint(f, -w, v - d), planPoint(f, w, v - d), planPoint(f, w, v + d), planPoint(f, -w, v + d),
  ];
  const p = rect(shen.w / 2, shen.d / 2, 0);
  const court = rect(6.243, 2.764, 6.167), rear = rect(7.673, 2.182, -5.193);
  k.g.extrude({ points: p }, -.422, .626, m.blue.material);
  k.g.extrude({ points: p, holes: [court.slice().reverse(), rear.slice().reverse()] },
    .204, eaves - .204, m.ochre.material);
  const quarter = shen.d / 4;
  courtyardRoof(m, rect(shen.w / 2, quarter, quarter), court, 0);
  courtyardRoof(m, rect(shen.w / 2, quarter, -quarter), rear, 2);
  rearCourt(m, front(court[1], court[0]), 12.486);
  for (const y of [3.913, 7.281]) gallery(m, front(rear[1], rear[0]), 14.772, y);
  for (let i = 0; i < 4; i++) {
    const face = front(p[i], p[(i + 1) % 4]);
    const w = length(p[i], p[(i + 1) % 4]);
    if (i === 2) {
      threshold(m, face);
      gallery(m, face, 12.079, 7.286);
      for (const s of both) {
        const u = 5.476 * s;
        panel(m.wood, u, 5.994, .074, 1.217, 1.453, face);
        panel(m.iron, u, 5.994, .099, 1.006, 1.265, face);
        for (const dx of [-.275, 0, .275])
          panel(m.wood, u + dx, 5.994, .126, .052, 1.287, face);
      }
    } else if (i === 0) {
      for (const y of [3.913, 7.281]) gallery(m, face, w - 3.94, y);
    } else {
      gallery(m, front(court[(i + 1) % 4], court[i]), 4.951, 4.528);
      for (let j = -2; j <= 2; j++) for (const y of [2.011, 5.484, 8.997])
        panel(m.wood, j * 4.009, y, .079, 1.028, 1.508, face);
    }
    box(m.blue, 0, .277, .022, w + .099, .204, .221, face);
  }
}
