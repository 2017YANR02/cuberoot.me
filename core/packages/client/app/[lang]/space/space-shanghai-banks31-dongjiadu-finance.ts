import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import {
  between, block, front, length, localFace, planPoint, sides, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// T1, the church and the guildhall have independent hosts. For the remaining
// ten buildings see design/space/references/banks31-dongjiadu.md.
const grade = .215;
const signs = [-1, 1] as const;
function office(name: string, anchor: Point, lots: Lot, material: MaterialFactory) {
  const site = block('Greenland Bund Centre ' + name, anchor, lots, material);
  const { g, finish } = site;
  const paint = (m: Material) => new Members(g, m);
  const m = {
    blue: paint(curtain(finish('Blue glass', 0x526e83, .39, .164, .001), 'bluecap')),
    inset: paint(curtain(finish('Return glass', 0x334c60, .36, .161, .001), 'laminate')),
    foyer: paint(curtain(finish('Foyer', 0x597783, .27, .19, .001), 'entrance')),
    frame: paint(finish('Graphite', 0x27333e, .42, .33, .078)),
    blade: paint(exteriorFinish(finish('Folded fins', 0x8d99a1, .36, .367, .075), 'aluminium')),
    cap: paint(finish('Pale edges', 0xd3d4cf, .48, .29, .134)),
    bronze: paint(exteriorFinish(finish('Bronze', 0xab8053, .49, .32, .238), 'bronze')),
    granite: paint(exteriorFinish(finish('Stone base', 0xaaa59b, .067, .52, .15), 'ashlar')),
    plant: paint(exteriorFinish(finish('Ventilation', 0x45525c, .41, .43, .037), 'louvre')),
    lamp: paint(finish('Porch lights', 0xffeed1, .07, .38, 1.59)),
    wash: paint(outlineLight(finish('Edge light', 0xffc77c, .04, .45, 1.54))),
  };
  m.wash.material.opacity = .66;
  const slab = (p: Plan, y: number, h: number, mat = m.blade) => g.extrude({ points: p }, y - h, h, mat.material);
  const complete = () => {
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  };
  return { ...site, m, slab, complete };
}
type Office = ReturnType<typeof office>;

function axis(a: Point, b: Point, [x, z]: Point): Face {
  return localFace(x, z, Math.atan2(b[1] - a[1], b[0] - a[0]));
}

// Return the side panels into the dark glass instead of a flat painted line.
function fin(m: Office['m'], f: Face, u: number, lo: number, hi: number, w: number, d: number, bright: boolean) {
  const l = u - w / 2, r = u + w / 2;
  m.blade.quad(f(l, lo), f(l, lo, d), f(l, hi, d), f(l, hi));
  m.blade.quad(f(r, lo, d), f(r, lo), f(r, hi), f(r, hi, d));
  sheet(bright ? m.cap : m.blade, f, lo, hi, l, r, d);
  if (bright) sheet(m.wash, f, lo, hi, l, l + w * .31, d + .024);
}

function porch(m: Office['m'], f: Face, wide: boolean) {
  const w = wide ? 13.6 : 9.8, d = wide ? 3.45 : 2.42;
  box(m.granite, 0, -.031, d / 2, w + .65, .732, d + .25, f);
  box(m.bronze, 0, 4.78, d / 2, w, .31, d + .15, f);
  box(m.frame, 0, 4.99, d / 2, w - .17, .136, d - .12, f);
  for (const side of signs) {
    const u = side * (w / 2 - .8);
    box(m.bronze, u, 2.49, d - .65, .27, 4.36, .47, f);
    m.bronze.strut(f(u, 4.93, d - .48), f(u, 6.45), .071, 6);
    box(m.lamp, 0, 4.606, d * (.51 + side * .31), w - 1.3, .065, .081, f);
    for (const x of [side * 1.19, side * 3.78]) {
      sheet(m.inset, f, .34, 3.8, x - 1.18, x + 1.18, .095, 0, 0, 2, 1);
      for (const edge of signs) {
        box(m.bronze, x + edge * .126, 1.65, .21, .039, 1.04, .105, f);
        box(m.bronze, x + edge * 1.16, 2.08, .14, .076, 3.48, .16, f);
      }
      panel(m.frame, x, 2.05, .119, .05, 3.45, f);
    }
  }
  box(m.bronze, 0, 3.91, .127, 10, .24, .27, f);
  panel(m.lamp, 0, 3.9, .28, 8.7, .049, f);
}

function podium(k: Office, p: Plan, h: number, entry: number, tower: boolean) {
  const { slab, m } = k;
  slab(p, grade, .59, m.granite);
  sides(p, (a, b, i, w) => {
    const f = front(a, b), n = Math.max(1, Math.round(w / 3.2));
    sheet(m.foyer, f, grade, h - .245, -w / 2, w / 2, 0, i * 42, 0, i * 42 + n * 2, h > 10 ? 3 : 2);
    for (let j = 0; j < n; j++) {
      const u = (j / n - .5) * (w - .4);
      if (i !== entry || Math.abs(u) > (tower ? 6.88 : 5.2))
        fin(m, f, u, grade, h, j ? .138 : .37, j ? .235 : .41, !j);
    }
    if (i === entry) porch(m, f, tower);
    panel(m.frame, 0, 4.18, .068, w, .147, f);
    box(m.blade, 0, h - .55, .048, w, .84, .48, f);
    panel(m.wash, 0, h - .884, .298, w, .119, f);
  });
  slab(p, h, .245, m.cap);
}

// A dark louvred lantern behind the silver parapet, with fan wells visible
// from above. Keep the service roofs lower than the published height.
function equipment(m: Office['m'], f: Face, roof: number, w: number, d: number, height: number, open: boolean) {
  box(m.plant, 0, roof + height / 2, 0, w, height, d, f);
  box(m.blade, 0, roof + height - .113, 0, w + .21, .19, d + .21, f);
  box(m.frame, 0, roof + height, 0, w - .7, .138, d - .7, f);
  if (!open) {
    for (let i = -3; i <= 3; i++)
      box(m.blade, w * i / 8, roof + height + .101, 0, .09, .109, d - .74, f);
    return;
  }
  for (const x of [-.3, 0, .3]) {
    for (const side of signs) {
      const u = w * x, z = side * d * .22, y = roof + height + .61;
      box(m.plant, u, y - .27, z, w * .247, .53, d * .36, f);
      const r = Math.min(w * .104, d * .134);
      const ring = Array.from({ length: 12 }, (_, i) => {
        const a = Math.PI * i / 6;
        return f(u + r * Math.cos(a), y, z + r * Math.sin(a));
      });
      for (let i = 0; i < 12; i++) m.frame.triangle(f(u, y, z), ring[(i + 1) % 12], ring[i]);
      for (const a of [0, 2.094, 4.189])
        m.blade.triangle(f(u, y + .04, z), f(u + .93 * r * Math.cos(a + .49), y + .04, z + .93 * r * Math.sin(a + .49)),
          f(u + .93 * r * Math.cos(a), y + .04, z + .93 * r * Math.sin(a)));
    }
  }
}

function landingPad(m: Office['m'], f: Face, roof: number) {
  // Published 655 m². The perimeter access lane belongs outside the square.
  const w = Math.sqrt(655), y = roof + 3.14;
  box(m.plant, 0, roof + 1.47, 0, w - 2.7, 2.94, w - 2.7, f);
  box(m.blade, 0, y - .15, 0, w, .3, w, f);
  const p = (i: number, r: number) => f(r * Math.cos(i * Math.PI / 24), y + .035, r * Math.sin(i * Math.PI / 24));
  for (let i = 0; i < 48; i++) m.cap.quad(p(i, 10.7), p(i + 1, 10.7), p(i + 1, 11.26), p(i, 11.26));
  for (const u of [-4, 4]) top(m.cap, u - .87, u + .87, -6, 6, y + .04, f);
  top(m.cap, -3.13, 3.13, -.86, .86, y + .04, f);
  for (const side of signs)
    for (let j = -2; j <= 2; j++)
      box(m.lamp, j * 5.8, y + .07, side * 12.4, .24, .16, .24, f);
}

function towerPlate(k: Office, p: Plan, bottom: number, rows: number, pitch: number, floor: number, zone: number) {
  const { m } = k, end = bottom + rows * pitch;
  sides(p, (a, b, i, w) => {
    const f = front(a, b), inset = w < 8.3;
    const n = Math.max(1, Math.round(w / (zone === 2 ? 1.53 : 3.05)));
    const panes = zone === 2 ? n : n * 2;
    sheet(inset ? m.inset : m.blue, f, bottom, end - .223, -w / 2, w / 2, 0,
      i * 41, floor, i * 41 + panes, floor + rows);
    for (let j = 1; j < rows; j++)
      panel(m.frame, 0, bottom + j * pitch, .049, w, j % 5 ? .13 : .22, f);
    for (let j = 0; j <= n; j++) {
      const edge = j === 0 || j === n;
      const bright = !inset && (zone === 0 || edge || (zone === 1 && w > 26));
      fin(m, f, (j / n - .5) * (w - .51), bottom, end, edge ? .448 : zone === 2 ? .172 : .397,
        edge ? .595 : zone === 2 ? .292 : .49, bright);
    }
    box(m.cap, 0, end - .245, .18, w, .49, .94, f);
    panel(m.wash, 0, end - .14, .668, w, .123, f);
  });
  k.slab(p, end, .223);
  return end;
}

type Tier = [rows: number, perimeter: Plan];
type Tower = {
  no: 2 | 3 | 4; way: number; anchor: Point; roof: number; lobby: number; pitch: number;
  entrance: number; tiers: Tier[];
};
const rectangle = (x: number, z: number): Plan => [[-x, -z], [x, -z], [x, z], [-x, z]];

// Local metres in each tower's own bearing. The east and north offsets of
// T2 continue into the shop podium. T3 narrows from ~2,570 to ~1,870 m².
const towers: Tower[] = [
  {
    no: 2, way: 1286965537, anchor: [7.15, 3956.06], roof: 150, lobby: 10.45, pitch: 4.5, entrance: 8,
    tiers: [
      [10, [[-22, -14], [-7, -14], [-7, -21], [21, -21], [21, -14.9], [25, -14.9], [25, 6], [21, 6], [21, 23], [-22, 23]]],
      [10, [[-20, -13.9], [-6, -13.9], [-6, -19.5], [20, -19.5], [20, 7], [18.8, 7], [18.8, 21], [-20, 21]]],
      [8, [[-18.5, -13.8], [18.5, -13.8], [18.5, 20], [-18.5, 20]]],
    ],
  },
  {
    no: 3, way: 1286965528, anchor: [-86.1, 4147.2], roof: 240, lobby: 14.35, pitch: 4.5, entrance: 1,
    tiers: [
      [14, [[-27, -24.8], [9, -24.8], [9, -22], [27, -22], [27, 24.8], [-9, 24.8], [-9, 22], [-27, 22]]],
      [18, [[-24.3, -24.5], [9, -24.5], [9, -22], [24.3, -22], [24.3, 10], [21.8, 10], [21.8, 21.95], [-24.3, 21.95]]],
      [15, rectangle(21.6, 21.6)],
    ],
  },
  {
    no: 4, way: 1286965527, anchor: [11.73, 4176.31], roof: 150, lobby: 10.6, pitch: 4.5, entrance: 0,
    tiers: [
      [9, [[-24, -22.5], [8, -22.5], [8, -24], [27, -24], [27, 22.5], [-11, 22.5], [-11, 24], [-24, 24]]],
      [10, [[-23, -22.5], [22.5, -22.5], [22.5, -9], [25.5, -9], [25.5, 22.5], [-23, 22.5]]],
      [9, rectangle(21.8, 21)],
    ],
  },
];

function crown(k: Office, font: Font, p: Plan, no: Tower['no'], start: number, roof: number) {
  const { m } = k;
  const w = length(p[0], p[1]), d = length(p[1], p[2]);
  const f = axis(p[0], p[1], between(p[0], p[2], .5));
  const deck = roof - 4.4;
  sides(p, (a, b, i, span) => {
    const e = front(a, b), n = Math.round(span / 1.5);
    sheet(m.plant, e, start, deck - .3, -span / 2, span / 2, 0);
    for (let j = 0; j <= n; j++) {
      const u = (j / n - .5) * (span - .38);
      fin(m, e, u, start, deck, .164, .312, j % 3 === 0);
      m.blade.strut(e(u, deck, .11), e(u, roof - .23, .11), .135, 4, .318);
    }
    box(m.cap, 0, roof - .175, .03, span, .35, .68, e);
    panel(m.wash, 0, roof - .247, .385, span, .13, e);
    if (no === 2 && (i === 0 || i === 1))
      printSign(k.g, e, font, '上海银行', [0, roof - 3.4, 1.07], 18.7, 3.67, m.lamp.material);
  });
  k.slab(p, deck, .3, m.granite);
  if (no === 3) landingPad(m, f, deck);
  else equipment(m, f, deck, w * .67, d * .66, 2.83, true);
}

function towerSite(t: Tower): ShanghaiSite {
  return {
    key: 'dongjiaduT' + t.no,
    ways: [t.way],
    build(lots, material, font) {
      const k = office('Tower ' + t.no, t.anchor, lots, material);
      const p = k.outline(t.way), f = axis(p[0], p[1], [0, 0]);
      if (t.no === 3) {
        // The OSM southwest corner is only 1.44 m from Xifu Road.
        // Move lobby glazing and curb together to clear the 6 m roadway.
        p[0] = between(p[0], p[1], .81 / length(p[0], p[1]));
        p[3] = between(p[3], p[2], 2.43 / length(p[3], p[2]));
      }
      podium(k, p, t.lobby, t.entrance, true);
      let floor = t.no === 3 ? 3 : 2, y = t.lobby;
      t.tiers.forEach(([rows, plan], i) => {
        const ring = plan.map(([x, z]) => planPoint(f, x, z));
        y = towerPlate(k, ring, y, rows, t.pitch, floor, i);
        floor += rows;
        if (i === t.tiers.length - 1) crown(k, font, ring, t.no, y, t.roof);
      });
      return k.complete();
    },
  };
}

// The HQ facades alternate a broad silver portal and dark recessed sides.
// The B2 and A1 name bands project above the portal. Other roofs are open.
type HQ = [way: number, roof: number, floors: number, door: number, returnEdge: number, sign?: string];
const north: HQ[] = [
  [858839019, 77, 14, 3, 2, '中国人保'],
  [858839020, 55, 9, 1, 3],
];
const south: HQ[] = [
  [858839011, 55, 9, 1, 1],
  [858839009, 100, 19, 3, 0, '海通证券'],
  [858839010, 64, 11, 0, 1],
  [858839008, 55, 9, 0, 3],
  [858839007, 49, 8, 0, 2],
];

function offices(key: string, name: string, anchor: Point, buildings: HQ[]): ShanghaiSite {
  return {
    key, ways: buildings.map(([way]) => way),
    build(lots, material, font) {
      const k = office(name, anchor, lots, material);
      const { m } = k;
      for (const [way, roof, floors, entry, plain, sign] of buildings) {
        const p = k.outline(way);
        const w = length(p[0], p[1]), d = length(p[1], p[2]);
        const f = axis(p[0], p[1], between(p[0], p[2], .5));
        const lobby = sign ? 8.45 : 7.9, roofDeck = roof - (sign ? 11.25 : 4.51);
        podium(k, p, lobby, entry, false);
        sides(p, (a, b, i, span) => {
          const e = front(a, b), n = Math.round(span / (i === plain ? 1.52 : 3.04));
          const rows = floors - (sign ? 2 : 1);
          const panes = i === plain ? n : n * 2;
          sheet(i === plain ? m.blue : m.inset, e, lobby, roofDeck - .27, -span / 2, span / 2, 0,
            i * 41, 2, i * 41 + panes, 2 + rows);
          for (let j = 1; j < rows; j++) {
            const belt = i !== plain && j % 3 === 0;
            panel(m.frame, 0, lobby + j * (roofDeck - lobby) / rows, belt ? .691 : .04, span, belt ? .493 : .152, e);
          }
          const lip = i === plain ? .219 : .839;
          for (let j = 0; j <= n; j++) {
            const edge = !j || j === n;
            fin(m, e, (j / n - .5) * (span - lip), lobby, roofDeck, edge ? lip : lip * .68,
              i === plain ? .239 : .642, i !== plain);
          }
          box(m.cap, 0, roofDeck - .34, .21, span, .73, 1.019, e);
          panel(m.wash, 0, roofDeck - .103, .746, span, .164, e);
          if (sign) {
            sheet(m.plant, e, roofDeck, roof - .74, -span / 2, span / 2, 0);
            box(m.cap, 0, roof - .23, .12, span, .46, .68, e);
            for (let j = 1; j <= n; j++)
              fin(m, e, ((j - .5) / n - .5) * span, roofDeck, roof - .47, .114, .169, false);
            if (i === 1) {
              box(m.frame, 0, roof - 3.46, .297, 20.5, 4.36, .281, e);
              printSign(k.g, e, font, sign, [0, roof - 3.46, .915], 19.4, 3.58, m.lamp.material);
            }
          }
        });
        const y = sign ? roof - .47 : roofDeck;
        k.slab(p, y, .27, m.granite);
        if (sign) {
          box(m.frame, 0, y + .093, 0, .844 * w, .22, .848 * d, f);
          for (let j = -2; j <= 2; j++)
            box(m.blade, 0, y + .245, d * j * .14, w * .834, .097, .103, f);
        } else {
          const fans = way === 858839011 || way === 858839008;
          equipment(m, f, y, w * .728, d * .701, fans ? 3.85 : 4.35, fans);
        }
      }
      return k.complete();
    },
  };
}

export const financeSites: ShanghaiSite[] = [
  ...towers.map(towerSite),
  offices('dongjiaduNorthHQ', 'North HQ', [168, 3965], north),
  offices('dongjiaduSouthHQ', 'South HQ', [152, 4255], south),
];
