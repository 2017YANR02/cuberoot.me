import { block, front, length, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Yaohua Binjiang, plot 16-1, southern row by Jiyang Road. The MEP
// contractor gives 27–31 floors for the six blocks. The east end appears
// lower than its neighbour in the housing bureau's view from the south.
// https://www.shanghai.gov.cn/gwk/search/content/37a7720948944fd0a14568dffd1a80c0
// https://www.quntan.cn/content-51-194-1.html
// https://imagepphcloud.thepaper.cn/pph/image/225/203/116.jpg
// https://img.jiemian.com/101/original/20211216/163962490454221800.jpeg
// https://static.zhoudaosh.com/files/himages/2021/20211219/d378855a91cf7f549b389dcbf253689b.jpg
const way = 862247012;
const grade = .18, transfer = grade + 4.16, pitch = 2.99, rows = 26;
const roof = transfer + rows * pitch, core = 3.27, shoulder = 16.45;
const signs = [-1, 1] as const;

export const bankX04: ShanghaiSite = {
  key: 'bankX04', ways: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('Yaohua Binjiang southeast apartments', [-2467, 9011], lots, material);
    const [sw, nw, ne, se] = outline(way);
    const south = front(se, sw), north = front(nw, ne);
    const half = length(sw, se) / 2, depth = length(sw, nw);
    const stone = new Members(g, exteriorFinish(finish('Buff stone', 0xd9c5a6, .053, .58, .072), 'cladding'));
    const trim = new Members(g, finish('Pale reveals', 0xeee2c9, .036, .66, .068));
    const bronze = new Members(g, finish('Dark bronze frames', 0x453f3a, .39, .35, .024));
    const vent = new Members(g, exteriorFinish(finish('Service louvres', 0x746d64, .26, .51, .036), 'louvre'));
    const windows = new Members(g, curtain(finish('Apartment windows', 0x566775, .44, .215, .001), 'apartment'));
    const lobby = new Members(g, curtain(finish('Vestibule', 0x4b5d63, .34, .245, .001), 'entrance'));
    const glass = new Members(g, architecturalGlass(finish('Clear panes', 0x8598a3, .38, .214, .001)));
    const glow = new Members(g, finish('Interior lights', 0xffd49a, .074, .53, 1.16));

    function box(m: Members, f: Face, x: number, w: number, y0: number, y1: number, back: number, out: number) {
      panel(g, f, [w, y1 - y0, out - back], [x, (y0 + y1) / 2, (out + back) / 2], m.material);
    }

    // Stone sill and horizontal returns span whole stacks. Vertical ribs
    // cross in front, leaving the paired balcony openings deep in shade.
    function course(f: Face, x: number, w: number, y: number, h: number, back: number, out: number, m = stone) {
      const l = x - w / 2, r = x + w / 2, t = y + h;
      sheet(m, f, y, t, l, r, out);
      trim.quad(f(l, t, out), f(r, t, out), f(r, t, back), f(l, t, back));
      vent.quad(f(l, y, back), f(r, y, back), f(r, y, out), f(l, y, out));
    }

    function loggia(x: number, y: number, i: number, seed: number) {
      const l = x - 1.39, r = x + 1.39;
      // A few open blinds reveal the adjoining room, a side wall and a
      // low cabinet through clear glass. Other rooms use the city shader.
      if ((i * 13 + seed * 7) % 23 < 3) {
        sheet(glass, south, y + .55, y + pitch, l, r, -.87);
        sheet(glow, south, y + 1.18, y + 2.74, l + .15, r - .11, -1.77);
        const left = (i + seed) % 2 ? l : r - .84;
        sheet(trim, south, y + .56, y + 2.89, left, left + .84, -1.23);
        sheet(bronze, south, y + .56, y + 1.33, l, r, -1.51);
      } else {
        sheet(windows, south, y + .55, y + pitch, l, r, -1.32, seed, i, seed + 2, i + 1);
      }
      bronze.strut(south(l, y + 1.26, -.13), south(r, y + 1.26, -.13), .067);
      for (const dy of [.81, 1.02]) sheet(bronze, south, y + dy, y + dy + .047, l, r, -.15);
      sheet(bronze, south, y + .54, y + 1.26, x - .032, x + .032, -.15);
      if ((i * 7 + seed) % 8 < 2) {
        const side = i % 2 ? l + .55 : r - .55;
        box(vent, south, side, .91, y + .58, y + 1.15, -.93, -.41);
        sheet(trim, south, y + 1.06, y + 1.15, side - .44, side + .44, -.39);
      }
    }

    function plantRoof(x: number, top: number, end: number) {
      const r = .72;
      // Upstanding fan cowl and inner rim on each air-handling unit.
      for (const d of [-1.5, 1.5]) {
        const cx = x + d;
        box(vent, south, cx, 2.13, top + .35, top + 1.34, -4.47, -2.63);
        box(trim, south, cx, 2.24, top + 1.34, top + 1.5, -4.52, -2.55);
        const centre = south(cx, top + 1.56, -3.57);
        const rim = (j: number, h: number) => south(cx + r * Math.sin(j * Math.PI / 6), top + h, -3.57 + r * Math.cos(j * Math.PI / 6));
        for (let j = 0; j < 12; j++) {
          bronze.triangle(centre, rim(j, 1.69), rim(j + 1, 1.69));
          vent.quad(rim(j, 1.5), rim(j + 1, 1.5), rim(j + 1, 1.69), rim(j, 1.69));
        }
      }
      const edge = Math.sign(x) * (half - .28);
      const inner = Math.sign(x) * (core + .37);
      const railY = top + 1.3;
      for (const h of [railY - .46, railY]) {
        bronze.chain([south(end - Math.sign(x) * 1.65, h, -.25), south(edge, h, -.25),
          south(edge, h, -depth + .29), south(inner, h, -depth + .29)], .077);
      }
      for (let j = 0; j < 6; j++) {
        const out = -.25 - j * (depth - .54) / 5;
        const u = edge + (inner - edge) * (j + 1) / 6;
        bronze.strut(south(edge, top + .26, out), south(edge, railY, out), .084);
        bronze.strut(south(u, top + .27, -depth + .29), south(u, railY, -depth + .29), .084);
      }
      for (const d of [0, 1.65]) {
        const u = end - Math.sign(x) * d;
        bronze.strut(south(u, top + .26, -.25), south(u, railY, -.25), .084);
      }
    }

    // In the aerial view the shorter slab has two sets of paired loggias,
    // a narrow central seam and dark double-floor bands beyond the piers.
    const bay = (shoulder - core) / 4;
    for (const s of signs) {
      const n = s < 0 ? rows : rows - 1;
      const top = transfer + n * pitch;
      const mid = s * (core + shoulder) / 2, end = s * (half + shoulder) / 2;
      const seed = s < 0 ? 73 : 123;
      box(stone, south, s * (half + core) / 2, half - core, transfer, top, -depth + .59, -1.84);
      for (let j = 0; j <= 4; j++) {
        const outside = j === 0 || j === 4;
        box(stone, south, s * (core + j * bay), outside ? .69 : .56, transfer, top + .19, -1.88, outside ? .29 : .12);
      }
      box(stone, south, s * (half - .27), .53, transfer, top, -1.91, -.18);
      for (let i = 0; i < n; i++) {
        const y = transfer + i * pitch;
        const pair = i > 4 && i < n - 4 && i % 2 === 1;
        const head = i >= n - 3;
        course(south, mid, shoulder - core, y, .58, -1.87, head ? -.06 : .032, head && i === n - 2 ? vent : stone);
        for (const j of [0, 3]) {
          const x = s * (core + (j + .5) * bay);
          const u = seed + j * 3;
          sheet(windows, south, y + .58, y + pitch, x - 1.38, x + 1.38, -.19, u, i, u + 2, i + 1);
          sheet(bronze, south, y + .58, y + pitch, x - .048, x + .048, -.135);
          sheet(bronze, south, y + 1.04, y + 1.113, x - 1.36, x + 1.36, -.105);
        }
        for (const j of [1, 2]) loggia(s * (core + (j + .5) * bay), y, i, seed + j * 3);
        const w = half - shoulder - .84, x = end - s * .09;
        course(south, x, w, y, pair ? .86 : .53, -1.86, -.37, pair ? bronze : stone);
        const sill = y + (pair ? .86 : .53);
        sheet(windows, south, sill, y + pitch, x - w / 2, x + w / 2, -.52, seed + 15, i, seed + 18, i + 1);
        for (const u of [x - w / 6, x + w / 6]) {
          sheet(bronze, south, sill, y + pitch, u - .042, u + .042, -.452);
        }
        sheet(bronze, south, y + 1.09, y + 1.18, x - w / 2, x + w / 2, -.447);
      }

      // One screen rises above each paired stack. The open first row is
      // visible against the sky from below, with the plant set back.
      box(trim, south, mid, shoulder - core + .88, top, top + .36, -depth + .18, .41);
      box(stone, south, mid, shoulder - core + .65, top + 2.18, top + 3.29, -.39, .19);
      for (let j = 0; j <= 4; j++) {
        box(stone, south, s * (core + j * bay), j % 2 ? .42 : .65, top + .31, top + 2.23, -.39, .19);
      }
      box(bronze, south, mid, shoulder - core + .74, top + 3.29, top + 3.43, -.46, .23);
      box(stone, south, mid, 7.75, top + .32, top + 2.83, -10.65, -5.41);
      box(trim, south, mid, 8.16, top + 2.81, top + 3.04, -10.87, -5.22);
      box(vent, south, mid, 5.82, top + 1.01, top + 2.51, -5.46, -5.35);
      box(trim, south, end, half - shoulder, top, top + .3, -depth, -.14);
      plantRoof(mid, top, end);
    }

    // The centre slot is recessed between the apartment wings. Narrow
    // openings continue the two-storey rhythm up to the central plant.
    box(stone, south, 0, core * 2, transfer, roof - .59, -depth + .57, -1.89);
    box(stone, south, 0, .55, transfer, roof - .5, -1.95, -.63);
    for (let i = 0; i < rows; i++) {
      const y = transfer + i * pitch;
      course(south, 0, core * 2, y, .71, -1.94, -.74, i % 2 ? vent : stone);
      for (const s of signs) {
        const x = s * 1.67, u = 157 + s * 3;
        sheet(windows, south, y + .71, y + pitch, x - 1.42, x + 1.42, -.99, u, i, u + 2, i + 1);
        sheet(bronze, south, y + .7, y + pitch, x - .065, x + .065, -.93);
      }
    }
    box(trim, south, 0, core * 2 + .48, roof - .63, roof + .14, -depth, -.5);

    // The exposed west gable is the principal face from across the river.
    // Deep jambs isolate three window stacks from the mechanical louvres.
    for (const s of signs) {
      const f = s < 0 ? front(sw, nw) : front(ne, se);
      const n = s < 0 ? rows : rows - 1;
      const top = transfer + n * pitch;
      for (const x of [-5.62, -2.92, -.15, 2.67, 5.34]) {
        box(stone, f, x * -s, x === 5.34 ? 2.64 : .81, transfer, top, -.61, .31);
      }
      for (let i = 0; i < n; i++) {
        const y = transfer + i * pitch;
        const terminal = i >= n - 3 || i <= 1;
        course(f, .88 * s, 10.41, y, .78, -.11, .205);
        if (terminal || i % 2 === 1) {
          course(f, .88 * s, 10.63, y + .52, .19, .193, .395, terminal ? trim : stone);
        }
        for (const [j, x] of [-4.27, -1.54, 1.26].entries()) {
          const u = 209 + s * 12 + j * 2;
          const c = -s * x, l = c - 1, r = c + 1;
          if ((u + i * 17) % 19 < 2) {
            sheet(glass, f, y + .78, y + pitch, l, r, .165);
            sheet(glow, f, y + 1.26, y + 2.71, l + .06, r - .06, .071);
            const blind = (i + j) % 2 ? l : c + .25;
            sheet(trim, f, y + .81, y + pitch, blind, blind + .75, .109);
          } else {
            sheet(windows, f, y + .78, y + pitch, l, r, .079, u, i, u + 2, i + 1);
          }
          // The top pair of courses has a deep, dark lintel and a finer
          // upper transom. Keep the lower window heads in the stone plane.
          if (i >= n - 2) {
            course(f, c, 1.98, y + 2.72, .27, .076, .21, bronze);
            sheet(trim, f, y + 2.15, y + 2.224, l, r, .21);
          }
          sheet(bronze, f, y + .78, y + pitch, c - .04, c + .04, .217);
          sheet(bronze, f, y + 1.15, y + 1.233, l, r, .221);
        }
        sheet(vent, f, y + .79, y + 2.81, -s * 3.53 - .5, -s * 3.53 + .5, .078);
      }
      box(trim, f, 0, depth, top - .04, top + .36, -.61, .46);
    }

    // Kitchens flank the broad rear stair and lift enclosure. The central
    // slot contains the return grilles and a staggered half-landing light.
    for (const s of signs) {
      const n = s < 0 ? rows - 1 : rows;
      const x = s * (half + core) / 2, top = transfer + n * pitch;
      const step = (half - core) / 5;
      for (let j = 0; j <= 5; j++) {
        box(stone, north, s * (core + j * step), j % 2 ? .94 : 1.27, transfer, top, -.73, .13);
      }
      for (let i = 0; i < n; i++) {
        const y = transfer + pitch * i;
        course(north, x, half - core, y, 1.03, -.62, .016);
        for (let j = 0; j < 5; j++) {
          const u = 254 + s * 23 + j * 3;
          const a = s * (core + step * (j + .5));
          sheet(j === 2 ? vent : windows, north, y + 1.03, y + pitch, a - 1.23, a + 1.23, -.22, u, i, u + 2, i + 1);
          if (j !== 2) sheet(bronze, north, y + 1.03, y + pitch, a - .053, a + .053, -.184);
        }
      }
      box(trim, north, x, half - core + .9, top - .01, top + .41, -.83, .22);
    }
    box(stone, north, 0, 7.24, grade, roof + 1.47, -1.73, .92);
    box(trim, north, 0, 7.51, roof + 1.47, roof + 1.77, -1.81, 1.07);
    for (let i = 0; i < rows; i++) {
      const y = transfer + i * pitch;
      sheet(vent, north, y + .27, y + 2.68, -2.89, -1.12, .99);
      sheet(windows, north, y + 1.26, y + 3.13, .54, 2.76, 1.015, 303, i, 305, i + 1);
    }

    // Continuous transfer beam above an open plinth with two short
    // colonnades. Carry the central lobby and both outer bays below grade.
    box(vent, south, 0, 2 * half + 1, -1.14, grade, -depth - 1.34, 1.21);
    box(stone, south, 0, 2 * half + .59, transfer - .57, transfer + .038, -depth - .34, .35);
    box(trim, south, 0, 2 * half + .74, transfer - .63, transfer - .42, -depth - .41, .46);
    for (const x of [-19.34, -15.91, -9.86, -3.29, 3.29, 9.86, 15.91, 19.34]) {
      for (const out of [-depth + 1.64, -1.44]) {
        box(stone, south, x, .97, grade - .1, transfer - .45, out - .6, out + .6);
        box(vent, south, x, 1.14, grade, grade + .41, out - .67, out + .67);
      }
    }
    box(bronze, south, 0, 9.84, grade - .13, transfer - .48, -depth + .42, -2.12);
    sheet(lobby, south, grade, transfer - .62, -4.81, 4.81, -2.07, 8, 0, 14, 1);
    sheet(lobby, north, grade, transfer - .63, -2.34, 2.34, .986, 18, 0, 22, 1);
    box(vent, north, 0, 5.62, 3.22, 3.41, .88, 2.72);
    box(trim, north, 0, 5.79, 3.4, 3.61, .84, 2.82);
    box(stone, north, 0, 5.89, -.94, grade + .018, 1.23, 3.19);
    box(bronze, north, 0, 4.78, 2.6, 2.71, .974, 1.11);
    box(bronze, south, 0, 9.65, 2.6, 2.71, -2.14, -1.93);
    box(vent, south, 0, 9.64, grade, grade + .21, -2.15, -1.91);
    for (const x of [-2.36, -1.18, 0, 1.18, 2.36]) {
      box(bronze, north, x, .092, grade, 3.23, .954, 1.15);
    }
    for (const s of signs) {
      box(trim, north, s * 2.56, .34, grade, 3.24, .95, 1.52);
      box(glow, north, s * 2.56, .11, 1.41, 2.62, 1.51, 1.57);
      const x = s * .16;
      trim.chain([south(x, .92, -2.08), south(x, .92, -1.83), south(x, 1.94, -1.83), south(x, 1.94, -2.08)], .048);
      trim.chain([north(x, .92, .97), north(x, .92, 1.23), north(x, 1.94, 1.23), north(x, 1.94, .97)], .048);
      box(bronze, south, s * 2.73, .102, 3.44, transfer - .58, -1.62, 2.54);
      for (const x of [6.42, 12.8, 17.57]) {
        box(glow, south, x * s, .64, transfer - .687, transfer - .62, -2.13, -1.77);
      }
    }
    for (const x of [-3.24, -1.62, 0, 1.62, 3.24]) {
      box(bronze, south, x, .086, grade, transfer - .61, -2.14, -1.92);
    }
    box(vent, south, 0, 6.12, 3.04, 3.26, -2.2, 2.98);
    box(trim, south, 0, 6.25, 3.23, 3.46, -2.21, 3.05);
    for (const x of [-2.42, 0, 2.42]) {
      box(glow, south, x, .74, 2.987, 3.06, 1.94, 2.18);
    }
    box(stone, south, 0, 6.61, -.87, grade + .014, .82, 2.92);
    box(vent, south, 0, 6.91, -.92, grade - .078, 2.9, 3.34);
    for (const batch of [stone, trim, bronze, vent, windows, glass, lobby, glow]) batch.flush();
    return group();
  },
};
