import { ShapeUtils, Vector2, Vector3 } from 'three';
import { axes, type Mold, PAD, POM, turn, X, Y } from './speedMold';

// AoLong V6, 20-magnet ball core. Dimensions estimated from the detached
// pieces and feature plates 18/19, in the renderer's nominal 56 mm frame.
export const AOF = { corner: 60, edge: 61, collar: 62, magnet: 63 } as const;

// Each interface has a coloured encapsulation on both sides. A common
// centre puts the three corner seats opposite the two seats of each edge.
export function aolongPad(m: Mold, w: number, plane: number, start: number, end: number, edge: boolean) {
  const u = axes[(w + 1) % 3], v = axes[(w + 2) % 3];
  const normal = axes[w].clone().multiplyScalar(edge ? Math.sign(plane) : -1);
  const point = (p: Vector2) => axes[w].clone().multiplyScalar(plane).addScaledVector(u, p.x).addScaledVector(v, p.y);
  const square = [new Vector2(start, start), new Vector2(end, start), new Vector2(end, end), new Vector2(start, end)];
  const seat = new Vector2(23.34, 23.34);
  const socket = Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16;
    return seat.clone().add(new Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(2.53));
  });
  const holes = [socket];
  // Three blind lubricant reservoirs perpendicular to the edge stem.
  // Slightly bow the outermost row around the circular magnet housing.
  if (edge) for (const offset of [17.9, 18.86, 19.82]) {
    const slot: Vector2[] = [], wall: number[][] = [[], [], []];
    for (const sign of [1, -1]) for (let i = -3; i <= 3; i++) {
      const a = i * Math.PI / 6;
      const x = sign * (1.42 + .47 * Math.cos(a));
      const y = sign * .47 * Math.sin(a) + (offset > 19 ? .083 * x * x : 0);
      const p = new Vector2(offset + (y + x) / Math.SQRT2, offset + (y - x) / Math.SQRT2);
      const center = new Vector2(offset + sign * 1.42 / Math.SQRT2, offset - sign * 1.42 / Math.SQRT2);
      const into = point(center).sub(point(p)).normalize();
      slot.push(p);
      wall[0].push(m.vertex(point(p), normal, POM, .64));
      wall[1].push(m.vertex(point(p).addScaledVector(into, .11).addScaledVector(normal, -.15), into, POM, .45));
      wall[2].push(m.vertex(point(p).addScaledVector(into, .16).addScaledVector(normal, -.72), normal, POM, .2));
    }
    holes.push(slot);
    m.link(wall[0], wall[1]);
    m.link(wall[1], wall[2]);
    for (let i = 2; i < slot.length; i++) m.triangle(wall[2][0], wall[2][i - 1], wall[2][i]);
  }
  const patch = [...square, ...holes.flat()].map(p => m.vertex(point(p), normal, PAD, .47));
  for (const [a, b, c] of ShapeUtils.triangulateShape(square, holes)) m.triangle(patch[a], patch[b], patch[c]);

  const origin = point(seat);
  turn(m, normal, POM, [[0, 2.53], [-.05, 2.43], [-.27, 2.35]], 32, origin, .44);
  turn(m, normal, AOF.collar, [[-.3, 2.36], [-.1, 2.36], [-.02, 2.28], [.015, 2.14],
    [.015, 2.05], [-.09, 1.98], [-.09, 1.75], [-.18, 1.65]], 32, origin);
  turn(m, normal, edge ? AOF.edge : AOF.corner, [[-.21, 1.68], [-.09, 1.68],
    [-.015, 1.6], [.01, 1.44], [.035, .72], [.04, 0]], 32, origin, .78);
}

// Use the same loft for the triangular cup and the swept edge blade. The
// contour winds around the stem and the profile runs from the bore to the
// crown, so the normal follows the rolled lip all the way to the back.
function loft(m: Mold, rings: Vector3[][], skip?: (row: number, col: number) => boolean) {
  let prev: number[] = [];
  rings.forEach((points, i) => {
    const before = rings[i - 1] ?? points, after = rings[i + 1] ?? points;
    const n = points.length;
    const row = points.map((p, j) => {
      const tangent = points[(j + 1) % n].clone().sub(points[(j + n - 1) % n]);
      const slope = after[j].clone().sub(p).normalize().add(p.clone().sub(before[j]).normalize());
      return m.vertex(p, tangent.cross(slope).normalize(), POM, .62);
    });
    if (prev.length) m.link(prev, row, skip && points.map((_, j) => skip(i, j)));
    prev = row;
  });
}

export function aolongCornerFoot(m: Mold, linked = false) {
  const axis = new Vector3(1, 1, 1).normalize();
  const u = X.clone().projectOnPlane(axis).normalize(), v = axis.clone().cross(u);
  // From the bore towards the rim and back again. The four shallow ridges
  // on the back (three in the linked mould) taper off at the oil ports.
  const stations = [.30, .45, .58, .66, .74, .82, .90, .965, 1, 1, .965, .90, .82, .74, .66, .58, .5, .42, .30];
  const rings = stations.map((t, i) => Array.from({ length: 72 }, (_, j) => {
    const a = j * Math.PI / 36;
    const lobe = Math.cos(3 * a);
    const r = t === .30 ? 1.95 : t * (6.12 + .635 * lobe + .075 * Math.cos(6 * a));
    const p = u.clone().multiplyScalar(r * Math.cos(a)).addScaledVector(v, r * Math.sin(a));
    // Fit a circle to a four-by-four patch in each skin. Both skins use
    // the same in-plane coordinates so a short cylindrical wall joins them.
    const col = (j + 12) % 24 - 12, row = (i < 9 ? i : 17 - i) - 4;
    if (Math.max(Math.abs(col), Math.abs(row)) <= 2) {
      const angle = (j - col) * Math.PI / 36;
      const d = new Vector2(row, col).normalize().multiplyScalar(.9 * Math.max(Math.abs(col), Math.abs(row)) / 2);
      p.copy(u).multiplyScalar((5 + d.x) * Math.cos(angle) - d.y * Math.sin(angle))
        .addScaledVector(v, (5 + d.x) * Math.sin(angle) + d.y * Math.cos(angle));
    }
    const side = i < 8 ? 0 : i === 8 ? .17 : i === 9 ? .76 : 1;
    const groove = i >= 11 && i <= (linked ? 15 : 17) && i % 2 === 1
      ? (linked ? .19 : .12) * (1 - lobe) : 0;
    return p.addScaledVector(axis, 13.5 + 1.3 * side - (.055 + .008 * side) * p.lengthSq() - groove);
  }));
  loft(m, rings, (i, j) => (i > 2 && i <= 6 || i > 11 && i <= 15) && (j + 2) % 24 < 4);
  for (const tip of [0, 24, 48]) {
    const wall = (back: boolean) => {
      const points: number[] = [];
      for (let side = 0; side < 4; side++) for (let k = -2; k < 2; k++) {
        const i = [2, 4 + k, 6, 4 - k][side], j = [k, 2, -k, -2][side];
        const p = rings[back ? 17 - i : i][(tip + 72 + j) % 72];
        const n = rings[4][tip].clone().sub(p).projectOnPlane(axis).normalize();
        points.push(m.vertex(p, n, POM, .34));
      }
      return points;
    };
    m.link(wall(false), wall(true));
  }

  // Fixed pole in the shallow bowl, with the stem extending into the piece.
  turn(m, axis, AOF.magnet, [[11.88, 0], [11.88, 1.25], [11.94, 1.37], [12.16, 1.37]], 36);
  turn(m, axis, POM, [[12.12, 1.37], [11.89, 1.39], [11.84, 1.48], [11.84, 1.7],
    [11.96, 1.82], [13.14, 1.82], [13.291, 1.95]], 72);
  const collar: [number, number][] = linked
    ? [[23.78, 3.62], [23.84, 3.62], [23.84, 1.46], [23.78, 1.42], [12.12, 1.37]]
    : [[23.88, 3.62], [24.32, 3.93], [24.36, 0]];
  turn(m, axis, POM, [[14.56, 1.95], [14.95, 1.89], [15.28, 1.85], [21.96, 1.85],
    [22.75, 1.93], [23.28, 2.11], [23.58, 2.65], ...collar], 72);
}

// The buckle visible at 2:51–2:55 in the teardown wraps over the V. A pocket
// on either side of the fixed pole and two eyelets follow the curved face.
function edgeBuckle(m: Mold, axis: Vector3, across: Vector3) {
  const base = 13.56;
  const point = (x: number, y: number, depth: number) => axis.clone()
    .multiplyScalar(base + .106 * x * x + .063 * y * y + depth).addScaledVector(across, x).addScaledVector(Y, y);
  for (const sign of [-1, 1]) {
    const bands = [
      [.82, .58, 1.1, .21], [.19, .58, 1.1, .21], [.03, .76, 1.28, .38],
      [0, 1.16, 1.76, .55], [0, 1.68, 2.48, .84], [.13, 1.79, 2.62, .98],
      [.38, 1.81, 2.65, .99], [1.85, 1.79, 2.62, .98],
    ];
    const rings = bands.map(([depth, w, h, r]) => Array.from({ length: 24 }, (_, j) => {
      const q = Math.floor(j / 6);
      const t = (q + j % 6 / 5) * Math.PI / 2;
      const x = (q === 0 || q === 3 ? w - r : r - w) + r * Math.cos(t);
      const y = (q < 2 ? h - r : r - h) + r * Math.sin(t);
      return point(sign * 1.8 + x, y, depth);
    }));
    loft(m, rings);
    const floor = rings[0].map(p => m.vertex(p, axis.clone().negate(), POM, .28));
    for (let i = 2; i < floor.length; i++) m.triangle(floor[0], floor[i - 1], floor[i]);
    const ear = point(sign * 4.44, 0, .06);
    const out = across.clone().multiplyScalar(sign * .94).sub(axis).normalize();
    turn(m, out, POM, [[-1.27, 1.02], [-.13, 1.02], [0, .9], [0, .72], [-.12, .59],
      [-.79, .59], [-.8, 0]], 24, ear, .5);
  }
  turn(m, axis, AOF.magnet, [[13.48, 0], [13.48, .78], [13.53, .88], [13.8, .88]], 32);
  turn(m, axis, POM, [[13.8, .88], [13.5, .89], [13.44, .99], [13.44, 1.1],
    [13.52, 1.18], [14.8, 1.18], [15.1, 0]], 32);
}

// Super AoLong detail plate 29 and loose pieces 33228 and 33749.
// Cut three rows of blind wells in each flank. Each lip shares the
// boundary of a 4 by 3 patch on the curved neck, down to the vertex.
function oilWells(m: Mold, axis: Vector3, across: Vector3, rings: Vector3[][]) {
  for (const side of [16, 48]) for (let row = 13; row < 22; row += 3) {
    for (let col = side - 6; col < side + 6; col += 4) {
      const rim: number[] = [], surface: Vector3[] = [];
      const trace = (i: number, j: number) => {
        const p = rings[i][j];
        const tangent = rings[i][j + 1].clone().sub(rings[i][j - 1]);
        const rise = rings[i + 1][j].clone().sub(rings[i - 1][j]);
        rim.push(m.vertex(p, tangent.cross(rise).normalize(), POM, .62));
        surface.push(p);
      };
      for (let j = 0; j < 4; j++) trace(row, col + j);
      for (let i = 0; i < 3; i++) trace(row + i, col + 4);
      for (let j = 4; j > 0; j--) trace(row + 3, col + j);
      for (let i = 3; i > 0; i--) trace(row + i, col);
      const a = (col + 2) * Math.PI / 32;
      const n = across.clone().multiplyScalar(Math.cos(a) / 4.4).addScaledVector(Y, Math.sin(a) / 5.22).normalize();
      const t = axis.clone().cross(n);
      const origin = rings[row+1][col+2].clone().lerp(rings[row+2][col+2], .5);
      const directions = surface.map(p => p.clone().sub(origin).projectOnPlane(n).normalize());
      let previous = rim;
      for (const [width, depth, slope, shade] of [
        [.61, .024, 0, .61], [.55, .056, .72, .47], [.485, .14, 1.42, .39],
        [.445, .68, 1.59, .24], [.375, .8, 2.7, .21],
      ]) {
        const next = directions.map(d => {
          const delta = d.dot(t) * width;
          const p = origin.clone().addScaledVector(d, width).addScaledVector(n, -depth - .13*delta*delta);
          return m.vertex(p, n.clone().multiplyScalar(Math.cos(slope)).addScaledVector(d, -Math.sin(slope)), POM, shade, depth);
        });
        m.link(previous, next);
        previous = next;
      }
      const floor = m.vertex(origin.addScaledVector(n, -.814), n, POM, .19, .814);
      previous.forEach((v,i) => m.triangle(floor, v, previous[(i+1)%previous.length]));
    }
  }
}

export function aolongEdgeFoot(m: Mold, linked = false) {
  const axis = new Vector3(1, 0, 1).normalize(), across = new Vector3(1, 0, -1).normalize();
  edgeBuckle(m, axis, across);

  // A single blade. In section the sides lift into a shallow V. Lengthwise
  // the blade arches over the cup, curling down at the rounded ends.
  // Stations are height, half-width across the V and half-length along Y.
  // Keep the tips short of the next blade's inner flank during a half turn.
  const stations = [
    [14.52, .97, .97], [14.74, 2.23, 2.27], [14.96, 2.5, 3.63],
    [15.06, 3.05, 4.83], [15.12, 4.15, 6.45], [15.2, 4.98, 7.12],
    [15.34, 5.19, 7.32], [15.51, 5.28, 7.45], [15.99, 5.42, 7.56],
    [16.18, 5.39, 7.54], [16.27, 5.28, 7.39], [16.48, 4.92, 6.45],
    [16.78, 4.66, 5.69], [17.11, 4.53, 5.37], [17.81, 4.42, 5.24],
    [18.3, 4.4, 5.22], [18.8, 4.4, 5.22], [19.3, 4.4, 5.22],
    [19.9, 4.4, 5.22], [20.4, 4.4, 5.22], [20.9, 4.46, 5.32],
    [21.44, 4.75, 5.56], [21.93, 5.62, 5.99], [22.45, 6.45, 6.66], [22.45, 1.1, 1.6],
  ];
  const rings = stations.map(([h, width, length], i) => Array.from({ length: 64 }, (_, j) => {
    const t = j * Math.PI / 32;
    const shoulder = Math.min(1, i / 4);
    // Two rows of small lubricant dimples on the narrow waist.
    const dimple = !linked && (h === 18.8 || h === 20.4) && [10, 16, 22].includes(j % 32);
    const x = width * Math.cos(t), y = (length - (dimple ? .28 : 0)) * Math.sin(t);
    const lift = shoulder * (.225 * (Math.hypot(.87, x) - .87) - .018 * y * y);
    return axis.clone().multiplyScalar(h + lift).addScaledVector(across, x).addScaledVector(Y, y);
  }));
  if (!linked) return loft(m, rings);
  loft(m, rings, (i, j) => i > 13 && i <= 22 && j % 32 >= 10 && j % 32 < 22);
  oilWells(m, axis, across, rings);
}
