import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  ImageLoader,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shell } from '../../../packages/client/lib/rootbeast3d/b2.ts';
import { tiles } from '../../../packages/client/lib/rootbeast3d/tiles.ts';
import {
  ball,
  box,
  group,
  mesh,
  ring,
  sharedShapes,
  star,
  tube,
} from '../../../packages/client/lib/rootbeast3d/kit.ts';
import { gestures } from '../../../packages/client/lib/rootbeast3d/gestures.ts';
import { markShapes, paint, Rig } from '../../../packages/client/lib/rootbeast3d/rig.ts';
import coat from '../../../packages/client/public/deskpet/rootbeast/coat.png';
import clawd from '../../../packages/client/public/deskpet/clawd-static-base.svg';
import { radioLevels, type WorkerLook } from './appearance.ts';
import { companyHeights } from './company-geometry.ts';

// Decode the same B2 atlas as the gallery. esbuild embeds the PNG in the 3D chunk.
export const coatReady =
  typeof document === 'undefined'
    ? Promise.resolve()
    : new ImageLoader().loadAsync(coat).then((image) => {
        paint.colorSpace = SRGBColorSpace;
        paint.anisotropy = 4;
        paint.image = image;
        paint.needsUpdate = true;
      });

const shared = new Set<BufferGeometry>([shell, tiles, ...markShapes, ...sharedShapes]);
let beasts = 0;
const seat = companyHeights.seat;
const perch = seat + 0.344;
const ink = 0x232940,
  cream = 0xfff4d2,
  gold = 0xffc139;
const sides = [-1, 1] as const;

// Keep each rigid accessory in one draw, leaving joints and facial surfaces free.
function solid(parent: Group, build: (parts: Group) => void) {
  const parts = new Group();
  build(parts);
  parts.updateMatrixWorld();
  const pieces: BufferGeometry[] = [];
  parts.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.applyMatrix4(part.matrixWorld);
    geometry.deleteAttribute('uv');
    const { r, g, b } = part.material.color;
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = r;
      colors[i + 1] = g;
      colors[i + 2] = b;
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    pieces.push(geometry);
  });
  const result = new Mesh(mergeGeometries(pieces), new MeshStandardMaterial({ vertexColors: true, roughness: 0.69 }));
  parent.add(result);
  return result;
}

// The office chair stays at its measured height. A fabric-covered riser rests
// inside the two armrests and puts short-legged staff above the desktop.
function booster(parent: Group, look: WorkerLook) {
  const [accent, seam, edge] = look.colors.accent;
  solid(parent, (p) => {
    box(p, ink, 0, seat + 0.035, 0, 0.367, 0.078, 0.291, 0.022);
    box(p, seam, 0, seat + 0.17, 0, 0.38, 0.235, 0.293, 0.035);
    box(p, accent, 0, seat + 0.174, 0, 0.385, 0.172, 0.297, 0.038);
    box(p, edge, 0, perch - 0.03, -0.008, 0.414, 0.06, 0.378, 0.026);
    box(p, accent, 0, perch - 0.03, -0.008, 0.418, 0.009, 0.382, 0.004);
    for (const s of sides) {
      box(p, ink, s * 0.195, seat + 0.17, 0, 0.013, 0.232, 0.039, 0.005);
      box(p, cream, s * 0.201, seat + 0.151, 0, 0.012, 0.045, 0.049, 0.004);
      box(p, seam, s * 0.206, seat + 0.153, 0, 0.006, 0.019, 0.031, 0.002);
    }
  });
  const shade = new PlaneGeometry(0.395, 0.338, 28, 24);
  const vertices = shade.getAttribute('position'),
    colors: number[] = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i);
    const belly = 0.5 * Math.max(0, 1 - (x / 0.192) ** 2 - (y / 0.168) ** 2) ** 1.3;
    const foot = (u: number, v: number) => Math.max(0, 1 - ((Math.abs(x) - u) ** 2 + (y - v) ** 2) / 0.0023);
    const contact =
      look.kind === 'rootbeast' ? foot(0.07, 0.137) + foot(0.11, -0.083) : foot(0.112, 0.058) + foot(0.056, -0.07);
    colors.push(0.017, 0.021, 0.047, Math.min(0.83, belly + 0.48 * contact));
  }
  shade.setAttribute('color', new Float32BufferAttribute(colors, 4));
  const shadow = new Mesh(shade, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  shadow.position.y = perch + 0.0006;
  shadow.rotation.x = -Math.PI / 2;
  parent.add(shadow);
}

function outfit(r: Rig, look: WorkerLook) {
  const [accent, dark, light] = look.colors.accent;
  if (look.style === 'rootphones') {
    solid(r.body, (p) => {
      tube(
        p,
        ink,
        [
          [-1.13, 0.05, -0.1],
          [-1.04, 0.58, -0.1],
          [-0.68, 0.85, -0.1],
          [0, 0.94, -0.1],
          [0.68, 0.85, -0.1],
          [1.04, 0.58, -0.1],
          [1.13, 0.05, -0.1],
        ],
        0.068
      );
      tube(
        p,
        accent,
        [
          [-1.12, 0.32, -0.056],
          [-0.99, 0.684, -0.056],
          [-0.62, 0.886, -0.056],
          [0, 0.964, -0.056],
          [0.62, 0.886, -0.056],
          [0.99, 0.684, -0.056],
          [1.12, 0.32, -0.056],
        ],
        0.034
      );
      for (const s of sides) {
        const cup = group(p, s * 1.105, 0.02, -0.1);
        cup.rotation.y = (s * Math.PI) / 2;
        ball(cup, ink, 0, 0, 0, 0.327, 0.399, 0.15);
        ball(cup, accent, 0, 0, 0.126, 0.28, 0.33, 0.104);
        ring(cup, dark, 0, 0, 0.213, 0.15, 0.021);
        star(cup, cream, 0, 0, 0.226, 0.113);
      }
      tube(
        p,
        ink,
        [
          [1.16, -0.16, 0.04],
          [1.174, -0.26, 0.547],
          [0.96, -0.42, 0.881],
          [0.465, -0.472, 1.033],
        ],
        0.032
      );
      ball(p, ink, 0.417, -0.472, 1.038, 0.129, 0.073, 0.076);
    });
  } else if (look.style === 'rootCourier') {
    solid(r.body, (p) => {
      // The strap crosses the shoulder behind the T, clear of the face and tail.
      tube(
        p,
        dark,
        [
          [-1.111, -0.1, -0.21],
          [-1.04, 0.52, -0.28],
          [-0.71, 0.84, -0.32],
          [-0.23, 0.936, -0.33],
          [0.37, 0.908, -0.32],
          [0.84, 0.76, -0.26],
          [1.11, 0.12, -0.2],
        ],
        0.057
      );
      const bag = group(p, 1.166, -0.104, 0.08);
      bag.rotation.y = 1.15;
      box(bag, dark, 0, -0.031, 0, 1.027, 0.793, 0.207, 0.105);
      box(bag, accent, 0, 0, 0.086, 1.018, 0.759, 0.159, 0.079);
      box(bag, cream, 0, 0.095, 0.175, 0.696, 0.425, 0.036, 0.018);
      tube(
        bag,
        accent,
        [
          [-0.31, 0.265, 0.201],
          [0, 0.06, 0.201],
          [0.31, 0.265, 0.201],
        ],
        0.021
      );
      box(bag, light, 0, -0.274, 0.175, 0.197, 0.243, 0.067, 0.032);
      ball(bag, gold, 0, -0.237, 0.205, 0.054);
    });
  } else if (look.style === 'rootBarista') {
    solid(r.body, (p) => {
      const cup = group(p, -0.43, 0.88, -0.03);
      cup.rotation.z = 0.11;
      cup.rotation.x = 0.09;
      const porcelain = 0xfffbec;
      // A saucer, a tapered cup with a gilt rim and a small heart in the foam.
      ball(cup, cream, 0, 0, 0, 0.488, 0.058, 0.488);
      ring(cup, gold, 0, 0.025, 0, 0.447, 0.018).rotation.x = Math.PI / 2;
      ring(cup, porcelain, -0.355, 0.266, 0, 0.128, 0.047);
      mesh(cup, new CylinderGeometry(0.348, 0.235, 0.393, 24), porcelain, 0, 0.236, 0);
      ring(cup, gold, 0, 0.4, 0, 0.344, 0.019).rotation.x = Math.PI / 2;
      ring(cup, porcelain, 0, 0.434, 0, 0.333, 0.02).rotation.x = Math.PI / 2;
      mesh(cup, new CylinderGeometry(0.319, 0.317, 0.01, 24), 0x9f5129, 0, 0.435, 0);
      ball(cup, 0xc47c43, 0, 0.441, 0, 0.25, 0.006, 0.25);
      for (const s of sides) {
        ball(cup, cream, s * 0.062, 0.447, -0.02, 0.092, 0.007, 0.158).rotation.y = -s * 0.63;
      }
      tube(
        cup,
        cream,
        [
          [0, 0.45, 0],
          [0, 0.45, 0.17],
        ],
        0.014
      );
    });
  } else if (look.style === 'rootRacer') {
    solid(r.body, (p) => {
      const flag = group(p, -1.053, 0.02, -0.18);
      flag.rotation.z = 0.142;
      box(flag, ink, 0, 0.53, 0, 0.06, 1.57, 0.06, 0.02);
      ball(flag, gold, 0, 1.32, 0, 0.073);
      const squares = group(flag, 0, 1.165, 0);
      squares.rotation.y = -0.21;
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 3; y++)
          box(squares, (x + y) % 2 ? ink : 0xffffff, (x + 0.5) * 0.18, -0.18 * y, 0, 0.18, 0.18, 0.054, 0);
      const scarf = group(p, 0.91, -0.46, -0.41);
      scarf.rotation.z = -0.36;
      scarf.rotation.y = 0.95;
      box(scarf, accent, 0.394, 0, 0, 0.854, 0.245, 0.097, 0.043);
      box(scarf, cream, 0.634, 0, 0, 0.083, 0.249, 0.105, 0.032);
      ball(scarf, accent, 0, 0, 0, 0.21, 0.158, 0.174);
      tube(
        p,
        accent,
        [
          [-1.02, -0.38, -0.5],
          [-0.8, -0.49, -0.84],
          [0, -0.52, -1.04],
          [0.73, -0.5, -0.86],
          [0.98, -0.43, -0.4],
        ],
        0.095
      );
    });
  } else if (look.style === 'rootOrbit') {
    solid(r.body, (p) => {
      for (const s of sides) {
        const pod = group(p, s * 1.132, 0.095, -0.207);
        pod.rotation.z = -s * 0.11;
        box(pod, dark, 0, 0, 0, 0.384, 0.986, 0.714, 0.185);
        box(pod, accent, s * 0.081, 0.041, 0.021, 0.339, 0.916, 0.689, 0.169);
        box(pod, gold, s * 0.04, -0.14, 0.011, 0.432, 0.127, 0.748, 0.06);
        box(pod, light, s * 0.04, -0.422, 0, 0.331, 0.184, 0.517, 0.074);
        star(pod, gold, s * 0.261, 0.162, 0.054, 0.143).rotation.y = (s * Math.PI) / 2;
        ball(pod, 0x6be7f6, 0.045 * s, -0.54, 0, 0.124, 0.157, 0.169);
      }
      tube(
        p,
        accent,
        [
          [-1.109, 0.245, -0.236],
          [-1.02, 0.785, -0.181],
          [-0.83, 1.143, -0.095],
        ],
        0.042
      );
      star(p, gold, -0.813, 1.195, -0.096, 0.254);
    });
  }
}

function beast(parent: Group, look: WorkerLook) {
  const r = new Rig();
  const idle = gestures('idle', r)!;
  beasts++;
  parent.add(r.stage);
  r.stage.scale.setScalar(0.152);
  outfit(r, look);
  return (time: number, active: boolean) => {
    const t = (time % 5.4) / 5.4;
    r.reset(t);
    idle(t);
    r.actor.rotation.y = 0;
    r.left.rotation.y = r.right.rotation.y = 0;
    // The gallery lenses are curved meshes. Only refit them when the eyes
    // actually move a visible distance at workstation scale.
    r.lookX = Math.round(r.lookX * 8) / 8;
    r.lookY = Math.round(r.lookY * 8) / 8;
    if (active) {
      const beat = Math.sin(time * 7.8);
      r.left.position.y += 0.095 * Math.max(0, beat);
      r.right.position.y += 0.095 * Math.max(0, -beat);
      r.body.rotation.x += 0.037 * Math.sin(time * 4.3);
      r.blush = Math.max(0.62, r.blush);
      r.smile = 1.25;
    }
    r.finish();
  };
}

// Dimensions are in SVG pixels. The original orthographic outline determines
// the torso, four feet, arm pivots, eyes and floor. Add depth along Z only.
function readSprite() {
  const doc = new DOMParser().parseFromString(clawd, 'image/svg+xml');
  const width = Number(doc.documentElement.getAttribute('viewBox')!.split(' ')[2]);
  const floor = Number(doc.getElementById('ground-shadow')!.getAttribute('y'));
  function rectangle(id: string) {
    const item = doc.getElementById(id)!;
    const value = (key: string) => Number(item.getAttribute(key));
    const w = value('width'),
      h = value('height');
    return { x: value('x') + (w - width) / 2, y: floor - value('y') - h / 2, w, h };
  }
  return {
    torso: rectangle('torso'),
    feet: ['outer-left-leg', 'inner-left-leg', 'inner-right-leg', 'outer-right-leg'].map(rectangle),
    arms: ['left-arm', 'right-arm'].map(rectangle),
    eyes: ['left-eye', 'right-eye'].map(rectangle),
    iris: doc.getElementById('eyes-color-group')!.getAttribute('fill')!,
  };
}
let sprite: ReturnType<typeof readSprite> | undefined;

function hat(parts: Group, look: WorkerLook) {
  const [accent, shade, sun] = look.colors.accent;
  switch (look.style) {
    case 'clawdRadio': {
      box(parts, shade, 0, 9.4, 0, 12.47, 1.37, 2.64, 0.18);
      box(parts, accent, 0, 10.32, 0, 9.65, 2.78, 3.17, 0.2);
      for (const [i, h] of radioLevels.entries()) {
        const color = h === 3 ? 0xff715f : h === 2 ? gold : 0x76eeb5;
        for (const s of sides) box(parts, color, (i - 3) * 1.1, 9.49 + h * 0.29, s * 1.615, 0.81, h * 0.58, 0.1, 0);
        box(parts, color, (i - 3) * 1.1, 11.74, 0, 0.81, 0.1, h * 0.68, 0);
      }
      for (const s of sides) {
        box(parts, shade, 6 * s, 8.41, 0, 1.25, 2.47, 2.5, 0.18);
        box(parts, accent, 6.08 * s, 7.49, 0, 1.92, 2.93, 4.04, 0.26);
        box(parts, gold, 6.48 * s, 7.49, 0, 0.52, 3.07, 4.18, 0.17);
      }
      tube(
        parts,
        shade,
        [
          [6.4, 6.97, 2],
          [6, 4.6, 3.83],
          [4.68, 3.59, 4.03],
          [2.2, 3.57, 4.03],
        ],
        0.235
      );
      box(parts, ink, 2.05, 3.58, 4.02, 1.83, 1.23, 1.12, 0.23);
      box(parts, 0xff715f, 1.91, 3.68, 4.59, 0.54, 0.54, 0.13, 0.02);
      break;
    }
    case 'clawdRoyal': {
      box(parts, shade, 0, 9, 0, 9.32, 0.53, 6.96, 0.13);
      box(parts, accent, 0, 9.67, 0, 9.51, 1.06, 6.99, 0.16);
      box(parts, 0xa13958, 0, 10.48, 0, 8.27, 1.54, 5.8, 0.16);
      box(parts, gold, 0, 10.24, 0, 9.66, 0.53, 7.08, 0.12);
      for (const s of sides) {
        for (const x of [-3.88, 0, 3.88]) {
          const h = x === 0 ? 3.29 : 2.23;
          box(parts, sun, x, 10 + h / 2, 2.82 * s, 1.03, h, 1.04, 0.05);
          box(parts, gold, x, 10 + h, 2.82 * s, 1.75, 0.83, 1.46, 0.05);
          box(parts, cream, x, 10.09 + h, 3.55 * s, 0.59, 0.53, 0.1, 0);
          box(
            parts,
            x === 0 ? 0x20d2eb : cream,
            0.74 * x,
            9.87,
            3.55 * s,
            x === 0 ? 1.21 : 0.56,
            x === 0 ? 1.21 : 0.56,
            0.41,
            0.07
          ).rotation.z = Math.PI / 4;
        }
      }
      break;
    }
    case 'clawdBuilder':
      box(parts, shade, 0, 8.89, 0.35, 12.47, 0.65, 9.44, 0.15);
      box(parts, accent, 0, 9.14, 0.39, 12.65, 0.64, 9.69, 0.13);
      box(parts, accent, 0, 9.84, -0.11, 10.56, 1.21, 7.39, 0.19);
      box(parts, accent, 0, 10.68, -0.11, 8.88, 0.92, 6.34, 0.21);
      box(parts, sun, 0, 11.27, -0.07, 1.67, 0.82, 6.47, 0.14);
      box(parts, gold, 0, 10.84, 3.18, 1.69, 1.5, 0.39, 0.14);
      box(parts, shade, 0, 9.82, 3.74, 2.47, 1.23, 0.43, 0.15);
      box(parts, cream, 0, 9.82, 3.95, 1.93, 0.79, 0.21, 0.09);
      for (const s of sides) {
        box(parts, sun, 4.46 * s, 10.32, 0, 0.28, 0.35, 5.84, 0.12);
        box(parts, shade, 5.28 * s, 9.89, 0, 0.23, 0.36, 3.33, 0.09);
      }
      break;
    case 'clawdDive':
      box(parts, ink, 0, 6.11, 0, 11.37, 1.02, 7.42, 0.12);
      box(parts, accent, 0, 6.08, 3.89, 1.72, 0.76, 0.77, 0.2);
      for (const s of sides) {
        box(parts, shade, 3 * s, 6, 3.74, 4.97, 4.13, 0.85, 0.38);
        box(parts, accent, 3 * s, 6, 4.08, 4.67, 3.89, 0.67, 0.32);
        box(parts, 0x85dfe8, 3 * s, 6, 4.38, 3.76, 3.08, 0.28, 0.14);
        box(parts, 0xf8fcff, 3 * s - 1.18, 6.91, 4.53, 0.41, 0.73, 0.11, 0.04);
      }
      tube(
        parts,
        shade,
        [
          [4.45, 4.86, 3.93],
          [5.83, 5.14, 3.17],
          [6.06, 7.5, 0.62],
          [6.06, 9.58, 0.62],
          [6.06, 11.42, 0.62],
        ],
        0.48
      );
      tube(
        parts,
        gold,
        [
          [6.06, 10.22, 0.62],
          [6.06, 11.62, 0.62],
        ],
        0.54
      );
      box(parts, 0xfd7747, 6.06, 11.59, 0.62, 1.42, 0.81, 1.42, 0.12);
      break;
    case 'clawdGarden':
      box(parts, shade, 0, 8.94, 0, 13.74, 0.58, 9.78, 0.14);
      box(parts, sun, 0, 9.04, 0, 14.08, 0.38, 10.09, 0.15);
      box(parts, accent, 0, 9.32, 0, 12.31, 0.41, 9.04, 0.15);
      box(parts, 0x32866c, 0, 9.97, 0, 9.53, 0.94, 7.49, 0.19);
      box(parts, accent, 0, 10.68, 0, 9.08, 0.93, 7.12, 0.16);
      box(parts, sun, 0, 11.19, 0, 7.85, 0.49, 6.09, 0.16);
      for (const s of sides) {
        box(parts, s === -1 ? 0x76c949 : 0x359861, 2.63 + s * 0.71, 11.05, 3.88, 2.22, 1.05, 0.53, 0.18).rotation.z =
          s * 0.71;
      }
      box(parts, 0xffe080, 2.68, 10.19, 3.86, 1, 1, 0.76, 0.12);
      break;
  }
}

function crab(parent: Group, look: WorkerLook) {
  const { torso, eyes, arms, feet, iris } = (sprite ??= readSprite());
  const scale = 0.028;
  const actor = group(parent);
  actor.scale.setScalar(scale);
  const body = group(actor);
  solid(actor, (p) => {
    for (const leg of feet) {
      box(p, look.cloth, leg.x, leg.y, Math.abs(leg.x) > 3 ? 2.29 : -2.29, leg.w, leg.h + 0.27, 1.49, 0.075);
    }
  });
  solid(body, (p) => {
    box(p, look.cloth, torso.x, torso.y, 0, torso.w, torso.h, 7.19, 0.107);
    hat(p, look);
  });
  const lids = group(body, 0, eyes[0]!.y);
  solid(lids, (p) => {
    for (const eye of eyes) {
      box(p, iris, eye.x, 0, look.style === 'clawdDive' ? 4.57 : 3.64, eye.w, eye.h, 0.15, 0.053);
    }
  });
  const pincers = arms.map(({ x, y, w, h }) => {
    const sign = Math.sign(x);
    const pivot = group(body, x - (sign * w) / 2, y, 0.61);
    box(pivot, look.cloth, (sign * w) / 2, 0, 0, w + 0.21, h, 2.45, 0.085);
    return pivot;
  });
  return (time: number, active: boolean) => {
    const sway = Math.sin(time * 2.17);
    body.position.y = 0.062 * sway;
    body.rotation.y = 0.069 * Math.sin(time * 1.19);
    body.rotation.x = active ? -0.05 + 0.026 * Math.sin(time * 4.1) : 0.009 * sway;
    lids.scale.y = Math.min(1, 0.1 + 12 * Math.abs(Math.cos(time * 0.86)));
    for (const [i, arm] of pincers.entries()) {
      const s = sides[i]!;
      const tap = active ? Math.max(0, s * Math.sin(time * 8.1)) : 0;
      arm.rotation.z = s * (0.07 * sway + 0.32 * tap);
      arm.rotation.y = -s * (0.098 + 0.37 * tap);
    }
  };
}

export function createPet(look: WorkerLook, deskIndex?: number) {
  const object = new Group();
  booster(object, look);
  const occupant = group(object, 0, perch, 0.006);
  occupant.rotation.y = Math.PI - (deskIndex === 0 ? 0.12 : 0);
  const isBeast = look.kind === 'rootbeast';
  const pose = isBeast ? beast(occupant, look) : crab(occupant, look);
  const offset = isBeast ? 3.51 + (look.index - 24) * 0.061 : (look.index * 1.773) % 5.4;
  function tick(seconds: number, active: boolean) {
    pose(seconds + offset, active);
  }
  tick(0, false);
  let released = false;
  return {
    object,
    tick,
    dispose() {
      if (released) return;
      released = true;
      object.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        if (!shared.has(node.geometry)) node.geometry.dispose();
        node.material.dispose();
      });
      if (isBeast && --beasts === 0) {
        for (const geometry of shared) geometry.dispose();
        paint.dispose();
      }
    },
  };
}
