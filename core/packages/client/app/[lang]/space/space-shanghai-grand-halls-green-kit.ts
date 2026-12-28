import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { block, localFace, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallAngle } from './space-bund-reception-finish';
import { halls } from './space-bund-reception-kit';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';

// Meeting Hall, Building 1, 2F. The long axis runs parallel to the quay.
// Door on the left in the room photograph faces the banquet-room corridor.
export const green = {
  u: halls[0].u, v: -29, floor: 19.43, width: 15.2, length: 23.5, height: 4.5,
  door: -6.65, opening: 3.182, opposite: -12.15, hall: 8.28, aisle: 3.42, pitch: 1.664,
} as const;
const quay = localFace(-1026.15, 823.5, hallAngle);
const [cx,, cz] = quay(green.u, 0, green.v);
const bearing = hallAngle - Math.PI / 2;
const c = Math.cos(bearing), s = Math.sin(bearing);
type Mat = THREE.Material;

export function greenStudio(lots: Lot, material: MaterialFactory) {
  const site = block('Grand Halls upper meeting room', [cx, cz], lots, material);
  // Use the shared 4.38 m high hall shader band. The extra upper 12 cm
  // are occupied by the recessed luminous panels and their rails.
  const floor = 5.1;
  site.g.group.position.y = green.floor - floor;
  const k = studio(site);
  const surface = (name: string, role: Parameters<typeof regentFinish>[1], colour: number,
    light = .4, roughness = .64, metalness = 0) =>
    regentFinish(site.finish(name, colour, metalness, roughness, light), role);
  const m = {
    pile: surface('Celadon wool', 'cloth', 0x90a084, .375, .94),
    reed: surface('Reed wool', 'cloth', 0x7f967d, .37, .95),
    dew: surface('Dew wool', 'cloth', 0xa1af96, .389, .95),
    bud: surface('Budding leaf', 'cloth', 0xb8bfa6, .4, .94),
    jade: surface('Green silk', 'linen', 0x637f68, .354, .78),
    blue: surface('Mineral blue', 'linen', 0x658e90, .48),
    ink: surface('Pine ink', 'linen', 0x354942, .43),
    bark: surface('Burnt ochre', 'linen', 0xab7545, .48),
    parchment: surface('Drawing paper', 'linen', 0xe3d6b9, .54),
    stone: surface('Honed apricot stone', 'calacatta', 0xd9d1bd, .4, .39),
    silk: surface('Raw silk panels', 'linen', 0xe6dbbf, .434),
    linen: surface('Ivory basketweave', 'cloth', 0xf3e5ca, .467, .83),
    seam: surface('Ecru welt', 'linen', 0xd6c5aa, .418),
    elm: surface('Natural elm', 'walnut', 0xb7815b, .422, .41),
    teak: surface('Polished teak', 'walnut', 0x864f34, .363, .326),
    wall: surface('Figured walnut', 'walnut', 0x614033, .32, .386),
    frame: surface('Ebony', 'walnut', 0x3f3026, .31, .39),
    matte: surface('Charcoal ceiling', 'solid', 0x645c4c, .293, .51, .145),
    antique: surface('Bronze sections', 'metal', 0x857157, .36, .39, .51),
    brass: k.m.gold, black: k.m.smoke,
    opal: surface('Silk light panels', 'shade', 0xfff1d8, .762, .43),
    wick: k.m.wick,
    way: surface('Exit marker', 'shade', 0x4acc9b, .711, .355),
  };
  // Accumulate flat sections before adding to the shared studio. The canopy,
  // inlaid carpet and painted landscape have many more facets than solids.
  function sheets() {
    const byMaterial = new Map<Mat, number[]>();
    function tri(mat: Mat, a: Vec3, b: Vec3, c: Vec3) {
      let xyz = byMaterial.get(mat);
      if (!xyz) { xyz = []; byMaterial.set(mat, xyz); }
      xyz.push(...a, ...b, ...c);
    }
    function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      tri(mat, a, b, c); tri(mat, c, d, a);
    }
    function apply() {
      for (const [mat, xyz] of byMaterial) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(xyz.length / 3 * 2), 2));
        g.computeVertexNormals();
        k.add(mat, g);
      }
      byMaterial.clear();
    }
    return {tri, quad, apply};
  }
  function solid(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number) {
    k.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
  }
  function lens(mat: Mat, x: number, y: number, z: number, r: number, edges = 12) {
    k.add(mat, new THREE.CircleGeometry(r, edges).rotateX(Math.PI / 2), x, y, z);
  }
  function finish() {
    const room = site.group();
    for (const child of room.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const material = child.material;
      if (material === m.opal || material === m.wick || material === m.way) continue;
      const {position: p, normal: n, uv} = child.geometry.attributes;
      for (let i = 0; i < p.count; ++i) {
        const u = c * p.getX(i) + s * p.getZ(i), v = c * p.getZ(i) - s * p.getX(i);
        const x = Math.abs(u), y = p.getY(i) - floor, z = Math.abs(v);
        let coverage = uv.getX(i), bounce = .136 + .074 * n.getY(i);
        if (y < .012 && n.getY(i) > .96) {
          // Furniture shadow follows the centre lines of the two long rows.
          const clamped = Math.max(0, z - 9.57);
          const d = (x - green.aisle) ** 2 + clamped * clamped;
          const margin = Math.max(0, Math.min(green.length * .5 - z, green.width * .5 - x));
          coverage *= (.957 - .481 * Math.exp(-d * 2.94)) * (u < -7.61 ? .985 : 1 - .226 * Math.exp(-margin * 3));
          coverage *= .96 + .039 * Math.sin(9.738 * u + Math.cos(8.128 * v)) * Math.sin(4.761 * v);
        } else if (v < -11.49 && x < 4.26 && y > .37 && y < 4.08) {
          bounce += .256 + .081 * Math.sin(6.891 * u + 11.71 * y);
          coverage *= .953 + .047 * Math.cos(7.33 * u - 4.7 * y);
        } else {
          coverage *= .777 + .223 * Math.min(1, Math.max(y * 3.99, 0));
          if (n.getY(i) < -.7) coverage *= y < 2 ? .66 : .991;
          const nearLamp = (x - 7.28) ** 2 + (v + 3.624) ** 2;
          bounce += .301 * Math.exp(-nearLamp * .94) + .1 * Math.max(0, y - 3.14);
        }
        uv.setXY(i, Math.max(.117, Math.min(1, coverage)), Math.min(.742, bounce));
      }
    }
    return room;
  }
  return { ...k, m, floor, bearing, sheets, solid, lens, finish };
}
export type MeetingKit = ReturnType<typeof greenStudio>;
