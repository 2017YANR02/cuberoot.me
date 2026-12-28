import { CylinderGeometry, ExtrudeGeometry } from 'three';
import { between, block, front, length, offsetPoint, panel, planPoint, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yuanhong Building, 609 Haimen Road. OSM way 1193997330 gives the
// three arms and 30 storeys. The September 2025 Knews footage at 0:11,
// 0:18 and 0:25 shows the clipped bays, refaced portico and east lettering.
// https://www.kankanews.com/detail/GWw3PY7vG2J
// Earlier north elevation and yard: https://sh.centanet.com/xiaoqu/xq-pesswwwoss/
// The bay widths, condenser positions and plant enclosure are estimates.
const yuanhong = 1193997330;
const base = 9.36, floors = 28, rise = 3, eaves = base + floors * rise;
const pair = [-1, 1];

// Trace both inscriptions in the same local stroke coordinates. The
// district font has no 远 or 虹. Each stroke has a relieved front and two
// returns into the wall or the support rail above the canopy.
const letters: Plan[][] = [
  [
    [[.6,1],[2,2.4]], [[.3,4.2],[2.1,4.2],[2.1,8]],
    [[.45,9.1],[2.1,7.9],[4.3,8.95],[9.6,9.05]],
    [[3.7,1.2],[8.9,1.2]], [[2.9,3.65],[9.5,3.65]],
    [[5.1,3.65],[4.78,6],[3.3,7.63]], [[7.1,3.65],[7.1,7.1],[7.6,7.47],[9.05,7.47],[9.32,6.32]],
  ],
  [
    [[.65,6.11],[.65,2.52],[4.21,2.52],[4.21,5.66],[.65,5.66]],
    [[2.5,.42],[2.5,8.27]], [[.14,8.85],[4.43,7.83]], [[3.7,6.78],[4.66,9.09]],
    [[4.91,1.7],[9.31,1.7]], [[7.17,1.7],[7.17,8.74]], [[4.9,8.74],[9.83,8.74]],
  ],
  [
    [[.48,3.75],[9.54,3.75]], [[5,.24],[4.82,3.85],[4.1,5.93],[2.97,7.38],[.4,9.24]],
    [[5.1,3.75],[6.14,6.01],[7.44,7.72],[9.54,9.19]],
  ],
  [
    [[9.58,.85],[1.52,.85],[1.51,5.61],[1.13,7.68],[.38,9.22]],
    [[2.7,2.12],[9.29,2.12]], [[5.8,2.11],[5.26,3.23]],
    [[3.26,6.06],[3.26,3.14],[8.42,3.14],[8.42,6.06],[3.26,6.06]],
    [[3.26,4.11],[8.43,4.11]], [[3.26,5.08],[8.43,5.08]],
    [[4.96,6.02],[3.72,7.2],[2.55,7.8]],
    [[3.92,6.96],[8.18,6.96],[6.98,8.08],[5.38,8.82],[2.24,9.42]],
    [[4.16,7.15],[5.7,8.37],[7.42,9.01],[9.6,9.42]],
  ],
];

function inscription(gold: Members, f: Face, x: number, y: number, z: number, size: number, vertical: boolean) {
  for (const [i, glyph] of letters.entries()) {
    const dx = x + (vertical ? 0 : (i - 1.5) * 1.64 * size);
    const dy = y - (vertical ? (i - 1.5) * 6 : 0);
    for (const [j, stroke] of glyph.entries()) {
      const half = i === 3 ? .311 : .424;
      const back = z - .018, face = z + size * (.07 + j * .0018);
      const edge = (k: number, side: number, d: number) => {
        const [u, v] = offsetPoint(stroke, k, side * half);
        return f(dx + size * (u - 5) * .1, dy + size * (5 - v) * .1, d);
      };
      for (let k = 1; k < stroke.length; k++) {
        const a = edge(k - 1, -1, face), b = edge(k - 1, 1, face);
        const c = edge(k, 1, face), d = edge(k, -1, face);
        gold.quad(a, b, c, d);
        gold.quad(edge(k - 1, 1, back), edge(k, 1, back), c, b);
        gold.quad(edge(k, -1, back), edge(k - 1, -1, back), a, d);
        if (k === 1) gold.quad(edge(0, -1, back), edge(0, 1, back), b, a);
        if (k === stroke.length - 1) gold.quad(edge(k, 1, back), edge(k, -1, back), d, c);
      }
    }
  }
}

export const bankB10: ShanghaiSite = {
  key: 'bankB10', ways: [yuanhong],
  build(lots, material) {
    const lot = lots.get('way/' + yuanhong)!;
    const { g, finish, outline, group } = block('Yuanhong Building', between(lot.points[2], lot.points[7], .5), lots, material);
    const p = outline(yuanhong);
    const edge = (i: number, j = (i + 1) % p.length) => front(p[j], p[i]);
    const span = (i: number, j = (i + 1) % p.length) => length(p[i], p[j]);
    const stone = new Members(g, finish('warm tile', 0xded7cc, .037, .74, .059));
    const grey = new Members(g, finish('grey stone cladding', 0x978e8d, .066, .63, .065));
    const slate = new Members(g, finish('anodised mullions', 0x45464b, .39, .43, .04));
    const dark = new Members(g, finish('sheltered glazing', 0x24333b, .22, .24, .019));
    const glass = new Members(g, finish('blue glass', 0x526977, .42, .23, .048));
    const sky = new Members(g, finish('pale curtains', 0x8ea1a3, .27, .32, .075));
    const room = new Members(g, finish('occupied rooms', 0xffce93, .066, .31, 1.64));
    const enamel = new Members(g, finish('condenser enamel', 0xc0beb8, .23, .54, .068));
    const gold = new Members(g, finish('gilt characters', 0xf3bd62, .56, .28, .72));
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    const pane = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number) => {
      const a = x - w / 2, b = x + w / 2, lo = y - h / 2, hi = y + h / 2;
      m.quad(f(a, lo, z), f(b, lo, z), f(b, hi, z), f(a, hi, z));
    };
    // Only the face and the two jambs of these channels are exposed.
    const channel = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) => {
      const a = x - w / 2, b = x + w / 2, lo = y - h / 2, hi = y + h / 2;
      pane(m, f, x, y, z, w, h);
      m.quad(f(a, lo, z - d), f(a, lo, z), f(a, hi, z), f(a, hi, z - d));
      m.quad(f(b, lo, z), f(b, lo, z - d), f(b, hi, z - d), f(b, hi, z));
    };
    const random = (a: number, b: number) => {
      const n = Math.sin(31.134 * a + 127.164 * b + 1.841) * 4277.53;
      return n - Math.floor(n);
    };
    const window = (i: number, j: number) => {
      const n = random(i, j);
      return n < .129 ? room : n < .32 ? sky : n < .61 ? dark : glass;
    };
    // A pale casing set into the wall and a contrasting front grille.
    // Keep the invisible back open. The side returns intersect the tile.
    function condenser(f: Face, x: number, y: number, z: number, r: number) {
      const w = .392 + r * .093, h = .265 + r * .072;
      const left = x - w, right = x + w, bottom = y - h, top = y + h;
      const d = z + .354 + r * .068;
      const a = f(left, bottom, d), b = f(right, bottom, d), c = f(right, top, d), e = f(left, top, d);
      const A = f(left, bottom, z - .04), B = f(right, bottom, z - .04);
      const C = f(right, top, z - .04), E = f(left, top, z - .04);
      enamel.quad(A, a, e, E);
      enamel.quad(b, B, C, c);
      enamel.quad(e, c, C, E);
      slate.quad(A, B, b, a);
      enamel.quad(a, b, c, e);
      pane(grey, f, x - .087, y, d + .018, h * 1.54, h * 1.54);
    }

    // Leave the two separate retail footprints in the inner angles to
    // their owners. The basement closes below the city's -1 m ground.
    const podium = p.map((v, i) => offsetPoint([p[(i + p.length - 1) % p.length], v, p[(i + 1) % p.length]], 1, -.042));
    g.extrude({ points: podium }, -.415, base + .415, grey.material);
    const shell: Plan = [];
    // Sharp shoulders around the runs of enclosed polygonal balconies.
    // The outer fold follows the survey edge. The valleys are recessed.
    for (const [i, j, count] of [[0,2,6],[2,4,6],[4,5,5],[5,7,6],[7,9,6]]) {
      const f = edge(i, j), w = span(i, j);
      const margin = i === 4 ? .96 : 1.13, pitch = (w - 2 * margin) / count;
      shell.push(p[i], planPoint(f, margin - w / 2 - .22, -.71));
      for (let k = 0; k < count; k++) {
        const x = (k + .5 - count / 2) * pitch;
        const half = pitch * .383;
        const fold: Plan = [[x - pitch / 2, -.71], [x - half, 0], [x + half, 0]];
        for (const [u, d] of fold) shell.push(planPoint(f, u, d));
        fold.push([x + pitch / 2, -.71]);
        // Continuous central casement and shoulders support the wraparound glass.
        for (const dx of [-half, 0, half])
          channel(dx ? enamel : slate, f, x + dx, (base + eaves) / 2, .067, .071, eaves - base, .172);
        const seed = i * 13 + k;
        for (let n = 0; n < floors; n++) {
          const y = base + n * rise;
          if (!n && ((i === 0 && k > 0) || (i === 2 && k < 5) || (i === 5 && k > 1) || (i === 7 && k < 4))) continue;
          const light = window(seed, n);
          const line = (t: number, h: number) => f(fold[t][0], y + h, fold[t][1] + .032);
          for (let t = 0; t < 3; t++) {
            const m = t === 1 || light === room ? light : dark;
            m.quad(line(t, 1.036), line(t + 1, 1.036), line(t + 1, 2.654), line(t, 2.654));
          }
          const r = random(seed + 37, n);
          if (r < .356) condenser(f, x + (n % 3 ? 1 : -1) * half * .57, y + .623, 0, r * 2.7);
        }
      }
      shell.push(planPoint(f, w / 2 - margin, -.71), planPoint(f, w / 2 - margin + .22, -.71));
    }
    shell.push(...p.slice(9));
    // Collinear valleys of successive bays can leave zero-area roof triangles.
    const tower = new ExtrudeGeometry(shanghaiShape({ points: shell }), { depth: eaves - base + .049, bevelEnabled: false });
    removeCollinearCaps(tower);
    g.add(tower.rotateX(-Math.PI / 2), stone.material, [0, base - .049, 0]);

    // Haimen Road. The inner ribbon windows turn into the central
    // galleries. The projecting service shafts step out on either side.
    for (const i of [10, 12]) {
      const f = edge(i), w = span(i), s = i === 10 ? 1 : -1;
      const u = (d: number) => s * (w / 2 - d);
      box(stone, f, u(14.63), (base + eaves) / 2, .494, 6.411, eaves - base + .632, 1.071);
      for (const x of [11.49,17.77]) box(grey, f, u(x), (base + eaves) / 2, 1.022, .104, eaves - base, .095);
      for (const [d, size, out] of [[3, 4.78, 0], [8.531, 4.618, 0], [13.449, 1.025, 1.0295],
        [15.767, 1.027, 1.0295], [w - 3.361, 1.311, 0], [w - 1.23, 1.283, 0]]) {
        const x = u(d);
        for (let n = 0; n < floors; n++) {
          const y = base + n * rise;
          pane(window(Math.round(d * 11) + i, n), f, x, y + 1.801, out + .032, size, 1.453);
          if (d > 18 && random(i + d, n) < .243) condenser(f, x, y + .674, 0, .41);
        }
        if (size > 3) for (const dx of [-1.24, 0, 1.24])
          channel(slate, f, x + dx, (eaves + base) / 2, .059, .071, eaves - base, .078);
      }
    }
    for (const i of [9, 13]) {
      const f = edge(i);
      for (const x of [.392, 2.467]) {
        for (let n = 0; n < floors; n++) {
          const y = base + n * rise;
          pane(window(i * x, n), f, x, y + 1.771, .034, 1.379, 1.658);
          if (random(x + 57, n + i) < .262) condenser(f, x, y + .56, 0, .32);
        }
      }
      for (const x of [-.817, 3.702]) box(grey, f, x, (eaves + base) / 2, .045, .164, eaves - base, .178);
      for (let n = 0; n <= floors; n++) pane(grey, f, 0, base + n * rise, .019, 12.857, .129);
    }
    inscription(gold, edge(9), -3.122, 57.7, .009, 2.151, true);

    const entry = edge(11);
    for (let n = 0; n < floors; n++) {
      const y = base + n * rise;
      pane(dark, entry, 0, y + 1.479, .021, 9.556, 2.85);
      box(grey, entry, 0, y + .499, .648, 10.241, 1.033, 1.421);
      box(enamel, entry, 0, y + 1.039, 1.145, 10.367, .074, .24);
    }
    for (const side of pair) box(stone, entry, side * 4.97, (base + eaves) / 2, .319, .38, eaves - base, .746);

    // Two-storey plinth and the two-column folded entrance canopy.
    // Entries on the adjacent shops do not belong to the tower.
    for (const i of [0, 3, 4, 5, 8, 9, 10, 12, 13]) {
      const f = edge(i), width = span(i);
      const north = i === 10 || i === 12;
      const bays = Math.max(1, Math.round(width / (north ? 5.81 : 4.01)));
      for (let j = 0; j < bays; j++) {
        const x = width * ((j + .5) / bays - .5), w = width / bays - (north ? 1.45 : .524);
        for (const y of [2.172, 6.715]) {
          const h = y < 3 ? 3.686 : 2.571;
          pane(slate, f, x, y, -.023, w, h);
          pane(y < 3 ? dark : glass, f, x, y, -.005, w - .17, h - .193);
          channel(slate, f, x, y, .059, .079, h, .137);
          box(slate, f, x, y + h * .177, .014, w, .082, .125);
        }
      }
      box(slate, f, 0, 4.657, .017, width, .143, .224);
    }
    box(stone, entry, 0, .013, 1.978, 11.201, .197, 4.117);
    for (const x of [-3.51,0,3.51]) {
      box(slate, entry, x, 1.819, -.013, 2.591, 3.427, .166);
      pane(dark, entry, x, 1.813, .097, 2.389, 3.286);
      box(enamel, entry, x, 1.52, .107, .065, 2.81, .093);
      box(enamel, entry, x, 2.926, .096, 2.512, .084, .09);
      for (const s of pair) box(gold, entry, x + s * .161, 1.481, .144, .047, .782, .102);
    }
    for (const x of [-2.754,2.754]) {
      g.add(new CylinderGeometry(.316,.316,4.284,12), stone.material, entry(x,2.154,2.727));
      g.add(new CylinderGeometry(.361,.361,.207,12), enamel.material, entry(x,4.133,2.727));
    }
    box(stone, entry, 0, 4.342, 1.666, 10.718, .274, 3.557);
    box(slate, entry, 0, 4.596, 3.302, 10.855, .695, .44);
    box(enamel, entry, 0, 4.958, 3.29, 10.927, .091, .552);
    for (let i = -26; i <= 26; i++) channel(grey, entry, i * .2, 4.602, 3.566, .081, .628, .074);
    for (const x of [-2.324,2.324]) {
      box(slate, entry, x, 6.769, -.017, 4.232, 2.543, .154);
      pane(glass, entry, x, 6.775, .084, 4.029, 2.365);
      for (const dx of [-1,0,1]) box(slate, entry, x + dx, 6.772, .093, .086, 2.472, .074);
    }
    for (let i = 0; i < 4; i++) box(slate, entry, (i - 1.5) * 1.64 * .926, 5.426, 3.237, .049, .926, .094);
    for (const y of [5.214, 5.473, 5.817]) box(slate, entry, 0, y, 3.282, 5.425, .042, .096);
    inscription(gold, entry, 0, 5.489, 3.321, .926, false);

    // The parapets continue the three arms. Keep the service room
    // inside the central junction, below the nominal 96 m envelope.
    for (const i of p.keys()) box(stone, edge(i), 0, eaves + .255, -.517, span(i) + .124, .719, 1.053);
    box(grey, entry, 0, 94.509, -6.121, 10.053, 2.438, 9.788);
    box(stone, entry, 0, 95.842, -6.121, 10.589, .262, 10.216);
    for (const d of [-2.719, 2.719]) {
      box(slate, entry, d, 94.632, -1.192, 3.193, 1.268, .151);
      for (let k = -2; k <= 2; k++) box(enamel, entry, d, 94.632 + k * .201, -1.115, 3.127, .076, .125);
    }
    for (const batch of [stone, grey, slate, dark, glass, sky, room, enamel, gold]) batch.flush();
    return group();
  },
};
