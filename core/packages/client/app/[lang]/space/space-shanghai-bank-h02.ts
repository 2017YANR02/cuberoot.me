import { IcosahedronGeometry, SphereGeometry } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, localFace, panel, planPoint, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// OSM marks the connecting passage covered, layer -1, location underground.
// The imported 12 m is a fallback. Only the existing Line 13 entrance is
// above grade here. Keep the unopened Line 19 works out of the street view.
// https://www.openstreetmap.org/way/1359776168
// https://www.openstreetmap.org/node/701851817
// https://commons.wikimedia.org/wiki/File:Exit_3_of_Shibo_Avenue_Station_in_Shanghai_2024.jpg
// The node falls in the eastern lane. Align with footway 1340710662,
// leaving a through path beside the hedge. Width, bays and descent estimated.
const origin: Point = [-1837.29, 7749.63];
const heading = -Math.atan2(14.8, 43.4);
const centre = planPoint(localFace(0, 0, heading), -2.87);
const gate = localFace(...centre, heading);
const landing = .444;
const pitch = 2.14;
const rear = -.48 - 8 * pitch;

function finishes({ g, finish }: ReturnType<typeof block>) {
  const batch = (name: string, colour: number, metal: number, rough: number, light: number) =>
    new Members(g, finish(name, colour, metal, rough, light));
  const glass = batch('Bent green glass', 0x66a39c, .2, .19, .04);
  architecturalGlass(glass.material);
  return {
    glass,
    stone: batch('Flamed granite', 0xbfb7a7, .05, .84, .115),
    silver: batch('Brushed stainless', 0xbcc2c1, .56, .36, .17),
    steel: batch('Roof and stair metal', 0x556264, .38, .46, .115),
    ink: batch('Rubber and graphite', 0x182024, .17, .54, .057),
    white: batch('Opal lamps and lettering', 0xfff5df, .05, .33, 1.32),
    red: batch('Metro red', 0xc71c37, .19, .32, .69),
    yellow: batch('Safety nosings', 0xe6b959, .1, .61, .31),
    leaf: batch('Clipped hedge', 0x42633a, .035, .86, .052),
  };
}
type Palette = ReturnType<typeof finishes>;

// Angle runs across the vault. Inner and outer radii meet the same
// granite upstand just below the spring line.
function arc(i: number, r: number, d: number): Vec3 {
  const a = (i - 12) * Math.PI / 22.5;
  return gate(r * Math.sin(a), 1.646 + r * Math.cos(a), d);
}

function vault({ silver, steel, ink, glass, white }: Palette) {
  function ring(b: Members, profile: Plan, n: number) {
    for (let i = 0; i < n; i++) {
      const a = 24 * i / n, e = 24 * (i + 1) / n;
      for (let j = 1; j < profile.length; j++) {
        const p = profile[j - 1], q = profile[j];
        b.quad(arc(a, ...p), arc(e, ...p), arc(e, ...q), arc(a, ...q));
      }
    }
  }
  // Folded leading fascia, returns, recessed seam and a narrow rolled lip.
  ring(silver, [[3.33, -.54], [3.33, .02], [3.38, .064], [3.89, .064],
    [3.94, .015], [3.94, -.48], [3.84, -.54], [3.33, -.54]], 48);
  for (let i = 2; i < 24; i += 2) {
    ink.strut(arc(i, 3.37, .064), arc(i, 3.9, .064), .018);
    ink.strut(arc(i, 3.94, .02), arc(i, 3.94, -.487), .019);
  }
  for (let bay = 0; bay <= 8; bay++) {
    const d = -.48 - pitch * bay;
    const profile: Plan = [[3.49, d + .065], [3.764, d + .065], [3.764, d - .065],
      [3.49, d - .065], [3.49, d + .065]];
    ring(steel, profile, 24);
    ring(ink, [[3.766, d + .021], [3.766, d - .021]], 24);
    if (bay === 8) break;
    for (let i = 0; i < 24; i++) {
      const crown = i >= 8 && i < 16;
      const skin = crown ? steel : glass;
      skin.quad(arc(i, 3.759, d), arc(i + 1, 3.759, d),
        arc(i + 1, 3.759, d - pitch), arc(i, 3.759, d - pitch));
      if (crown) ink.quad(arc(i, 3.47, d), arc(i, 3.47, d - pitch),
        arc(i + 1, 3.47, d - pitch), arc(i + 1, 3.47, d));
    }
    // Four stainless button fixings straddle each panel junction.
    for (const i of [2, 4, 6, 8, 16, 18, 20, 22]) {
      for (const offset of [-.16, .16]) for (const v of [d - .088, d - pitch + .088]) {
        const u = i + offset;
        const stud = (a: number) => arc(u + Math.cos(a) * .072, 3.775, v + Math.sin(a) * .038);
        for (let j = 0; j < 6; j++) {
          silver.triangle(arc(u, 3.8, v), stud((j + 1) * Math.PI / 3), stud(j * Math.PI / 3));
        }
      }
    }
    for (const i of [9, 15]) {
      steel.strut(arc(i, 3.43, d), arc(i, 3.43, d - pitch), .104, 6);
      white.strut(arc(i, 3.374, d - .29), arc(i, 3.374, d - 1.85), .051);
    }
  }
  for (let i = 2; i < 24; i += 2) {
    const edge = i === 8 || i === 16;
    (edge ? silver : ink).strut(arc(i, 3.764, -.465), arc(i, 3.764, rear), edge ? .094 : .027);
  }
  for (let i = 0; i < 24; i++) glass.triangle(gate(0, 1.23, rear), arc(i, 3.59, rear), arc(i + 1, 3.59, rear));
  for (const u of [-2.4, -1.2, 0, 1.2, 2.4]) {
    steel.strut(gate(u, 1.21, rear), gate(u, 1.646 + Math.sqrt(3.56 ** 2 - u * u), rear), .074);
  }
}

function approach({ g }: ReturnType<typeof block>, m: Palette) {
  const { stone, ink, yellow, leaf, steel, silver } = m;
  const slab = (size: Vec3, p: Vec3, batch: Members) => panel(g, gate, size, p, batch.material);
  slab([7.14, .89, 7.47], [0, landing - .445, .635], stone);
  for (let i = 0; i < 3; i++) {
    const d = 4.37 + i * .349, y = landing - i * .148;
    if (i) slab([7.14, y + .425, .349], [0, (y - .425) / 2, d - .1745], stone);
    slab([7.10, .008, .083], [0, y + .004, d - .056], ink);
    for (let j = 0; j < 44; j++) {
      const x = -3.544 + j * .16;
      const p = (u: number, v: number) => gate(x + u, y + .01, d + v);
      (j % 4 ? stone : yellow).quad(p(0, -.016), p(.077, -.016), p(.144, -.095), p(.067, -.095));
    }
  }
  // Face joints do not cross the stair nosings.
  for (let j = -3; j <= 3; j++) {
    steel.strut(gate(j + .02, landing, -3.08), gate(j + .02, landing, 4.24), .005);
    steel.strut(gate(-3.56, landing, .41 + j * 1.06), gate(3.56, landing, .41 + j * 1.06), .005);
  }
  for (const side of [-1, 1]) {
    slab([.622, 1.66, 22.73], [side * 3.858, .414, -6.295], stone);
    slab([.67, .052, 22.75], [side * 3.858, 1.27, -6.295], stone);
    slab([.075, .08, 17.57], [side * 3.99, 1.326, -8.82], silver);
    slab([.14, .65, 22.7], [side * 5.41, -.091, -6.35], stone);
    slab([1.22, .51, 22.56], [side * 4.78, -.176, -6.36], leaf);
    for (let j = 1; j < 17; j++) {
      const d = 5.07 - j * 1.332;
      steel.strut(gate(side * 3.548, landing, d), gate(side * 3.548, 1.244, d), .012);
      steel.strut(gate(side * 3.54, 1.296, d), gate(side * 4.18, 1.296, d), .012);
    }
    // Trimmed shrubs step down to the paving at the outer corner.
    for (let i = 0; i < 34; i++) {
      const a = i * 17.143 + side;
      const d = 3.42 - i * .615;
      const h = .83 + .09 * Math.cos(a) - .16 * Math.max(0, d);
      const shrub = new IcosahedronGeometry(1, 0).scale(.735, h, .75)
        .rotateZ(.24 * Math.sin(a)).rotateY(a);
      g.add(shrub, leaf.material, gate(side * (4.72 + .075 * Math.sin(a)), .053 + h, d));
      const sprig = new IcosahedronGeometry(1, 0).scale(.387, h * .515, .428).rotateY(a * 1.21);
      g.add(sprig, leaf.material, gate(side * 5.015, .133 + h * 1.196, d - .245));
    }
    for (let i = 0; i < 64; i++) {
      const a = i * 16.798 + side, d = 4.785 - i * .197;
      const p = (u: number, y: number, v: number) => gate(side * (5.258 + u), y, d + v);
      for (let j = -1; j <= 1; j++) {
        const blade = p(.111 + .088 * Math.sin(a + j), .54 + .162 * Math.cos(a + 2 * j), .164 * j);
        const lo = p(0, .095, -.051), hi = p(0, .095, .051);
        if (side > 0) leaf.triangle(hi, lo, blade);
        else leaf.triangle(lo, hi, blade);
      }
    }
  }
  slab([8.3, 1.69, .32], [0, .424, rear - .074], stone);
}

// The city ground is a non-depth-writing backdrop. Terminate the visible
// flight in a shadow plane just below grade, so basement walls cannot
// project through the park or the roadway in an oblique view.
function descent({ g }: ReturnType<typeof block>, m: Palette) {
  const { stone, steel, ink, glass, yellow, silver } = m;
  const start = -3.1, run = .31, rise = .157, count = 4;
  const bottom = landing - count * rise, end = start - count * run;
  const cut = start - (1.36 - bottom) * run / rise;
  const rearCover = -13.7;
  for (const s of [-1, 1]) {
    panel(g, gate, [.59, .85, 10.64], [s * 3.405, .019, -8.4], stone.material);
    silver.chain([gate(s * 3.015, 1.30, -2.55), gate(s * 3.015, 1.30, start),
      gate(s * 3.015, bottom, cut + .119)], .058, 8);
  }
  panel(g, gate, [6.25, .12, end - rearCover], [0, bottom - .06, (end + rearCover) / 2], ink.material);
  panel(g, gate, [7.4, 1.43, .28], [0, .321, -13.81], ink.material);
  panel(g, gate, [7.4, .34, 3.96], [0, .777, -15.63], steel.material);
  for (let i = 0; i < count; i++) {
    const d = start - run * i, y = landing - (i + 1) * rise;
    for (const [l, r, batch] of [[-3.136, -.08, stone], [-.08, 3.136, steel]] as const) {
      batch.quad(gate(l, y, d), gate(r, y, d), gate(r, y, d - run), gate(l, y, d - run));
      batch.quad(gate(l, y, d), gate(r, y, d), gate(r, y + rise, d), gate(l, y + rise, d));
      yellow.strut(gate(l, y, d - .03), gate(r, y, d - .03), .026);
    }
  }
  for (const x of [-.102, 1.442, 2.986]) {
    const p = (y: number, d: number) => gate(x, y, d);
    glass.quad(p(.37, -2.53), p(1.36, -2.53), p(1.36, start), p(.37, start));
    glass.quad(p(.37, start), p(1.36, start), p(1.36 - count * rise, end), p(bottom, end));
    glass.triangle(p(bottom, end), p(1.36 - count * rise, end), p(bottom, cut));
    steel.chain([p(.42, -2.51), p(.42, start), p(bottom, end)], .159);
    // Curved rubber return above the escalator comb plates.
    const turn = Array.from({ length: 10 }, (_, i) => p(.943 - .417 * Math.cos(i * Math.PI / 9),
      -2.53 + .417 * Math.sin(i * Math.PI / 9)));
    ink.chain([p(.526, start), ...turn, p(1.36, start), p(bottom, cut)], .075, 8);
    silver.strut(p(.46, -2.54), p(1.33, -2.54), .049, 6);
  }
}

// Four-sided marker in the 2024 photo. The broken circle and folded M
// are raised red metal, with a black collar below the opal lantern.
function marker({ g }: ReturnType<typeof block>, { ink, white, red, silver }: Palette) {
  const x = 4.847, d = 4.453;
  const lantern = localFace(...planPoint(gate, x, d), heading + Math.PI / 4);
  panel(g, gate, [.162, 4.85, .162], [x, 1.98, d], ink.material);
  panel(g, gate, [.224, .326, .224], [x, .195, d], silver.material);
  panel(g, lantern, [.92, .227, .92], [0, 4.462, 0], ink.material);
  panel(g, lantern, [.911, 1.13, .911], [0, 5.133, 0], white.material);
  panel(g, lantern, [.954, .061, .954], [0, 5.706, 0], silver.material);
  const [u, v] = planPoint(lantern, 0);
  for (let i = 0; i < 4; i++) {
    const face = localFace(u, v, heading + Math.PI * (.25 + i / 2));
    const p = (a: number, b: number) => face(a, 5.132 + b, .489);
    for (const s of [-1, 1]) {
      const curve = Array.from({ length: 16 }, (_, j) => {
        const a = .163 + (Math.PI - .326) * j / 15;
        return p(.35 * Math.cos(a), s * .35 * Math.sin(a));
      });
      red.chain(curve, .067);
    }
    const logo: Plan = [[-.35, -.077], [-.23, -.077], [-.125, .109], [0, -.073],
      [.125, .109], [.231, -.077], [.266, .062], [.35, .062]];
    red.chain(logo.map(([a, b]) => p(a, b)), .077);
  }
}

export const bankH02: ShanghaiSite = {
  key: 'bankH02', ways: [1359776168],
  build(lots, material, font) {
    const site = block('Shibo Avenue Line 13 Exit 3', origin, lots, material);
    const m = finishes(site);
    vault(m);
    approach(site, m);
    descent(site, m);
    marker(site, m);
    const { g } = site;
    // Dome below the front arch and the two suspended strip fittings.
    m.steel.strut(gate(0, 4.99, -.315), gate(0, 4.72, -.315), .068, 8);
    m.silver.strut(gate(0, 4.75, -.315), gate(0, 4.621, -.315), .25, 12);
    g.add(new SphereGeometry(.108, 12, 6), m.ink.material, gate(0, 4.62, -.315));
    for (const x of [-1.784, 1.784]) {
      m.steel.strut(gate(x, 3.47, -2.33), gate(x, 4.81, -2.33), .042);
      m.silver.strut(gate(x, 3.68, -.95), gate(x, 4.665, -.95), .033);
      panel(g, gate, [.17, .113, .59], [x, 3.62, -.95], m.steel.material);
      panel(g, gate, [.117, .036, .495], [x, 3.55, -.95], m.white.material);
    }
    panel(g, gate, [4.48, .521, .15], [0, 3.27, -2.33], m.ink.material);
    panel(g, gate, [.326, .326, .021], [-1.932, 3.27, -2.25], m.red.material);
    const text = (label: string, x: number, h: number, w: number, height: number) =>
      printSign(g, gate, font, label, [x, h, -2.23], w, height, m.white.material);
    text('13', -1.932, 3.27, .233, .175);
    text('号线', -1.51, 3.27, .376, .18);
    text('世博大道', 0, 3.337, .995, .212);
    text('Shibo Avenue', 0, 3.139, .837, .082);
    text('3', 1.637, 3.27, .172, .309);
    text('号口', 1.95, 3.328, .321, .147);
    text('Exit', 1.945, 3.151, .26, .081);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
