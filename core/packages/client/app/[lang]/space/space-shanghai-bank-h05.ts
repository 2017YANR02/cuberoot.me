import { between, block, front, length, panel, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { edgeStrip, sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// B03C-04 at Guozhan and Changqing North roads. OSM supplies the nine
// corners and 11 levels. The construction account records ten occupied
// floors. The recessed roof storey, canopy and equipment are estimates.
// https://www.openstreetmap.org/way/524011550
// https://m.86pla.com/tech_news/detail/21988.html
// Fangda specifies a 40 m cavity on the south and west, plus woven steel
// on the other elevations. The as-built screens stop short of the corner.
// https://www.fangda.com/news/index3238.html
// https://www.siadr.com/projectdetails/5c3d75d4e4d1cc075411de3f/
// https://img.omiaozu.com/upload/buildPic/20170207142250569_x.jpg
const way = 524011550;
const foot = .28, lobby = 12.48, roof = 40.28, cap = 44.38;

export const bankH05: ShanghaiSite = {
  key: 'bankH05', ways: [way],
  build(lots, material, font) {
    const { g, finish, outline, group } = block('Sinotrans Changhang Expo Office', [-1720, 7821], lots, material);
    const stone = new Members(g, exteriorFinish(finish('Pearl granite', 0xcec9be, .09, .57, .034), 'cladding'));
    const alloy = new Members(g, finish('Sunshade blades', 0xb7bcc0, .56, .33, .051));
    const frame = new Members(g, finish('Graphite framing', 0x34424e, .43, .39, .024));
    const glass = new Members(g, curtain(finish('Inner office glazing', 0x577488, .37, .19, .003), 'bluecap'));
    const clear = new Members(g, architecturalGlass(finish('Low-E outer screen', 0xa5bed0, .17, .15, .003)));
    const amber = new Members(g, finish('Warm soffits and offices', 0xffd294, .11, .46, 1.22));
    const ice = new Members(g, finish('Drawn blinds', 0xa4bccb, .19, .41, .49));
    const planting = finish('Green roof margins', 0x617353, .03, .85, .023);
    const name = finish('Red letter faces', 0xb72b39, .19, .36, .61);

    const plot = outline(way);
    const [nw, sw, se, eastReturn, , , , , northReturn] = plot;
    const west = length(nw, sw), south = length(sw, se);
    // Distances up Changqing North Road and along Guozhan Road. These
    // surveyed street faces meet at an obtuse angle, not a right angle.
    const corner = (w: number, s: number): Point => [
      sw[0] + (nw[0] - sw[0]) * w / west + (se[0] - sw[0]) * s / south,
      sw[1] + (nw[1] - sw[1]) * w / west + (se[1] - sw[1]) * s / south,
    ];
    const left = between(nw, northReturn, 2.4 / length(nw, northReturn));
    const right = between(se, eastReturn, 2.4 / length(se, eastReturn));
    const rear = plot.slice(3);
    const apron: Plan = [nw, corner(5.6, 0), corner(0, 5.6), se, ...rear];
    const base: Plan = [left, corner(8, 2.2), corner(2.2, 8), right, ...rear];
    const upper: Plan = [
      left, corner(9.8, 2.2), corner(9.8, 3.55), corner(7.6, 3.55), corner(7.6, 1.65),
      corner(1.65, 1.65), corner(1.65, 7.6), corner(3.55, 7.6), corner(3.55, 9.8),
      corner(2.2, 9.8), right, ...rear,
    ];
    const slab = (points: Plan, lo: number, hi: number, m: Members) =>
      g.extrude({ points }, lo, hi - lo, m.material);
    slab(apron, -.46, foot, stone);
    slab(upper, lobby - .34, lobby, alloy);
    slab(upper, roof - .25, roof, stone);
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    const post = (m: Members, f: Face, x: number, lo: number, hi: number, d: number, w: number) =>
      m.strut(f(x, lo, d), f(x, hi, d), w);

    // A continuous inner weather wall closes the two recesses beside the
    // projecting corner. Keep one UV unit per bay and storey for the
    // city's day/night glass. Recessed blinds remain visible in plain GLB.
    function skin(a: Point, b: Point, edge: number, lo: number, hi: number, rows: number) {
      const f = front(b, a), width = length(a, b), half = width / 2;
      const bays = Math.max(1, Math.round(width / (rows === 3 ? 2.32 : 1.55)));
      const pitch = width / bays, step = (hi - lo) / rows;
      const pivot = rows === 7 && (edge === 4 || edge === 5);
      const reveal = rows === 7 && edge > 0 && edge < 9 && !pivot;
      const offset = edge * 37 + rows * 11;
      if (reveal && bays === 1) {
        sheet(stone, f, lo, hi, -half, half, 0);
        for (let i = 1; i < rows; i++) edgeStrip(frame, f, width, lo + step * i, .02, .064, .087);
        return;
      }
      sheet(glass, f, lo, hi, -half, half, 0, offset, 0, offset + bays, rows);
      for (let i = 0; i < bays; i++) {
        const x = i * pitch - half;
        post(i % 4 === 0 ? alloy : frame, f, x, lo, hi, .072, i % 4 === 0 ? .163 : .083);
      }
      for (let i = 0; i < rows; i++) {
        const y = lo + i * step;
        const major = pivot && (i % 2 === 1 || i === 0);
        edgeStrip(major ? stone : alloy, f, width, y + .1, major ? .24 : .094, major ? .56 : .23, major ? .38 : .14);
        if (width < 4) continue;
        edgeStrip(frame, f, width, y + step - .58, .05, .125, .096);
        for (let j = 0; j < bays; j++) {
          // Switch adjacent desks together, then stagger their shade drops.
          const suite = (edge * 19 + i * 11 + Math.floor((j + i % 2) / 3) * 7) % 17;
          const warm = suite < (rows === 3 ? 7 : 3);
          if (!warm && suite < 14) continue;
          const l = j * pitch - half + .091, r = l + pitch - .182;
          const top = y + step - .66, depth = 1.03 + .24 * ((i * 7 + j * 3 + edge) % 6);
          sheet(warm ? amber : ice, f, top - depth, top, l, r, .023);
          sheet(frame, f, top - .56, top - .5, l, r, .044);
          if (warm && j % 3 !== 0) sheet(frame, f, top - depth, top - depth + .24, l + .13, r - .22, .049);
        }
      }
    }
    base.forEach((p, i) => skin(p, base[(i + 1) % base.length], i, foot, lobby - .34, 3));
    upper.forEach((p, i) => skin(p, upper[(i + 1) % upper.length], i, lobby, roof - .25, 7));

    // Two free-standing trusses carry the outer leaves. A low glass hall
    // turns the corner below seven groups of horizontal aluminium blades.
    function screen(a: Point, b: Point, frames: number) {
      const f = front(b, a), width = length(a, b), half = width / 2, bay = width / frames;
      sheet(clear, f, foot, roof, -half, half, -.058);
      for (let i = 0; i <= frames; i++) {
        const x = bay * i - half;
        post(frame, f, x, foot, roof, -.21, .143);
        if (i < frames) post(alloy, f, x + bay / 2, foot, roof, -.094, .065);
        if (i % 2 === 0) {
          post(alloy, f, x, foot, roof, -.92, .212);
          for (let j = 0; j < 7; j++) {
            const y = lobby + j * (roof - lobby) / 7;
            frame.strut(f(x, y, -2.84), f(x, y, .27), .119);
            frame.strut(f(x, y + 1.63, -.2), f(x, y, -.92), .093);
          }
        }
      }
      for (let j = 1; j <= 3; j++) edgeStrip(alloy, f, width, foot + j * (lobby - foot) / 3, -.083, .17, .108);
      for (let i = 0; i < 7; i++) {
        const y = lobby + (i + 1) * (roof - lobby) / 7;
        edgeStrip(frame, f, width, y - .12, -.19, .38, .23);
        for (let k = 0; k < 6; k++) {
          const h = y - .12 - k * .384;
          box(alloy, f, 0, h, .184, width + .18, .101, .44);
        }
        for (let j = 0; j <= frames; j++) {
          const x = j * bay - half;
          post(frame, f, x, y - 2.1, y - .05, .046, .087);
        }
      }
      edgeStrip(alloy, f, width, roof, -.98, 2.21, .23);
    }
    screen(nw, corner(10, 0), 10);
    screen(corner(0, 10), se, 8);
    for (const [a, b] of [[left, nw], [se, right]]) {
      const f = front(b, a), half = length(a, b) / 2;
      sheet(clear, f, foot, roof, -half, half, 0);
      for (let j = 0; j <= 7; j++) edgeStrip(frame, f, half * 2, lobby + j * (roof - lobby) / 7, .05, .125, .14);
    }

    // Woven screens in the middle of the courtyard elevations. The long
    // frames sit proud of the curtain wall and stop below the roof coping.
    for (const edge of [4, 5, 8]) {
      const a = plot[edge], b = plot[(edge + 1) % plot.length];
      const f = front(b, a), width = length(a, b) * .31;
      for (let i = -4; i <= 4; i++) post(alloy, f, i * width / 8, lobby, roof - .5, .54, i % 4 ? .065 : .19);
      for (let i = 0; i <= 35; i++) {
        const h = lobby + i * (roof - lobby - .5) / 35;
        if (i % 5) sheet(frame, f, h - .044, h + .044, -width / 2, width / 2, .57);
        else edgeStrip(alloy, f, width, h, .48, .161, .13);
      }
    }

    // Diagonal entrance, sheltered by the return of the corner office.
    const door = front(apron[2], apron[1]), doorWidth = length(apron[1], apron[2]);
    sheet(clear, door, foot, lobby - .29, -doorWidth / 2, doorWidth / 2, .018);
    for (const [a, b] of [[corner(10, 0), apron[1]], [apron[2], corner(0, 10)]]) {
      const f = front(b, a), w = length(a, b);
      sheet(clear, f, foot, lobby - .29, -w / 2, w / 2, -.058);
      post(frame, f, 0, foot, lobby - .29, -.11, .095);
      for (let i = 1; i < 3; i++) edgeStrip(alloy, f, w, foot + i * (lobby - foot) / 3, -.083, .17, .108);
    }
    for (const side of [-1, 1]) {
      const x = side * (doorWidth / 2 - .17);
      box(stone, door, x, 6.21, -.27, .44, 11.91, .94);
      post(alloy, door, side * 2.35, foot, lobby - .33, .084, .128);
      for (let i = 0; i < 2; i++) {
        const u = side * (i + .5) * 1.14;
        box(frame, door, u, 1.93, .128, 1.13, 3.31, .094);
        sheet(glass, door, foot + .13, 3.48, u - .505, u + .505, .193, i + 3, 0, i + 4, 1);
        post(alloy, door, u - side * .4, 1.19, 2.48, .295, .052);
      }
    }
    for (let i = 0; i < 15; i++) edgeStrip(frame, door, doorWidth - .46, 4.2 + .52 * i, .18, .26, .116);
    for (let i = -3; i <= 3; i++) box(amber, door, i * .92, 7.68, -.65, .105, 7.11, .18);
    box(alloy, door, 0, 3.81, .71, 6.41, .31, 2.92);
    box(amber, door, 0, 3.635, 1.91, 5.88, .076, .111);
    for (const [i, w] of [7.16, 6.85, 6.54].entries()) {
      box(stone, door, 0, -.2 + i * .048, 1.29 - .385 * i, w, .76, 1.13);
    }

    // One setback service level under the projecting, unequal roof wings.
    const crown: Plan = [
      between(left, northReturn, .075), corner(3.83, 3.83), between(right, eastReturn, .13),
      eastReturn, ...plot.slice(4),
    ];
    crown.forEach((a, i) => skin(a, crown[(i + 1) % crown.length], i, roof, cap, 1));
    const eaves: Plan = [nw, corner(.32, .32), se, ...rear];
    slab(eaves, cap, cap + .39, stone);
    for (const i of [0, 1]) {
      const a = eaves[i], b = eaves[i + 1], f = front(b, a), w = length(a, b);
      edgeStrip(alloy, f, w, cap + .24, .085, .195, .23);
      for (let j = 1; j < 11; j++) {
        const x = (j / 11 - .5) * w;
        box(frame, f, x, cap - .04, -1.52, .057, .109, 2.92);
        box(amber, f, x, cap - .114, -.795, .156, .055, .179);
      }
    }
    // The SINOTRANS wall faces Changqing North Road, at the north end.
    const sign = front(sw, nw), sx = 2.86 - west / 2;
    box(stone, sign, sx, 43.18, -2.1, 5.12, 9.72, 1.24);
    box(frame, sign, sx, 46.81, -1.395, 4.69, .98, .198);
    wordmark(g, sign, font, 'SINOTRANS', [sx, 46.81, -1.257], 4.41, .57, name,
      { weight: 0, depth: .077, curveSegments: 1, slant: .18 });

    const plant = cap + .39;
    for (const [x, z, w, d, h] of [[-21, -6, 7, 11, 3.24], [-13, 10, 10, 6, 2.72], [10, 1, 13, 7, 3.54]]) {
      g.box([w, h, d], [x, plant + h / 2, z], stone.material);
      g.box([w + .4, .23, d + .4], [x, plant + h + .115, z], alloy.material);
      for (const side of [-1, 1]) {
        const facade: Face = (u, y, out = 0) => [x + side * u, y, z + side * (d / 2 + out)];
        for (let i = 1; i < 9; i++) edgeStrip(frame, facade, w * .78, plant + h * i / 10, .063, .151, .132);
      }
      for (const u of [-1, 1]) {
        const px = x + u * w * .22;
        g.box([2.62, .42, 2.62], [px, plant + h + .41, z], frame.material);
        for (let i = 0; i < 6; i++) {
          const t = Math.PI * i / 6, dx = 1.18 * Math.cos(t), dz = 1.18 * Math.sin(t);
          alloy.strut([px - dx, plant + h + .642, z - dz], [px + dx, plant + h + .642, z + dz], .064);
        }
      }
    }
    for (const i of [0, 1, 4, 5, 8]) {
      const a = eaves[i], b = eaves[(i + 1) % eaves.length], f = front(b, a), w = length(a, b);
      edgeStrip(stone, f, w, plant + .19, -.14, .26, .39);
      panel(g, f, [w - 4.3, .185, 1.47], [0, plant + .092, -1.145], planting);
    }
    for (const m of [stone, alloy, frame, glass, clear, amber, ice]) m.flush();
    return group();
  },
};
