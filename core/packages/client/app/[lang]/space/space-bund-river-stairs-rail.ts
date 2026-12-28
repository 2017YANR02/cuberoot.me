import * as THREE from 'three';
import { localFace, panel } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Gauge = {
  steel: THREE.Material;
  enamel: THREE.Material;
  wire: THREE.Material;
  rubber: THREE.Material;
};

// Sweep one continuous section along the grades. The profiles stay normal
// to the rail, including at landings and around the two bends in the wall.
function tube(g: CityGeometry, line: Vec3[], r: number, h: number, m: THREE.Material, sides: number,
  ends: 'both' | 'start' | 'none') {
  const points = line.map(p => new THREE.Vector3(...p));
  const xyz: number[] = [], normals: number[] = [], uv: number[] = [], index: number[] = [];
  let run = 0;
  const normal = new THREE.Vector3();
  for (const [i, p] of points.entries()) {
    const a = points[i - 1] ?? p, b = points[i + 1] ?? p;
    const t = p.clone().sub(a).normalize().add(b.clone().sub(p).normalize()).normalize();
    if (ends === 'none' && (i === 0 || i === points.length - 1)) t.setY(0).normalize();
    if (ends === 'start' && i === points.length - 1) t.set(0, 0, Math.sign(t.z));
    const across = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const up = across.clone().cross(t);
    run += p.distanceTo(a);
    for (let j = 0; j < sides; ++j) {
      const u = Math.cos(2 * Math.PI * j / sides), v = Math.sin(2 * Math.PI * j / sides);
      xyz.push(...p.clone().addScaledVector(across, r * u).addScaledVector(up, h * v).toArray());
      normals.push(...normal.copy(across).multiplyScalar(u / r).addScaledVector(up, v / h).normalize().toArray());
      uv.push(run, j / sides);
      const k = sides * i + j, q = sides * i + (j + 1) % sides;
      if (i) index.push(k - sides, k, q - sides, q - sides, k, q);
    }
  }
  // Flat end plates. Keep their normals independent from the turned rim.
  for (const i of ends === 'both' ? [0, points.length - 1] : ends === 'start' ? [0] : []) {
    const start = xyz.length / 3;
    const n = points[i].clone().sub(points[i ? i - 1 : 1]).normalize();
    for (let j = 0; j < sides; ++j) {
      const k = 3 * (i * sides + j);
      xyz.push(xyz[k], xyz[k + 1], xyz[k + 2]);
      normals.push(...n.toArray());
      uv.push(.5 + .5 * Math.cos(2 * Math.PI * j / sides), .5 + .5 * Math.sin(2 * Math.PI * j / sides));
      if (j >= 2) index.push(start, start + j - (i ? 0 : 1), start + j - (i ? 1 : 0));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  g.add(geo, m);
}

// The outside fence has leaning stanchions, six cable courses and a dark
// oval cap. The quieter wall-side and centre rails have rounded steel grips.
export function stairRail(g: CityGeometry, m: Gauge, line: Vec3[], side: 1 | -1,
  kind: 'guard' | 'linkedGuard' | 'wall' | 'centre', risers: number[] = []) {
  const linked = kind === 'linkedGuard', guard = linked || kind === 'guard', centre = kind === 'centre';
  const high = guard ? 1.016 : centre ? .989 : .825;
  const lean = guard ? .119 : 0, setback = .121;
  // Both adjoining rails have the same open section in the Z=1460 plane
  // even though their grades and bearings differ on either side of it.
  const offsets = line.map((_, i): [number, number] => {
    const [ax, , az] = line[i - 1] ?? line[i], [bx, , bz] = line[i + 1] ?? line[i];
    if (linked && i === line.length - 1) return [-side * Math.sign(bz - az), 0];
    const step = side / Math.hypot(bx - ax, bz - az);
    return [-(bz - az) * step, (bx - ax) * step];
  });
  const course = (height: number): Vec3[] => line.map(([x, y, z], i) => {
    const d = lean * height / high;
    return [x + offsets[i][0] * d, y + height, z + offsets[i][1] * d];
  });
  if (guard) {
    const ends = linked ? 'start' : 'both';
    tube(g, course(high), .061, .04, m.enamel, 12, ends);
    tube(g, course(high - .038), .043, .014, m.steel, 8, ends);
    for (let i = 0; i < 6; ++i) {
      const wire = course(.171 + i * .13);
      // Terminate each cable in its tension fitting at the last upright.
      for (const k of linked ? [0] : [0, line.length - 1]) {
        const j = k ? k - 1 : 1;
        const span = Math.hypot(line[j][0] - line[k][0], line[j][2] - line[k][2]);
        const a = new THREE.Vector3(...wire[k]), b = new THREE.Vector3(...wire[j]);
        const at = (d: number) => a.clone().lerp(b, (setback + d) / span).toArray();
        g.beam(at(.022), at(.134), .035, m.steel, .035, true);
        wire[k] = at(0);
      }
      tube(g, wire, .009, .009, m.wire, 6, ends);
    }
  } else {
    const upper = course(high), lower = course(high - .26);
    // Return both grips into one another. The ends stay within the stair
    // footprint, clear of the turning path along the upper promenade.
    for (const i of [0, line.length - 1]) {
      const [x, y, z] = line[i], [a, b, c] = line[i ? i - 1 : 1];
      const yaw = Math.atan2(z - c, x - a), d = .162 / Math.hypot(x - a, z - c);
      const u = x + (a - x) * d, v = z + (c - z) * d, h = y + (b - y) * d + high;
      upper[i] = [u, h, v];
      lower[i] = [u, h - .26, v];
      const bend = new THREE.TorusGeometry(.13, .028, 12, 14, Math.PI);
      g.add(bend.rotateZ(-Math.PI / 2).rotateY(-yaw), m.steel, [u, h - .13, v]);
    }
    tube(g, upper, .028, .028, m.steel, 12, 'none');
    tube(g, lower, .028, .028, m.steel, 12, 'none');
  }

  for (let i = 1; i < line.length; ++i) {
    const [ax, ay, az] = line[i - 1], [bx, by, bz] = line[i];
    const span = Math.hypot(bx - ax, bz - az), count = Math.ceil(span / (guard ? 1.87 : 1.69));
    const start = i === 1 ? setback : 0, end = i === line.length - 1 ? span - setback : span;
    for (let j = i === 1 ? 0 : 1; j <= count; ++j) {
      const fraction = (start + (end - start) * j / count) / span;
      const steps = risers[i - 1];
      const t = steps ? (Math.min(steps - 1, Math.floor(fraction * steps)) + .5) / steps : fraction;
      const y = ay + t * (by - ay);
      const dx = THREE.MathUtils.lerp(offsets[i - 1][0], offsets[i][0], t);
      const dz = THREE.MathUtils.lerp(offsets[i - 1][1], offsets[i][1], t);
      const yaw = guard ? Math.atan2(-side * dx, side * dz) : Math.atan2(bz - az, bx - ax);
      const f = localFace(ax + t * (bx - ax), az + t * (bz - az), yaw);
      const bracket = (h: number) => side * lean * Math.hypot(dx, dz) * h / high;
      // On the centre rail each socket sits at an actual tread midpoint,
      // half a riser above the inclined control line of the handrail.
      const foot = steps ? (by - ay) / (2 * steps) : 0;
      panel(g, f, [.193, .103, .139], [0, y + .001 + foot, 0], m.rubber);
      panel(g, f, [.17, .025, .122], [0, y + foot + .059, 0], m.steel);
      if (guard) {
        g.beam(f(0, y + .048), f(0, y + high - .036, bracket(high)), .066, m.enamel, .074);
        panel(g, f, [.112, .103, .091], [0, y + .109, bracket(.109)], m.enamel);
        panel(g, f, [.083, .073, .085], [0, y + high - .08, bracket(high - .08)], m.enamel);
      } else {
        g.beam(f(0, y + foot + .042), f(0, y + high), .049, m.steel, .049, true);
        panel(g, f, [.093, .034, .07], [0, y + high - .041, 0], m.enamel);
      }
      if (span < 20) {
        for (const u of [-.062, .062]) {
          g.add(new THREE.CylinderGeometry(.011, .013, .012, 6), m.enamel, f(u, y + foot + .077, 0));
        }
      }
    }
  }
}
