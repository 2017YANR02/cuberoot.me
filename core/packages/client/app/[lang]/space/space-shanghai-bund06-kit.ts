import * as THREE from 'three';
import { type Point, type Plan, type block } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Vec3 } from './space-state';

// Dimensions are metres in the existing commercialDetail elevation frame.
// X increases towards Bund 5, Z inland. Y is measured from the new walking
// surface, after correcting the original roof's 0.94 vertical scale.
export const deckY = 13.426;
export const centreZ = 8.1;
export const floorBand = .18;
export const gableX = 32.17732120609166 / 2 - .058 + .111 / 2;
export const gableFoot = 14.101 * .94 - deckY;
export const cut = 17.176 * .94 - deckY;
export const jamb = .971;
export const doors = 2.046;
export const sides = [-1, 1] as const;
export const pi = Math.PI;
type Material = THREE.Material;

export function terraceTools(site: ReturnType<typeof block>) {
  const k = studio(site);
  const { m, add } = k;
  // Distinguish the outdoor shell seats from the glazed tableware. The
  // linen and leather pick up the same baked falloff as the interior wood.
  m.plaster = regentFinish(site.finish('White lime', 0xf5eee2, .02, .81, .27), 'solid');
  m.silk = regentFinish(site.finish('Ivory chairs', 0xf4f1e9, .04, .42, .29), 'solid');
  m.ochre = regentFinish(site.finish('Cognac leather', 0xa85f3b, .035, .47, .38), 'cloth');
  m.petal = regentFinish(site.finish('Red napkins', 0xba2434, .015, .79, .41), 'linen');
  m.olive = regentFinish(site.finish('Sage leaves', 0x77934f, .008, .72, .23), 'solid');
  m.leaf = regentFinish(site.finish('Dark leaves', 0x28543d, .015, .65, .19), 'solid');
  m.leaf.side = m.olive.side = THREE.DoubleSide;
  m.tea = regentFinish(site.finish('Olive bottle glass', 0x2c4734, .25, .15, .18), 'solid');
  m.glow = regentFinish(site.finish('Amber opal', 0xffdfa3, .021, .37, .75), 'shade');
  m.glow.side = THREE.DoubleSide;
  m.petal.side = THREE.DoubleSide;
  const decking = heritageFinish(site.finish('Oiled boards', 0xa4744e, .013, .66, .095), 'deck');
  const slate = heritageFinish(site.finish('Slate returns', 0x44494b, .16, .7, .018), 'slate');
  // Thin structural strips and exact contact points should not be subdivided
  // at room scale. Use the studio's denser boxes only for lit wall surfaces.
  function solid(mat: Material, x: number, y: number, z: number,
    w: number, h: number, d: number, tilt = 0, roll = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    add(mat, geo, x, y, z);
  }
  function end(mat: Material, x: number, d: number, section: Plan) {
    const shape = new THREE.Shape(section.map(([z, y]) => new THREE.Vector2(z, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    add(mat, geo.translate(0, 0, -d / 2).rotateY(-pi / 2), x);
  }
  // A folded, two-sided blade. The tip drops under its own weight and the
  // ridge receives a sharper highlight than either side.
  function herb(x: number, y: number, z: number, size: number, count: number, seed: number) {
    for (const side of [0, 1]) {
      const pos: number[] = [], uv: number[] = [], index: number[] = [];
      for (let i = side; i < count; i += 2) {
        const a = seed + 2.399963 * i, s = Math.sin(a), c = Math.cos(a);
        const factor = .54 + .45 * Math.sqrt((i + .55) / count);
        const stem = size * (.09 + .056 * Math.sin(i * 5.7));
        const bend = size * factor, height = size * (1.34 - .86 * factor + .095 * Math.cos(a * 4.8));
        const w = size * (.094 + .024 * Math.sin(i * 4.19));
        const base = pos.length / 3;
        for (const t of [0, .43, .78, 1]) {
          for (const q of [-1, 0, 1]) {
            const reach = stem + bend * t;
            const across = q * w * (.075 + Math.sin(pi * t));
            pos.push(c * reach - s * across, height * t * (2.33 - 1.33 * t) - Math.abs(across) * .39,
              s * reach + c * across);
            uv.push((1 + q) / 2, t);
          }
        }
        for (let u = 0; u < 3; ++u) for (let v = 0; v < 2; ++v) {
          const b = base + u * 3 + v;
          index.push(b, b + 1, b + 3, b + 3, b + 1, b + 4);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(index);
      geo.computeVertexNormals();
      add(side ? m.leaf : m.olive, geo, x, y, z);
    }
  }
  function pot(x: number, z: number, r: number, h: number, seed: number) {
    const rim: Point[] = [[r * .7, .002], [r * .72, h * .032], [r * .96, h * .86],
      [r, h * .89], [r, h], [r * .913, h], [r * .91, h * .88]];
    k.turn(m.plaster, x, 0, z, rim, 1, 16);
    k.disc(m.wenge, x, h * .902, z, r * .924, h * .046, r * .924, 1, 16);
    herb(x, h * .91, z, r * 1.52, 21, seed);
  }
  function lamp(x: number, y: number, z: number) {
    k.disc(m.bronze, x, y + .012, z, .066, .024, .066, 1, 10);
    k.turn(m.glass, x, y, z, [[.059, .021], [.066, .112], [.064, .133]], 1, 14);
    k.disc(m.glow, x, y + .051, z, .041, .061, .041, 1, 12);
    k.ball(m.wick, x, y + .097, z, .0085, .021, .0085, 6, .14, .081);
  }
  function panelPath(a: Point, b: Point, y: number, width: number, h: number, mat: Material) {
    k.span(a, b, w => solid(mat, 0, y, 0, w, h, width));
  }
  function plane(mat: Material, position: Vec3, width: number, height: number, turn: number) {
    add(mat, new THREE.PlaneGeometry(width, height).rotateY(turn), ...position);
  }
  return { ...k, ...furniture(k), decking, slate, solid, end, herb, pot, lamp, panelPath, plane };
}

export type Terrace = ReturnType<typeof terraceTools>;
