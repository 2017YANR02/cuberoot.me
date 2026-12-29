import { Box2, ShapeUtils, Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import { fill, sheet } from './space-shanghai-west-art-centre-kit';
import { edge } from './space-shanghai-west-museum-kit';
import { angle, apron, at, canopy, north, origin, park, pavement, piano, river, roof,
  soffit, westA, westB, wing } from './space-shanghai-west-museum-plan';
import type { Vec3 } from './space-state';

type Palette = { shadow: Members; edge: Members; blue: Members; white: Members };

// DCA 1053, elevations, section AA and facade detail, pp. 7–11.
// https://cdn.archilovers.com/projects/afba78e3-f80c-4db0-95eb-eebd47a1a99b.pdf
// Close the cavity above the ceiling scrim from inside. The original
// pane, cap and westMuseumCraft's pier webs remain in place.
function windowReturns(m: Palette) {
  for (const { f, w, d } of wing) {
    const end = edge(at(f, d, w), at(f, d, -w));
    const bays = f === park ? 10 : 11, pitch = end.w / bays;
    const left = pitch + .065, right = end.w - left;
    fill(m.shadow, left, right, 14.059, roof - 2.032, -.174, -.089, end.f);
    fill(m.edge, left + .01, right - .01, 14.033, 14.095, -.398, -.079, end.f);
    fill(m.shadow, left, right, piano + .038, piano + .134, -.161, -.054, end.f);
    for (let i = 2; i < bays - 1; i++) {
      const x = pitch * i;
      sheet(m.shadow, end.f, x - .061, x + .061, piano + .105, 14.07, -.039);
    }
  }
}

// Cut the ink into the white paper once for all four banners. The glyphs
// share their contours with the paper and use the same two material batches.
function museumName(m: Palette, font: Font, width: number, y0: number, y1: number) {
  const glyphs = font.generateShapes(signs.westBundMuseum, 1).map(s => s.extractPoints(1));
  const { min, max } = new Box2().setFromPoints(glyphs.flatMap(g => g.shape));
  const scale = .63 / (max.y - min.y);
  const offset = new Vector2(.396, (y0 + y1 - .63) / 2);
  const ink: [Members, Vector2, Vector2, Vector2][] = [];
  function cut(batch: Members, shape: Vector2[], holes: Vector2[][]) {
    const triangles = ShapeUtils.triangulateShape(shape, holes);
    const points = [...shape, ...holes.flat()];
    for (const [a, b, c] of triangles) ink.push([batch, points[a], points[b], points[c]]);
  }
  for (const { shape, holes } of glyphs) {
    for (const p of [...shape, ...holes.flat()]) p.sub(min).multiplyScalar(scale).add(offset);
    cut(m.blue, shape, holes);
    for (const h of holes) cut(m.white, h, []);
  }
  cut(m.white, [new Vector2(0, y0), new Vector2(width, y0),
    new Vector2(width, y1), new Vector2(0, y1)], glyphs.map(g => g.shape));
  return (f: Face, l: number, r: number, z: number) => {
    const place = (p: Vector2) => f(l + p.x * (r - l) / width, p.y, z);
    for (const [batch, a, b, c] of ink) batch.triangle(place(a), place(b), place(c));
  };
}

// Simon Menges, ARS 47, pp. 39–41. The three east banners hang from
// alternate two-bay rails. The street photograph crops the second print,
// so its width is estimated. The print studies change with each show.
// https://arsmagazine.com/wp-content/uploads/2022/01/ARS_47.pdf#page=39
// https://www.centrepompidou.fr/fileadmin/user_upload/DP_CP_INTERNATIONAL-V14-DIGITAL-UK.pdf#page=16
function displays(m: Palette, font: Font) {
  const { f, d, w, cols } = wing[0], pitch = d / cols;
  const street = edge(at(f, d, -w), at(f, 0, -w)).f;
  const water = edge(at(f, 0, w), at(f, d, w)).f;
  const bottom = 5.115, top = 15.875, depth = .151;
  const markTop = 7.041, rule = 10.32;
  const name = museumName(m, font, 2 * pitch, markTop, rule);
  function frame(face: Face, joint: number, bayWidth = pitch) {
    const l = joint * bayWidth, r = l + 2 * bayWidth;
    for (const y of [5.06, 15.93]) fill(m.edge, l - .057, r + .057, y - .061, y + .061, .033, .194, face);
    for (const x of [l, r]) fill(m.edge, x - .019, x + .019, 5.107, 15.883, .118, .171, face);
    sheet(m.shadow, face, r, l, bottom, top, .132);
    return { l, r };
  }

  // Tile the abstract ribbons directly into the print. No stacked decals.
  const { l, r } = frame(street, cols - 3);
  const rows = [[bottom, 1.1], [7.13, .48], [9.24, 1.5], [10.57, 2.2],
    [11.24, 2], [12.84, .86], [14.19, .56], [top, 1.38]];
  function point(i: number, row: number) {
    const [y, power] = rows[row];
    const t = (Math.floor(i / 2) + (i % 2) * .27) / 8;
    return street(l + (r - l) * t ** power, y, depth);
  }
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < 16; i++) {
      const finish = i % 2 ? (i < 2 * j + 1 ? m.shadow : m.blue) : m.edge;
      finish.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1));
    }
  }

  function poster(face: Face, joint: number, width: number, k: number) {
    const { l, r } = frame(face, joint, width);
    const a = l + .396, b = r - .396, high = top - .41, low = high - (b - a);
    sheet(m.white, face, l, r, high, top, depth);
    sheet(m.white, face, l, a, low, high, depth);
    sheet(m.white, face, b, r, low, high, depth);
    // A folded museum mark and a fine rule replace transient show copy.
    const y0 = 6.046, y1 = markTop;
    sheet(m.white, face, l, r, bottom, y0, depth);
    name(face, l, r, depth);
    sheet(m.white, face, l, a, rule, rule + .064, depth);
    sheet(m.shadow, face, a, b, rule, rule + .064, depth);
    sheet(m.white, face, b, r, rule, rule + .064, depth);
    sheet(m.white, face, l, r, rule + .064, low, depth);
    sheet(m.white, face, l, a, y0, y1, depth);
    sheet(m.white, face, a + 1.14, r, y0, y1, depth);
    for (let j = 0; j < 3; j++) {
      const x = a + .51 * j, base = j === 1 ? y0 : y0 + .21, end = j === 1 ? y1 - .19 : y1;
      sheet(m.blue, face, x, x + .12, base, end, depth);
      if (j === 1) sheet(m.white, face, x, x + .12, end, y1, depth);
      else sheet(m.white, face, x, x + .12, y0, base, depth);
      if (j === 2) break;
      const stripe = (u: number, v: number) => face(x + .12 + .39 * u, v, depth);
      const p = j ? y1 - .327 : y0 + .21, q = j ? y0 + .21 : y1 - .327;
      m.white.quad(stripe(0, y0), stripe(1, y0), stripe(1, q), stripe(0, p));
      m.blue.quad(stripe(0, p), stripe(1, q), stripe(1, q + .137), stripe(0, p + .137));
      m.white.quad(stripe(0, p + .137), stripe(1, q + .137), stripe(1, y1), stripe(0, y1));
    }
    // Three variations on the same fold, rotated within the paper margin.
    function fold(u: number, v: number) {
      if (k === 1) return face(b - (b - a) * v, low + (high - low) * u, depth);
      if (k === 2) return face(b - (b - a) * u, high - (high - low) * v, depth);
      return face(a + (b - a) * u, low + (high - low) * v, depth);
    }
    for (let i = 0; i < 6; i++) {
      const x = i / 6, next = (i + 1) / 6;
      const crease = (u: number) => fold(u, .32 + .32 * u + .17 * Math.sin(5 * u + k));
      const topInk = i % 2 ? m.blue : m.shadow;
      const baseInk = i % 2 ? m.white : m.edge;
      baseInk.quad(fold(x, 0), fold(next, 0), crease(next), crease(x));
      topInk.quad(crease(x), crease(next), fold(next, 1), fold(x, 1));
    }
  }
  for (let k = 0; k < 3; k++) poster(water, cols - 9 + k * 3, pitch, k);
  // The Longteng photograph shows the first banner at the eighth cap.
  const p = wing[1];
  poster(edge(at(p.f, 0, p.w), at(p.f, p.d, p.w)).f, 8, p.d / p.cols, 1);
}

// A recessed joint follows the returns of both projecting canopies.
// Miter its lips around the angled pier bays and fold them into the soffit.
function entrances(m: Palette) {
  function joint(run: Plan) {
    const rim = (i: number, d: number, h: number): Vec3 => {
      const [x, z] = offsetPoint(run, i, d);
      return [x, soffit + h, z];
    };
    for (let i = 1; i < run.length; i++) {
      const p = rim(i - 1, .247, -.016), q = rim(i, .247, -.016);
      m.shadow.quad(rim(i - 1, .211, .008), rim(i, .211, .008), q, p);
      m.shadow.quad(p, q, rim(i, .283, .008), rim(i - 1, .283, .008));
    }
  }
  // Terminate just outside the two upper glazing lines.
  joint([between(canopy[0], canopy[1], .425), canopy[1], canopy[2], [11.5, -22.21]]);
  joint([canopy[5], canopy[6], canopy[7], between(westA, canopy[7], .012)]);

  // Keep the sliding door heads clear. Only the fixed sidelights extend
  // the transom across the street and café elevations.
  const west = edge(westA, westB);
  const cafe = edge([-23.8, apron(-23.8) + .68], [11.5, apron(11.5) + .68]);
  function sidelights({ f, w }: typeof west, a: number, b: number, back: number, front: number) {
    for (const [l, r] of [[.014, a - .073], [b + .073, w - .026]]) {
      fill(m.shadow, l, r, 3.148, 3.229, back, front, f);
    }
  }
  sidelights(west, 2.63, 5.82, .019, .081);
  sidelights(cafe, 22.099, 25.964, -.081, -.019);
  fill(m.shadow, .013, west.w - .026, 9.042, 9.124, .019, .084, west.f);
  fill(m.edge, .026, west.w - .026, 5.625, piano - .004, -.016, .108, west.f);
  for (let i = 1; i < 4; i++) {
    const x = west.w * i / 4;
    fill(m.shadow, x - .021, x + .021, 5.621, piano - .002, .08, .121, west.f);
  }

  // Pair the narrow slots on the terrace drain at city scale. A shallow
  // slope seats each grille bar in the existing 135 mm drainage channel.
  const { f, w } = edge([-23.8, apron(-23.8)], [11.5, apron(11.5)]);
  const count = 20 * 18, pitch = (w - .36) / count;
  for (let i = 0; i < count; i++) {
    const x = .18 + pitch * i, end = x + .78 * pitch;
    m.edge.quad(f(x, 6.009, .251), f(x, 6.022, .377), f(end, 6.022, .377), f(end, 6.009, .251));
  }
}

// In the DCA ground and first-floor plans (pp. 3, 5) the parapet turns
// about 5.5 m past the bar corner. The original accessible terrace already
// has an end wall, so attach the upper return outside it. Keep the plaza
// below clear and the upper bar entrance on the far side of the old wall.
function terraceReturn(m: Palette) {
  const { f, w } = edge([-23.8, apron(-23.8)], [11.5, apron(11.5)]);
  const slope = Math.hypot(1, apron(1) - apron(0));
  const face = (x: number, v: number) => apron(x) + v * slope;
  const end = 17.08, back = -22.284;
  function surround(part: Members, left: number, tip: number, front: number, rear: number,
    inset: number, low: number, high: number) {
    const inside = tip - (rear - front), stop = back + inset;
    // The step at the last two vertices clears the existing return.
    // Leave the old joint open at the shared cross section.
    const ring: Plan = [
      at(f, w + inset, front), [tip, face(tip, front)], [tip, stop],
      [inside, stop], [inside, face(inside, rear)], [left, face(left, rear)],
      [left, apron(11.5)], at(f, w + inset, 0),
    ];
    const row = (y: number) => ring.map(([x, z]): Vec3 => [x, y, z]);
    const a = row(low), b = row(high);
    for (let j = 1; j <= 5; j++) part.quad(a[j - 1], b[j - 1], b[j], a[j]);
    if (low < 5.381) {
      const lip = row(5.381);
      for (let j = 6; j < ring.length; j++) part.quad(a[j - 1], lip[j - 1], lip[j], a[j]);
    }
    for (const [i, j, k, l] of [[0, 1, 6, 7], [1, 4, 5, 6], [1, 2, 3, 4]]) {
      part.quad(a[i], a[j], a[k], a[l]);
      part.quad(b[i], b[l], b[k], b[j]);
    }
  }
  surround(m.white, 11.58, end, -.067, .21, 0, 5.197, 7.087);
  surround(m.edge, 11.61, end + .03, -.097, .241, .02, 7.079, 7.143);
  // The return projects only as far as the blind end of the glass wall.
  // Keep a narrow expansion joint behind the cap and clear the metal fins.
  const a = 11.58, b = end - .277;
  const deck = (y: number): Vec3[] => [
    [a, y, face(a, .21)], [b, y, face(b, .21)], [b, y, back], [a, y, back],
  ];
  const [p, q, r, s] = deck(5.579), [P, Q, R, S] = deck(piano - .013);
  m.white.quad(p, q, r, s);
  m.white.quad(P, S, R, Q);
  m.white.quad(r, R, S, s);
}

// Section AA and the same aerial show cross joints on the sawtooth runs.
// Stay on the six existing banks, clear of their perimeter and ridge caps.
// Joint widths and the spacing between roof access rungs are estimates.
function roofDetails(m: Palette) {
  function joints(f: Face, half: number, start: number, end: number, count: number) {
    const pitch = (end - start) / count;
    for (let i = 0; i < count; i++) {
      const valley = start + pitch * i, crest = valley + pitch * .646;
      for (const [a, b, y, y1] of [[valley, crest, 14.92, 16.47], [crest, valley + pitch, 16.47, 14.92]]) {
        const slope = (y1 - y) / (b - a);
        // Fold the flashing down into the 92 mm sloping panel at both
        // edges. Measure the offset normal to the slope, not vertically.
        const normalScale = Math.hypot(1, slope);
        const height = (x: number, offset: number) => y + slope * (x - a) + offset * normalScale;
        const l = a + .049, r = b - .049;
        for (const v of [-half / 2, 0, half / 2]) {
          const first = f(l, height(l, .078), v), last = f(r, height(r, .078), v);
          m.shadow.quad(f(l, height(l, .035), v - .053), first, last, f(r, height(r, .035), v - .053));
          m.shadow.quad(first, f(l, height(l, .035), v + .053), f(r, height(r, .035), v + .053), last);
        }
      }
    }
  }
  joints(north, 12.32, 5.85, 34.16, 11);
  joints(north, 12.31, 42.15, 49.1, 3);
  joints(park, 11.08, .56, 32.16, 12);
  joints(park, 11.04, 37.64, 41.62, 2);
  joints(river, 12.4, .52, 26.1, 10);
  joints(river, 12.38, 32.14, 39.03, 3);

  // The aerial shows services along the three grouped plant cabinets.
  // The two runs and branches are schematic, tucked below the fan lids.
  for (const side of [-1, 1]) {
    const y = 15.91 + side * .173, offset = side * .68;
    fill(m.shadow, 35.281, 35.535, y - .106, y + .106, -2.64 + offset, 5.44 + offset, north);
    for (const v of [-2.5, 1.4, 5.3]) {
      fill(m.edge, 35.369, 35.99, y - .09, y + .09, v + offset - .105, v + offset + .105, north);
    }
  }

  // Beside the northern plant, anchor the stiles to the walkway, with
  // stand-off brackets on the inner face of the parapet.
  for (const x of [35.47, 36.15]) {
    fill(m.shadow, x - .031, x + .031, 14.931, 17.443, 12.671, 12.733, north);
    for (const y of [15.27, 16.76]) fill(m.edge, x - .023, x + .023, y - .026, y + .026, 12.7, 13.12, north);
  }
  for (let j = 0; j < 7; j++) {
    const y = 15.216 + j * .291;
    fill(m.edge, 35.46, 36.16, y - .023, y + .023, 12.642, 12.69, north);
  }
}

// The evening view in ARS 47 p. 40 shows warm backlighting fading over
// four courses on the park wing. Stay inside the existing aluminium caps.
// outlineLight fades out completely by day and never writes depth.
function foyerLight(base: Members, upper: Members) {
  const { f, d, w, cols } = wing[1];
  const wall = edge(at(f, 0, w), at(f, d, w)).f, pitch = d / cols;
  for (let i = 0; i < cols; i++) {
    for (let y = 0; y < 4; y++) {
      sheet(y < 2 ? base : upper, wall, i * pitch + .025, (i + 1) * pitch - .025,
        y ? y + .03 : .071, y + .97, .023);
    }
  }
}

export const xuhuiMuseumWings: ShanghaiSite = {
  key: 'xuhuiMuseumWings',
  ways: [],
  requires: [745277168],
  build(lots, material, font) {
    const { g, finish, group } = block('West Bund Museum gallery details', origin, lots, material);
    const m = {
      shadow: new Members(g, finish('joint shadow', 0x758088, .24, .48, .047)),
      edge: new Members(g, finish('anodised caps', 0xc4cecc, .55, .342, .077)),
      blue: new Members(g, finish('ultramarine', 0x2c608a, .041, .631, .123)),
      white: new Members(g, finish('lime plaster', 0xecece7, .036, .76, .097)),
    };
    const base = new Members(g, outlineLight(finish('foyer glass base', 0xffdfa7, .061, .38, 1.26)));
    const upper = new Members(g, outlineLight(finish('foyer glass falloff', 0xffdfa7, .061, .38, .814)));
    base.material.opacity = .48;
    upper.material.opacity = .26;

    windowReturns(m);
    displays(m, font);
    entrances(m);
    terraceReturn(m);
    roofDetails(m);
    foyerLight(base, upper);
    for (const part of [...Object.values(m), base, upper]) {
      part.flush(geometry => {
        geometry.rotateY(-angle).translate(0, pavement, 0);
        // On narrow counters the final Float32 coordinates determine the
        // face normals more accurately than rotating a precomputed normal.
        if (part === m.blue || part === m.white) geometry.computeVertexNormals();
      });
    }
    return group();
  },
};
