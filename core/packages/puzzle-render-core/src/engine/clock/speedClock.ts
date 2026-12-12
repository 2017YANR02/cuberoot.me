import { type BufferGeometry, Group, Mesh, ShaderMaterial, ShapeUtils, Vector2, Vector3 } from 'three';
import { CLOCK_FRONT_CORNER_DIAL } from '@cuberoot/puzzle-solvers/clock';
import type ClockBoard from './clockBoard';
import { SIZE } from '../define';
import type { SpeedCubeOptions } from '../nxn/speedCube';
import { Mold, turn, Z } from '../nxn/speedMold';

// Physical black face looks down +Z towards the viewer. The white face is
// mounted about Y, so its dial indices are already in its own reading order.
// Layout: EP0322085A1 figs. 1, 4–7. The outline, pin seats and inlays are
// estimated from QiYi's black/white magnetic Clock, in millimetres.
export const CLOCK_PITCH = 28;
export const CLOCK_FACE_Z = 8.5;
const radius = 50, crown = .21, tau = 2 * Math.PI;
const dark = 0, porcelain = 1, vermilion = 2, graphite = 3, steel = 4, shadow = 5, tooth = 6;
const blackRing = 7, paleRing = 8, clear = 9, bearing = 10, dialBlack = 11, dialWhite = 12;
const dials = Array.from({ length: 9 }, (_, i) =>
  new Vector3((i % 3 - 1) * CLOCK_PITCH, (1 - Math.floor(i / 3)) * CLOCK_PITCH, 0));
const pins = CLOCK_FRONT_CORNER_DIAL.map(i => dials[i].clone().multiplyScalar(.5));
const screws = [1, 3, 5, 7].map(i => dials[i].clone().setLength(44.85));

function paint(glass: boolean) {
  // The optical skin is transparent except at grazing angles. Dim the
  // scattered light on the ABS underneath it independently of the clear coat.
  return new ShaderMaterial({
    name: glass ? 'Clock/polycarbonate' : 'Clock/inlays',
    transparent: glass, depthWrite: !glass,
    defines: glass ? { COVER: 1 } : { PITCH: CLOCK_PITCH.toFixed(2) },
    uniforms: { gloss: { value: 1 }, recessed: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec2 surface;
      centroid varying vec3 vNormal, vView, vLocal;
      centroid varying vec2 vSurface;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vNormal = normalMatrix * normal;
        vView = -p.xyz;
        vLocal = position;
        vSurface = surface;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float gloss, recessed;
      centroid varying vec3 vNormal, vView, vLocal;
      centroid varying vec2 vSurface;
      float strip(vec3 r, vec3 axis, vec2 size, float blur) {
        vec3 a = normalize(axis);
        vec3 x = normalize(cross(a,vec3(.45,.9,0.)));
        vec2 p = vec2(dot(r,x), dot(r,cross(x,a))) / max(.08,dot(r,a));
        vec2 d = abs(p)-size;
        return (1.-smoothstep(-blur,blur,max(d.x,d.y)))*smoothstep(.04,.23,dot(r,a));
      }
      void main() {
        vec3 n = normalize(vNormal), eye = normalize(vView);
        float grazing = pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 r = reflect(-eye,n);
        float spread = min(.32, length(fwidth(r))*.29);
        float blur = mix(.21,.047,gloss) + spread;
        float key = strip(r,vec3(-.7,.62,.87),vec2(.69,.30),blur);
        float rim = strip(r,vec3(.63,-.11,-.31),vec2(.89,.11),blur);
        float line = strip(r,vec3(-.63,-.21,.25),vec2(.068,.86),blur);
        float fill = strip(r,vec3(.2,.54,.92),vec2(.74,.061),blur);
        float sweep = strip(r,vec3(.31,-.55,.88),vec2(.95,.079),blur*1.65);
        vec3 softbox = vec3(.88,.96,1.)*(key + 1.8*rim + .64*sweep)
          + vec3(1.,.964,.905)*(1.68*line + .92*fill);
        #ifdef COVER
          vec3 shine = softbox * (1.-spread);
          float highlight = max(shine.r,max(shine.g,shine.b));
          float edge = 1.-vSurface.y;
          vec3 col = mix(vec3(.38,.46,.6),vec3(.94,.98,1.),clamp(highlight+grazing,0.,1.));
          float opacity = .014 + .29*edge + .6*grazing + highlight*mix(.058,.126,gloss);
          gl_FragColor = vec4(col, min(.91,opacity));
        #else
          int ink = int(vSurface.x+.5);
          bool metal = ink == ${steel} || ink == ${bearing};
          vec3 color = vec3(.006,.007,.011);
          if (ink == ${porcelain} || ink == ${dialWhite}) color = vec3(.892,.907,.917);
          if (ink == ${vermilion}) color = vec3(.97,.018,.035);
          if (ink == ${graphite}) color = vec3(.052,.061,.080);
          if (ink == ${steel}) color = vec3(.57,.63,.71);
          if (ink == ${shadow}) color = vec3(.003);
          if (ink == ${tooth}) color = vec3(.018,.020,.026);
          if (ink == ${bearing}) color = vec3(.74,.48,.22);
          vec2 face = vLocal.xy - PITCH*round(vLocal.xy/PITCH);
          float radial = length(face);
          float cavity = 1.;
          if (ink == ${dialBlack} || ink == ${dialWhite}) {
            // Soft contact shadows cast by the scale ring and spindle boss.
            cavity = (1.-.36*smoothstep(8.24,9.67,radial))*(.62+.38*smoothstep(1.24,2.24,radial));
            cavity *= 1.+.006*(face.y-face.x);
          }
          if (ink == ${blackRing} || ink == ${paleRing}) {
            float groove = cos(radial*43.)*(1.-smoothstep(.038,.092,fwidth(radial)));
            color = (ink == ${blackRing} ? vec3(.018,.02,.028) : vec3(.76,.784,.819))*(1.+.078*groove);
          }
          float sky = .5+.5*dot(n,normalize(vec3(-.48,.74,.59)));
          vec3 light = vec3(.32,.344,.389) + vec3(.92,.9,.87)*sky*sky
            + .32*max(0.,dot(n,normalize(vec3(.91,.11,.39))));
          vec3 finish = softbox*(.024+.24*grazing)*mix(.29,1.,gloss)*(1.-spread);
          if (metal) {
            light = vec3(.22+.65*sky+.23*n.y+.28*cos(9.*r.y));
            finish = color*softbox*.83;
          }
          // A button recessed into its socket receives less fill light.
          cavity *= 1.-recessed*(.33+.45*smoothstep(2.1,3.5,length(vLocal.xy)));
          vec3 col = (color*light + finish + grazing*.038)*vSurface.y*cavity;
          vec3 over = max(col-.72,0.);
          col = min(col,.72)+.28*over/(.28+over);
          gl_FragColor = vec4(col,1.);
        #endif
        #include <colorspace_fragment>
      }
    `,
  });
}

type Outline = Vector2[];
const at = (theta: number, r: number) => new Vector2(Math.cos(theta) * r, Math.sin(theta) * r);
const circle = (c: Vector3, r: number, n: number) => Array.from({ length: n }, (_, i) =>
  at(tau * i / n, r).add(new Vector2(c.x, c.y)));

// Smooth union of the circular case with the four overhanging dial bezels.
const perimeter = Array.from({ length: 224 }, (_, i) => {
  const dir = at(tau * i / 224, 1);
  const u = CLOCK_PITCH * (Math.abs(dir.x) + Math.abs(dir.y));
  const delta = 13.85 ** 2 - 2 * CLOCK_PITCH ** 2 + u * u;
  const d = delta > 0 ? u + Math.sqrt(delta) - radius : -radius;
  return dir.multiplyScalar(radius + Math.max(0, d) + Math.max(0, 1.6 - Math.abs(d)) ** 2 / 6.4);
});

// Real apertures in both skins keep a clear line of sight through a separated
// clock. All loops run CCW. A hole's wall normal points towards its centre.
function sheet(m: Mold, outline: Outline, holes: Outline[], bottom: number, top: number, id: number) {
  const triangles = ShapeUtils.triangulateShape(outline, holes);
  const points = [outline, ...holes].flat();
  const point = (p: Vector2, z: number) => {
    // The optical surface has a shallow 0.21 mm crown over a flat underside.
    const drop = id === clear && z === top ? crown * Math.min(1, p.lengthSq() / radius ** 2) : 0;
    return new Vector3(p.x, p.y, z - drop);
  };
  for (const z of [bottom, top]) {
    const sign = z === top ? 1 : -1;
    const vertex = (p: Vector2) => {
      const n = id === clear ? new Vector3(p.x * .0015, p.y * .0015, sign).normalize() : new Vector3(0, 0, sign);
      return m.vertex(point(p, z), n, id, sign > 0 || id === clear ? 1 : .74);
    };
    const row = points.map(vertex);
    if (id !== clear || z === bottom) {
      for (const [a, b, c] of triangles) m.triangle(row[a], row[b], row[c]);
      continue;
    }
    // Subdivide long interior chords without adding vertices on the bores.
    function facet(a: number, b: number, c: number) {
      const ab = points[a].distanceToSquared(points[b]), bc = points[b].distanceToSquared(points[c]);
      const ca = points[c].distanceToSquared(points[a]);
      if (Math.max(ab, bc, ca) <= 144) return m.triangle(row[a], row[b], row[c]);
      if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
      else if (ca > ab) [a, b, c] = [c, a, b];
      const p = points[a].clone().lerp(points[b], .5);
      const d = points.push(p) - 1;
      row.push(vertex(p));
      facet(a, d, c);
      facet(d, b, c);
    }
    for (const [a, b, c] of triangles) facet(a, b, c);
  }
  for (const loop of id === clear ? holes : [outline, ...holes]) {
    const ring = (z: number) => loop.map((p, j) => {
      const a = loop[(j + loop.length - 1) % loop.length], b = loop[(j + 1) % loop.length];
      const normal = new Vector3(b.y - a.y, a.x - b.x, 0).normalize();
      if (loop !== outline) normal.negate();
      return m.vertex(point(p, z), normal, id, id === clear ? .19 : .62);
    });
    m.link(ring(bottom), ring(top));
  }
}

function holes() {
  return [...pins.map(p => circle(p, 4.03, 44)), ...screws.map(p => circle(p, 2.5, 36))];
}

function lens() {
  const m = new Mold();
  sheet(m, perimeter, holes(), 7.74, CLOCK_FACE_Z, clear);
  // Rounded specular rim around the outside of the injection moulding.
  let prev: number[] = [];
  // Turn down a clear sealing lip over the gap between the dial and crystal.
  for (const [z, offset, radial, axial] of [
    [8.5, 0, 0, 1], [8.471, .145, .383, .924], [8.389, .269, .707, .707],
    [8.265, .351, .924, .383], [8.12, .38, 1, 0], [6.92, .38, 1, 0],
    [6.74, .27, .707, -.707], [6.69, 0, 0, -1], [6.74, -.18, -.707, -.707],
    [6.92, -.24, -1, 0], [7.56, -.24, -1, 0], [7.74, 0, 0, -1],
  ]) {
    const row = perimeter.map((p, i) => {
      const left = perimeter[(i + perimeter.length - 1) % perimeter.length], right = perimeter[(i + 1) % perimeter.length];
      const n = new Vector3(right.y - left.y, left.x - right.x, 0).normalize();
      const v = new Vector3(p.x, p.y, z >= 8.12 ? z - crown : z).addScaledVector(n, offset);
      return m.vertex(v, n.multiplyScalar(radial).setZ(axial), clear, .19);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  return m.build();
}

function bar(m: Mold, c: Vector3, theta: number, u: number, v: number, w: number, l: number, z: number, ink: number) {
  const outline = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) =>
    at(theta, u + x).add(at(theta + Math.PI / 2, v + y)).add(new Vector2(c.x, c.y)));
  sheet(m, outline, [], z, z + .065, ink);
}

// The long side slots leave the finger wheels exposed. Their folded lips
// provide a bright line where the clear cover meets each opaque half.
function sideWalls(m: Mold, ink: number) {
  for (let i = 0; i < 4; i++) {
    const span = .53;
    let last: number[] = [];
    for (let j = 0; j <= 48; j++) {
      const a = i * Math.PI / 2 + span * (j / 24 - 1);
      const x = Math.cos(a), y = Math.sin(a);
      const profile = [[48.1, .42, -1, 0], [48.43, .085, 0, -1], [49.54, .085, 0, -1], [49.94, .43, 1, 0],
      [49.94, 4.97, 1, 0], [48.11, 4.97, -1, 0]];
      const row = profile.map(([r, z, s, t]) =>
        m.vertex(new Vector3(r * x, r * y, z), new Vector3(s * x, s * y, t), ink, .90));
      if (last.length) m.link(last, row);
      if (!j || j === 48) {
        const n = new Vector3(-y, x, 0).multiplyScalar(j ? 1 : -1);
        const cap = profile.map(([r, z]) => m.vertex(new Vector3(r * x, r * y, z), n, ink, .82));
        for (let k = 2; k < cap.length; k++) m.triangle(cap[0], cap[k - 1], cap[k]);
      }
      last = row;
    }
  }
}

function faceplate(front: boolean) {
  const m = new Mold();
  const ink = front ? dark : porcelain, contrast = front ? porcelain : dark;
  const ring = front ? blackRing : paleRing;
  sheet(m, perimeter, [...holes(), ...dials.map(p => circle(p, 9.87, 64))], 4.97, 6.63, ink);
  sideWalls(m, ink);
  for (const c of dials) {
    turn(m, Z, ring, [[6.63, 13.36], [6.83, 13.22], [6.94, 12.98],
    [6.94, 10.03], [6.8, 9.85], [6.5, 9.85]], 64, c, 1);
    // Twin red 12, three longer quadrant indices and eight dot inlays.
    for (let i = 0; i < 12; i++) {
      const angle = tau * i / 12;
      if (!i) {
        for (const x of [-.56, .56]) bar(m, c, 0, x, 11.57, .295, .97, 6.94, vermilion);
      } else if (!(i % 3)) {
        bar(m, c, angle, 0, 11.56, .335, .86, 6.94, contrast);
      } else {
        const p = new Vector3(-Math.sin(angle), Math.cos(angle), 0).multiplyScalar(11.55).add(c);
        turn(m, Z, contrast, [[6.94, .51], [7, .48], [7, 0]], 14, p, 1);
      }
    }
    // Small locating magnets in the scale ring on the inside of the plate.
    for (const sign of [-1, 1]) {
      const p = c.clone().addScaledVector(new Vector3(0, sign, 0), 11.54);
      turn(m, Z, steel, [[4.89, 0], [4.89, .81], [4.98, .85]], 12, p, .82);
    }
  }
  for (const p of pins) {
    turn(m, Z, ring, [[6.62, 5.14], [6.78, 5.08], [6.88, 4.89], [6.88, 4.35], [6.64, 4.03]], 40, p, 1);
    turn(m, Z, shadow, [[6.65, 4.04], [6.34, 3.81], [4.98, 3.81], [4.97, 4.06]], 40, p);
  }
  for (const p of screws) {
    turn(m, Z, ring, [[6.61, 3.16], [6.82, 3.11], [6.91, 2.94], [6.91, 2.58], [6.64, 2.49]], 32, p, .94);
  }
  return m.build();
}

function dialSet(ink: number) {
  const m = new Mold();
  for (const c of dials) {
    turn(m, Z, graphite, [[1.58, 0], [1.58, .96], [1.83, 1.21], [4.72, 1.21], [4.72, 8.65], [4.99, 9.5], [6.04, 9.5]], 56, c, .65);
    turn(m, Z, ink === dark ? dialBlack : dialWhite, [[6.03, 9.5], [6.28, 9.51], [6.45, 9.43],
    [6.54, 9.18], [6.57, 1.35], [6.57, 0]], 64, c, .99);
  }
  return m.build();
}

function pointer(ink: number) {
  const m = new Mold();
  // The stem terminates in a pressed collet, with a red spear tip.
  const shape = [[-.48, .96], [.48, .96], [.54, 1.75], [1.33, 3.48], [.44, 6.95],
  [-.44, 6.95], [-1.33, 3.48], [-.54, 1.75]];
  sheet(m, shape.map(([x, y]) => new Vector2(x, y)), [], 6.62, 6.95, ink);
  sheet(m, [new Vector2(-.44, 6.95), new Vector2(.44, 6.95), new Vector2(0, 8.69)], [], 6.62, 6.95, vermilion);
  turn(m, Z, ink, [[6.595, .65], [6.595, 1.61], [6.91, 1.61], [7.03, 1.48], [7.03, 1.02], [6.86, 1.02]], 32, undefined, 1);
  turn(m, Z, steel, [[6.62, 1], [7.05, 1], [7.19, .86], [7.23, .65], [7.23, 0]], 28, undefined, .88);
  return m.build();
}

// The screw heads sit in real recessed bores. Brass inserts stay with the
// centre frame when the screw and its captive nut are lifted from each side.
function standoffs() {
  const m = new Mold();
  for (const c of screws) {
    turn(m, Z, graphite, [[-4.95, 1.08], [-4.95, 2.24], [-4.63, 2.48], [-4.27, 2.48], [-3.8, 1.91],
    [3.8, 1.91], [4.27, 2.48], [4.63, 2.48], [4.95, 2.24], [4.95, 1.08], [-4.95, 1.08]], 24, c, .9);
    turn(m, Z, bearing, [[-5.36, .92], [-5.36, 1.58], [-4.99, 1.58], [-4.99, 1.06],
    [4.99, 1.06], [4.99, 1.58], [5.36, 1.58], [5.36, .92], [-5.36, .92]], 24, c, 1);
  }
  return m.build();
}

function fasteners(front: boolean) {
  const m = new Mold();
  for (const c of screws) {
    turn(m, Z, graphite, [[6.62, 2.41], [7.46, 2.41], [7.6, 2.29], [7.6, 1.8]], 32, c, .93);
    if (front) {
      turn(m, Z, steel, [[-8.05, 0], [-8.05, .67], [-7.92, .8], [7.41, .8],
      [7.41, 1.89], [7.76, 2.02], [7.94, 1.94], [8.18, 1.53], [8.21, 0]], 28, c, 1);
      for (let j = 0; j < 13; j++) {
        const z = -7.87 + j * .36;
        turn(m, Z, steel, [[z, .8], [z + .1, .895], [z + .24, .8]], 12, c, .76);
      }
      for (let i = 0; i < 2; i++) bar(m, c, .32 + i * Math.PI / 2, 0, 0, .305, 1.29, 8.205, shadow);
    } else {
      turn(m, Z, steel, [[6.93, 1.11], [6.93, 1.97], [7.16, 2.23], [8.19, 2.23], [8.38, 1.99], [8.38, 1.11], [6.93, 1.11]], 6, c, 1);
    }
  }
  return m.build();
}

// Each quadrant contains a selector half-way from the centre to a corner.
// Its eight teeth run against four 12-tooth gears. The pitch radii therefore
// divide the diagonal centre distance in the ratio 2:3. The half-pitch offset
// between them is implicit in the 45° line of centres (1½ vs 1 whole teeth).
function wheel(kind: 'corner' | 'split' | 'selector') {
  const m = new Mold();
  const selector = kind === 'selector', whole = kind === 'corner';
  const count = selector ? 8 : 12;
  const pitch = CLOCK_PITCH / Math.SQRT2 * count / 20;
  const bore = selector ? 3.04 : 8.23;
  const half = selector ? 1.72 : whole ? 4.61 : 2.17;
  const section = [[0, 1.25], [.093, 1.25], [.143, 1.16], [.19, .85],
  [.237, 0], [.297, -1.23], [.351, -1.49], [.4, -1.53]];
  const toothProfile = [...section, [.5, -1.53], ...section.slice(1).reverse().map(([t, r]) => [1 - t, r])];
  const loop = Array.from({ length: count }, (_, i) =>
    toothProfile.map(([t, r]) => at((i + t) * tau / count, pitch + r))).flat();
  const normals = loop.map((_, i) => {
    const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
    return new Vector2(b.y - a.y, a.x - b.x).normalize();
  });
  const bevel = .25;
  let prev: number[] = [];
  for (const [z, s, t, r] of [
    [-half + bevel, -1, 0, bore], [-half, -.48, -.88, bore + bevel],
    [-half, .25, -.97, 0], [-half + .08, .72, -.69, 0], [-half + bevel, 1, 0, 0],
    [half - bevel, 1, 0, 0], [half - .08, .72, .69, 0], [half, .25, .97, 0],
    [half, -.48, .88, bore + bevel], [half - bevel, -1, 0, bore], [-half + bevel, -1, 0, bore],
  ]) {
    const row = loop.map((v, j) => {
      const n = r ? v.clone().normalize() : normals[j];
      const p = r ? n.clone().multiplyScalar(r) : v.clone().addScaledVector(n, (s - 1) * bevel);
      return m.vertex(new Vector3(p.x, p.y, z), new Vector3(n.x * s, n.y * s, t).normalize(),
        selector ? graphite : tooth, r ? .73 : .95);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  if (!selector) {
    turn(m, Z, graphite, [[-half, 1.34], [-half, 3.26], [-half + .18, 3.48],
    [half - .18, 3.48], [half, 3.26], [half, 1.34], [-half, 1.34]], 32, undefined, .85);
    for (let i = 0; i < 6; i++) {
      const spoke = [[3.31, -.91], [8.32, -.51], [8.32, .51], [3.31, .91]];
      const theta = tau * i / 6;
      sheet(m, spoke.map(([r, t]) => at(theta, r).add(at(theta + Math.PI / 2, t))), [], -half + .32, half - .32, tooth);
    }
    // Dark capture wells around the circular magnet faces. The corner wheel
    // is a single through-part; the two crosses have independent shoes.
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      const c = new Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(11.36);
      turn(m, Z, shadow, [[half, 1.14], [half + .06, 1.11], [half + .06, .87]], 14, c, .9);
      turn(m, Z, steel, [[half, .87], [half + .09, .85], [half + .12, .74], [half + .12, 0]], 14, c, .99);
    }
  }
  return m.build();
}

function pinShaft() {
  const m = new Mold();
  turn(m, Z, graphite, [[-7.25, 0], [-7.25, 2.35], [-7.09, 2.55], [-2.34, 2.55],
  [-2.13, 3], [2.13, 3], [2.34, 2.55], [7.09, 2.55], [7.25, 2.35], [7.25, 0]], 36, undefined, .91);
  turn(m, Z, steel, [[7.23, 1.96], [7.32, 1.91], [7.38, 1.77], [7.38, 0]], 32, undefined, .97);
  return m.build();
}

function pushButton(ink: number) {
  const m = new Mold();
  turn(m, Z, ink, [[6.21, 2.64], [6.21, 3.29], [6.38, 3.47], [8.69, 3.47],
  [8.85, 3.43], [8.98, 3.31], [9.05, 3.15], [9.07, 2.91], [9.02, 2.65],
  [8.96, 1.96], [8.94, 0], [7.52, 0], [7.52, 2.64], [6.21, 2.64]], 44, undefined, .99);
  return m.build();
}

/** The 18 engine pivots own the timing and the logical positions. All moving
 * parts below are read-only followers in the physical (pre-y2) frame. */
export class SpeedClock extends Group {
  readonly rotor = new Group();
  private readonly opaque = paint(false);
  private readonly glass = paint(true);
  private readonly seated = paint(false);
  private readonly molds = new Set<BufferGeometry>();
  private readonly stack: { mesh: Mesh; travel: number; rest: number }[] = [];
  private readonly hands: Mesh[] = [];
  private readonly gears: (Mesh | undefined)[] = [];
  private readonly selectors: { gear: Mesh; shaft: Mesh; top: Mesh; bottom: Mesh }[];
  private spread = 0;

  constructor(private readonly board: ClockBoard) {
    super();
    this.name = 'SpeedClock';
    this.scale.setScalar(4.5 * SIZE / (2 * radius));
    this.add(this.rotor);
    const reverse = new Group();
    reverse.rotation.y = Math.PI;
    this.rotor.add(reverse);
    const add = (parent: Group, geometry: BufferGeometry, name: string, p?: Vector3,
      rest = 0, travel = 0, transparent = false) => {
      this.molds.add(geometry);
      const mesh = new Mesh(geometry, transparent ? this.glass : this.opaque);
      mesh.name = name;
      if (p) mesh.position.copy(p);
      mesh.position.z = rest;
      if (travel) this.stack.push({ mesh, travel, rest });
      parent.add(mesh);
      return mesh;
    };

    const cover = lens(), corner = wheel('corner'), split = wheel('split');
    add(this.rotor, standoffs(), 'Clock/posts');
    for (const half of [this.rotor, reverse]) {
      const front = half === this.rotor;
      add(half, faceplate(front), 'Clock/chassis', undefined, 0, 25);
      add(half, cover, 'Clock/cover', undefined, 0, 34, true);
      add(half, fasteners(front), front ? 'Clock/screws' : 'Clock/nuts', undefined, 0, 45);
      add(half, dialSet(front ? porcelain : dark), 'Clock/dials', undefined, 0, 12);
      const hand = pointer(front ? dark : porcelain);
      for (const [j, p] of dials.entries()) {
        const i = j + (front ? 0 : 9);
        this.hands[i] = add(half, hand, 'Clock/hand/' + i, p, 0, 18);
        if (CLOCK_FRONT_CORNER_DIAL.includes(j)) {
          if (front) this.gears[i] = add(half, corner, 'Clock/wheel/' + j, p);
        } else {
          this.gears[i] = add(half, split, 'Clock/gear/' + i, p, 2.46, 6);
        }
      }
    }
    const selector = wheel('selector'), stem = pinShaft();
    const top = pushButton(porcelain), bottom = pushButton(dark);
    this.selectors = pins.map((p, i) => ({
      gear: add(this.rotor, selector, 'Clock/selector/' + i, p),
      shaft: add(this.rotor, stem, 'Clock/shaft/' + i, p),
      top: add(this.rotor, top, 'Clock/pin/' + i, p),
      bottom: add(reverse, bottom, 'Clock/pinBack/' + i, new Vector3(-p.x, p.y, 0)),
    }));
    this.configure({ finish: 'uv', spread: 0 });
  }

  configure({ finish, spread }: SpeedCubeOptions) {
    this.spread = Math.max(0, Math.min(1, spread || 0));
    for (const m of [this.opaque, this.glass, this.seated]) m.uniforms.gloss.value = finish === 'matte' ? 0 : 1;
    this.seated.uniforms.recessed.value = Math.max(0, 1 - this.spread * 8);
    for (const { mesh, travel, rest } of this.stack) mesh.position.z = rest + travel * this.spread;
    this.board.dirty = true;
  }

  override updateMatrixWorld(force?: boolean) {
    const state = this.board.state;
    this.rotor.rotation.y = (state.rightSideUp ? 0 : Math.PI) + this.board.flipAngle;
    for (const [i, hand] of this.hands.entries()) {
      const d = state.rightSideUp ? i : (i + 9) % 18;
      const angle = -(state.posit[d] + this.board.animOffset(d)) * Math.PI / 6;
      hand.rotation.z = angle;
      const gear = this.gears[i];
      if (gear) gear.rotation.z = angle;
    }
    for (const [i, { gear, shaft, top, bottom }] of this.selectors.entries()) {
      const depth = this.board.pinMask & (1 << i) ? 2.03 : -2.03;
      gear.position.z = shaft.position.z = depth;
      gear.rotation.z = -1.5 * this.hands[CLOCK_FRONT_CORNER_DIAL[i]].rotation.z;
      top.material = depth > 0 ? this.opaque : this.seated;
      bottom.material = depth < 0 ? this.opaque : this.seated;
      top.position.z = depth + 14 * this.spread;
      bottom.position.z = -depth + 14 * this.spread;
    }
    super.updateMatrixWorld(force);
  }

  dispose() {
    this.removeFromParent();
    for (const geometry of this.molds) geometry.dispose();
    this.opaque.dispose();
    this.glass.dispose();
    this.seated.dispose();
    this.board.dirty = true;
  }
}
