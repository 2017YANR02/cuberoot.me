import * as THREE from 'three';
import { mesh, type ShipKit, type XYZ } from './kit';
import { hullX, type HullKind } from './hull-lines';
import { vesselSpecs } from './specs';

// Painted strokes, projected onto the actual shell. Read toward the bow on
// the starboard side and toward the stern on the port side. Positions are
// illustrative, not surveyed marks or a claim about a classification society.
const glyphs: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
  '5': 'afgcd', '6': 'afgcde', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd',
  M: 'febchi', S: 'afgcd', T: 'aj', F: 'afge', W: 'febckl',
};
const strokes: Record<string, [number, number, number, number]> = {
  a: [0, 1, .62, 1], b: [.62, 1, .62, .5], c: [.62, .5, .62, 0], d: [.62, 0, 0, 0],
  e: [0, 0, 0, .5], f: [0, .5, 0, 1], g: [0, .5, .62, .5],
  h: [0, 1, .31, .45], i: [.31, .45, .62, 1], j: [.31, 1, .31, 0],
  k: [0, 0, .31, .44], l: [.31, .44, .62, 0],
};

export function markings(kit: ShipKit, group: THREE.Group, kind: HullKind, side: number) {
  const star = kind === 'star', white: number[] = [], ink: number[] = [];
  const draft = vesselSpecs[kind].draft;
  const point = (u: number, y: number): XYZ => {
    const z = -side * u;
    return [side * (hullX(kind, z, y) + (star ? .018 : .027)), y, z];
  };
  function stroke(a: number, b: number, c: number, d: number, w: number) {
    const len = Math.hypot(c - a, d - b);
    const x = (b - d) * w / (2 * len), h = (c - a) * w / (2 * len);
    const p = point(a - x, b - h), q = point(c - x, d - h);
    const r = point(c + x, d + h), s = point(a + x, b + h);
    const paint = star && (b + d) / 2 > .17 ? ink : white;
    paint.push(...p, ...q, ...r, ...p, ...r, ...s);
  }
  function stencil(text: string, u: number, y: number, size: number) {
    for (const char of text) {
      for (const key of glyphs[char]) {
        const [x, a, z, b] = strokes[key];
        stroke(u + x * size, y + a * size, u + z * size, y + b * size, .148 * size);
      }
      u += .91 * size;
    }
  }
  for (const z of star ? [-16.93, 17.92] : [-98.16, .04, 94.33]) {
    const u = -side * z;
    for (let i = star ? 4 : 50; i <= (star ? 30 : 158); i += 2) {
      const y = i / 10 - draft;
      if (star && ((z > 0 && y < -.8) || (z > 0 && Math.abs(y - 1.06) < .15))) continue;
      const text = i % 10 ? String(i % 10) : String(i / 10) + 'M';
      stencil(text, u, y, .1);
      stroke(u - .11, y, u - .03, y, .017);
    }
  }
  if (!star) {
    // The contemporary account reports 13.6 m at full load. Keep that
    // line at the same keel-relative height if the display draft changes.
    // https://news.sina.com.cn/money/9907/070846.html
    const y = 13.6 - draft, u = -2.27;
    for (let i = 0; i < 28; i++) {
      const a = i * Math.PI / 14, b = (i + 1) * Math.PI / 14;
      stroke(u + .24 * Math.cos(a), y + .24 * Math.sin(a),
        u + .24 * Math.cos(b), y + .24 * Math.sin(b), .041);
    }
    stroke(u - .396, y, u + .396, y, .042);
    stroke(u + .74, y - .29, u + .74, y + .57, .044);
    for (const [i, label] of ['W', 'S', 'T', 'F'].entries()) {
      const h = y + (i - 1) * .284;
      const step = i === 3 ? -1 : 1;
      stroke(u + .74, h, u + .74 + step * .39, h, .044);
      stencil(label, u + (step > 0 ? 1.186 : .187), h - .08, .156);
    }
    stroke(u - .265, 9.03, u + .265, 9.03, .052);
  }
  for (const data of [white, ink]) {
    if (!data.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
    geo.computeVertexNormals();
    mesh(group, kit.paint(data === ink ? 0x263847 : 0xf1efe6, .63, .07), geo);
  }
}
