import { between, block, front, length, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Unnamed building on the river side of Yaolong Road, south of no. 16.
// https://www.openstreetmap.org/way/700036317
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107158/219519
// FE Horizon's east and south panoramas show a dark continuous roof, paired
// narrow south windows and a high glazed band over the entrance on the east.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/39465919/imgs/mobile_r.jpg
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// The north elevation, height, door details and fit-out are approximations.
const way = 700036317;
const grade = .21;
const roof = 15.45;

export const bankG10: ShanghaiSite = {
  key: 'bankG10',
  ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Houtan Yaolong Road long hall', [-3301, 8520], lots, material);
    const ring = outline(way);
    const [spur, bend, ne, se, sw, notch, end] = ring;
    const m = {
      wall: new Members(g, exteriorFinish(finish('Lime render', 0xe0ded4, .025, .8, .039), 'dash')),
      coping: new Members(g, finish('Galvanised trim', 0xa4acaa, .48, .37)),
      steel: new Members(g, finish('Sash and grille', 0x26343a, .43, .4)),
      deck: new Members(g, finish('Charcoal roof', 0x353b43, .21, .76)),
      plinth: new Members(g, exteriorFinish(finish('Stone apron', 0x96958b, .023, .74), 'terrace')),
      glass: new Members(g, regentGlass(finish('Blue glass', 0x7dabb8, .27, .22, .002))),
      shade: new Members(g, finish('Deep window return', 0x304958, .09, .67, .018)),
      shadeLit: new Members(g, finish('Drawn blinds', 0xb3aa91, .075, .75, .38)),
      light: new Members(g, finish('Inside lamps', 0xffdfac, .09, .44, 1.53)),
    };
    // The dark backing sits behind the glass. Carry the jambs all the way
    // back so looking along the wall never exposes a gap into the shell.
    function sheet(f: Face, a: number, b: number, low: number, high: number, d: number, mat: Members) {
      mat.quad(f(a, high, d), f(a, low, d), f(b, low, d), f(b, high, d), a, high, b, low);
    }
    function beam(f: Face, x: number, h: number, d: number, w: number, t: number, depth: number, mat: Members) {
      panel(g, f, [w, t, depth], [x, h, d], mat.material);
    }
    function reveal(f: Face, left: number, right: number, low: number, high: number, seed: number, rows: number) {
      const depth = right - left < 1.5 ? .63 : rows === 1 ? 1.82 : 1.31;
      const tall = high - low;
      const w = right - left;
      const u = (left + right) / 2;
      m.shade.quad(f(left, high), f(left, low), f(left, low, -depth), f(left, high, -depth));
      m.shade.quad(f(right, high, -depth), f(right, low, -depth), f(right, low), f(right, high));
      m.plinth.quad(f(left, low, -depth), f(left, low), f(right, low), f(right, low, -depth));
      m.shade.quad(f(left, high), f(left, high, -depth), f(right, high, -depth), f(right, high));
      sheet(f, left, right, low, high, -.193, m.glass);
      sheet(f, left, right, low, high, -depth, m.shade);
      for (const x of [left + .047, right - .047]) {
        m.steel.strut(f(x, low, -.163), f(x, high, -.163), .091);
      }
      for (const y of [low + .05, high - .05]) {
        m.steel.strut(f(left, y, -.163), f(right, y, -.163), .095);
      }
      if (low > 1) beam(f, u, low - .052, -.062, w + .21, .105, .335, m.coping);
      const cols = Math.ceil(w / 1.48);
      for (let i = 1; i < cols; i++) {
        const x = left + w * i / cols;
        m.steel.strut(f(x, low, -.144), f(x, high, -.144), .066);
      }
      for (let row = 0; row < rows; row++) {
        const y = low + row * tall / rows;
        const top = low + (row + 1) * tall / rows;
        if (row > 0) {
          beam(f, u, y, -.155, w, .157, .125, m.steel);
          beam(f, u, y, -(depth + .25) / 2, w, .12, depth - .25, m.shade);
        }
        m.steel.strut(f(left, top - .58, -.155), f(right, top - .58, -.155), .052);
        const state = (seed * 19 + row * 3 + 7) % 13;
        if (state < 5) {
          sheet(f, left + .035, right - .035, y + .09, top - .15, .07 - depth, m.shadeLit);
          sheet(f, left + w * .17, right - w * .14, top - .39, top - .295, .27 - depth, m.light);
        }
        if (state % 3 === 1) {
          const hem = top - (.24 + state * .043) * (top - y);
          sheet(f, left + .032, right - .032, hem, top - .12, -.36, m.coping);
          m.steel.strut(f(left + .032, hem, -.36), f(right - .032, hem, -.36), .039);
        } else if (state < 6) {
          sheet(f, left + w * .14, right - w * .24, y + .12, y + .72, -.67 * depth, m.deck);
        }
      }
    }

    type Bay = [centre: number, width: number, sill: number, lintel: number, lights: number];
    const south = front(se, sw), east = front(ne, se), west = front(sw, notch);
    // Each group of openings has a dedicated wall strip, including the deep
    // shadow at the change of direction in the original northern survey.
    function elevation(i: number, windows: Bay[]) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const f = front(a, b);
      const w = length(a, b);
      let x = -w / 2;
      windows.forEach(([u, width, low, high, rows], k) => {
        const left = u - width / 2, right = u + width / 2;
        sheet(f, x, left, grade, roof - .18, 0, m.wall);
        if (low > grade) sheet(f, left, right, grade, low, 0, m.wall);
        sheet(f, left, right, high, roof - .18, 0, m.wall);
        reveal(f, left, right, low, high, i * 29 + k, rows);
        x = right;
      });
      sheet(f, x, w / 2, grade, roof - .18, 0, m.wall);
      beam(f, 0, roof - .36, .022, w, .113, .105, m.coping);
      beam(f, 0, roof - .65, .013, w, .034, .056, m.plinth);
      beam(f, 0, grade - .085, .013, w, .17, .096, m.steel);
    }
    g.extrude({ points: ring }, -.62, grade + .62, m.plinth.material);
    const pairs: Bay[] = [];
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 5.79 + 2.25;
      for (const offset of [-.98, .98]) pairs.push([x + offset, .985, 1.32, 11.77, 3]);
    }
    elevation(3, pairs);
    elevation(2, Array.from({ length: 10 }, (_, i) => [(i - 4.5) * 2.91, 2.68, 7.28, 12.94, 2]));
    elevation(4, [[-8, 2.44, 1.4, 10.9, 3], [-3.82, 2, 1.4, 10.9, 3], [2.58, 7.14, grade, 8.66, 2], [8.11, 1.38, 1.4, 10.9, 3]]);
    elevation(5, [[0, 3.1, 3.8, 10.9, 2]]);
    elevation(6, [[-2.95, 2.31, grade, 3.22, 1], [1.75, 4.13, 4.25, 11.67, 2]]);
    elevation(0, Array.from({ length: 5 }, (_, i) => [(i - 2) * 5.73, 3.69, 5.29, 11.59, 2]));
    elevation(1, Array.from({ length: 9 }, (_, i) => [(i - 4) * 5.88, 3.47, 5.29, 11.59, 2]));

    // The projecting east lobby has its own low dark roof, set below the
    // line of blue clerestories. Keep the shallow return visible at both ends.
    function lobby(f: Face, u: number, width: number, depth: number) {
      const left = u - width / 2, right = u + width / 2;
      const eave = 4.14, overhang = depth + 1.19;
      const entrance: Face = (x, y, d = 0) => f(u + x, y, depth + d);
      beam(f, u, -.1, depth / 2 + .99, width + 1.16, .63, depth + 1.96, m.plinth);
      beam(f, u, eave, overhang / 2, width + 1, .29, overhang + .08, m.deck);
      beam(f, u, eave - .135, overhang + .043, width + .99, .067, .073, m.coping);
      for (const side of [-1, 1]) {
        beam(f, u + side * (width / 2 - .15), 2.11, depth / 2, .3, 3.8, depth, m.wall);
        beam(f, u + side * (width / 2 - .65), 2.12, depth + .76, .19, 3.84, .19, m.steel);
        const handle = u + side * .14;
        m.coping.strut(f(handle, 1.04, depth + .052), f(handle, 1.81, depth + .052), .043, 6);
        for (const y of [1.09, 1.76]) {
          m.coping.strut(f(handle, y, depth + .052), f(handle, y, depth - .18), .032);
        }
      }
      reveal(entrance, -width / 2 + .3, width / 2 - .3, .215, eave - .13, 15, 1);
      for (let i = 0; i <= 3; i++) {
        const x = left + .7 + (right - left - 1.4) * i / 3;
        beam(f, x, eave - .156, depth + .54, .44, .032, .13, m.light);
      }
      for (let step = 0; step < 3; step++) {
        const h = .57 - step * .145;
        beam(f, u, h / 2 - .51, depth + 2.17 + .34 * step, width + 1.16, h, .34, m.plinth);
        beam(f, u, h - .52, depth + 2.322 + .34 * step, width + 1.15, .027, .06, m.coping);
      }
    }
    lobby(east, 3.2, 13.4, 3.73);
    // The service court is on the other side of the dog-leg. Two posts
    // carry the canopy with a short diagonal backstay on each return.
    beam(west, 2.58, -.064, 1.94, 9.28, .55, 3.88, m.plinth);
    beam(west, 2.58, 4.61, 1.81, 9.13, .23, 3.74, m.deck);
    for (const x of [-1.35, 6.51]) {
      beam(west, x, 2.34, 3.18, .22, 4.36, .22, m.coping);
      m.steel.strut(west(x, 3.21, 3.18), west(x, 4.53, 1.72), .104);
      beam(west, x, 4.4, 1.8, .12, .2, 3.59, m.steel);
    }
    for (let i = 0; i < 8; i++) {
      beam(west, 2.58, 4.47, .28 + i * .43, 7.64, .071, .087, i === 4 ? m.light : m.coping);
    }

    // The long, dark, almost uninterrupted roof reads from across the
    // river. Two small cowls line up on the western third in the aerial.
    g.extrude({ points: ring }, roof - .18, .18, m.deck.material);
    const cap = ring.map(([x, z]): [number, number, number] => [x, roof + .18, z]);
    m.deck.chain(cap, .395, 4, true);
    m.coping.chain(cap.map(([x, h, z]) => [x, h + .214, z]), .434, 4, true, .056);
    const span = length(sw, se);
    const station = ([x, z]: [number, number]) =>
      ((x - sw[0]) * (se[0] - sw[0]) + (z - sw[1]) * (se[1] - sw[1])) / span;
    const breakAt = station(bend);
    for (let j = 1; j < 55; j++) {
      const x = j / 55;
      const p = between(sw, se, x);
      const s = x * span;
      const q = s < breakAt ? between(spur, bend, (s - station(spur)) / (breakAt - station(spur)))
        : between(bend, ne, (s - breakAt) / (station(ne) - breakAt));
      m.deck.strut([p[0], roof + .024, p[1]], [q[0], roof + .024, q[1]], .053);
    }
    for (const o of [-27.5, -9.32]) {
      const u = -15.26;
      beam(south, u, roof + .155, o, 2.19, .33, 1.09, m.plinth);
      beam(south, u, roof + .592, o, 1.78, .57, .87, m.steel);
      for (let i = 0; i < 5; i++) {
        beam(south, u, roof + .38 + .096 * i, o, 1.83, .034, .96, m.coping);
      }
      beam(south, u, roof + .926, o, 2.02, .112, 1.12, m.coping);
    }
    // Drains land in the strips between paired slit windows. The western
    // return has a vented screen on the same axis as the parking entrance.
    for (const pipe of [-35.21, -20.91, -3.54, 13.83, 31.2]) {
      m.coping.chain([south(pipe, roof - .28, -.023), south(pipe, roof - .51, .13),
        south(pipe, .64, .13), south(pipe, .42, .33)], .121, 6);
      for (let i = 0; i < 5; i++) {
        beam(south, pipe, 1.12 + i * 3.16, .097, .185, .046, .209, m.steel);
      }
    }
    // A narrow paved maintenance strip and grated gullies catch the
    // downpipes. These remain below the bottom row of paired lights.
    beam(south, 0, -.252, .741, span, .39, 1.48, m.plinth);
    beam(south, 0, -.072, 1.487, span, .125, .117, m.coping);
    for (const u of [-35.21, -20.91, -3.54, 13.83, 31.2]) {
      beam(south, u, -.048, .374, .831, .034, .534, m.steel);
      for (let j = -4; j <= 4; j++) {
        beam(south, u + .086 * j, -.028, .374, .029, .025, .496, m.coping);
      }
    }
    for (let j = 0; j < 6; j++) {
      const u = (j - 2.5) * 11.58 + 2.25;
      beam(south, u, 3.33, .078, .236, .4, .194, m.steel);
      beam(south, u, 3.13, .089, .161, .037, .132, m.light);
    }
    const vent = front(end, spur);
    beam(vent, 1.75, 2.15, .039, 4.24, 1.58, .111, m.steel);
    for (let j = 0; j < 12; j++) {
      beam(vent, 1.75, 1.481 + .124 * j, .123, 4.16, .043, .116, m.coping);
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
