import { Color, ShapeUtils, Vector2, Vector3 } from 'three';
import type { HardwareMold } from './hardwareMold';
import { block } from './smartCore';
import { axes, type Mold, turn, X, Y } from './speedMold';
import type { WeiLongVersion } from './weiLongVersions';

// WeiLong V11, booklet pp. 11–12 and the four ZiiCube teardowns (10–22).
// Scale the 55.5 mm cube to the shared 56 mm frame. Clearances and radii
// are estimates from the reference photos, including the AI close-ups 7–8.
const skin = 200, scales = 201, wall = 202, shadow = 203, pole = 204;
const cornerMagnet = 205, edgeMagnet = 206, cornerLens = 207, edgeLens = 208, rim = 209;
const wellFloor = 210, cornerCollar = 211, edgeCollar = 212;
const C = new Vector3(1, 1, 1).normalize(), E = new Vector3(1, 0, 1).normalize();
const U = X.clone().projectOnPlane(C).normalize(), V = C.clone().cross(U);
const across = new Vector3(1, 0, -1).normalize();

// Profile estimates in the shared 56 mm frame. The Ferrocore side view
// (TheCubicle detail 1 and k6JcapSxOKw, 188 s) puts the five ports closer
// to the facelets and the end of the magnet nearly flush with the saddle.
const stockEdge = { relief: 22.1, wells: 19.33, neck: 21.36, socket: 10.65, bore: .76, web: 11.6 };
const ferroEdge = { relief: 23.5, wells: 20.87, neck: 22.64, socket: 12.06, bore: .71, web: 11.94 };

function contour(n: number, radius: number, x = 0, y = 0) {
  return Array.from({ length: n }, (_, i) => {
    const t = i * 2 * Math.PI / n;
    return new Vector2(x + radius * Math.cos(t), y + radius * Math.sin(t));
  });
}

// Each edge capsule faces one of the matching corner capsules. There
// are always 24 such pairs, irrespective of which foot sockets are filled.
function pad(m: Mold, w: number, plane: number, lo: number, hi: number, edge: boolean, relief: number) {
  const n = axes[w].clone().multiplyScalar(edge ? Math.sign(plane) : -1);
  const position = (p: Vector2) => axes[w].clone().multiplyScalar(plane)
    .addScaledVector(axes[(w + 1) % 3], p.x).addScaledVector(axes[(w + 2) % 3], p.y);
  const square = [new Vector2(lo, lo), new Vector2(hi, lo), new Vector2(hi, hi), new Vector2(lo, hi)];
  if (edge) {
    // Follow the dished corner of the contact block up to its first flat
    // grid point (carriage in speedCubeGeometry). Keep the magnet seat flat.
    const cut = Math.sqrt((relief * relief - plane * plane) / 2);
    if (cut > lo) {
      const next = lo + (hi - lo) * .18;
      square[0].set(cut, cut);
      square.splice(1, 0, new Vector2(next, lo));
      square.push(new Vector2(lo, next));
    }
  }
  const seat = new Vector2(22.94, 22.94), hole = contour(40, 2.24, seat.x, seat.y);
  const face = [...square, ...hole].map(p => m.vertex(position(p), n, edge ? skin : scales, .47));
  for (const [a, b, c] of ShapeUtils.triangulateShape(square, [hole])) m.triangle(face[a], face[b], face[c]);
  const center = position(seat);
  turn(m, n, wall, [[0, 2.24], [-.04, 2.16], [-.16, 2.11], [-1.58, 2.11]], 40, center, .44);
  turn(m, n, rim, [[-1.6, 2.1], [-.12, 2.1], [-.04, 2.05], [-.03, 1.95], [-.12, 1.91]], 40, center, .47);
  turn(m, n, edge ? edgeMagnet : cornerMagnet, [[-1.52, 0], [-1.52, 1.45], [-.26, 1.45],
    [-.2, 1.4], [-.2, 1.32], [-.29, 1.28], [-.31, 0]], 40, center, .8);
  // The thick collar is much darker than the thin optical window over the
  // magnet on the smoked and red Ferrocore capsules (tribox inner view).
  turn(m, n, edge ? edgeCollar : cornerCollar, [[-1.51, 1.49], [-1.51, 1.96], [-.15, 1.96],
    [-.05, 1.91], [.005, 1.79], [.005, 1.55], [-.08, 1.46], [-.17, 1.35]], 40, center, .84);
  turn(m, n, edge ? edgeLens : cornerLens, [[-.17, 1.35], [-.09, 1.24], [-.03, .97], [-.028, 0]], 40, center, .84);
}

// In the magnetic-only versions the cylindrical socket remains open. The
// small magnet in the edge carrier is independent of the ball's pole count.
function socket(m: Mold, axis: Vector3, h: number, radius: number, filled: boolean) {
  const z = h + (filled ? .11 : 1.88);
  turn(m, axis, wall, [[z + .03, radius], [h + .08, radius], [h, radius + .09],
    [h, radius + .31], [h + .05, radius + .4], [h + .15, radius + .44],
    [h + 2.75, radius + .45]], 36, undefined, .65);
  if (filled) {
    turn(m, axis, pole, [[z + .04, 0], [z + .04, radius - .16], [z + .02, radius - .12],
      [z, radius - .095], [z, radius - .06], [z + .06, radius], [z + 1.15, radius],
      [z + 1.15, 0]], 36, undefined, .82);
  } else {
    turn(m, axis, shadow, [[z, 0], [z, radius]], 36, undefined, .26);
  }
}

function loft(m: Mold, surface: number, rings: Vector3[][], light = .64,
              skip?: (ring: number, col: number) => boolean) {
  let prev: number[] = [];
  for (const [i, points] of rings.entries()) {
    const before = rings[i - 1] ?? points, after = rings[i + 1] ?? points;
    const row = points.map((p, j) => {
      const t = points[(j + 1) % points.length].clone().sub(points[(j + points.length - 1) % points.length]);
      const d = after[j].clone().sub(p).normalize().add(p.clone().sub(before[j]).normalize());
      return m.vertex(p, t.cross(d).normalize(), surface, light);
    });
    if (prev.length) m.link(prev, row, skip && points.map((_, j) => skip(i, j)));
    prev = row;
  }
}

// The cup is part of a spherical race. Each lobe points toward a centre,
// with its shorter arc facing the adjacent edge saddle. Both skins share the
// same hole boundaries, including the rolled bevel around each eyelet.
function corner(m: Mold, filled: boolean) {
  const steps = [0, .16, .31, .46, .55, .63, .71, .79, .87, .94, .98, 1];
  const count = 96, last = 2 * steps.length - 1;
  const rings = Array.from({ length: last + 1 }, (_, i) => {
    const k = Math.min(i, last - i), sign = i < steps.length ? -1 : 1;
    const depth = 12.38 + sign * (k === 11 ? .39 : k === 10 ? .67 : .76);
    return Array.from({ length: count }, (_, j) => {
      const a = j * 2 * Math.PI / count, t = steps[k];
      // The three sides bow outward between lobes. Keep the two harmonics
      // in phase to round the tips without narrowing the bearing surface.
      const outline = 5.76 + .74 * Math.cos(3 * a) + .07 * Math.cos(6 * a);
      const radius = 1.48 + (outline - 1.48) * t;
      let x = radius * Math.cos(a), y = radius * Math.sin(a);
      const col = (j + 16) % 32 - 16, row = k - 6;
      if (Math.max(Math.abs(col), Math.abs(row)) <= 2) {
        const center = (j - col) * 2 * Math.PI / count;
        const b = Math.atan2(col, row), r = .76 * Math.max(Math.abs(col), Math.abs(row)) / 2;
        x = 5.26 * Math.cos(center) + r * Math.cos(center + b);
        y = 5.26 * Math.sin(center) + r * Math.sin(center + b);
      }
      return C.clone().multiplyScalar(Math.sqrt(depth * depth - x * x - y * y))
        .addScaledVector(U, x).addScaledVector(V, y);
    });
  });
  loft(m, skin, rings, .67, (i, j) =>
    ((i > 4 && i <= 8) || (i > last - 8 && i <= last - 4)) && (j + 2) % 32 < 4);
  for (const j of [0, 32, 64]) {
    const eyelet = (k: number, bevel: number) => Array.from({ length: 16 }, (_, i) => {
      const q = i >> 2, t = i % 4 - 2;
      const row = [4, 6 + t, 8, 6 - t][q], col = [t, 2, -t, -2][q];
      const point = rings[k ? last - row : row][(j + count + col) % count];
      const normal = rings[6][j].clone().sub(point).projectOnPlane(C).normalize();
      const p = point.clone().addScaledVector(normal, bevel).addScaledVector(C, (1 - 2 * k) * bevel);
      return m.vertex(p, normal, wall, bevel ? .36 : .61);
    });
    const rows = [eyelet(0, 0), eyelet(0, .09), eyelet(1, .09), eyelet(1, 0)];
    for (let i = 1; i < rows.length; i++) m.link(rows[i - 1], rows[i]);
  }
  socket(m, C, 10.39, 1.04, filled);
  turn(m, C, skin, [[13.01, 0], [13.01, 1.81], [12.86, 2.48], [13.08, 2.22], [13.31, 2.08],
    [23.63, 2.08], [23.96, 2.15], [24.13, 2.29], [24.27, 2.53], [24.35, 2.92],
    [24.32, 3.89], [24.44, 4.1], [24.62, 4.22], [25.75, 4.22], [25.75, 0]], 48);
}

function rounded(width: number, height: number, radius: number) {
  return Array.from({ length: 32 }, (_, j) => {
    const q = j >> 3, angle = (q + j % 8 / 7) * Math.PI / 2;
    return new Vector2((q === 0 || q === 3 ? width - radius : radius - width) + radius * Math.cos(angle),
      (q < 2 ? height - radius : radius - height) + radius * Math.sin(angle));
  });
}

function onEdge(x: number, y: number, z: number) {
  return E.clone().multiplyScalar(z).addScaledVector(across, x).addScaledVector(Y, y);
}

// The rectangular bracket has two deep pockets divided by the pole carrier
// and a pair of smaller eyes. See the MagLev and spring halves in photos 17/20.
function bracket(m: Mold, filled: boolean, profile: typeof stockEdge) {
  const { web } = profile;
  const point = (x: number, y: number, z: number) => onEdge(x, y, z + .045 * x * x + .184 * y * y);
  // The inside steps down from the continuous lip into a transverse slot.
  const rows = [
    [13.08, 3.14, .81, .14], [12.89, 3.14, .81, .14], [12.71, 3.19, .9, .15],
    [12.59, 3.23, 2.18, .9], [12.32, 3.27, 2.35, .91], [11.67, 3.43, 2.45, 1.03],
    [11.53, 3.55, 2.56, 1.14], [11.53, 3.79, 2.72, 1.26], [11.65, 3.92, 2.83, 1.34],
    [11.88, 3.99, 2.91, 1.39], [13.98, 3.99, 3.04, 1.39],
  ];
  const rings = rows.map(([z, w, h, r]) => rounded(w, h, r).map(p => point(p.x, p.y, z)));
  loft(m, skin, rings);
  // Translucent plastic backs the shallow saddle and the two outer eyes.
  // The narrow oil wells on the waist are much deeper in shadow.
  const floor = rings[0].map(p => m.vertex(p, E.clone().negate(), shadow, .48));
  for (let i = 2; i < floor.length; i++) m.triangle(floor[0], floor[i - 1], floor[i]);
  for (const sign of [-1, 1]) {
    // Stop the two webs inside the socket wall to leave the empty bore open.
    loft(m, skin, [[web, .05, 2.58, .04], [web + .02, .17, 2.62, .09],
      [web + .14, .24, 2.67, .12], [13.93, .26, 2.74, .12]].map(([z, w, h, r]) =>
      rounded(w, (h - .94) / 2, r).map(p => point(p.x, p.y + sign * (h + .94) / 2, z))));
    const axis = across.clone().multiplyScalar(sign * .38).sub(E).normalize();
    const ear = point(4.49 * sign, 0, 11.63);
    turn(m, axis, skin, [[-1.64, .99], [-.28, .98], [-.07, .92], [0, .83],
      [0, .69], [-.1, .61], [-.94, .61]], 24, ear);
    turn(m, axis, shadow, [[-.93, .61], [-.93, 0]], 24, ear, .49);
  }
  socket(m, E, profile.socket, profile.bore, filled);
}

const stripHeight = (x: number) => 5.69 - .042 * x * x;
const wellDepth = .75;

// Five oil wells on each side of the waist sit on a raised strip. Countersink
// each opening and shade the closed bottom so that it reads at a grazing angle.
function reservoirs(m: Mold, sign: number, height: number) {
  const n = Y.clone().multiplyScalar(sign);
  const point = (p: Vector2, depth: number) => onEdge(p.x, sign * (stripHeight(p.x) - depth), height + p.y);
  const strip = rounded(4.16, 1.14, .9);
  const centers = [-3, -1.5, 0, 1.5, 3];
  const holes = centers.map(x => contour(16, .565, x));
  const normal = (p: Vector2) => n.clone().addScaledVector(across, .084 * p.x).normalize();
  const face = [...strip, ...holes.flat()].map(p => m.vertex(point(p, 0), normal(p), skin, .65));
  for (const [a, b, c] of ShapeUtils.triangulateShape(strip, holes)) m.triangle(face[a], face[b], face[c]);
  const rimRows = [[4.16, 1.14, .9, 0], [4.27, 1.25, .99, .11], [4.32, 1.31, 1.05, .27],
    [4.35, 1.45, 1.15, .92], [4.17, 1.51, 1.2, 1.79], [3.68, 1.5, 1.26, 3.3], [3.1, 1.44, 1.25, 4.04]];
  loft(m, skin, rimRows.map(([w, h, r, d]) => {
    const row = rounded(w, h, r).map(p => point(p, d));
    return sign < 0 ? row.reverse() : row;
  }));
  for (const x of centers) {
    const well = [[0, .565], [.08, .47], [.66, .44], [wellDepth, .38]].map(([depth, r]) => {
      const row = contour(16, r, x).map(p => point(p, depth));
      return sign > 0 ? row.reverse() : row;
    });
    loft(m, wall, well, .35);
    const bottom = normal(new Vector2(x, 0));
    const base = well[3].map(p => m.vertex(p, bottom, wellFloor, .32));
    for (let i = 2; i < base.length; i++) m.triangle(base[0], base[i - 1], base[i]);
  }
}

function edge(m: Mold, filled: boolean, profile: typeof stockEdge) {
  bracket(m, filled, profile);
  const rise = profile.relief - stockEdge.relief;
  // The V-shaped rail curls toward the core at its ends (booklet, p. 11). A softer
  // secondary shoulder joins that blade to the waist of the piece.
  const sections = [
    [13.96, .94, .89], [14.08, 2.21, 2.21], [14.19, 3.59, 3.26],
    [14.31, 4.24, 5.62], [14.49, 4.88, 6.32], [14.67, 5.09, 6.55],
    [14.83, 5.18, 6.67], [15.51, 5.22, 6.69], [15.72, 5.16, 6.6],
    [15.89, 4.98, 6.38], [16.08, 4.39, 5.76], [16.31, 4.12, 5.25],
    [16.72, 4.03, 4.94], [17.84, 4.03, 4.94], [18.46, 4.28, 5.09],
    [19.85, 4.55, 5.16], [21.36, 4.87, 5.34], [21.94 + rise / 2, 5.34, 5.82],
    [22.57 + rise, 6.28, 6.51], [22.63 + rise, 1.14, 1.14],
  ];
  const rings = sections.map(([z, w, h], i) => contour(64, 1).map(p => {
    const x = p.x * w, y = p.y * h;
    const shoulder = .26 * (Math.hypot(x, .87) - .87) - .024 * y * y;
    const blade = -.038 * x * x + .016 * y * y;
    const blend = Math.min(1, Math.max(0, (14 - i) / 4));
    // Relieve only the wall behind the raised strip. A plain elliptical
    // section would cut through the bottoms of the middle three wells.
    const limit = stripHeight(x) - wellDepth - .08;
    const waist = z >= 18.46 && z <= profile.neck ? Math.sign(y) * Math.min(Math.abs(y), limit) : y;
    return onEdge(x, waist, z + Math.min(1, i / 4) * (blend * blade + (1 - blend) * shoulder));
  }));
  loft(m, skin, rings);
  reservoirs(m, -1, profile.wells);
  reservoirs(m, 1, profile.wells);
}

// The radial sleeves and small catches behind the coloured plates become
// visible through the clear mouldings (Guided Recovery, product views 1–3).
// The base of each sleeve is centred on the bore in the corresponding foot.
function clearInsert(m: Mold, cornerPiece: boolean) {
  const axis = cornerPiece ? C : E, base = cornerPiece ? 25.08 : 21.96;
  const end = cornerPiece ? 42.16 : 34.69;
  turn(m, axis, wall, [[base, 2.37], [base + .49, 2.37], [base + .68, 2.23],
    [base + .72, 1.78], [base + .92, 1.65], [base + 4.16, 1.65], [base + 4.27, 1.51],
    [end - .24, 1.51], [end - .06, 1.43], [end, 1.28], [end, 1.08], [end - .07, 1.01],
    [base + .58, 1.01], [base + .53, .94], [base + .53, 0]], 32);
  const sides = cornerPiece ? axes : [axes[0], axes[2]];
  for (const side of sides) {
    const radius = side.clone().projectOnPlane(axis).normalize();
    const web = axis.clone().multiplyScalar(base + 2.52).addScaledVector(radius, 2.03);
    block(m, wall, web, axis, radius, .95, .48, 4.81);
    // Tabs are parallel to the inner face of each cap and turn with it.
    const along = side.clone().cross(axis).normalize();
    const tangent = along.clone().cross(side);
    for (const sign of [-1, 1]) {
      const seat = axis.clone().multiplyScalar(cornerPiece ? 18.6 * Math.sqrt(3) : 18.6 * Math.SQRT2)
        .addScaledVector(side, 7.16).addScaledVector(along, sign * (cornerPiece ? 8.85 : 7.15));
      block(m, wall, seat, side, tangent, 3.1, .57, 1.3);
      block(m, wall, seat.addScaledVector(side, -.6), side, tangent, 2.8, .9, .39);
    }
  }
}

// The round seats and the little folded catches are visible through the
// coloured inserts of MY8336 (views 1 and 2). Their depth is estimated.
function guidedInsert(m: Mold, cornerPiece: boolean) {
  clearInsert(m, cornerPiece);
  if (cornerPiece) {
    for (const axis of axes) {
      const base = new Vector3(21.04,21.04,21.04).addScaledVector(axis,-21.04);
      turn(m, axis, wall, [[24.96,1.54],[24.96,1.81],[25.08,1.92],[26.04,1.92],
        [26.32,2.08],[26.32,1.48],[26.23,1.41],[25.07,1.41],[24.96,1.54]], 32, base, .58);
    }
  } else {
    for (const axis of [axes[0],axes[2]]) {
      const perpendicular = axis.clone().cross(Y);
      const seat = new Vector3(13.42,0,13.42).addScaledVector(axis,12.26);
      for (const sign of [-1,1]) {
        block(m,wall,seat.clone().addScaledVector(Y,sign*2.08),axis,perpendicular,3.04,.44,1.31);
      }
      block(m,wall,seat.addScaledVector(axis,-.54),axis,perpendicular,3.04,3.91,.38);
    }
  }
}

export function weiLongFeet(variant: WeiLongVersion): Pick<HardwareMold,
  'preform' | 'cornerFoot' | 'edgeFoot' | 'pad' | 'bodySurface' | 'padSurface' | 'edgeRelief' | 'cornerRelief' | 'palette'> {
  const { ferrocore } = variant;
  const profile = ferrocore ? ferroEdge : stockEdge;
  const transparentBlue = variant.id === 'transparent-blue';
  const clear = variant.color === 'clear' || transparentBlue;
  const finish = clear ? 'clear' : 'plastic';
  const pink = variant.color === 'pink';
  const powderBlue = variant.picube && variant.color === 'blue';
  const blue = transparentBlue ? 0x298ceb : powderBlue ? 0xb6def5 : 0x145fc2;
  const color = { white: 0xf3e6cc, clear: 0xe7eff7, blue, black: 0x191a20, pink: 0xffc4d3, grey: 0x6c747c }[variant.color];
  // TheCubicle's Ferrocore V2 layer photos show smoke-coloured corner windows
  // and ruby edge windows. The axial magnets in the two feet stay bare.
  const cornerColor = ferrocore ? 0x534d46 : variant.guided ? 0x6c58a6
    : pink ? 0xc153a2 : powderBlue ? 0x187cac : 0x168eb3;
  const edgeColor = ferrocore ? 0xb13324 : pink ? 0xf58396 : powderBlue ? 0x448d97 : 0x76cc1c;
  return {
    bodySurface: skin, padSurface: scales, edgeRelief: profile.relief, cornerRelief: 25.25,
    pad: (m, w, plane, lo, hi, edge) => pad(m, w, plane, lo, hi, edge, profile.relief),
    preform: variant.guided ? guidedInsert : clear ? clearInsert : undefined,
    cornerFoot: m => corner(m, variant.core > 0),
    edgeFoot: m => edge(m, variant.edgeRepulsion, profile),
    palette: {
      [skin]: [color, finish], [scales]: [color, finish], [wall]: [color, finish],
      [wellFloor]: [new Color(color).multiplyScalar(.16).getHex(), 'ink'],
      [shadow]: [new Color(color).multiplyScalar(clear ? .48 : .59).getHex(), 'plastic'],
      [pole]: [0x918e8d, 'metal'], [rim]: [ferrocore ? 0x392326 : 0x2b3e52, 'plastic'],
      [cornerMagnet]: [ferrocore ? 0xc7bfad : powderBlue ? 0x778f95 : cornerColor, 'metal'],
      [edgeMagnet]: [ferrocore ? 0xfc9074 : powderBlue ? 0xa9b8b7 : edgeColor, 'metal'],
      [cornerCollar]: [cornerColor, 'clear'], [edgeCollar]: [edgeColor, 'clear'],
      [cornerLens]: [ferrocore ? 0xbab6a9 : cornerColor, 'clear'],
      [edgeLens]: [ferrocore ? 0xd95b4b : edgeColor, 'clear'],
    },
  };
}
