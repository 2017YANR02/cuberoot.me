import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { airHandler } from './space-shanghai-roofs';
import { east, north, pi, sides, south, west, type Exchange } from './space-shanghai-sse-tower-kit';

const base = 7.65, grid = 11.7, chord = base + 6 * grid;
const soffit = chord - 3.9, crown = chord + 2 * grid;
const glass = 16.56, edge = 58.74, throat = 26.25;

// The four stacked crosses on either pier share their highest node line
// with the three spans across the head. The opening survives all the way
// through the block. The office slabs do not fill the central rectangle.
export function exchangeFrame(k: Exchange) {
  const { m, box, rect, pane, strip } = k;
  for (const [side, face] of [east, west].entries()) {
    for (const dir of sides) {
      const centre = dir * (edge + 31.5) / 2;
      rect(m.alloy, face, centre, base / 2, 16.28, edge - 31.5, base, 1.21);
      pane(m.skin, face, centre, (base + 31.05) / 2, glass, edge - 31.5, 23.4, 18, 6, side * 92 - centre, 2);
      pane(m.skin, face, dir * (edge + throat) / 2, (31.05 + crown) / 2, glass, edge - throat,
        crown - 31.05, 22, 18, side * 92 + dir * 20, 8);
      // The central pier grows a short return above each side of the podium.
      rect(m.alloy, face, dir * 28.87, 33.56, 16.73, 5.33, 5.03, .46);
      for (let j = 0; j < 23; j++) {
        const x = dir * (throat + (edge - throat) * j / 22);
        const y = j < 4 ? 36.06 : base;
        rect(m.trim, face, x, (crown + y) / 2, 16.6, .078, crown - y, .145);
      }
      for (let n = 1; n < 24; n++) {
        const y = base + n * grid / 3;
        if (n % 3) {
          const w = n < 8 ? edge - 31.5 : edge - throat;
          rect(m.trim, face, dir * (edge - w / 2), y, 16.65, w, .126, .18);
        }
      }
      for (const x of [31.5, 42, 52.5]) {
        rect(m.alloy, face, x * dir, crown / 2, 17.18, x === 42 ? .86 : 1.41, crown, 1.61);
        rect(m.strut, face, x * dir, crown / 2, 18.005, x === 42 ? .77 : 1.37, crown, .087);
      }
      for (let n = 0; n <= 8; n++) {
        const y = base + n * grid;
        const start = n < 2 ? 31.13 : throat - .23;
        const w = edge - start;
        rect(m.alloy, face, dir * (edge - w / 2), y, 17.3, w, 1.05, 1.85);
        rect(m.strut, face, dir * (edge - w / 2), y + .461, 18.245, w + .11, .14, .117);
        rect(m.dark, face, dir * (edge - w / 2), y - .476, 17.865, w, .084, .94);
      }
      // Uprights, long diagonals and projecting chords sit on different
      // planes, like the folded aluminium skins over the actual steelwork.
      for (let row = 0; row < 4; row++) {
        cross(face, dir * 42, base + 2 * row * grid);
      }
      // The two lower service doors are set in the solid base at either end.
      for (const door of [46.03, 55.16]) {
        rect(m.dark, face, dir * door, 1.67, 16.923, 2.14, 2.978, .167);
        for (const s of sides) {
          rect(m.trim, face, dir * door + s * .515, 1.631, 17.04, .988, 2.782, .113);
          rect(m.strut, face, dir * door + s * .106, 1.38, 17.17, .048, .588, .169);
        }
        rect(m.light, face, dir * door, 3.293, 16.97, 1.1, .087, .11);
      }
    }
    // One extra floor below the six-storey truss. A double clerestory
    // steps back along the eastern edge of the upper roof.
    pane(m.skin, face, 0, (soffit + crown) / 2, glass, throat * 2, crown - soffit, 35, 7, 141 * side, 19);
    for (let j = 1; j < 35; j++) rect(m.trim, face, (j - 17.5) * 1.5, (soffit + crown) / 2,
      16.61, .077, crown - soffit, .157);
    for (let n = 0; n < 7; n++) if (n % 3 !== 1) {
      rect(m.trim, face, 0, soffit + n * grid / 3, 16.66, 52.55, .117, .156);
    }
    for (const x of [-21, -10.5, 0, 10.5, 21]) {
      rect(m.alloy, face, x, chord + grid, 17.19, .98, 2 * grid, 1.59);
      rect(m.strut, face, x, chord + grid, 18.006, .91, 2 * grid, .083);
    }
    for (const x of [-21, 0, 21]) cross(face, x, chord);
    for (const y of [chord, chord + grid, crown]) {
      rect(m.alloy, face, 0, y, 17.31, 52.06, 1.05, 1.85);
      rect(m.strut, face, 0, y + .461, 18.249, 52.032, .14, .12);
      rect(m.dark, face, 0, y - .476, 17.872, 52.064, .084, .94);
    }
    rect(m.strut, face, 0, soffit, 16.59, 52.6, .4, .81);
  }
  function cross(face: Face, centre: number, bottom: number) {
    for (const d of sides) {
      const x = centre - d * 10.5, end = centre + d * 10.5;
      const cap = 17.87 + d * .045;
      strip(m.alloy, face, x, bottom, end, bottom + 2 * grid, cap - .696, 1.15, 1.33);
      strip(m.strut, face, x, bottom, end, bottom + 2 * grid, cap, 1.087, .088);
    }
    rect(m.strut, face, centre, bottom + grid, 18.268, 1.48, 1.43, .107);
    for (const x of sides) for (const h of sides) {
      rect(m.trim, face, centre + x * .526, bottom + grid + h * .472, 18.341, .09, .09, .058);
    }
  }

  for (const dir of sides) {
    const outer = dir === -1 ? north : south, inner = dir === -1 ? south : north;
    // The two smooth vertical blades hide the cores, with a recessed
    // strip of diagonal braces down the outer ends of the towers.
    box(m.alloy, dir * 57.75, 8.29, 0, 2.18, 16.58, 33.63);
    rect(m.dark, outer, 0, 59.16, 57.48, 7.28, 85.28, .52);
    for (const s of sides) {
      rect(m.alloy, outer, s * 5.8, 59.09, 58.154, 4.67, 85.33, 2.173);
      rect(m.trim, outer, s * 3.49, 59.07, 59.261, .169, 85.03, .129);
    }
    for (let j = 0; j < 8; j++) {
      strip(m.strut, outer, j % 2 ? 3.49 : -3.49, 16.55 + 10.6 * j,
        j % 2 ? -3.49 : 3.49, 27.15 + 10.6 * j, 58.19, .948, .813);
    }
    for (const s of sides) {
      pane(m.skin, outer, s * 12.25, (base + crown) / 2, edge, 8.64, crown - base, 6, 24, 65 * s, 2);
      pane(m.skin, inner, s * 12.05, (soffit + 36.06) / 2, -throat, 9.05, soffit - 36.06, 6, 10, 87 * s, 9);
      for (let n = 0; n <= 8; n++) {
        rect(m.alloy, outer, s * 13.02, base + n * grid, edge - .315, 10.44, 1.08, 1.12);
        if (n > 2 && n < 6) rect(m.alloy, inner, s * 13.011, base + n * grid, -throat - .329, 10.45, 1.08, 1.11);
      }
      for (let i = 1; i < 6; i++) {
        rect(m.trim, outer, s * (7.93 + i * 1.44), 54.45, 58.78, .093, 93.62, .169);
      }
    }
    rect(m.alloy, inner, 0, 54.11, -26.53, 15.24, 40.23, 1.79);
    for (const y of [42.75, 54.45, 66.15]) {
      rect(m.strut, inner, 0, y, -25.585, 15.29, .58, .573);
    }
    box(m.alloy, dir * 42.24, crown, 0, 33.46, .65, 33.12);
    roofPlant(k, dir);
  }
  bridge(k);
  mast(k);
}

function bridge({ m, box, pane, rect, strip }: Exchange) {
  // Inner court open to the sky on every floor of the bridge. The mast
  // passes through this well and is never hidden by a solid roof slab.
  for (const d of sides) {
    const inFace = d === -1 ? west : east;
    const outFace = d === -1 ? east : west;
    const end = d === -1 ? south : north;
    box(m.alloy, 0, soffit + .085, d * 11.35, 52.62, .391, 10.42);
    box(m.alloy, d * 23.67, soffit + .076, 0, 5.25, .347, 12.32);
    pane(m.skin, inFace, 0, 90.12, -6.14, 42.12, 32.64, 28, 8, 53 * d, 19);
    pane(m.skin, end, 0, 90.12, -21.05, 12.28, 32.64, 8, 8, 91 * d, 19);
    for (let i = -2; i <= 2; i++) {
      const x = i * 8.4;
      rect(m.trim, inFace, x, 90, -6.008, .443, 32.46, .442);
      if (i < 2) strip(m.strut, inFace, x, i % 2 ? 74.06 : 81.8, x + 8.4, i % 2 ? 81.8 : 74.06, -5.893, .51, .536);
    }
    for (const y of [74.04, 81.79, 93.41, 105.36]) rect(m.strut, inFace, 0, y, -5.965, 42.22, .53, .56);
    for (let j = 0; j < 6; j++) {
      rect(m.trim, outFace, 0, soffit - .126, 7.1 + 1.66 * j, 52.45, .04, .049);
    }
    for (let j = -15; j <= 15; j++) box(m.trim, j * 1.626, soffit - .142, d * 11.35, .051, .05, 10.35);
    box(m.dark, 0, crown + .17, d * 11.42, 61.5, .69, 10.31);
    pane(m.skin, outFace, 0, 103.78, 15.01, 63.21, 4.78, 42, 1, 87 * d, 26);
    box(m.trim, 0, 106.34, d * 10.575, 61.75, .52, 9.07);
    box(m.trim, d * 25.97, 106.32, 0, 9.94, .529, 12.08);
    for (const z of [6.16, 15.018]) box(m.strut, 0, 106.731, d * z, 62.44, .416, .32);
    box(m.strut, d * 21, 106.74, 0, .326, .42, 12.28);
    box(m.strut, 0, 103.46, d * 15.49, 62.54, .32, .99);
  }
}

function roofPlant({ g, m, box, rect, drum, pane }: Exchange, dir: number) {
  const x = dir * 44.73;
  // Two service enclosures rise above the main office roof. The outer
  // grilles, cooling decks and blades are separate from the glazed floors.
  box(m.alloy, x, 109.33, 0, 28.71, 15.57, 15.88);
  box(m.vent, x, 117.13, 0, 26.67, .25, 13.8);
  for (const s of sides) {
    const face = s === -1 ? east : west;
    box(m.strut, x, 117.59, s * 7.815, 28.97, .97, .32);
    box(m.strut, x + s * 14.224, 117.603, 0, .31, 1.066, 15.52);
    const u = dir * s * 42;
    rect(m.alloy, face, u, 107.19, 12.39, 21.94, 11.95, 9.71);
    pane(m.skin, face, u, 103.772, 17.265, 20.84, 3.61, 14, 1, 12 * dir - s, 26);
    rect(m.vent, face, u, 109.527, 17.281, 20.88, 6.66, .29);
    for (const j of [-1, 0, 1]) rect(m.strut, face, u + 10.5 * j, 107.41, 17.524, .79, 11.69, .673);
    for (const y of [105.74, 112.878]) rect(m.strut, face, u, y, 17.51, 21.89, .57, .719);
    box(m.dark, dir * 42, 113.235, s * 12.5, 20.97, .184, 8.846);
    for (let j = -1; j <= 1; j++) {
      const at = dir * (42 + j * 6.73);
      box(m.trim, at, 114.285, s * 12.55, 5.1, 1.96, 4.85);
      drum(m.dark, at, 115.29, s * 12.55, 1.856, .169, 1.856, 16);
      drum(m.alloy, at, 115.431, s * 12.55, .427, .177);
      for (let blade = 0; blade < 3; blade++) {
        const dx = Math.cos(blade * pi / 3) * 1.81, dz = Math.sin(blade * pi / 3) * 1.81;
        g.beam([at - dx, 115.487, s * 12.55 - dz], [at + dx, 115.487, s * 12.55 + dz], .087, m.strut);
      }
    }
  }
  airHandler(g, localFace(x + 5.3 * dir, 0, 0), 0, 117.25, 0, 10.1, 2.12, 5.04, m.trim, m.dark);
  if (dir < 0) {
    for (const dx of [2.15, 7.65]) {
      const baseX = x + dx;
      drum(m.trim, baseX, 118.18, .76, .198, 1.892);
      const dish = new THREE.SphereGeometry(1.91, 18, 5, 0, 2 * pi, 0, .44 * pi)
        .scale(1, .28, 1).rotateX(pi - .75);
      g.add(dish, m.strut, [baseX, 119.24, .76]);
      g.beam([baseX, 118.94, .76], [baseX, 120.28, -.41], .051, m.dark);
    }
  }
  drum(m.rose, x + dir * 13.87, 118.39, -7.6, .153, .64);
}

function mast({ g, m, box, drum }: Exchange) {
  // The mapped 180 m describes the needle, not a solid 180 m block.
  // Its foot is on the lower trading hall roof, one bay north of centre.
  const x = -10.5;
  box(m.trim, x, 38.12, 0, 3.8, 1.4, 3.8);
  const radius = (y: number) => y <= 110 ? 1.093 : 1.093 - (y - 110) * .0153;
  for (let i = 0; i < 36; i++) {
    const low = 38.8 + 3.6 * i, high = low + 3.6;
    const r = radius(low), t = radius(high);
    const rib = .044 + .09 * r;
    for (let j = 0; j < 4; j++) {
      const c = j === 0 || j === 3 ? 1 : -1, a = j < 2 ? 1 : -1;
      const c2 = j % 2 ? c : -c, b = j % 2 ? -a : a;
      g.beam([x + c * r, low, a * r], [x + c * t, high, a * t], rib, m.strut);
      g.beam([x + c * r, low, a * r], [x + c2 * r, low, b * r], rib * .66, m.alloy);
      g.beam([x + c * r, low, a * r], [x + c2 * t, high, b * t], rib * .74, m.strut);
      if (i < 21) g.beam([x + c * t, high, a * t], [x + c2 * r, low, b * r], rib * .58, m.trim);
    }
    if (i % 8 === 4) box(m.alloy, x, low, 0, 2 * r + .55, .218, 2 * r + .55);
  }
  drum(m.alloy, x, 174.12, 0, .086, 11.64, .29);
  drum(m.rose, x, 179.946, 0, .112, .108);
}
