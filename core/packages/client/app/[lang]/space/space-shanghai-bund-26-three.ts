import { IcosahedronGeometry, MeshDepthMaterial, MeshStandardMaterial, type Mesh } from 'three';
import { pair, seq, shift, threeKit, type Kit } from './space-bund-three-kit';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Suicasmo, northeast chamfer, 1 May 2025.
// https://commons.wikimedia.org/wiki/File:Union_Building,_Shanghai_20250501.jpg
// In the street photograph the tapering fruit drops reach the spring of
// the arch. Continue the two short carved clusters already in cornerDoor.
// The folds and the profile depths are estimates relative to the fanlight.
function fruitDrop(k: Kit, f: Face) {
  const { g, m, quad } = k;
  // The fruit is carved out of a common stone core. Embed its back half in
  // the wall so the narrowing tip and the turns never float in side view.
  k.lathe(f(0, 0, -.008), [[.014, 4.426], [.07, 4.565], [.124, 4.801],
    [.172, 5.119], [.202, 5.408], [.229, 5.766], [.169, 5.963], [.05, 6.12]], m.granite, 9);
  for (const row of seq(8)) {
    const count = 3 - Math.floor(row / 3);
    const radius = .071 - row * .004;
    for (const i of seq(count)) {
      const x = (i + .5 - count / 2) * radius * 1.55;
      const y = 5.113 - row * .09 + x * .147;
      const depth = .174 - row * .018 - Math.abs(x) * .44;
      g.add(new IcosahedronGeometry(radius).rotateY(i + row * .64), m.granite, f(x, y, depth));
    }
  }
  // Follow the original flat ribbons before folding the ends back into the
  // stone. The crest stands proud of the fruit with a narrow lower lip.
  const profile: Plan = [[-.062, -.061], [-.051, -.009], [-.027, .003],
    [.004, .006], [.022, -.014], [.045, -.008], [.067, -.056]];
  const half: Plan = [[0, 1.03], [.38, 1.019], [.732, 1.01], [1.022, 1],
    [1.128, .83], [1.203, .47], [1.181, -.05]];
  const path: Plan = [...half.slice(1).reverse().map(([x, v]): [number, number] => [-x, v]), ...half];
  for (const [y, radius, reach] of [[5.659, .225, .35], [5.375, .189, .35], [4.893, .147, .214]]) {
    const rows = profile.map(([dy, dz]) => path.map(([x, v]) => {
      const t = (x + 1) / 2;
      return f(x * radius, y + dy + t * .177 + .058 * Math.sin(t * Math.PI), (reach + dz) * v);
    }));
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1], b = rows[j];
      for (let i = 0; i < path.length - 1; i++) {
        quad(a[i], a[i + 1], b[i + 1], b[i], j === 4 ? m.granite : m.trim);
      }
    }
  }
}

// A crimped loop descends from each side of the square fixing. Each end
// turns under the clasp, with a triple fold across the hanging cluster.
function ribbons({ m, quad, section }: Kit, f: Face) {
  for (const side of pair) {
    const cross = [[-.046, -.04], [-.041, .179], [-.021, .258],
      [.022, .245], [.049, .206], [.051, -.04]];
    const rings = seq(17).map(i => {
      const a = (i - 8) * .143;
      return cross.map(([r, d]) => {
        const wire = i % 2 ? .005 : -.003;
        const depth = i % 2 ? .02 : -.014;
        return f(side * (.247 + r + wire) * Math.cos(a),
          6.158 + (.187 + r + wire) * Math.sin(a), d + depth);
      });
    });
    if (side < 0) rings.reverse();
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i];
      for (let j = 1; j < a.length; j++) {
        quad(a[j - 1], a[j], b[j], b[j - 1], j === 3 ? m.trim : m.granite);
      }
    }
    for (const end of [rings[0].slice().reverse(), rings[rings.length - 1]]) {
      quad(end[0], end[1], end[2], end[3], m.trim);
      quad(end[0], end[3], end[4], end[5], m.granite);
    }
    // The two lower folds meet at a chevron above the pendant.
    for (const row of [0, 1]) {
      const y = 5.958 + .113 * row;
      const fold = (r: number, z: number) => [[-.01, y], [.16, y - .094],
        [.182, y - .039], [.041, y + .091]].map(([x, v]) =>
        f(side * (.085 + r * (x - .085)), y + r * (v - y), z));
      const depth = .371 + side * .004 + row * .009;
      const base = fold(1, .201), seat = fold(.986, depth - .026), top = fold(.671, depth);
      if (side < 0) { base.reverse(); seat.reverse(); top.reverse(); }
      for (let j = 0; j < 4; j++) {
        const n = (j + 1) % 4;
        quad(base[j], base[n], seat[n], seat[j], m.granite);
        quad(seat[j], seat[n], top[n], top[j], m.trim);
      }
      quad(top[0], top[1], top[2], top[3], m.trim);
    }
  }
  section(f, [[-.046, 6.134], [0, 6.077], [.055, 6.132], [.042, 6.174],
    [-.031, 6.179]], .352, .372, m.trim);
  section(f, [[0, 5.846], [.052, 5.933], [0, 6.026], [-.052, 5.933]], .386, .271, m.granite);
}

// The original light and shadow strips are flat and share the same
// 1.116 m span. Preserve both and fit them under the 0.60 m folded loop.
// They are parallel to the chamfer, so their normals stay unchanged.
const tighten = /* glsl */ `
#include <begin_vertex>
if(position.y>5.9 && position.y<6.36){
  vec2 edge=normalize(vec2(-7.1,-1.5));
  vec2 rel=position.xz-vec2(22.35,-19.15);
  float x=dot(rel,edge),d=dot(rel,vec2(-edge.y,edge.x));
  float u=abs(x)-2.971;
  if(abs(u)<.57 && d>.124 && d<.172) transformed.xz-=edge*sign(x)*u*.46;
}
`;
const source = 'bund-heritage-20261226/threeBund/Three on the Bund ';

export function queueThreeFolds(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  if (id !== source + 'light edges' && id !== source + 'splayed reveals') return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== id ||
    m.userData.spaceShaderKey !== 'bund-heritage-trim-v1' || mesh.customDepthMaterial) return;
  finishes.push(() => {
    const key = m.customProgramCacheKey(), suffix = '-union-folds-v1';
    if (!key.endsWith('-bund-heritage-v1') || mesh.customDepthMaterial) return;
    const depth = new MeshDepthMaterial(), compile = m.onBeforeCompile;
    const fold = (shader: { vertexShader: string }) => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', tighten);
    };
    depth.onBeforeCompile = fold;
    depth.customProgramCacheKey = () => 'depth' + suffix;
    mesh.customDepthMaterial = depth;
    m.addEventListener('dispose', () => depth.dispose());
    m.onBeforeCompile = (shader, renderer) => { compile.call(m, shader, renderer); fold(shader); };
    m.customProgramCacheKey = () => key + suffix;
  });
}

// Each of the two narrow piers has a faceted boss above three drops and
// a rolled foot. The supports above are much longer and carry the balcony.
function pier(k: Kit, f: Face, sign: number) {
  const { m, relief, quad, lathe, section } = k;
  relief(f, 0, 9.251, .155, .205, .849, .123, m.granite);
  const square = (r: number, d: number) =>
    [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => f(x, 9.544 + y, d));
  const base = square(.087, .152), tip = square(.013, .236);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(base[i], base[j], tip[j], tip[i], m.trim);
  }
  quad(tip[0], tip[1], tip[2], tip[3], m.trim);
  relief(f, 0, 9.433, .225, .254, .051, .118, m.trim);
  for (const x of [-.076, 0, .076]) {
    lathe(f(x, 9.331, .181), [[.012, 0], [.031, .01], [.034, .023], [.02, .065], [.024, .09]], m.trim, 7);
  }
  // The width of the roll is fixed while the projection changes with Y.
  const cheek: Face = (d, y, x = 0) => f(-x, y, d);
  section(cheek, [[.132, 8.86], [.201, 8.86], [.223, 8.885], [.207, 8.934],
    [.23, 8.98], [.254, 9.123], [.242, 9.212], [.193, 9.289], [.134, 9.339]], .078, .156, m.trim);
  relief(f, 0, 8.967, .261, .227, .056, .135, m.granite);
  relief(f, 0, 8.835, .219, .218, .054, .176, m.trim);
  // The foot sits on the mullion. Splay the head out to the original
  // bearer at 26% of the 4.733 m balcony span while rounding its return.
  const throwX = sign * (.26 * 4.733 - 1.002);
  const sections = [[16.522, .152, .105, 0], [16.913, .17, .112, 0],
    [17.018, .198, .126, .16], [17.114, .257, .143, .54],
    [17.212, .407, .151, .939], [17.284, .512, .151, 1],
    [17.379, .604, .146, 1], [17.473, .657, .142, 1], [17.569, .661, .142, 1]];
  const ribs = sections.map(([y, z, w, t]) => [
    [-w, -.017], [-w, z - .035], [-w + .028, z], [w - .028, z], [w, z - .035], [w, -.017],
  ].map(([x, d]) => f(x + throwX * t, y, d)));
  for (let i = 1; i < ribs.length; i++) {
    const a = ribs[i - 1], b = ribs[i];
    for (let j = 1; j < a.length; j++) {
      quad(a[j - 1], a[j], b[j], b[j - 1], j === 2 || j === 4 ? m.trim : m.granite);
    }
  }
  for (const x of [-.055, .055]) relief(f, x, 16.759, .191, .033, .329, .091, m.trim);
  relief(f, 0, 16.571, .224, .257, .113, .242, m.trim);
  for (const x of [-.059, .059]) relief(f, x, 16.469, .181, .091, .106, .199, m.granite);
}

export const three26: ShanghaiSite = {
  key: 'three26', ways: [], requires: [178408816],
  build(lots, material, font) {
    const k = threeKit(lots, material, font);
    k.g.group.name = 'Union Building corner fruit and consoles';
    const corner = k.sides[3].f;
    for (const sign of pair) {
      const drop = shift(corner, sign * 2.971);
      fruitDrop(k, drop);
      ribbons(k, drop);
      pier(k, shift(corner, sign * 1.002), sign);
    }
    return k.complete();
  },
};
