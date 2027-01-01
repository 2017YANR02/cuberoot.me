import * as THREE from 'three';
import { between, front, length, sides, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shanghaiRoadWidth } from './space-shanghai-streets';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { footing, yard } from './space-shanghai-banks31-jiangnan-kit';
import { broadleaf, foliage, sprays } from './space-shanghai-banks31-jiangnan-foliage';

type Edge = { a: Point; b: Point; radius: number };
const clamp = (t: number) => Math.max(0, Math.min(t, 1));

function clearance([x, z]: Point, { a, b, radius }: Edge) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) - radius;
}

// Survey-local coordinates throughout. Use the *rendered* road width and
// the actual OSM edges, including the bus station and cycle connections.
export function landscape(name: string, origin: Point, heading: number, lots: Lot,
  material: MaterialFactory, roads: ShanghaiRoad[], compactTwigs = false) {
  const k = yard(name, origin, lots, material);
  const { paint, box } = k;
  const c = Math.cos(heading), s = Math.sin(heading);
  const { plan, build } = k.axes([0, 0], [c, s]);
  function project([x, z]: Point): Point {
    return [(x - origin[0]) * c + (z - origin[1]) * s, (z - origin[1]) * c - (x - origin[0]) * s];
  }
  const edges: Edge[] = [];
  for (const road of roads) {
    if (road.bridge) continue;
    const radius = shanghaiRoadWidth(road) / 2;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i];
      if (Math.min(a[0], b[0]) > origin[0] + 500 || Math.max(a[0], b[0]) < origin[0] - 500 ||
        Math.min(a[1], b[1]) > origin[1] + 500 || Math.max(a[1], b[1]) < origin[1] - 500) continue;
      edges.push({ a: project(a), b: project(b), radius });
    }
  }
  const clear = (p: Point, margin: number) => edges.every(e => clearance(p, e) > margin);

  const paving = paint('Sandstone paving', 0xbab6ac, .07, .757, .111, 'square');
  // Ashlar uses a vertical facade wash at local height zero. Keep the
  // level paving on the low-intensity horizontal stone shader.
  const granite = paint('Grey granite', 0x888987, .079, .673, .092, 'promenade');
  const steel = paint('Quay rail', 0x565b5e, .541, .371, .098);
  const light = paint('Warm bollard lights', 0xffdb96, .137, .47, 1.97);
  const bark = paint('Timber', 0x705141, .074, .823, .066, 'timber');
  // The batcher keeps this role visible at the same distances as leaves.
  const wood = paint('Forecourt bark', 0x4e4239, .012, .904, .019);
  const track = paint('Running strip', 0xaf5647, .023, .841, .117, 'tarmac');
  const lawn = paint('Meadow', 0x849752, .017, .911, .124);
  const hedge = paint('Planting beds', foliage.hedge, .011, .936, foliage.light);
  // One atlas material also carries the shaded trees. Accessories
  // such as turf, timber and the persistent trunks retain distinct roles.
  const leaf = hedge;
  const canopy = paint('Plane trees', foliage.sun, .011, .936, foliage.light);
  bedding(lawn.material);

  // Local walking grade is -0.08. Keep the broad bases below asphalt
  // (+0.01) and return exposed edges down to the city's visual ground
  // (-0.35). Inlaid stone and planting only need an upward-facing sheet.
  function fill(m: Members, points: Plan, h = -.044) {
    const at = (i: number): Vec3 => [points[i][0], h, points[i][1]];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(...p)), []))
      m.triangle(at(a), at(c), at(b), points[a][0], points[a][1], points[c][0], points[c][1], points[b][0], points[b][1]);
  }
  function pad(m: Members, points: Plan, h = -.044) {
    fill(m, points, h);
    sides(points, ([x, z], [u, v], _i, span) => {
      m.quad([x, h, z], [u, h, v], [u, footing, v], [x, footing, z], 0, 0, h - footing, span);
    });
  }

  // Shared corner intersections keep paths closed where the floodwall
  // changes bearing. Positive offsets go landward on the surveyed quay.
  function parallel(path: Plan, offset: number): Plan {
    const normals = path.slice(1).map(([x, z], i): Point => {
      const w = length([x, z], path[i]);
      if (w < .0001) throw new Error(name + ' has an empty quay edge');
      return [(z - path[i][1]) / w, (path[i][0] - x) / w];
    });
    return path.map(([x, z], i): Point => {
      const a = normals[Math.max(0, i - 1)], b = normals[Math.min(i, normals.length - 1)];
      const scale = offset / Math.max(.49, 1 + a[0] * b[0] + a[1] * b[1]);
      return [x + (a[0] + b[0]) * scale, z + (a[1] + b[1]) * scale];
    });
  }
  function strip(m: Members, path: Plan, width: number, h: number, offset = 0) {
    const a = parallel(path, offset - width / 2), b = parallel(path, offset + width / 2);
    let u = 0;
    for (let i = 1; i < path.length; i++) {
      const v = u + length(path[i - 1], path[i]);
      const at = ([x, z]: Point): Vec3 => [x, h, z];
      m.quad(at(a[i - 1]), at(a[i]), at(b[i]), at(b[i - 1]), 0, u, width, v);
      u = v;
    }
  }
  // Carry the exact edge of a host apron down to plaza grade. The inner
  // join stays on the slab; only the outside corners receive a mitre.
  function slope(m: Members, path: Plan, h: number, width: number, low = -.038) {
    const outer = parallel(path, width);
    const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    let v = 0;
    for (let i = 1; i < path.length; i++) {
      const start = path[i - 1], end = path[i], step = length(start, end);
      m.quad(at(start, h), at(end, h), at(outer[i], low), at(outer[i - 1], low), 0, v, width, v + step);
      v += step;
    }
  }
  function quay(path: Plan, width = 6.3) {
    strip(granite, path, width, .168, width / 2);
    strip(paving, path, width - 1.11, .194, width / 2 + .126);
    strip(bark, path, .427, .207, 1.05);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], f = front(a, b);
      const span = length(a, b);
      box(granite, 0, -.447, .21, span + .036, 1.526, .742, f);
      box(paving, 0, .367, .239, span + .038, .162, .727, f);
      for (const y of [.869, 1.313]) steel.strut(f(-span / 2, y, .27), f(span / 2, y, .27), .074);
      const n = Math.ceil(span / 4.12);
      for (let j = 0; j < n; j++) {
        const u = span * (j / n - .5);
        steel.strut(f(u, .397, .27), f(u, 1.349, .27), .108);
        if (j % 3 === 1) box(light, u, 1.367, .268, .179, .092, .179, f);
      }
    }
  }

  // Isolate the random streams for the tree form and the row positions.
  // A detail change must not move the next tree into an adjoining road.
  function samples([x, z]: Point, salt = 0) {
    let seed = Math.round(x * 7951 + z * 4133 + salt);
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function crown(m: Members, x: number, y: number, z: number, radius: number, height: number) {
    sprays(k.g, m.material, x, y, z, radius, height);
  }
  const planted: { p: Point; r: number }[] = [];
  function tree(p: Point, height = 7.2, base = .035) {
    const random = samples(p);
    const [x, z] = p, h = height * (.793 + .358 * random());
    const shade = random() < .427;
    let r = h * (.294 + random() * .109);
    for (const prev of planted) r = Math.min(r, length(prev.p, p) / 1.082 - prev.r);
    if (r < h * .234 || !clear(p, Math.max(1, r * 1.213 + .092))) return;
    planted.push({ p, r });
    return broadleaf(k.g, wood, shade ? leaf.material : canopy.material, [x, base, z], h, r, compactTwigs);
  }
  function alley(a: Point, b: Point, count: number, height = 7.2, jitter = .302) {
    const random = samples(a, 1033);
    for (let n = 0; n < count; n++) {
      const [x, z] = between(a, b, (n + .506) / count);
      tree([x + (random() - .5) * jitter, z + (random() - .5) * jitter], height);
    }
  }
  function shrubs(a: Point, b: Point, width = 2.4) {
    const random = samples(a, 293);
    const n = Math.ceil(length(a, b) / (width * 1.43));
    for (let j = 0; j < n; j++) {
      const [x, z] = between(a, b, (j + .5) / n);
      if (!clear([x, z], width * 1.19)) continue;
      const scale = Math.min(1, width * .557);
      crown(hedge, x, .414 * scale, z, width * (.867 + .219 * random()), (.627 + .363 * random()) * scale);
    }
  }
  function lamp(p: Point, h = 4.62) {
    if (!clear(p, .37)) return;
    const [x, z] = p;
    box(steel, x, h / 2, z, .181, h + .18, .184);
    box(light, x, h - .438, z, .197, .638, .21);
    box(steel, x, h + .044, z, .358, .139, .37);
  }
  function bench(a: Point, b: Point) {
    const f = front(a, b), w = length(a, b);
    box(granite, 0, .19, 0, w - .27, .422, .483, f);
    for (const dz of [-.254, 0, .254]) box(bark, 0, .465, dz, w, .137, .228, f);
  }
  return { ...k, build, plan, project, clear, fill, pad, strip, slope, parallel, quay, tree, alley, crown, shrubs, lamp, bench,
    paving, granite, steel, light, bark, track, lawn, hedge, leaf, canopy };
}

export type Landscape = ReturnType<typeof landscape>;
