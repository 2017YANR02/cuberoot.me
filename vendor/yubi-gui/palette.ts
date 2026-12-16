import type { Cubies } from './shared/viewer_base.ts';
type Layout = { cubeU: string; cubeF: string };
type Scheme = Record<string, string>;
type Stage = { cubies: Cubies; needsRender: boolean };
/* ── キューブの配色。U面とF面を決めると24通りの向きのうち1つに定まる ── */
const CUBE_FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
const CUBE_NAME: Record<string, string> = {
  white: '白',
  yellow: '黄',
  red: '赤',
  orange: '橙',
  green: '緑',
  blue: '青',
};
const CUBE_OPPOSITE: Record<string, string> = {
  white: 'yellow',
  yellow: 'white',
  red: 'orange',
  orange: 'red',
  green: 'blue',
  blue: 'green',
};
/* 標準配色：白の裏が黄、赤の裏が橙、緑の裏が青。U=白・F=緑 のとき R=赤（この1点で鏡像が決まる）。 */
const CUBE_BASE: Scheme = { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' };
const rotateX = (m: Scheme) => ({ U: m.F, F: m.D, D: m.B, B: m.U, R: m.R, L: m.L });
const rotateY = (m: Scheme) => ({ U: m.U, D: m.D, F: m.R, R: m.B, B: m.L, L: m.F });
const CUBE_SCHEMES = (() => {
  const key = (m: Scheme) => CUBE_FACES.map((f) => m[f]).join('/'),
    seen = new Set([key(CUBE_BASE)]),
    all = [CUBE_BASE];
  for (let i = 0; i < all.length; i++)
    for (const rotate of [rotateX, rotateY]) {
      const next = rotate(all[i]),
        id = key(next);
      if (!seen.has(id)) {
        seen.add(id);
        all.push(next);
      }
    }
  return all;
})();
function schemeFor(up: string, front: string) {
  return CUBE_SCHEMES.find((m) => m.U === up && m.F === front) || null;
}
function validFronts(up: string) {
  return Object.keys(CUBE_NAME).filter((v) => v !== up && v !== CUBE_OPPOSITE[up]);
}
function currentScheme(layout: Layout) {
  return schemeFor(layout.cubeU, layout.cubeF) || CUBE_BASE;
}
/* 3Dのキューブは cube.bin に焼いた頂点色で描いている（stage.ts は変えない）。焼いてある6色は
   U=黄 D=白 F=緑 B=青 R=橙 L=赤 の並びなので、その色そのものを6色の絵の具として使い、面ごとに読み替える。
   既定（黄U・緑F）では元の頂点色をそのまま書き戻すので、見た目は従来と1バイトも変わらない。 */
const CUBE_BAKED = [
  ['255,39,0', 'R'],
  ['170,0,0', 'L'],
  ['255,171,0', 'U'],
  ['255,255,255', 'D'],
  ['32,184,2', 'F'],
  ['6,31,255', 'B'],
];
const CUBE_BAKED_SCHEME: Scheme = { R: 'orange', L: 'red', U: 'yellow', D: 'white', F: 'green', B: 'blue' };
const CUBE_PAINT = Object.fromEntries(
  CUBE_BAKED.map(([bytes, face]) => [CUBE_BAKED_SCHEME[face], bytes.split(',').map(Number)])
);
const bakedCache = new WeakMap<Cubies, (Uint8Array | null)[]>();
export function paint(stage: Stage, layout: Layout) {
  const cubies = stage?.cubies;
  if (!Array.isArray(cubies) || !cubies.length) return;
  try {
    const bakedCubeColors =
      bakedCache.get(cubies) ??
      cubies.map((c) => {
        const a = c.obj?.geometry?.getAttribute?.('color');
        return a ? Uint8Array.from(a.array) : null;
      });
    bakedCache.set(cubies, bakedCubeColors);
    const scheme = currentScheme(layout),
      replacement: Record<string, number[] | null> = {};
    const palette = cubies.palette;
    const baked = palette ? Object.entries(palette).map(([f, c]) => [c.join(','), f]) : CUBE_BAKED;
    const paint = palette
      ? Object.fromEntries(Object.entries(palette).map(([f, c]) => [CUBE_BAKED_SCHEME[f], c]))
      : CUBE_PAINT;
    for (const [source, face] of baked) replacement[source] = paint[scheme[face]] || null;
    for (let k = 0; k < cubies.length; k++) {
      const attribute = cubies[k].obj?.geometry?.getAttribute?.('color'),
        base: Uint8Array | null = cubies[k].obj.userData.baseColors || bakedCubeColors[k];
      if (!attribute || !base || attribute.array.length !== base.length) continue;
      const out = attribute.array;
      for (let i = 0; i < base.length; i += 3) {
        const hit = replacement[base[i] + ',' + base[i + 1] + ',' + base[i + 2]] || null;
        out[i] = hit ? hit[0] : base[i];
        out[i + 1] = hit ? hit[1] : base[i + 1];
        out[i + 2] = hit ? hit[2] : base[i + 2];
      }
      attribute.needsUpdate = true;
    }
    stage.needsRender = true;
  } catch (error) {
    console.warn('cube colors', error);
  }
}

export { CUBE_BASE, CUBE_NAME, CUBE_PAINT, CUBE_SCHEMES, CUBE_FACES, schemeFor, validFronts };
