import type { Material } from 'three';
import { block, front, length, offsetPoint, panel, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// First east slab immediately south of Dezhou Road, Jiyang No. 1.
// https://www.openstreetmap.org/way/862247332
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214332/439058
// The aerial shows one long ridge with four roof openings, a continuous
// south face and shorter north wall between the returns at the two ends.
// The Dezhou Road units are six-storey walk-ups. The neighbouring lane's
// section supplies the estimated floor pitch and oxide-coloured base.
// https://www.taiwu.com/zufang/TWZ2026103100349-1.html
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
const way = 862247332;

export const bankAD10: ShanghaiSite = {
  key: 'bankAD10', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang Dezhou Road east slab', [-2056, 9497], lots, material);
    const render = exteriorFinish(finish('Straw render', 0xe7d6ab, .022, .87, .043), 'dash');
    const oxide = exteriorFinish(finish('Venetian red base', 0xae5749, .018, .832, .04), 'dash');
    const clay = exteriorFinish(finish('Oxidised tile', 0x9e4638, .04, .704, .045), 'tile');
    const stone = finish('Cement caps', 0xaaa79d, .064, .72, .057);
    const alloy = finish('Ivory sashes', 0xf3eedc, .29, .413, .077);
    const iron = finish('Dark zinc', 0x414d50, .428, .462, .028);
    const panes = new Members(g, curtain(finish('Sliding panes', 0x4f6471, .37, .286, .002), 'apartment'));
    const cloth = new Members(g, finish('Roller blinds', 0x949992, .173, .542, .095));
    const amber = new Members(g, finish('Interior curtains', 0xffcf90, .064, .523, .672));
    const roof = new Members(g, clay), light = new Members(g, alloy), grey = new Members(g, stone), dark = new Members(g, iron);
    const ring = outline(way), wrap = [ring[7], ...ring, ring[0]];
    const lip = (d: number) => ring.map((_, i) => offsetPoint(wrap, i + 1, -d));
    const edges = ring.map((p, i) => front(p, ring[(i + 1) % ring.length]));
    const face = (i: number) => edges[i];
    const span = (i: number) => length(ring[i], ring[(i + 1) % 8]);
    const north = face(6), south = face(2);
    const floor = .35, pitch = 2.8, base = floor + pitch * 2, eave = floor + pitch * 6;
    const box = (f: Face, m: Material, u: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [u, y, z], m);
    g.extrude({ points: lip(.755) }, -.538, .707, stone);
    g.extrude({ points: lip(.124) }, .169, floor - .169, iron);
    const plaster = new Members(g, render), brick = new Members(g, oxide);
    type Cut = { l: number; r: number; low: number; high: number };
    const cuts = edges.map(() => Array.from({ length: 6 }, (): Cut[] => []));
    const outlineRoof = lip(.367);
    g.extrude({ points: outlineRoof }, eave - .173, .173, alloy);

    // Keep the half-depth east and west shoulders out of the main roof.
    // A short flat coping meets the hipped ends at each re-entrant corner.
    const high = (p: Point): Vec3 => [p[0], eave, p[1]];
    const west = span(4), east = span(0), half = span(2) / 2;
    const nw = high(outlineRoof[6]), ne = high(outlineRoof[7]);
    const sw = south(-half + west - .308, eave, .367), se = south(half - east + .291, eave, .367);
    const left = north(span(6) / 2 - 3.389, 19.4, -5.787);
    const right = north(-span(6) / 2 + 3.376, 19.4, -5.787);
    roof.quad(nw, left, right, ne);
    roof.quad(se, right, left, sw);
    roof.triangle(ne, right, se);
    roof.triangle(sw, left, nw);
    roof.chain([nw, left, right, ne], .158);
    roof.strut(sw, left, .138);
    roof.strut(se, right, .138);
    for (let i = 0; i < ring.length; i++) {
      const f = face(i), w = span(i) / 2;
      dark.strut(high(outlineRoof[i]), high(outlineRoof[(i + 1) % 8]), .127);
      for (const y of [floor + pitch, base, floor + 4 * pitch]) {
        grey.strut(f(-w, y, .032), f(w, y, .032), .109, 4, y === base ? .154 : .075);
      }
    }
    for (const [x, w] of [[-half + west / 2, west], [half - east / 2, east]]) {
      box(south, stone, x, eave + .045, -2.99, w - .163, .095, 5.818);
      box(south, alloy, x, eave + .136, -.074, w - .115, .165, .167);
      box(south, alloy, x, eave + .131, -5.91, w - .115, .154, .151);
      box(south, alloy, x + Math.sign(x) * (w / 2 - .121), eave + .142, -3.03, .133, .186, 5.759);
    }

    // Flat-topped vent hoods, with splayed cheeks and grilles, alternate
    // with the small south-facing roof lights.
    function hood(f: Face, x: number, halfWidth: number) {
      const v = (a: number, h: number, run = 1.34) => f(x + a, eave + h, -run);
      const l = -halfWidth, r = halfWidth;
      light.quad(v(l, .46), v(r, .46), v(r, 1.28), v(l, 1.28));
      light.triangle(v(l, .46), v(l, 1.28), v(l, 1.461, 3.81));
      light.triangle(v(r, .46), v(r, 1.461, 3.81), v(r, 1.28));
      roof.quad(v(l - .123, 1.315, 1.183), v(r + .123, 1.315, 1.183),
        v(r + .091, 1.475, 3.972), v(l - .091, 1.475, 3.972));
      light.strut(v(l - .137, 1.272, 1.19), v(r + .137, 1.272, 1.19), .107);
      sheet(dark, f, eave + .709, eave + 1.191, x + l + .134, x + r - .134, -1.326);
      for (const h of [.854, 1.017]) grey.strut(v(l + .132, h, 1.306), v(r - .132, h, 1.306), .052);
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * span(6) / 4;
      hood(north, x, .803);
      hood(south, x + .576, .602);
    }

    function sash(f: Face, x: number, low: number, width: number, h: number, out: number, room: number, k: number) {
      const l = x - width / 2, r = x + width / 2, high = low + h;
      const state = (room * 13 + k * 11 + room * k + 5 * k * k) % 31;
      const shade = state < 4 ? amber : state < 9 ? cloth : panes;
      const reveal = out === 0 ? .25 : .126;
      if (out === 0) {
        cuts[edges.indexOf(f)][k].push({ l, r, low, high });
        out = -reveal;
      }
      sheet(dark, f, low - .047, high + .048, l - .063, r + .063, out + .017);
      sheet(shade, f, low, high, l, r, out + .026, room * 4, k, room * 4 + 2, k + 1);
      // Return the jambs and head to the outside edge of the concrete sill.
      const v = (u: number, y: number, d: number) => f(u, y, out + d);
      light.quad(v(l, low, .024), v(l, high, .024), v(l, high, reveal), v(l, low, reveal));
      light.quad(v(r, low, reveal), v(r, high, reveal), v(r, high, .024), v(r, low, .024));
      grey.quad(v(l, high, .024), v(r, high, .024), v(r, high, reveal), v(l, high, reveal));
      sheet(light, f, low, high, x - .036, x + .036, out + .067);
      grey.quad(v(l, low, .012), v(l, low, reveal + .088), v(r, low, reveal + .088), v(r, low, .012));
      sheet(grey, f, low - .089, low, l, r, out + reveal + .088);
      if (k === 0 && width > 1.6) {
        for (const bar of [.2, .4, .6, .8]) {
          sheet(dark, f, low, low + .681, l + width * bar - .018, l + width * bar + .018, out + reveal + .025);
        }
        sheet(dark, f, low + .657, low + .708, l, r, out + reveal + .026);
      }
    }
    function ac(f: Face, x: number, y: number) {
      box(f, stone, x, y, .232, .797, .491, .477);
      sheet(dark, f, y - .184, y + .184, x - .30, x + .095, .481);
    }
    function pipe(f: Face, u: number) {
      grey.chain([f(u, .267, .319), f(u, .551, .132), f(u, eave - .341, .132), f(u, eave, .343)], .113);
    }

    // Four north stairs split the run of kitchens. Half-landings sit
    // between the flats, above the narrow fanlights in the entrance doors.
    for (let unit = 0; unit < 4; unit++) {
      const x = (unit - 1.5) * span(6) / 4;
      box(north, oxide, x, (base - .476) / 2, .323, 2.456, base + .476, .658);
      box(north, render, x, base + (eave - base) / 2, .323, 2.456, eave - base, .658);
      box(north, alloy, x, eave - .104, .378, 2.783, .185, .932);
      for (let k = 0; k < 6; k++) {
        const y = floor + k * pitch;
        if (k) sash(north, x, y + .059, 1.41, 1.632, .653, 13 + unit, k);
        for (const sign of [-1, 1]) {
          const room = 25 + unit * 6 + sign;
          sash(north, x + sign * 2.386, y + 1.151, 1.082, 1.158, 0, room, k);
          sash(north, x + sign * 4.733, y + .892, 1.536, 1.451, 0, room + 19, k);
          if ((k + room) % 5 === 0) ac(north, x + sign * 4.229, y + .471);
        }
      }
      box(north, iron, x, floor + 1.147, .695, 1.755, 2.294, .121);
      sheet(panes, north, floor + .344, floor + 1.882, x - .764, x + .764, .764, unit * 4, 0, unit * 4 + 2, 1);
      sheet(amber, north, floor + 1.971, floor + 2.172, x - .774, x + .774, .766);
      box(north, alloy, x, floor + .953, .785, .075, 1.883, .068);
      box(north, stone, x, 2.799, 1.213, 2.84, .213, 1.698);
      box(north, alloy, x, 2.898, 1.302, 3.02, .093, 1.831);
      box(north, stone, x, -.064, 1.448, 2.608, .828, 1.701);
      box(north, stone, x, -.125, 2.492, 2.608, .649, .408);
      const turn = unit % 2 ? -1 : 1, entrance = x + turn * 1.26, toe = x + turn * 5.3;
      grey.strut(north(entrance, floor - .142, 1.531), north(toe, -.095, 1.531), 1.24, 4, .284);
      box(north, stone, toe, -.206, 1.531, .218, .504, 1.249);
      for (const z of [.967, 2.092]) {
        dark.chain([north(entrance, floor, z), north(entrance, floor + .82, z),
          north(toe, .874, z), north(toe, .042, z)], .057);
      }
      pipe(north, x + 1.577);
    }

    // South has eight sunrooms interleaved with recessed living-room pairs.
    // Share piers across levels but let individual households enclose or
    // shade their bays independently.
    const bay = span(2) / 16;
    for (let j = 0; j < 16; j++) {
      const x = (j - 7.5) * bay, room = 71 + j;
      const balcony = j % 4 === 0 || j % 4 === 3;
      if (balcony) {
        for (const side of [-1, 1]) {
          box(south, render, x + side * (bay / 2 - .144), (floor + eave) / 2, .525, .169, eave - floor, 1.059);
        }
        box(south, alloy, x, eave - .104, .51, bay - .062, .21, 1.294);
      }
      for (let k = 0; k < 6; k++) {
        const y = floor + k * pitch;
        if (!balcony) {
          sash(south, x, y + .793, 2.095, 1.582, 0, room, k);
          if ((k + room) % 3 !== 1) ac(south, x + (j % 2 ? .609 : -.609), y + .379);
          continue;
        }
        const l = x - bay / 2 + .226, r = x + bay / 2 - .226;
        const state = (room * 7 + k * room + k * k * 5) % 19;
        const open = state === 5 || state === 9;
        const z = open ? .084 : .931;
        const a = l - .081, b = r + .081;
        grey.quad(south(a, y + .143), south(a, y + .143, 1.135), south(b, y + .143, 1.135), south(b, y + .143));
        grey.quad(south(a, y), south(b, y), south(b, y, 1.135), south(a, y, 1.135));
        sheet(grey, south, y, y + .143, a, b, 1.135);
        sheet(k < 2 ? brick : plaster, south, y + .143, y + .916, a, b, 1.068);
        grey.quad(south(a, y + .143, .894), south(a, y + .916, .894), south(b, y + .916, .894), south(b, y + .143, .894));
        light.strut(south(l - .12, y + .937, .984), south(r + .12, y + .937, .984), .213, 4, .105);
        const cut = state < 7 ? (state % 3) + 1 : 0;
        const mid = l + (r - l) * cut / 4;
        if (cut) sheet(state < 3 ? amber : cloth, south, y + .948, y + 2.777, l, mid, z);
        sheet(panes, south, y + .948, y + 2.777, mid, r, z, room * 4 + cut, k, room * 4 + 4, k + 1);
        for (const s of [l + (r - l) / 4, x, r - (r - l) / 4]) {
          sheet(light, south, y + .951, y + 2.772, s - .035, s + .035, z + .031);
        }
        light.strut(south(l, y + 2.312, z + .04), south(r, y + 2.312, z + .04), .069);
        if (open) dark.strut(south(l, y + 1.164, 1.031), south(r, y + 1.164, 1.031), .053);
        if ((k + j) % 4 === 1) {
          const h = y + 1.002;
          dark.chain([south(l, h, 1.01), south(l, h, 1.81), south(r, h, 1.81), south(r, h, 1.01)], .046);
        }
      }
      if (j % 4 === 1) pipe(south, x - bay / 2 + .228);
    }
    // The two short returns look directly onto Dezhou Road. Keep the
    // west shoulder legible at grazing incidence from across the river.
    for (const i of [0, 1, 3, 4, 5, 7]) {
      const f = face(i), narrow = span(i) < 4;
      for (let k = 0; k < 6; k++) {
        sash(f, 0, floor + k * pitch + (narrow ? 1.145 : .873), narrow ? .993 : 1.717, narrow ? 1.187 : 1.48, 0, 101 + i, k);
        if (!narrow && (i + k) % 3 === 0) ac(f, .302, floor + k * pitch + .446);
      }
      if (i === 1 || i === 3) pipe(f, span(i) / 2 - .33);
    }
    // Leave actual openings through the render so their reveals occlude
    // the room lights when the slab is seen end-on from across the river.
    edges.forEach((f, i) => {
      const w = span(i) / 2;
      cuts[i].forEach((row, k) => {
        const m = k < 2 ? brick : plaster, y = floor + k * pitch;
        let start = -w;
        for (const { l, r, low, high } of row.sort((a, b) => a.l - b.l)) {
          sheet(m, f, y, y + pitch, start, l, 0);
          sheet(m, f, y, low, l, r, 0);
          sheet(m, f, high, y + pitch, l, r, 0);
          start = r;
        }
        sheet(m, f, y, y + pitch, start, w, 0);
      });
    });
    for (const m of [panes, cloth, amber, roof, light, grey, dark, plaster, brick]) m.flush();
    return group();
  },
};
