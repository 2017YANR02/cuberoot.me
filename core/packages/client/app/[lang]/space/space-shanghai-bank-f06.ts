import { block, front, length, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Crystal Mansion, south row on Chuntiao Road. The OSM building is inside
// residential parcel 511241801. Its 12 m map fallback has no surveyed height.
// https://www.openstreetmap.org/way/1332566574
// https://m.fang.com/xiaoqu/sh-1210130962.html (five 16-storey blocks)
// https://sh.focus.cn/zixun/728bcbf3b7011048.html (B and D apartment plans)
// https://www.taiwu.com/xiaoqu/E00116405.html (as-built courtyard and entry)
const way = 1332566574;
const signs = [-1, 1] as const;
const grade = .21, first = grade + 3.8, pitch = 3, roof = first + 15 * pitch;

export const bankF06: ShanghaiSite = {
  key: 'bankF06',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Crystal Mansion Chuntiao Road', [-2375, 11547.15], lots, material);
    const [nw, sw, se, ne] = outline(way);
    const south = front(se, sw), north = front(nw, ne), west = front(sw, nw), east = front(ne, se);
    const width = length(sw, se), depth = length(nw, sw), flat = width / 4;
    const pale = new Members(g, exteriorFinish(finish('Porcelain frame', 0xe5e3db, .24, .39, .055), 'aluminium'));
    const base = new Members(g, exteriorFinish(finish('Honed grey granite', 0xa6a6a1, .08, .68, .042), 'cladding'));
    const iron = new Members(g, finish('Graphite reveals', 0x384654, .35, .36, .031));
    const fin = new Members(g, finish('Champagne fins', 0xb89e88, .37, .36, .054));
    const panes = new Members(g, curtain(finish('Apartment glazing', 0x557789, .39, .21, .002), 'apartment'));
    const clear = new Members(g, architecturalGlass(finish('Laminated guards', 0xabc7cb, .26, .14, .002)));
    const light = new Members(g, finish('Warm recessed lamps', 0xffd9a2, .035, .36, 1.18));
    const ochre = new Members(g, finish('Ochre service risers', 0xe4a328, .16, .46, .055));
    const hedge = new Members(g, finish('Clipped shrubs', 0x4b6e3f, .01, .85, .038));

    // Keep the floor slab and sill depths separate. Looking down the street
    // exposes both bedroom jambs and the back of each deep living-room bay.
    box(base, south, 0, -.13, -depth / 2, width + .36, .68, depth + .34);
    box(iron, south, 0, (roof + grade) / 2, -depth / 2, width - .72, roof - grade, depth - 3.3);
    for (let i = 0; i <= 15; i++) {
      const y = first + pitch * i;
      box(pale, south, 0, y - .17, -depth / 2, width + .08, .34, depth + .1);
      box(iron, south, 0, y - .34, -.14, width - .34, .085, .44);
      box(pale, north, 0, y - .36, -.23, width - .52, .29, .58);
    }
    for (let j = 0; j <= 4; j++) {
      const x = (j - 2) * flat, edge = j === 0 || j === 4;
      box(pale, south, x + (edge ? -Math.sign(x) * .21 : 0), (first + roof) / 2, -.82,
        edge ? .42 : .34, roof - first, 1.83);
    }

    function screen(face: Face, x: number, w: number, z: number, bottom: number, top: number, count: number) {
      for (let k = 0; k < count; k++) {
        const u = x + w * ((k + .5) / count - .5);
        box(fin, face, u, (bottom + top) / 2, z, .055, top - bottom, .146);
      }
    }

    // Four homes per floor. The outer D plans turn their large bedrooms
    // towards the gables. Inner B plans put them at the joint in the middle.
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * flat, hand = j % 2 ? 1 : -1;
      const living = x + hand * .12, half = j === 0 || j === 3 ? 1.91 : 1.84;
      for (const s of signs) {
        box(pale, south, living + s * (half + .1), (first + roof) / 2, -.85, .2, roof - first, 1.71);
      }
      for (let i = 0; i < 15; i++) {
        const y = first + i * pitch, top = y + pitch - .365, u = 620 + 15 * j;
        const l = living - half, r = living + half;
        sheet(panes, south, y + .04, top, l, r, -1.52, u + 5, i, u + 10, i + 1);
        sheet(clear, south, y + .13, y + 1.13, l, r, -.105);
        iron.strut(south(l, y + .095, -.105), south(r, y + .095, -.105), .13);
        iron.strut(south(l, y + 1.14, -.105), south(r, y + 1.14, -.105), .052);
        for (const s of signs) {
          const a = s < 0 ? x - flat / 2 + (j === 0 ? .42 : .17) : r + .2;
          const b = s < 0 ? l - .2 : x + flat / 2 - (j === 3 ? .42 : .17);
          const start = s < 0 ? u : u + 10;
          const lip = s === hand ? -.048 : -.182;
          sheet(panes, south, y + .49, top, a, b, lip, start, i, start + 3, i + 1);
          box(iron, south, (a + b) / 2, y + .247, lip - .195, b - a, .494, .53);
          sheet(iron, south, y + 1.39, y + 1.447, a, b, lip + .022);
          sheet(iron, south, y + .48, top, a + .59, a + .653, lip + .025);
          sheet(iron, south, y + .48, top, b - .653, b - .59, lip + .025);
          const post = living + s * half * .35;
          sheet(iron, south, y + .08, y + 1.13, post - .024, post + .024, -.089);
        }
        // Individual balcony fittings sit behind the transparent guard.
        const use = Math.sin(i * 47.71 + j * 91.33 + 3.82);
        if (use > .63) {
          box(light, south, living - .64 * hand, top - .025, -.81, .27, .065, .27);
          box(fin, south, living + 1.28 * hand, y + .235, -.57, .55, .47, .42);
          box(hedge, south, living + 1.28 * hand, y + .585, -.57, .63, .25, .48);
        }
        if (use < -.74) {
          const edge = living + hand * .85;
          sheet(fin, south, top - .46 + use, top, edge - .84, edge + .84, -1.43);
          iron.strut(south(edge - .84, top - .46 + use, -1.43), south(edge + .84, top - .46 + use, -1.43), .043);
        }
      }
    }

    // The two recessed cores on the garden side alternate with champagne
    // ventilation screens. The fins run behind the horizontal white fascias.
    for (const sign of signs) {
      const core = sign * flat;
      for (const offset of [-4.14, 4.14]) {
        box(pale, north, core + offset, (roof + first) / 2, -.8, .38, roof - first, 1.84);
      }
      for (const s of signs) {
        screen(north, core + s * 2.18, 2.21, -.18, first, roof, 17);
        screen(north, core + s * 6.97, 1.22, -.23, first, roof, 10);
        box(iron, north, core + s * 2.18, (first + roof) / 2, -.59, 2.3, roof - first, .19);
      }
      for (let i = 0; i < 15; i++) {
        const y = first + pitch * i, u = sign < 0 ? 718 : 765;
        sheet(panes, north, y + .31, y + 2.55, core - 3.97, core + 3.97, -.88, u, i, u + 8, i + 1);
        box(iron, north, core, y + .26, -.53, 7.94, .52, .91);
        for (const s of signs) {
          const a = core + s * 7.52;
          sheet(panes, north, y + .56, y + 2.53, a - 3.18, a + 3.18, -.58, u + 14 * s, i, u + 14 * s + 6, i + 1);
          sheet(iron, north, y, y + .56, a - 3.18, a + 3.18, -.35);
          sheet(iron, north, y + 1.31, y + 1.38, a - 3.18, a + 3.18, -.55);
        }
      }
    }

    // The end walls split around vertical slits. The west slit overlooks
    // the neighbouring kindergarten, clear of its low roof.
    for (const end of [west, east]) {
      for (const s of signs) {
        box(pale, end, s * (depth / 4 + 1.08), (first + roof) / 2, -.195,
          depth / 2 - 2.16, roof - first, .4);
        screen(end, s * 1.66, .91, -.15, first, roof, 8);
      }
      for (let i = 0; i < 15; i++) {
        const y = first + pitch * i;
        const u = end === west ? 852 : 883;
        sheet(panes, end, y + .62, y + 2.54, -1.18, 1.18, -.29, u, i, u + 3, i + 1);
        box(iron, end, 0, y + .29, -.187, 4.32, .62, .35);
      }
      box(iron, end, 0, 1.89, .034, 4.66, 3.37, .21);
      screen(end, 0, 4.47, .21, .24, 3.43, 31);
      for (const s of signs) {
        box(base, end, s * 5.01, 1.88, -.16, 5.37, 3.35, .41);
        box(iron, end, s * 5.01, .31, .068, 5.37, .21, .16);
      }
    }

    // Ground floor and two garden entrances. The tiled apron, yellow risers
    // and dark steel hoods follow the estate photographs. Dimensions inferred.
    box(base, south, 0, 1.84, -depth / 2, width - .1, 3.26, depth - 2.97);
    for (const sign of signs) {
      const x = flat * sign;
      box(base, north, x, .055, 1.02, 8.06, .35, 5.15);
      box(iron, north, x, 3.36, .61, 9.62, .22, 2.65);
      box(light, north, x, 3.24, 1.21, 8.91, .035, .093);
      box(base, north, x, 1.76, -.58, 1.53, 3.12, 1.78);
      for (const s of signs) {
        const door = x + s * 1.8, pipe = x + s * 3.31;
        box(base, north, pipe, 1.77, -.61, 1.16, 3.12, 1.86);
        box(iron, north, door, 3.05, -.55, 2.07, .38, 1.72);
        sheet(panes, north, .23, 2.91, door - 1.04, door + 1.04, -1.43, 905, 0, 907, 1);
        box(light, north, door, 2.84, -.84, 1.94, .06, .1);
        // One open leaf and a fixed sidelight, both set behind the stone jamb.
        const hinge = door + .94 * s;
        const leaf: Face = (u, h, d = 0) => north(hinge + .42 * u + .907 * s * d, h, -.46 - .907 * s * u + .42 * d);
        sheet(clear, leaf, .25, 2.85, Math.min(0, -.92 * s), Math.max(0, -.92 * s), 0);
        iron.chain([leaf(0, .25), leaf(-.92 * s, .25), leaf(-.92 * s, 2.85), leaf(0, 2.85)], .049, 4, true);
        fin.strut(leaf(-.81 * s, .83, .058), leaf(-.81 * s, 1.76, .058), .037, 6);
        sheet(clear, north, .25, 2.85, Math.min(door, door - .98 * s), Math.max(door, door - .98 * s), -.46);
        box(fin, north, door, 1.55, -.46, .064, 2.6, .091);
        ochre.chain([north(pipe + s * .91, .16, .46), north(pipe + s * .91, .91, .46),
          north(pipe, .91, .46), north(pipe, 3.12, .46), north(pipe, 3.12, -.16)], .107, 6);
        for (let k = 0; k < 12; k++) {
          const u = x + s * (.185 + .368 * k);
          iron.strut(north(u, 3.23, .36), north(u, 3.23, 1.94), .075);
        }
        const side = x + s * 7.31;
        sheet(panes, north, .22, 3.41, side - 3.34, side + 3.34, -.45, 918 + sign * 12 + s * 3, 0, 924 + sign * 12 + s * 3, 1);
        box(base, north, side, .212, .94, 6.12, .58, 1.62);
        box(hedge, north, side, .782, .94, 5.98, .58, 1.47);
        const bollard = side - s * 2.89;
        box(iron, north, bollard, .57, 1.94, .164, 1.18, .164);
        box(light, north, bollard, 1.18, 1.94, .166, .068, .166);
      }
    }
    for (let j = 0; j < 12; j++) {
      const gap = width / 12, x = (j - 5.5) * gap;
      const pier = x - gap / 2 + .18;
      box(base, south, pier, 1.85, -.74, .36, 3.33, 1.51);
      sheet(panes, south, .23, 3.54, pier + .18, x + gap / 2, -.91, 970 + j * 3, 0, 973 + j * 3, 1);
      if (j % 3 !== 1) screen(south, x - .64, 1.49, -.51, .24, 3.48, 11);
    }
    box(base, south, width / 2 - .18, 1.85, -.74, .36, 3.33, 1.51);
    for (const s of signs) {
      // Low planting along the street stops short of the corner pavements.
      const x = s * (flat + 1.12);
      box(base, south, x, .13, 1.21, 17.25, .64, 1.56);
      for (let i = 0; i < 14; i++) {
        const h = .56 + .13 * Math.sin(i * 2.97 + s);
        box(hedge, south, x + (i - 6.5) * 1.21, .42 + h / 2, 1.2, 1.215, h, 1.36);
      }
    }

    // An inset plant deck keeps the estimate for the lift overruns inside
    // the glazed crown silhouette from the street.
    box(base, south, 0, roof + .035, -depth / 2, width - .66, .07, depth - .66);
    for (const face of [south, north, west, east]) {
      const span = face === south || face === north ? width : depth;
      const w = span - .46, posts = Math.round(w / 1.53);
      sheet(clear, face, roof, roof + 1.89, -w / 2, w / 2, -.23);
      box(pale, face, 0, roof + 1.92, -.23, w + .12, .11, .16);
      for (let k = 0; k < posts; k++) {
        const x = w * (k / posts - .5);
        iron.strut(face(x, roof, -.23), face(x, roof + 1.92, -.23), .063);
      }
    }
    for (const s of signs) {
      const x = s * flat;
      box(base, north, x, roof + 1.31, -5.03, 6.3, 2.62, 4.9);
      box(pale, north, x, roof + 2.72, -5.03, 6.65, .21, 5.23);
      for (let k = 0; k < 11; k++) box(iron, north, x, roof + .51 + k * .16, -2.56, 5.5, .072, .15);
      for (const offset of [-1.36, 1.36]) {
        const u = x + offset;
        box(iron, south, u, roof + .61, -5.11, 2.21, 1.1, 2.07);
        for (let k = 0; k < 8; k++) box(fin, south, u + (k - 3.5) * .247, roof + 1.17, -5.11, .108, .074, 1.94);
      }
    }
    for (const layer of [pale, base, iron, fin, panes, clear, light, ochre, hedge]) layer.flush();
    return group();
  },
};
