import * as THREE from 'three';
import { block, localFace, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallAngle, receptionFinish } from './space-bund-reception-finish';
import { halls, level } from './space-bund-reception-kit';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';

export const room = {
  // Building 1, behind the welcome hall. The north core occupies
  // v = -39.366 ... -14.358 and has a 16.2055 m soffit in world space.
  u: halls[0].u, v: -26.862, floor: level + .018, w: 34.9, d: 20.7, h: 11.7,
  aisle: 4.75, second: 7.14, head: -7.39, door: 2.32, lobby: 12.315,
} as const;
const quay = localFace(-1026.15, 823.5, hallAngle);
const [east,, south] = quay(room.u, 0, room.v);
const c = Math.cos(hallAngle), s = Math.sin(hallAngle);

export function audienceRoom(lots: Lot, material: MaterialFactory) {
  const site = block('Grand Halls audience room', [east, south], lots, material);
  const floor = room.floor - site.g.group.position.y;
  const k = studio(site);
  const colour = (role: Parameters<typeof regentFinish>[1], name: string, rgb: number,
    illumination = .37, roughness = .68, metal = 0) =>
    regentFinish(site.finish(name, rgb, metal, roughness, illumination), role);
  const m = {
    carpet: colour('rings', 'Crimson wool', 0xbf3033, .38, .95),
    stone: receptionFinish(site.finish('Pale stone', 0xd6c4ae, .025, .64, .24), 'wall'),
    walnut: colour('walnut', 'Rosewood', 0x643832, .31, .4),
    timber: colour('walnut', 'Smoked elm', 0x49322a, .29, .43),
    ceiling: colour('solid', 'Pearl lacquer', 0xb49078, .37, .53),
    edge: colour('metal', 'Bronzed reveal', 0x745038, .38, .4, .41),
    gold: k.m.gold, socket: k.m.smoke, shade: k.m.glow, lamp: k.m.wick,
    tweed: colour('cloth', 'Woven ivory', 0xeedec7, .43, .84),
    piping: colour('linen', 'Sand welt', 0xcfb79d, .33, .83),
    tea: k.m.satin, leaf: k.m.leaf, shoot: k.m.olive,
    flame: colour('velvet', 'Heliconia', 0xf4662f, .53),
    cobalt: colour('linen', 'Marine violet', 0x41628b, .53),
    ocean: colour('linen', 'Tidal blue', 0x4e90b6, .57),
    sky: colour('linen', 'Sea mist', 0x93c2d3, .56),
    cloud: colour('linen', 'Dawn cloud', 0xc6b8bf, .54),
    apricot: colour('linen', 'Apricot dawn', 0xffb48b, .61),
    ember: colour('linen', 'Coral dawn', 0xf48572, .56),
  };
  // A single lengthwise member is sufficient for a trim, even on the
  // 35 m cornice. Reserve the denser grids for lit walls and the carpet.
  function bar(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number,
    pitch = 0, roll = 0) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    if (pitch) geometry.rotateX(pitch);
    if (roll) geometry.rotateZ(roll);
    k.add(mat, geometry, x, y, z);
  }
  function dot(mat: THREE.Material, x: number, y: number, z: number, r: number, sides = 8) {
    k.add(mat, new THREE.CircleGeometry(r, sides).rotateX(Math.PI / 2), x, y, z);
  }
  // Restrained analytic contact shading. The Regent shader reads the first
  // UV channel as visibility and the second as local reflected light. Work
  // in chair / wall coordinates so that later orientation changes are safe.
  function finish() {
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      const mat = mesh.material;
      if (mat === m.stone || mat === m.shade || mat === m.lamp) continue;
      const {position: p, normal: n, uv} = mesh.geometry.attributes;
      for (let i = 0; i < p.count; i++) {
        const signed = c * p.getX(i) + s * p.getZ(i), x = Math.abs(signed);
        const z = c * p.getZ(i) - s * p.getX(i);
        const y = p.getY(i) - floor;
        const corner = Math.max(0, Math.min(room.w / 2 - x, room.d / 2 - Math.abs(z)));
        const up = n.getY(i);
        let ao = uv.getX(i), fill = Math.max(0, .095 + .061 * up);
        if (mat === m.carpet) {
          const under = Math.min(Math.abs(x - room.aisle), Math.abs(x - room.second));
          const row = Math.max(0, Math.abs(z) - 6.61);
          const chair = Math.max(0, x - 1.42);
          const poles = Math.min(.92, Math.hypot(x - 11.04, z + 9.02));
          const d2 = Math.min(under * under + row * row, (z - room.head) ** 2 + chair * chair, poles * poles * 3);
          ao *= (1 - .59 * Math.exp(-d2 * 3.42)) * (1 - .31 * Math.exp(-corner * 3.7));
          fill += .083 * Math.exp(-.011 * (x * x + z * z));
        } else if (z < -9.95 && x < 9.39 && y > .71 && y < 10.14) {
          // The picture receives a soft wash from its own cornice.
          const dawn = Math.exp(-.028 * (signed + 3.91) ** 2 - .18 * (y - 4.12) ** 2);
          ao *= .937 + .057 * Math.sin(4.38 * signed + 6.9 * y);
          fill += .237 + .255 * dawn + .092 * Math.exp(-.72 * (10.12 - y));
        } else {
          if (y < 1.3) ao *= .73 + .27 * Math.min(1, Math.max(0, y) * 2.9);
          if (up < -.55) ao *= y > 8 ? .96 : .72;
          if (y > 9) fill += .13 * Math.exp(-.55 * Math.max(0, Math.abs(z) - 5.15));
          if (corner < 1.23) fill += .135 * Math.pow(Math.max(0, y / room.h), 3);
        }
        uv.setXY(i, Math.max(.12, Math.min(1, ao)), Math.min(.8, fill));
      }
    }
    return group;
  }
  return { ...k, m, bar, dot, finish, floor, angle: hallAngle };
}
export type HallKit = ReturnType<typeof audienceRoom>;
