import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const both = [-1, 1] as const;
export const street = .21;
export const pitch = 3.66;
export const rooms = 25.38;
export const terrace = 74.12;
// The clear curtain-wall opening, room and corridor share one grid.
export const riverFront = { x: 30.08, z: -.1, width: 26.56, corner: .68, pitch: 5.2 };
export const guestBay = 1, guestLevel = 5;
export const guest = {
  x: riverFront.x - riverFront.width/2 + riverFront.corner + (guestBay+.5)*riverFront.pitch,
  y: rooms + guestLevel*pitch, z: riverFront.z - .22,
};
export const entrance = { x: 52.13, z: -16.94 };

// The architect's plan looks towards the river. Here +x runs from the
// eastern corner towards Longtan Road, +z out across Zhongshan E 2nd Road.
// Keep the OSM lot as the plinth and use its river edge to orient the hotel.
export function hotel(lots: Lot, material: MaterialFactory) {
  const site = block('The St Regis on the Bund Shanghai', [-649.55, 2626.68], lots, material);
  const { g, outline, finish } = site;
  const plot = outline(520214802);
  const east = plot.reduce((a,b) => a[0] > b[0] ? a : b);
  const i = plot.indexOf(east);
  const before = plot[(i + plot.length - 1) % plot.length], after = plot[(i+1) % plot.length];
  const north = before[1] < after[1] ? before : after;
  const yaw = Math.atan2(north[1] - east[1], north[0] - east[0]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const paving = plot.map<Point>(([x,z]) => [
    (x-east[0])*c + (z-east[1])*s, (z-east[1])*c - (x-east[0])*s,
  ]);

  const m = {
    stone: heritageFinish(finish('split granite', 0xcbbba5,.04,.73,.021), 'granite'),
    bronze: heritageFinish(finish('burnished copper', 0x9c6848,.48,.34,.105), 'bronze'),
    gold: heritageFinish(finish('champagne inlay', 0xd3a66a,.52,.26,.36), 'bronze'),
    frame: finish('ebonised metal', 0x282329,.36,.34,.107),
    spandrel: finish('smoked glass', 0x3a4757,.42,.184,.034),
    bay: curtain(finish('hotel curtains', 0x45586b,.42,.21,.057), 'room'),
    public: curtain(finish('function rooms', 0x556575,.41,.21,.031), 'guestbay'),
    clear: regentGlass(finish('clear panes', 0xbbd0d1,.21,.14,.001)),
    vent: exteriorFinish(finish('plant screens', 0x4e4d48,.36,.56,.038), 'louvre'),
    trace: finish('fascia lighting', 0xffdeb5,.16,.33,1.97),
    sign: finish('channel letters', 0xfffbef,.1,.32,3.22),
    paving: exteriorFinish(finish('forecourt', 0x968a81,.038,.72,.09), 'court'),
    leaf: bedding(finish('clipped foliage', 0x546139,.008,.87,.101)),
    walnut: heritageFinish(finish('walnut', 0x715040,.062,.49,.241), 'wood'),
    deck: heritageFinish(finish('timber planks', 0xa17b60,.053,.55,.152), 'deck'),
    noir: heritageFinish(finish('polished basalt', 0x393130,.18,.218,.22), 'granite'),
    pearl: regentFinish(finish('ivory marble', 0xeadcc8,.035,.324,.42), 'calacatta'),
    jade: regentFinish(finish('celadon', 0x849484,.031,.291,.35), 'jade'),
    silk: regentFinish(finish('silk upholstery', 0xe5cdb2,.012,.762,.41), 'linen'),
    linen: regentFinish(finish('sateen', 0xfffdfa,.01,.85,.437), 'bed'),
    rug: regentFinish(finish('tufted carpet', 0xb8ada6,.01,.88,.35), 'rings'),
    blue: regentFinish(finish('cobalt velvet', 0x295477,.01,.749,.37), 'velvet'),
    blush: regentFinish(finish('magnolia silk', 0xe1a6b8,.02,.68,.43), 'linen'),
    red: finish('vermilion lacquer', 0xc73834,.047,.39,.57),
    indigo: finish('indigo enamel', 0x18294e,.086,.364,.48),
    lamp: regentFinish(finish('opal shades', 0xffdda2,.055,.37,.93), 'shade'),
    frost: regentFinish(finish('fluted crystal', 0xc1d4d3,.14,.263,.484), 'frost'),
    silver: finish('silvering', 0xc4c5c7,.745,.162,.198),
  };

  // One frame for each elevation, with nested frames for the furniture.
  // Bake the yaw into the vertices so the city still owns a translation only.
  let frame: Face = localFace(0,0,0);
  let yOffset = 0, angle = 0;
  function at(x: number, y: number, z: number, turn: number, build: () => void) {
    const parent = frame, base = yOffset, heading = angle;
    const origin = parent(x,y,z);
    angle += turn;
    yOffset += y;
    frame = localFace(origin[0], origin[2], angle);
    build();
    frame = parent;
    yOffset = base;
    angle = heading;
  }
  const point = (x: number, y: number, z: number) => frame(x, y + yOffset, z);
  type Mat = THREE.Material;
  function add(mat: Mat, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    if (angle) geo.rotateY(-angle);
    g.add(geo, mat, point(x,y,z));
  }
  function box(mat: Mat, x: number, y: number, z: number,
    w: number, h: number, d: number, r = 0) {
    add(mat, r ? new RoundedBoxGeometry(w,h,d,1,r) : new THREE.BoxGeometry(w,h,d), x,y,z);
  }
  function pane(mat: Mat, x: number, y: number, z: number, width: number, height: number,
    u = 0, v = 0, du = 1, dv = 1) {
    const geo = new THREE.PlaneGeometry(width, height);
    const uv = geo.getAttribute('uv');
    for (let i=0; i<uv.count; ++i) uv.setXY(i, u+uv.getX(i)*du, v+uv.getY(i)*dv);
    add(mat, geo, x,y,z);
  }
  function rod(mat: Mat, a: Vec3, b: Vec3, w: number, d = w) {
    g.beam(point(...a),point(...b),w,mat,d);
  }
  function disc(mat: Mat, x: number, y: number, z: number, r: number, h: number,
    base = r, depth = 1, sides = 16) {
    add(mat, new THREE.CylinderGeometry(r,base,h,sides).scale(1,1,depth), x,y,z);
  }
  function petal(mat: Mat, x: number, y: number, z: number, a: number, b: number, d: number,
    roll = 0, turn = 0, tip = 0) {
    add(mat, new THREE.OctahedronGeometry(1).scale(a,b,d).rotateX(tip).rotateZ(roll).rotateY(turn), x,y,z);
  }
  function relief(mat: Mat, path: Plan, z: number) {
    const shape = new THREE.Shape(path.map(([u,v])=>new THREE.Vector2(u,v)));
    add(mat, new THREE.ShapeGeometry(shape), 0,0,z);
  }
  function rim(mat: Mat, x: number, y: number, z: number, w: number, h: number, strip: number, d: number) {
    for (const side of both) {
      box(mat, x+side*w/2,y,z, strip,h+strip,d);
      box(mat, x,y+side*h/2,z, w-strip-.001,strip,d);
    }
  }
  function border(mat: Mat, x: number, y: number, z: number, w: number, d: number, strip: number, h: number) {
    for (const side of both) {
      box(mat, x+side*w/2,y,z, strip,h,d+strip);
      box(mat, x,y,z+side*d/2, w-strip-.001,h,strip);
    }
  }

  const finishGroup = () => {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const geo = mesh.geometry;
      const key = mesh.material.userData.spaceShaderKey;
      // The shared interior shader reads visibility and warm bounce from UV.
      // Keep the lighting local to the room, independent of the world azimuth.
      if (key?.startsWith('bund-regent-') && mesh.material !== m.clear) {
        const { position:p, normal:n, uv } = geo.attributes;
        for (let i=0; i<p.count; ++i) {
          const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
          const floor = y > 70 ? terrace : y > 38 ? guest.y : street;
          const contact = Math.min(1,Math.abs(y-floor)*3);
          const edge = Math.max(0, n.getY(i));
          const ambient = .85 + .13*edge - .22*(1-contact)*(1-edge);
          const lamp = floor === street ? Math.abs(Math.abs(z-entrance.z)-4.6)
            : floor === guest.y ? Math.abs(x-guest.x+2.14) : Math.abs(z+28.2);
          uv.setXY(i,ambient, .052+.069*edge+.159/(1+lamp*lamp));
        }
      }
      geo.rotateY(-yaw).translate(east[0],0,east[1]);
    }
    return result;
  };
  return { g, m, paving, at, add, box, pane, rod, disc, petal, relief, rim, border, finishGroup };
}

export type Hotel = ReturnType<typeof hotel>;
