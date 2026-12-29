import { block, front, length, offsetPoint, panel, sides, wordmark, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// B03C-02, 233 Changqing North Road. The SIADR west and southwest views show
// the turned screen, split glazed crown, two stair heads and L-shaped roof.
// https://www.siadr.com/projectdetails/5c3d75d4e4d1cc075411de3f/
// https://www.linkedin.com/company/sinochem-international-corporation
// https://www.001zf.com/images/data/4108/17703482364562_1.jpg
// The 13 levels are documented. The source map's height is a levels-based
// estimate. Use the apparent storey pitches against the mapped 62.7 m front.
// https://www.eeo.com.cn/2013/0905/249388.shtml
const way = 524011547;
const grade = .16, lobby = 10.96, pitch = 4.16;
const screenTop = lobby + 10 * pitch;
const roof = screenTop + 11.46;
const levels = [grade, ...Array.from({ length: 11 }, (_, i) => lobby + i * pitch), screenTop + 5.32, roof];

// Start at the left jamb as viewed from the street. All distances along
// an elevation are in metres, even on the two sides of the courtyard.
function elevation(a: Point, b: Point) {
  const w = length(a, b), face = front(a, b);
  const f: Face = (u, y, d) => face(u - w / 2, y, d);
  return { f, w };
}

export const bankH04: ShanghaiSite = {
  key: 'bankH04', ways: [way],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Sinochem International Plaza', [-1751, 7733], lots, material);
    const plan = outline(way);
    const [nw, ne, , wing, elbow, se, sw] = plan;
    const west = elevation(sw, nw), north = elevation(nw, ne), south = elevation(se, sw);
    const { f, w } = west;
    const stone = exteriorFinish(finish('Pale stone casing', 0xd1d1cd, .08, .57, .059), 'cladding');
    const metal = new Members(g, finish('Anodized silver fins', 0xc2c7cc, .5, .31, .054));
    const steel = new Members(g, finish('Graphite carriers', 0x46525b, .42, .39, .036));
    const vents = exteriorFinish(finish('Plant room grilles', 0x655e5b, .36, .56, .036), 'louvre');
    const glass = new Members(g, curtain(finish('Blue green glazing', 0x698790, .41, .225, .001), 'laminate'));
    const hall = new Members(g, curtain(finish('Double height foyer', 0x788b90, .39, .21, .001), 'entrance'));
    const clear = new Members(g, architecturalGlass(finish('Recess glazing', 0x93aeb5, .32, .17, .001)));
    const glow = new Members(g, finish('Recess lights', 0xffdfa3, .21, .31, 1.16));
    const blue = new Members(g, finish('Cobalt enamel', 0x075395, .28, .32, .6));

    g.extrude({ points: plan }, -1.12, grade + 1.12, steel.material);
    g.extrude({ points: plan }, roof - .26, .44, steel.material);

    // At selected panes cut back the wall instead of layering lit quads on
    // the glass. Four reveals keep the ceiling light within its own room.
    function recess(face: Face, l: number, r: number, d: number, floor: number) {
      const h = levels[floor], top = levels[floor + 1];
      const back = d - (floor ? 2.68 : 6.18);
      sheet(clear, face, h, top, l, r, d);
      sheet(floor ? steel : hall, face, h, top, l, r, back, 58, floor, 62, floor + 1);
      metal.quad(face(l, h, d), face(l, h, back), face(l, top, back), face(l, top, d));
      metal.quad(face(r, h, back), face(r, h, d), face(r, top, d), face(r, top, back));
      steel.quad(face(l, h, d), face(r, h, d), face(r, h, back), face(l, h, back));
      metal.quad(face(l, top, back), face(r, top, back), face(r, top, d), face(l, top, d));
      const u = (l + r) / 2;
      if (floor) {
        glow.strut(face(l + .43, top - .45, d - 1.2), face(r - .43, top - .45, d - 1.2), .29, 4, .099);
        panel(g, face, [(r - l) * .69, 1.03, .47], [u, h + .53, d - 1.43], metal.material);
        panel(g, face, [.79, .52, .09], [u + .29, h + 1.29, d - 1.44], steel.material);
      } else {
        for (const z of [-2.63, -4.62, -6.88]) glow.strut(face(l + .21, top - .32, z), face(r - .21, top - .32, z), .24);
        panel(g, face, [4.13, 1.19, .91], [u, h + .61, back + 2.11], stone);
        panel(g, face, [4.18, .081, .96], [u, h + 1.22, back + 2.11], steel.material);
        glow.strut(face(l + 1.69, h + .17, back + 2.59), face(r - 1.69, h + .17, back + 2.59), .084);
      }
    }

    // Each bank of glass has its own UV origin. Units count panes and floors,
    // so the night shader groups offices across panes without repeating on
    // every return. The ground floor retains its taller lobby lighting.
    function glazing(face: Face, a: number, b: number, d: number, panes: number, seed: number,
      start = 0, end = 13, deepSill = false) {
      for (let i = start; i < end; i++) {
        const y = levels[i], top = levels[i + 1];
        if (!i && d < 0) recess(face, a, b, d, i);
        else if (i && panes >= 5 && seed < 315 && (i * 5 + seed) % 11 < 5) {
          const count = panes > 7 ? 3 : 2;
          const first = 1 + (i * 3 + seed) % (panes - count - 1);
          const l = a + (b - a) * first / panes, r = a + (b - a) * (first + count) / panes;
          sheet(glass, face, y, top, a, l, d, seed, i, seed + first, i + 1);
          recess(face, l, r, d, i);
          sheet(glass, face, y, top, r, b, d, seed + first + count, i, seed + panes, i + 1);
        } else sheet(i ? glass : hall, face, y, top, a, b, d, seed, i, seed + panes, i + 1);
        metal.strut(face(a, top - .07, d + .07), face(b, top - .07, d + .07), .17, 4, .128);
        if (!i) {
          for (const h of [3.62, 7.1])
            steel.strut(face(a, h, d + .072), face(b, h, d + .072), .16, 4, .105);
        } else if (deepSill) {
          steel.strut(face(a, y + .24, d + .072), face(b, y + .24, d + .072), .15, 4, .52);
          metal.strut(face(a, y + .53, d + .15), face(b, y + .53, d + .15), .125, 4, .092);
          metal.strut(face(a, y + .88, d + .108), face(b, y + .88, d + .108), .145, 4, .104);
          if (i >= 11)
            metal.strut(face(a, top - 1.39, d + .11), face(b, top - 1.39, d + .11), .155, 4, .097);
        }
      }
      for (let i = 0; i <= panes; i++) {
        const u = a + (b - a) * i / panes;
        metal.strut(face(u, levels[start], d + .057), face(u, levels[end], d + .057), .099);
      }
    }

    // Changqing Road. A deep central recess separates the two office wings.
    // The entrance is off-axis, below the northern glazing stack.
    const signWall = w - 6.82;
    glazing(f, 0, 16.4, 0, 11, 23, 0, 1);
    glazing(f, 16.4, 23.6, -1.84, 6, 34, 0, 1);
    glazing(f, 23.6, signWall, 0, 22, 40, 0, 1);
    for (const u of [16.4, 23.6]) {
      panel(g, f, [.43, lobby - grade, 2.24], [u, (lobby + grade) / 2, -.83], stone);
      panel(g, f, [.26, 4.4, .26], [u, grade + 2.2, 3.02], metal.material);
    }
    panel(g, f, [7.7, .21, 5.5], [20, 4.65, .84], steel.material);
    panel(g, f, [7.81, .107, 5.54], [20, 4.8, .84], metal.material);
    panel(g, f, [8.24, .47, 5.43], [20, -.059, 2.59], stone);
    for (let i = 0; i < 3; i++)
      panel(g, f, [8.24, .55, .47], [20, -.24 - .145 * i, 5.54 + i * .47], stone);
    for (let i = 0; i < 6; i++) {
      const u = 17 + i * 1.2;
      glow.strut(f(u, 4.535, -.84), f(u, 4.535, 2.92), .091);
      const handle = u + (i % 2 ? -.46 : .46);
      metal.strut(f(handle, .92, -1.67), f(handle, 1.86, -1.67), .057);
    }
    panel(g, f, [signWall, .77, 2.09], [signWall / 2, lobby - .25, -.93], metal.material);

    glazing(f, 0, 21.04, 0, 14, 149, 1, 11);
    glazing(f, 21.04, 37.52, -1.29, 11, 163, 1, 11);
    glazing(f, 37.52, signWall, 0, 13, 174, 1, 11);
    for (const u of [21.04, 37.52])
      panel(g, f, [.65, screenTop - lobby, 1.74], [u, (screenTop + lobby) / 2, -.58], stone);
    for (let i = 0; i <= 10; i++) {
      const y = lobby + i * pitch;
      panel(g, f, [16.53, .79, 1.68], [29.28, y, -.53], stone);
      if (i % 2) glow.strut(f(24.11, y - .415, -.72), f(34.1, y - .415, -.72), .062);
      for (const [a, b] of [[0, 21.04], [37.52, signWall]]) {
        metal.strut(f(a, y + .19, .097), f(b, y + .19, .097), .18, 4, .44);
        steel.strut(f(a, y + .67, .119), f(b, y + .67, .119), .14, 4, .093);
      }
    }
    for (let i = 0; i < 6; i++)
      panel(g, f, [.39, screenTop - lobby, .88], [22.87 + 2.57 * i, (lobby + screenTop) / 2, -.81], stone);

    // The aluminium brise-soleil stands clear of the windows. Five parallel
    // blades fan out over each floor edge, including the short northern turn.
    const turn = north.w - 12.3, outer = 1.92;
    for (let row = 0; row <= 10; row++) {
      const y = lobby + pitch * row;
      for (let k = 0; k < 5; k++) {
        const h = y + (k - 2) * .367;
        const corner = f(-.86, h, outer);
        metal.strut(corner, f(w - 2.85, h, outer), .366, 4, .108);
        metal.strut(north.f(turn, h, .86), corner, .366, 4, .108);
      }
      for (let j = 0; j <= 10; j++) {
        const u = .61 + j * 5.77;
        steel.strut(f(u, y, u > 21 && u < 37 ? -.55 : .01), f(u, y, outer), .127);
      }
      for (const u of [turn, turn + 6.1])
        steel.strut(north.f(u, y), north.f(u, y, .88), .149);
    }
    for (let j = 0; j <= 20; j++) {
      const u = .61 + j * 2.885;
      steel.strut(f(u, lobby - .83, outer - .13), f(u, screenTop + .87, outer - .13), .098);
    }
    for (let j = 0; j < 5; j++) {
      const u = turn + 2.95 * j;
      steel.strut(north.f(u, lobby - .83, .79), north.f(u, screenTop + .87, .79), .106);
    }

    // A pair of setback glass boxes with a four-slot vertical shaft between.
    panel(g, f, [signWall, .56, 3.92], [signWall / 2, screenTop, -1.31], metal.material);
    for (const [a, b] of [[2.8, 20.7], [37.8, signWall - .18]]) {
      glazing(f, a, b, -1.64, 13, Math.round(a) + 201, 11, 13, true);
      for (const u of [a, b])
        panel(g, f, [.51, roof - screenTop + .61, 4.18], [u, (roof + screenTop) / 2, -2.14], stone);
      panel(g, f, [b - a, .28, 1.96], [(a + b) / 2, roof + .12, -.91], metal.material);
    }
    glazing(f, 0, 2.8, -.23, 2, 75, 11, 13);
    glazing(f, 20.7, 37.8, -2.67, 10, 231, 11, 13);
    panel(g, f, [11.51, 16.06, 6.35], [29.19, screenTop + 8.01, -3.93], stone);
    for (let i = 0; i < 4; i++)
      panel(g, f, [1.08, 10.36, .18], [25.64 + i * 2.38, screenTop + 5.57, -.709], vents);

    // SW corner blade with the enamel flask and the physical SINOCHEM sign.
    const sx = (w + signWall) / 2;
    panel(g, f, [w - signWall + .16, roof + .94, 1.47], [sx, roof / 2 + .41, -.477], stone);
    wordmark(g, f, font, 'SINOCHEM', [sx, roof - 5.94, .326], 5.58, .86, blue.material,
      { depth: .119, weight: 0, curveSegments: 2 });
    const bottle: Point[] = [[-.44, 1.45], [-.44, .82], [-1.26, -.27], [-1.18, -.82], [-.8, -1.26],
      [0, -1.47], [.8, -1.26], [1.18, -.82], [1.26, -.27], [.44, .82], [.44, 1.45]];
    const outlineSign = bottle.map(([x, y]) => f(sx + x, roof - 3.01 + y, .393));
    blue.chain(outlineSign, .151, 4, true);
    for (let i = 2; i < 8; i++)
      blue.triangle(f(sx, roof - 3.23, .39), outlineSign[i], outlineSign[i + 1]);

    // South end. Unequal window bays flank a tall vented stair shaft. Each
    // light has its own sill and the shaft breaks above the roof parapet.
    const s = south.f;
    for (const [a, b, n] of [[1.08, 5.94, 3], [7.43, 14.67, 5], [19.8, 23.27, 3], [24.62, south.w, 2]])
      glazing(s, a, b, 0, n, 291 + Math.round(a), 0, 13, true);
    for (const [a, b] of [[0, 1.11], [5.92, 7.45], [14.63, 15.83], [18.73, 19.82], [23.25, 24.64]]) {
      const h = a >= 14 && b < 20 ? roof + 5.23 : roof + .65;
      panel(g, s, [b - a, h, 1.39], [(a + b) / 2, h / 2, -.273], stone);
    }
    panel(g, s, [4.93, 5.41, 8.2], [17.23, roof + 2.49, -3.67], stone);
    panel(g, s, [3.06, roof + 4.11, .49], [17.27, roof / 2 + 2, .289], vents);
    for (const y of [...levels, roof + 4.06])
      metal.strut(s(15.67, y, .594), s(18.88, y, .594), .262, 4, .234);
    panel(g, s, [south.w, .71, .91], [south.w / 2, roof, -.138], stone);

    // Keep the full northern wing of the OSM lot and the re-entrant court.
    for (const [index, side] of [north, elevation(ne, wing), elevation(wing, elbow), elevation(elbow, se)].entries()) {
      const { f: face, w: span } = side;
      const bays = Math.round(span / (index === 2 ? 5.15 : 7.11));
      const width = span / bays;
      glazing(face, 0, span, 0, bays * 4, 360 + index * 53);
      for (let i = 0; i <= bays; i++) {
        const u = i * width;
        const pier = index === 3 || index === 1 ? .63 : 1.12;
        panel(g, face, [pier, roof + .54, 1.12], [u, roof / 2 + .27, -.213], stone);
        if (i > 0 && i < bays)
          steel.strut(face(u + pier / 2, grade, .279), face(u + pier / 2, roof, .279), .155);
      }
      for (const y of levels.slice(1)) {
        const trim = y === lobby || y === screenTop || y === roof;
        metal.strut(face(0, y - .08, .119), face(span, y - .08, .119), trim ? .661 : .3, 4, trim ? .72 : .404);
      }
      if (index === 1 || index === 3) {
        const u = width * (index === 1 ? 1 : 3);
        panel(g, face, [3.19, roof + .77, .62], [u, roof / 2 + .385, .276], stone);
        panel(g, face, [1.96, roof + .22, .14], [u, roof / 2 + .12, .593], vents);
        for (const y of levels)
          metal.strut(face(u - 1.05, y, .71), face(u + 1.05, y, .71), .2, 4, .181);
      }
    }

    // Roof plant inferred from the district aerial. The screen wall doubles
    // as the back of the west lift head, with a dark glazed clerestory.
    panel(g, f, [24, 3.64, 8.1], [29.37, roof + 1.88, -12.3], steel.material);
    panel(g, f, [24.44, .27, 8.48], [29.37, roof + 3.79, -12.3], metal.material);
    for (let i = 0; i <= 16; i++) {
      const u = 17.43 + i * 1.49;
      metal.strut(f(u, roof + .19, -8.18), f(u, roof + 3.73, -8.18), .102);
    }
    for (const [u, d] of [[8.3, -14], [8.3, -21.6], [11, -33], [46.3, -17.2], [50.6, -17.2]]) {
      panel(g, f, [3.69, 1.71, 4.14], [u, roof + .99, d], stone);
      panel(g, f, [3.43, 1.26, .137], [u, roof + 1.05, d + 2.097], vents);
      g.beam(f(u, roof + 1.77, d), f(u, roof + 2.07, d), 2.78, steel.material, 2.78, true);
      for (let i = 0; i < 5; i++) {
        const x = 1.29 * Math.cos(i * Math.PI / 5), z = 1.29 * Math.sin(i * Math.PI / 5);
        metal.strut(f(u - x, roof + 2.096, d - z), f(u + x, roof + 2.096, d + z), .065);
      }
    }
    for (const d of [-21.51, -20.89]) {
      metal.chain([f(10.21, roof + .91, d), f(14.12, roof + .91, d), f(14.12, roof + .91, d + 6.1),
        f(17.63, roof + .91, d + 6.1)], .38, 8);
    }
    for (const u of [11.6, 14.12, 16.32]) {
      const d = u < 12 ? -21.2 : -15.1;
      panel(g, f, [.37, .62, 1.35], [u, roof + .48, d], metal.material);
    }
    const ring = [sw, ...plan, nw];
    sides(plan.map((_, i) => offsetPoint(ring, i + 1, .38)), (a, b, _, span) => {
      const { f: face } = elevation(a, b);
      const n = Math.ceil(span / 2.67);
      // Each rail starts on the preceding rail's last post.
      for (let i = 0; i < n; i++) {
        const u = span * i / n;
        steel.strut(face(u, roof), face(u, roof + 1.31), .078);
      }
      for (const y of [roof + .79, roof + 1.32])
        metal.strut(face(0, y), face(span, y), .072);
    });
    for (const part of [metal, steel, glass, hall, glow, blue, clear]) part.flush();
    return group();
  },
};
