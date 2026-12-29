import { DoubleSide } from 'three';
import { block, front, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// North building of the yard east of Jiyang Road, on the south bank of Chuanyang River.
// https://www.openstreetmap.org/way/1332568488
// https://www.arcgis.com/apps/mapviewer/index.html?center=121.478273,31.164359&level=19&basemap=satellite
// Jiyang Road, December 2020. A brick office and projecting stair enclose
// the west end of the white hall. The arched bay, two pairs of recesses,
// blue roller shutters and part of the folding gate are visible from the road.
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122012171020321117I&pos=1_6&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122012171020321117I&pos=1_7&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122012171020321117I&pos=2_7&z=4
// The recent aerial shows a new roof finish. Estimate heights, the hidden
// river elevation, courtyard fittings and lights. Omit obsolete tenant signage.
// https://m.ke.com/chuzu/sh/apartment/yangsiqiantan/rmp3amp2amp1/
const way = 1332568488;
const paving = -.27, floor = -.12, eave = 4.52, ridge = 7.02;

export const bankZ01: ShanghaiSite = {
  key: 'bankZ01',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang Road north gable', [-1982, 9912], lots, material);
    const parcel = outline(way);
    const [se, ne, nw, sw, notch, corner] = parcel;
    const axis = localFace(...nw, Math.atan2(ne[1] - nw[1], ne[0] - nw[0]));
    const at = (u: number, d: number) => planPoint(axis, u, d);
    const west = length(sw, notch), east = length(nw, ne), depth = length(se, ne);
    const middle = depth / 2;
    const m = {
      plaster: new Members(g, exteriorFinish(finish('ivory render', 0xd8d5ca, .03, .84), 'dash')),
      roof: new Members(g, finish('folded zinc', 0x646f77, .39, .52, .019)),
      zinc: new Members(g, finish('galvanised trims', 0x95a1a5, .49, .44, .027)),
      steel: new Members(g, finish('painted steel', 0x34414a, .33, .51, .009)),
      court: new Members(g, exteriorFinish(finish('concrete yard', 0xada699, .015, .89, .024), 'tarmac')),
      glass: new Members(g, architecturalGlass(finish('sashes', 0x627f8b, .22, .17))),
      brick: new Members(g, exteriorFinish(finish('rose brick', 0xc19583, .04, .81, .062), 'brick')),
      warm: new Members(g, finish('lit blinds', 0xf0c184, .05, .76, .53)),
      cool: new Members(g, finish('porch diffusers', 0xe5f1fc, .04, .62, .81)),
    };
    m.roof.material.side = m.zinc.material.side = DoubleSide;
    g.extrude({ points: parcel }, -.48, floor + .48, m.roof.material);

    // The plate narrows at the driveway under the elevated road. Leave the
    // service strip along the smaller south building clear of parking bays.
    const apron: Plan = [[1.1, 11.9], [26, 11.7], [26, depth - .4], [east + 1.6, depth - .4],
      [east + 1.6, 46.1], [109, 47.2], [108.1, 40.75], [44.2, 39.83], [42.8, 44.6],
      [19.3, 43.4], [10.1, 38.2], [4.3, 34.1], [2, 22.5]];
    g.extrude({ points: apron.map(([u, d]) => at(u, d)) }, -.46, paving + .46, m.court.material);
    const stripe = (u: number, d: number, width: number, span: number, mat = m.plaster) => {
      const a = u - width / 2, b = u + width / 2, h = paving + .012;
      mat.quad(axis(a, h, d), axis(a, h, d + span), axis(b, h, d + span), axis(b, h, d));
    };
    for (const [u, count] of [[31.4, 4], [49, 8], [83.5, 2], [98.5, 4], [116, 4], [3.75, 4], [19.4, 2]]) {
      const d = u < west ? 13.34 : depth + 1.52;
      for (let j = 0; j <= count; j++) {
        stripe(u + j * 2.56, d, .088, 5.12);
        if (j < count) box(m.roof, axis, u + (j + .5) * 2.56, paving + .065, d + .84, 1.55, .14, .18);
      }
      stripe(u + count * 1.28, d, count * 2.56, .093);
    }
    for (let i = 0; i < 12; i++) stripe(22.3 + i * 9.3, 35.5, 3.7, .105);
    for (const x of [13, 24, 52, 85, 106, 129]) {
      const d = x < west ? 19.7 : 33;
      stripe(x, d, .72, .38, m.steel);
      for (let i = -2; i <= 2; i++) stripe(x + i * .124, d + .014, .041, .35, m.zinc);
    }

    // Recessed glazing with a separate light plane behind each opening. Closed
    // curtains obscure parts of the pane without breaking its exterior reflection.
    function window(f: Face, u: number, y: number, w: number, h: number, seed: number) {
      const a = u - w / 2, b = u + w / 2, top = y + h;
      const room = seed % 13 < 3 ? m.warm : seed % 13 === 5 ? m.cool : m.steel;
      reveal(m.roof, f, a, b, y, top, -.49);
      sheet(room, f, y, top, a, b, -.49);
      if (seed % 3 === 1) sheet(m.steel, f, y, top, a, a + w * .29, -.36);
      if (seed % 4 === 2) sheet(m.zinc, f, top - h * .37, top, a, b, -.29);
      sheet(m.glass, f, y, top, a, b, -.135);
      sheet(m.steel, f, y, top, u - .036, u + .036, -.105);
      sheet(m.steel, f, top - .43, top - .37, a, b, -.102);
      for (const x of [a, b - .053]) sheet(m.steel, f, y, top, x, x + .053, -.115);
      sheet(m.steel, f, top - .045, top, a, b, -.11);
      m.zinc.quad(f(a - .048, y, -.155), f(a - .048, y - .02, .115),
        f(b + .048, y - .02, .115), f(b + .048, y, -.155));
      sheet(m.zinc, f, y - .078, y - .02, a - .048, b + .048, .115);
    }

    function door(f: Face, u: number, width: number, high: number, service: boolean) {
      const l = u - width / 2, r = u + width / 2;
      const top = high - .41, hood = service ? .57 : 1.38;
      reveal(m.zinc, f, l, r, floor, top, -.71);
      sheet(m.plaster, f, top, high, l, r, 0);
      sheet(service ? m.roof : m.warm, f, floor, top, l, r, -.71);
      if (service) {
        for (let i = 1; i < 15; i++) {
          const h = floor + (top - floor) * i / 15;
          sheet(m.steel, f, h, h + .026, l, r, -.68);
        }
        sheet(m.steel, f, floor, floor + .12, l, r, -.67);
      } else {
        sheet(m.glass, f, floor, top, l, r, -.28);
        for (let j = -2; j <= 2; j++) {
          const x = u + j * (width - .088) / 4;
          box(m.steel, f, x, (top + floor) / 2, -.245, .076, top - floor, .114);
        }
        box(m.steel, f, u, 2.12, -.239, width, .095, .12);
        box(m.steel, f, u, .05, -.24, width, .305, .146);
        for (const sign of pair) {
          const x = u + sign * .116;
          m.zinc.strut(f(x, .73, -.091), f(x, 1.41, -.091), .039);
          for (const h of [.77, 1.37]) m.zinc.strut(f(x, h, -.091), f(x, h, -.28), .037);
        }
      }
      box(m.roof, f, u, top + .145, hood / 2, width + .64, .148, hood);
      box(m.cool, f, u, top + .036, hood * .72, width * .6, .081, .129);
      box(m.court, f, u, (paving + floor) / 2, .331, width + .42, floor - paving, .67);
      for (const s of pair) {
        const x = u + s * (width / 2 + .152);
        m.steel.strut(f(x, 2.05, 0), f(x, top + .076, hood * .78), .071);
        box(m.steel, f, x, 2.19, .064, .165, .31, .142);
      }
    }

    // Single-storey handling hall. The raised shutter boxes sit below a
    // continuous white gutter, independent of the office floor levels.
    const nwMain = at(west, 0);
    const south = front(se, corner);
    const river = front(nwMain, ne);
    const bay = (east - west) / 18;
    for (const f of [south, river]) {
      const yard = f === south;
      for (let i = 0; i < 18; i++) {
        const a = (i - 9) * bay, b = a + bay, u = (a + b) / 2;
        if (yard && [0, 3, 8, 11, 14, 17].includes(i)) {
          const service = i !== 3 && i !== 14;
          const width = service ? 4.39 : 2.54, top = service ? 3.98 : 3.15;
          sheet(m.plaster, f, floor, eave, a, u - width / 2, 0);
          sheet(m.plaster, f, floor, eave, u + width / 2, b, 0);
          sheet(m.plaster, f, top, eave, u - width / 2, u + width / 2, 0);
          door(f, u, width, top, service);
        } else {
          const low = yard ? 1.57 : 2.15, high = yard ? 3.31 : 3.54;
          sheet(m.plaster, f, floor, low, a, b, 0);
          sheet(m.plaster, f, high, eave, a, b, 0);
          for (const s of pair) {
            const c = u + s * bay / 4;
            sheet(m.plaster, f, low, high, c - bay / 4, c - 1.15, 0);
            sheet(m.plaster, f, low, high, c + 1.15, c + bay / 4, 0);
            window(f, c, low, 2.3, high - low, (i * 11 + s * 4 + (yard ? 17 : 7)) % 47);
          }
        }
        if (i) {
          box(m.zinc, f, a, (floor + eave) / 2, .044, .13, eave - floor, .109);
          if (i % 3 === 1) {
            m.zinc.chain([f(a, eave - .09, .499), f(a, eave - .42, .228),
              f(a, .26, .228), f(a, .095, .47)], .132, 6);
            for (const h of [.78, 2.75]) box(m.steel, f, a, h, .199, .193, .061, .215);
          }
        }
      }
      box(m.plaster, f, 0, eave - .193, .529, 18 * bay + .66, .47, .169);
      for (let i = 0; i < 18; i++) {
        const u = (i - 8.5) * bay;
        m.steel.strut(f(u, eave - .24, .44), f(u, eave - .74, .03), .094);
        if (yard && (i === 0 || i % 4 === 2)) {
          box(m.zinc, f, u + 1.69, 3.91, .314, .73, .092, .31);
          box(m.cool, f, u + 1.69, 3.848, .333, .615, .051, .235);
        }
      }
    }
    const westWall = front(corner, nwMain), eastWall = front(ne, se);
    sheet(m.plaster, westWall, floor, eave, -middle, middle, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i - 3) * depth / 6, b = a + depth / 6, u = (a + b) / 2;
      sheet(m.plaster, eastWall, floor, 1.82, a, b, 0);
      sheet(m.plaster, eastWall, 3.47, eave, a, b, 0);
      sheet(m.plaster, eastWall, 1.82, 3.47, a, u - 1.12, 0);
      sheet(m.plaster, eastWall, 1.82, 3.47, u + 1.12, b, 0);
      window(eastWall, u, 1.82, 2.24, 1.65, i * 17);
    }

    // Front and rear hems project past the walls. The standing seams are
    // raised triangular folds, kept continuous over each half of the roof.
    for (const sign of pair) {
      const z = middle + sign * (middle + .55);
      const h = eave - .071;
      const l = west - .34, r = east + .34;
      const [a, b] = sign > 0 ? [l, r] : [r, l];
      m.roof.quad(axis(a, ridge, middle), axis(a, h, z), axis(b, h, z), axis(b, ridge, middle));
      box(m.steel, axis, (l + r) / 2, h - .062, z, r - l, .216, .223);
      box(m.zinc, axis, (l + r) / 2, h + .02, z + sign * .108, r - l, .066, .041);
      for (let i = 0; i <= 108; i++) {
        const u = l + .055 + i * (r - l - .11) / 108;
        for (const side of pair) {
          const v = u + side * .036;
          const high = sign * side > 0 ? middle : z, low = sign * side > 0 ? z : middle;
          const y1 = high === middle ? ridge : h, y2 = low === middle ? ridge : h;
          m.roof.quad(axis(u, y1 + .039, high), axis(u, y2 + .039, low), axis(v, y2, low), axis(v, y1, high));
        }
      }
      for (const x of [l, r]) m.zinc.strut(axis(x, ridge, middle), axis(x, h, z), .151);
    }
    box(m.zinc, axis, (east + west) / 2, ridge + .043, middle, east - west + .82, .113, .37);
    for (const f of [eastWall, westWall]) {
      m.plaster.triangle(f(-middle, eave), f(middle, eave), f(0, ridge));
      sheet(m.steel, f, eave + .21, eave + 1.14, -2.2, 2.2, .058);
      for (let i = 0; i < 7; i++) box(m.zinc, f, 0, eave + .26 + i * .136, .123, 4.44, .059, .158);
    }

    // West office. The end stair projects towards the yard. The curved
    // opening has an actual soffit and a separate painted architrave.
    const office: Face = (x, y, out = 0) => axis(x, y, 11.96 + out);
    const rear: Face = (x, y, out = 0) => axis(west - x, y, -out);
    const left: Face = (x, y, out = 0) => axis(-out, y, x);
    const right: Face = (x, y, out = 0) => axis(west + out, y, 11.96 - x);
    const crown = 8.19;
    const lintel = (f: Face, a: number, b: number, top: number, slots: number[][], inset: number) => {
      const plane: Face = (x, y, d = 0) => f(x, y, inset + d);
      let start = a;
      for (const [x, w] of slots) {
        const l = x - w / 2, r = x + w / 2;
        sheet(m.brick, f, floor, top, start, l, inset);
        for (const k of [0, 1]) {
          const low = k ? 3.87 : floor, high = k ? top : 3.87;
          const bottom = low + .75, head = bottom + 2.54;
          sheet(m.brick, f, low, bottom, l, r, inset);
          sheet(m.brick, f, head, high, l, r, inset);
          window(plane, x, bottom, w, head - bottom, Math.floor(17 * x) + k * 5);
        }
        start = r;
      }
      sheet(m.brick, f, floor, top, start, b, inset);
    };
    lintel(left, 0, 11.96, crown, [[1.8, .85], [10.56, .82]], 0);
    lintel(rear, 0, west, crown, [[1.9, 1.08], [6.2, 1.63], [10, 1.63], [13.8, 1.63],
      [17.6, 1.63], [20.7, 1.09], [23, .75]], 0);
    sheet(m.brick, right, floor, crown, -.84, 11.96, 0);
    lintel(office, 0, 5.53, crown, [[4.61, .76]], 0);
    lintel(office, 19.31, west, crown, [[22.2, 1.31]], .84);
    for (const x of [5.53, 15.33, 19.31]) {
      const a = x === 5.53 ? -.37 : x === 15.33 ? .18 : .84;
      const b = x === 5.53 ? 0 : x === 15.33 ? -.37 : .18;
      m.brick.quad(office(x, floor, a), office(x, crown, a), office(x, crown, b), office(x, floor, b));
    }
    for (const center of [7.05, 9.0, 11.88, 13.83]) {
      const recessed: Face = (u, y, d = 0) => office(u, y, d - .37);
      for (const [lo, hi] of [[.47, 3.59], [4.57, 7.56]]) {
        window(recessed, center, lo, 1.41, hi - lo, Math.floor(center * 3 + hi));
        for (const s of pair) {
          m.brick.quad(office(center + s * .705, lo, 0), office(center + s * .705, hi, 0),
            office(center + s * .705, hi, -.37), office(center + s * .705, lo, -.37));
        }
      }
      for (const [a, b] of [[floor, .47], [3.59, 4.57], [7.56, crown]])
        sheet(m.plaster, office, a, b, center - .705, center + .705, -.37);
      for (let i = 0; i < 7; i++) box(m.zinc, office, center, 2.88 + .095 * i, -.243, 1.4, .045, .141);
      box(m.zinc, office, center, 5.44, -.159, 1.43, .061, .054);
      sheet(m.glass, office, 4.59, 5.44, center - .705, center + .705, -.175);
    }
    for (const [a, b] of [[5.53, 6.345], [7.755, 8.295], [9.705, 11.175], [12.585, 13.125], [14.535, 15.33]])
      box(m.brick, office, (a + b) / 2, (floor + crown) / 2, -.177, b - a, crown - floor, .354);
    box(m.zinc, office, 10.44, 7.33, .086, 9.84, 1.16, .189);
    box(m.plaster, office, 12.87, 5.17, .227, .837, .656, .423);
    sheet(m.steel, office, 4.956, 5.394, 12.53, 12.99, .447);
    for (let i = 0; i < 6; i++) sheet(m.zinc, office, 4.963 + i * .077, 4.991 + i * .077, 12.53, 12.99, .455);

    const arc: Face = (x, y, d = 0) => office(17.32 + x, y, .18 + d);
    for (const s of pair) {
      box(m.brick, arc, s * 1.695, 4.11, -.177, .59, 8.46, .354);
      box(m.plaster, arc, s * 1.695, 6.764, .035, .592, .164, .083);
    }
    window(arc, 0, .46, 2.8, 3.08, 28);
    window(arc, 0, 4.58, 2.8, 2.11, 40);
    for (const [a, b] of [[floor, .46], [3.54, 4.58]]) sheet(m.plaster, arc, a, b, -1.4, 1.4, 0);
    const arch = (u: number) => 6.69 + .414 * (1 - (u / 1.4) ** 2);
    for (let i = 0; i < 16; i++) {
      const a = -1.4 + .175 * i, b = a + .175, y = arch(a), t = arch(b);
      m.brick.quad(arc(b, t), arc(b, 8.34), arc(a, 8.34), arc(a, y));
      m.plaster.quad(arc(b, t, .073), arc(b, t + .16, .073), arc(a, y + .16, .073), arc(a, y, .073));
      m.zinc.quad(arc(a, y, .073), arc(b, t, .073), arc(b, t, -.249), arc(a, y, -.249));
      m.steel.quad(arc(b, t - .5, -.249), arc(b, t, -.249), arc(a, y, -.249), arc(a, y - .5, -.249));
    }
    for (let i = 0; i < 4; i++) {
      const y = 6.714 + i * .088;
      const w = 2.79 * Math.sqrt(1 - (y - 6.69) / .414);
      box(m.zinc, arc, 0, y, -.16, w, .042, .086);
    }
    box(m.steel, axis, 9.68, crown + .04, 5.97, 19.94, .206, 12.52);
    box(m.plaster, axis, 9.68, crown + .158, 5.97, 20.05, .126, 12.61);
    box(m.steel, axis, 22.2, crown + .042, 6.4, 6.01, .194, 13.43);
    box(m.plaster, axis, 22.2, crown + .17, 6.4, 6.12, .137, 13.52);
    box(m.steel, axis, 9.68, crown + .206, 5.97, 19.71, .064, 12.24);
    box(m.steel, axis, 22.2, crown + .226, 6.4, 5.76, .063, 13.15);
    for (let j = 0; j < 13; j++) {
      const x = .65 + 1.9 * j;
      const d = j > 9 ? 13.08 : 12.25;
      m.steel.strut(axis(x, crown + .241, -.27), axis(x, crown + .241, d), .067);
    }

    // The street wall turns around a wicket. Folded gate leaves stack
    // along the southern pier, leaving the central driveway open.
    const enclosure: Face = (u, y, d = 0) => axis(14.44 - d, y, 27.63 + u);
    box(m.brick, axis, 8.63, .894, 27.64, 11.89, 2.74, .256);
    box(m.brick, axis, 2.84, .9, 21, .23, 2.73, 13.4);
    for (const u of [0, 1.39, 13.09]) box(m.brick, enclosure, u, 1.139, 0, .48, 3.18, .52);
    box(m.brick, enclosure, .699, 2.53, .29, 2.73, .26, 1.49);
    box(m.steel, enclosure, .698, 1.07, .027, 1.16, 2.67, .1);
    sheet(m.glass, enclosure, .88, 2.135, .288, 1.116, .093);
    sheet(m.cool, enclosure, 2.313, 2.412, .278, 1.168, .65);
    for (let j = 0; j <= 13; j++) {
      const x = 8.79 + .312 * j;
      box(m.zinc, enclosure, x, .378, 0, .046, 1.22, .094);
      if (j < 13) {
        m.zinc.strut(enclosure(x, .96, .066), enclosure(x + .312, -.17, .066), .036);
        m.zinc.strut(enclosure(x, -.17, .101), enclosure(x + .312, .96, .101), .036);
      }
      if (j % 2 === 0) box(m.steel, enclosure, x, -.235, 0, .102, .164, .121);
    }
    box(m.steel, enclosure, 8.66, .36, 0, .23, 1.34, .304);
    for (const mtl of Object.values(m)) mtl.flush();
    return group();
  },
};
