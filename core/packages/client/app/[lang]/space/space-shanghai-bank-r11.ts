import { SplineCurve, Vector2 } from 'three';
import { block, counterclockwise, front, length, panel, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Northwest tower of Huantong Plaza. Match its solid bowed parapet and
// deep square openings to the middle height in the three-tower particulars.
// Roof, south elevation and relative height against SK Tower:
// https://pdskds021.51cbd.com/static/picture/11.jpg
// https://www.369qyh.com/project/findById6934.htm
// The northwest corner shot records the unfinished podium, triangular glass
// and scaffold. The later shots show the closed crown and north lift shafts.
// https://qyhl-app.oss-cn-beijing.aliyuncs.com/project/1732848989933.jpg
// https://www.dcbbs.com/i-72817.html
// https://www.zhonglun.com/news/trade/14990.html
const way = 862247015;
const grade = .18, deck = grade + 15.69, base = deck + 4.56;
const crown = grade + 99, attic = crown - 7.76, pitch = (attic - base) / 18;

// Along Tongyao Road the street grid turns away from the tower axis. Keep
// the retail wing on that grid and leave the adjoining south courtyard open.
const yard = (e: number, n: number): Point =>
  [-.9 + .9376 * e - .3477 * n, 123.3 - .3477 * e - .9376 * n];

export const bankR11: ShanghaiSite = {
  key: 'bankR11', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huantong Plaza northwest tower', [-2918, 8839], lots, material);
    const plot = outline(way);
    const curve = new SplineCurve(plot.slice(1, 13).map(([x, z]) => new Vector2(x, z)));
    const bow: Plan = curve.getSpacedPoints(15).map(({ x, y }) => [x, y]);
    const ring = [plot[0], ...bow, plot[13]];
    const stone = new Members(g, exteriorFinish(finish('Limestone slab', 0xc7c2b9, .083, .57, .067), 'cladding'));
    const chalk = new Members(g, finish('Pale cast piers', 0xdbd8cf, .099, .53, .069));
    const trim = new Members(g, finish('Brushed reveals', 0xaeb5b9, .48, .33, .059));
    const steel = new Members(g, finish('Graphite window frames', 0x363f4a, .34, .37, .028));
    const shadow = new Members(g, finish('Blue grey recesses', 0x3c5063, .37, .36, .008));
    const pane = new Members(g, architecturalGlass(finish('Low iron reflections', 0x79919f, .46, .17, .001)));
    const lobby = new Members(g, curtain(finish('Podium curtain', 0x507085, .41, .19, .001), 'entrance'));
    const louvre = exteriorFinish(finish('Dark equipment screens', 0x53575b, .28, .45, .028), 'louvre');
    const lit = new Members(g, finish('Muted warm light', 0xe8cc9e, .07, .48, .52));
    const cool = new Members(g, finish('Cool reflected light', 0x96afc2, .1, .51, .31));

    // Spandrels on the arc carry a shadowed soffit and a sloped sill. The
    // front has a continuous datum, while reveal depths differ at the piers.
    function lintel(f: Face, l: number, r: number, y: number, height: number, d: number) {
      const lo = y - height / 2, hi = y + height / 2;
      sheet(stone, f, lo, hi, l, r, d);
      trim.quad(f(l, hi, d), f(r, hi, d), f(r, hi + .06, -.03), f(l, hi + .06, -.03));
      steel.quad(f(l, lo, -.03), f(r, lo, -.03), f(r, lo, d), f(l, lo, d));
    }

    // The hotel is almost dark in the aerial night photographs. Use a
    // small number of recessed lamps and avoid a uniformly glowing grid.
    function bay(f: Face, l: number, r: number, index: number, back: number, split: boolean, close: boolean) {
      const x = (l + r) / 2;
      const width = r - l;
      const recessed = -.14;
      sheet(pane, f, base, attic, l, r, recessed);
      for (let j = 0; j < 18; j++) {
        const h = base + j * pitch;
        const seed = ((index + 11) * (index + 11) * 19 + (j + 5) * (index * 7 + 31) + j * j * 3) % 127;
        const on = seed < 8 && index > 1 && index < 14;
        const backWall = on ? (seed % 3 ? lit : cool) : (seed % 5 ? shadow : steel);
        const d = on ? Math.min(back, -1.71) : back;
        sheet(backWall, f, h, h + pitch, l, r, d);
        trim.quad(f(l, h), f(l, h, d), f(l, h + pitch, d), f(l, h + pitch));
        trim.quad(f(r, h, d), f(r, h), f(r, h + pitch), f(r, h + pitch, d));
        steel.quad(f(l, h + .62), f(r, h + .62), f(r, h + .62, d), f(l, h + .62, d));
        shadow.quad(f(l, h + pitch - .53, d), f(r, h + pitch - .53, d),
          f(r, h + pitch - .53), f(l, h + pitch - .53));
        if (on) {
          const side = seed % 2 ? 1 : -1;
          panel(g, f, [width * .26, pitch - .84, .15], [x + side * width * .36, h + pitch / 2, -.63], trim.material);
          steel.strut(f(l, h + 1.16, -.68), f(r, h + 1.16, -.68), .26, 4, .185);
        }
        lintel(f, l - .095, r + .095, h, split ? 1.53 : 1.27, .344);
        if (split) trim.strut(f(l, h + .93, .035), f(r, h + .93, .035), .095, 4, .117);
      }
      // A narrow central stile runs through both panes, even at dark rooms.
      steel.strut(f(x, base, -.03), f(x, attic, -.03), split ? .216 : .103);
      // A shared vertical reveal belongs to only one of the adjacent bays.
      for (const u of close ? [l, r] : [l]) trim.strut(f(u, base, .068), f(u, attic, .068), .158);
    }

    g.extrude({ points: ring }, deck - .16, .38, steel.material);
    g.extrude({ points: ring }, attic - .41, .56, trim.material);
    g.extrude({ points: ring }, crown - .76, .58, steel.material);

    // The river-facing side is a single long arc. The last bay at the
    // west end sits between a heavy corner post and an inset service slot.
    for (let i = 0; i + 1 < bow.length; i++) {
      const a = bow[i], b = bow[i + 1];
      const f = front(a, b), r = length(a, b) / 2;
      const pier = i === 0 || i === 14 ? 1.01 : .83;
      panel(g, f, [pier, attic - base + .89, .94], [r, (base + attic) / 2, .043], chalk.material);
      if (i === 14)
        panel(g, f, [1.13, attic - base + .89, .94], [-r, (base + attic) / 2, .063], chalk.material);
      bay(f, -r, r, i, i === 0 ? -.43 : -.82, i === 14 || i === 1, i === 0);
      // An uninterrupted deep fascia, capped by a narrow silver drip. The
      // cut at the very end is visible above the western service shaft.
      const slot = i === 14 ? 1.48 : 0;
      sheet(stone, f, attic - .58, crown, -r - .04 + slot, r + .04, .333);
      if (slot) {
        sheet(steel, f, attic - .58, crown, -r, -r + slot, .038);
        panel(g, f, [.163, crown - attic, .59], [slot - r, (attic + crown) / 2, .106], trim.material);
      }
      trim.strut(f(-r, crown, .16), f(r, crown, .16), .513, 4, .201);
      steel.strut(f(-r, attic, .366), f(r, attic, .366), .142, 4, .103);
      sheet(lobby, f, deck, base, -r, r, 0, 158 + i * 3, 0, 161 + i * 3, 1);
      for (const x of [-r / 3, r / 3, r]) steel.strut(f(x, deck, .07), f(x, base, .07), .144);
      if (i % 2 === 0)
        panel(g, f, [.78, base - deck, 1.14], [r, (deck + base) / 2, .057], chalk.material);
    }

    // The flat northeast wall faces the equestrian centre. A recessed bank
    // of paired windows is bracketed by two stair cores with dark slots.
    const f = front(plot[0], plot[1]), w = length(plot[0], plot[1]) / 2;
    const inner = 8.79, spacing = inner / 2;
    for (let i = 0; i < 4; i++) {
      const x = -inner + i * spacing;
      bay(f, x, x + spacing, i + 35, -.96, true, i === 3);
      if (i) panel(g, f, [.91, attic - base, .85], [x, (base + attic) / 2, .094], stone.material);
    }
    panel(g, f, [w * 2, base - deck, .78], [0, (base + deck) / 2, -.03], stone.material);
    panel(g, f, [w * 2, crown - attic + .58, .97], [0, (attic + crown - .58) / 2, -.04], stone.material);
    for (const side of [-1, 1]) {
      const span = w - inner;
      panel(g, f, [span, attic - base, .63], [side * (inner + span / 2), (base + attic) / 2, -.19], stone.material);
      for (const x of [inner + 1.21, inner + 4.96, w - 1.21])
        panel(g, f, [1.26, attic - base + .43, .76], [side * x, (base + attic) / 2, .427], chalk.material);
      panel(g, f, [1.17, attic - base, .14], [side * (inner + 3.17), (base + attic) / 2, .15], louvre);
      const shaft = side * (inner + 9.76);
      for (let i = 0; i < 18; i++) {
        const y = base + (i + .5) * pitch;
        panel(g, f, [4.72, 2.14, .24], [shaft, y, .186], shadow.material);
        for (const offset of [-.79, .79])
          trim.strut(f(shaft + offset, y - 1.08, .35), f(shaft + offset, y + 1.08, .35), .153);
        trim.strut(f(shaft - 2.53, y - 1.13, .38), f(shaft + 2.53, y - 1.13, .38), .53, 4, .13);
      }
    }

    // The west return consists of two planes. The pale blade at the bend
    // stays unbroken from the podium roof up through the solid parapet.
    for (let i = 12; i <= 13; i++) {
      const a = plot[i], b = plot[(i + 1) % plot.length], end = front(a, b), r = length(a, b) / 2;
      panel(g, end, [r * 2, crown - deck, .83], [0, (deck + crown) / 2, -.36], stone.material);
      for (const x of [-r + .87, r - .87])
        panel(g, end, [1.04, attic - deck, .21], [x, (deck + attic) / 2, .085], steel.material);
      if (i === 13) {
        for (let j = 0; j < 18; j++) {
          const y = base + pitch * (j + .5);
          panel(g, end, [7.22, 1.93, .18], [0, y, .143], shadow.material);
          for (const x of [-1.87, 0, 1.87]) trim.strut(end(x, y - .97, .27), end(x, y + .97, .27), .15);
          panel(g, end, [7.45, .23, .57], [0, y - 1.09, .198], chalk.material);
        }
      } else {
        panel(g, end, [1.32, crown - deck, .97], [0, (deck + crown) / 2, .058], chalk.material);
      }
      trim.strut(end(-r, crown - .12, .076), end(r, crown - .12, .076), .33, 4, .24);
    }

    // The ground block follows both street fronts rather than the axis of
    // the upper accommodation. Its clipped corner leaves a covered entry.
    const terrain = counterclockwise([
      yard(9.5, 94), yard(47, 94), yard(82, 96), yard(101, 116), yard(101, 142),
      yard(58, 145), yard(13, 145), yard(1, 136), yard(.6, 121),
    ]);
    g.extrude({ points: terrain }, -1.22, grade + 1.22, steel.material);
    g.extrude({ points: terrain }, deck - .55, .61, trim.material);
    const street = yard(1, 136);
    sides(terrain, (a, b, i, size) => {
      const p = front(a, b), r = size / 2;
      const n = Math.max(3, Math.round(size / 1.76));
      sheet(lobby, p, grade, 5.06, -r, r, 0, i * 23, 0, i * 23 + n, 1);
      for (let j = 0; j < n; j++) {
        const u = r - j * size / n;
        steel.strut(p(u, grade, .061), p(u, 5.21, .061), .155);
      }
      const corner = length(a, street) < .01 || length(b, street) < .01;
      if (corner) {
        panel(g, p, [size, 10.58, .86], [0, 10.31, -.34], stone.material);
        const down = length(a, street) < .01;
        const tip = p(0, down ? 8.67 : 13.31, .165);
        const left = p(-4.86, down ? 14.61 : 6.14, .165), right = p(4.86, down ? 14.61 : 6.14, .165);
        if (down) shadow.triangle(left, tip, right);
        else shadow.triangle(right, tip, left);
        trim.chain([left, tip, right], .175, 4, true);
        for (let j = 1; j < 5; j++) {
          const x = 4.86 * j / 5, y = tip[1] + (left[1] - tip[1]) * j / 5;
          trim.strut(p(-x, y, .262), p(x, y, .262), .117);
        }
        for (const side of [-1, 1])
          trim.strut(p(side * (r - .17), 5.08, .137), p(-side * (r - .17), 15.53, .137), .093);
      } else {
        sheet(shadow, p, 5.07, 10.11, -r, r, 0);
        sheet(pane, p, 5.07, 10.11, -r, r, .091);
        panel(g, p, [size, 5.32, 1.03], [0, 12.9, -.17], stone.material);
        for (let j = 0; j < n; j++) {
          const u = -r + (j + .5) * size / n;
          trim.strut(p(u, 5.16, .177), p(u, 10.2, .177), .124);
          if (j % 6 !== 0) panel(g, p, [.55, 3.12, .13], [u, 12.71, .363], steel.material);
        }
      }
      lintel(p, -r, r, 5.12, .67, .46);
      if (!corner) lintel(p, -r, r, 10.1, .56, .48);
      trim.strut(p(-r, deck, .32), p(r, deck, .32), .64, 4, .28);
      if (size > 25 && a[1] < -18) {
        panel(g, p, [17.6, .32, 3.82], [0, 4.36, 1.83], steel.material);
        panel(g, p, [17.68, .16, 3.98], [0, 4.56, 1.83], trim.material);
        for (const x of [-7.64, 7.64]) panel(g, p, [.53, 4.32, .51], [x, 2.26, 3.18], chalk.material);
        for (const z of [1.2, 3.29]) lit.strut(p(-7.36, 4.17, z), p(7.36, 4.17, z), .108);
      }
    });

    // Low horizontal ventilation shafts on the footprint of the service
    // spine. These stay inside the closed crown from street level.
    panel(g, f, [19.6, .94, 4.32], [1.15, crown + .12, -6.14], trim.material);
    panel(g, f, [19.15, .18, 3.97], [1.15, crown + .61, -6.14], louvre);
    for (let i = -3; i <= 3; i++) {
      const u = 1.15 + i * 2.68;
      trim.strut(f(u, crown + .74, -4.13), f(u, crown + .74, -8.15), .155);
    }
    for (const [x, z] of [yard(20, 104), yard(29, 104), yard(80, 124), yard(89, 124)]) {
      g.box([6.36, 1.08, 4.63], [x, deck + .58, z], trim.material);
      for (const offset of [-1.51, 1.51]) {
        g.beam([x + offset, deck + 1.11, z], [x + offset, deck + 1.42, z], 2.49, steel.material, 2.49, true);
        for (let i = 0; i < 4; i++) {
          const dx = Math.cos(i * Math.PI / 4) * 1.16, dz = Math.sin(i * Math.PI / 4) * 1.16;
          trim.strut([x + offset - dx, deck + 1.44, z - dz], [x + offset + dx, deck + 1.44, z + dz], .072);
        }
      }
    }
    for (const batch of [stone, chalk, trim, steel, shadow, pane, lobby, lit, cool]) batch.flush();
    return group();
  },
};
