import { BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, type Mesh } from 'three';
import { bay, belt, estate, lower, middle, pair, pitch, sides, type Estate } from './space-bund-waitanyuan-kit';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Waitanyuan One. Compare the two sides of the main building in
// https://touch.travel.qunar.com/comment/10157744830 and
// https://touch.travel.qunar.com/comment/10157311550
// The loose fittings are estimated against the sills and table positions
// in space-bund-waitanyuan-front.ts and space-bund-waitanyuan.ts.
const east = -4.51, loggia = east - 1.91, entrance = -49.14 - 1.024;

function flowerBoxes(h: Estate, petals: number[]) {
  const { plane, box, ellipsoid, m } = h;
  // Hang below the cap of the existing balustrade. Only the rear bracket
  // returns over the rail, keeping the shutters and balcony doors clear.
  function trough(f: Face, x: number, balcony = false) {
    const cap = balcony ? belt + .144 + .973 : belt + .156 + .796;
    const edge = (balcony ? -.253 : .081) + .317 / 2;
    const width = balcony ? 1.92 : 1.48;
    const z = edge + .15;
    box(f, x, cap - .158, z, width, .186, .247, m.pots);
    box(f, x, cap - .061, z, width + .034, .032, .268, m.pots);
    for (const side of pair) {
      const u = x + side * width * .34;
      box(f, u, cap - .122, edge + .018, .046, .289, .034, m.pots);
      box(f, u, cap - .262, z - .016, .045, .029, .266, m.pots);
      box(f, u, cap + .009, edge - .067, .047, .031, .185, m.pots);
    }

    // Tilt each five-lobed cup towards the garden as well as the sky.
    const count = balcony ? 9 : 7;
    for (let i = 0; i < count; i++) {
      const u = x + width * ((i + .5) / count - .5);
      const angle = u * 10.7 + x * .96;
      const y = cap + .018 * Math.sin(angle);
      ellipsoid(f, u, y, z, .163, .108, .156, m.hedge, 0);
      for (const s of pair) {
        // Seat the cup inside the faceted foliage so there is no air gap.
        const a = u + .051 * s, b = y + (s > 0 ? .068 : .019);
        const d = z + (s > 0 ? .049 : .105);
        const r = .071 + .012 * Math.sin(angle * s);
        const centre = f(a, b, d);
        const rim = (j: number) => {
          const t = angle + j * Math.PI / 5, radius = j % 2 ? .62 * r : r;
          const v = Math.sin(t) * radius;
          return f(a + Math.cos(t) * radius, b + .8 * v + .014, d - .6 * v + .02);
        };
        for (let j = 0; j < 10; j++) petals.push(...centre, ...rim(j), ...rim(j + 1));
      }
    }
  }

  const garden = plane(middle, loggia), west = plane(middle, entrance, Math.PI);
  for (let j = -2; j <= 2; j++) {
    trough(garden, j * pitch);
    trough(west, j * pitch, true);
  }
  const wings = plane(middle, east);
  for (const side of pair) {
    for (let j = 0; j < 4; j++) trough(wings, side * (sides + (j + .5) * bay));
  }
}

// White parasols on the lawn side. The outer pair have about 13 cm
// clearance to the nearest heater shade at this estimated 1.27 m radius.
function terraceShades(h: Estate) {
  const { g, m, plane, rod } = h;
  const deck = lower + .059, reach = 1.27;
  m.sash.side = DoubleSide;
  for (const x of [-5.46, -1.93, 1.93, 5.46]) {
    const f = plane(middle + x, loggia + 3.69);
    // The existing table pedestal supports the mast through the tabletop.
    rod(f, [0, deck + .78, 0], [0, deck + 2.863, 0], .053, m.pots, true);
    const fabric = (top: number, bottom: number, y: number, height: number) => {
      const sheet = new CylinderGeometry(top, bottom, height, 8, 1, true).toNonIndexed();
      sheet.computeVertexNormals();
      g.add(sheet, m.sash, f(0, deck + y, 0));
    };
    fabric(.179, reach, 2.425, .49);
    fabric(reach, reach, 2.14, .08);
    fabric(.024, .311, 2.724, .158);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4, u = Math.sin(a), v = Math.cos(a);
      rod(f, [0, deck + 2.732, 0], [u * reach, deck + 2.162, v * reach], .023, m.pots);
      rod(f, [0, deck + 2.063, 0], [.697 * u, deck + 2.419, .697 * v], .018, m.pots);
    }
  }
}

export const britishConsulateCraft: ShanghaiSite = {
  key: 'britishConsulateCraft', ways: [], requires: [160152535],
  build(lots, material) {
    const h = estate(lots, material);
    h.m.pots.name = 'Former British Consulate planters and umbrella frames';
    h.m.hedge.name = 'Former British Consulate window foliage';
    h.m.sash.name = 'Former British Consulate parasol canvas';
    const petals: number[] = [];
    flowerBoxes(h, petals);
    const blooms = new BufferGeometry();
    blooms.setAttribute('position', new Float32BufferAttribute(petals, 3));
    blooms.setAttribute('uv', new Float32BufferAttribute(new Float32Array(petals.length / 3 * 2), 2));
    blooms.computeVertexNormals();
    const rose = material(0xe85480, .018, .79, .09);
    rose.name = 'Former British Consulate pink flowers';
    rose.side = DoubleSide;
    h.g.add(blooms, rose);
    terraceShades(h);
    const group = h.group();
    group.name = 'Former British Consulate window boxes and terrace shades';
    // Independent authored sites carry only the anchor. Bake the estate's
    // orientation into the merged positions and normals for Blender.
    for (const mesh of group.children as Mesh[]) mesh.geometry.applyQuaternion(group.quaternion);
    group.rotation.set(0, 0, 0);
    return group;
  },
};
