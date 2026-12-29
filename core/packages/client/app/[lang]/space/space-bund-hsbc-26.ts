import { BufferGeometry, Float32BufferAttribute, LatheGeometry, type Material, type Mesh, Vector2 } from 'three';
import { colonnadeWindows } from './space-bund-hsbc-colonnade';
import { hsbcFinish } from './space-bund-hsbc-finish';
import { arches, sides } from './space-bund-hsbc-kit';
import { turn } from './space-bund-hsbc-layout';
import { block } from './space-shanghai-block';
import { swingBund12Door } from './space-shanghai-bund12-shell';
import { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Bronze door close-up at https://www.meipian.cn/1udbwvuu
// Fit the pressed ornaments to the existing 1.526 m leaves, including
// the two swung leaves in the Blender export. Relief depths are estimates.
type Profile = [radius: number, height: number, setback?: number][];
function pressing(profile: Profile, segments: number, stem: boolean) {
  const points = profile.map(([r, y]) => new Vector2(r, y));
  const part = stem ? new LatheGeometry(points, segments, -Math.PI / 2, Math.PI)
    : new LatheGeometry(points, segments);
  // Recess alternate meridians. Keep sharp creases between the petals
  // instead of averaging the two faces back into a smooth disc.
  const p = part.getAttribute('position');
  for (let i = 0; i <= segments; i++) {
    const scale = i % 2 ? .81 : 1;
    // The stems need only a half section. Bury both returns within
    // the 66 mm square rail instead of modelling hidden back faces.
    const edge = stem && (i === 0 || i === segments);
    for (let j = 0; j < profile.length; j++) {
      const v = i * profile.length + j;
      const x = edge ? Math.sign(p.getX(v)) * .019 : p.getX(v) * scale;
      const z = edge ? -.045 : p.getZ(v) * scale - (profile[j][2] ?? 0);
      p.setXYZ(v, x, p.getY(v) - (!stem && i % 2 ? .009 : 0), z);
    }
  }
  const folded = part.toNonIndexed();
  part.dispose();
  folded.computeVertexNormals();
  return folded;
}

function doorLeaf(bronze: Material) {
  const leaf = new CityGeometry();
  // The old rivets already taper from 57 to 34 mm. Fold a single band
  // into each shoulder rather than duplicating the head and its back.
  const washer = new LatheGeometry([new Vector2(.051, -.129), new Vector2(.038, -.091)], 8)
    .rotateX(Math.PI / 2);
  for (const s of sides) {
    for (let i = 0; i < 9; i++) leaf.add(washer.clone(), bronze, [s * .594, .75 + i * .318, 0]);
    const flower = pressing([[.057, -.095], [.042, -.065], [.01, -.095]], 20, false);
    leaf.add(flower.rotateX(Math.PI / 2), bronze, [s * .197, 3.253, 0]);
  }
  washer.dispose();
  const stems: Profile[] = [
    [[.019, .531, .036], [.057, .579], [.037, .756], [.081, .943], [.053, .974],
      [.039, 1.31], [.066, 1.452], [.031, 1.498], [.019, 1.684, .036]],
    [[.019, 2.452, .036], [.04, 2.631], [.067, 2.689], [.041, 2.741],
      [.034, 2.956], [.053, 3.083], [.04, 3.195], [.019, 3.429, .036]],
  ];
  for (const section of stems) {
    leaf.add(pressing(section, 8, true).scale(1, 1, .74), bronze, [0, 0, -.107]);
  }
  // The repeated palmettes fold down over the shallow head rail.
  const bud = new BufferGeometry();
  bud.setAttribute('position', new Float32BufferAttribute([
    0, -.043, -.102, -.054, .029, -.103, -.019, .042, -.101,
    0, .021, -.068, .019, .042, -.101, .054, .029, -.103,
  ], 3));
  bud.setAttribute('uv', new Float32BufferAttribute([.5, 0, 0, .8, .3, 1, .5, .7, .7, 1, 1, .8], 2));
  bud.setIndex([0, 3, 1, 1, 3, 2, 0, 5, 3, 3, 5, 4]);
  bud.computeVertexNormals();
  for (let j = -5; j <= 5; j++) leaf.add(bud.clone(), bronze, [j * .119, 3.564, 0]);
  bud.dispose();
  return (leaf.finish().children[0] as Mesh).geometry;
}

export const hsbc26: ShanghaiSite = {
  key: 'hsbc26', ways: [], requires: ['relation/2380996'],
  build(lots, material) {
    const site = block('Bund 12 entrance', [-1277.3, 1716.3], lots, material);
    site.g.group.position.y = 0;
    const bronze = hsbcFinish(site.finish('pressed bronze', 0x79664d, .61, .36, .073), 'grille');
    const template = doorLeaf(bronze);
    for (const x of arches) for (const s of sides) {
      const part = template.clone().translate(x + s * .771, 0, 0);
      if (x === 0) swingBund12Door(part, s);
      site.g.add(part, bronze);
    }
    template.dispose();
    colonnadeWindows(site);
    const group = site.group();
    for (const mesh of group.children as Mesh[]) mesh.geometry.rotateY(turn);
    return group;
  },
};
