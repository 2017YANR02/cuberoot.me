import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import ring from './space-shanghai-ring-plan.json';

export const deck = 6.75;
export const rad = Math.PI / 180;
export const polar = (angle: number, r: number): Point => [r * Math.cos(angle * rad), r * Math.sin(angle * rad)];
export const radialFront = (angle: number, r: number, outward: boolean) =>
  localFace(...polar(angle, r), angle * rad + (outward ? -1 : 1) * Math.PI / 2);

// Batch thin surfaces such as tread grooves and printed lettering before
// passing them to CityGeometry. Each vertex keeps its own face normal.
class Sheets {
  private layers = new Map<THREE.Material, { xyz: number[]; uv: number[] }>();

  triangle(m: THREE.Material, a: Vec3, b: Vec3, c: Vec3) {
    let layer = this.layers.get(m);
    if (!layer) {
      layer = { xyz: [], uv: [] };
      this.layers.set(m, layer);
    }
    layer.xyz.push(...a, ...b, ...c);
    layer.uv.push(0, 0, 1, 0, 1, 1);
  }

  quad(m: THREE.Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    this.triangle(m, a, b, c);
    this.triangle(m, c, d, a);
  }

  rectangle(m: THREE.Material, face: Face, x: number, y: number, w: number, h: number, d: number) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
    this.quad(m, face(l,b,d), face(r,b,d), face(r,t,d), face(l,t,d));
  }

  // The sign sheet is already backed by its metal blade. Flat print avoids
  // bevels narrower than a pixel on the bilingual secondary line.
  print(m: THREE.Material, face: Face, font: Font, text: string, at: Vec3, width: number, height: number) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), height < .076 ? 1 : 2);
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!, p = geo.attributes.position, idx = geo.index!;
    const sx = width / (max.x - min.x), sy = height / (max.y - min.y);
    const pt = (i: number) => {
      const j = idx.getX(i);
      return face(at[0] + sx * (p.getX(j) - (min.x + max.x) * .5),
        at[1] + sy * (p.getY(j) - (min.y + max.y) * .5), at[2]);
    };
    for (let i = 0; i < idx.count; i += 3) {
      const a = pt(i), b = pt(i + 1), c = pt(i + 2);
      const ab = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const ac = new THREE.Vector3(...c).sub(new THREE.Vector3(...a));
      if (ab.cross(ac).lengthSq() > 1e-16) this.triangle(m,a,b,c);
    }
    geo.dispose();
  }

  finish(g: CityGeometry) {
    for (const [m,{xyz,uv}] of this.layers) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
    this.layers.clear();
  }
}

export function promenade(lots: Lot, material: MaterialFactory, font: Font,
  name = 'Pearl Walk', anchor: Point = [ring.anchor[0],ring.anchor[1]]) {
  const site = block(name,anchor,lots,material);
  const surface = civicFinishes(site.finish);
  const steel = surface('satin-stainless'), shell = surface('pale-metal');
  const dark = surface('charcoal'), rubber = surface('black-rubber');
  const stone = surface('fine-grey-pavers'), glass = surface('glass-clear');
  const amber = surface('signal-button'), ivory = surface('off-white-paint');
  const red = surface('red-canvas'), navy = surface('dark-navy-metal');
  const led = surface('warm-linear'), silver = surface('silver-grey-metal');
  const blue = surface('white-on-blue'), green = surface('line-2-green');
  const print = site.finish('porcelain ink',0xf1f2ed,.08,.61,.33);
  const lamp = site.finish('frosted lens',0xfff5dc,.11,.41,1.52);
  const tread = site.finish('grooved alloy',0x555c5d,.54,.51,.046);
  return { ...site, font, surface, skin:new Sheets(), steel, shell, dark, rubber, stone, glass, amber,
    ivory, red, navy, led, silver, blue, green, print, lamp, tread };
}

export type Promenade = ReturnType<typeof promenade>;
