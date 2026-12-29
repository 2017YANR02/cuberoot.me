import { ShapeGeometry } from 'three';
import { block, front, length, offsetPoint, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Southeast return, Industrial Bank building, 167 Yincheng Road.
// https://www.openstreetmap.org/way/959022794
// https://www.blissoffice.com.cn/uploads/images/20190829/1567044129433906.jpg
// https://www.blissoffice.com.cn/uploads/images/20190829/1567044157328403.jpg
// https://www.sohu.com/a/354734935_670449
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214201/439104
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214201/439105
// The 21-storey building has a lower L-shaped return around the tower.
// Estimate eight levels for this part from its displaced roof edge, the
// tower's storey heights and the built area. Fin spacing, service rooms,
// placement of the secondary door and lights are also estimates.
const wing = 959022794;
const tower = 959022793;
const lobby = 6.2, pitch = 4.3, roof = lobby + 7 * pitch, bottom = -.428;

function plate(m: Members, f: Face, a: number, b: number, lo: number, hi: number, d = 0) {
  m.quad(f(a, lo, d), f(b, lo, d), f(b, hi, d), f(a, hi, d));
}

// Projecting folded silver blades. Their dark returns and short chamfer
// are visible from the approach along Yincheng Road.
function blade(f: Face, x: number, lo: number, hi: number, width: number, d: number,
  alloy: Members, shade: Members) {
  const a = x - width / 2, b = x + width / 2, r = d * .76;
  shade.quad(f(a, lo), f(a, lo, d), f(a, hi, d), f(a, hi));
  plate(alloy, f, a, b - .087, lo, hi, d);
  alloy.quad(f(b - .087, lo, d), f(b, lo, r), f(b, hi, r), f(b - .087, hi, d));
  shade.quad(f(b, lo, r), f(b, lo), f(b, hi), f(b, hi, r));
  for (const y of [lo, hi]) {
    const x0 = y === lo ? a : b, x1 = y === lo ? b : a;
    alloy.quad(f(x0, y), f(x1, y), f(x1, y, r), f(x0, y, r));
    alloy.quad(f(x0, y, r), f(x1, y, r), f(y === lo ? b - .087 : a, y, d), f(y === lo ? a : b - .087, y, d));
  }
}

export const bankAE03: ShanghaiSite = {
  key: 'bankAE03',
  ways: [wing],
  requires: [tower],
  build(lots, material) {
    const { g, outline, finish, group } = block('Industrial Bank southeast wing', [986, 968], lots, material);
    const p = outline(wing), adjacent = outline(tower);
    if (p.length !== 6 || adjacent.length !== 6 || [4, 5, 0].some((j, i) => length(p[j], adjacent[4 - i]) > .01))
      throw Error('Review Industrial Bank common wall');
    const side = (i: number) => front(p[i + 1], p[i]);
    const glass = (name: string, color: number, light: number) =>
      new Members(g, curtain(finish(name, color, .316, .22, light), 'laminate'));
    const m = {
      fins: new Members(g, finish('satin silver', 0xdfe2e2, .343, .349, .079)),
      zinc: new Members(g, finish('shadow returns', 0x637480, .413, .426, .031)),
      bands: new Members(g, finish('slab shadows', 0x233448, .33, .313, .019)),
      deck: new Members(g, finish('terrace pavers', 0x928d82, .034, .877)),
      bronze: new Members(g, exteriorFinish(finish('plant screens', 0x815c47, .31, .58), 'louvre')),
      blue: glass('sky glass', 0x607b90, .052),
      deep: glass('smoke glass', 0x3c576d, .023),
      lit: glass('office lights', 0x9eafba, .834),
      gold: glass('lobby lights', 0xccab7b, 1.149),
    };
    g.add(new ShapeGeometry(shanghaiShape({ points: p })).rotateX(-Math.PI / 2), m.deck.material, [0, roof, 0]);
    g.add(new ShapeGeometry(shanghaiShape({ points: p.map(([x, z]) => [x, -z]) })).rotateX(Math.PI / 2),
      m.zinc.material, [0, bottom, 0]);

    // The two re-entrant sides already have a wall in 959022793. No
    // duplicates or raised kerbs below its first exposed office band.
    const bays = [8, 28, 28, 14];
    for (const [i, count] of bays.entries()) {
      const f = side(i), span = length(p[i], p[i + 1]);
      const half = span / 2, w = (span - .88) / count;
      const start = -half + .44;
      for (const s of [-1, 1]) {
        const x = s * (half - .22);
        plate(m.zinc, f, x - .22, x + .22, bottom, roof);
        blade(f, x, .083, roof - .32, .312, .52, m.fins, m.bands);
      }
      // One unbroken glass unit per office bay, with solid spandrels
      // at the true floor lines. UVs index panes in the curtain shader.
      for (let j = 0; j < count; j++) {
        const a = start + j * w, b = a + w, u = 41 * i + j;
        const door = i === 1 && j >= 7 && j < 11;
        for (let level = 0; level < 8; level++) {
          const base = level ? lobby + (level - 1) * pitch : bottom;
          const head = level ? base + pitch : lobby;
          const sill = level ? base + .34 : door ? .09 : .41;
          const lintel = head - (level ? .85 : .62);
          const d = !level && door ? -.946 : 0;
          const pattern = Math.sin(.616 * j + i * 13.7 + level * 5.17) * 8471.29;
          const t = pattern - Math.floor(pattern);
          const occupied = (!level && door) || (t < .085 && level < 3);
          const pane = occupied ? m.gold : t < .253 ? m.lit : t > .651 ? m.blue : m.deep;
          plate(level ? m.zinc : m.deck, f, a, b, base, sill, d);
          pane.quad(f(b, sill, d), f(b, lintel, d), f(a, lintel, d), f(a, sill, d),
            u + 1, level, u, level + 1);
          plate(m.bands, f, a, b, lintel, head, d);
          if (!level && door) continue;
          if (!level || (level + j + 2 * i) % 4 === 0) {
            const y = sill + (level ? .767 : 3.14);
            sheetBar(f, a, b, y);
          }
        }
      }

      for (let j = 1; j < count; j++) {
        const x = start + j * w;
        const entrance = i === 1 && j >= 7 && j <= 11;
        const pier = j % 4 === 0;
        if (!entrance) blade(f, x, .086, lobby - .13, pier ? .49 : .216, pier ? .593 : .286, m.zinc, m.bands);
        // The darker lobby blades stop below a recessed transfer band.
        // A deeper silver blade marks every fourth office bay.
        blade(f, x, lobby + .119, roof - .32, pier ? .569 : .373, pier ? .62 : .498, m.fins, m.zinc);
      }
      panel(g, f, [span - .118, .279, .872], [0, lobby, .425], m.bands.material);
      panel(g, f, [span - .105, .198, .819], [0, roof - .245, .398], m.fins.material);

      if (i === 1) {
        const a = start + 7 * w, b = start + 11 * w;
        m.zinc.quad(f(a, bottom), f(a, bottom, -.946), f(a, lobby, -.946), f(a, lobby));
        m.zinc.quad(f(b, bottom, -.946), f(b, bottom), f(b, lobby), f(b, lobby, -.946));
        m.zinc.quad(f(a, lobby, -.946), f(b, lobby, -.946), f(b, lobby), f(a, lobby));
        const mid = (a + b) / 2;
        panel(g, f, [b - a + .61, .549, 1.813], [mid, -.179, -.055], m.deck.material);
        panel(g, f, [b - a + 2.48, .266, 4.19], [mid, 4.32, 1.184], m.zinc.material);
        panel(g, f, [b - a + 2.54, .096, .146], [mid, 4.302, 3.262], m.fins.material);
        for (let j = 0; j < 7; j++) {
          const x = mid + (j - 3) * 1.19;
          panel(g, f, [.084, .093, 3.846], [x, 4.151, 1.184], m.fins.material);
          panel(g, f, [.061, .059, 1.772], [x, 4.097, 1.165], m.gold.material);
        }
        for (let j = 0; j <= 4; j++) {
          const x = a + w * j;
          panel(g, f, [.152, 5.58, .287], [x, 2.844, -.846], m.zinc.material);
          if (j < 4) {
            panel(g, f, [.061, 1.09, .102], [x + w * .85, 1.4, -.905], m.fins.material);
            panel(g, f, [w, .08, .122], [x + .5 * w, 2.93, -.896], m.zinc.material);
          }
        }
        for (const x of [a - .54, b + .54]) {
          panel(g, f, [.193, 4.73, .205], [x, 1.932, 2.61], m.fins.material);
          panel(g, f, [.62, .593, .62], [x, -.16, 2.61], m.deck.material);
        }
      }
    }

    function sheetBar(f: Face, a: number, b: number, y: number) {
      m.zinc.quad(f(a, y), f(b, y), f(b, y + .081, .072), f(a, y + .081, .072));
    }

    // A single coping follows the four street faces and stops short
    // of both tower joints. Miter its corners to avoid overlapping caps.
    const rim = p.slice(0, 5);
    const coping = (a: number, b: number, y: number, h: number, mat: Members) => {
      const run = (d: number) => rim.map((_, i) => offsetPoint(rim, i, d));
      g.extrude({ points: [...run(a), ...run(b).reverse()] }, roof + y, h, mat.material);
    };
    coping(-.004, -.264, -.013, .946, m.zinc);
    coping(.067, -.33, .917, .083, m.fins);

    // The aerial shows a narrow return of paving above the south lobby,
    // four square wells and a larger screened services yard to the east.
    const box = (mat: Members, x: number, z: number, w: number, d: number, y: number, h: number) =>
      g.box([w, h, d], [x, roof + y + h / 2, z], mat.material);
    for (const x of [-16.56, -10.31, 9.76, 16.01]) {
      box(m.zinc, x, 14.02, 3.48, 3.65, -.019, .64);
      box(m.deep, x, 14.02, 3.147, 3.31, .59, .16);
      for (let j = -1; j <= 1; j++) box(m.fins, x + j * .792, 14.02, .074, 3.32, .721, .087);
    }
    box(m.zinc, 12.63, -9.88, 15.64, 24.22, -.023, .242);
    for (const x of [4.94, 20.32]) box(m.bronze, x, -9.88, .423, 24.23, .18, 2.277);
    for (const z of [-21.89, 2.126]) box(m.bronze, 12.63, z, 15.04, .316, .18, 2.24);
    for (const x of [4.94, 20.32]) {
      box(m.fins, x, -9.88, .527, 24.32, 2.412, .152);
      for (let j = 0; j < 9; j++) box(m.zinc, x, -21.73 + 2.954 * j, .516, .145, .174, 2.332);
    }
    box(m.deck, 12.41, -15.98, 11.13, 7.727, .179, 2.862);
    box(m.fins, 12.41, -15.98, 11.5, 8.13, 3.027, .22);
    box(m.zinc, 12.41, -15.98, 10.82, 7.61, 3.22, .132);
    for (const x of [9.24, 15.63]) {
      box(m.bronze, x, -12.11, 3.3, .211, .38, 1.864);
      for (const z of [-8.37, -4.62, -.814]) {
        box(m.zinc, x, z, 4.49, 3.27, .19, 1.49);
        box(m.fins, x, z, 4.66, 3.36, 1.66, .16);
        box(m.bands, x, z, 4.25, 3.01, 1.79, .12);
        for (let k = -3; k <= 3; k++) box(m.zinc, x, z + .41 * k, 4.35, .092, 1.881, .087);
      }
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
