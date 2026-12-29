import { block, counterclockwise, front, offsetPoint, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { pane, panel } from './space-shanghai-bund-marina-twins-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Luneng International Center D, Guoyao Road. The OSM outline preserves
// the two west chamfers and the taper towards the east. Its level tag is
// for a tower. The individual D elevation and schedule give 8 floors / 50 m.
// https://www.openstreetmap.org/way/524011527
// https://www.blissoffice.com.cn/index/Article/show/catid/6/id/57.html
// https://www.quanhuaoffice.com/newhouse/1164.html
// https://www.lunengguojizhongxin.cn/static/picture/84.jpg
// The estate's 2.25 m aluminium grid terminates in clear corner strips.
// https://www.colliers.com.cn/zh-cn/news/bc24-20240701lunengcenter
const way = 524011527;
const grade = .18, ceiling = grade + 8.95, office = grade + 10.5;
const pitch = 2.25, storey = 4.5, deck = office + 7 * storey;
const grille = grade + 46.65, crown = grade + 50;

function finishes({ g, finish }: ReturnType<typeof block>) {
  return {
    office: new Members(g, curtain(finish('Low-E office bays', 0x44677f, .26, .19, .001), 'laminate')),
    clear: new Members(g, architecturalGlass(finish('Low iron glass', 0x73909c, .15, .16, .001))),
    rail: new Members(g, finish('Anodised blades', 0x354654, .46, .33, .087)),
    silver: new Members(g, finish('Satin edge trims', 0xb7c5cb, .48, .31, .097)),
    dark: new Members(g, finish('Shadow boxes', 0x243848, .32, .43, .043)),
    vent: new Members(g, exteriorFinish(finish('Roof louvres', 0x687989, .4, .42, .064), 'louvre')),
    stone: new Members(g, exteriorFinish(finish('Travertine hall', 0xd4c1a8, .06, .57, .28), 'cladding')),
    light: new Members(g, finish('Recessed lighting', 0xffda98, .04, .29, 1.59)),
    green: new Members(g, bedding(finish('Sedum beds', 0x547446, .025, .84, .078))),
  };
}
type Palette = ReturnType<typeof finishes>;

// The outer fins cast deep, uninterrupted shadows across two floors at
// a time. Glazing sits in front of a second plane of individual suites.
function elevation(m: Palette, f: Face, span: number, edge: number) {
  const half = span / 2;
  const bays = span > 15 ? Math.floor((span - 2.1) / pitch) : 0;
  const side = bays * pitch / 2;
  const seed = 35 * edge + 7;
  const corner = (l: number, r: number) => {
    const cells = Math.max(1, Math.round((r - l) / 1.65));
    pane(m.office, f, l, r, office, deck, 0, cells, 7, seed + (l < 0 ? -cells : bays), 0);
    for (let j = 1; j < cells; j++) {
      panel(m.silver, f, [l + j * (r - l) / cells, (office + deck) / 2, .042], [.064, deck - office, .104]);
    }
  };
  if (bays) {
    corner(-half, -side);
    corner(side, half);
    pane(m.office, f, -side, side, office, deck, -1.26, bays, 7, seed, 0);
    pane(m.clear, f, -side, side, office, deck);
    for (let i = 0; i <= bays; i++) {
      const x = i * pitch - side;
      const jamb = i === 0 || i === bays;
      panel(m.rail, f, [x, (office + deck) / 2, .207], [jamb ? .36 : .158, deck - office, .486]);
      pane(m.silver, f, x - .063, x - .034, office, deck, .468);
      if (jamb) panel(m.dark, f, [x, (office + deck) / 2, -.66], [.14, deck - office, 1.35]);
    }
    for (let row = 0; row < 7; row++) {
      const y = office + row * storey;
      // Opaque slab bands separate the recessed rooms. Shallow casements
      // and blinds have their own shadows behind the continuous front glass.
      panel(m.dark, f, [0, y + 4.04, -.63], [2 * side, .91, 1.31]);
      panel(m.rail, f, [0, y + 1.05, .035], [2 * side, .068, .102]);
      panel(m.rail, f, [0, y + 3.59, .04], [2 * side, .085, .121]);
      if (!(row % 2)) panel(m.rail, f, [0, y + .02, .203], [2 * side + .29, .22, .463]);
      for (let start = 0; start < bays;) {
        // Independent suite widths prevent shutters on the same storey
        // from collapsing to a continuous band when the grid repeats.
        const key = (edge * 7 + row) * 37 + start;
        const suite = Math.abs(Math.sin(key * 7.231 + .419) * 8827.53);
        const end = Math.min(bays, start + 2 + Math.floor(suite) % 4);
        const x = start * pitch - side, w = (end - start) * pitch;
        if (start) panel(m.rail, f, [x, y + 1.8, -.66], [.079, 3.61, 1.29]);
        if (suite % 7 > 5.28) {
          panel(m.light, f, [x + w / 2, y + 3.54, -.74], [w * .72, .124, .21]);
          pane(m.rail, f, x + .31, x + w - .31, y + .72, y + .81, -.56);
          pane(m.dark, f, x + w * .37, x + w * .37 + .59, y + .81, y + 1.24, -.63);
        }
        if (suite % 1 < .33) {
          const drop = .32 + 1.75 * ((suite * 23) % 1);
          pane(m.silver, f, x + .087, x + w - .087, y + 3.59 - drop, y + 3.59, -.187);
          panel(m.rail, f, [x + w / 2, y + 3.59 - drop, -.181], [w - .15, .071, .05]);
        }
        start = end;
      }
    }
  } else {
    corner(-half, half);
  }
  panel(m.silver, f, [-half + .06, (office + crown) / 2, .037], [.123, crown - office, .121]);

  // Dark mechanical band under the clear screen. The slats turn down
  // away from the intake, leaving a narrow line of shadow underneath.
  pane(m.vent, f, -half, half, deck, grille, 0);
  if (bays) {
    for (let i = 0; i <= bays; i++) {
      panel(m.rail, f, [i * pitch - side, (deck + grille) / 2, .209], [.176, grille - deck, .47]);
    }
    for (let j = 0; j < 26; j++) {
      const y = deck + .1 + j * (grille - deck - .15) / 26;
      m.silver.quad(f(-side, y, .244), f(side, y, .244), f(side, y + .065, .05), f(-side, y + .065, .05));
      pane(m.rail, f, -side, side, y - .022, y + .008, .245);
    }
  }
  for (const y of [deck, grille, grille + 1.97, crown - .042]) {
    panel(m.rail, f, [0, y, .079], [span, .084, .213]);
  }
  pane(m.clear, f, -half, half, grille, crown - .04);
  const posts = Math.round(span / pitch);
  for (let j = 1; j < posts; j++) {
    panel(m.silver, f, [-half + span * j / posts, (grille + crown) / 2, -.049], [.08, crown - grille, .177]);
  }
}

// Recess the door bank towards the core. A single curved revolving door
// stands between the two pairs of side doors under the cantilevered canopy.
function entrance(m: Palette, f: Face) {
  const centre = 11.25, sill = grade + .04, head = sill + 3.32;
  const axle = -1.69, radius = 1.69;
  panel(m.stone, f, [centre, -.115, 1.59], [16.79, .43, .99]);
  panel(m.rail, f, [centre, grade + .014, -.57], [8.91, .043, 3.23]);
  const arc = (a: number, y: number): Vec3 => f(centre + Math.sin(a) * radius, y, axle + Math.cos(a) * radius);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    m.rail.quad(arc(a, head), arc(b, head), arc(b, head + .28), arc(a, head + .28));
    m.dark.triangle(f(centre, head - .016, axle), arc(b, head - .016), arc(a, head - .016));
    if (Math.abs(Math.sin(a + Math.PI / 24)) > .51) {
      m.clear.quad(arc(a, sill), arc(b, sill), arc(b, head), arc(a, head));
      m.silver.strut(arc(a, sill + 1.02), arc(b, sill + 1.02), .039);
    }
    if (i % 8 === 0) {
      m.clear.quad(f(centre, sill, axle), arc(a, sill), arc(a, head), f(centre, head, axle));
      m.rail.strut(arc(a, sill), arc(a, head), .056);
    }
  }
  m.silver.strut(f(centre, sill, axle), f(centre, head, axle), .143, 8);
  for (const side of [-1, 1]) {
    panel(m.rail, f, [centre + 6.75 * side, grade + 4.477, -.51], [.537, 8.99, 1.46]);
    panel(m.silver, f, [centre + 6.75 * side, grade + 4.47, .254], [.23, 8.96, .097]);
    for (const offset of [1.69, 3.05, 4.41]) {
      panel(m.rail, f, [centre + side * offset, (sill + head) / 2, axle], [.119, head - sill, .19]);
    }
    for (const offset of [2.86, 3.25]) {
      panel(m.silver, f, [centre + side * offset, sill + 1.32, axle + .128], [.047, 1.24, .064]);
      for (const h of [.84, 1.8]) panel(m.silver, f, [centre + side * offset, sill + h, axle + .064], [.038, .041, .15]);
    }
  }
  panel(m.rail, f, [centre, head + .17, .51], [15.6, .34, 4.96]);
  panel(m.silver, f, [centre, head + .28, 3.01], [15.66, .088, .076]);
  for (let j = -5; j <= 5; j++) {
    const u = centre + j * 1.36;
    panel(m.dark, f, [u, head - .042, .516], [.115, .088, 4.88]);
    for (const d of [-.89, 1.92]) panel(m.light, f, [u, head - .092, d], [.093, .026, .32]);
  }
}

// The public side of the lift bank faces the recessed door bay.
// Keep the bright lines inside the travertine jambs, behind the clear hall.
function liftHall(m: Palette, south: Face) {
  const frontWall: Face = (u, y, d = 0) => south(-16.5 - u, y, -21.35 - d);
  for (const x of [-3.6, 0, 3.6]) {
    panel(m.rail, frontWall, [x, grade + 1.74, .097], [2.37, 3.48, .21]);
    for (const hand of [-1, 1]) {
      panel(m.silver, frontWall, [x + hand * .492, grade + 1.521, .221], [.962, 3.042, .076]);
      panel(m.light, frontWall, [x + hand * 1.203, grade + 1.74, .198], [.044, 3.48, .053]);
    }
    panel(m.light, frontWall, [x, grade + 3.274, .223], [.417, .067, .08]);
    for (const y of [4.45, 5.52, 6.59, 7.66]) {
      pane(m.rail, frontWall, x - 1.694, x + 1.694, grade + y, grade + y + .038, .024);
    }
  }
  for (const x of [-5.41, -1.8, 1.8, 5.41]) {
    panel(m.rail, frontWall, [x, grade + 4.47, .055], [.083, 8.948, .142]);
    panel(m.light, frontWall, [x, grade + 4.47, .134], [.041, 8.937, .038]);
  }
  panel(m.dark, frontWall, [0, ceiling - .083, .34], [11.41, .175, .71]);
  panel(m.light, frontWall, [0, ceiling - .181, .41], [11.18, .051, .14]);
  for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) {
    panel(m.silver, frontWall, [x, grade + .511, 2.69], [.226, 1.028, 1.29]);
    panel(m.dark, frontWall, [x, grade + 1.068, 2.69], [.242, .119, 1.314]);
    panel(m.light, frontWall, [x, grade + 1.076, 3.354], [.144, .048, .068]);
    if (x < 3.2) panel(m.clear, frontWall, [x + .8, grade + .723, 2.73], [1.385, .44, .033]);
  }
}

function hall(m: Palette, plan: Plan) {
  sides(plan, (a, b, i, span) => {
    const f = front(a, b), panes = Math.max(1, Math.round(span / 2.06));
    const width = span / panes, mid = (ceiling + grade) / 2;
    const height = ceiling - grade;
    if (i === 2) {
      // The centre opens onto the curved glass drum.
      pane(m.clear, f, -span / 2, span / 2, grade + 3.36, ceiling);
      for (const side of [-1, 1]) {
        const x = side * (span / 2 + 1.69) / 2, w = span / 2 - 1.69;
        pane(m.clear, f, x - w / 2, x + w / 2, grade, grade + 3.36);
      }
    } else {
      pane(m.clear, f, -span / 2, span / 2, grade, ceiling);
    }
    if (i !== 2) panel(m.rail, f, [0, grade + .108, .017], [span, .225, .132]);
    panel(m.rail, f, [0, grade + 4.69, .005], [span, .082, .128]);
    panel(m.silver, f, [0, ceiling - .074, .015], [span, .148, .161]);
    for (let k = 0; k < panes; k++) {
      const x = k * width - span / 2;
      if (i === 2 && k) {
        panel(m.rail, f, [x, ceiling - 2.65, -.024], [.071, 5.3, .132]);
        continue;
      }
      panel(m.rail, f, [x, mid, -.024], [.071, height, .132]);
      if (span > 7 && k % 4 === 2 && k < panes - 1) {
        panel(m.stone, f, [x, mid, -1.11], [.82, height, .9]);
        panel(m.dark, f, [x, grade + .117, -1.11], [.841, .237, .925]);
        panel(m.light, f, [x, ceiling - .074, -.627], [.803, .087, .116]);
      }
    }
    if (span > 7) {
      panel(m.light, f, [0, ceiling - .056, -2.23], [span - 4.6, .078, .109]);
    }
  });
}

// Adapt the deep west lift / stair block and long east service spine
// to the tapered floor plan. The roof plant and sedum beds are estimates.
function coreAndRoof(m: Palette, south: Face) {
  for (const [x, width, depth] of [[-16.5, 12, 11.9], [4.6, 30.2, 7.5]]) {
    const z = -9.45 - depth / 2;
    panel(m.stone, south, [x, (grade + ceiling) / 2, z], [width, ceiling - grade, depth]);
    panel(m.dark, south, [x, grade + .15, z], [width + .025, .307, depth + .022]);
    for (let j = 1; j < width / 2; j++) {
      const u = x - width / 2 + 2 * j;
      panel(m.rail, south, [u, (grade + ceiling) / 2, -9.421], [.043, ceiling - grade, .074]);
    }
  }
  panel(m.dark, south, [-.51, grade + .616, -6.3], [6.14, 1.23, 1.1]);
  panel(m.stone, south, [-.51, grade + .636, -5.72], [5.69, .715, .138]);
  panel(m.light, south, [-.51, grade + .243, -5.71], [5.7, .087, .11]);
  for (let j = -4; j <= 4; j++) {
    panel(m.rail, south, [j * 5.4, ceiling - .034, -5.39], [.178, .082, 4.69]);
    for (const z of [-3.53, -7.15]) panel(m.light, south, [j * 5.4, ceiling - .094, z], [.137, .053, .343]);
  }
  panel(m.vent, south, [-12.5, grille + 1.3, -15], [15.4, 2.68, 7.43]);
  panel(m.silver, south, [-12.5, grille + 2.71, -15], [15.77, .162, 7.72]);
  for (let i = 0; i < 6; i++) {
    const x = -1.5 + i * 3.62;
    panel(m.vent, south, [x, grille + .68, -12.3], [3.07, 1.43, 4.83]);
    for (const sign of [-1, 1]) {
      m.silver.strut(south(x + sign * .72, grille + .39, -14.59),
        south(x + sign * .72, grille + .39, sign === 1 ? -16 : -16.67), .174, 6);
    }
    for (const z of [-13.4, -11.2]) {
      const at = (angle: number, y: number) => south(x + .91 * Math.cos(angle), y + grille, z + .91 * Math.sin(angle));
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6, b = (j + 1) * Math.PI / 6;
        m.silver.quad(at(a, 1.37), at(a, 1.557), at(b, 1.557), at(b, 1.37));
        m.dark.triangle(south(x, grille + 1.49, z), at(b, 1.49), at(a, 1.49));
        if (j === 0 || j === 3) m.rail.strut(at(a, 1.543), at(a + Math.PI, 1.543), .066);
      }
    }
  }
  for (const z of [-16, -16.67]) {
    m.silver.chain([south(-5, grille + 1.4, z), south(-3.8, grille + 1.4, z),
      south(-3.8, grille + .39, z), south(17, grille + .39, z)], .32, 8);
  }
  for (const [x, z, w, d] of [[-14, -5.4, 23, 4.1], [11.6, -5.4, 21.2, 4.1], [-15.7, -24.4, 16.3, 3.44]]) {
    panel(m.silver, south, [x, grille + .17, z], [w, .4, d]);
    panel(m.green, south, [x, grille + .413, z], [w - .362, .169, d - .362]);
  }
}

export const bankH07: ShanghaiSite = {
  key: 'bankH07',
  ways: [way],
  build(lots, material) {
    const site = block('Shanghai Luneng International Center D', [-1586, 7714], lots, material);
    const m = finishes(site);
    const ring = counterclockwise(site.outline(way));
    // Start at the sloping northern frontage regardless of OSM's first node.
    const first = ring.findIndex(([x], i) => ring[(i + 1) % ring.length][0] - x > 40);
    const lot = [...ring.slice(first), ...ring.slice(0, first)];
    const loop = [lot[lot.length - 1], ...lot, lot[0]];
    const inset = (d: number) => lot.map((_, i) => offsetPoint(loop, i + 1, d));
    const skin = inset(.44), base = inset(.88);
    const north = front(base[0], base[1]), south = front(base[2], base[3]);
    const point = (x: number, z: number) => planPoint(north, x, z);
    const lobby = [base[0], point(18, 0), point(18, -1.69), point(4.5, -1.69),
      point(4.5, 0), point(-7.88, 0), point(-7.88, .88), lot[1], ...base.slice(2)];
    site.g.extrude({ points: inset(-.26) }, -.5, grade + .5, m.stone.material);
    site.g.extrude({ points: lobby }, ceiling, .49, m.silver.material);
    site.g.extrude({ points: skin }, ceiling + .46, office - ceiling - .46, m.rail.material);
    site.g.extrude({ points: inset(.48) }, deck - .18, .18, m.dark.material);
    site.g.extrude({ points: inset(.48) }, grille - .22, .22, m.rail.material);
    sides(skin, (a, b, i, span) => elevation(m, front(a, b), span, i));
    hall(m, lobby);
    entrance(m, north);
    liftHall(m, south);
    coreAndRoof(m, south);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
