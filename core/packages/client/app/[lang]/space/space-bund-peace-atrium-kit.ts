import * as THREE from 'three';
import { type Face, type Point, block, localFace, onFace, panel } from './space-shanghai-block';
import type { Source } from './space-bund-regent-interiors-light';
import { bakePeaceInterior, peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { peaceChandelier } from './space-bund-peace-arcade-lamp';
import { peaceAtriumFinish, peaceRoomLighting, type AtriumRole } from './space-bund-peace-atrium-finish';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export const ground = .045;
export const turn = Math.PI / 4;
export const bevel = Math.tan(turn / 2);
export const both = [-1, 1];
export const room = localFace(0, 0, 0);

// The eight inward normals point from each panel to the centre of the hall.
// The south opening meets the coffered gallery at z=8, in the same frame.
export function sector(i: number, r = 8) {
  return localFace(r * Math.sin(i * turn), -r * Math.cos(i * turn), i * turn);
}
export function ringPoint(i: number, r: number, y: number, t = 0): Vec3 {
  const s = Math.sin(turn * i), c = Math.cos(turn * i);
  return [r * (s + c * t * bevel), y, r * (-c + s * t * bevel)];
}
export function atriumKit({g, group, finish}: ReturnType<typeof block>) {
  g.group.position.y = 0;
  const material = (role: PeaceInteriorRole, name: string, color: number, metal = .04, rough = .54) =>
    peaceInteriorFinish(finish(name, color, metal, rough, .001), role);
  const detail = (role: AtriumRole, name: string, color: number, metal = .03, rough = .45) =>
    peaceAtriumFinish(finish(name, color, metal, rough, .001), role);
  const m = {
    plaster: material('plaster', 'Plaster cornices', 0xf3e4c9),
    rose: material('plaster', 'Rose scagliola', 0xc49d7d),
    stone: material('marble', 'Cream pilasters', 0xe0cfac, .063, .39),
    grey: material('marble', 'Verde bands', 0x858374, .09, .36),
    floor: material('floor', 'Italian marble floor', 0xe1d7c5, .065, .315),
    jasper: material('floor', 'Jasper inlays', 0xb7956e, .052, .324),
    border: material('floor', 'Dark inlays', 0x38251c, .052, .324),
    nero: material('nero', 'Black marble socle', 0x241e1b, .116, .245),
    walnut: material('walnut', 'Walnut doors', 0x5e3825, .08, .33),
    bronze: material('brass', 'Bronze ribs', 0x715135, .54, .361),
    brass: material('brass', 'Gold leaf', 0xe4b368, .57, .27),
    iron: material('paper', 'Pierced iron', 0x312720, .206, .42),
    opal: material('opal', 'Alabaster shades', 0xffcf78, .081, .31),
    wick: material('wick', 'Cove lights', 0xffdcad, .019, .26),
    goldGlass: detail('window', 'Amber transoms', 0xe9ac32),
    dome: detail('skylight', 'Opalescent roof', 0xffebbc, .1, .212),
    mosaic: detail('mosaic', 'Tesserae', 0xd2b79a),
    moulding: detail('frieze', 'Rosette frieze', 0xcfaf83),
    silver: detail('foil', 'Impressions of the Bund', 0xb3a696, .48, .327),
    crystal: detail('glass', 'Lost wax liuli', 0xeaf2ff, .11, .107),
    foliage: detail('leaf', 'Fern and salal', 0x435c26),
    blossom: detail('petal', 'Hydrangeas', 0xcf457f),
    gallery: detail('print', 'Photogravures', 0x8b7557),
    runner: detail('wool', 'Woven runners', 0x88283d),
    onyx: detail('onyx', 'Veined alabaster', 0xffc96b),
    roof: finish('Lightwell curbs', 0x898681, .147, .735, .041),
  };
  for (const mat of [m.iron, m.crystal, m.foliage, m.blossom, m.dome]) mat.side = THREE.DoubleSide;
  const sources: Source[] = [];
  const light = ([x,y,z]: Vec3, power: number) => sources.push({x,y,z,power});
  const box = (f: Face, mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number) =>
    panel(g, f, [w,h,d], [x,y,z], mat);
  const drum = (mat: Mat, pos: Vec3, r: number, h: number, top = r, n = 16, heading = 0) =>
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,false,heading), mat, pos);
  const ball = (mat: Mat, pos: Vec3, x: number, y = x, z = x, n = 10) =>
    g.add(new THREE.SphereGeometry(1,n,Math.max(4,Math.floor(n/2))).scale(x,y,z), mat, pos);
  const plane = (f: Face, mat: Mat, x: number, y: number, z: number, w: number, h: number, step = 1.34) =>
    onFace(g, f, new THREE.PlaneGeometry(w,h,Math.ceil(w/step),Math.ceil(h/step)).translate(x,y,z), mat);
  const pendant = (x: number, y: number, z: number, scale: number, drop: number) => {
    peaceChandelier(g, [x,y,z], m, scale, drop);
    light([x,y-drop+.16*scale,z], .88*scale);
  };

  // Most of the carved work consists of patches on different planes. Accumulate
  // them before handing them to CityGeometry to avoid a geometry per feather.
  const layers = new Map<Mat, {p: number[]; uv: number[]}>();
  function tri(mat: Mat, a: Vec3, b: Vec3, c: Vec3, u: Point, v: Point, w: Point) {
    let layer = layers.get(mat);
    if (!layer) {
      layer = { p: [], uv: [] };
      layers.set(mat, layer);
    }
    layer.p.push(...a, ...b, ...c);
    layer.uv.push(...u, ...v, ...w);
  }
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3, u = 1, v = 1, x = 0, y = 0) {
    tri(mat, a, b, d, [x,y], [x+u,y], [x,y+v]);
    tri(mat, b, c, d, [x+u,y], [x+u,y+v], [x,y+v]);
  }
  function stripe(f: Face, mat: Mat, x: number, y: number, z: number, w: number, h: number,
      count = 1, row = 0, vertical = false) {
    const a = f(x-w/2,y-h/2,z), b = f(x+w/2,y-h/2,z);
    const c = f(x+w/2,y+h/2,z), d = f(x-w/2,y+h/2,z);
    if (vertical) quad(mat,b,c,d,a,count,1,0,row);
    else quad(mat,a,b,c,d,count,1,0,row);
  }
  function finishGroup() {
    for (const [mat, layer] of layers) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(layer.p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(layer.uv, 2));
      geo.computeVertexNormals();
      g.add(geo, mat);
    }
    layers.clear();
    const result = group();
    bakePeaceInterior(result, sources);
    for (const floor of [m.floor,m.jasper,m.border]) peaceRoomLighting(floor,'polish');
    for (const stone of [m.stone,m.grey]) peaceRoomLighting(stone,'stone');
    for (const plaster of [m.plaster,m.rose]) peaceRoomLighting(plaster,'plaster');
    return result;
  }
  return {g, m, light, box, drum, ball, plane, pendant, tri, quad, stripe, finishGroup};
}

export type AtriumKit = ReturnType<typeof atriumKit>;
