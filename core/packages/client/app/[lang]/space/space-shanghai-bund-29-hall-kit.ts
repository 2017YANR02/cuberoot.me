import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { block, Face } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { bankKit, pair, seq } from './space-bund-indochine-kit';
import { indochineFinish } from './space-bund-indochine-finish';

// Absolute heights in the bank frame. The existing paving and marble
// floor meet the two bronze leaves at the east edge of the OSM footprint.
export const marble = .34;
export const axis = -16.537;
export const columns = [axis + 7.317, axis, axis - 7.317];
export const glazing = [-8.34, -5, -1.667, 1.667, 5, 8.34];

export function hallKit(site: ReturnType<typeof block>, font: Font) {
  const k = bankKit(site, font);
  const { finish } = site;
  const m = {
    ...k.m,
    mahogany: indochineFinish(finish('Dark teak casing', 0x422922, .075, .366, .098), 'teak'),
    sapwood: indochineFinish(finish('Cut teak mouldings', 0x87614b, .073, .411, .068), 'teak'),
    umber: indochineFinish(finish('Dark parquet', 0x634332, .072, .392, .066), 'teak'),
    flutes: indochineFinish(finish('Pressed plaster', 0xf2ddbc, .027, .73, .088), 'plaster'),
    pale: indochineFinish(finish('Ivory enamel', 0xebdbbb, .058, .298, .086), 'plaster'),
    brass: indochineFinish(finish('Patinated brass', 0xb08555, .636, .298, .099), 'bronze'),
    bronze: indochineFinish(finish('Dark bronze cage', 0x43342d, .53, .33, .089), 'bronze'),
    lowIron: regentGlass(finish('Windows and teller lights', 0x9dbaca, .156, .145, .002)),
    green: finish('Palm green', 0x355735, .022, .616, .205),
    jade: finish('Dracaena highlights', 0x66864b, .031, .44, .211),
    leather: finish('Espresso hide', 0x302625, .061, .465, .245),
    cord: finish('Oxblood silk', 0xaf2326, .055, .47, .386),
    marble: indochineFinish(finish('Veined curb', 0x68615b, .15, .289, .164), 'shaft'),
    ink: finish('Graphite worktops', 0x302e2b, .188, .248, .151),
    opal: finish('Lit ivory shades', 0xffe6b5, .096, .306, 1.08),
    creamPaper: finish('Warm paper', 0xf1dead, .024, .766, .278),
  };
  m.green.side = m.jade.side = THREE.DoubleSide;

  // Thin recessed rectangles, held by a bevel in the surrounding timber.
  // The timber itself is the backing. No floating, coplanar decal faces.
  function field(f: Face, x: number, y: number, z: number, w: number, h: number,
    rail: number, rise: number, mat: THREE.Material = m.teak) {
    const inside = [w / 2 - rail, h / 2 - rail], outside = [w / 2, h / 2];
    const ring = ([u,v]: number[], d: number) => [
      [x - u, y - v, d], [x + u, y - v, d], [x + u, y + v, d], [x - u, y + v, d],
    ];
    const points = [
      ...ring(outside,z-.003), ...ring([outside[0]-.23*rail,outside[1]-.23*rail],z+rise),
      ...ring(inside,z+.002),
    ];
    const indices: number[] = [];
    for (const j of [0,4]) for (const i of seq(4)) {
      const a=j+i,b=j+(i+1)%4;
      indices.push(a,b,a+4,b,b+4,a+4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(([a,b])=>[a,b]),2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    k.place(f,geo,[0,0,0],mat);
  }
  const cushion = (f: Face, x: number, y: number, z: number, w: number, h: number,
    d: number, r: number, mat: THREE.Material = m.leather, tilt = 0) =>
    k.place(f, new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt), [x,y,z], mat);
  // Small paired spirals on the jambs and pilasters are in the plane of
  // the face. The capitals terminate inside a moulded abacus.
  function volutes(f: Face, x: number, y: number, z: number, gap: number, r: number,
    mat: THREE.Material, highlight: THREE.Material) {
    for (const s of pair) {
      const u=x+s*gap;
      k.place(f,new THREE.CylinderGeometry(r,r,.061,10).rotateX(Math.PI/2),[u,y,z],mat);
      const path=seq(14).map(i=>{
        const a=i*Math.PI*2.65/13,radius=r*(.941-.826*i/13);
        return new THREE.Vector3(u+s*radius*Math.sin(a),y+radius*Math.cos(a),z+.034+.011*i/13);
      });
      k.place(f,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),13,r*.119,4),[0,0,0],highlight);
    }
  }
  return { ...k, m, field, cushion, volutes };
}

export type HallKit = ReturnType<typeof hallKit>;
