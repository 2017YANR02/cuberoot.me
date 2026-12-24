import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, lettering, localFace, sides, wall, type Face, type Plan } from './space-shanghai-block';
import { arch, both, centre, circle, crossing, each, half, nave, north, offset, opening, porch, rect, threshold,
  tower, type Light, type Studio } from './space-bund-union-craft';
import { gableTrim, pier, voussoirs } from './space-bund-union-masonry';

const square = 2.5, zTower = north + square;

function louvres(a: Studio, f: Face, w: Light, n: number) {
  const { m, box, mould, slab } = a;
  mould(f, w, 0, .119, -.079, .124, m.red, true, 5);
  mould(f, w, .102, .174, .009, .088, m.stone, false, 5);
  slab(f, opening(w, .004, 5), -.274, .048, m.dark);
  const h = w.spring - w.sill, pitch = h / n;
  const radius = (w.r ** 2 + w.rise ** 2) / (2 * w.r);
  for (const i of each(n + 3)) {
    const dy = pitch * (i + .57);
    const halfWidth = Math.sqrt(radius ** 2 - Math.max(0, dy - h) ** 2) - radius + w.r;
    if (halfWidth > .046) box(f, w.x, w.sill + dy, -.149, 2 * halfWidth, .049, .12, m.lead);
  }
  box(f, w.x, w.sill - .043, .021, w.r * 2 + .361, .127, .246, m.stone);
}

function drum(a: Studio) {
  const { g, m, box, lathe, rod, slab } = a;
  const octagon = (r: number, inset = (2 - Math.SQRT2) * r): Plan => {
    const b = r - inset;
    return [[-b, -r], [b, -r], [r, -b], [r, b], [b, r], [-b, r], [-r, b], [-r, -b]]
      .map(([x, z]) => [tower + x, zTower + z]);
  };
  const stem = octagon(2.547, .024), cap = octagon(2.115);
  const w = { x: 0, sill: 15.633, spring: 17.145, rise: .514, r: .32 };
  // Broaches change a square base to an eight-sided drum. The four axial
  // faces carry louvres. The diagonal ones keep their grey brick infill.
  wall(g, stem, 13.488, 15.486, m.silver, cap);
  sides(cap, (p, q, i, span) => {
    const f = front(p, q);
    const hole = i % 2 ? [] : [opening(w, 0, 5)];
    slab(f, rect(0, span / 2 + .005, 15.48, 18.276), -.27, .27, m.blue, hole);
    if (i % 2 === 0) louvres(a, f, w, 9);
    for (const s of both) box(f, s * (span / 2 - .073), 16.876, -.019, .163, 2.778, .098, m.red);
    box(f, 0, 18.333, -.007, span + .06, .209, .212, m.red);
    box(f, 0, 18.63, -.068, span + .064, .382, .171, m.rust);
    for (const j of each(5)) {
      box(f, (j - 2) * span / 5, 18.58, .105, .161, .339, .23, m.red);
      box(f, (j - 2) * span / 5, 18.46, .104, .118, .131, .169, m.rust);
    }
    box(f, 0, 18.827, .061, span + .213, .196, .392, m.red);
    box(f, 0, 18.961, .105, span + .274, .102, .409, m.lead);
    box(f, 0, 18.986, .392, .089, .092, .366, m.iron);
    box(f, 0, 19.081, .565, .186, .171, .153, m.iron);
    box(f, 0, 19.129, .478, .152, .084, .034, m.brass);
    const base = stem[i];
    rod((x, y, z = 0) => [x, y, z], [base[0], 13.507, base[1]], [p[0], 15.496, p[1]], .059, m.lead);
  });
  const lip = octagon(2.413), waist = octagon(1.975), top = octagon(.034);
  wall(g, lip, 18.972, 19.857, m.silver, waist);
  wall(g, waist, 19.857, 32.224, m.silver, top);
  for (const [i, [x, z]] of waist.entries()) {
    const [x0, z0] = lip[i], [x1, z1] = top[i];
    g.beam([x0, 18.966, z0], [x, 19.866, z], .042, m.lead);
    g.beam([x, 19.848, z], [x1, 32.224, z1], .042, m.lead);
  }
  const pole = localFace(tower, zTower, 0);
  lathe(pole, 0, 0, 32.082, 32.393, .097, m.lead, .048);
  lathe(pole, 0, 0, 32.35, 33, .029, m.iron, .012, 8);
  lathe(pole, 0, 0, 32.497, 32.564, .053, m.brass, .053, 8);
}

function doorLeaf(a: Studio, f: Face, w: number, h: number, handed: number) {
  const { box, m, ring } = a;
  const mid = threshold + h * .5;
  box(f, 0, mid, 0, w, h, .066, m.frame);
  for (const s of both) {
    for (const t of both) box(f, s * (w * .5 - .074), mid, t * .044, .124, h, .038, m.frame);
    for (const i of each(5)) box(f, 0, threshold + .081 + i * (h - .162) * .25, s * .043,
      w - .232, .123, .041, m.frame);
    for (const i of each(4)) {
      const tall = (h - .163) / 4, y = threshold + .08 + (i + .5) * tall;
      box(f, 0, y, s * .039, w - .327, tall - .206, .021, m.timber);
      box(f, 0, y, s * .053, w - .361, tall - .239, .014, m.frame);
    }
    box(f, handed * (.5 * w - .16), threshold + 1.02, s * .082, .046, .252, .033, m.brass);
    ring(f, handed * (.5 * w - .16), threshold + 1.006, s * .117, .056, .012, m.brass, 9);
    box(f, 0, threshold + .093, s * .068, w - .078, .051, .009, m.brass);
    for (const dy of [.406, h / 2, h - .318]) box(f, -handed * (w / 2 - .147), threshold + dy,
      s * .078, .287, .033, .028, m.iron);
  }
}

function doorway(a: Studio, f: Face, open: boolean, font: Font) {
  const { g, m, box, slab, mould, rod } = a;
  const portal: Light = { x: 0, r: .984, sill: .827, spring: 4.092, rise: 1.191 };
  const eave = open ? 5.89 : 5.843, apex = open ? 8.227 : 8.945;
  const r = open ? 1.803 : 1.988;
  const path: Plan = [[-r, .692], [r, .692], [r, eave], [0, apex], [-r, eave]];
  slab(f, path, -.041, .294, m.red, [opening(portal)]);
  gableTrim(a, f, r, eave, apex, open ? 7 : 8, .246, .591);
  mould(f, portal, -.048, .039, -.418, .216, m.frame);
  mould(f, portal, .001, .092, -.084, .368, m.rust);
  mould(f, portal, .09, .181, .006, .308, m.red);
  mould(f, portal, .18, .299, .219, .133, m.rust);
  mould(f, portal, .297, .372, .237, .158, m.red);
  mould(f, portal, .364, .433, .258, .175, m.stone, false, 11);
  mould(f, portal, .423, .471, .292, .18, m.edge, false, 11);
  voussoirs(a, f, portal, .1, .342, .352, 14);
  const fan = { ...portal, sill: portal.spring - .043 };
  slab(f, opening(fan), -.323, .066, m.window);
  const apexPoints = arch(fan, -.031, 6);
  for (const i of [2, 4, 6, 8, 10]) {
    const [x, y] = apexPoints[i];
    rod(f, [x * .45, fan.sill, -.242], [x, y, -.242], .039, m.frame);
  }
  box(f, 0, portal.spring - .051, -.281, 2.016, .109, .144, m.frame);
  for (const s of both) {
    box(f, s * 1.329, portal.spring - .043, .306, .321, .123, .324, m.stone);
    box(f, s * 1.309, portal.spring + .025, .364, .288, .061, .224, m.edge);
    const h = portal.spring - threshold - .119;
    const door: Face = open ? (x, y, z = 0) => f(s * (.914 - z), y, -.863 + s * x) : offset(f, s * .467, -.289);
    doorLeaf(a, door, .932, h, -s);
  }
  if (open) {
    box(f, 0, apex + .157, .321, .136, .407, .143, m.stone);
    box(f, 0, apex + .228, .323, .369, .105, .137, m.edge);
    // The bronze heritage marker is on the left buttress. Only the street
    // number is transcribed at this scale.
    box(f, -2.122, 2.454, .657, .682, .609, .058, m.iron);
    box(f, -2.122, 2.454, .694, .616, .528, .034, m.frame);
    lettering(g, f, font, '107', [-2.122, 2.549, .717], .341, .114, m.brass, .013);
    for (const i of each(3)) box(f, -2.122, 2.397 - i * .053, .717, .457 - i * .063, .011, .008, m.brass);
  }
  // Seven treads, all with a realistic nosing and enough clear depth for
  // a person. The top landing joins the inside timber floor at 1.035 m.
  for (const i of each(7)) {
    const top = threshold - .135 * i, d = i ? .331 : 1.568;
    const z = i ? 1.07 + (i - .5) * .33 : .289;
    box(f, 0, (top + .06) / 2, z, 3.104 + i * .067, top - .06, d, m.base);
    box(f, 0, top - .027, z + d / 2 - .014, 3.121 + i * .067, .055, .094, m.stone);
    for (const s of both) box(f, s * (1.096 + (i % 2) * .121), top - .074, z + d / 2 + .004,
      .011, .084, .011, m.dark);
  }
}

function towerSide(a: Studio, i: number, font: Font) {
  const { m, box, slab, ring, pane, mould } = a;
  const direction = (2 - i) * Math.PI / 2;
  const f = offset(localFace(tower, zTower, direction), 0, square);
  const low = rect(0, square, .036, 8.552);
  const triplet = [-1, 0, 1].map(v => ({ x: .943 * v, r: .288, sill: 2.71, spring: 4.342, rise: .498 }));
  const holes: Plan[] = i === 0 ? [opening({ x: 0, r: .984, sill: .827, spring: 4.092, rise: 1.191 })]
    : [...triplet.map(w => opening(w)), circle(0, 5.928, .376)];
  if (i < 2) {
    slab(f, low, -.387, .387, m.blue, holes);
    slab(f, low, -.416, .036, m.nave, holes);
    for (const s of both) pier(a, f, s * 2.159, .709, [3.531, 7.615, 12.901]);
    if (!i) doorway(a, f, true, font);
    else {
      for (const w of triplet) {
        pane(f, w, -.217, 1, 2);
        mould(f, w, -.006, .153, -.041, .074, m.red);
        mould(f, w, .136, .195, .018, .088, m.stone, false);
        box(f, w.x, 2.657, .067, .959, .132, .253, m.stone);
      }
      slab(f, circle(0, 5.928, .624), -.059, .127, m.red, [holes[3]]);
      slab(f, circle(0, 5.928, .411), -.249, .048, m.glass);
      ring(f, 0, 5.928, .059, .379, .04, m.frame, 20);
      gableTrim(a, f, 1.832, 5.813, 8.106, 6, .051, .669);
      box(f, 0, .437, -.047, 4.998, .884, .431, m.base);
    }
  } else if (i === 2) {
    box(f, 0, 8.14, -.196, 4.996, .876, .382, m.blue);
  }
  const lights = [-1, 0, 1].map(v => ({ x: v * 1.016, r: .345, sill: 9.282, spring: 11.431, rise: .631 }));
  slab(f, rect(0, square, 8.535, 13.49), -.373, .373, m.blue, lights.map(w => opening(w, 0, 5)));
  for (const w of lights) louvres(a, f, w, 13);
  if (i >= 2) {
    for (const s of both) box(f, s * 2.198, 10.961, -.047, .591, 4.941, .331, m.red);
  }
  for (const y of [8.373, 13.392]) {
    box(f, 0, y, .007, 5.081, .119, .194, m.stone);
    box(f, 0, y + .082, .012, 5.151, .057, .288, m.lead);
  }
}

function vestry(a: Studio, font: Font) {
  const { m, box, slab, mould, pane } = a;
  const f = localFace(porch, north, Math.PI);
  const door = { x: 0, r: .984, sill: .827, spring: 4.092, rise: 1.191 };
  const path = rect(0, square, 0, 9.483);
  slab(f, path, -.394, .394, m.blue, [opening(door)]);
  slab(f, path, -.424, .033, m.nave, [opening(door)]);
  doorway(a, f, false, font);
  for (const s of both) {
    pier(a, f, s * 2.184, .519, [3.127, 5.615]);
    box(f, s * 2.179, 7.762, -.012, .344, 3.417, .069, m.red);
  }
  box(f, 0, 9.532, -.13, 5.148, .134, .524, m.stone);
  box(f, 0, 8.325, -.058, 5.068, .119, .266, m.stone);
  box(f, 0, 8.576, -2.619, 4.941, .264, 4.997, m.silver);
  box(f, 0, 8.426, -2.617, 4.897, .092, 4.741, m.timber);
  box(f, 0, 8.735, -4.965, 4.984, 1.486, .292, m.blue);
  box(f, 0, 9.52, -4.968, 5.032, .105, .354, m.stone);
  const east = localFace(centre + half, zTower, -Math.PI / 2);
  const lights = [-1, 0, 1].map(v => ({ x: v * 1.141, r: .331, sill: 2.59, spring: 5.013, rise: .617 }));
  const p = rect(0, square - .046, 0, 9.471);
  slab(east, p, -.368, .368, m.blue, lights.map(w => opening(w)));
  slab(east, p, -.393, .028, m.nave, lights.map(w => opening(w)));
  for (const w of lights) {
    pane(east, w, -.221, 1, 3);
    mould(east, w, 0, .152, -.029, .081, m.red);
    box(east, w.x, w.sill, .021, 1.03, .118, .237, m.stone);
  }
  box(east, 0, .39, -.042, 5.052, .821, .39, m.base);
  for (const y of [9.531, 8.325]) box(east, 0, y, -.089, 5.059, .113, .346, m.stone);
  box(east, 2.203, 4.721, -.017, .396, 9.46, .153, m.red);
}

export function belfry(a: Studio, font: Font) {
  const { m, box, slab, pane, mould } = a;
  for (const i of each(4)) towerSide(a, i, font);
  drum(a);
  vestry(a, font);
  // Shorter paired windows in the two aisles between tower and transepts.
  for (const s of both) {
    const r = (crossing - nave - north - 5) * .5;
    const f = localFace(centre + s * half, north + 5 + r, -s * Math.PI / 2);
    const path = rect(0, r - .014, .038, 8.222);
    const lights = both.map(v => ({ x: v * .814, r: .396, sill: 2.614, spring: 4.259, rise: .626 }));
    const holes = lights.map(w => opening(w));
    slab(f, path, -.356, .356, m.blue, holes);
    slab(f, path, -.381, .033, m.nave, holes);
    for (const w of lights) {
      pane(f, w, -.221, 1, 2);
      mould(f, w, -.001, .175, -.029, .09, m.red);
      mould(f, w, .162, .224, .029, .083, m.stone, false);
      box(f, w.x, w.sill - .034, .029, 1.128, .116, .214, m.stone);
    }
    box(f, 0, .406, -.028, 2 * r, .87, .393, m.base);
    box(f, 0, 8.174, -.042, 2 * r, .159, .36, m.red);
    for (const i of each(12)) box(f, (i - 5.5) * .369, 7.928, .006, .183, .333, .17, m.red);
    box(f, 0, 8.272, -.028, 2 * r + .014, .081, .321, m.lead);
  }
}
