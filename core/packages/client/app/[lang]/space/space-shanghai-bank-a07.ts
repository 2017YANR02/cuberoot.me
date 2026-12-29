import { ExtrudeGeometry, Shape, Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, front, length, localFace, offsetPoint, onFace, panel, removeCollinearCaps,
  wordmark, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Shanghai General Hospital, Hongkou, outpatient building 5. Keep the
// thirteen changes of direction, including the diagonal facing Wujin Road.
// https://www.openstreetmap.org/way/177597473
// 30.6 m and 14,422 m² in the municipal statement, rather than the 12 m
// default in the footprint file.
// https://www.shanghai.gov.cn/cmsres/3a/3a97a8b770e049bc9a356c9670baa0ee/094a3923e9f35c86b39988c4de361fde.pdf#page=26
// The renovated pale stone piers, three-part composition, dark frames and
// bilingual entrance follow the designers' project and exterior photographs.
// https://www.designverse.com.cn/article/space/452818
// https://www.archina.com/index.php?a=show&g=works&id=158227&m=index
// The floor split, service elevations, lobby depth and roof plant are
// estimates. A seven-level envelope allows for the documented atrium.
const way = 177597473;
const anchor: [number, number] = [-1412, -178];
const entry = 11, deck = 28.18, base = 4.82, head = 24.12;
const pair = [-1, 1] as const;

function workshop(lots: Lot, factory: MaterialFactory) {
  const { g, outline, finish, group } = block('Shanghai General Hospital outpatient 5', anchor, lots, factory);
  const ring = outline(way);
  if (ring.length !== 13 || Math.abs(length(ring[11], ring[12]) - 37.41) > .1)
    throw Error('Check Wujin Road outpatient entrance survey');
  const chain = [ring[12], ...ring, ring[0]];
  const roof = ring.map((_, i) => offsetPoint(chain, i + 1, -.26));
  const colour = (name: string, value: number, metal: number, roughness: number, light = 0) =>
    new Members(g, finish(name, value, metal, roughness, light));
  const m = {
    stone: colour('Ivory stone piers', 0xe6e3da, .035, .79, .014),
    reveal: colour('Limestone returns', 0xbebdb5, .07, .69),
    granite: colour('Honed grey plinth', 0x787b7b, .08, .71),
    bronze: colour('Anthracite frames', 0x292f34, .39, .33),
    glass: colour('Cool glazing', 0x475f70, .32, .206, .045),
    window: colour('Shaded rooms', 0x829596, .23, .269, .14),
    occupied: colour('Warm interior glass', 0xb6ac94, .14, .36, .75),
    lamp: colour('Recessed lobby lights', 0xffe6bc, .05, .34, 1.65),
    mint: colour('Mint atrium panels', 0x94bdb1, .09, .45, .26),
  };
  function edge(i: number) {
    const j = (i + 1) % ring.length;
    const w = length(ring[i], ring[j]), f = front(ring[j], ring[i]);
    // The survey is clockwise. Keep square window sections, but miter the
    // continuous courses where they turn the corners of the two wings.
    const course = (mat: Members, y: number, d: number, top: number, out = d) => {
      const joint = (k: number, h: number, r: number): ReturnType<Face> => {
        // Tuck the north cornice behind the campus access lane.
        const [x, z] = offsetPoint(chain, k + 1, k === 9 || k === 10 ? Math.min(.11, r) : r);
        return [x, h, z];
      };
      mat.quad(joint(i, y, d), joint(j, y, d), joint(j, top, out), joint(i, top, out));
    };
    return { f, w, course };
  }
  const complete = () => {
    for (const member of Object.values(m)) member.flush();
    return group();
  };
  return { m, edge, ring, roof, g, complete };
}
type Shop = ReturnType<typeof workshop>;

function plane(mat: Members, f: Face, a: number, b: number, low: number, high: number, d: number, out = d) {
  mat.quad(f(a, low, d), f(b, low, d), f(b, high, out), f(a, high, out));
}

// A folded U section with no redundant hidden back face. Positive depth
// projects toward the street. Negative depth makes an actual jamb.
function fold(mat: Members, f: Face, a: number, b: number, low: number, high: number, root: number, out: number) {
  mat.quad(f(a, low, root), f(a, low, out), f(a, high, out), f(a, high, root));
  plane(mat, f, a, b, low, high, out);
  mat.quad(f(b, low, out), f(b, low, root), f(b, high, root), f(b, high, out));
}

function windowBay(m: Shop['m'], f: Face, a: number, b: number, low: number, high: number,
  row: number, index: number, street: boolean) {
  const depth = row === 0 ? -.425 : street ? -.347 : -.24;
  const transom = high - (row ? .52 : .78);
  const lower = (index * index * 3 + row * 23 + row * index + row * row + 7) % 17;
  const glass = lower < 3 ? m.occupied : lower < 7 ? m.window : m.glass;
  const jamb = row === 0 ? m.granite : m.reveal;
  const left = a + .064, right = b - .064;
  jamb.quad(f(a, low, 0), f(a, low, depth), f(a, high, depth), f(a, high, 0));
  jamb.quad(f(b, low, depth), f(b, low, 0), f(b, high, 0), f(b, high, depth));
  plane(jamb, f, a, b, low, low, 0, depth);
  plane(jamb, f, a, b, high, high, depth, 0);
  plane(m.bronze, f, a, left, low, high, depth);
  plane(m.bronze, f, right, b, low, high, depth);
  plane(glass, f, left, right, low, transom, depth);
  plane(m.bronze, f, left, right, transom, transom + .081, depth);
  plane(lower === 2 ? m.occupied : m.glass, f, left, right, transom + .081, high, depth);
  const count = street || row === 0 ? 3 : 2;
  for (let k = 1; k < count; k++) {
    const x = a + (b - a) * k / count;
    fold(m.bronze, f, x - .033, x + .033, low, high, depth, depth + .074);
  }
  if (street && row > 0 && lower < 9) {
    const h = high - .145 - lower * .079;
    plane(m.reveal, f, left, right, h, high, depth + .014);
    plane(m.bronze, f, left, right, h, h, depth + .014, depth);
  }
}

function elevations({ m, edge }: Shop, index: number) {
  const { f, w, course } = edge(index);
  const street = index === entry || index === 8 || index === 12;
  const n = [3, 1, 2, 5, 2, 8, 2, 1, 11, 2, 1, 9, 4][index];
  const pitch = w / n, pier = street ? .875 : .768;
  // The enclosed link from building 7 is owned by bankA03. The second
  // bay of edge 5 follows its oblique end at world X -1398.
  const inner = (k: number) => -w / 2 + (index === 5 && k === 1 ? 2.665 : k * pitch);
  const field = (k: number) => {
    const a = inner(k) + pier / 2 + (k === 0 ? .22 : 0);
    const b = inner(k + 1) - pier / 2 - (k === n - 1 ? .22 : 0);
    return [a, b] as const;
  };
  const portal = index === entry;
  // The entrance consumes three bays. Upper pier centres still land on its
  // returns, leaving two uninterrupted side colonnades.
  const bounds = (k: number) => k === n ? w / 2 : field(k)[0];
  for (let k = 0; k <= n; k++) {
    const a = k ? field(k - 1)[1] : -w / 2, b = bounds(k);
    if (!portal || k < 4 || k > 5) {
      plane(m.granite, f, a, b, .125, .735, 0);
      plane(m.stone, f, a, b, .735, 4.31, 0);
    }
    plane(m.stone, f, a, b, base, head, 0);
    plane(m.stone, f, a, b, 24.59, 27.78, 0);
    if (k > 0 && k < n && street) {
      const u = inner(k);
      fold(m.stone, f, u - .28, u + .28, base, head, 0, .214);
      plane(m.reveal, f, u - .28, u + .28, base, base, 0, .214);
    }
    if (k === n) continue;
    const [l, r] = field(k);
    const seed = index * 11 + k;
    if (!portal || k < 3 || k > 5) {
      plane(m.granite, f, l, r, .125, .735, 0);
      windowBay(m, f, l, r, .735, 4.075, 0, seed, street);
      plane(m.stone, f, l, r, 4.075, 4.31, 0);
    }
    const bridge = index === 5 && k === 1;
    if (bridge) {
      plane(m.granite, f, l, r, base, 5.37, 0);
      plane(m.bronze, f, l, r, 5.37, 13.96, 0);
      plane(m.stone, f, l, r, 13.96, 14.18, 0);
      windowBay(m, f, l, r, 14.18, 15.787, 3, seed, false);
      plane(m.stone, f, l, r, 15.787, 16.4, 0);
    }
    for (let row = bridge ? 4 : 1; row <= 5; row++) {
      const y = base + (head - base) * (row - 1) / 5;
      const top = base + (head - base) * row / 5;
      if (portal) {
        // Fold the sill out from the deep window reveal. The drip has
        // its own underside, visible on approach through the court.
        plane(m.reveal, f, l, r, y, y + .423, 0);
        plane(m.granite, f, l, r, y + .423, y + .457, 0, .105);
        plane(m.stone, f, l, r, y + .457, y + .539, .105);
        plane(m.reveal, f, l, r, y + .539, y + .552, .105, 0);
        m.reveal.quad(f(l, y + .423), f(l, y + .457, .105), f(l, y + .539, .105), f(l, y + .552));
        m.reveal.quad(f(r, y + .552), f(r, y + .539, .105), f(r, y + .457, .105), f(r, y + .423));
      } else plane(m.reveal, f, l, r, y, y + .552, 0);
      windowBay(m, f, l, r, y + .552, top - .613, row, seed, street);
      plane(m.stone, f, l, r, top - .613, top, 0);
    }
    plane(m.stone, f, l, r, 24.59, 25.12, 0);
    windowBay(m, f, l, r, 25.12, 27.39, 6, seed, street);
    plane(m.reveal, f, l, r, 27.39, 27.78, 0);
  }
  course(m.reveal, 4.31, 0, 4.31, .285);
  course(m.stone, 4.31, .285, 4.68);
  course(m.bronze, 4.68, .285, 4.755);
  course(m.stone, 4.755, .285, base, 0);
  course(m.reveal, head, 0, head, .271);
  course(m.stone, head, .271, 24.465);
  course(m.bronze, 24.465, .271, 24.535);
  course(m.reveal, 24.535, .271, 24.59, 0);
  course(m.stone, 27.78, 0, 27.91, .41);
  course(m.bronze, 27.91, .41, 27.99);
  course(m.stone, 27.99, .41, 28.48);
  course(m.reveal, 28.48, .41, 28.48, -.26);
  course(m.granite, 28.48, -.26, deck);
}

// The shared Latin sign font does not contain 门诊. Use planar outlines of
// their strokes, extruded off the entrance fascia in the same reading order.
function nameplate({ g, m }: Shop, f: Face, font: Font) {
  const strokes: Plan[] = [
    [[.09,.93],[.17,.99],[.32,.81],[.24,.75]],
    [[.042,.734],[.147,.734],[.147,.043],[.042,.043]],
    [[.355,.93],[.951,.93],[.951,.113],[.91,.051],[.728,.051],[.69,.154],
      [.835,.154],[.835,.828],[.355,.828]],
    [[1.241,.932],[1.323,.991],[1.477,.818],[1.395,.753]],
    [[1.156,.656],[1.408,.656],[1.408,.249],[1.538,.364],[1.588,.273],
      [1.354,.067],[1.278,.149],[1.301,.191],[1.301,.557],[1.156,.557]],
    [[1.746,.996],[1.857,.971],[1.823,.922],[1.899,.819],[2.119,.662],
      [2.055,.568],[1.838,.733],[1.761,.835],[1.634,.677],[1.506,.566],
      [1.443,.646],[1.596,.788]],
    [[1.784,.695],[1.86,.634],[1.728,.52],[1.582,.442],[1.529,.527],[1.672,.602]],
    [[1.916,.562],[1.992,.498],[1.817,.342],[1.644,.248],[1.587,.329],[1.766,.431]],
    [[2.048,.398],[2.129,.341],[1.973,.177],[1.789,.083],[1.598,.024],
      [1.545,.119],[1.746,.172],[1.911,.259]],
  ];
  for (const path of strokes) {
    const shape = new Shape(path.map(([x, y]) => new Vector2(-3.19 + x * .862, 3.222 + y * .862)));
    const geo = new ExtrudeGeometry(shape, { bevelEnabled: false, depth: .067 }).translate(0, 0, .456);
    removeCollinearCaps(geo);
    onFace(g, f, geo, m.lamp.material);
  }
  wordmark(g, f, font, 'OUTPATIENT', [1.087, 3.635, .455], 4.435, .505, m.lamp.material,
    { depth: .063, spacing: .036, weight: 0, curveSegments: 2 });
}

function entrance(shop: Shop, font: Font) {
  const { m, g, edge } = shop;
  const { f, w } = edge(entry);
  const half = w / 6 - .875 / 2;
  const box = (mat: Members, x: number, y: number, d: number, width: number, h: number, depth: number) =>
    panel(g, f, [width, h, depth], [x, y, d], mat.material);
  // Covered entrance on the diagonal. Maintain open sight lines into the
  // reception alcove between the two stacks of sliding glass doors.
  const back = -5.84;
  plane(m.mint, f, -half, half, .12, 4.31, back);
  plane(m.reveal, f, -half, half, 4.302, 4.31, back, 0);
  for (const s of pair) {
    const x = half * s;
    m.granite.quad(f(x, .12, s === -1 ? 0 : back), f(x, .12, s === -1 ? back : 0),
      f(x, 4.31, s === -1 ? back : 0), f(x, 4.31, s === -1 ? 0 : back));
    box(m.stone, x - s * .225, 2.206, .058, .47, 4.188, .693);
    box(m.granite, x - s * .215, .364, .069, .523, .494, .731);
    box(m.bronze, 3.411 * s, 1.58, -.844, 4.205, 2.934, .159);
    for (let k = 0; k < 3; k++) {
      const u = s * (2.025 + k * 1.385);
      box(k === 1 ? m.window : m.glass, u, 1.566, -.766, 1.31, 2.756, .056);
      box(m.reveal, u, 1.149, -.737, 1.305, .061, .014);
    }
    box(m.reveal, s * 1.434, 1.194, -.676, .056, .634, .053);
    for (const y of [.899, 1.491])
      box(m.bronze, s * 1.434, y, -.704, .044, .036, .095);
    box(m.bronze, .788 * s, 1.163, -4.477, .074, .226, .072);
    box(m.granite, .788 * s, 1.386, -4.453, .533, .325, .084);
    box(m.bronze, .788 * s, 1.398, -4.408, .484, .267, .026);
    box(m.stone, 3.783 * s, 2.15, -5.642, .443, 4.098, .53);
    box(m.lamp, 2.99 * s, 4.285, -3.179, .181, .072, 4.136);
    for (let j = 0; j < 3; j++) {
      const x = s * (1.484 + j * .573);
      box(m.window, x, 2.116, -5.787, .49, 1.435, .148);
      box(m.lamp, x, 2.738, -5.711, .374, .048, .027);
    }
  }
  box(m.bronze, 0, 3.642, -.281, 2 * half - .163, 1.215, 1.501);
  box(m.reveal, 0, 4.236, .483, 2 * half + .461, .186, 1.677);
  box(m.lamp, 0, 4.155, 1.195, 2 * half - .735, .053, .064);
  box(m.stone, 0, .557, -4.438, 4.166, .882, .804);
  box(m.granite, 0, 1.023, -4.45, 4.305, .079, .918);
  box(m.lamp, 0, .901, -4.032, 3.821, .047, .033);
  box(m.mint, 0, .526, -4.024, 3.541, .488, .053);
  nameplate(shop, f, font);

  // The outer threshold falls to the campus paving level. The front lip
  // and triangular cheeks carry the flags below the visible ground.
  const span = half + .826, apron = 3.54;
  plane(m.granite, f, -span, span, -.407, .031, apron);
  plane(m.reveal, f, -span, span, .031, .125, apron, 0);
  for (const s of pair) {
    const x = s * span, a = s > 0 ? apron : 0, b = apron - a;
    m.granite.quad(f(x, -.407, a), f(x, -.407, b), f(x, b ? .031 : .125, b), f(x, a ? .031 : .125, a));
  }
  for (const x of [-5, -2.5, 0, 2.5, 5]) {
    plane(m.granite, f, x - .017, x + .017, .036, .13, apron, 0);
    plane(m.granite, f, x - .017, x + .017, .031, .036, apron);
  }
}

function rooftop({ g, m }: Shop) {
  const at = localFace(0, 0, -.444);
  const box = (mat: Members, x: number, y: number, z: number, width: number, h: number, depth: number) =>
    panel(g, at, [width, h, depth], [x, y, z], mat.material);
  // Set the plant behind the wing, leaving the atrium clear.
  box(m.reveal, 15.41, 29.263, 5.506, 10.81, 2.209, 7.928);
  box(m.granite, 15.41, 30.453, 5.506, 11.172, .294, 8.225);
  for (const s of pair) {
    for (let i = 0; i < 3; i++) {
      const x = 15.41 + (i - 1) * 3.169;
      box(m.bronze, x, 29.283, 5.506 + s * 3.967, 2.763, 1.322, .127);
      for (let k = 0; k < 6; k++)
        box(m.granite, x, 28.774 + k * .204, 5.506 + s * 4.058, 2.689, .071, .115);
    }
  }
  // Lantern ribs follow the sloping sides of the shallow atrium cap.
  box(m.reveal, -2, 28.364, 2, 13.87, .404, 8.53);
  for (const s of pair) {
    const z = 2 + s * 4.14;
    const a = s > 0 ? 2 : z, b = s > 0 ? z : 2;
    const y = (v: number) => v === 2 ? 29.694 : 28.55;
    m.glass.quad(at(-8.823, y(a), a), at(-8.823, y(b), b), at(4.823, y(b), b), at(4.823, y(a), a));
    const u = -2 + s * 6.823;
    m.window.triangle(at(u, 28.55, 4 - z), at(u, 29.694, 2), at(u, 28.55, z));
    for (let i = -5; i <= 5; i++)
      m.bronze.strut(at(-2 + i * 1.36, 28.55, z), at(-2 + i * 1.36, 29.675, 2 + s * .069), .076);
  }
  box(m.granite, -2, 29.704, 2, 13.721, .112, .212);
}

export const bankA07: ShanghaiSite = {
  key: 'bankA07',
  ways: [way],
  build(lots, material, font) {
    const shop = workshop(lots, material);
    const { g, ring, roof, m } = shop;
    g.extrude({ points: ring }, -.439, .564, m.granite.material);
    g.extrude({ points: roof }, deck - .218, .218, m.granite.material);
    ring.forEach((_, i) => elevations(shop, i));
    entrance(shop, font);
    rooftop(shop);
    return shop.complete();
  },
};
