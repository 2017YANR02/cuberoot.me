import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three';
import { block, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Wall baskets, with a second row of trailing plants above the shop.
// https://www.shobserver.com/sgh/detail?id=1742078
// https://shanghaistorymap.com/places/yuanmingyuan-apartments/
function planting() {
  const xyz: number[] = [], rgb: number[] = [];
  const foliage = [0x31583e, 0x5f772f, 0x618743, 0x92a356, 0x416746].map(n => new Color(n));
  const flowers = [0x9b81d4, 0xee9b9e, 0xfdd04b, 0xd95379, 0xa78cdf, 0xf6e3d3].map(n => new Color(n));
  const cane = new Color(0x98643d), rim = new Color(0x493129), pollen = new Color(0xffcb67);
  function tri(a: Vec3, b: Vec3, c: Vec3, tint: Color, shade = 1, centre = tint) {
    xyz.push(...a, ...b, ...c);
    rgb.push(centre.r * shade, centre.g * shade, centre.b * shade, tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
  }
  function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, tint: Color) {
    tri(a, b, c, tint);
    tri(c, d, a, tint);
  }

  // A ridged blade can face the street or hang below the edge of a box.
  function blade(f: Face, root: Vec3, x: number, y: number, z: number, dx: number, dy: number, tint: Color) {
    const u = x + .43 * dx, v = y + .53 * dy;
    const tip = f(x + dx, y + dy, z + .046);
    const fold = f(u, v, z + .082), left = f(u - .135 * dy, v + .135 * dx, z + .037);
    const right = f(u + .135 * dy, v - .135 * dx, z + .047);
    tri(root, left, fold, tint, .29);
    tri(root, fold, right, tint, .36);
    tri(tip, fold, left, tint, .86);
    tri(tip, right, fold, tint);
  }

  function spray(f: Face, x: number, y: number, z: number, size: number, seed: number, trailing: boolean) {
    const phase = seed * 2.391;
    const root = f(x, y, z);
    const crown = f(x, y + .55 * size, z + .05);
    const edge = (a: number) => f(x + size * .78 * Math.sin(a), y + .22 * size, z + .48 * size * Math.cos(a));
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = i * 2.399 + phase, b = 2 * Math.PI / count;
      const tint = foliage[(i + seed) % foliage.length];
      const l = edge(i * b), r = edge((i + 1) * b);
      tri(root, l, r, tint, .3);
      tri(crown, r, l, tint, .85);
      const droop = trailing && i === 4;
      const dx = size * Math.sin(a) * (droop ? .41 : 1.14);
      const dy = size * (droop ? -.93 + .237 * Math.sin(a) : .36 + (trailing ? 1.04 : .653) * Math.cos(a));
      blade(f, root, x, y, z + .121, dx, dy, tint);
    }
    if (trailing) {
      // Stagger the tips along one bowed, tapering strand per cluster.
      const drop = size * (1.35 + .64 * Math.sin(phase));
      let stem = root;
      for (let i = 0; i < 4; i++) {
        const u = x + .071 * Math.sin(phase + i * .98), v = y - drop * (i + 1) / 4;
        const next = f(u, v, z + .163);
        const side = i % 2 ? -1 : 1;
        tri(stem, next, f(u + side * .024, v, z + .161), foliage[0]);
        blade(f, next, u, v, z + .158, side * (.134 - i * .018), -.155, foliage[(i + seed) % 5]);
        stem = next;
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = phase + i * 2.399;
      const u = x + .586 * size * Math.sin(a);
      const v = y + size * (trailing ? .725 + .714 * Math.cos(a) : .392 + .391 * Math.cos(a));
      const w = z + .214 + .033 * Math.sin(a * 1.67);
      const face = f(u, v, w);
      const tint = flowers[(seed + (i < 3 ? 0 : 1)) % flowers.length];
      const radius = size * (.322 + .081 * Math.cos(a * 2.67));
      const petal = (j: number) => {
        // Each cupped petal has a broad outer rim and a narrow return.
        const t = a + Math.PI * j / 7.5, r = radius * (j % 3 ? 1 : .578);
        return f(u + r * Math.cos(t), v + r * Math.sin(t),
          w + r * (.348 * Math.cos(t - a) + .297 * Math.sin(t) + (j % 3 ? .213 : -.186)));
      };
      tri(crown, face, petal(3), foliage[0]);
      for (let j = 0; j < 15; j++) tri(face, petal(j), petal(j + 1), tint, .52, pollen);
    }
  }

  // Each half-basket ends just behind the brick face or lintel. The
  // woven base flares up into a thin turned lip below the foliage.
  function basket(f: Face, x: number, y: number, seed: number) {
    const size = .221 + .018 * Math.sin(seed * 2.93);
    const ring = (i: number, r: number, h: number) => {
      const a = Math.PI * (i / 8 - .5);
      return f(x + size * r * Math.sin(a), y + h, -.016 + size * r * Math.cos(a));
    };
    const foot = f(x, y - .177, -.012), top = f(x, y + .05, .068);
    for (let i = 0; i < 8; i++) {
      const a = ring(i, .708, -.127), b = ring(i + 1, .708, -.127);
      const c = ring(i, 1, -.018), d = ring(i + 1, 1, -.018);
      const e = ring(i, 1.042, .012), h = ring(i + 1, 1.042, .012);
      tri(foot, b, a, cane, .22);
      tri(a, b, d, cane, .45);
      tri(a, d, c, cane, .38);
      quad(c, d, h, e, rim);
      tri(top, e, h, foliage[0]);
    }
    spray(f, x, y + .009, .098, size, seed, false);
  }

  function box(f: Face, x: number, width: number, seed: number) {
    // The granite ledge is at 4.863 m. Leave both ends of each run free
    // for the existing uplights on the three strips of render.
    const l = x - width / 2, r = x + width / 2;
    for (const y of [4.858, 5.002])
      quad(f(l, y, .014), f(r, y, .014), f(r, y, .277), f(l, y, .277), rim);
    for (const u of [l, r])
      quad(f(u, 4.858, .014), f(u, 5.002, .014), f(u, 5.002, .277), f(u, 4.858, .277), cane);
    quad(f(l, 4.858, .277), f(r, 4.858, .277), f(r, 5.002, .277), f(l, 5.002, .277), cane);
    const n = Math.ceil(width / .326);
    for (let i = 0; i < n; i++) {
      const size = .279 + .079 * Math.sin((seed + i) * 2.17);
      spray(f, l + width * (i + .5) / n, 4.981, .229, size, seed + i, true);
    }
  }
  const facade = localFace(0, 0, 0), side = localFace(12.12, -2.87, -Math.PI / 2);
  for (const [i, x] of [3.043, 5.735, 8.466].entries()) {
    basket(facade, x, 3.357, i + 2);
    basket(facade, x, 3.944, i + 7);
  }
  basket(facade, 4.267, 4.137, 9);
  basket(facade, 7.203, 4.137, 5);
  box(facade, 4.267, 2.366, 11);
  box(facade, 7.203, 2.366, 19);
  for (const [i, x] of [.358, 2.414].entries()) {
    basket(side, x, 3.265, i + 15);
    basket(side, x, 3.874, i + 10);
  }
  // The side fixtures are 326 mm from the ends of the 2.93 m bay.
  // They flank the middle of the bay, offset from the sash centre.
  box(side, 2.93 / 2, 1.61, 27);
  // Thread the sprays between the original pendants at .538, .892 and
  // 1.246 radians. Start each stem inside the existing granite coping.
  const porch = localFace(10.685, -1.435, -Math.PI / 4);
  const rimFace: Face = (u, y, z = 0) => porch((1.676 + z) * Math.sin(u / 1.676),
    y, (1.676 + z) * Math.cos(u / 1.676) - .114);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
    spray(rimFace, s * (.36 + .354 * i) * 1.676, 5.914, 0, .293 + .026 * i, 39 + 4 * s + i, true);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}

export const apartments26: ShanghaiSite = {
  key: 'apartments26', ways: [], requires: [446934760],
  build(lots, material) {
    const { g, finish, group } = block('Yuanmingyuan Apartments', [-1465.102, 1110.578], lots, material);
    g.group.position.y = -.44;
    const garden = finish('Florist wall baskets', 0xfffdf6, .029, .782, .182);
    garden.vertexColors = true;
    garden.side = DoubleSide;
    // The normal city light is applied to a whole material. Tint that
    // light with each leaf and petal so a single draw retains its colour.
    const compile = garden.onBeforeCompile, program = garden.customProgramCacheKey();
    garden.onBeforeCompile = (shader, renderer) => {
      compile.call(garden, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>',
        'totalEmissiveRadiance=(totalEmissiveRadiance+.11)*diffuseColor.rgb;\n#include <lights_physical_fragment>');
    };
    garden.customProgramCacheKey = () => program + '-yuanming-baskets-v1';
    g.add(planting().rotateY(Math.PI / 2 + Math.atan2(3.7, 28.9)), garden);
    return group();
  },
};
