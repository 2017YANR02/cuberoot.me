import { block, front, length, panel, wall, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Industrial Bank, 167 Yincheng Road. The north-west corner photo shows the
// alternation of narrow and broad folded fins and a deep black waist joint.
// https://www.blissoffice.com.cn/uploads/images/20190829/1567044129433906.jpg
// https://www.officezj.com/m/loupanshow/298 (21 floors)
// Slab pitch, plant screens and the rooftop dimensions are estimates.
const way = 959022793;
const lobby = 6.2, pitch = 4.3, slab = (n: number) => lobby + pitch * (n - 1);
const crown = slab(21) + 3.85;

// Channel-letter strokes in a ten-module grid. The font in the scene
// lacks the first character. Both river-facing signs use one stroke weight.
const letters: number[][][] = [
  [[1,9,2.5,6.4],[4.3,9.8,5.1,6.7],[9.2,9.6,7.2,6.1],[.1,5.3,9.9,5.3],[3.7,3.9,.6,.5],[6.3,3.9,9.6,.5]],
  [[.4,7.6,2.5,3.6],[3.55,9.6,3.55,.8],[6.45,9.6,6.45,.8],[9.6,7.6,7.5,3.6],[.2,.8,9.8,.8]],
  [[1.8,9.8,.1,6.6],[1.4,8.6,3.9,8.6],[.9,6.2,3.7,6.2],[.1,4,4,4],[2.2,6.2,2.2,.7,4.1,2.1],
    [4.9,.55,4.9,9.15,9.1,9.15,9.1,5,4.9,5],[4.9,7.1,9.1,7.1],[4.9,.55,7,1.65],[6.1,5,7.4,2.4,10,.5],[7,3,9.6,4.3]],
  [[3.5,9.8,.35,7.5],[3.7,7.05,.1,3.8],[2.35,5.65,2.35,.2],[4.65,8.8,9.45,8.8],[3.9,5.8,10,5.8],[7.75,5.8,7.75,.65,5.7,.65]],
];
function marque(f: Face, centre: number, caps: Members) {
  const y = crown - 5.24;
  for (const [i, glyph] of letters.entries()) {
    for (const line of glyph) {
      const p = (n: number) => f(centre + (i - 1) * 4.93 + (line[n] - 5) * .365,
        y + (line[n + 1] - 5) * .377, 1.076);
      for (let n = 2; n < line.length; n += 2) caps.strut(p(n - 2), p(n), .32);
    }
  }
  const emblem = (x: number, h: number) => f(centre - 10.01 + x, y + h, 1.064);
  const oval = Array.from({ length: 26 }, (_, i) => {
    const a = i * Math.PI / 13;
    return emblem(Math.cos(a) * 2.15, Math.sin(a) * 1.85);
  });
  caps.chain(oval, .333, 4, true);
  caps.chain([emblem(1.8, .79), emblem(-.38, .79), emblem(-1.24, .15), emblem(-.43, -.6), emblem(1.16, -.6)], .35);
  caps.strut(emblem(-.58, .08), emblem(2.18, .08), .264);
}

export const bankAE01: ShanghaiSite = {
  key: 'bankAE01',
  ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Industrial Bank Yincheng Tower', [962, 952], lots, material);
    const plan = outline(way);
    const charcoal = finish('Dark pressed steel', 0x283039, .395, .41, .014);
    const zinc = finish('Recessed zinc', 0x71828f, .43, .419, .039);
    const porcelain = finish('Stone base', 0xb5aea3, .11, .644, .1);
    const silver = finish('Anodised aluminium', 0xdfe2e2, .343, .349, .079);
    const windows = new Members(g, curtain(finish('Office glass', 0x405a71, .271, .219), 'ifc'));
    const shades = new Members(g, curtain(finish('Blinds behind glass', 0x738796, .206, .297, .156), 'ifc'));
    const shop = new Members(g, curtain(finish('Lobby glass', 0x424e58, .316, .221), 'entrance'));
    const white = new Members(g, finish('White channel letters', 0xf4f8ff, .11, .382, 2.05));
    const warm = finish('Lobby soffit lights', 0xffd095, .173, .372, 1.58);
    const fins = new Members(g, silver), returns = new Members(g, zinc);
    g.extrude({ points: plan }, -.5, .68, porcelain);
    wall(g, [plan[4], plan[3], plan[2]], .18, slab(8), charcoal, undefined, false);
    g.extrude({ points: plan }, slab(21), crown - slab(21) - .03, charcoal);

    function entrance(f: Face, x: number) {
      panel(g, f, [10.28, .52, 2.46], [x, 4.62, 1.21], charcoal);
      panel(g, f, [10.32, .16, .29], [x, 4.76, 2.36], silver);
      panel(g, f, [9.8, .086, .166], [x, 4.33, 2.16], warm);
      for (let i = 0; i < 3; i++) {
        panel(g, f, [10.86 - i * .55, .17, 2.41 - i * .42], [x, -.31 + i * .15, 1.17 - i * .21], porcelain);
      }
      for (const side of [-1, 1]) {
        panel(g, f, [.73, 4.63, 1.26], [x + side * 4.77, 2.16, .588], zinc);
        panel(g, f, [.122, 4.5, .08], [x + side * 4.69, 2.15, 1.242], warm);
        const door = x + side * 2.16;
        panel(g, f, [4.26, .39, .55], [door, 3.62, .29], silver);
        panel(g, f, [3.93, .09, .12], [door, 3.437, .552], warm);
        for (const d of [-2, 0, 2]) panel(g, f, [.103, 3.55, .24], [door + d, 1.7, .18], charcoal);
        for (const d of [-.23, .23]) {
          panel(g, f, [.069, 1.23, .081], [door + d, 1.55, .202], silver);
          for (const y of [1.035, 2.065]) {
            panel(g, f, [.062, .072, .209], [door + d, y, .093], silver);
          }
        }
      }
    }

    function elevation(a: Point, b: Point, index: number, modules: number, common = false) {
      const f = front(a, b), width = length(a, b), h = width / 2;
      const entry = index < 2;
      const start = common ? 8 : 1;
      const offset = index * 71;
      // Keep one glass surface. Blinds are lowered in groups of adjoining
      // offices and share the same UV grid as the uncovered panes.
      for (let n = start; n < 21; n++) {
        for (let bay = 0; bay < modules;) {
          const sector = Math.sin(31.8 * n + .465 * bay + 7.419 * index) * 338.96;
          const end = Math.min(modules, bay + 1 + Math.floor(Math.abs(sector) % 4));
          const m = sector - Math.floor(sector) < .215 ? shades : windows;
          const left = width * bay / modules - h, right = width * end / modules - h;
          m.quad(f(right, slab(n)), f(right, slab(n + 1)), f(left, slab(n + 1)), f(left, slab(n)),
            offset + end, n * 4.32, offset + bay, (n + 1) * 4.32);
          bay = end;
        }
      }
      if (!common) {
        shop.quad(f(h, .18), f(h, lobby), f(-h, lobby), f(-h, .18),
          offset + modules / 2, 0, offset, 1);
        if (entry) entrance(f, 0);
        panel(g, f, [width - .05, .46, .18], [0, -.023, .078], zinc);
      }
      // A slim line at slab edges and two deep recessed shadow joints.
      for (let floor = start; floor <= 21; floor++) {
        const reveal = floor === 11 || floor === 21;
        const depth = reveal ? .89 : .127;
        panel(g, f, [width - .018, reveal ? .49 : .105, depth], [0, slab(floor), depth / 2 - .013], charcoal);
        if (reveal) panel(g, f, [width - .04, .081, .24], [0, slab(floor) + .213, .786], silver);
      }
      function row(low: number, high: number, count: number, w: number, depth: number) {
        for (let i = 0; i < count; i++) {
          const u = width * ((i + .5) / count - .5);
          const bottom = entry && low === .12 && Math.abs(u) < 5.53 ? 4.81 : low;
          const side = w * .5, back = side * .74;
          const p = (x: number, y: number, d: number) => f(u + x, y, d);
          const l = p(-side, bottom, depth), r = p(side, bottom, depth);
          const tl = p(-side, high, depth), tr = p(side, high, depth);
          const lb = p(-back, bottom, -.02), rb = p(back, bottom, -.02);
          const lt = p(-back, high, -.02), rt = p(back, high, -.02);
          fins.quad(r, tr, tl, l);
          returns.quad(rb, rt, tr, r);
          returns.quad(l, tl, lt, lb);
          returns.quad(tl, tr, rt, lt);
          returns.quad(lb, rb, r, l);
        }
      }
      if (!common) row(.12, slab(6) + .033, modules, .411, .397);
      row(slab(Math.max(start, 6)) - .029, slab(11) - .19, Math.round(modules / 2), .849, .58);
      row(slab(11) + .19, slab(16) + .051, modules, .481, .472);
      row(slab(16) - .053, crown, Math.round(modules / 3), 1.13, .644);
      panel(g, f, [width + .018, .224, .87], [0, crown, .342], zinc);
      if (entry) {
        const x = (index === 0 ? 1 : -1) * 8.83;
        for (const y of [-1.4, 0, 1.4]) {
          panel(g, f, [25, .17, .47], [x, crown - 5.24 + y, .739], zinc);
        }
        marque(f, x, white);
      }
    }
    // On the two shared edges the L-shaped office wing owns everything
    // in front of the planar party wall, up to the eighth floor roof.
    elevation(plan[0], plan[5], 0, 32);
    elevation(plan[1], plan[0], 1, 32);
    elevation(plan[2], plan[1], 2, 16);
    elevation(plan[3], plan[2], 3, 16, true);
    elevation(plan[4], plan[3], 4, 24, true);
    elevation(plan[5], plan[4], 5, 8);

    // Machinery on the west side of a screened service penthouse.
    const deck = crown - .049;
    g.box([25.3, 3.31, 17.1], [1, deck + 1.61, .5], zinc);
    g.box([25.8, .27, 17.56], [1, deck + 3.27, .5], silver);
    for (const side of [-1, 1]) {
      const z = .5 + side * 8.56;
      for (let i = 0; i < 7; i++) {
        g.box([23.69, .19, .242], [1, deck + .39 + .39 * i, z], charcoal);
      }
      for (let i = 0; i < 3; i++) {
        const x = -7.4 + i * 8.4, cz = side * 14.16;
        g.box([6.58, 1.47, 5.49], [x, deck + .704, cz], zinc);
        g.box([6.32, .175, 5.25], [x, deck + 1.497, cz], charcoal);
        for (let j = 0; j < 11; j++) g.box([.192, .139, 5.22],
          [x + .549 * (j - 5), deck + 1.59, cz], silver);
      }
      g.box([.326, .986, 47.3], [side * 23.89, deck + .45, 0], zinc);
      g.box([47.81, .984, .328], [0, deck + .449, side * 23.54], zinc);
    }
    for (const section of [fins, returns, windows, shades, shop, white]) section.flush();
    return group();
  },
};
