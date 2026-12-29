import { SplineCurve, Vector2 } from 'three';
import { block, front, length, localFace, offsetPoint, scaled, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Huantong Plaza, the 26-storey office tower over Houtan Station. The
// transfer notice gives 120 m to the crown. Street photographs show the
// diagonal glazing in the stone skirt, fluted glass and open roof frames.
// https://www.369qyh.com/project/findById6934.htm
// https://www.dcbbs.com/i-72817.html
// https://gaoloumi.cc/forum.php?mod=viewthread&tid=136264
const way = 862247016;
const grade = .18, deck = grade + 14.4, pitch = 4.18, attic = deck + pitch * 24;
const roof = attic + 1.31, high = grade + 120;
const pair = [-1, 1];

// Sample each long bow separately. The two V-shaped service returns are
// corners on the surveyed plan, not control points on a continuous oval.
function bow(survey: Plan, count: number): Plan {
  const curve = new SplineCurve(survey.map(([x, z]) => new Vector2(x, z)));
  return curve.getSpacedPoints(count).map(p => [p.x, p.y]);
}

export const bankR12: ShanghaiSite = {
  key: 'bankR12',
  ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('Huantong Plaza northeast offices', [-2807, 8810], lots, material);
    const plot = outline(way);
    const north = bow(plot.slice(0, 8), 13), river = bow(plot.slice(9, 19), 16);
    const tower = [...north, plot[8], ...river, plot[19]];
    const stone = new Members(g, exteriorFinish(finish('Pale piers', 0xc3bdb3, .068, .61, .078), 'cladding'));
    const silver = new Members(g, finish('Sill flashings', 0xbbc1c2, .42, .36, .065));
    const frame = new Members(g, finish('Graphite crown and returns', 0x41454c, .37, .41, .029));
    const louvre = new Members(g, exteriorFinish(finish('Service screens', 0x726f69, .25, .57, .038), 'louvre'));
    const shade = new Members(g, finish('Smoked office glass', 0x445969, .43, .19, .015));
    const sky = new Members(g, curtain(finish('Bowed glass strips', 0x75929f, .47, .19, .001), 'laminate'));
    const entry = new Members(g, curtain(finish('Station entrances', 0x536a7d, .34, .23, .001), 'entrance'));
    const clear = new Members(g, architecturalGlass(finish('Glazed openings', 0x879aa9, .41, .16, .001)));
    const warm = new Members(g, finish('Warm office luminaires', 0xf3ca91, .08, .46, .61));
    const cool = new Members(g, finish('Cool office luminaires', 0xbcdbee, .08, .34, .48));
    clear.material.opacity = .37;

    // Following the 2020s night views, keep most of the tower dark. A few
    // deep rooms break up the blue glass and catch the reflected sky.
    function litOffice(f: Face, r: number, y: number, h: number, seed: number) {
      const lamp = seed % 3 ? cool : warm;
      const d = -1.46 - .17 * (seed % 4);
      pane(clear, f, -r, r, y, h);
      reveal(frame, f, -r, r, y, h, d);
      pane(shade, f, -r, r, y, h, d);
      pane(lamp, f, -r + .13, r - .12, h - 1.64, h - .07, d + .022);
      const blind = seed % 2 ? -r : r * .27;
      pane(silver, f, blind, blind + r * .67, h - 1.16, h, -.23);
      pane(frame, f, -r, .21, y, y + .63, -.93);
      pane(stone, f, .15, .28, y, h, -.79);
    }

    function facade(line: Plan, west: boolean) {
      // A mitred reveal follows the actual curve. Return both the sill
      // above and the soffit below to the recessed glazing plane.
      const lip = line.map((_, i) => offsetPoint(line, i, -.445));
      const last = line.length - 1;
      for (let i = 0; i < last; i++) {
        const f = front(line[i], line[i + 1]), r = length(line[i], line[i + 1]) / 2;
        const face = front(lip[i], lip[i + 1]), s = length(lip[i], lip[i + 1]) / 2;
        const strip = west ? i >= 6 && i < 9 : i === 8 || i === 9;
        const offset = (west ? 281 : 326) + 3 * i;
        for (let row = 0; row < 24; row++) {
          const y = deck + pitch * row, h = y + pitch;
          const sill = y + (strip ? .48 : 1.37);
          const seed = (row + 3) * (i + 11) + row * row * 17 + offset;
          if (strip) sheet(sky, f, sill, h, -r, r, 0, offset, row, offset + 3, row + 1);
          else if (seed % 37 < 2) litOffice(f, r, sill, h, seed);
          else {
            pane(shade, f, -r, r, sill, h);
            if (seed % 9 === 1) pane(frame, f, -r, r, h - .62, h - .536, .054);
          }
          pane(strip ? frame : stone, face, -s, s, y, sill);
          silver.quad(face(-s, sill), face(s, sill), f(r, sill), f(-r, sill));
          frame.quad(f(-r, y), f(r, y), face(s, y), face(-s, y));
        }
        const middle = (attic + deck) / 2;
        box(stone, f, r, middle, .231, i % 4 ? .493 : .652, attic - deck, .696);
        if (i === last - 1) box(stone, f, -r, middle, .231, .648, attic - deck, .696);
        for (const sign of pair) {
          const x = sign * r / 3;
          box(strip ? frame : stone, f, x, middle, .154, strip ? .106 : .216, attic - deck, .37);
          pane(silver, f, x - .032, x + .032, deck, attic, .348);
        }
        pane(louvre, f, -r, r, attic, roof);
        box(stone, f, 0, roof - .29, .17, 2 * r + .16, .55, .562);
        // The open lattice is visible against the sky from the west bank.
        frame.strut(f(r, roof, -.19), f(r, high, -.19), .213);
        frame.strut(f(0, roof, -.19), f(0, high, -.19), .132);
        frame.strut(f(r, roof + .15, -1.74), f(r, high - .19, -.21), .129);
        for (const y of [roof + 1.47, high - .154]) frame.strut(f(-r, y, -.19), f(r, y, -.19), .206);
        if (i % 2 === 0) silver.strut(f(-r, roof + .12, -.19), f(r, high - .22, -.19), .092);
      }
    }
    facade(north, false);
    facade(river, true);

    // Narrow, recessed stair and plant bays notch the two ends. The deep
    // slot is particularly prominent at the river-facing western tip.
    for (const edge of [7, 8, 18, 19]) {
      const a = plot[edge], b = plot[(edge + 1) % plot.length], f = front(a, b), r = length(a, b) / 2;
      const sign = edge === 7 || edge === 18 ? -1 : 1;
      const slot = sign * (r - 1.57);
      box(stone, f, 0, (deck + roof) / 2, -.227, 2 * r, roof - deck, .526);
      box(frame, f, slot, (deck + roof) / 2, .16, 2.59, roof - deck, .29);
      box(stone, f, -sign * (r - .47), (deck + roof) / 2, .241, .796, roof - deck, .694);
      for (let j = 0; j < 24; j++) {
        const y = deck + pitch * j;
        pane(louvre, f, slot - 1.045, slot + 1.045, y + .83, y + 3.9, .333);
        box(silver, f, slot, y + .73, .369, 2.27, .151, .33);
        const u = -sign * (r - 2.18);
        pane(shade, f, u - .434, u + .434, y + 1.42, y + 3.81, .064);
      }
      for (let j = 0; j < 5; j++) {
        const u = r * (1 - .4 * j);
        frame.strut(f(u, roof, -.164), f(u, high, -.164), .188);
      }
      for (const y of [roof + 1.47, high - .154]) frame.strut(f(-r, y, -.164), f(r, y, -.164), .194);
    }

    // Use the same station street axes as the two western towers. The
    // eastern retail wing ends short of Jiming and Tongyao roads.
    const court = (e: number, n: number): Point =>
      [-111.9 + .9376 * e - .3477 * n, 152.3 - .3477 * e - .9376 * n];
    const wing = [court(131, 137), court(185, 137), court(198, 124), court(198, 63),
      court(184, 51), court(158, 51), court(136, 69), court(118, 94), court(129, 118)];
    g.extrude({ points: wing }, -.61, grade + .61, frame.material);
    g.extrude({ points: wing }, deck - .43, .43, silver.material);
    g.extrude({ points: scaled(tower, .995) }, roof - .33, .33, frame.material);

    // The sloping reveals split a pair of stone triangles and a recessed
    // piece of blue glass at the clipped corners.
    function wedge(f: Face, l: number, r: number, up: boolean) {
      const b = 5.82, t = deck - .56, x = l + (r - l) * (up ? .381 : .61);
      const y = up ? t : b, end = up ? b : t;
      if (up) {
        stone.triangle(f(l, b), f(x, t), f(l, t));
        stone.triangle(f(x, t), f(r, b), f(r, t));
        shade.triangle(f(l, b, -.38), f(r, b, -.38), f(x, t, -.38));
      } else {
        stone.triangle(f(l, b), f(x, b), f(l, t));
        stone.triangle(f(x, b), f(r, b), f(r, t));
        shade.triangle(f(l, t, -.38), f(x, b, -.38), f(r, t, -.38));
      }
      for (const p of [l, r]) {
        const a = f(p, end), c = f(x, y);
        frame.strut(a, c, .18);
        if ((p === l) === up) silver.quad(a, f(p, end, -.38), f(x, y, -.38), c);
        else silver.quad(c, f(x, y, -.38), f(p, end, -.38), a);
      }
      for (let j = 1; j <= 4; j++) {
        const k = j / 5, h = end + k * (y - end);
        silver.strut(f(l + k * (x - l), h, -.34), f(r + k * (x - r), h, -.34), .104);
        frame.strut(f(l + k * (r - l), end, -.256), f(x, y, -.256), .125);
      }
      frame.strut(f(l, end, -.18), f(r, end, -.18), .42, 4, .123);
    }
    sides(wing, (a, b, side, width) => {
      const f = front(a, b), r = width / 2, windows = Math.round(width / 2.13);
      sheet(entry, f, grade, 5.82, -r, r, 0, side * 37, 0, side * 37 + windows, 1);
      for (let i = 0; i < windows; i++) {
        const u = r - width * i / windows;
        const post = i % 4 === 0;
        box(post ? stone : frame, f, u, 3, .081, post ? .62 : .107, 5.66, post ? .84 : .21);
      }
      box(frame, f, 0, 5.71, .093, width, .386, .59);
      box(stone, f, 0, deck - .366, .025, width, .73, .57);
      box(stone, f, 0, deck + .18, -.19, width, .36, .394);
      const spans = Math.max(1, Math.round(width / 16.13));
      for (let i = 0; i < spans; i++) {
        const l = -r + width * i / spans, end = -r + width * (i + 1) / spans;
        if (side === 1 || side === 3 || (side === 7 && i === 0)) {
          wedge(f, l, end, side === 1);
          continue;
        }
        const tall = (side === 0 && i === 1) || (side === 2 && (i === 1 || i === 2))
          || (side === 6 && i === 0) || (side === 4 && i === 1);
        const top = tall ? deck - .56 : 10.15, u = side * 32 + i * 8;
        sheet(sky, f, 5.82, top, l, end, 0, u, 31, u + 8, tall ? 33 : 32);
        if (!tall) {
          pane(stone, f, l, end, top, deck - .56);
          frame.strut(f(l, top, .08), f(end, top, .08), .26, 4, .21);
        }
        for (let k = 0; k < 8; k++) {
          const x = l + (end - l) * k / 8;
          silver.strut(f(x, 5.82, .061), f(x, top, .061), .134);
          if (!tall && k % 4 !== 0) pane(frame, f, x + .11, x + .66, 10.8, 13.4, .045);
        }
      }
      if (side === 0 || side === 2 || side === 6) {
        box(frame, f, 0, 4.14, 1.73, 13.42, .38, 4.22);
        box(warm, f, 0, 3.908, 3.54, 12.61, .091, .133);
        box(stone, f, 0, .079, 2.38, 15.49, .224, 5.39);
        for (const s of pair) {
          silver.strut(f(s * 5.42, grade, 3.44), f(s * 5.42, 4.12, 3.44), .337, 8);
          box(frame, f, s * 2.21, 1.99, .31, 4.19, 3.62, .31);
          pane(clear, f, s * 2.21 - 1.93, s * 2.21 + 1.93, .217, 3.62, .497);
          box(silver, f, s * 2.21, 1.99, .51, .106, 3.46, .15);
        }
      }
    });

    // The equipment enclosure follows the office core, not the street axis.
    const plant = localFace(0, 0, Math.atan2(plot[7][1] - plot[0][1], plot[7][0] - plot[0][0]));
    box(stone, plant, 0, roof + 1.58, -.41, 23.48, 3.16, 9.97);
    box(silver, plant, 0, roof + 3.22, -.41, 23.74, .12, 10.21);
    for (const s of pair) {
      box(louvre, plant, 0, roof + 1.66, s * 5.01 - .41, 19.53, 2.16, .218);
      for (let j = -2; j <= 2; j++) {
        const x = j * 4.79, d = 8.71 * s;
        box(silver, plant, x, roof + .791, d, 4.38, 1.582, 3.22);
        box(frame, plant, x, roof + 1.597, d, 4.12, .086, 2.92);
        for (let k = -3; k <= 3; k++) {
          const u = x + .54 * k;
          silver.strut(plant(u, roof + 1.69, d - 1.41), plant(u, roof + 1.69, d + 1.41), .101);
        }
      }
    }
    for (const [e, n] of [[171, 65], [137, 86], [157, 70], [185, 114]]) {
      const f = front(court(e + 5, n), court(e - 5, n));
      box(frame, f, 0, deck + .63, 0, 8.82, 1.26, 4.64);
      box(louvre, f, 0, deck + 1.293, 0, 8.51, .106, 4.32);
      for (let j = -4; j <= 4; j++) silver.strut(f(j * .96, deck + 1.38, -2.18), f(j * .96, deck + 1.38, 2.18), .133);
    }
    for (const m of [stone, silver, frame, louvre, shade, sky, entry, clear, warm, cool]) m.flush();
    return group();
  },
};
