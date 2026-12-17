import { type BufferGeometry, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import type { SpeedOrder } from '../define';
import { isLabel } from '../speedSurface';
import type { FactoryHardware } from '../turnFeel';
import {
  type Profile, Mold, turn, X, Y, axes, POM, LABEL_BASE, LATCH, GRAPHITE, STEEL, PAD,
  speedDimensions,
} from './speedMold';
import { centerMechanism, ganCornerFoot, ganEdgeFoot, GES } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { faceOutline, type FaceOutline } from './faceOutline';
import { yjCapSkirt, yjHousing } from './factoryThreeYJ';
import { block, cornerAxis } from './smartCore';
import { LayerMold, layerPalette } from './layerMold';
export { layerMechanism } from './layerMold';
import { bigBody, bigCore, bigGuide } from './speedBig';
import { pocketCorner, pocketCore, pocketGuide } from './speedCube2';
import { revengeBody, revengeCore, revengeGuide } from './speedCube4';

export type SpeedPart = 'center' | 'edge' | 'corner' | 'core';
export type SpeedMold = SpeedPart | 'guide';

// Keep the original one-argument 3x3 API and width for the film exporter.
const { half: H, cut: split } = speedDimensions[3];
export const SPEED_WIDTH = H * 2;
export const CAP_CROWN = .065;

// Indices and positions follow the engine's X-fastest, Z-slowest layout.
// Half-integral coordinates distinguish the two wings on each 4x4 edge.
export function speedDirection(index: number, order: SpeedOrder = 3): Vector3 {
  const mid = (order - 1) / 2;
  return new Vector3(index % order - mid, Math.floor(index / order) % order - mid,
    Math.floor(index / (order * order)) - mid);
}

export function speedKind(index: number, order: SpeedOrder = 3): SpeedPart {
  const p = speedDirection(index, order);
  const count = axes.filter(a => Math.abs(a.dot(p)) === (order - 1) / 2).length;
  return (['core', 'center', 'edge', 'corner'] as const)[count];
}

export function speedBasis(index: number, order: SpeedOrder = 3): Matrix4 {
  const p = speedDirection(index, order);
  const signed = axes.map(a => a.clone().multiplyScalar(Math.sign(a.dot(p)) || 1));
  const active = signed.filter(a => a.dot(p) === (order - 1) / 2);
  if (!active.length) return new Matrix4();
  if (order >= 4) {
    // Templates use the positive octant. On the wing the offset is +Y, on
    // a centre both offsets are positive. Swap only equivalent outer axes
    // (or the two centre tangents) to avoid reflecting the physical part.
    const inner = signed.filter(a => a.dot(p) < (order - 1) / 2);
    let [z, x, y] = [...active, ...inner];
    if (x.clone().cross(y).dot(z) < 0) {
      if (active.length === 2) [x, z] = [z, x];
      else [x, y] = [y, x];
    }
    return new Matrix4().makeBasis(x, y, z);
  }
  const z = active.pop()!;
  let x = active[0] ?? (z.x ? Y : X);
  let y = z.clone().cross(x);
  if (active.length === 2 && y.dot(p) < 0) {
    x = active[1];
    y = z.clone().cross(x);
  }
  return new Matrix4().makeBasis(x, y, z);
}

type OutlinePoint = { u: number; v: number; nx: number; ny: number; join: number };

// The inboard corners are circular cutaways. At a two-colour seam the two
// mouldings instead meet at a 45° mitre under a continuous outside radius.
function outline(order: SpeedOrder, dimensions: FaceOutline, uOuter: boolean, vOuter: boolean, depth: number,
                 inset: number, radius: number, uMid: number, vMid: number, prySlots = false): OutlinePoint[] {
  const { half, cut, gap, shoulder } = dimensions;
  const innerHalf = cut / Math.max(1, order - 2);
  const u0 = (uOuter ? cut : uMid - innerHalf) + gap / 2 + inset;
  const v0 = (vOuter ? cut : vMid - innerHalf) + gap / 2 + inset;
  const u1 = uOuter ? half - depth : uMid + innerHalf - gap / 2 - inset;
  const v1 = vOuter ? half - depth : vMid + innerHalf - gap / 2 - inset;
  const segments = order < 5 ? 10 : 6;
  const pts: OutlinePoint[] = [];
  const corners: OutlinePoint[][] = [];
  for (let c = 0; c < 4; c++) {
    const right = c === 0 || c === 3, high = c < 2;
    const u = right ? u1 : u0, v = high ? v1 : v0;
    const join = (right && uOuter ? 1 : 0) | (high && vOuter ? 2 : 0);
    const arc: OutlinePoint[] = [];
    if (join) {
      arc.push({ u, v, nx: join & 1 ? 0 : right ? 1 : -1, ny: join & 2 ? 0 : high ? 1 : -1, join });
    } else {
      // The small centre has a tighter arc where all four centres meet.
      const correction = order === 4 && !uOuter && !vOuter ? [0.68, 0, -0.37, 0][c] : 0;
      const r = Math.max(0.01, radius + correction - inset);
      for (let j = 0; j <= segments; j++) {
        const theta = (c + j / segments) * Math.PI / 2;
        const nx = Math.cos(theta), ny = Math.sin(theta);
        arc.push({ u: u + r * (nx - (right ? 1 : -1)),
          v: v + r * (ny - (high ? 1 : -1)), nx, ny, join });
      }
    }
    corners.push(arc);
  }
  for (let c = 0; c < 4; c++) {
    const arc = corners[c], a = arc[arc.length - 1], b = corners[(c + 1) % 4][0];
    pts.push(...arc);
    // Sample the short radius near the exterior two- and three-way junctions.
    const common = a.join & b.join;
    const len = Math.hypot(a.u - b.u, a.v - b.v);
    const start = (a.join & ~common) !== 0, end = (b.join & ~common) !== 0;
    if (prySlots) {
      // Both Mini lids have four flat screwdriver notches under the
      // vinyl border. Ease each shoulder and fade the cut before the label.
      const dx = (b.u - a.u) / len, dy = (b.v - a.v) / len;
      const strength = Math.min(1, Math.max(0, 1.1 - inset) / .8);
      const nx = dy, ny = -dx;
      for (const [s, recess, slope] of [
        [-2.29, 0, 0], [-2.16, .065, 1.27], [-2.04, .49, 1.27], [-1.91, .56, 0],
        [0, .56, 0], [1.91, .56, 0], [2.04, .49, -1.27], [2.16, .065, -1.27], [2.29, 0, 0],
      ]) {
        const d = strength * recess, k = strength * slope, r = Math.hypot(1, k);
        pts.push({ u: (a.u + b.u) / 2 + s * dx - d * nx, v: (a.v + b.v) / 2 + s * dy - d * ny,
          nx: (nx + k * dx) / r, ny: (ny + k * dy) / r, join: 0 });
      }
      continue;
    }
    const stops = order === 3 && !uOuter && !vOuter ? [.2, .35, .5, .65, .8] : [.5];
    for (let k = 1; k <= 5; k++) {
      const t = Math.min(0.42, shoulder / len) * k / 5;
      if (start) stops.push(t);
      if (end) stops.push(1 - t);
    }
    for (const t of stops.sort((x, y) => x - y)) {
      pts.push({ u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t,
        nx: c === 1 ? -1 : c === 3 ? 1 : 0, ny: c === 2 ? -1 : c === 0 ? 1 : 0, join: common });
    }
  }
  return pts;
}

type Ports = { offset: number; radius: number; all?: boolean; axis?: number; blind?: boolean };

// The sockets stay with the centre when the cap lifts. The i4 also has
// four shallow, colour-matched recesses on its non-charging covers.
// Distinguish the closed floors from the through holes on its yellow lid.
function perforate(m: Mold, rim: OutlinePoint[], row: number[], ports: Ports, front: boolean) {
  const { offset, radius, axis = 2 } = ports;
  const corner = ports.axis !== undefined;
  const { half: top, cap } = speedDimensions[corner ? 2 : 3];
  const bottom = top - (m instanceof LayerMold ? m.plateDepth ?? cap : cap);
  const U = axes[(axis + 1) % 3], V = axes[(axis + 2) % 3], W = axes[axis];
  const orient = (p: Vector3) => U.clone().multiplyScalar(p.x).addScaledVector(V,p.y).addScaledVector(W,p.z);
  const count = 24;
  const indices = [...row];
  const signs = corner ? [1] : [-1, 1];
  const holes = signs.flatMap(x => signs.map(y => {
    const center = new Vector3(x * offset, y * offset, 0);
    const bevel = ports.all ? .21 : .12;
    const lip = Array.from({ length: count }, (_, i) => {
      const angle = i * 2 * Math.PI / count;
      const point = new Vector3(Math.cos(angle), Math.sin(angle), 0)
        .multiplyScalar(radius + bevel).add(center).setZ(front ? top : bottom);
      indices.push(m.vertex(orient(point), W.clone().multiplyScalar(front ? 1 : -1), axis, front ? 1 : .44, 1.6));
      return new Vector2(point.x, point.y);
    });
    if (front) {
      const profile = ports.blind
        ? [[top, radius+.12, 1, 0], [top-.04, radius, .84, .39],
          [top-.25, radius-.16, .74, 1.07], [top-.39, radius-.32, .79, .52],
          [top-.44, radius-.49, .81, .19], [top-.45, 0, .79, 0]]
        // The 16 ui has a small countersink on all six lids. The rolled
        // lip and taper catch the colour of the lid above the pale seat.
        : ports.all
        ? [[top, radius+bevel, .99, 0], [top-.05, radius+.05, .97, .47],
          [top-.21, radius-.09, .95, 1.11], [top-.62, radius-.19, .85, 1.43],
          [bottom+.13, radius-.2, .67, 1.57], [bottom, radius+.12, .56, 2.19]]
        : [[top, radius+.12, .94, .78], [top-.12, radius, .72, Math.PI/2],
          [bottom+.09, radius, .28, Math.PI/2], [bottom, radius+.12, .39, 2.36]];
      let prev: number[] = [];
      for (const [z, r, light, angle] of profile) {
        const wall = lip.map(point => {
          const d = new Vector3(point.x, point.y, 0).sub(center).normalize();
          const normal = d.clone().multiplyScalar(-Math.sin(angle)).setZ(Math.cos(angle));
          return m.vertex(orient(d.multiplyScalar(r).add(center).setZ(z)), orient(normal.normalize()), axis, light, 1.2);
        });
        if (prev.length) m.link(prev, wall);
        prev = wall;
      }
    }
    return lip;
  }));
  const points = rim.map(p => new Vector2(p.u, p.v));
  for (const [a, b, c] of ShapeUtils.triangulateShape(points, holes)) {
    m.triangle(indices[a], indices[b], indices[c]);
  }
}

export function stickerHeight(order: SpeedOrder, appearance?: FactoryHardware) {
  if (!isLabel(appearance)) return 0;
  const width = 2 * speedDimensions[order].half;
  const film = appearance?.surface?.filmMm;
  return film == null ? .126 : film * width / (appearance?.mm ?? width);
}

// Each corner of the META and MGC Beta cap has two through slots. They
// follow the outside fillet and leave a thin web across the diagonal.
// Curvature and width are fitted to the front and inverted lid photos.
function slottedCap(m: Mold, rim: OutlinePoint[], row: number[], dimensions: FaceOutline, front: boolean) {
  const { half, cap, cut, center, gap } = dimensions;
  const base = cut - gap / 2 - center, radius = center - 1.11;
  const indices = row.slice(), holes: Vector2[][] = [];
  for (let quadrant = 0; quadrant < 4; quadrant++) for (const side of [-1, 1]) {
    const rotation = Math.PI * quadrant / 2;
    const origin = new Vector2(base, base).rotateAround(new Vector2(), rotation);
    const mid = rotation + Math.PI / 4 + side * 1.35 / radius;
    // Unroll each slot onto its own arc. The short sides and corners
    // are rounded in arc length, so the two halves retain equal width.
    const ring = (inset: number) => {
      const loop = [];
      for (let c = 0; c < 4; c++) for (let i = 0; i <= 4; i++) {
        const theta = (c + i/4) * Math.PI / 2;
        const u = Math.cos(theta), v = Math.sin(theta);
        const r = radius + (c === 0 || c === 3 ? .13 : -.13) + (.24-inset)*u;
        const a = mid + ((c < 2 ? .65 : -.65) + (.24-inset)*v) / radius;
        const x = Math.cos(a), y = Math.sin(a);
        loop.push({ x: origin.x+r*x, y: origin.y+r*y, nx: -u*x+v*y, ny: -u*y-v*x });
      }
      return loop;
    };
    const lip = ring(0);
    holes.push(lip.map(({ x, y }) => {
      indices.push(m.vertex(new Vector3(x,y,front ? half : half-cap),new Vector3(0,0,front ? 1 : -1),
        2,front ? .96 : .43,1.2));
      return new Vector2(x,y);
    }));
    if (!front) continue;
    let prev: number[] = [];
    for (const [depth, inset, nz, shade] of [[0,0,1,.93],[.055,.077,.48,.8],[.13,.107,0,.56],
      [cap-.1,.107,0,.33],[cap,0,-.74,.39]]) {
      const rad = Math.sqrt(1-nz*nz);
      const wall = ring(inset).map(p => m.vertex(new Vector3(p.x,p.y,half-depth),
        new Vector3(p.nx*rad,p.ny*rad,nz),2,shade,1.2));
      if (prev.length) m.link(prev,wall);
      prev = wall;
    }
  }
  for (const [a,b,c] of ShapeUtils.triangulateShape(rim.map(p => new Vector2(p.u,p.v)),holes)) {
    m.triangle(indices[a],indices[b],indices[c]);
  }
}

/** A die-cut vinyl face sits above the full plastic moulding. Its radius near
 * the core follows the cut-away, while outer corners stop short of the mitre.
 * Lip height and margins are visual estimates in the nominal mould frame. */
function label(m: Mold, id: number, order: SpeedOrder, midU: number, midV: number, halfU: number, halfV: number,
               uOuter: boolean, vOuter: boolean, radius: number, appearance?: FactoryHardware) {
  const { half: H, shoulder, gap } = faceOutline(order, appearance);
  const U = axes[(id + 1) % 3], V = axes[(id + 2) % 3], W = axes[id];
  const scale = 2 * H / (appearance?.mm || 2 * H);
  const skin = appearance?.surface;
  const thickness = stickerHeight(order, appearance);
  const margin = skin?.marginMm != null ? skin.marginMm * scale : Math.min(1.03, .138 * Math.min(halfU, halfV));
  const outsideMargin = skin?.outsideMarginMm == null ? margin : skin.outsideMarginMm * scale;
  const center = W.clone().multiplyScalar(H + CAP_CROWN + thickness).addScaledVector(U, midU).addScaledVector(V, midV);
  const apex = m.vertex(center, W, id, 1, Math.min(halfU, halfV) - margin);
  let prev: number[] = [];
  // Keep a small rolled highlight and a dark adhesive edge. The backing
  // continues below the film even when the puzzle is pulled apart.
  for (const [shrink, z, tilt, ao] of [[.07,.119,0,1],[.022,.099,.56,.98],[0,.056,1.33,.82],[.008,-.12,1.63,.56]]) {
    const inset = margin + shrink + gap * .5;
    const border = Math.max(shoulder, outsideMargin + shrink + gap * .5);
    const row: number[] = [];
    for (let corner = 0; corner < 4; corner++) {
      const du = corner === 0 || corner === 3 ? 1 : -1;
      const dv = corner < 2 ? 1 : -1;
      const outside = (uOuter && du > 0) || (vOuter && dv > 0);
      const width = halfU - (du > 0 && uOuter ? border : inset);
      const height = halfV - (dv > 0 && vOuter ? border : inset);
      const small = Math.min(width,height);
      const radiusMm = outside ? skin?.outsideRadiusMm ?? skin?.radiusMm : skin?.radiusMm;
      const cornerRadius = radiusMm != null ? radiusMm * scale
        : outside ? Math.max(.51, small*.15) : Math.max(.56, radius - margin);
      const fillet = Math.min(small*.95, cornerRadius) - shrink;
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI * (corner + i/6) / 2;
        const x = Math.cos(a), y = Math.sin(a);
        const u = du*(width-fillet) + fillet*x;
        const v = dv*(height-fillet) + fillet*y;
        const lift = CAP_CROWN*(1-(u/halfU)**2)*(1-(v/halfV)**2);
        const p = W.clone().multiplyScalar(H + (z > 0 ? z * thickness / .126 : z) + lift).addScaledVector(U, midU+u).addScaledVector(V, midV+v);
        const n = W.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(U,x*Math.sin(tilt))
          .addScaledVector(V,y*Math.sin(tilt));
        row.push(m.vertex(p,n,id,ao,shrink));
      }
    }
    if (!prev.length) row.forEach((a,i) => m.triangle(apex,a,row[(i+1)%row.length]));
    else m.link(prev,row);
    prev = row;
  }
}

// Clear V-shaped junction in the GAN16 ui mould. The small circular
// collar is under the outside tip. Three bridging ribs join each pair of
// hook rails on the wing. All belong to the lifted tile, not to the shoe.
function uiLatches(m: Mold, id: number, u: number, v: number, depth: number) {
  const x = axes[(id+1)%3], y = axes[(id+2)%3], z = axes[id];
  const resin = LATCH + id, lip = H - depth;
  if (u && v) {
    const offset = x.clone().add(y).multiplyScalar(H - 3.88);
    turn(m, z, resin, [[lip+.15,1.87],[lip-.33,1.85],[lip-.44,1.75],
      [lip-.44,1.53],[lip-.33,1.45],[lip+.15,1.45]], 32, offset, .9);
  } else if (u || v) {
    const along = u ? x : y, across = u ? y : x;
    for (const sign of [-1, 1]) {
      const side = across.clone().multiplyScalar(sign);
      const center = along.clone().multiplyScalar((u || v)+2.3)
        .addScaledVector(side, 7.51).addScaledVector(z, lip-.18);
      for (const edge of [-.98, .98]) {
        block(m, resin, center.clone().addScaledVector(side, edge), z, along, 3.74, .24, .52);
      }
      for (const shift of [-1.74, 0, 1.74]) {
        block(m, resin, center.clone().addScaledVector(along, shift), z, along, .25, 1.74, .52);
      }
    }
  }
}

// Small moulded clips visible through the clear GAN caps. Their positions
// follow the paired catches in the Umbra product closeups. The setback
// and the undercut are estimated. Keep the catches separate from the
// contact plastic and attached to the lid when the centre is lifted.
function coverClips(m: Mold, id: number, u: number, v: number, depth: number, ports?: Ports) {
  const x = axes[(id+1)%3], y = axes[(id+2)%3], z = axes[id];
  const center = x.clone().multiplyScalar(u).addScaledVector(y, v).addScaledVector(z, H);
  const surface = LATCH + id;
  for (let i = 0; i < 4; i++) {
    const along = [x,y][i%2], across = [y,x][i%2];
    const sign = i >= 2 ? -1 : 1;
    const join = sign === 1 && (i%2 ? u : v) > 0;
    const outward = across.clone().multiplyScalar(sign);
    const origin = center.clone().addScaledVector(outward, join ? 7.35 : 7.97);
    // Paired shoulders abut the mitre. The narrower, single spring clip
    // on a centre cover clears the four charging holes of a smart cube.
    const mid = !u && !v;
    const slots = mid ? [0] : ports ? [-2.46, 2.46] : join ? [-4.65, 4.65] : [-4.1, 4.1];
    for (const location of slots) {
      const hook = origin.clone().addScaledVector(along,location);
      const span = mid ? 1.58 : join ? 1.13 : .58;
      let prev: number[] = [];
      for (const [d, width, out, r] of [
        [depth+.44, span-.1, .24, -.08],
        [depth+.23, span, .36, 0],
        [depth+.04, span, .36, 0],
        [depth-.03, span, .29, -.05],
        [.61, span, .29, -.05],
        [.49, span-.12, .19, -.05],
      ]) {
        const top = d < .6;
        const row = [[1,1], [-1,1], [-1,-1], [1,-1]].map(([a,b]) => {
          const p = hook.clone().addScaledVector(z,-d).addScaledVector(along,a*width).addScaledVector(outward,b*out+r);
          const n = along.clone().multiplyScalar(.41*a).addScaledVector(outward,b).addScaledVector(z,top?2.6:.13);
          return m.vertex(p,n.normalize(),surface, top ? .99 : .79);
        });
        if (prev.length) m.link(prev,row);
        if (top) {
          m.triangle(row[0],row[1],row[2]);
          m.triangle(row[0],row[2],row[3]);
        }
        prev = row;
      }
    }
  }
}

/** In the original white Haiyan kit only one side covers the weight bores. */
export function hasWeightCover(hw?: FactoryHardware) {
  return hw?.id === '333-alpha-haiyan' && hw.edition === 'original';
}

function face(m: Mold, id: number, active: number[], order: SpeedOrder, localCenter: Vector3, ports?: Ports,
              lining = POM, appearance?: FactoryHardware): void {
  const dimensions = faceOutline(order, appearance);
  const { half: H, cut, cap: depth, rim: fillet, corner, wing, center, shoulder, gap } = dimensions;
  const classic = order === 3 && (appearance?.id.startsWith('333-alpha-') || appearance?.id === '333-diansheng-type-e');
  const cap = m instanceof LayerMold ? m.plateDepth ?? depth : depth;
  const rim = Math.min(fillet, cap * .54);
  const ui = (id + 1) % 3, vi = (id + 2) % 3;
  const uOuter = active.includes(ui), vOuter = active.includes(vi);
  const innerHalf = cut / Math.max(1, order - 2);
  const outerMid = (H + cut) / 2;
  const uMid = uOuter ? outerMid : localCenter.getComponent(ui);
  const vMid = vOuter ? outerMid : localCenter.getComponent(vi);
  const halfU = uOuter ? H - outerMid : innerHalf;
  const halfV = vOuter ? H - outerMid : innerHalf;
  const U = axes[ui], V = axes[vi], W = axes[id];
  // The fixed centre on odd cubes is rounder than the satellites on its rails.
  const hub = order >= 5 && uMid === 0 && vMid === 0;
  const form = active.length === 2 && appearance?.surface?.splitEdges ? 'split' : appearance?.surface?.form;
  const film = !ports && isLabel(appearance);
  const closeSkirt = appearance?.id === '777-xiaosheng';
  const continuous = order >= 3 && order <= 7 && active.length > 1
    && (form === 'split' || form === 'molded' || appearance?.surface?.splitFrame);
  const slots = active.length === 1 && appearance && yjHousing(appearance);
  const prySlots = film && active.length === 1 && appearance?.id === '333-alpha-mini';
  const detachable = id === 2 && active.length > 1 && hasWeightCover(appearance);
  // Keep the sticker, substrate and inside lip together on the removable side.
  const capSurface = detachable ? LATCH + id : film ? LABEL_BASE : id;
  if (detachable) lining = capSurface;
  const radius = hub ? dimensions.hub ?? innerHalf * .77 : active.length === 1 ? center : active.length === 2 ? wing : corner;
  if (order === 3 && appearance?.brand === 'GAN' && appearance.surface?.faceClear) {
    coverClips(m, id, uMid, vMid, cap, ports);
    if (appearance.id === '333-gan16-ui') uiLatches(m, id, uMid, vMid, cap);
  }
  if (film) label(m, id, order, uMid, vMid, halfU, halfV, uOuter, vOuter, radius, appearance);
  let prev: number[] = [];
  function ring(d: number, inset: number, angle: number, ao: number, top = 0, surface = capSurface) {
    const side = Math.sin(angle), front = Math.cos(angle);
    // Split shells turn the outside bevel directly into a sliding wall.
    // Allow no exposed underside or recessed adhesive line along this joint.
    // A split shell narrows below the lip to meet the rubbing wall.
    // Keep the crest close to its neighbour even on a wide sliding pad.
    const taper = continuous ? (.31 - gap / 2) * Math.min(1, Math.max(0, (d - rim) / (cap - rim))) : 0;
    // The 55 mm XiaoSheng has a broad coloured shoulder beneath each
    // rounded corner. It closes the sight line into the neighbouring layer.
    const innerRadius = closeSkirt ? Math.max(.36, radius - Math.max(0, d - rim) * 1.22) : radius;
    const contour = outline(order, dimensions, uOuter, vOuter, d + top, inset + top + taper, innerRadius, uMid, vMid, prySlots);
    const row = contour.map(({ u, v, nx, ny, join }) => {
      // Project the silhouette onto a rounded box shared by the adjacent faces.
      const p = W.clone().multiplyScalar(H - d).addScaledVector(U, u).addScaledVector(V, v);
      const q = p.clone().min(new Vector3(H - shoulder, H - shoulder, H - shoulder));
      const n = p.clone().sub(q);
      if (n.lengthSq() > 0) {
        n.normalize();
        if (d < shoulder) {
          p.copy(q).addScaledVector(n, shoulder - d);
        }
      } else n.copy(W);
      // Separate tiles meet at a lightly recessed edge. A continuous split
      // housing carries the parting line all the way down the riding faces.
      if (form === 'tile' && join && d < shoulder) {
        p.addScaledVector(n, -.067 * (1 - d / shoulder));
      }
      if (!classic && order === 3 && active.length === 1) {
        // A small thumb scallop in the middle of each of the four cover edges.
        const t = Math.max(0, 1 - Math.min(u * u, v * v) / 10);
        p.z -= .53 * t * t * (d / cap) ** 2;
      }
      // A slight crown keeps a softbox reflection moving over a nominally flat cap.
      n.multiplyScalar(front).addScaledVector(U, nx * side).addScaledVector(V, ny * side);
      if (d === 0) {
        const edgeU = (u - uMid) / halfU, edgeV = (v - vMid) / halfV;
        const fade = Math.min(1, Math.max(0, top / shoulder));
        p.addScaledVector(W, fade * CAP_CROWN * (1 - edgeU ** 2) * (1 - edgeV ** 2));
        n.addScaledVector(U, fade * 0.014 * edgeU).addScaledVector(V, fade * 0.014 * edgeV);
      }
      return m.vertex(p, n.normalize(), surface, ao, continuous && d > rim ? 1.72 : top + inset);
    });
    if (prev.length) {
      m.link(prev, row, d > 0 ? contour.map((p, j) =>
        !!(p.join & contour[(j + 1) % contour.length].join)) : undefined);
    } else if (slots) {
      slottedCap(m, contour, row, dimensions, true);
    } else if (ports) {
      perforate(m, contour, row, ports, true);
    } else if (d === 0) {
      const mid = m.vertex(W.clone().multiplyScalar(H + CAP_CROWN).addScaledVector(U, uMid)
        .addScaledVector(V, vMid), W, capSurface, 1, Math.min(halfU, halfV));
      row.forEach((a, i) => m.triangle(mid, a, row[(i + 1) % row.length]));
    }
    prev = row;
  }
  // Small caps still need the moulded lip but less tessellation in the crown.
  // Keep the rounded shoulder out of the triangles spanning the charging
  // bores. The 2×2 aperture is far enough from the edge for a full lip.
  const stops = ports?.axis !== undefined ? [1.48, .86, .42, 0]
    : ports || slots ? [0] : order >= 5 ? [2.4, 1.62, 0.91, 0.38, 0] : [3.2, 1.62, 1.28, 0.91, 0.59, 0.29, 0];
  for (const offset of stops) ring(0, rim, 0, 1, offset * (shoulder / 1.62));
  const segments = order >= 5 ? 4 : 6;
  for (let i = 1; i <= segments; i++) {
    const a = i * Math.PI / (2 * segments);
    ring(rim * (1 - Math.cos(a)), rim * (1 - Math.sin(a)), a, 1 - 0.32 * Math.sin(a) ** 4);
  }
  if (closeSkirt) {
    ring(rim + .14, 0, Math.PI / 2, .81);
    ring(rim + .97, .022, Math.PI * .44, .8);
  }
  if (continuous) {
    if (!closeSkirt) ring(rim + .18, 0, Math.PI / 2, .86);
    ring(cap + .17, .042, Math.PI / 2, .90);
    ring(cap + .35, .16, Math.PI * .75, .84);
    const back = m.vertex(W.clone().multiplyScalar(H - cap - .36).addScaledVector(U, uMid)
      .addScaledVector(V, vMid), W.clone().negate(), capSurface, .74, 1.7);
    prev.forEach((a, i) => m.triangle(back, a, prev[(i + 1) % prev.length]));
    return;
  }
  ring(Math.min(rim + .41, cap - .32), .012, Math.PI / 2, .5);
  ring(cap - 0.25, 0.075, Math.PI / 2, 0.38);
  ring(cap - 0.08, 0.14, 2.14, 0.32);
  ring(cap, 0.27, Math.PI, 0.28);
  if (slots) {
    slottedCap(m, outline(order, dimensions, false, false, cap, .27, radius, 0, 0), prev, dimensions, false);
    yjCapSkirt(m, capSurface, H - cap);
    return;
  }
  if (ports && !ports.blind) {
    perforate(m, outline(order, dimensions, uOuter, vOuter, cap, .27, radius, uMid, vMid), prev, ports, false);
    return;
  }
  // The exposed back of each thin 3×3 plate is lined with natural plastic.
  // Duplicate the seam so the material ID stays constant on every triangle.
  const liner = order === 3 && active.length > 1 && (!appearance?.surface?.faceClear || appearance.edition === 'ai-guided');
  if (liner) {
    prev = [];
    ring(cap, .27, Math.PI / 2, .58, 0, lining);
    ring(cap + .23, .32, 1.89, .62, 0, lining);
    ring(cap + .39, .49, 2.52, .6, 0, lining);
    ring(cap + .46, .72, Math.PI, .55, 0, lining);
  }
  const mid = m.vertex(W.clone().multiplyScalar(H - cap - (liner ? .46 : 0)).addScaledVector(U, uMid)
    .addScaledVector(V, vMid), W.clone().negate(), liner ? lining : capSurface, 0.35, Math.min(halfU, halfV));
  prev.forEach((a, i) => m.triangle(mid, a, prev[(i + 1) % prev.length]));
}

// The unloaded contact blocks fit inside the caps. Give the rubbing faces a
// different finish from the ABS and round the inner corners for slice clearance.
function carriage(m: Mold, active: number[], radius: number, hardware?: HardwareMold, lens = false): void {
  const edge = active.length === 2;
  const relief = edge ? hardware?.edgeRelief ?? 17.66 : hardware?.cornerRelief ?? 24.12;
  const lo = axes.map((_, i) => active.includes(i) ? split + 0.31 : -split + 0.34);
  // The broad internal radius runs up under the cap, where it terminates
  // in a narrow mating bevel. A fully rounded box would leave a visible void.
  // A clear folded insert sits over a recessed black or tinted block.
  // Leave the bond line visible through the mitre without exposing the
  // magnet pocket at 24.96 mm.
  const seat = H - speedDimensions[3].cap - (lens ? 1.59 : .31);
  const hi = axes.map((_, i) => active.includes(i) ? seat + radius : split - 0.34);
  const low = new Vector3(...lo).addScalar(radius), high = new Vector3(...hi).subScalar(radius);
  function grid(i: number) {
    const a = lo[i], b = hi[i];
    const span = b - a - 2 * radius;
    const fractions = edge ? [.18, .5, .82] : [.08, .19, .30, .42, .54, .68, .8, .9, .96];
    return [a, a + radius * 0.33, a + radius * 0.66, a + radius,
      ...fractions.map(t => a + radius + t * span), b - radius,
      b - radius * 0.66, b - radius * 0.33, b];
  }
  for (let w = 0; w < 3; w++) for (const plane of [lo[w], hi[w]]) {
    const u = (w + 1) % 3, v = (w + 2) % 3;
    const texture = active.includes(w) && plane === hi[w]
      ? hardware?.bodySurface ?? POM : hardware?.padSurface ?? PAD;
    // Replace only the flat part of a facing pair of pads. The rolling
    // shoulders stay continuous with the neighbouring faces.
    const seatPad = hardware?.pad && (edge ? w === 1 : plane === lo[w]);
    const bore = !edge && plane === lo[w] ? hardware?.cornerBore : undefined;
    const xs = grid(u), ys = grid(v);
    const start = seatPad ? xs.findIndex(x => x >= (edge ? low.x : 19.5)) : -1;
    const end = xs.length - 4;
    if (seatPad) hardware.pad!(m, w, plane, xs[start], xs[end], edge);
    let prev: number[] = [];
    for (const [col, x] of xs.entries()) {
      const row = ys.map((y, j) => {
        const p = axes[w].clone().multiplyScalar(plane).addScaledVector(axes[u], x).addScaledVector(axes[v], y);
        const q = p.clone().clamp(low, high);
        const n = p.sub(q).normalize();
        q.addScaledVector(n, radius);
        for (const i of active) {
          if (q.getComponent(i) > seat) {
            q.setComponent(i, seat + (q.getComponent(i) - seat) * 0.37 / radius);
            n.setComponent(i, n.getComponent(i) * radius / 0.37);
          }
        }
        if (edge) {
          // Each rubbing face has a concave seat for the adjacent centre
          // skirt. Ease the relief back to the lid at the outer end.
          for (const i of [0, 2]) {
            const rise = Math.hypot(q.getComponent(2 - i), q.y);
            const cut = Math.min(1, Math.max(0, (rise - 14) / 2.8), Math.max(0, (24 - rise) / 2.6));
            const reach = cut * Math.max(0, 11.61 - q.getComponent(i));
            q.setComponent(i, q.getComponent(i) + reach);
            n.setComponent(2 - i, n.getComponent(2 - i) + reach * (rise < 17 ? .21 : rise > 21 ? -.25 : 0));
          }
          n.normalize();
        } else {
          // Scoop out the seams between rubbing faces. The coloured plates
          // overhang those cutaways, while a full pad surrounds each magnet.
          const shape = q.toArray();
          for (let j = 0; j < 3; j++) {
            const u = (j + 1) % 3, v = (j + 2) % 3;
            const h = shape[j];
            // The fillet widens under the cap and narrows beside the neck.
            // Offset both pads by an equal amount to preserve their mitre.
            const flare = Math.min(1, Math.max(0, (h - 20) / 6));
            const depth = 1.86 + 1.32 * flare * flare;
            const distance = Math.hypot(shape[u] - lo[u], shape[v] - lo[v]);
            const t = Math.max(0, 1 - distance / 8.9);
            const shoulder = Math.min(1, Math.max(0, (h - 13) / 3.7));
            const cut = shoulder * t * t * (3 - 2 * t);
            if (!cut) continue;
            q.setComponent(u, q.getComponent(u) + depth * cut);
            q.setComponent(v, q.getComponent(v) + depth * cut);
            n.addScaledVector(axes[u], -cut).addScaledVector(axes[v], -cut)
              .addScaledVector(axes[j], .68 * cut * flare);
          }
          n.normalize();
        }
        // Dish the inner face around the stalk. Keep the flat side of the
        // edge inside its slice, even where the dish meets the rounded lip.
        const depth = relief - q.length();
        if (depth > 0) {
          if (edge) {
            const scale = Math.sqrt((relief ** 2 - q.y ** 2) / (q.x ** 2 + q.z ** 2));
            q.set(q.x * scale, q.y, q.z * scale);
          } else q.setLength(relief);
          n.lerp(q.clone().normalize().negate(), Math.min(1, depth));
        }
        // The three rounded panels meet on the diagonal. Cut away an
        // equal sector of each where the moving magnet enters the shell.
        if (bore && col <= 3 && j <= 3 && (col === 3 || j === 3)) {
          q.projectOnPlane(cornerAxis).setLength(bore)
            .addScaledVector(cornerAxis, Math.sqrt(relief * relief - bore * bore));
        }
        return m.vertex(q, n.normalize(), texture, 0.47);
      });
      if (prev.length) for (let i = 1; i < row.length; i++) {
        if (bore && col <= 3 && i <= 3) continue;
        if (seatPad && col > start && col <= end && i > start && i <= end) continue;
        m.triangle(prev[i - 1], row[i - 1], prev[i]);
        m.triangle(prev[i], row[i - 1], row[i]);
      }
      prev = row;
    }
  }
}

// GAN16 booklet p. 3 and CN217724543U figs. 1–3. The six arms share
// an injection with eight diagonal cups and three webs per cup.
export { core as gan16Core };

function core(m: Mold) {
  const resin = GES.polycarbonate;
  // Write the opaque inserts before their clear sockets so the embedded
  // cylinders remain visible through the side walls in the same draw call.
  const sockets = Array.from({ length: 27 }, (_, i) => i)
    .filter(i => speedKind(i) === 'corner').map(i => speedDirection(i).normalize());
  for (const axis of sockets) {
    turn(m, axis, GRAPHITE, [[6.86, 0], [6.86, 1.42], [6.98, 1.53],
      [8.44, 1.53], [8.56, 1.43], [8.56, 0]], 32);
    turn(m, axis, STEEL, [[8.4, 1.54], [8.54, 1.54], [8.58, 1.6],
      [8.58, 1.7], [8.51, 1.77], [8.33, 1.77]], 32);
  }
  const hub: Profile = [];
  for (let i = 0; i <= 16; i++) {
    const theta = i * Math.PI / 16;
    hub.push([-3.65 * Math.cos(theta), 3.65 * Math.sin(theta)]);
  }
  turn(m, Y, resin, hub, 32);
  for (const [k, a] of axes.entries()) for (const sign of [-1, 1]) {
    const axis = a.clone().multiplyScalar(sign);
    const across = axes[(k + 1) % 3];
    turn(m, axis, [GES.shaftX, GES.shaftY, GES.shaftZ][k], [[1.51, 3.15], [3.6, 2.86], [9.12, 1.89],
      [9.25, 1.66], [9.37, 1.66], [9.45, 1.82], [9.77, 1.82],
      [9.92, 1.57], [15.93, 1.57], [16.06, 1.43], [16.16, 1.43],
      [16.29, 1.58], [16.73, 1.58], [16.84, 1.42], [16.96, 1.42],
      [17.05, 1.58], [17.72, 1.58], [17.86, 1.45], [17.86, 1.12],
      [22.48, 1.12], [22.55, 1.06], [22.55, 0]], 32);
    // CN217724543U, fig. 1, feature 23. Opposite flats locate the keyed
    // end in the nut. Preserve the round shoulder beneath the head.
    const tangent = axis.clone().cross(across);
    const profile: Profile = [[22.46, .76], [22.46, .91], [22.6, 1], [23.39, 1],
      [23.56, .88], [23.56, 0]];
    let previous: number[] = [];
    profile.forEach(([z, scale], i) => {
      const [z0, s0] = profile[Math.max(i - 1, 0)], [z1, s1] = profile[Math.min(i + 1, profile.length - 1)];
      const row = Array.from({ length: 32 }, (_, j) => {
        const a = j * Math.PI / 16;
        const x = 1.51 * Math.cos(a), y = 1.51 * Math.sin(a);
        const offset = across.clone().multiplyScalar(x).addScaledVector(tangent, Math.max(-.81, Math.min(.81, y)));
        const n = Math.abs(y) < .81 ? offset.clone().normalize() : tangent.clone().multiplyScalar(Math.sign(y));
        n.multiplyScalar(z1 - z0).addScaledVector(axis, s0 - s1).normalize();
        return m.vertex(axis.clone().multiplyScalar(z).addScaledVector(offset, scale), n, resin, .82);
      });
      if (previous.length) m.link(previous, row);
      previous = row;
    });
    // Claim 3 and fig. 1, feature 5: each rib ends on the outside of
    // a diagonal magnet cup. There are four such neighbours per spindle.
    for (const socket of sockets) {
      if (axis.dot(socket) < 0) continue;
      const b = socket.clone().projectOnPlane(axis).normalize();
      const normal = axis.clone().cross(b);
      const point = (u: number, v: number, h: number) => axis.clone().multiplyScalar(u)
        .addScaledVector(b, v).addScaledVector(normal, h);
      const crest = (t: number) => point(5.39 + 3.42*t, 1.85 + 2.15*(1-t)**1.56, 0);
      const half = .205;
      for (const side of [-1, 1]) {
        const n = normal.clone().multiplyScalar(side);
        const anchor = m.vertex(point(4.21, 1.75, side*half), n, resin, .64);
        let last = m.vertex(crest(0).addScaledVector(n, half), n, resin, .8);
        for (let j = 1; j <= 8; j++) {
          const edge = m.vertex(crest(j/8).addScaledVector(n, half), n, resin, .8);
          m.triangle(anchor, last, edge);
          last = edge;
        }
      }
      let previous: number[] = [];
      for (let j = 0; j <= 8; j++) {
        const t = j / 8;
        const out = point(3.354*(1-t)**.56, 3.42, 0).normalize();
        const row = Array.from({length: 5}, (_, i) => {
          const angle = i * Math.PI / 4;
          const n = out.clone().multiplyScalar(Math.sin(angle)).addScaledVector(normal, Math.cos(angle));
          return m.vertex(crest(t).addScaledVector(n, half), n, resin, .9);
        });
        if (j) m.link(previous, row, [false, false, false, false, true]);
        previous = row;
      }
    }
  }
  for (const axis of sockets) {
    turn(m, axis, GES.socket, [[2.45, 2.45], [6.12, 2.26], [7.86, 2.21], [7.96, 2.12],
      [8.08, 2.12], [8.19, 2.25], [8.47, 2.25], [8.64, 2.05], [8.64, 1.82],
      [8.49, 1.77], [8.35, 1.77], [8.22, 1.56], [6.84, 1.56], [6.84, 0]], 32);
    const u = axis.clone().cross(Y).normalize(), v = axis.clone().cross(u);
    // Inner retaining tabs (fig. 3, feature 33) overlap only the rim of
    // the magnet. Outer flutes follow the parting lines of the socket.
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      const offset = u.clone().multiplyScalar(2.19 * Math.cos(a)).addScaledVector(v, 2.19 * Math.sin(a));
      turn(m, axis, resin, [[3.14, .12], [4.12, .21], [7.32, .16], [7.87, .04]], 8, offset);
      turn(m, axis, resin, [[8.33, .16], [8.54, .16], [8.63, .105], [8.63, 0]],
        8, offset.setLength(1.52));
    }
  }
}

function layerCore(m: Mold, order: LayerMold['order']) {
  if (order === 2) pocketCore(m);
  else if (order === 4) revengeCore(m);
  else bigCore(m, order);
}

export function layerHardware(hw: FactoryHardware): HardwareMold {
  return { palette: layerPalette(hw), core(m) {
    if (m instanceof LayerMold) layerCore(m, m.order);
  } };
}

export function makeSpeedGeometry(kind: SpeedMold, order: SpeedOrder = 3, localCenter?: Vector3, hardware?: HardwareMold,
                                  ports?: Ports, factory?: FactoryHardware, anchor = false, appearance = factory): BufferGeometry {
  const m = factory && order !== 3 && order !== 8 && order !== 9
    ? new LayerMold(factory, order, kind, anchor) : new Mold();
  if (m instanceof LayerMold) m.chargeAxis = ports?.axis;
  let faceStart = 0, faceEnd = 0;
  if (kind === 'core') {
    if (order === 3) (hardware?.core ?? core)(m);
    else if (order === 8 || order === 9) bigCore(m, order);
    else layerCore(m, order);
  } else if (kind === 'guide') {
    if (order === 4) revengeGuide(m);
    else if (order === 6 || order === 8) bigGuide(m, order);
    else pocketGuide(m);
  } else {
    const active = kind === 'center' ? [2] : kind === 'edge' ? [0, 2] : [0, 1, 2];
    const { half, cut } = faceOutline(order, appearance);
    const outer = (half + cut) / 2;
    const inner = order > 2 && order % 2 === 0 ? cut / (order - 2) : 0;
    const local = localCenter ?? new Vector3(kind === 'center' ? inner : outer, kind === 'corner' ? outer : inner, outer);
    if (order === 3 && kind !== 'center') hardware?.preform?.(m, kind === 'corner');
    faceStart = m.vertexCount;
    for (const axis of active) {
      const opening = !ports && kind === 'center' && appearance?.id === '333-gan-i4'
        ? { offset: 5.95, radius: 1.025, blind: true }
        : ports?.axis === undefined || ports.axis === axis ? ports : undefined;
      face(m, axis, active, order, local, opening, hardware?.lining, appearance);
    }
    faceEnd = m.vertexCount;
    if (order === 2) pocketCorner(m);
    else if (order === 4) revengeBody(m, kind);
    else if (order !== 3) bigBody(m, order, kind, local.x, local.y);
    else if (kind === 'center') {
      if (hardware?.center) hardware.center(m, !!ports);
      else centerMechanism(m);
      if (ports) hardware?.chargingSeat?.(m);
    } else {
      if (hardware?.carriage) hardware.carriage(m, kind === 'edge');
      else carriage(m, active, kind === 'edge' ? 4.68 : 2.18, hardware, appearance?.surface?.faceClear && !hardware?.guided);
      if (kind === 'corner') (hardware?.cornerFoot ?? ganCornerFoot)(m);
      else (hardware?.edgeFoot ?? ganEdgeFoot)(m);
    }
  }
  const geometry = m.build();
  // Face vertices are emitted consecutively. Glass sorting only reorders
  // triangles. Pigment IDs alone would also hide matching magnet covers.
  if (faceEnd > faceStart) geometry.userData.faceRange = [faceStart, faceEnd];
  return geometry;
}
