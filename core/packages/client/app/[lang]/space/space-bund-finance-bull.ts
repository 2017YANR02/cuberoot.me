import * as THREE from 'three';
import { bullCasting, head, nostrilAngle } from './space-bund-finance-casting';
import { hooves } from './space-bund-finance-finish';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Palette = Record<'body' | 'gold' | 'dark' | 'shoe' | 'rim', THREE.Material>;
type Station = [p: Vec3, r: number, depth?: number];
type Ring = (angle: number) => Vec3;
const tau = 2 * Math.PI;

// Closed circular sections with shared seam normals and solid end faces.
// A ring can be a skewed ellipse, an ear folded over a rim or a horn.
function loft(rings: Ring[], slices: number, invert = false) {
  const xyz: number[] = [], uv: number[] = [], index: number[] = [];
  const tri = (a: number, b: number, c: number) => {
    if (invert) index.push(a, c, b);
    else index.push(a, b, c);
  };
  for (let i = 0; i < rings.length; ++i) {
    for (let j = 0; j < slices; ++j) {
      xyz.push(...rings[i](j * tau / slices));
      uv.push(j / slices, i / (rings.length - 1));
      if (i === 0) continue;
      const a = (i - 1) * slices + j, b = (i - 1) * slices + (j + 1) % slices;
      tri(a, b, a + slices);
      tri(b, b + slices, a + slices);
    }
  }
  for (const offset of [0, (rings.length - 1) * slices]) {
    const border = xyz.length / 3;
    const p = new THREE.Vector3();
    for (let j = 0; j < slices; ++j) {
      const v = new THREE.Vector3().fromArray(xyz, 3 * (j + offset));
      p.add(v);
      xyz.push(...v.toArray());
      uv.push(.5 + .5 * Math.cos(j * tau / slices), .5 + .5 * Math.sin(j * tau / slices));
    }
    const centre = xyz.length / 3;
    xyz.push(...p.divideScalar(slices).toArray());
    uv.push(.5, .5);
    for (let j = 0; j < slices; ++j) {
      const a = border + j, b = border + (j + 1) % slices;
      if (offset) tri(centre, a, b);
      else tri(centre, b, a);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Parallel-transport each section so the plume does not twist when the
// tail doubles back through the loop. The same sweep tapers the horn tips.
function sweep(guide: Station[], slices = 12, steps = 3, fluting = 0) {
  const axis = new THREE.CatmullRomCurve3(guide.map(([p]) => new THREE.Vector3(...p)), false, 'catmullrom');
  const sizes = new THREE.CatmullRomCurve3(guide.map(([, r, d = r]) => new THREE.Vector3(r, d, 0)), false, 'catmullrom');
  const n = (guide.length - 1) * steps;
  const rings: Ring[] = [];
  const tangent = axis.getTangent(0);
  const normal = (Math.abs(tangent.z) < .92 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)).cross(tangent).normalize();
  for (let i = 0; i <= n; ++i) {
    const t = i / n, centre = axis.getPoint(t);
    const current = axis.getTangent(t);
    normal.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(tangent, current));
    tangent.copy(current);
    const extents = sizes.getPoint(t);
    const u = normal.clone().multiplyScalar(Math.max(.001, extents.x));
    const v = tangent.clone().cross(normal).multiplyScalar(Math.max(.001, extents.y));
    rings.push(angle => {
      const r = 1 + fluting * Math.sin(11 * angle + 1.63 * t);
      return centre.clone().addScaledVector(u, r * Math.cos(angle)).addScaledVector(v, r * Math.sin(angle)).toArray();
    });
  }
  return loft(rings, slices);
}

function tail(g: CityGeometry, m: Palette) {
  const loop: Station[] = [[[-1.888, 2.327, -.128], .123], [[-2.001, 2.439, -.151], .091]];
  for (let i = 0; i <= 24; ++i) {
    const t = i / 24, a = -2.296 - 8.808 * t;
    loop.push([[-2.012 + .277 * Math.cos(a), 2.739 + .261 * Math.sin(a), -.148 + .301 * t], .072 - .022 * t]);
  }
  loop.push([[-1.793, 2.982, .169], .048], [[-1.615, 2.924, .162], .05], [[-1.459, 2.894, .159], .046]);
  g.add(sweep(loop, 14, 3), m.body);
  const tuft: Station[] = [
    [[-1.531, 2.907, .162], .043, .036], [[-1.416, 2.884, .163], .053, .057],
    [[-1.273, 2.865, .162], .067, .076], [[-1.161, 2.892, .158], .09, .085],
    [[-1.102, 2.969, .154], .104, .07], [[-1.088, 3.084, .157], .072, .042],
    [[-1.114, 3.161, .16], .033, .019], [[-1.141, 3.198, .164], .004, .003],
  ];
  g.add(sweep(tuft, 44, 3, .085), m.body);
}

function feet(g: CityGeometry, m: Palette) {
  hooves.forEach(([x, z, a], i) => {
    const front = i >= 2;
    const co = Math.cos(a), si = Math.sin(a);
    const shoe = (dx: number, h: number, rx: number, rz: number): Ring => angle => {
      const u = dx + Math.cos(angle) * rx, v = -Math.sin(angle) * rz;
      return [x + co * u - si * v, h, z + si * u + co * v];
    };
    const drift = front ? -.091 : -.029;
    g.add(loft([
      shoe(0, -.002, .239, .224), shoe(0, .012, .244, .227),
      shoe(0, .049, .242, .225), shoe(-.005, .121, .226, .21),
      shoe(-.021, .189, .196, .187), shoe(drift * .68, .24, .157, .149),
      shoe(drift, .281, .115, .103), shoe(drift, .295, .064, .051),
    ], 26), m.shoe);
    const ankle = new THREE.Vector3(front ? -.75 : -.189, front ? .631 : .979, front ? Math.sign(z) * .164 : 0).normalize();
    const centre = new THREE.Vector3(x + (front ? -.166 : -.038), front ? .281 : .247, z);
    const cuff: Station[] = [[-.114, .1], [-.046, .151], [-.018, .185], [.014, .19], [.061, .164], [.164, .12]]
      .map(([h, r]) => [centre.clone().addScaledVector(ankle, h).toArray(), r]);
    g.add(sweep(cuff, 18, 2), m.body);
  });
}

// At the root the horns and nostril lips still have the red patina.
// U above 1 records the transition to hand-polished brass.
function polished(geo: THREE.BufferGeometry) {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; ++i)
    uv.setX(i, 2 - THREE.MathUtils.smoothstep(uv.getY(i), .156, .696));
  return geo;
}

function horns(g: CityGeometry, m: Palette, s: number) {
  const horn = (u: number, y: number, v: number, radius: number): Station =>
    [head(u, y + (s > 0 ? .011 : -.014), s * v), radius];
  const root = horn(.135, 1.426, .389, .126);
  g.add(polished(sweep([
    horn(.058, 1.393, .196, .154), horn(.107, 1.411, .33, .152), root,
    horn(.179, 1.472, .501, .104), horn(.256, 1.551, .61, .084),
    horn(.328, 1.676, .676, .062), horn(.389, 1.814, .704, .039),
    horn(.424, 1.907, .706, .021), horn(.437, 1.935, .701, .007),
  ], 24, 4)), m.gold);
  const ring = horn(.121, 1.418, .357, .141);
  const axis = new THREE.Vector3(...root[0]).sub(new THREE.Vector3(...ring[0])).normalize();
  g.add(new THREE.TorusGeometry(.139, .004, 6, 24), m.rim, ring[0],
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis));
}

function ear(g: CityGeometry, m: Palette, s: number) {
  // Trace from the deep bowl over the rolled rim to the back. The outer
  // corner lifts and flattens underneath the horn.
  const fold = (u: number, k: number): Ring => a => {
    const x = k * Math.cos(a), y = k * Math.sin(a);
    const v = .521 + .159 * x + .052 * y;
    return head(u + .059 - .042 * x - .043 * y, 1.278 + .131 * y + .075 * x + .028 * x * x, s * v);
  };
  g.add(loft([
    fold(-.166, .084), fold(-.157, .402), fold(-.117, .706), fold(-.055, .862),
    fold(-.046, .95), fold(-.066, 1.04), fold(-.111, 1.013), fold(-.177, .911),
    fold(-.219, .628), fold(-.231, .237),
  ], 28, s < 0), m.body);
}

function features(g: CityGeometry, m: Palette, s: number) {
  const eye = (a: number, b: number, out: number) => head(
    .36 + a * .677 + out * .735, 1.019 + b - .49 * a, s * (.327 - a * .735 + out * .677));
  const iris = (radius: number, d: number): Ring => theta => {
    const a = Math.sin(theta), b = Math.cos(theta);
    return eye(.091 * a * radius, b * radius * (.043 + .014 * Math.abs(b)), d);
  };
  g.add(loft([
    iris(.12, -.068), iris(.86, -.046), iris(1.08, -.014), iris(.98, .003),
    iris(.74, .018), iris(.45, .024), iris(.176, .027),
  ], 24, s > 0), m.rim);
  const lid = (a: number, b: number, o: number, r: number): Station => [eye(a, b, o), r];
  g.add(sweep([
    lid(-.165, -.033, -.082, .005),
    lid(-.147, .001, -.019, .01), lid(-.103, .017, .001, .022), lid(-.044, .045, .014, .018),
    lid(.028, .057, .014, .015), lid(.087, .031, .002, .014), lid(.131, -.018, -.022, .007),
    lid(.145, -.04, -.072, .004),
  ], 12, 3), m.body);
  g.add(sweep([
    lid(-.141, -.017, -.052, .005), lid(-.114, .009, -.005, .009), lid(-.068, -.041, -.003, .013),
    lid(-.003, -.057, .001, .013), lid(.079, -.034, -.004, .012), lid(.117, -.017, -.016, .005),
    lid(.142, -.043, -.077, .004),
  ], 10, 3), m.body);

  const nostril = (d: number, r: number): Ring => a => {
    const v = Math.cos(a) * r * (1.015 + .043 * Math.cos(a));
    const up = Math.sin(a) * r * (.965 - .057 * Math.cos(a)) + v * .041;
    const c = Math.cos(nostrilAngle), e = Math.sin(nostrilAngle);
    return head(.537 + d * c - v * e + .006 * Math.sin(a), .68 + up, s * (.201 + v * c + d * e));
  };
  g.add(polished(loft([
    nostril(-.074, .083), nostril(-.037, .091), nostril(-.011, .088),
    nostril(.009, .081), nostril(.026, .077), nostril(.038, .07),
    nostril(.042, .056), nostril(.032, .04), nostril(.015, .031), nostril(-.025, .026),
  ], 26, s > 0)), m.gold);
  g.add(loft([nostril(-.009, .031), nostril(.003, .032)], 22, s > 0), m.dark);
  const furrow = (r: number, depth: number): Ring => a => {
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    return head(.285 + .055 * x + .011 * y, .594 + .053 * y - .009 * x,
      s * (.221 + .025 * x - .006 * y - .005 * x * x + depth));
  };
  g.add(loft([furrow(.81, -.028), furrow(1, -.004), furrow(.83, .002),
    furrow(.52, .004), furrow(.16, .005)], 16, s < 0), m.dark);
  const cheek = (u: number, h: number, v: number, r: number): Station => [head(u, h, s * v), r];
  g.add(sweep([
    cheek(.19, .648, .143, .009), cheek(.232, .652, .184, .021), cheek(.283, .662, .229, .034),
    cheek(.332, .606, .246, .03), cheek(.349, .541, .241, .022), cheek(.383, .49, .212, .004),
  ], 11), m.rim);
}

// Original geometric study of Arturo Di Modica's Bund Bull, Shanghai.
// The lower lip and sockets remain recessed, with polished metal on the
// eyelid margins, nose and horns where the casting is touched most.
export function sculptBull(g: CityGeometry, m: Palette) {
  g.add(bullCasting(), m.body);
  feet(g, m);
  tail(g, m);
  for (const s of [-1, 1]) {
    ear(g, m, s);
    horns(g, m, s);
    features(g, m, s);
  }
  const mouth: Station[] = [], lip: Station[] = [];
  for (let i = -6; i <= 6; ++i) {
    const t = 1.57 * i / 6, k = Math.cos(t), v = Math.sin(t);
    mouth.push([head(.307 + .221 * k, .532 - .12 * k, .224 * v), .007]);
    lip.push([head(.301 + .202 * k, .509 - .123 * k, .218 * v), .011 + .01 * k]);
  }
  g.add(sweep(mouth, 9, 2), m.dark);
  g.add(sweep(lip, 12, 2), m.body);
}
