// Ported from huazhechen/cuber (MIT) — src/cuber/define.ts
// FACE is a bidirectional const map (replaces TS enum due to erasableSyntaxOnly)
export const FACE = {
  L: 0, R: 1, D: 2, U: 3, B: 4, F: 5,
  0: "L", 1: "R", 2: "D", 3: "U", 4: "B", 5: "F",
} as const;
export type FACE = 0 | 1 | 2 | 3 | 4 | 5;

/** Unit cubelet edge length — the universal scale for the whole engine (camera
 *  distance, light positions, face-hint offsets, every puzzle's geometry). Lives
 *  here (not on the NxN Cubelet class) so the non-NxN engines + world + face_hints
 *  read the scale without importing the NxN piece. Cubelet.SIZE re-exports it. */
export const SIZE = 64;

/** Only physical models available to both the simulator and its renderer. */
export type SpeedOrder = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export function supportsSpeedOrder(order: unknown): order is SpeedOrder {
  return typeof order === 'number' && Number.isInteger(order) && order >= 2 && order <= 9;
}
export function supportsSpeedCube(kind: unknown): kind is SpeedOrder | 'mirror' | 'pyraminx' | 'skewb' | 'megaminx' | 'fto' | 'sq1' | 'clock' {
  return supportsSpeedOrder(kind) || kind === 'mirror'
    || kind === 'pyraminx' || kind === 'skewb' || kind === 'megaminx'
    || kind === 'fto' || kind === 'sq1' || kind === 'clock';
}

/** Sticker 内缩几何 —— 彩色贴片每边从 cubelet 面内缩 BORDER + ½·EDGE,露出的深色 frame 即
 *  facelet 之间的黑缝。**唯一源**:`Cubelet._STICKER` 与原核(`rawCore`)黑缝内缩都从这里派生,
 *  保证「六色贴片缝宽 == 原核黑缝宽」。别在别处再抄一份边宽常量(抄一份就会 desync)。 */
export const STICKER_BORDER_WIDTH = 3;
export const STICKER_EDGE_WIDTH = 2;
/** 内贴片边长 = SIZE - 2*BORDER - EDGE(SIZE 64 时 = 56);半宽 = 28。 */
export const STICKER_INNER = SIZE - 2 * STICKER_BORDER_WIDTH - STICKER_EDGE_WIDTH;
/** 贴片圆角半径 = (半宽)/4 = STICKER_INNER/8(= makeStickerShape 的 `radius=size/4`)。
 *  唯一源:`Cubelet` 贴片几何与原核黑缝 SDF 都用它,保证原核贴片圆角 == 六色贴片圆角。 */
export const STICKER_CORNER_RADIUS = STICKER_INNER / 8;
/** Highlight band shared by animated stickers and static recognition diagrams. */
export const STICKER_OUTLINE_WIDTH = 4.5;

/** 「黑边」的量纲 —— 相邻两枚贴纸之间那条深色带宽 ÷ 小面边长。上面的几何常量换算过来
 *  = (SIZE − STICKER_INNER)/SIZE = 0.125,即引擎自出厂起的缝宽。
 *
 *  它同时是示意伴图导出器 `inset` 的量纲(格内向心缩 1−inset,缩掉的那圈就是缝的一半,
 *  两枚相邻贴纸各让一半 → 合起来正好 inset × 小面),所以**同一个数喂 3D 与伴图画出同一条缝**。
 *  滑块默认取这里,3D 出厂观感不变,伴图跟着 3D 走。 */
export const STICKER_GAP_DEFAULT = (SIZE - STICKER_INNER) / SIZE;

/** huazhechen/cuber bf18e8d/c3858e3 appearance. Opt-in for /sim; site WCA colours stay shared. */
export const CUBER_APPEARANCE = {
  faces: { U: '#F7FAFC', D: '#FFD84D', F: '#18A35D', B: '#2F6FEB', L: '#FF8A2A', R: '#E6483D' },
  core: '#17181C',
  specular: '#8A94A6',
  ambient: 0.9,
  directional: 0.25,
  emission: 0.5,
} as const;

// 标准 WCA 6 面色取自全站单一来源 lib/cube-colors;Core/Gray/High 是 sim 专属。
import { CUBE_FILL } from "../support/cube-colors";
export const COLORS: { [key: string]: string } = {
  ...CUBE_FILL,
  Core: "#202020",
  Gray: "#808080",
  High: "#FF0080",
};
