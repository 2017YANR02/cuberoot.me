import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, panel, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const way = 177930861;

// The opal lens sits below a turned collar. Fold alternate points of
// the casting towards the drum. A shared seam keeps the highlights
// continuous, with a darker finish in the recesses between leaves.
function leafCup() {
  const profile = [
    // radius, height, scallop depth, lift
    [.054, 3.649, 0, 0], [.103, 3.644, .008, .008], [.16, 3.695, .015, -.009],
    [.225, 3.666, .04, .067], [.274, 3.749, .034, .024], [.218, 3.808, 0, 0],
  ];
  const xyz: number[] = [], uv: number[] = [], color: number[] = [], indices: number[] = [];
  const n = 20;
  // Break the normals at the lip and at the turn of the leaves.
  for (const strip of [profile.slice(0, 3), profile.slice(2, 4), profile.slice(3)]) {
    const start = xyz.length / 3;
    strip.forEach(([radius, y, cut, lift], j) => {
      for (let i = 0; i < n; i++) {
        const a = 2 * Math.PI * i / n, r = radius - cut * (i % 2);
        const x = r * Math.cos(a), z = r * Math.sin(a);
        xyz.push(x, y + lift * (i % 2), z);
        uv.push(x, z);
        const tone = 1 - Math.max(0, lift) * (i % 2) * 9;
        const warm = Math.max(0, (.23 - r) / .18) ** 2;
        color.push(tone * (1 + 1.65 * warm), tone * (1 + warm), tone * (1 - .16 * warm));
        if (!j) continue;
        const from = start + (j - 1) * n, to = from + (i + 1) % n;
        indices.push(from + i, from + i + n, to, to, from + i + n, to + n);
      }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  return geo;
}

// The conservation photographs show low segmental vents directly below
// the display windows. The drainpipes occupy the piers between them.
// https://finance.sina.com.cn/jjxw/2022-01-09/doc-ikyakumx9263173.shtml
export const yifeng26: ShanghaiSite = {
  key: 'yifeng26', ways: [], requires: [way],
  build(lots, material) {
    const { points } = lots.get('way/' + way)!;
    const east = points[6], west = points[8], span = length(east, west);
    const { g, outline, finish, group } = block('Yifeng Galleria fittings', between(east, west, .5), lots, material);
    const plan = outline(way), axis = front(plan[8], plan[6]);
    const dx = (west[0] - east[0]) / span, dz = (west[1] - east[1]) / span;
    const [x, z] = plan[7], kink = span / 2 + dx * x + dz * z, inset = dx * z - dz * x;
    const iron = heritageFinish(finish('cast metal', 0x544e45, .34, .42, .029), 'bronze');
    const brass = heritageFinish(finish('gilt leaves', 0xffbb55, .37, .32, .018), 'bronze');
    brass.vertexColors = true;
    if (brass instanceof THREE.MeshStandardMaterial) {
      brass.emissive.setHex(0xf57c25);
      brass.emissiveIntensity = .026;
    }
    const lamp = finish('opal tips', 0xffd392, .045, .29, 1.25);
    if (lamp instanceof THREE.MeshStandardMaterial) {
      lamp.emissive.setHex(0xff8c28);
      lamp.emissiveIntensity = 1.79;
    }

    // Use the north wall's shallow bend and actual window pitch. Both
    // long runs mirror one another beyond the first, narrower stair.
    const bays = 1 + 2.12 + 2 * 2.44 + 3 * 1.95 + 2 * 4 + 4 * 5;
    const pitch = span / bays;
    function vent(bay: number) {
      const at = bay * pitch;
      const depth = inset * Math.min(at / kink, (span - at) / (span - kink));
      const face: Face = (u, y, d = 0) => axis(at + u - span / 2, y, depth + d);
      // The original window plinth stands 67 mm proud of the brick.
      // A tapered lip surrounds three folds in the dark metal screen.
      const top = (i: number) => .484 - .049 * (i / 3 - 1) ** 2;
      const fold = [-3, -2, -1, 0, 1, 2, 3];
      const head = fold.map((j, i) => face(.051 * j, top(i), i % 2 ? .099 : .074));
      const toe = fold.map(j => face(.051 * j, .246, .074));
      const rim = (w: number, h: number, d: number) => [
        face(-w, .246 - h, d),
        ...fold.map((_, i) => face(w * (i / 3 - 1), top(i) + h, d)),
        face(w, .246 - h, d), face(-w, .246 - h, d),
      ];
      const edge = rim(.164, .012, .104);
      ribbon(g, rim(.177, .022, .059), edge, iron);
      ribbon(g, edge, [toe[0], ...head, toe[6], toe[0]], iron);
      ribbon(g, head, toe, iron);
    }
    for (const u of [.25, .75]) vent(1 + u * 2.12);
    for (const end of [0, 1]) {
      let cursor = 0;
      const run = (n: number, width = 1) => {
        for (let i = 0; i < n; i++, cursor += width) {
          const at = cursor + width / 2;
          vent(end ? bays - at : 3.12 + at);
        }
      };
      run(4);
      run(1, 1.95);
      run(5);
      cursor += 2.44;
      run(4); // The fifth opening flanks the central doorway.
    }

    // The recessed west canopy has two rows of three lamp pairs. Keep
    // the original drums and bulbs. Add the folded leaf cups and grid
    // between existing ribs using the same compressed gallery frontage.
    // https://aos-comment.amap.com/B00156NWBJ/comment/e8b066a87ae63d26e8bc2736203991cb_2048_2048_80.jpg
    const door: Face = (u, y, d = 0) => axis(116.82 - span / 2 + d, y, -21.637 - .966 * u);
    for (const u of [-3.378, -1.123, 1.123, 3.378])
      panel(g, door, [.084, .112, 2.031], [u, 3.811, 1.987], iron);
    panel(g, door, [9.287, .118, .096], [0, 3.796, 1.881], iron);
    const cup = leafCup();
    const lens = new THREE.SphereGeometry(.064, 10, 2, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2).scale(1, .84, 1);
    for (const u of [-3.878, -2.877, -.574, .574, 2.877, 3.878]) {
      for (const d of [1.378, 2.383]) {
        g.add(cup.clone(), brass, door(u, 0, d));
        g.add(lens.clone(), lamp, door(u, 3.664, d));
      }
    }
    cup.dispose();
    lens.dispose();
    return group();
  },
};
