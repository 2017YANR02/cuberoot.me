import { SplineCurve, Vector2 } from 'three';
import { block, counterclockwise, front, length, panel, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Houtan station, block 18-1. The southwest lens in the SK Tower photo
// has twelve rows of small windows over three tall rows and the lobby.
// The transfer particulars list 87 / 99 / 120 m. The shortest is identified
// by matching the open crown and notched west end against the river views.
// https://www.369qyh.com/project/findById6934.htm
// https://pdskds021.51cbd.com/static/picture/11.jpg
// https://www.bangonglouchuzu.com/static/upload/image/20250628/1751076518144031.jpg
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
const way = 865188845;
const grade = .18, lobby = grade + 10.2, shoulder = lobby + 3 * 5.38;
const pitch = 4.19, attic = shoulder + 12 * pitch, roof = attic + 3.19, crown = grade + 87;

// Treat the intermediate OSM vertices as survey points along two different
// arcs. Keep the re-entrant sides of both cores straight and at the map tips.
function arc(points: Plan, bays: number): Plan {
  const curve = new SplineCurve(points.map(([x, z]) => new Vector2(x, z)));
  return curve.getSpacedPoints(bays).map(({ x, y }) => [x, y]);
}

export const bankR04: ShanghaiSite = {
  key: 'bankR04', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huantong Plaza south tower', [-2882, 8902], lots, material);
    const plot = outline(way);
    const north = arc(plot.slice(0, 4), 17), south = arc(plot.slice(5, 10), 18);
    const ring = [...north, plot[4], ...south, plot[10]];
    const stone = new Members(g, exteriorFinish(finish('Warm grey piers', 0xc3bdb3, .068, .61, .078), 'cladding'));
    const coping = new Members(g, finish('Silver edge caps', 0xbbc1c2, .42, .36, .067));
    const frame = new Members(g, finish('Graphite crown steel', 0x41454c, .36, .41, .029));
    const vents = exteriorFinish(finish('Plenum screens', 0x716d67, .24, .59, .039), 'louvre');
    const rooms = new Members(g, curtain(finish('Recessed panes', 0x445969, .39, .204, .001), 'guestbay'));
    const sky = new Members(g, curtain(finish('Sky reflections', 0x7795a1, .48, .196, .001), 'laminate'));
    const entry = new Members(g, curtain(finish('Foyer glazing', 0x516577, .32, .25, .001), 'entrance'));
    const clear = new Members(g, architecturalGlass(finish('Window reflections', 0x879aa9, .41, .16, .001)));
    const warm = new Members(g, finish('Shaded room lights', 0xf4ce97, .08, .6, .72));
    const lamp = new Members(g, finish('Lobby downlights', 0xffe4b7, .1, .43, 1.63));

    g.extrude({ points: ring }, -1.21, grade + 1.21, frame.material);
    g.extrude({ points: ring }, roof - .38, .46, frame.material);

    // The jambs join adjacent sills. The head and sill surfaces actually
    // project in front of the dark glazing at the floor breaks.
    function spandrel(f: Face, r: number, y: number, h: number, out: number) {
      const a = y - h / 2, b = y + h / 2;
      sheet(stone, f, a, b, -r, r, out);
      coping.quad(f(-r, b, out), f(r, b, out), f(r, b, -.05), f(-r, b, -.05));
      frame.quad(f(-r, a, -.05), f(r, a, -.05), f(r, a, out), f(-r, a, out));
    }

    // Lit rooms are shallow cavities with one partly drawn blind. A separate
    // glass sheet preserves parallax without hiding the depth of the reveal.
    function room(f: Face, r: number, y: number, flip: number) {
      const top = y + pitch, back = -2.24;
      sheet(clear, f, y, top, -r, r, 0);
      sheet(frame, f, y, top, -r, r, back);
      sheet(warm, f, y + 1.02, top - .24, flip < 0 ? -r : -.52, flip < 0 ? .52 : r, back + .047);
      coping.quad(f(-r, y), f(-r, y, back), f(-r, top, back), f(-r, top));
      coping.quad(f(r, y, back), f(r, y), f(r, top), f(r, top, back));
      frame.quad(f(-r, y), f(r, y), f(r, y, back), f(-r, y, back));
      coping.quad(f(-r, top, back), f(r, top, back), f(r, top), f(-r, top));
      panel(g, f, [.79, pitch - .43, .21], [flip * (r - .37), y + pitch / 2, -.59], stone.material);
      frame.strut(f(-r, y + 1.22, -1.2), f(r, y + 1.22, -1.2), .48, 4, .21);
    }

    // On the river side the middle strip has longer glass lights. Across
    // the rest of the tower each bay has three punched windows.
    function elevation(curve: Plan, river: boolean) {
      const count = curve.length - 1;
      for (let i = 0; i < count; i++) {
        const a = curve[i], b = curve[i + 1], f = front(a, b), r = length(a, b) / 2;
        const u = (river ? 227 : 45) + i * 3;
        const long = river ? i === 8 || i === 9 : i >= 4 && i <= 6;
        const pier = i % 4 === 0 ? .91 : .65;
        panel(g, f, [pier, roof - lobby, .73], [r, (lobby + roof) / 2, .17], stone.material);
        if (i === count - 1)
          panel(g, f, [1.03, roof - lobby, .84], [-r, (lobby + roof) / 2, .17], stone.material);

        for (let floor = 0; floor < 12; floor++) {
          const y = shoulder + floor * pitch;
          const n = (i * i * 11 + floor * floor * 7 + i * floor * 5 + u) % 61;
          if (!long && n < 6 && i > 1 && i < count - 2) room(f, r, y, n % 2 ? 1 : -1);
          else sheet(long || n === 9 ? sky : rooms, f, y, y + pitch, -r, r, 0, u, floor, u + 3, floor + 1);
          spandrel(f, r + .035, y, floor === 0 ? 1.52 : long ? .53 : 1.7, .42);
        }
        for (const side of [-1, 1]) {
          const uBar = side * (r - .35) / 3;
          panel(g, f, [long ? .111 : .215, attic - shoulder, .341], [uBar, (shoulder + attic) / 2, .122], long ? frame.material : stone.material);
          frame.strut(f(side * (r - .348), shoulder, .058), f(side * (r - .348), attic, .058), .139);
        }
        spandrel(f, r + .034, (attic + roof) / 2 - .331, roof - attic + .832, .469);
        coping.strut(f(-r, roof, .27), f(r, roof, .27), .652, 4, .142);

        // Lower three storeys share a single piers-and-glass rhythm with
        // full-height lights. Street columns below carry two bays apiece.
        sheet(sky, f, lobby, shoulder, -r, r, -.04, u, 18, u + 3, 21);
        for (const side of [-1, 1])
          coping.strut(f(side * r / 3, lobby, .055), f(side * r / 3, shoulder, .055), .154);
        for (const y of [lobby, lobby + 5.38, lobby + 10.76])
          spandrel(f, r + .03, y, y === lobby ? 1.26 : .91, .39);
        sheet(entry, f, grade, lobby, -r, r, 0, u, 0, u + 2, 2);
        frame.strut(f(0, grade, .065), f(0, lobby, .065), .159);
        frame.strut(f(-r, 5.37, .098), f(r, 5.37, .098), .18, 4, .21);
        if (i % 2 === 0) panel(g, f, [.94, lobby, 1.23], [r, lobby / 2, .26], stone.material);
        else frame.strut(f(r, grade, .09), f(r, lobby, .09), .18);

        // A permeable roof screen follows the two bowed edges. The outer
        // track is interrupted at the re-entrant stair heads.
        for (const x of [0, r]) {
          frame.strut(f(x, roof, -.21), f(x, crown, -.21), .188);
          if (x === r) frame.strut(f(x, roof + .37, -.21), f(x, roof + .37, -2.19), .185);
        }
        for (const y of [roof + 1.33, crown - .31])
          frame.strut(f(-r, y, -.21), f(r, y, -.21), .218, 4, .194);
        if (i % 3 === 0) frame.strut(f(-r, roof + .22, -.21), f(r, crown - .29, -.21), .119);
      }
    }
    elevation(south, true);
    elevation(north, false);

    // The v-shaped ends have flush stone service walls, narrow slot lights
    // and a deep reveal between them, very visible from the west bank.
    for (const i of [3, 4, 9, 10]) {
      const a = plot[i], b = plot[(i + 1) % plot.length];
      const f = front(a, b), r = length(a, b) / 2;
      const side = i === 9 || i === 3 ? -1 : 1;
      panel(g, f, [2 * r, roof, .83], [0, roof / 2, -.32], stone.material);
      const x = side * (r - 1.28);
      panel(g, f, [1.98, roof - lobby, .37], [x, (roof + lobby) / 2, .202], frame.material);
      for (let j = 0; j < 12; j++) {
        const y = shoulder + j * pitch + 2.04;
        panel(g, f, [.51, 2.03, .12], [side * (r - 3.29), y, .132], frame.material);
        panel(g, f, [1.88, 2.62, .15], [x, y, .363], vents);
      }
      panel(g, f, [1.91, roof - lobby, .62], [-side * (r - .87), (lobby + roof) / 2, .21], stone.material);
      for (let j = 0; j <= 4; j++) {
        const u = r * (j / 2 - 1);
        frame.strut(f(u, roof, -.18), f(u, crown, -.18), .24);
      }
      for (const y of [roof + 1.33, crown - .31])
        frame.strut(f(-r, y, -.18), f(r, y, -.18), .21);
    }

    // The lower west wing fills the notch beside the hotel. Its footprint
    // stops short of the other two towers. Dimensions follow the corner
    // street photo and the sloping aerial over Junkang Plaza.
    const court = (east: number, northing: number): Point =>
      [-36.9 + .9376 * east - .3477 * northing, 60.3 - .3477 * east - .9376 * northing];
    const wing = counterclockwise([
      court(10, 89), court(42, 89), court(41, 72), plot[0], plot[10], plot[9],
      plot[8], court(43, 23), court(16, 23), court(9, 32),
    ]);
    const deck = grade + 15.69;
    g.extrude({ points: wing }, -1.15, grade + 1.15, frame.material);
    g.extrude({ points: wing }, deck - .56, .61, coping.material);
    sides(wing, (a, b, _, span) => {
      if (plot.includes(a) && plot.includes(b)) return;
      const f = front(a, b), r = span / 2, n = Math.max(2, Math.round(span / 1.85));
      sheet(entry, f, grade, 5.3, -r, r, 0, 81, 0, n + 81, 1);
      sheet(sky, f, 5.3, 10.69, -r, r, 0, 81, 1, n + 81, 2);
      for (let j = 0; j < n; j++) {
        const u = r - j * span / n;
        frame.strut(f(u, grade, .07), f(u, 11.29, .07), .154);
        if (j % 5 !== 0 && span > 18)
          panel(g, f, [.48, 2.94, .11], [u - .54, 13.21, .39], frame.material);
      }
      panel(g, f, [span + .1, 5.42, .71], [0, 13.09, -.013], stone.material);
      for (const y of [5.3, 10.55]) spandrel(f, r, y, .76, .46);
      if (span > 19) {
        panel(g, f, [11.14, .34, 3.76], [0, 4.21, 1.72], frame.material);
        for (const u of [-4.85, 4.85]) panel(g, f, [.45, 4.19, .46], [u, 2.08, 3.21], coping.material);
        lamp.strut(f(-5.11, 4.02, 3.28), f(5.11, 4.02, 3.28), .089);
      }
    });
    for (const [x, z] of [[19, 38], [18, 56], [22, 75]]) {
      const p = court(x - 3.11, z), q = court(x + 3.11, z), f = front(p, q);
      panel(g, f, [6.22, .52, 4.12], [0, deck + .21, 0], stone.material);
      panel(g, f, [5.72, .19, 3.67], [0, deck + .48, 0], frame.material);
      for (let i = -2; i <= 2; i++)
        coping.strut(f(i * .94, deck + .59, -1.88), f(i * .94, deck + .59, 1.88), .08);
    }

    // Low mechanical equipment stays below the open steel crown.
    const roofAxis = front([-12, 0], [12, 0]);
    panel(g, roofAxis, [23.4, 4.37, 8.43], [0, roof + 2.19, 0], stone.material);
    panel(g, roofAxis, [23.72, .27, 8.79], [0, roof + 4.45, 0], coping.material);
    for (const side of [-1, 1]) {
      panel(g, roofAxis, [19.69, 2.75, .18], [0, roof + 2.22, side * 4.22], vents);
      for (const x of [-6.41, 0, 6.41]) {
        panel(g, roofAxis, [5.28, 1.76, 3.09], [x, roof + .87, side * 8.55], coping.material);
        for (const offset of [-1.29, 1.29])
          g.beam(roofAxis(x + offset, roof + 1.73, side * 8.55),
            roofAxis(x + offset, roof + 2.05, side * 8.55), 2.08, frame.material, 2.08, true);
      }
    }
    // Three different service volumes break up the otherwise even crown.
    // Their louvres remain below the open steel frame in the river view.
    for (const [x, w, h, d] of [[-7.18, 4.92, 1.58, 7.18], [0.82, 6.44, 2.16, 6.62], [7.9, 3.58, 1.18, 5.94]]) {
      panel(g, roofAxis, [w, h, d], [x, roof + h / 2 + .24, -1.12], vents);
      panel(g, roofAxis, [w + .16, .12, d + .16], [x, roof + h + .31, -1.12], coping.material);
      const count = Math.max(2, Math.floor(w / 1.35));
      for (let i = 0; i < count; i++) {
        const u = x + (i + .5) * w / count - w / 2;
        frame.strut(roofAxis(u, roof + .3, -1.12 - d / 2 - .035),
          roofAxis(u, roof + h + .18, -1.12 - d / 2 - .035), .052);
      }
    }
    for (const m of [stone, coping, frame, rooms, sky, entry, clear, warm, lamp]) m.flush();
    return group();
  },
};
