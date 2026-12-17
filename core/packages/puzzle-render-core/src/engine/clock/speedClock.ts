import { type BufferGeometry, Group, Mesh, ShaderMaterial, ShapeUtils, Vector2, Vector3 } from 'three';
import { CLOCK_FRONT_CORNER_DIAL } from '@cuberoot/puzzle-solvers/clock';
import type ClockBoard from './clockBoard';
import { surfaceResponse } from '../speedSurface';
import type { FactoryHardware } from '../turnFeel';
import { clockProfile, type ClockProfile } from './speedClockProfiles';
import { SIZE } from '../define';
import { frameInspection } from '../speedInspection';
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
const frontMark = 13, backMark = 14, goldPin = 15, redPin = 16, magnetSeat = 17;
const dials = Array.from({ length: 9 }, (_, i) =>
  new Vector3((i % 3 - 1) * CLOCK_PITCH, (1 - Math.floor(i / 3)) * CLOCK_PITCH, 0));
const pins = CLOCK_FRONT_CORNER_DIAL.map(i => dials[i].clone().multiplyScalar(.5));
const screws = [1, 3, 5, 7].map(i => dials[i].clone().setLength(44.85));

function paint(glass: boolean, spec: ClockProfile) {
  // The optical skin is transparent except at grazing angles. Dim the
  // scattered light on the ABS underneath it independently of the clear coat.
  return new ShaderMaterial({
    name: glass ? 'Clock/polycarbonate' : 'Clock/inlays',
    transparent: glass, depthWrite: !glass,
    defines: { PITCH: CLOCK_PITCH.toFixed(2), ...(glass ? { COVER: 1 } : {}),
      ...(glass && (spec.festive || spec.emerald) ? { EXHIBITION: 1 } : {}) },
    uniforms: { gloss: { value: 1 }, recessed: { value: 0 }, pigments: { value: spec.pigments } },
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
      uniform vec3 pigments[18];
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
          #ifdef EXHIBITION
            // Clear structural plates and the Chinese Knotting inner parts
            // have a longer optical path than the outer protective lens.
            int ink = int(vSurface.x+.5);
            if (ink != ${clear}) {
              bool pin = ink == ${goldPin} || ink == ${redPin};
              bool dial = ink == ${dialBlack} || ink == ${dialWhite};
              bool drive = ink == ${tooth} || ink == ${graphite} || ink == ${shadow};
              bool metal = ink == ${steel} || ink == ${bearing};
              float wall = 1.-abs(dot(eye,n));
              float sky = .5+.5*dot(n,normalize(vec3(-.48,.74,.59)));
              vec3 dye = pin || drive || metal ? pigments[ink] : vec3(.86,.89,.95);
              if (dial) {
                vec2 p = vLocal.xy - PITCH*round(vLocal.xy/PITCH);
                float ring = smoothstep(7.8,9.37,length(p));
                dye *= 1.-.67*ring;
                opacity += .29*ring;
              }
              float reflection = min(.97, .7*highlight + .32*grazing);
              dye *= (.28+.98*sky*sky)*(1.-.69*edge);
              col = mix(dye, col, reflection);
              opacity += (pin ? .67 : drive ? .32 : dial ? .42 : .09) + .18*wall;
              if (metal) {
                // Metal seats keep their own reflection through the clear wheel.
                col = pigments[ink]*(.3+.68*sky+.21*n.y+.24*cos(9.*r.y)+.85*highlight);
                opacity = 1.;
              }
            }
          #endif
          gl_FragColor = vec4(col, min(.91,opacity));
        #else
          int ink = int(vSurface.x+.5);
          bool metal = ink == ${steel} || ink == ${bearing};
          vec3 color = pigments[ink];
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
            color *= 1.+.078*groove;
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

function outlineFor(spec: ClockProfile) {
  if (!spec.flat) return perimeter;
  // A short tangent at the bottom of the ESTAR case lets it stand upright.
  const outline = perimeter.map(point => point.clone());
  for (const p of outline) p.y = Math.max(-48.6, p.y);
  return outline;
}

function lens(perimeter: Outline, flat: boolean) {
  const m = new Mold();
  sheet(m, perimeter, holes(), 7.74, CLOCK_FACE_Z, clear);
  // The polycarbonate rim extends past the dial plate. Keep a slot on
  // either side of every exposed wheel, including on the reverse plate.
  sideWalls(m, clear, flat);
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

function indexBar(c: Vector3, theta: number, u: number, v: number, w: number, l: number) {
  return [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) =>
    at(theta, u + x).add(at(theta + Math.PI / 2, v + y)).add(new Vector2(c.x, c.y)));
}

function bar(m: Mold, c: Vector3, theta: number, u: number, v: number, w: number, l: number, z: number, ink: number) {
  sheet(m, indexBar(c, theta, u, v, w, l), [], z, z + .065, ink);
}

// The long side slots leave the finger wheels exposed. Their folded lips
// provide a bright line where the clear cover meets each opaque half.
function sideWalls(m: Mold, ink: number, flat: boolean) {
  for (let i = 0; i < 4; i++) {
    const span = ink === clear ? .492 : .513;
    let last: number[] = [];
    for (let j = 0; j <= 48; j++) {
      const a = i * Math.PI / 2 + span * (j / 24 - 1);
      const x = Math.cos(a), y = Math.sin(a);
      const profile = ink === clear ? [
        [49.79, .08, -1, 0], [50.41, .08, 0, -1], [51.64, .28, .64, -.77],
        [51.86, .6, .89, -.45], [51.92, 1.05, 1, 0], [51.92, 6.77, 1, 0],
        [51.76, 7.38, .92, .38], [51.39, 7.92, .57, .82], [50.96, 8.13, .35, .94],
        [50.27, 8.18, 0, 1], [49.99, 7.77, -1, 0], [49.95, .35, -1, 0],
      ] : [[48.1, .42, -1, 0], [48.43, .085, 0, -1], [49.54, .085, 0, -1], [49.94, .43, 1, 0],
      [49.94, 4.97, 1, 0], [48.11, 4.97, -1, 0]];
      const row = profile.map(([r, z, s, t]) =>
        m.vertex(new Vector3(r * x, flat ? Math.max(r * y, r * -.972) : r * y, z), new Vector3(s * x, s * y, t), ink, ink === clear ? .17 : .90));
      if (last.length) m.link(last, row);
      if (!j || j === 48) {
        const n = new Vector3(-y, x, 0).multiplyScalar(j ? 1 : -1);
        const cap = profile.map(([r, z]) => m.vertex(new Vector3(r * x, flat ? Math.max(r * y, r * -.972) : r * y, z), n, ink, .82));
        for (let k = 2; k < cap.length; k++) m.triangle(cap[0], cap[k - 1], cap[k]);
      }
      last = row;
    }
  }
}

// QiYi moulds a contrasting insert into the face of the scale. The two
// twelve bars, three hour bars and eight dots replace the plastic in the
// top annulus. Leave the recesses visible from the transparent underside.
function inlaidScale(m: Mold, plate: Mold, c: Vector3, ring: number, ink: number, top: number, festive: boolean) {
  // The narrow red and yellow tracks sit between two clear lips.
  const carrier = festive ? m : plate;
  const outer = festive ? 12.64 : 12.98, inner = festive ? 10.46 : 10.03;
  const markings = [-.56, .56].map(x => indexBar(c, 0, x, 11.57, .295, .97));
  for (let i = 1; i < 12; i++) {
    const a = tau * i / 12;
    const center = new Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(11.55).add(c);
    markings.push(i % 3 ? circle(center, .5, 14) : indexBar(c, a, 0, 11.56, .335, .86));
  }
  if (festive) {
    turn(plate, Z, ring, [[6.63, 13.36], [6.9, 13.21], [7.06, 12.92], [6.94, outer]], 64, c, .62);
    turn(plate, Z, ring, [[6.94, inner], [7.03, 10.19], [6.8, 9.85], [6.5, 9.85]], 64, c, .56);
    turn(carrier, Z, ring, [[6.63, inner], [6.63, outer], [6.94, outer]], 64, c, .84);
    turn(carrier, Z, ring, [[6.94, inner], [6.63, inner]], 64, c, .84);
  } else {
    turn(carrier, Z, ring, [[6.63, 13.36], [6.83, 13.22], [6.94, outer]], 64, c, 1);
    turn(carrier, Z, ring, [[6.94, inner], [6.8, 9.85], [6.5, 9.85]], 64, c, 1);
  }
  const outline = circle(c, outer, 64), holes = [circle(c, inner, 64), ...markings];
  const surface = [outline, ...holes].flat().map(p => carrier.vertex(new Vector3(p.x, p.y, 6.94), Z, ring, 1));
  for (const [a, b, d] of ShapeUtils.triangulateShape(outline, holes)) {
    carrier.triangle(surface[a], surface[b], surface[d]);
  }
  markings.forEach((shape, i) => sheet(m, shape, [], 6.68, 6.94, i < 2 ? top : ink));
}

function indexMarks(m: Mold, c: Vector3, ink: number, front: boolean, spec: ClockProfile) {
  const { style } = spec;
  const twelve = new Vector3(c.x, c.y + 11.58, 0);
  if (style === 'weilong') {
    sheet(m, [[-.94, -.87], [.94, -.87], [0, 1.04]].map(([x, y]) =>
      new Vector2(twelve.x + x, twelve.y + y)), [], 6.94, 7.02, vermilion);
  } else if (style === 'estar') {
    bar(m, twelve, Math.PI / 4, 0, 0, .97, .97, 6.94, vermilion);
  } else if (style === 'longlin') {
    const oval = circle(twelve, 1, 32).map(p => new Vector2(
      twelve.x + 1.57 * (p.x - twelve.x), twelve.y + 1.05 * (p.y - twelve.y)));
    sheet(m, oval, [], 6.94, 7.01, spec.colourBadge ? vermilion : ink);
    const figure = spec.colourBadge ? shadow : front ? porcelain : dark;
    bar(m, twelve, 0, -.44, 0, .11, .64, 7.01, figure);
    for (const dy of [-.54, 0, .54]) bar(m, twelve, 0, .33, dy, .36, .092, 7.01, figure);
    bar(m, twelve, 0, .6, .27, .09, .22, 7.01, figure);
    bar(m, twelve, 0, .06, -.27, .09, .22, 7.01, figure);
  }
  for (let i = 1; i < 12; i++) {
    const angle = tau * i / 12;
    if ((style === 'estar' && !(i % 3)) || (style === 'longlin' && i % 3 !== 0) || style === 'weilong') {
      const w = style === 'estar' && !(i % 3) ? .84 : .5;
      bar(m, c, angle, 0, 11.55, w, style === 'longlin' ? .89 : w, 6.94, ink);
    } else if (style !== 'longlin' && !(i % 3)) {
      bar(m, c, angle, 0, 11.56, .335, .86, 6.94, ink);
    } else {
      const p = new Vector3(-Math.sin(angle), Math.cos(angle), 0).multiplyScalar(11.55).add(c);
      const r = style === 'longlin' || style === 'estar' ? .67 : .51;
      turn(m, Z, ink, [[6.94, r], [7, r - .03], [7, 0]], 14, p, 1);
    }
  }
}

function faceplate(front: boolean, spec: ClockProfile, perimeter: Outline) {
  const m = new Mold();
  const transparent = spec.festive || (spec.emerald && !front);
  const plate = transparent ? new Mold() : m;
  const ink = front ? dark : porcelain, contrast = front ? frontMark : backMark;
  const ring = front ? blackRing : paleRing;
  sheet(plate, perimeter, [...holes(), ...dials.map(p => circle(p, 9.87, 64))], 4.97, 6.63, ink);
  sideWalls(plate, ink, spec.flat);
  for (const c of dials) {
    if (spec.style === 'qiyi') {
      inlaidScale(m, plate, c, ring, contrast, spec.festive ? ink : vermilion, spec.festive);
    } else {
      turn(m, Z, ring, [[6.63, 13.36], [6.83, 13.22], [6.94, 12.98],
        [6.94, 10.03], [6.8, 9.85], [6.5, 9.85]], 64, c, 1);
      indexMarks(m, c, contrast, front, spec);
    }
    // Small locating magnets in the scale ring on the inside of the plate.
    const corner = c.x !== 0 && c.y !== 0;
    const stops = spec.style === 'longlin' || (spec.festive && corner) ? [] :
      spec.style === 'weilong' ? (front && corner ? [1] : []) : [-1, 1];
    for (const sign of stops) {
      const p = c.clone().addScaledVector(new Vector3(0, sign, 0), 11.54);
      turn(m, Z, steel, [[4.89, 0], [4.89, .81], [4.98, .85]], 12, p, .82);
    }
  }
  for (const p of pins) {
    turn(plate, Z, spec.reverseRing ? ink : ring, [[6.62, 5.14], [6.78, 5.08], [6.88, 4.89], [6.88, 4.35], [6.64, 4.03]], 40, p, 1);
    turn(plate, Z, shadow, [[6.65, 4.04], [6.34, 3.81], [4.98, 3.81], [4.97, 4.06]], 40, p);
    if (spec.festive) {
      // The 2025 cutaway shows an annular detent between the base and stem.
      turn(m, Z, graphite, [[4.73, 3.76], [4.73, 4.58], [4.82, 4.64], [4.98, 4.64],
        [5.03, 4.51], [5.03, 3.78], [4.98, 3.74], [4.73, 3.76]], 40, p, .78);
    }
  }
  for (const p of screws) {
    turn(plate, Z, spec.style === 'qiyi' ? ring : ink, [[6.61, 3.16], [6.82, 3.11], [6.91, 2.94], [6.91, 2.58], [6.64, 2.49]], 32, p, .94);
  }
  return { solid: m.build(), window: transparent ? plate.build() : undefined };
}

function dialSet(ink: number, fitted: boolean) {
  const m = new Mold();
  for (const c of dials) {
    turn(m, Z, graphite, [[1.58, 0], [1.58, .96], [1.83, 1.21], [4.72, 1.21], [4.72, 8.65], [4.99, 9.5], [6.04, 9.5]], 56, c, .65);
    if (fitted) {
      turn(m, Z, ink === dark ? dialBlack : dialWhite, [[6.03, 9.5], [6.36, 9.48],
        [6.49, 9.4], [6.56, 9.21], [6.2, 9.21], [6.2, .98], [6.03, .98]], 72, c, .98);
      continue;
    }
    turn(m, Z, ink === dark ? dialBlack : dialWhite, [[6.03, 9.5], [6.28, 9.51], [6.45, 9.43],
    [6.54, 9.18], [6.57, 1.35], [6.57, 0]], 64, c, .99);
  }
  return m.build();
}

// The two-tone LongLin pointer is fitted into the rotating dial. Its
// triangular opening shows the dial pigment, while the centre is a bore.
// Keep all three surfaces on the same pivot when the clock is disassembled.
function longLinHand(ink: number) {
  const m = new Mold();
  const base = ink === dark ? dialWhite : dialBlack;
  const center = new Vector3();
  const arc = Math.acos(.47 / 1.56);
  const shoulder = (rotation: number) => Array.from({ length: 16 }, (_, i) =>
    at(rotation + arc * (2 * i / 15 - 1), 1.56));
  const arrow = [
    new Vector2(-.47, -2.97), new Vector2(.47, -2.97), ...shoulder(0),
    new Vector2(2.02, 6.86), new Vector2(0, 8.54), new Vector2(-2.02, 6.86), ...shoulder(Math.PI),
  ];
  const window = [new Vector2(0, 3.26), new Vector2(.85, 6.39), new Vector2(-.85, 6.39)];
  sheet(m, circle(center, 9.22, 72), [arrow], 6.2, 6.56, base);
  sheet(m, arrow, [window, circle(center, .98, 36)], 6.2, 6.59, ink);
  sheet(m, window, [], 6.2, 6.56, base);
  turn(m, Z, ink, [[6.02, .98], [6.21, .98]], 36, undefined, .67);
  return m.build();
}

function pointer(ink: number, style: ClockProfile['style']) {
  if (style === 'longlin') return longLinHand(ink);
  const m = new Mold();
  const vec = (row: number[][]) => row.map(([x, y]) => new Vector2(x, y));
  if (style === 'estar') {
    sheet(m, vec([[-.43, .8], [.43, .8], [.43, 4.92], [1.3, 4.95], [0, 8.11],
      [-1.3, 4.95], [-.43, 4.92]]), [], 6.62, 6.95, ink);
  } else {
    const shape = [[-.48, .96], [.48, .96], [.54, 1.75], [1.33, 3.48], [.44, 6.95],
      [-.44, 6.95], [-1.33, 3.48], [-.54, 1.75]];
    sheet(m, vec(shape), [], 6.62, 6.95, ink);
    sheet(m, vec([[-.44, 6.95], [.44, 6.95], [0, 8.69]]), [], 6.62, 6.95, style === 'qiyi' ? vermilion : ink);
  }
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

function fasteners(front: boolean, spec: ClockProfile) {
  const m = new Mold(), c = new Vector3();
  turn(m, Z, graphite, [[6.62, 2.41], [7.46, 2.41], [7.6, 2.29], [7.6, 1.8]], 32, c, .93);
  if (front) {
    const head = spec.style === 'qiyi' || spec.style === 'longlin' ? steel : graphite;
    turn(m, Z, head, [[-8.05, 0], [-8.05, .67], [-7.92, .8], [7.41, .8],
    [7.41, 1.89], [7.76, 2.02], [7.94, 1.94], [8.18, 1.53], [8.21, 0]], 28, c, 1);
    for (let j = 0; j < 13; j++) {
      const z = -7.87 + j * .36;
      turn(m, Z, steel, [[z, .8], [z + .1, .895], [z + .24, .8]], 12, c, .76);
    }
    for (let i = 0; i < 2; i++) bar(m, c, .32 + i * Math.PI / 2, 0, 0, .305, 1.29, 8.205, shadow);
  } else {
    turn(m, Z, steel, [[6.93, 1.11], [6.93, 1.97], [7.16, 2.23], [8.19, 2.23], [8.38, 1.99], [8.38, 1.11], [6.93, 1.11]], 6, c, 1);
  }
  return m.build();
}

// Each quadrant contains a selector half-way from the centre to a corner.
// Its eight teeth run against four 12-tooth gears. The pitch radii therefore
// divide the diagonal centre distance in the ratio 2:3. The half-pitch offset
// between them is implicit in the 45° line of centres (1½ vs 1 whole teeth).
// The bearing kit puts a miniature race and a repulsion ring on each of
// the five movable inner dials per side. The four through wheels stay solid.
function race(m: Mold, half: number) {
  turn(m, Z, steel, [[half - .59, 1.31], [half + .16, 1.31], [half + .21, 1.53],
    [half + .06, 1.68], [half - .21, 1.68]], 32, undefined, .96);
  turn(m, Z, steel, [[half - .29, 2.8], [half + .13, 2.8], [half + .2, 2.87],
    [half + .2, 3.31], [half, 3.47]], 32, undefined, .96);
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10;
    const c = new Vector3(2.24 * Math.cos(a), 2.24 * Math.sin(a), 0);
    turn(m, Z, steel, [[half - .42, .18], [half - .26, .43], [half - .04, .5],
      [half + .14, .43], [half + .26, .27], [half + .31, 0]], 10, c, 1);
  }
  turn(m, Z, steel, [[-half + .07, 1.44], [-half - .09, 1.46], [-half - .14, 1.61],
    [-half - .14, 3.13], [-half - .08, 3.25], [-half + .12, 3.25]], 36, undefined, .93);
}

// The ESTAR manual describes four *layouts*, not four distances. The
// standard and bearing kits both ship with 6+2 and two spare 4-magnet
// centre gears. The 8+2 and 6+3 layouts use individual spare magnets.
const starLayouts = [[4, 2], [6, 2], [8, 2], [6, 3]] as const;
const gearHalf = 2.17;
const socket = (slot: number) =>
  new Vector3(Math.cos(tau * slot / 12), Math.sin(tau * slot / 12), 0).multiplyScalar(10.48);

function starInserts(count: number) {
  const m = new Mold();
  // Keep the original six centre / two edge magnets in place when adding
  // loose inserts. Only the four-magnet spare replaces a complete gear.
  // Relative angular positions are estimated from the twelve sockets.
  const slots = count === 8 ? [0, 1, 2, 4, 6, 7, 8, 10] : count === 3 ? [0, 3, 6] :
    Array.from({ length: count }, (_, i) => i * 12 / count);
  for (const slot of slots) {
    const p = socket(slot);
    turn(m, Z, steel, [[gearHalf - .59, 0], [gearHalf - .59, .84],
      [gearHalf + .082, .84], [gearHalf + .14, .77], [gearHalf + .14, 0]], 24, p, 1);
  }
  return m.build();
}

function starSeat(m: Mold, bearings: boolean) {
  if (!bearings) {
    // The standard fixed metal locating ring replaces the miniature race.
    turn(m, Z, steel, [[gearHalf - .38, 1.31], [gearHalf - .38, 3.16],
      [gearHalf + .09, 3.16], [gearHalf + .16, 3.03], [gearHalf + .16, 1.44],
      [gearHalf + .09, 1.31], [gearHalf - .38, 1.31]], 36, undefined, .94);
  }
  for (let i = 0; i < 12; i++) {
    const p = socket(i);
    turn(m, Z, graphite, [[gearHalf - .13, 1.29], [gearHalf + .029, 1.21],
      [gearHalf + .083, 1.12], [gearHalf + .083, .95], [gearHalf + .03, .87]], 20, p, .9);
    turn(m, Z, shadow, [[gearHalf + .027, .87], [gearHalf + .027, 0]], 20, p, .76);
  }
}

function wheel(kind: 'corner' | 'split' | 'selector', spec: ClockProfile, pigment?: number) {
  const m = new Mold();
  const selector = kind === 'selector', whole = kind === 'corner';
  const count = selector ? 8 : 12;
  const pitch = CLOCK_PITCH / Math.SQRT2 * count / 20;
  const bore = selector ? 3.04 : 8.23;
  const paired = selector && spec.style === 'longlin';
  const half = selector ? (paired ? .86 : 1.72) : whole ? 4.61 : gearHalf;
  const plastic = pigment ?? (selector ? spec.festive ? goldPin : graphite : tooth);
  const section = spec.style === 'longlin'
    ? [[0, 1.23], [.064, 1.23], [.12, 1.14], [.167, .8], [.23, 0], [.285, -1.1], [.34, -1.4], [.398, -1.54]]
    : [[0, 1.25], [.093, 1.25], [.143, 1.16], [.19, .85],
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
        plastic, r ? .73 : .95);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  if (paired) {
    // Each half carries one button, a collar and a ring around a magnet.
    // The raised pins on the outer face line up with the teeth beneath.
    turn(m, Z, plastic, [[-half, 1.84], [-half, 3.18], [half, 3.18], [half + .21, 3.04],
      [half + 3.12, 3.04], [half + 3.28, 2.88], [half + 3.28, 1.84], [-half, 1.84]], 36);
    turn(m, Z, steel, [[half + .65, 3], [half + .65, 3.61], [half + .72, 3.68],
      [half + 1.09, 3.68], [half + 1.15, 3.61], [half + 1.15, 3]], 44, undefined, .99);
    for (let i = 0; i < count; i++) {
      const d = at(i * tau / count, pitch - .5);
      turn(m, Z, plastic, [[half, .52], [half + .53, .52], [half + .62, .41], [half + .62, 0]],
        12, new Vector3(d.x, d.y, 0));
    }
  }
  if (!selector) {
    const bearings = spec.bearings && !whole;
    const top = bearings ? half - .45 : half;
    turn(m, Z, spec.style === 'longlin' ? plastic : graphite, [[-half, 1.34], [-half, 3.26], [-half + .18, 3.48],
      [top - .18, 3.48], [top, 3.26], [top, 1.34], [-half, 1.34]], 32, undefined, .85);
    if (bearings) race(m, half);
    if (spec.style === 'longlin') {
      // Cup-shaped webs below the axle bosses. The four through-wheels
      // have deep sockets on both sides, unlike the five split dials.
      const web = whole ? 1.94 : .83;
      turn(m, Z, plastic, [[-web, 3.4], [-web, 7.86], [-web - .12, 8.04],
        [-half + .17, 8.04], [-half + .08, 8.16], [-half + .08, 8.43],
        [half - .08, 8.43], [half - .08, 8.16], [half - .17, 8.04],
        [web + .12, 8.04], [web, 7.86], [web, 3.4]], 48, undefined, .96);
      for (const axis of [Z, Z.clone().negate()]) {
        turn(m, axis, plastic, [[web, 1.52], [web, 1.96], [half + .41, 1.96],
          [half + .54, 1.83], [half + .54, 1.46], [half + .42, 1.34], [web, 1.34]], 32, undefined, .93);
      }
    }
    const spokes = spec.style === 'longlin' ? 0 : spec.style === 'estar' ? 8 : spec.style === 'weilong' ? 4 : 6;
    for (let i = 0; i < spokes; i++) {
      const spoke = [[3.31, -.91], [8.32, -.51], [8.32, .51], [3.31, .91]];
      const theta = tau * i / spokes;
      sheet(m, spoke.map(([r, t]) => at(theta, r).add(at(theta + Math.PI / 2, t))), [], -half + .32, half - .32, tooth);
    }
    if (!whole && spec.style === 'estar') {
      starSeat(m, bearings);
      return m.build();
    }
    // Seat layout is estimated from the visible gearing. A LongLin corner
    // has locating faces on both sides of its through wheel.
    // The 2025 Chinese Knotting exploded drawing removes the corner
    // detents while retaining the centre and edge gear sockets.
    const sites = whole && spec.festive ? 0 : whole && spec.style === 'weilong' ? 6 : 12;
    const sides = whole && spec.style === 'longlin' ? [Z, Z.clone().negate()] : [Z];
    for (const axis of sides) {
      for (let i = 0; i < sites; i++) {
        const a = i * tau / sites;
        const c = new Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(11.36);
        if (spec.style === 'longlin' && (whole || spec.colourBadge)) {
          // Limited releases have contrasting sockets on the five split
          // dials. The through-wheels show dark recesses, not silver dots.
          turn(m, axis, whole ? tooth : magnetSeat, [[half - .05, 1.31], [half + .19, 1.31],
            [half + .31, 1.21], [half + .31, 1.01], [half + .19, .94], [half - .05, .94]],
          18, c, .96);
          turn(m, axis, whole ? shadow : steel, [[half, .96], [half + .08, .88], [half + .1, 0]],
            18, c, whole ? .32 : 1);
          continue;
        }
        turn(m, axis, shadow, [[half, 1.14], [half + .06, 1.11], [half + .06, .87]], 14, c, .9);
        turn(m, axis, steel, [[half, .87], [half + .09, .85], [half + .12, .74], [half + .12, 0]], 14, c, .99);
      }
    }
  }
  return m.build();
}

function pinShaft(spec: ClockProfile, back = false) {
  const m = new Mold();
  if (spec.style === 'longlin') {
    // The LongLin cutaway shows two opposed cylinders of unequal
    // length. Their heights are estimated from the post diameters.
    const end = back ? 5.37 : 2.66;
    turn(m, back ? Z.clone().negate() : Z, steel, [[.04, 0], [.04, 1.69], [.12, 1.8], [end - .09, 1.8],
      [end, 1.67], [end, 0]], 32, undefined, .98);
    return m.build();
  }
  // The cap sockets start at 6.21 mm in each face's local frame. Include
  // the face offset so both ends of the stem actually enter those sockets.
  turn(m, Z, spec.festive ? redPin : graphite, [[-8.88, 0], [-8.88, 2.35], [-8.74, 2.55], [-2.34, 2.55],
  [-2.13, 3], [2.13, 3], [2.34, 2.55], [8.74, 2.55], [8.88, 2.35], [8.88, 0]], 36, undefined, .91);
  for (const axis of spec.style === 'qiyi' ? [Z] : [Z, Z.clone().negate()]) {
    turn(m, axis, steel, [[8.86, 1.96], [8.94, 1.91], [9, 1.77], [9, 0]], 32, undefined, .97);
  }
  return m.build();
}

function pushButton(ink: number, spec: ClockProfile) {
  const m = new Mold();
  if (spec.style === 'longlin') {
    // One push post per half-gear. The open end of the bore surrounds
    // the rod magnet. Only the two halves separate during disassembly.
    turn(m, Z, ink, [[4.1, 1.83], [4.1, 2.96], [4.26, 3.15], [8.47, 3.15],
      [8.58, 3.37], [8.68, 3.44], [9.65, 3.44], [9.81, 3.39], [9.9, 3.17],
      [9.92, 2.88], [9.85, 2.56], [9.82, 0], [7.83, 0], [7.83, 1.83], [4.1, 1.83]], 44, undefined, .99);
    return m.build();
  }
  if (spec.style === 'weilong') {
    turn(m, Z, steel, [[6.25, 2.65], [6.25, 3.48], [7.67, 3.48], [7.79, 3.4], [7.81, 3.21]], 44, undefined, .99);
    turn(m, Z, ink, [[7.41, 2.6], [7.51, 3.21], [8.85, 3.21], [9.02, 3.1], [9.07, 2.96], [9.05, 0]], 44, undefined, .99);
    return m.build();
  }
  turn(m, Z, ink, [[6.21, 2.64], [6.21, 3.29], [6.38, 3.47], [8.69, 3.47],
  [8.85, 3.43], [8.98, 3.31], [9.05, 3.15], [9.07, 2.91], [9.02, 2.65],
  [8.96, 1.96], [8.94, 0], [7.52, 0], [7.52, 2.64], [6.21, 2.64]], 44, undefined, .99);
  return m.build();
}

/** The 18 engine pivots own the timing and the logical positions. All moving
 * parts below are read-only followers in the physical (pre-y2) frame. */
export class SpeedClock extends Group {
  readonly rotor = new Group();
  private readonly opaque: ShaderMaterial;
  private readonly glass: ShaderMaterial;
  private readonly seated: ShaderMaterial;
  private readonly molds = new Set<BufferGeometry>();
  private readonly stack: { mesh: Mesh; travel: number; rest: number }[] = [];
  private readonly faces = [new Group(), new Group()];
  private readonly hands: Mesh[] = [];
  private readonly heads: Mesh[] = [];
  private readonly inserts: { mesh: Mesh; layouts: BufferGeometry[] }[] = [];
  private readonly gears: (Mesh | undefined)[] = [];
  private readonly selectors: { gear: Mesh | Group; shaft: Mesh; counter?: Mesh; top: Mesh; bottom: Mesh;
    pair?: [Mesh, Mesh] }[];
  private spread = 0;
  private inspecting = false;
  private framePending = false;

  constructor(private readonly board: ClockBoard, factory?: FactoryHardware) {
    super();
    const spec = clockProfile(factory);
    this.opaque = paint(false, spec);
    this.glass = paint(true, spec);
    this.seated = paint(false, spec);
    this.userData.shellDiameter = spec.diameter;
    this.name = 'SpeedClock';
    this.scale.setScalar(4.5 * SIZE / (2 * radius));
    this.add(this.rotor);
    const reverse = new Group();
    reverse.rotation.y = Math.PI;
    this.rotor.add(reverse);
    const add = (parent: Group | Mesh, geometry: BufferGeometry, name: string, p?: Vector3,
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

    // Share each of the five different insert patterns across both sides.
    // Only the installed patterns are submitted to the renderer.
    const patterns = new Map<number, BufferGeometry>();
    const layout = (n: number) => {
      const old = patterns.get(n);
      if (old) return old;
      const g = starInserts(n);
      this.molds.add(g);
      patterns.set(n, g);
      return g;
    };
    const perimeter = outlineFor(spec);
    const longLin = spec.style === 'longlin';
    const cover = lens(perimeter, spec.flat), corner = wheel('corner', spec);
    const split = wheel('split', spec, longLin ? dark : undefined);
    const splitBack = longLin ? wheel('split', spec, porcelain) : split;
    const clearDrive = spec.festive || spec.emerald;
    add(this.rotor, standoffs(), 'Clock/posts');
    for (const half of [this.rotor, reverse]) {
      const front = half === this.rotor;
      const face = this.faces[front ? 0 : 1];
      half.add(face);
      const plate = faceplate(front, spec, perimeter);
      add(face, plate.solid, 'Clock/chassis', undefined, 0, 25);
      if (plate.window) add(face, plate.window, 'Clock/window', undefined, 0, 25, true);
      add(face, cover, 'Clock/cover', undefined, 0, 34, true);
      const bolt = fasteners(front, spec);
      for (const [i, p] of screws.entries()) {
        const mesh = add(face, bolt, (front ? 'Clock/screws/' : 'Clock/nuts/') + i, p, 0, 45);
        if (front) this.heads.push(mesh);
      }
      const lightDial = front !== (spec.reverseRing || spec.same);
      add(face, dialSet(lightDial ? porcelain : dark, longLin), 'Clock/dials', undefined, 0, 12, spec.festive);
      const hand = pointer(lightDial ? dark : porcelain, spec.style);
      for (const [j, p] of dials.entries()) {
        const i = j + (front ? 0 : 9);
        this.hands[i] = add(face, hand, 'Clock/hand/' + i, p, 0, longLin ? 12 : 18);
        if (CLOCK_FRONT_CORNER_DIAL.includes(j)) {
          if (front) this.gears[i] = add(half, corner, 'Clock/wheel/' + j, p, 0, 0, clearDrive);
        } else {
          const gear = add(half, front ? split : splitBack, 'Clock/gear/' + i, p, 2.46, 6, clearDrive);
          this.gears[i] = gear;
          if (spec.style === 'estar') {
            const layouts = starLayouts.map(pair => layout(pair[j === 4 ? 0 : 1]));
            const mesh = add(gear, layouts[1], 'Clock/inserts/' + i);
            this.inserts.push({ mesh, layouts });
          }
        }
      }
    }
    const selector = wheel('selector', spec, longLin ? porcelain : undefined), stem = pinShaft(spec);
    const selectorBack = longLin ? wheel('selector', spec, dark) : undefined;
    const counter = longLin ? pinShaft(spec, true) : undefined;
    const top = pushButton(spec.festive ? goldPin : spec.same ? dark : porcelain, spec);
    const bottom = pushButton(spec.festive ? redPin : spec.emerald ? goldPin : spec.same ? porcelain : dark, spec);
    this.selectors = pins.map((p, i) => {
      const name = 'Clock/selector/' + i;
      const gear = selectorBack ? new Group() : add(this.rotor, selector, name, p, 0, 0, clearDrive);
      let pair: [Mesh, Mesh] | undefined;
      if (selectorBack) {
        gear.position.copy(p);
        this.rotor.add(gear);
        pair = [add(gear, selector, name), add(gear, selectorBack, 'Clock/selectorBack/' + i)];
        pair[1].rotation.x = Math.PI;
      }
      return {
        gear, pair,
        shaft: add(this.rotor, stem, 'Clock/shaft/' + i, p, 0, 0, spec.festive),
        counter: counter && add(this.rotor, counter, 'Clock/counter/' + i, p),
        top: add(pair?.[0] ?? this.faces[0], top, 'Clock/pin/' + i, pair ? undefined : p, 0, 0, spec.festive),
        bottom: add(pair?.[1] ?? this.faces[1], bottom, 'Clock/pinBack/' + i,
          pair ? undefined : new Vector3(-p.x, p.y, 0), 0, 0, spec.festive),
      };
    });
    this.configure({ finish: 'uv', spread: 0, factory });
  }

  private inspect(part: SpeedCubeOptions['part']) {
    if (!part && !this.inspecting) return;
    const active = new Set<Mesh>();
    const include = (node?: Mesh | Group) => node?.traverse(child => {
      if (child instanceof Mesh) active.add(child);
    });
    if (part === 'gears') {
      this.gears.forEach(include);
      for (const { gear, shaft, counter, top, bottom } of this.selectors) {
        include(gear);
        include(shaft);
        include(counter);
        active.delete(top);
        active.delete(bottom);
      }
    } else if (part === 'wheel') {
      include(this.gears[CLOCK_FRONT_CORNER_DIAL[0]]);
    } else if (part === 'center') {
      include(this.gears[4]);
      include(this.gears[13]);
    } else if (part === 'pin') {
      const { gear, shaft, counter, top, bottom } = this.selectors[0];
      [gear, shaft, counter, top, bottom].forEach(include);
    }
    this.inspecting = this.framePending = active.size > 0;
    this.rotor.traverse(child => {
      if (!(child instanceof Mesh)) return;
      child.visible = !this.inspecting || active.has(child);
      child.layers.mask = child.visible ? this.layers.mask : 0;
    });
    this.position.set(0, 0, 0);
    this.scale.setScalar(4.5 * SIZE / (2 * radius));
    // Show the travel of the shaft and the two halves of the centre gear.
    this.rotation.y = part === 'pin' ? -1.06 : part === 'center' ? -.64 : 0;
  }

  configure({ finish, spread, factory, part }: SpeedCubeOptions) {
    this.spread = Math.max(0, Math.min(1, spread || 0));
    this.inspect(part);
    const [gloss] = surfaceResponse({ finish, factory });
    this.opaque.uniforms.gloss.value = this.seated.uniforms.gloss.value = gloss;
    // The lens is clear even on clocks with a matte back shell.
    this.glass.uniforms.gloss.value = finish === 'stock' ? .93 : gloss;
    this.seated.uniforms.recessed.value = Math.max(0, 1 - this.spread * 8);
    for (const { mesh, travel, rest } of this.stack) mesh.position.z = rest + travel * this.spread;
    if (factory) this.preview(factory);
    else this.board.dirty = true;
  }

  preview(factory: FactoryHardware) {
    if (this.inserts.length) {
      const index = Math.min(starLayouts.length - 1, Math.max(0, (factory.magnet || 2) - 1));
      const low = Math.floor(index), high = Math.ceil(index);
      const change = Math.sin((index - low) * Math.PI);
      for (const { mesh, layouts } of this.inserts) {
        mesh.geometry = layouts[Math.round(index)];
        // Lift only the changing inserts, clear of the wheel when the
        // case is open. With a closed case respect the lens clearance.
        mesh.position.z = layouts[low] === layouts[high] ? 0 : change * (.06 + 3.8 * this.spread);
      }
    }
    const turns = factory.controls.screw ? factory.screwTurns ?? 0 : 0;
    for (const mesh of this.heads) {
      mesh.rotation.z = -turns * tau;
      mesh.position.z = 45 * this.spread - .36 * turns;
    }
    this.board.dirty = true;
  }

  override updateMatrixWorld(force?: boolean) {
    const state = this.board.state;
    this.rotor.rotation.y = this.inspecting ? 0 : (state.rightSideUp ? 0 : Math.PI) + this.board.flipAngle;
    // The nine opaque dials otherwise hide the centre gear even when the
    // case is fully exploded. First remove the two plate stacks normally,
    // then tilt them aside for inspection. This is a disassembly pose, not
    // a hinge in the manufactured clock. Both halves remain accessible.
    const t = Math.min(1, Math.max(0, (this.spread - .77) / .23));
    const open = this.inspecting ? 0 : t * t * (3 - 2 * t);
    for (let i = 0; i < this.faces.length; i++) {
      const face = this.faces[i];
      const angle = open * 1.83 * (i ? -1 : 1);
      const y = i ? 51 : -51, z = this.spread * 12 + 1.57;
      const c = 1 - Math.cos(angle), s = Math.sin(angle);
      face.rotation.x = angle;
      face.position.set(0, y * c + z * s, z * c - y * s);
    }
    for (const [i, hand] of this.hands.entries()) {
      const d = state.rightSideUp ? i : (i + 9) % 18;
      const angle = -(state.posit[d] + this.board.animOffset(d)) * Math.PI / 6;
      hand.rotation.z = angle;
      const gear = this.gears[i];
      if (gear) gear.rotation.z = angle;
    }
    for (const [i, { gear, pair, shaft, counter, top, bottom }] of this.selectors.entries()) {
      const depth = this.board.pinMask & (1 << i) ? 2.03 : -2.03;
      gear.position.z = shaft.position.z = depth;
      if (counter) {
        shaft.position.z += 3.92 * this.spread;
        counter.position.z = depth - 2.21 * this.spread;
      }
      if (pair) {
        // The two keyed half-gears separate around the central magnets.
        // Keep one angular phase and one pin depth through a y2 flip.
        const offset = .86 + 8.8 * this.spread;
        pair[0].position.z = offset;
        pair[1].position.z = -offset;
      }
      gear.rotation.z = -1.5 * this.hands[CLOCK_FRONT_CORNER_DIAL[i]].rotation.z;
      if (top.material !== this.glass) {
        top.material = depth > 0 ? this.opaque : this.seated;
        bottom.material = depth < 0 ? this.opaque : this.seated;
      }
      if (!pair) {
        top.position.z = depth + 14 * this.spread;
        bottom.position.z = -depth + 14 * this.spread;
      }
    }
    if (this.framePending) {
      frameInspection(this);
      this.framePending = false;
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
