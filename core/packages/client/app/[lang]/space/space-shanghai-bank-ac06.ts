import { between, block, front, localFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The long light roof south of the service drive, north of station 15.
// https://www.openstreetmap.org/way/865188849
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214317/439038
// The overhead image shows three unequal roof fields and a continuous
// narrow south apron. Heights, bays and cladding below are interpolated.
// Only the neighbourhood palette is taken from the Horizon panorama:
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
const way = 865188849;

export const bankAC06: ShanghaiSite = {
  key: 'bankAC06',
  ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Houtan south gallery north of station 15', [-3346, 8561], lots, material);
    const [sw, , ne, se] = outline(way);
    const [cx, cz] = between(sw, ne, .5);
    const axis = localFace(cx, cz, Math.atan2(se[1] - sw[1], se[0] - sw[0]));
    const m = {
      wall: new Members(g, exteriorFinish(finish('Rice white render', 0xeee9db, .02, .83, .038), 'dash')),
      plinth: new Members(g, exteriorFinish(finish('Basal stone', 0x797871, .03, .79), 'terrace')),
      metal: new Members(g, finish('Weathered zinc', 0xb7c1bf, .28, .56, .04)),
      fold: new Members(g, finish('Folded edges', 0xe7e4d8, .24, .43, .054)),
      rail: new Members(g, finish('Graphite rails', 0x283842, .31, .41)),
      pane: new Members(g, regentGlass(finish('Recessed glass', 0x76a5b0, .23, .24))),
      void: new Members(g, finish('Deep reveals', 0x254151, .045, .71, .018)),
      blind: new Members(g, finish('Lit screens', 0xd7c09b, .06, .72, .47)),
      lamp: new Members(g, finish('Linear lamps', 0xffdead, .065, .43, 1.43)),
    };
    const box = (mat: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, axis, [w, h, d], [x, y, z], mat.material);
    const sheet = (mat: Members, f: Face, a: number, b: number, bottom: number, top: number, d = 0) =>
      mat.quad(f(a, top, d), f(a, bottom, d), f(b, bottom, d), f(b, top, d), a, top, b, bottom);
    // Wall stations run along the south elevation. The north wall and
    // gutter stop short of the 4 m service drive, including its bend.
    function edge(x: number, z: number, u: number, v: number) {
      const a = axis(x, 0, z), b = axis(u, 0, v);
      return front([a[0], a[2]], [b[0], b[2]]);
    }
    const north = -5.13, south = 2.58;
    const eave = 7.36, raised = 10.48;
    const bays = [-20.77, -10.39, 3.43, 20.77];
    const low = .18;
    // The access drive sits at -0.64 m but the bank around the hall is
    // at -1.002 m. Carry both continuous footings below that lower plane.
    const footing = -.393;
    box(m.plinth, 0, (footing + low) / 2, (north + south) / 2, 41.79, low - footing, south - north + .34);
    box(m.plinth, 1.7025, -.186, north - .329, 3.02, .377, .358);
    box(m.wall, 0, eave - .102, (north + south) / 2, 41.59, .204, south - north + .084);

    // Each aperture is cut out of the wall strip. Returns run to the
    // back screen so the interior stays closed at oblique viewing angles.
    function windowBay(f: Face, x: number, span: number, y: number, top: number, seed: number, door: boolean) {
      const w = door ? 2.38 : span * (seed % 5 === 1 ? .46 : .59);
      const a = x - w / 2, b = x + w / 2;
      const sill = y + (door ? 0 : .82), lintel = top - .53;
      const d = door ? .62 : .22;
      const back = -d - .64;
      sheet(m.wall, f, x - span / 2, a, y, top);
      sheet(m.wall, f, b, x + span / 2, y, top);
      if (!door) sheet(m.wall, f, a, b, y, sill);
      sheet(m.wall, f, a, b, lintel, top);
      m.plinth.quad(f(a, lintel), f(a, sill), f(a, sill, back), f(a, lintel, back));
      m.plinth.quad(f(b, lintel, back), f(b, sill, back), f(b, sill), f(b, lintel));
      m.metal.quad(f(a, sill, back), f(a, sill), f(b, sill), f(b, sill, back));
      m.void.quad(f(a, lintel), f(a, lintel, back), f(b, lintel, back), f(b, lintel));
      const lit = door || (seed * 7 + 3) % 13 < 4;
      sheet(lit ? m.blind : m.void, f, a, b, sill, lintel, back);
      if (lit) sheet(m.lamp, f, a + .18, b - .18, lintel - .27, lintel - .19, back + .012);
      if (!door && seed % 3 === 1) {
        const hem = lintel - .46 - (seed % 7) * .113;
        sheet(m.metal, f, a, b, hem, lintel, -d - .12);
        m.rail.strut(f(a, hem, -d - .12), f(b, hem, -d - .12), .037);
      }
      sheet(m.pane, f, a, b, sill, lintel, -d);
      for (const s of [a + .04, x, b - .04]) m.rail.strut(f(s, sill, -d), f(s, lintel, -d), .078);
      for (const h of [lintel - .043, lintel - .54]) m.rail.strut(f(a, h, -d + .009), f(b, h, -d + .009), .084);
      if (door) {
        for (const s of [x - .11, x + .11]) panel(g, f, [.036, .72, .104], [s, y + 1.11, -d + .046], m.fold.material);
        panel(g, f, [w + .13, .097, .22], [x, lintel + .11, .073], m.lamp.material);
      } else panel(g, f, [w + .17, .107, d + .19], [x, sill - .05, (.14 - d) / 2], m.fold.material);
    }

    for (const sign of [-1, 1]) {
      const street = sign === -1;
      const f = street ? edge(bays[0], north, bays[3], north) : edge(bays[3], south, bays[0], south);
      for (let part = 0; part < 3; part++) {
        const n = part + 3, pitch = (bays[part + 1] - bays[part]) / n;
        for (let i = 0; i < n; i++) {
          const x = sign * (bays[part] + (i + .5) * pitch);
          if (street) windowBay(f, x, pitch, low, 3.77, i + 11 * part, part === 1 && i === 3);
          windowBay(f, x, pitch, 3.77, eave, i + 17 * part + (street ? 21 : 32), false);
          if (part === 1) windowBay(f, x, pitch, eave, raised, i + (street ? 7 : 16), false);
        }
      }
      const end = sign * bays[3];
      const side = street ? edge(end, south, end, north) : edge(end, north, end, south);
      const step = street ? edge(bays[1], south, bays[1], north) : edge(bays[2], north, bays[2], south);
      for (let i = 0; i < 2; i++) {
        const span = (south - north) / 2, u = (i - .5) * span;
        windowBay(side, u, span, low, 3.77, i + 22, false);
        windowBay(side, u, span, 3.77, eave, i + 48, false);
        windowBay(step, u, span, eave, raised, i + 35, false);
      }
      box(m.fold, 0, 3.74, street ? north : south, 41.76, .159, .23);
      box(m.fold, end, 3.74, (north + south) / 2, .247, .16, south - north);
    }

    // Three folded zinc caps. Clip the seams to the diagonal hips
    // instead of running the same length of rib over the whole pitch.
    function roof(left: number, right: number, base: number, rise: number) {
      const a = -5.62, b = 2.99, mid = (a + b) / 2;
      const half = (b - a) / 2, cut = Math.min(3.04, (right - left) / 4);
      const y = base + .15, high = y + rise;
      const r = axis(left + cut, high, mid), t = axis(right - cut, high, mid);
      const nw = axis(left, y, a), ne = axis(right, y, a), se = axis(right, y, b), sw = axis(left, y, b);
      box(m.metal, (left + right) / 2, base + .018, mid, right - left, .244, b - a);
      box(m.fold, (left + right) / 2, y - .045, mid, right - left + .061, .091, b - a + .053);
      m.metal.quad(nw, r, t, ne);
      m.metal.quad(se, t, r, sw);
      m.metal.triangle(nw, sw, r);
      m.metal.triangle(se, ne, t);
      m.fold.chain([nw, r, t, se], .101);
      m.fold.strut(sw, r, .099);
      m.fold.strut(ne, t, .099);
      const count = Math.ceil((right - left) / .795);
      for (let i = 1; i < count; i++) {
        const x = left + (right - left) * i / count;
        const s = Math.min(1, (x - left) / cut, (right - x) / cut);
        for (const z of [a, b]) m.fold.strut(axis(x, y, z), axis(x, y + s * rise, z + s * (mid - z)), .036);
      }
      for (let i = -4; i <= 4; i++) {
        const z = mid + i * half / 5, s = 1 - Math.abs(i) / 5;
        for (const sign of [-1, 1]) {
          const x = sign < 0 ? left : right;
          m.fold.strut(axis(x, y, z), axis(x - sign * s * cut, y + s * rise, z), .036);
        }
      }
    }
    roof(-21.27, bays[1], eave, 1.29);
    roof(bays[1] - .435, bays[2] + .435, raised, 1.51);
    roof(bays[2], 21.27, eave, 1.17);

    // A single shallow roof shelters the south walk. Keep the sashes
    // at the inside edge of the walk and the posts at the drip line.
    const southWall = edge(bays[3], south, bays[0], south);
    const width = 41.54, step = width / 12;
    const zPost = 6.09, zDrip = 7.15;
    const deckRear = south + .17, deckFront = 6.51;
    box(m.plinth, 0, (footing + .143) / 2, (deckRear + deckFront) / 2, width + .49, .143 - footing, deckFront - deckRear);
    box(m.fold, 0, .16, (deckRear + deckFront) / 2, width + .47, .04, deckFront - deckRear);
    for (let i = 0; i < 2; i++) {
      const rise = -.175 * i;
      const z = deckFront + .165 + i * .323;
      box(m.plinth, 0, (rise + footing) / 2, z, width + .475, rise - footing, .337);
      box(m.fold, 0, rise - .012, z + .14, width + .482, .036, .067);
    }
    box(m.rail, 0, 3.132, zPost, width + .391, .292, .225);
    box(m.metal, 0, 3.184, zDrip, width + .74, .201, .121);
    box(m.fold, 0, 3.25, zDrip, width + .78, .063, .164);
    const canopy = (x: number, z: number, offset = 0) => axis(x, 3.25 + (zDrip - z) * .107 + offset, z);
    const left = -21.12, right = 21.12;
    m.metal.quad(canopy(left, south), canopy(left, zDrip), canopy(right, zDrip), canopy(right, south));
    m.fold.quad(canopy(left, south, -.115), canopy(right, south, -.115), canopy(right, zDrip, -.115), canopy(left, zDrip, -.115));
    for (const x of [left, right]) {
      m.fold.strut(canopy(x, south, -.055), canopy(x, zDrip, -.055), .136);
    }
    for (let i = 0; i <= 12; i++) {
      const u = (i - 6) * step;
      box(m.plinth, u, .412, zPost, .363, .472, .373);
      box(m.wall, u, 1.807, zPost, .257, 2.405, .26);
      box(m.metal, u, 2.94, zPost, .342, .15, .356);
      m.rail.strut(canopy(u, south, -.17), canopy(u, zPost, -.17), .122);
      for (let k = 0; k < (i === 12 ? 1 : 4); k++) {
        const v = u + step * k / 4;
        m.fold.strut(canopy(v, south), canopy(v, zDrip), .034);
      }
      if (i === 12) break;
      const centre = u + step / 2;
      const door = i === 2 || i === 5 || i === 9;
      windowBay(southWall, centre, step, low, 3.77, i + 26, door);
      if (door) {
        box(m.rail, centre, 3.275, 4.74, 1.58, .133, .226);
        box(m.lamp, centre, 3.202, 4.74, 1.46, .048, .185);
        box(m.rail, centre, 3.142, zPost + .14, .88, .169, .087);
        box(m.lamp, centre, 3.14, zPost + .191, .748, .102, .037);
        for (const s of [-.49, .49]) box(m.rail, centre + s, 3.38, 4.74, .035, .183, .035);
      }
    }

    for (const x of [-20.77, -10.39, 3.43, 20.77]) {
      for (const z of [north, south]) {
        const k = z === north ? -1 : 1;
        const y = z === north ? .18 : 3.747;
        const u = x + (x > 0 ? -.11 : .11);
        m.metal.chain([axis(u, y, z + k * .091), axis(u, 6.91, z + k * .091), axis(u, 7.18, z + k * .354), axis(u, 7.39, z + k * .354)], .126, 8);
        for (let h = 6.43; h > y; h -= 2.54) box(m.fold, u, h, z + k * .078, .144, .062, .184);
      }
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
