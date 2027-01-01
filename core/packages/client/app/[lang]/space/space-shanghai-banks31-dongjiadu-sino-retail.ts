import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  canopy, entranceDepth, lowerRoof, mallRoof, plaza, retailBays, shopBase, southBays, station, stationCanopy, stationRoof,
} from './space-shanghai-banks31-dongjiadu-sino-plaza-plan';
import { cornice, lantern, lowWindow, pier, type Paint, type Site } from './space-shanghai-banks31-dongjiadu-sino-stone';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { inscription } from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { front, sides, type Face, type Plan } from './space-shanghai-block';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// South-west view at the November 2021 opening. The upper windows sit
// between pairs of stone piers. Some span the two-storey poster slots.
// https://img3.winshang.com/Upload/member/header/2021/11/27/132824913291655979.jpg
function awning(m: Paint, f: Face, w: number, main: boolean, y = shopBase + .537) {
  const d = main ? entranceDepth : canopy;
  box(m.bronze, 0, y, d * .491, w, .194, d, f);
  box(m.gold, 0, y - .057, d, w + .067, .064, .132, f);
  box(m.dark, 0, y + .14, d * .492, w + .116, .138, d + .124, f);
  for (const s of both) {
    const x = s * (w / 2 - .449);
    m.bronze.strut(f(x, y + 1.394, .151), f(x, y + .163, d * .921), .079, 6);
    box(m.base, x, y + 1.331, .113, .187, .286, .22, f);
    box(m.lamp, x, y - .117, d * .611, .129, .046, d * .554, f);
  }
  if (!main) return;
  for (let i = -2; i <= 2; i++) box(m.light, i * .744, y - .153, 1.499, .078, .152, d - .183, f);
}

function entrance(m: Paint, f: Face, w: number, main: boolean) {
  const r = w / 2 - .527, y = shopBase;
  sheet(m.shop, f, plaza, y - .12, -r, r, .114, 0, 0, 4, 1);
  for (const s of both) {
    box(m.bronze, s * r, (plaza + y) / 2, .153, .133, y - plaza, .324, f);
    for (const x of [.055, 1.068])
      box(m.bronze, s * x, (plaza + y) / 2, .139, .071, y - plaza, .213, f);
    box(m.gold, s * .146, plaza + 1.587, .342, .046, .863, .053, f);
    for (const v of [1.232, 1.943])
      box(m.gold, s * .146, plaza + v, .264, .051, .058, .176, f);
    panel(m.bronze, s * (r + 1.141) / 2, plaza + 1.21, .181, r - 1.231, .035, f);
  }
  box(m.bronze, 0, y - .527, .169, r * 2, .088, .319, f);
  box(m.dark, 0, y + .117, .144, w - .946, .631, .343, f);
  box(m.gold, 0, y + .398, .268, w - .876, .069, .149, f);
  if (main) top(m.slate, -r, r, .141, 1.329, plaza + .024, f);
}

// The shop names come from the tenant list. Positions within each
// storefront are approximate, without copying any photographic artwork.
function cafe(k: Site, m: Paint, f: Face, font: Font, name: string, span: number, main: boolean) {
  const y = shopBase + .486, d = main ? entranceDepth : canopy;
  const w = Math.min(span - 1.829, name.length * .511);
  box(m.dark, 0, y, d + .119, w + .547, .619, .189, f);
  box(m.gold, 0, y - .308, d + .136, w + .637, .037, .217, f);
  inscription(k, f, font, name, [0, y, d + .233], w, .386, m.lamp);
}

function poster(k: Site, m: Paint, f: Face, font: Font, w: number, j: number, paper: Members) {
  const h = 7.142, y = lowerRoof - 9.036;
  box(m.dark, 0, y, .164, w, h, .413, f);
  panel(paper, 0, y, .381, w - .271, h - .275, f);
  for (const s of both) {
    panel(m.gold, s * (w / 2 - .192), y, .392, .041, h - .421, f);
    panel(m.gold, 0, y + s * (h / 2 - .207), .392, w - .347, .041, f);
    box(m.lamp, s * w * .284, y - h / 2 + .053, .394, .391, .053, .067, f);
  }
  const mid = y - .519, kind = j % 3;
  if (kind === 2) {
    for (let n = 0; n < 7; n++) {
      const x = (n - 3) * w * .091;
      const d = Math.abs(3 - n);
      const size = 3.6 - d * .691;
      panel(n % 2 ? m.slate : m.gold, x, mid - .24 * d, .418, w * .068, size, f);
      for (const s of both)
        panel(m.light, x + s * w * .023, mid + .044 - .24 * d, .423, .019, size - .118, f);
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * i / 12;
      const p = (r: number, b: number) => f(w * r * Math.cos(b), mid + 1.278 * w * r * Math.sin(b), .419);
      const radius = kind ? .347 : .329 - i % 2 * .05;
      const mat = i % 2 ? m.gold : m.light;
      mat.quad(p(.076, a), p(radius, a + .032), p(radius, a + .216), p(.076, a + .253));
    }
  }
  inscription(k, f, font, ['930', 'KAWA', 'PLAZA'][kind], [0, y + 2.378, .414], w * .691, .629, m.light);
}

function upperWindow(m: Paint, f: Face, w: number, y: number, n: number) {
  const h = 2.818;
  sheet(m.shop, f, y, y + h, -w / 2, w / 2, .068, 0, 0, n, 1);
  for (const s of both) {
    jamb(m.slate, f, s * w / 2, y - .048, y + h + .048, .117, .174);
    panel(m.base, 0, y + h * (.5 + .5 * s), .193, w + .224, .193, f);
  }
  panel(m.bronze, 0, y + h * .749, .117, w, .06, f);
  for (let j = 1; j < n; j++) panel(m.bronze, w * (j / n - .5), y + h / 2, .113, .071, h, f);
}

function belt(k: Site, m: Paint, f: Face, font: Font, n: number, side: number) {
  const y = mallRoof - .047;
  const span = n > 6 ? 16.957 : 13.812;
  box(m.base, 0, y, .219, span, 1.783, .906, f);
  box(m.light, 0, y + .817, .237, span + .662, .247, 1.311, f);
  box(m.slate, 0, y - .822, .283, span + .523, .231, 1.262, f);
  for (const s of both) box(m.sand, s * (span / 2 - .271), y, .47, .434, 1.579, .791, f);
  if (side === 2) {
    for (const [name, x, w] of [['THE', -4.71, 2.46], ['ONE', -1.495, 2.59], ['PLAZA', 3.069, 4.237]] as const)
      inscription(k, f, font, name, [x, y, .731], w, .887, m.lamp);
  } else {
    inscription(k, f, font, '外滩壹号汇', [0, y, .737], 8.779, 1.073, m.lamp, '外滩');
  }
}

export function retail(k: Site, m: Paint, font: Font, outline: Plan, north: boolean) {
  const roof = north ? lowerRoof : mallRoof;
  const ink = north ? m.dark : new Members(k.g, k.finish('Teal display', 0x39636a, .047, .618, .35));
  const wine = north ? m.base : new Members(k.g, k.finish('Red display', 0x964233, .057, .709, .31));
  if (north) k.g.extrude({ points: outline }, -.413, roof + .413, m.sand.material);
  else {
    k.g.extrude({ points: station(outline).shape }, -.413, stationRoof + .413, m.sand.material);
    k.g.extrude({ points: outline }, stationRoof, roof - stationRoof, m.sand.material);
  }
  k.g.extrude({ points: outline }, roof, .165, m.slate.material);
  sides(outline, (a, b, i, w) => {
    const f = front(a, b), street = i === 2 || (!north && i === 1);
    const court = i === 0, n = retailBays(w, north);
    const south = !north && i === 1;
    const edge = (j: number) => ((south ? southBays[j] : j / n) - .5) * w;
    const head = plaza + 4.984;
    const height = lowerRoof - head;
    for (let j = 0; j <= n; j++) {
      const x = edge(j);
      const heavy = j % 4 === 1 || j === n || j === 0;
      const width = heavy ? 1.174 : .831;
      pier(m, f, x, plaza - .231, head - .147, width, heavy ? .632 : .461, true);
      if (street && j > 0 && j < n) lantern(m, f, x, plaza + 2.267, heavy ? .671 : .488, true);
      pier(m, f, x, head, roof - .184, width + .122, heavy ? .493 : .342, false);
      if (j === n) continue;
      const g = turn(f, (edge(j) + edge(j + 1)) / 2, 0, 0);
      const step = edge(j + 1) - edge(j);
      const main = j === Math.floor(n / 2);
      if (south && j === 3) {
        awning(m, g, step - .211, true, stationCanopy);
      } else if (court && !main) {
        lowWindow(m, g, step - 1.945, plaza + .742, 2.836, 3);
      } else {
        entrance(m, g, step, main);
        if (main || (street && j % 2 === 0)) awning(m, g, step - .245, main);
        if (main || (street && !north && n > 5 && (j === 2 || j === n - 3))) {
          const name = north ? 'ONE' : i === 1 ? 'MANNER' : main ? 'PLAZA' : j === 2 ? '930' : 'KAWA';
          cafe(k, m, g, font, name, step, main);
        }
      }
      if (street && j % 5 >= 1 && j % 5 <= 3) {
        poster(k, m, g, font, step - 1.593, j, [wine, ink, m.dark][j % 3]);
      } else {
        for (let t = 0; t < 2; t++) {
          const y = head + t * height / 3 + .819;
          for (const s of both) upperWindow(m, turn(g, s * step * .185, 0, 0), step * .237, y, 1);
        }
      }
      for (const h of north ? [lowerRoof] : [lowerRoof, mallRoof]) {
        const y = h - 3.624;
        upperWindow(m, g, step - 2.288, y, court ? 3 : 2);
        box(m.bronze, 0, h - .414, .233, step - .564, .214, .364, g);
      }
    }
    cornice(m, f, w, head, street, .536);
    cornice(m, f, w, lowerRoof, false, .498);
    if (!north) cornice(m, f, w, mallRoof, false, .588);
    if (!north && street) belt(k, m, f, font, n, i);
    box(m.base, 0, roof + .497, -.157, w, 1.069, .308, f);
    box(m.light, 0, roof + 1.074, -.163, w + .071, .117, .463, f);
  });
  if (!north) { ink.flush(); wine.flush(); }
}
