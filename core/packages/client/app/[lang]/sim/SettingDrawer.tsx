/**
 * Sim settings — 类型、持久化、世界 apply,以及独立的 KeymapModal。
 * 老 drawer 已搬进 PlayerControls 的 PuzzleSettings 面板。
 */
'use client';

import { Tooltip } from '@/components/Tooltip';
import BoolToggle from '@/components/BoolToggle';
import { Keycap } from '@cuberoot/timer-ui/keycap';
import '@cuberoot/timer-ui/compact-select.css';
import { ClearButton } from '@/components/ClearButton';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialogMotion, useModalBackdrop } from '@/hooks/useModalDismiss';
import { CUBE_FILL } from '@/lib/cube-colors';
import GhostCube from '@cuberoot/puzzle-render-core/engine/ghost/GhostCube';
import { GHOST_DEFAULT_FACE_COLORS, GHOST_FACE_LABELS } from '@cuberoot/puzzle-render-core/engine/ghost/ghostGeometry';
import { persistItem } from '@/lib/safe-storage';
import World from './engine/world';
import { studioPreview } from './engine/hands/humanoit';
import { DEFAULT_SKIN_TONE, isSkinTone, type SkinTone } from './engine/hands/skinTone';
import { puzzleCaps, resolveCaps, type IsolateKind } from './simCaps';
import { timing } from './engine/tweenTiming';
import { SIM_DEFAULT_TPS, SIM_TICKS_PER_SECOND, simSpeedToTicks, simTpsToSpeed } from '@/lib/sim_timing';
import Cubelet from './engine/nxn/cubelet';
import { MIRROR_DEFAULT_COLOR, mirrorFaces } from '@/components/puzzle-models/mirror/mirrorGeometry';
export { MIRROR_DEFAULT_COLOR } from '@/components/puzzle-models/mirror/mirrorGeometry';
import { COLORS, CUBER_APPEARANCE, STICKER_GAP_DEFAULT } from './engine/define';
import { __PERF_FLAGS } from './engine/nxn/instanced';
import { applyDebugStructureColors, applyEngineBodyOverlay } from './engine/debugColors';
import { applyCoreOpacity } from './engine/coreOpacity';
import { applyStickerThickness } from './engine/stickerThickness';
import { applyHintFacelets } from './engine/hintFacelets';
import { capMark, loadLogoTexture, SITE_LOGO_SRC, GAN_LOGO_SRC } from './engine/nxn/logo';
import {
  countPictureFaces,
  emptyPictureFaces,
  normalizePictureFaces,
  type PictureFaces,
} from './engine/nxn/pictureCube';
import { pocketKeyboardMove } from './pocketMoves';
import { KEYMAP_GROUPS, KEYBOARD_ROWS, keyLabel, displayMove, type KeyMove } from './keymap';
import './setting-drawer.css';
import { useT } from "@/hooks/useT";
import { tr } from '@/i18n/tr';
import { normalizeRoomTheme, roomCubeActive, type RoomThemeSetting } from './room-themes';

/** Canvas background. 'auto' = solid, follows the page theme (var --background);
 *  'white'/'dark' = fixed solid; 'checkerDark'/'checkerLight' = fixed transparent
 *  checkerboard (twizzle style). */
export type SimBoardBg = 'auto' | 'white' | 'dark' | 'checkerDark' | 'checkerLight';

export interface SimSettings {
  cuberAppearanceVersion: number;
  sensitivity: number;
  scale: number;
  perspective: number;
  /** 左右 (yaw) — scene.rotation.y。50=正前方,0=左侧 90°,100=右侧 90°。默认 30 (跟 upstream cuber 一致) */
  viewAngle: number;
  /** 上下 (pitch) — scene.rotation.x。50=平视,0=俯视 90°,100=仰视 90°。默认 33 (跟 upstream cuber 一致) */
  viewGradient: number;
  speed: number;
  thickness: boolean;
  hollow: boolean;
  arrow: boolean;
  hint: boolean;
  /** 点打乱按钮:false=instant 应用,true=慢动画逐 move 播放 */
  animateScramble: boolean;
  /** 播放解法时是否逐步转动动画:true=每步平滑转动(默认),false=瞬切到下一步(无转动动画)。
   *  仅影响连续「播放」;单步前进/后退/光标定位本就瞬切。 */
  animatePlayback: boolean;
  turnSound: boolean;
  /** Play the unboxing when the user picks a supported model or edition. */
  autoUnbox?: boolean;
  /** 鼠标 / 手势能否拧动魔方:true=默认(点贴纸转层、拖贴纸转层);false=只看不动,
   *  指针落在拼图上也只转视角,不产生任何 move。缩放 / 平移 / 视角旋转 / 键盘 / 播放
   *  一律不受影响(锁的是"手拧",不是整个画面)。三条手势路径都接:NxN controller、
   *  SQ1 / Ivy / 角转系 gesture、cubing.js movePressInput。 */
  pointerTurns: boolean;
  /** 是否常显方位字母(NxN/SQ1 为 U/D/L/R/F/B 六面;角/棱/面转拼图显对应角/棱/面标签):
   *  true=一直显示(等同拖动视角时浮现的方位标签,但常驻),false=仅拖动时浮现(默认)。 */
  faceLabels: boolean;
  /** 画布背景。见 SimBoardBg。 */
  boardBg: SimBoardBg;
  /** 禁滚轮和触屏缩放、中右键和双指平移。触控板捏合与滑杆仍可调整大小。 */
  lockView: boolean;
  /** 背面视图小窗:右上角第二个相机从背后看魔方。NxN/SQ1 走自有第二渲染器,
   *  twisty (金字塔/斜转/五魔) 走 cubing.js 原生 backView。 */
  backView: boolean;
  /** NxN 主视图形态:'cube' = 立体 3D(默认);'net' = 2D 平面展开图(可拖动转层)。
   *  仅 NxN 生效,SQ1 / twisty 忽略。 */
  viewMode: 'cube' | 'net';
  /** 锚点(alpha.twizzle.net/edit "Setup Anchor";cubing.js experimentalSetupAnchor):
   *  - 'moves'     = 默认,锚定起点(setupAnchor='start')。cube 起点 = setup,alg 向前播,
   *                  看 alg 把魔方拧成什么。
   *  - 'algorithm' = 锚定终点(setupAnchor='end')。cube 终点 = setup(setup 为空 → 还原态),
   *                  起点 = setup·alg⁻¹,看 alg 把打乱"解开"。
   *  PlayerControls 的选择器在引擎(NxN/SQ1/…)和 cubing.js twisty 两条路径都渲染。 */
  playbackMode: 'moves' | 'algorithm';
  /** 拖魔方背景空白:
   *  - 'orbit'  = 自由切视角,跨 ±π/2 时自动 commit y/y'/x/x' 进 move list (NxN);
   *  - 'rotate' = 整体转 (NxN 记 x/y/z 进 move list,松手 snap 90°);
   *  - 'view'   = 纯切视角,不 commit 任何 move,绿面是 F 就一直是 F。 */
  dragEmpty: 'orbit' | 'rotate' | 'view';
  /** 开发者调试(任意魔方):开启后拖拽转动实时跟手,松手即冻结在当前部分角度,
   *  不补完也不弹回(逐帧看中间态用)。再次拖拽 / 关掉此项 / 复位都会清掉冻结态。 */
  holdPartialTurn: boolean;
  /** 开发者调试(任意魔方):内部结构着色 —— 把每片的 body(壳 / 块 / frame)染青、
   *  核心(球核 / 内填充箱)染品红,色贴片不动。转动开口时一眼看清露出的是实体结构
   *  还是 void/bug。见 cuber/debugColors.ts。 */
  debugStructureColor: boolean;
  /** 开发者调试(所有魔方):挖块 —— 隐藏一次转动的会动块组,露出核心与相邻块内壁。
   *  统一的三选一(挖角/挖面/挖棱)选择器,每个魔方都显示。引擎目前只实现各魔方的"原生"
   *  转动元素(`setCarve(on)` 布尔),所以选了非原生元素时是占位空操作,等引擎补上按元素挖块;
   *  NxN/SQ1 无可掀起的转动块组 → 任何选项都空操作。 */
  debugCarve: 'off' | 'corner' | 'face' | 'edge';
  /** 开发者调试(声明 isolate 的魔方,目前齿轮):隔离 —— 只保留某一类块(角/棱/中心/骨架),
   *  挖掉其余全部(挖块的反操作)。`setIsolate(kind|null)`;下拉选项来自 simCaps 各魔方声明的
   *  kind 列表,未声明的魔方置灰。 */
  debugIsolate: 'off' | IsolateKind;
  /** 隔离时看第几个:−1 = 全部(该类块整组),0…count−1 = 只看该类中的某一个(用户要单独看
   *  一个块)。切换 debugIsolate 类别时复位为 −1;超出当前类数量时 apply 端兜回 −1。 */
  debugIsolateIndex: number;
  /** 内核色 (frame + 内层 slice 填充板的颜色)。它同时是示意伴图的衬底 / 网格色
   *  (导出器 bodyColor)—— 3D 里贴纸缝隙露出的就是这层,伴图里 inset 露出的也是它,
   *  同一个概念只留一份设置(旧「壳体色」已并入)。 */
  coreColor: string;
  /** 内核不透明度 0~100(伴图导出器 bodyOpacity 的引擎侧等价)。<100 = X 光:块身半透,
   *  背面贴纸透出来。与「镂空」正交 —— 镂空开着时块身走 TRANS,这个值不再可见。 */
  coreOpacity: number;
  /** 贴纸不透明度 0~100(伴图导出器 stickerOpacity 的引擎侧等价)。 */
  stickerOpacity: number;
  /** 上游 cuber 的贴纸自发光强度(0~100)。 */
  stickerEmission: number;
  /** 黑边:相邻两枚贴纸间深色带宽占小面的比例(%),3D 与示意伴图共用同一个数。
   *  默认 = 引擎出厂缝宽 STICKER_GAP_DEFAULT×100 = 12.5。仅 NxN。 */
  stickerGap: number;
  /** 6 面色 (WCA 默认) */
  faceColors: { U: string; D: string; L: string; R: string; F: string; B: string };
  /** Ghost keeps its white default and custom shell palette separate from NxN. */
  ghostFaceColors?: SimSettings['faceColors'];
  /** 原核 (raw / stickerless body):
   *  - 'normal' = 默认。黑色内核 + 平面贴片。
   *  - 'raw'    = 整块实色,去黑核 —— 每块塑料本身即颜色,棱块沿对角线劈成双色、
   *               角块三色(取每个 fragment 最近可见面的颜色),还原真实无贴纸魔方。
   *  仅 NxN 实现(用户指定先做 NxN);其他魔方为占位空操作,以后按需扩展。 */
  coreStyle: 'normal' | 'raw';
  /** Mirror Cube colour mode: 'single' (raw body, one colour — solve by shape) or
   *  'six' (standard sticker scheme). Mirror-only; ignored by other puzzles. */
  mirrorColorMode?: 'single' | 'six';
  /** Mirror Cube single colour (used when mirrorColorMode==='single'). */
  mirrorColor?: string;
  /** 顶面 U 中心 logo:
   *  - 'none'   = 无(默认)
   *  - 'site'   = 本站 logo(public/favicon.svg)
   *  - 'factory' = 按拟真三阶型号显示中心盖标志
   *  - 'gan'    = GAN 蓝色标志
   *  - 'custom' = 用户上传(见 customLogo)
   *  仅 NxN 奇数阶有正中心块时显示;偶数阶 / 非 NxN 无中心 → 不显示。 */
  logo: 'none' | 'site' | 'gan' | 'factory' | 'custom';
  /** logo='custom' 时用户上传图的 data URL(已降采样压缩,空串=未上传)。 */
  customLogo: string;
  /** NxN 图案魔方总开关。图片按 HOME 面切成贴纸碎片,转层后随物理块移动。 */
  pictureCube: boolean;
  /** Procedural miniature rooms; mutually exclusive with uploaded pictures. */
  roomTheme: RoomThemeSetting;
  /** 图案贴纸是否保留原本的六面色斜边。默认关,斜边跟随内核色。 */
  pictureBaseColors: boolean;
  /** 六面用户图片(data URL)。单独存储,避免每次拖滑条都重写大字符串。 */
  pictureFaces: PictureFaces;
  /** 实时消步:手势 / 键盘转动追加到解法框时,自动 fold/抵消重复转动
   *  (做了 R 再做 R' → 框里 R 出现后又消失)。默认开。 */
  liveReduce: boolean;
  /** 手指(指法演示):双手握持魔方,转层时腕转 / 弹指跟动画。仅标准二、三阶生效
   *  (其它拼图上开关灰禁;设置保留,切回时自动恢复)。默认关。 */
  hands: boolean;
  /** 全身人物(SMPL-X):完整的人随手出场还原魔方(躯干静态站姿 + 双臂 IK
   *  追手;拉远 Scale 可见全身)。依赖手指开启;资产逐机转换,缺失静默降级。
   *  默认关。 */
  fullBody: boolean;
  humanoit: boolean;
  /** Local face photo, never included in shared URLs. */
  bodyAvatar: string;
  bodyAvatarX: number;
  bodyAvatarY: number;
  bodyAvatarZoom: number;
  /** 手模资产:'default' = 内置 WebXR generic-hand;'mano' = MPI MANO(用户
   *  自持授权,资产逐机由 scripts/convert-mano.py 转换,缺失时运行时自动回退
   *  内置并 console.warn)。默认 'default'。 */
  /** 开发者调试(仅 3x3 手指开启时可见):MediaPipe 风格 21 关键点骨架叠加线
   *  (关节点 + 连线)。默认关 —— 正常展示不需要这层调试线。 */
  handsSkeleton: boolean;
  /** 手指的立体甲片显隐(调试区,mesh.visible 显隐不拆几何)。默认开。 */
  showNails: boolean;
  skinTone: SkinTone;
  /** 指甲配色(甲油):'' = 自然甲(默认);#rrggbb = 甲油底色(重涂甲片顶点色)。 */
  nailColor: string;
  /** 甲油渐变第二色(甲根→游离缘渐变的尖端色):'' = 不渐变。仅 nailColor 非空生效。 */
  nailColorTip: string;
  /** 甲油深浅:0~100,50 = 原色,低 = 淡(向白),高 = 深(向黑)。仅 nailColor 非空生效。 */
  nailShade: number;
  /** 调试:SMPL-X 全身查看 —— 开 = 藏拼图与手,只显示原版 SMPL-X neutral
   *  T-pose 人体(手/前臂比例的上游真值参照)。资产逐机转换,缺失时无效果。 */
  showSmplxBody: boolean;
}

/** WCA 标准 6 面色 — 取自全站单一来源 lib/cube-colors */
export const DEFAULT_FACE_COLORS: { U: string; D: string; L: string; R: string; F: string; B: string } = {
  U: CUBE_FILL.U,
  D: CUBE_FILL.D,
  L: CUBE_FILL.L,
  R: CUBE_FILL.R,
  F: CUBE_FILL.F,
  B: CUBE_FILL.B,
};

export const DEFAULT_SETTINGS: SimSettings = {
  cuberAppearanceVersion: 1,
  sensitivity: 50,
  scale: 50,
  perspective: 50,
  // 引擎渲染的正方体开局默认视角 = 左右 30° / 上下 30°(度→内部:50 − 30/1.8 = 100/3)。
  // 每种拼图落地时 SimPage 的 defaultViewFor 会按该拼图 + 当前渲染器重算覆盖这两值;
  // 这里的默认只在 SSR / 首帧 / 无 puzzle 效应时短暂生效。
  viewAngle: 100 / 3,
  viewGradient: 100 / 3,
  speed: simTpsToSpeed(SIM_DEFAULT_TPS),
  thickness: true,
  stickerEmission: CUBER_APPEARANCE.emission * 100,
  hollow: false,
  arrow: false,
  hint: false,
  animateScramble: false,
  animatePlayback: true,
  turnSound: false,
  autoUnbox: false,
  pointerTurns: true,
  faceLabels: true,
  boardBg: 'auto',
  lockView: false,
  backView: false,
  viewMode: 'cube',
  playbackMode: 'moves',
  dragEmpty: 'rotate',
  holdPartialTurn: false,
  debugStructureColor: false,
  debugCarve: 'off',
  debugIsolate: 'off',
  debugIsolateIndex: -1,
  coreColor: CUBER_APPEARANCE.core,
  coreOpacity: 100,
  stickerOpacity: 100,
  stickerGap: STICKER_GAP_DEFAULT * 100,
  faceColors: { ...DEFAULT_FACE_COLORS },
  coreStyle: 'normal',
  mirrorColorMode: 'single',
  mirrorColor: MIRROR_DEFAULT_COLOR,
  logo: 'factory',
  customLogo: '',
  pictureCube: false,
  roomTheme: 'off',
  pictureBaseColors: false,
  pictureFaces: emptyPictureFaces(),
  liveReduce: true,
  hands: false,
  fullBody: false,
  humanoit: false,
  bodyAvatar: '',
  bodyAvatarX: 50,
  bodyAvatarY: 50,
  bodyAvatarZoom: 50,
  handsSkeleton: false,
  showNails: true,
  skinTone: DEFAULT_SKIN_TONE,
  nailColor: '',
  nailColorTip: '',
  nailShade: 50,
  showSmplxBody: false,
};

/** 图像面板 trans(X 光)视图的内核预设:银壳 + 50% 不透明。色值/不透明度沿用 visualcube
 *  的 `view=trans`(silver / co=50),所以引擎伴图、复制出去的 API 图两条路观感一致。 */
export const TRANS_CORE = { coreColor: '#BFBFBF', coreOpacity: 50 } as const;

/** trans 生效时把 TRANS_CORE 盖在设置上 —— 它接管的是「贴纸之外那层壳」的整体外观,
 *  所以原核(coreStyle:'raw')也一并退回普通内核。
 *
 *  只盖不写:持久化的 settings 一个字节不动,切回别的视图立刻恢复用户自己的值;面板里
 *  内核色 / 内核不透明度那两行同步锁死(PlayerControls 的 coreLock),避免出现「滑块写着
 *  100% 而魔方是半透明」这种两处不一致。值已经相等时原样返回,保持引用稳定(它进 effect 依赖)。 */
export function withTransCore(s: SimSettings, on: boolean): SimSettings {
  if (!on) return s;
  if (s.coreStyle === 'normal' && s.coreColor === TRANS_CORE.coreColor && s.coreOpacity === TRANS_CORE.coreOpacity) return s;
  return { ...s, coreStyle: 'normal', coreColor: TRANS_CORE.coreColor, coreOpacity: TRANS_CORE.coreOpacity };
}

const STORAGE_KEY = 'sim.settings';
const STUDIO_STORAGE_KEY = 'sim.studio.settings';
const PICTURE_STORAGE_KEY = 'sim.pictureFaces';
let lastSavedPictureFaces: PictureFaces | null = null;

/** Persist the large image payload before closing the editor, so quota/private-mode
 * failures can be shown to the user instead of looking like a successful save. */
export function persistPictureFaces(faces: PictureFaces): boolean {
  const stored = persistItem(PICTURE_STORAGE_KEY, JSON.stringify(faces));
  if (stored) lastSavedPictureFaces = faces;
  return stored;
}

function loadPictureFaces(): PictureFaces {
  try {
    const raw = window.localStorage.getItem(PICTURE_STORAGE_KEY);
    return raw ? normalizePictureFaces(JSON.parse(raw)) : emptyPictureFaces();
  } catch {
    return emptyPictureFaces();
  }
}

export function loadSettings(): SimSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const pictureFaces = loadPictureFaces();
    lastSavedPictureFaces = pictureFaces;
    // The local preview starts with the user's preferences, then keeps its
    // own settings. Its forced switches must not carry over to other players.
    const studio = studioPreview();
    const raw = (studio ? window.localStorage.getItem(STUDIO_STORAGE_KEY) : null)
      ?? window.localStorage.getItem(STORAGE_KEY);
    const preview = studio ? { hands: true, humanoit: true, fullBody: true, faceLabels: false } : {};
    if (!raw) return { ...DEFAULT_SETTINGS, pictureFaces, ...preview };
    const parsed = JSON.parse(raw) as Partial<SimSettings> & { checkeredBg?: boolean; speedVersion?: number };
    const merged = { ...DEFAULT_SETTINGS, ...parsed, pictureFaces };
    // Stored speeds used 120..10 ticks before the 12 TPS range.
    if (!parsed.speedVersion && typeof parsed.speed === 'number')
      merged.speed = simTpsToSpeed(SIM_TICKS_PER_SECOND / (120 - 1.1 * Math.max(0, Math.min(100, parsed.speed))));
    // Upgrade the old core appearance once without changing saved face colours.
    if (parsed.cuberAppearanceVersion !== DEFAULT_SETTINGS.cuberAppearanceVersion) {
      if (parsed.coreColor?.toLowerCase() === '#202020') merged.coreColor = CUBER_APPEARANCE.core;
      merged.cuberAppearanceVersion = DEFAULT_SETTINGS.cuberAppearanceVersion;
    }
    merged.stickerEmission = typeof merged.stickerEmission === 'number' && Number.isFinite(merged.stickerEmission)
      ? Math.max(0, Math.min(100, merged.stickerEmission)) : DEFAULT_SETTINGS.stickerEmission;
    const ghostColors = parsed.ghostFaceColors;
    merged.ghostFaceColors = { ...GHOST_DEFAULT_FACE_COLORS };
    for (const face of GHOST_FACE_LABELS) {
      const color = ghostColors?.[face];
      if (typeof color === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) {
        merged.ghostFaceColors[face] = color;
      }
    }
    // Migrate the old boolean checkeredBg → boardBg (true = the dark twizzle grid;
    // false stays the theme-following solid, i.e. 'auto').
    if (!('boardBg' in parsed) && parsed.checkeredBg) merged.boardBg = 'checkerDark';
    delete (merged as { checkeredBg?: boolean }).checkeredBg;
    // debugCarve was a boolean (carve the puzzle's native element on/off); it's now a
    // 3-way element pick. Old boolean values → reset to 'off'.
    if (typeof merged.debugCarve !== 'string') merged.debugCarve = 'off';
    // debugIsolate: 旧版本无此键 → spread 已给 'off';非法值兜回 'off'。
    if (!['off', 'corner', 'edge', 'center', 'core'].includes(merged.debugIsolate)) merged.debugIsolate = 'off';
    if (typeof merged.debugIsolateIndex !== 'number' || !Number.isInteger(merged.debugIsolateIndex)) merged.debugIsolateIndex = -1;
    // 原核 / logo: 旧版本无此键 → spread 已给默认值;非法值兜回默认。
    if (merged.coreStyle !== 'raw' && merged.coreStyle !== 'normal') merged.coreStyle = 'normal';
    if (merged.logo !== 'site' && merged.logo !== 'gan' && merged.logo !== 'factory' && merged.logo !== 'custom' && merged.logo !== 'none') merged.logo = 'none';
    if (typeof merged.customLogo !== 'string') merged.customLogo = '';
    if (typeof merged.pictureCube !== 'boolean') merged.pictureCube = false;
    merged.roomTheme = normalizeRoomTheme(merged.roomTheme);
    if (merged.roomTheme !== 'off') merged.pictureCube = false;
    if (typeof merged.pictureBaseColors !== 'boolean') merged.pictureBaseColors = false;
    merged.turnSound = parsed.turnSound === true;
    merged.autoUnbox = parsed.autoUnbox === true;
    if (typeof merged.pointerTurns !== 'boolean') merged.pointerTurns = true;
    if (typeof merged.hands !== 'boolean') merged.hands = false;
    for (const key of ['bodyAvatarX', 'bodyAvatarY', 'bodyAvatarZoom'] as const) {
      if (!Number.isFinite(merged[key])) merged[key] = 50;
      merged[key] = Math.max(0, Math.min(100, merged[key]));
    }
    merged.humanoit = merged.humanoit === true;
    if (typeof merged.fullBody !== 'boolean') merged.fullBody = false;
    if (typeof merged.bodyAvatar !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(merged.bodyAvatar) || merged.bodyAvatar.length > 600000) merged.bodyAvatar = '';
    if (!isSkinTone(merged.skinTone)) merged.skinTone = DEFAULT_SKIN_TONE;
    // 指甲配色:非法值兜回默认(色值细校验在 paintNailPolish 入口,这里只保类型)。
    if (typeof merged.nailColor !== 'string') merged.nailColor = '';
    if (typeof merged.nailColorTip !== 'string') merged.nailColorTip = '';
    if (typeof merged.nailShade !== 'number' || !Number.isFinite(merged.nailShade)) merged.nailShade = 50;
    // 内核不透明度 / 贴纸不透明度 / 黑边:旧版本无此键 → spread 已给默认;非法值兜回默认。
    if (typeof merged.coreOpacity !== 'number' || !Number.isFinite(merged.coreOpacity)) merged.coreOpacity = 100;
    if (typeof merged.stickerOpacity !== 'number' || !Number.isFinite(merged.stickerOpacity)) merged.stickerOpacity = 100;
    if (!Number.isFinite(merged.stickerGap)) merged.stickerGap = STICKER_GAP_DEFAULT * 100;
    if (!('stickerGap' in parsed)) {
      // 黑边旧住在图像面板、单独一把 localStorage 键(只作用于伴图)。并进外观设置时把
      // 用户调过的值搬过来 —— 否则改版后滑块无声地跳回默认。判据必须看**原始 parsed**
      // 有没有这个键:merged 已经被 DEFAULT_SETTINGS 补过,永远是个合法数。
      // 这里只读不删:StrictMode 下 useState 初始化跑两遍,删了旧键第二遍就读不到、
      // 迁移结果被第一遍的默认值顶掉。旧键交给 saveSettings 收(那时新值已经落地)。
      const legacy = Number(window.localStorage.getItem('sim.img.outline'));
      if (Number.isFinite(legacy) && legacy > 0) merged.stickerGap = legacy;
    }
    return { ...merged, ...preview };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: SimSettings): boolean {
  if (typeof window === 'undefined') return false;
  const { pictureFaces, ...compactSettings } = s;
  const saved = persistItem(studioPreview() ? STUDIO_STORAGE_KEY : STORAGE_KEY, JSON.stringify({ ...compactSettings, speedVersion: 2 }));
  // Image payloads are large. Slider / camera updates create a new settings object but
  // preserve this nested reference, so only a real upload/remove rewrites the payload.
  if (pictureFaces !== lastSavedPictureFaces) {
    persistPictureFaces(pictureFaces);
  }
  // 黑边的旧单独键已经被 loadSettings 迁进 stickerGap 了(见那边注释),这一刻新值刚落盘 → 收掉。
  try { window.localStorage.removeItem('sim.img.outline'); } catch { /* 无痕模式等,忽略 */ }
  return saved;
}

/** 会员权益只影响实际渲染，不删除用户已经保存在本地的自定义 logo。 */
export function withCustomLogoAccess(s: SimSettings, enabled: boolean): SimSettings {
  return !enabled && s.logo === 'custom' ? { ...s, logo: 'none' } : s;
}

// 把 0~100 → 实际数值。scale 50 = 1.0 (upstream 默认), 范围 0.5 ~ 1.5。
/** 几何映射:每 25 格 ×2,默认(50)= 0.4 与旧线性映射同值(手感不变)。范围 0.1 ~ 1.6
 *  即 0.25×~4×。改几何是因为旧线性区间 0.05~0.75 比例上偏斜(下半程 8 倍、上半程 1.9 倍),
 *  且端点换算成倍率是 1/8、15/8 这种没人记得住的数;几何后两端对称、整数倍、UI 读数干净。 */
function mapSensitivity(v: number): number { return 0.4 * Math.pow(2, (v - 50) / 25); }
/** 拖空白 orbit 用的 radians-per-pixel。v=50 → 0.01 (历史硬编码默认),v∈[0,100] → [0.0025, 0.04]。
 *  NxN/SQ1 共享。Twisty 由 cubing.js 自管不接入。 */
export function mapOrbitK(v: number): number { return mapSensitivity(v) / 40; }
/** SQ1 turn-drag 角速度缩放。v=50 → ~2.13(默认,与几何映射改版前同值),v∈[0,100] → [0.53, 8.53]。
 *  整体放大(/0.75×4,沿用旧线性端点定标)让 turn 跟得上手指 — 原 1:1 polar atan2 实际
 *  拖完一格需要大段位移。贴片不再严格跟手指,符合"灵敏度低 = 转得慢"的 slider 语义。 */
export function mapTurnDragFactor(v: number): number { return mapSensitivity(v) / 0.75 * 4; }
function mapScale(v: number): number { return 0.5 + v / 100; }                  // 0.5 ~ 1.5
function mapPerspective(v: number): number { return 2 + (v / 100) * 8; }        // 2 ~ 10
// upstream cuber 的镜头映射:50 居中,两端到 ±π/2
function mapYaw(v: number): number { return ((v / 50 - 1) * Math.PI) / 2; }     // scene.rotation.y
function mapPitch(v: number): number { return ((1 - v / 50) * Math.PI) / 2; }   // scene.rotation.x
// speed:0=慢 100=快 → 每个公式 token 的 60 Hz 标称 tick 数(越小越快)。
// rAF 按真实 elapsed time 推进;默认 1.0 TPS = 60 ticks,不受显示器刷新率影响。
// export 给 PlayerControls:播放/单步用完自己的播放速度后恢复抽屉值(同一全局 timing.frames)。
export function mapFrames(v: number): number { return simSpeedToTicks(v); }

/** The in-house Three.js engine puzzles (everything that is NOT an order-N NxN cube).
 *  Their geometry is baked at construction with no InstancedRenderer, so style toggles
 *  (立体贴片 / 镂空 / structure colors) are applied generically off userData tags. */
const ENGINE_BODY_PUZZLES = new Set<string>(['sq1', 'sq2', 'sq4', 'ivy', 'dino', 'redi', 'rex', 'heli', 'gear', 'skewb', 'pyraminx', 'pyraminx_duo', 'megaminx', 'fto', 'ghost', 'magic', 'mmagic']);

/** Upstream cuber has ordinary stickered NxN cubes; other puzzle surfaces retain their rig. */
export function cuberLightingActive(puzzle: string | number, coreStyle: SimSettings['coreStyle']): boolean {
  return typeof puzzle === 'number' && puzzle < __PERF_FLAGS.superOrderThreshold && coreStyle === 'normal';
}

type RenderSettings = SimSettings & {
  speedCube?: boolean;
  exploded?: boolean;
  capMark?: ReturnType<typeof capMark>;
};

export function applySettings(world: World, s: RenderSettings, prev?: RenderSettings): void {
  const supports = resolveCaps(world.puzzleKind, s.speedCube ? 'speed' : 'engine', s.exploded).supports;
  const roomsActive = supports.roomCube && roomCubeActive(world.puzzleKind, s.roomTheme);
  const cuberLighting = cuberLightingActive(world.puzzleKind, s.coreStyle) && !roomsActive && !s.speedCube;
  // Room themes temporarily own lighting; their cleanup restores these lights.
  if (!roomsActive) {
    world.ambient.intensity = cuberLighting ? CUBER_APPEARANCE.ambient : Math.PI * 0.75;
    world.directional.intensity = cuberLighting ? CUBER_APPEARANCE.directional : Math.PI * 0.4;
  }
  // 手指(指法演示):意愿写进 world,实际显隐由 world.syncHands 按拼图门控
  // (标准二、三阶);内部已含 resize,所以放最前,后面的 resize 拿到的取景已是最终值。
  // 手模资产先于开关:切资产要销毁重建 rig,先设好再 syncHands 免得建完又拆。
  const handsEnabled = supports.hands && s.hands === true;
  world.setHandsWanted(handsEnabled);
  const characterAvailable = world.puzzleKind === 3 && handsEnabled;
  const fullBody = characterAvailable && s.fullBody === true;
  world.hands?.setHumanoit(characterAvailable && s.humanoit === true, fullBody);
  world.setHandsFullBody(fullBody);
  world.setHandsAvatar(s.bodyAvatar, (s.bodyAvatarX - 50) / 100, (s.bodyAvatarY - 50) / 100, 2 ** ((s.bodyAvatarZoom - 50) / 50));
  const skeletonVisible = supports.handsSkeleton && s.handsSkeleton === true;
  world.hands?.setSkeletonVisible(skeletonVisible);
  world.hands?.setNailsVisible(!skeletonVisible && s.showNails !== false);
  world.hands?.setSkinTone(s.skinTone);
  // 指甲配色(甲油):'' = 自然甲。rig 内部存最后值,手模晚加载时回放。
  world.hands?.setNailPolish(
    s.nailColor ? { color: s.nailColor, tip: s.nailColorTip || '', shade: s.nailShade ?? 50 } : null,
  );
  world.setSmplxBodyVisible(world.puzzleKind === 3 && supports.hands && s.showSmplxBody === true);
  world.controller.sensitivity = mapSensitivity(s.sensitivity);
  world.controller.dragEmpty = s.dragEmpty;
  world.controller.holdPartial = s.holdPartialTurn;
  // 手拧关 → NxN 指针路径只转视角:拖贴纸落到 orbit 分支,单击不派 taps。
  world.controller.turnsLocked = s.pointerTurns === false;
  // 「动画」关 → 手动拖层瞬间吸附(无中间角度);见 Controller.instantTurns。
  world.controller.instantTurns = !s.animatePlayback;
  // 手势能超出滑杆范围。只有初始化或滑杆值变化时才同步，避免旋转视角、
  // 切换指甲等无关设置把特写拉回。忽略手势回写滑杆的取整误差。
  const targetScale = mapScale(s.scale);
  if (prev?.scale !== s.scale && Math.abs(world.scale - targetScale) > 0.006) {
    world.scale = targetScale;
  }
  world.perspective = mapPerspective(s.perspective);
  world.exploded = !!s.exploded;
  // 视角:只在用户实际改 slider 时同步,否则保留 drag-orbit 累积出来的姿态。
  // 首次 apply (prev undefined) 也同步,作为初始姿态。
  // Free orbit while inspecting a mechanism must never become a recorded x/y
  // turn on the first drag after assembly. Keep axes still in slider range.
  const resumeAutoTurn = prev?.exploded && !s.exploded && s.dragEmpty === 'orbit';
  if (!prev || prev.viewAngle !== s.viewAngle || (resumeAutoTurn && Math.abs(world.scene.rotation.y) > Math.PI / 2)) {
    world.scene.rotation.y = mapYaw(s.viewAngle);
  }
  if (!prev || prev.viewGradient !== s.viewGradient || (resumeAutoTurn && Math.abs(world.scene.rotation.x) > Math.PI / 2)) {
    world.scene.rotation.x = mapPitch(s.viewGradient);
  }
  world.scene.updateMatrix();
  // face hints (拖动时浮现的 U/D/L/R/F/B 色板) 跟主 face colors 走。
  world.faceHints.setFaceColors(s.faceColors);
  timing.frames = mapFrames(s.speed);
  // Hint-facelet backdrop color (CSS --background) — shared by the NxN renderer and
  // the generic engine hint so ghosts fade into the page background in both themes.
  const hintBg = typeof window !== 'undefined'
    ? getComputedStyle(document.documentElement).getPropertyValue('--background').trim()
    : '';
  // The clock's optional 3D model has a camera, but no cube sticker or body layers.
  if (puzzleCaps(world.puzzleKind).flat) {
    if (s.speedCube) {
      world.dirty = true;
      world.resize();
    }
    return;
  }

  if (!ENGINE_BODY_PUZZLES.has(world.puzzleKind as string)) {
    // NxN: sticker thickness / hollow / hint / face colors live on the InstancedRenderer.
    const cube = world.cube as import('./engine/nxn/cube').default;
    const pictureActive = supports.pictureCube
      && !roomsActive
      && s.pictureCube === true
      && countPictureFaces(s.pictureFaces) > 0;
    cube.arrow = !cube.isSphere && !s.speedCube && s.arrow && !pictureActive && !roomsActive;
    // 「动画」关 → 撤销/重做也瞬切(手动转/拖/单击各自路径已 fast)。
    cube.twister.instantTurns = !s.animatePlayback;
    cube.instancedRenderer.thickness = supports.thickness && s.thickness;
    cube.instancedRenderer.stickerEmission = cuberLighting
      ? s.stickerEmission / 100 : 0;
    const coreColor = supports.coreColor ? s.coreColor : DEFAULT_SETTINGS.coreColor;
    cube.instancedRenderer.setCoreAppearance(coreColor, cuberLighting ? CUBER_APPEARANCE.specular : COLORS.Gray);
    cube.instancedRenderer.hollow = supports.hollow && s.hollow;
    cube.instancedRenderer.hint = supports.hint && s.hint && !handsEnabled && !roomsActive;
    if (hintBg) cube.instancedRenderer.setHintBackdrop(hintBg);
    // 内核色: frame (CORE + CORE_BASIC,前者 Phong 后者 Basic) + 内层 slice 填充板共享
    Cubelet.CORE.color.set(coreColor);
    Cubelet.CORE_BASIC.color.set(coreColor);
    Cubelet._PANEL_MAT.color.set(coreColor);
    // 贴纸不透明度 + 黑边(缝宽):InstancedRenderer 特性,仅 NxN。
    cube.instancedRenderer.stickerOpacity = supports.coreFinish ? Math.min(1, Math.max(0, s.stickerOpacity / 100)) : 1;
    cube.instancedRenderer.stickerGap = supports.coreFinish ? Math.min(0.9, Math.max(0, s.stickerGap / 100)) : STICKER_GAP_DEFAULT;
    // Mirror Cube colours: 'single' = one raw-body colour (solve by shape), 'six' =
    // standard sticker scheme. Kept separate from the NxN coreStyle/faceColors so
    // switching back to a normal cube restores the user's NxN scheme.
    const mirrorSingle = cube.isMirror && (s.mirrorColorMode ?? 'single') === 'single';
    const faces = mirrorSingle ? mirrorFaces(s.mirrorColor ?? MIRROR_DEFAULT_COLOR) : s.faceColors;
    cube.instancedRenderer.setFaceColors(faces);
    // Structure-coloring overlay (NxN path). MUST run after the block above — it
    // re-sets frame/inner materials every call (the `hollow` setter writes
    // unconditionally), so applying here captures the fresh base + restores it
    // correctly. No-op when off.
    // Sphere's coloured shell is the raw shader material itself. Never replace it
    // with a debug material, including when an older NxN setting is still enabled.
    if (supports.structureColor) applyDebugStructureColors(world.cube, s.debugStructureColor);
    // 原核 (raw/stickerless body). Applied LAST so it overrides the frame/inner material
    // that hollow + structure-color just set (raw wins when on). Off-state restores the
    // hollow-appropriate material. Super-order cubes no-op inside setRawCore.
    //
    // Mirror cube grooves are gated by coreStyle:
    //  - 普通: raw gold/colour body + independent 内核色 grooves (border=1, gold + dark gaps).
    //  - 原核: grooves follow the body colour (border=0, seamless) — 内核色跟随镜面配色;
    //          the faceless centre cubie falls back to the mirror colour too.
    // Single mode is always raw; 原核 also switches six-colour mode to a seamless raw body.
    const mirrorRaw = cube.isMirror && s.coreStyle === 'raw';
    const rawOn = cube.isSphere || (cube.isMirror ? (mirrorSingle || s.coreStyle === 'raw') : (s.coreStyle === 'raw'));
    const rawBorder = !cube.isSphere && cube.isMirror && s.coreStyle === 'normal';
    const rawCoreColor = mirrorRaw ? (s.mirrorColor ?? MIRROR_DEFAULT_COLOR) : coreColor;
    cube.instancedRenderer.setRawCore(rawOn, faces, rawCoreColor, rawBorder);
    if (!supports.stickering) {
      cube.instancedRenderer.setStickering(null);
      cube.instancedRenderer.setFaceColorOverride(null);
      cube.instancedRenderer.setStickerPreview(null);
    }
    if (!prev
      || prev.pictureBaseColors !== s.pictureBaseColors
      || prev.coreColor !== s.coreColor) {
      cube.instancedRenderer.setPictureBaseColors(supports.pictureCube && s.pictureBaseColors, coreColor);
    }
    // 顶面 U 中心 logo(仅 NxN 奇数阶有正中心块;偶数阶在 setLogo 内部隐藏)。
    if (!supports.pictureCube || !prev
      || prev.pictureCube !== s.pictureCube
      || prev.roomTheme !== s.roomTheme
      || prev.pictureFaces !== s.pictureFaces) {
      cube.instancedRenderer.setPictureFaces(
        pictureActive ? s.pictureFaces : null,
        () => { world.dirty = true; },
      );
    }
    const logoSrc = s.logo === 'site' ? SITE_LOGO_SRC : s.logo === 'gan' ? GAN_LOGO_SRC
      : s.logo === 'factory' && !s.speedCube ? s.capMark?.src : s.logo === 'custom' ? s.customLogo : '';
    cube.setLogo(supports.logo && !pictureActive && !roomsActive && logoSrc
      ? loadLogoTexture(logoSrc, () => { world.dirty = true; }) : null, s.logo === 'factory' ? s.capMark?.tint : undefined);
  } else {
    if (world.cube instanceof GhostCube) {
      world.cube.setFaceColors(s.ghostFaceColors ?? GHOST_DEFAULT_FACE_COLORS);
    }
    // In-house engine puzzles (SQ1 / Ivy / Dino / Redi / Rex / Heli / Skewb): their
    // sticker thickness + body materials are baked at construction (no InstancedRenderer),
    // so 立体贴片 / 镂空 / structure-colors are applied generically off userData tags.
    applyStickerThickness(world.cube, supports.thickness && s.thickness);
    // 原核 (raw/stickerless body): generic across the in-house engines — paints each
    // body from its sibling stickers' colors + hides the tiles. Raw > debug > hollow.
    applyEngineBodyOverlay(world.cube, supports.hollow && s.hollow, supports.structureColor && s.debugStructureColor, supports.coreColor && s.coreStyle === 'raw', supports.coreColor ? s.coreColor : undefined);
    applyHintFacelets(world.cube, supports.hint && s.hint, hintBg);
  }
  // 内核透明度在两族引擎的材质/overlay 都落定后统一应用:NxN 走有序 x-ray
  // 道次,其余拼图按 simRole 克隆块身材质,不会污染共用的贴纸侧材质。
  applyCoreOpacity(world.cube, supports.coreOpacity ? s.coreOpacity : 100);
  // Carve: hide one move's moving group to inspect the core + neighbours' inner walls.
  // The UI offers a uniform 挖角/挖面/挖棱 pick on every puzzle, but the engine carves
  // only the puzzle's NATIVE turning element today (setCarve is a boolean; the element
  // is intrinsic). So we carve iff the picked element matches the native one — a
  // non-native pick is a placeholder until per-element carving lands. NxN / SQ1 declare
  // no carve element → always off. Native element is the single source in simCaps.
  const nativeCarve = puzzleCaps(world.puzzleKind).carve ?? null;
  (world.cube as { setCarve?: (on: boolean) => void })
    .setCarve?.(s.debugCarve !== 'off' && s.debugCarve === nativeCarve);
  // Isolate: keep one piece kind, hide the rest (inverse of carve); the index picks a
  // single piece of that kind or −1 = all. Only puzzles that declare isolate specs +
  // implement setIsolate respond; the kind is gated to a declared spec and the index
  // clamped to its count so a stale/unsupported pick is a safe no-op (null = show all).
  const isolateSpecs = puzzleCaps(world.puzzleKind).isolate ?? [];
  const isolateSpec = s.debugIsolate !== 'off'
    ? isolateSpecs.find((x) => x.kind === s.debugIsolate) ?? null : null;
  const isolateKind = isolateSpec ? isolateSpec.kind : null;
  const isolateIndex = isolateSpec && s.debugIsolateIndex >= 0 && s.debugIsolateIndex < isolateSpec.count
    ? s.debugIsolateIndex : -1;
  (world.cube as { setIsolate?: (kind: IsolateKind | null, index: number) => void })
    .setIsolate?.(isolateKind, isolateIndex);
  world.dirty = true;
  world.cube.dirty = true;
  world.resize();
}

/** 把视角姿态(整体朝向 / 平移 / 缩放 / 透视)硬复位到 `s` 对应值,无视 applySettings 的
 *  prev-diff 保留逻辑。「恢复默认」要连用户拖出来的朝向 / 平移 / 缩放一起清掉 —— 这些
 *  直接写在 world.scene.rotation / panX/Y / scale 上(不进 settings),光把 settings 重置
 *  成默认值时若 viewAngle/viewGradient 已等于默认,applySettings 会跳过、留住旧姿态。 */
export function resetWorldView(world: World, s: SimSettings): void {
  world.scene.rotation.set(mapPitch(s.viewGradient), mapYaw(s.viewAngle), 0);
  world.scene.updateMatrix();
  world.panX = 0;
  world.panY = 0;
  world.scale = mapScale(s.scale);
  world.perspective = mapPerspective(s.perspective);
  world.dirty = true;
  world.resize();
}

/** 右侧数字框的真实单位显示:滑条内部值恒为 0..100(存储/引擎映射不变),
 *  仅数字框按 to/from 换算显示与输入。传对象须是稳定引用(模块常量),
 *  否则每次渲染新建会把 draft-重置 effect 打成每帧执行,清掉用户输入中的草稿。 */
export interface SliderUnit {
  /** 0..100 → 真实单位值 */
  to: (v: number) => number;
  /** 真实单位值 → 0..100(可越界,Slider 只 clamp 不 round,保留小数以精确回显) */
  from: (n: number) => number;
  min: number;
  max: number;
  step: number;
  decimals: number;
  rangeInUnits?: boolean;
  /** 单位后缀(× / °),不设则不显示 */
  suffix?: string;
}

/** 滑条右侧那个可打字的数字框 —— 编辑期存 draft 字符串,失焦 / Enter 提交,Escape 还原。
 *  Slider、视角盘度数框、外观区的百分比行(PlayerControls PercentRow)共用这一份。
 *
 *  `display` 与 `commit(n)` 都在**显示单位**下(°/×/mm/%),内部值(0..100 等)的换算
 *  归调用方;commit 返回回显值,round / 往返归一在那里做 —— 提交后若内部值没变(父组件
 *  不重渲染),回显仍能归位。 */
export function ValueField({ display, decimals, min, max, step, suffix, disabled, commit }: {
  display: number;
  decimals: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  disabled?: boolean;
  commit: (n: number) => number;
}) {
  const fmt = useCallback((v: number): string => v.toFixed(decimals), [decimals]);
  const [draft, setDraft] = useState<string>(() => fmt(display));
  useEffect(() => { setDraft(fmt(display)); }, [display, fmt]);
  const submit = () => {
    const n = Number(draft);
    if (!Number.isFinite(n)) { setDraft(fmt(display)); return; }
    setDraft(fmt(commit(Math.max(min, Math.min(max, n)))));
  };
  return (
    <span className="sim-slider-valwrap">
      <input
        type="number"
        className="sim-slider-val"
        min={min}
        max={max}
        step={step}
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={submit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          else if (e.key === 'Escape') { setDraft(fmt(display)); (e.target as HTMLInputElement).blur(); }
        }}
      />
      {suffix ? <span className="sim-slider-unit">{suffix}</span> : null}
    </span>
  );
}

export function Slider({ label, value, onChange, disabled, title, unit }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; title?: string; unit?: SliderUnit }) {
  const range = unit?.rangeInUnits ? unit : undefined;
  return (
    <Tooltip content={title ?? ''}>{tip => <label {...tip} className={'sim-slider' + (disabled ? ' sim-slider--disabled' : '')} aria-disabled={disabled || undefined}>
      <div className="sim-slider-row">
        <span>{label}</span>
        <ValueField
          display={unit ? unit.to(value) : value}
          decimals={unit ? unit.decimals : 0}
          min={unit ? unit.min : 0}
          max={unit ? unit.max : 100}
          step={unit ? unit.step : 1}
          suffix={unit?.suffix}
          disabled={disabled}
          commit={(n) => {
            const raw = unit ? unit.from(n) : n;
            // 有 unit 时内部值保留小数(仅 clamp,不 round):每 1 内部格 = 1.8°(角度)等 > 1 显示单位,
            // 若量化成整数 0..100,输入 30° 会存成 33 再回显 31°。保留小数让 to(from(n)) 精确往返。
            const clamped = unit ? Math.max(0, Math.min(100, raw)) : Math.max(0, Math.min(100, Math.round(raw)));
            if (clamped !== value) onChange(clamped);
            return unit ? unit.to(clamped) : clamped;
          }}
        />
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={unit ? unit.to(value).toFixed(unit.decimals) + (unit.suffix ?? '') : undefined}
        min={range?.min ?? 0}
        max={range?.max ?? 100}
        step={range?.step}
        value={range ? range.to(value) : value}
        disabled={disabled}
        onChange={(e) => onChange(range ? range.from(e.target.valueAsNumber) : e.target.valueAsNumber)}
      />
    </label>}</Tooltip>
  );
}

/** 视角盘旁的精确度数框:复用 Slider 的 unit 往返(打 30 正好 30 —— 只 clamp 不 round,
 *  保留小数让 to(from(n)) 精确回显)。无 range,窄框专供 OrbitPad 使用。 */
function PadNumberField({ label, value, onChange, unit, title }: {
  label: string; value: number; onChange: (v: number) => void; unit: SliderUnit; title?: string;
}) {
  return (
    <Tooltip content={title ?? ''}>{tip => <label {...tip} className="sim-orbit-field">
      <span>{label}</span>
      <ValueField
        display={unit.to(value)}
        decimals={unit.decimals}
        min={unit.min}
        max={unit.max}
        step={unit.step}
        suffix={unit.suffix}
        commit={(n) => {
          const clamped = Math.max(0, Math.min(100, unit.from(n)));
          if (clamped !== value) onChange(clamped);
          return unit.to(clamped);
        }}
      />
    </label>}</Tooltip>
  );
}

/** 视角盘(平面直角坐标系):把「左右 / 上下」两条滑条合成一个可拖圆点 —— 盘内位置 = 当前朝向,
 *  十字轴过原点(中心 = 正前方 0°/0°)。右侧配两个精确度数框(可打字,打 30 正好 30)。
 *
 *  纯显示层的符号约定 —— 右 = 正(看右面)、上 = 正(俯视 bird's-eye)。底层 3D 旋转
 *  (world.scene.rotation / cubing.js cameraLongitude·Latitude)完全不动:盘只把内部
 *  0..100 的 viewAngle/viewGradient 映到画面坐标,度数框按传入的 unit 换算显示。
 *
 *    padX = (50 − viewAngle)/50       viewAngle    = clamp(50 − padX·50, 0..100)
 *    padY = (50 − viewGradient)/50    viewGradient = clamp(50 − padY·50, 0..100)
 *  padX/padY ∈ [−1,1],+X 右、+Y 屏幕上方。默认 (30,33) → 圆点落在右上、显示 +36° / +31°。
 *  显示度数 = pad·(90 引擎 / pitch;180 twisty yaw),与传入 unit 一致(线性同号)。 */
export function OrbitPad({
  xValue, yValue, onChange, xLabel, yLabel, xUnit, yUnit, xTitle, yTitle,
}: {
  xValue: number; yValue: number;
  /** 一次性更新两轴(x=viewAngle, y=viewGradient,均 0..100)。必须两轴同发:拖动时两轴
   *  在同一 handler 里变,若拆成两个 set(...spread settings) 调用,后者会用旧快照盖掉前者。 */
  onChange: (x: number, y: number) => void;
  xLabel: string; yLabel: string;
  xUnit: SliderUnit; yUnit: SliderUnit;
  xTitle?: string; yTitle?: string;
}) {
  const t = useT();
  const padRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const padX = (50 - xValue) / 50;
  const padY = (50 - yValue) / 50;
  const leftPct = ((padX + 1) / 2) * 100;
  const topPct = ((1 - padY) / 2) * 100;   // padY=+1(上)→ 0% 顶

  const applyPointer = useCallback((clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = r.width ? (clientX - r.left) / r.width : 0.5;   // 0..1
    const ny = r.height ? (clientY - r.top) / r.height : 0.5;
    const pX = Math.max(-1, Math.min(1, nx * 2 - 1));
    const pY = Math.max(-1, Math.min(1, 1 - ny * 2));          // 屏幕上 → +Y
    onChange(
      Math.max(0, Math.min(100, 50 - pX * 50)),
      Math.max(0, Math.min(100, 50 - pY * 50)),
    );
  }, [onChange]);

  // 拖动跟到 window:指针移出盘外仍持续更新(只 clamp 到边),松开即停。
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const move = (e: PointerEvent) => { if (draggingRef.current) applyPointer(e.clientX, e.clientY); };
    const up = () => { draggingRef.current = false; };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [applyPointer]);

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    applyPointer(e.clientX, e.clientY);
  };

  // 方向键微调:每步 1 内部格(引擎 ≈ 1.8°)。右 = 正 = viewAngle 减小;上 = 正 = viewGradient 减小。
  const onKeyDown = (e: React.KeyboardEvent) => {
    let dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -1;
    else if (e.key === 'ArrowRight') dx = 1;
    else if (e.key === 'ArrowUp') dy = 1;
    else if (e.key === 'ArrowDown') dy = -1;
    else return;
    e.preventDefault();
    onChange(
      Math.max(0, Math.min(100, xValue - dx)),
      Math.max(0, Math.min(100, yValue - dy)),
    );
  };

  return (
    <div className="sim-orbit">
      <Tooltip content={t('拖动圆点，调整视角', 'Drag the dot to adjust the view')}>{tip => <div {...tip}
        ref={padRef}
        className="sim-orbit-pad"
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        role="application"
        tabIndex={0}
        aria-label={xLabel + ' / ' + yLabel}
      >
        <span className="sim-orbit-axis sim-orbit-axis-x" />
        <span className="sim-orbit-axis sim-orbit-axis-y" />
        <span className="sim-orbit-directions" aria-hidden="true">
          <span className="sim-orbit-top">{t('俯视', 'Above')}</span>
          <span className="sim-orbit-left">{t('左侧', 'Left')}</span>
          <span className="sim-orbit-right">{t('右侧', 'Right')}</span>
          <span className="sim-orbit-bottom">{t('仰视', 'Below')}</span>
        </span>
        <span className="sim-orbit-dot" style={{ left: `${leftPct}%`, top: `${topPct}%` }} />
      </div>}</Tooltip>
      <div className="sim-orbit-fields">
        <PadNumberField label={xLabel} value={xValue} onChange={(v) => onChange(v, yValue)} unit={xUnit} title={xTitle} />
        <PadNumberField label={yLabel} value={yValue} onChange={(v) => onChange(xValue, v)} unit={yUnit} title={yTitle} />
      </div>
    </div>
  );
}

export function Toggle({ label, value, onChange, disabled, title, tooltip }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; title?: string; tooltip?: string }) {
  const control = <BoolToggle label={label} value={value} onChange={onChange} disabled={disabled} />;
  const description = tooltip ?? title;
  return description
    ? <Tooltip content={description}>{tip => <span {...tip} className="sim-toggle">{control}</span>}</Tooltip>
    : <span className="sim-toggle">{control}</span>;
}

interface KeymapModalProps {
  pocket?: boolean;
  doubleClickReset?: boolean;
  open: boolean;
  onClose: () => void;
  keymap: Record<string, KeyMove>;
  onKeymapChange: (km: Record<string, KeyMove>) => void;
  onResetKeymap: () => void;
}

export function KeymapModal({ pocket = false, doubleClickReset = false, open, onClose, keymap, onKeymapChange, onResetKeymap }: KeymapModalProps) {
  const t = useT();
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const { motionRef, close } = useDialogMotion(onClose, { enabled: open });
  const backdropProps = useModalBackdrop(close);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingCode) setEditingCode(null);
        else close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, editingCode]);

  if (!open) return null;
  const title = t('快捷键', 'Shortcuts');

  return createPortal(
    <div ref={motionRef} className="sim-keymap-modal-backdrop" {...backdropProps}>
      <div className="sim-keymap-modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="sim-keymap-modal-head">
          <h2>{title}</h2>
          <ClearButton variant="standalone" ariaLabel={t('关闭', 'Close')} onClick={close} />
        </header>
        <div className="sim-keymap-modal-body">
          <div className="sim-keymap-hint">
            {editingCode
              ? t(`为 ${keyLabel(editingCode)} 键选择动作 (ESC 取消)`, `Choose move for ${keyLabel(editingCode)} (ESC to cancel)`)
              : t('点击键盘格修改对应快捷键', 'Click a key to rebind')}
          </div>

          <div className="sim-keyboard">
            {KEYBOARD_ROWS.map((row, ri) => (
              <div key={ri} className="sim-keyboard-row">
                {row.map((code) => {
                  const binding = keymap[code];
                  const m = binding && (!pocket || pocketKeyboardMove(binding.sign)) ? binding : undefined;
                  const editing = editingCode === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      className={'sim-key' + (editing ? ' editing' : '') + (!m ? ' empty' : '')}
                      onClick={() => setEditingCode(editing ? null : code)}
                    >
                      <span className="sim-key-label">{keyLabel(code)}</span>
                      <span className="sim-key-move">{m ? displayMove(m) : ''}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {editingCode && (
            <div className="sim-keymap-picker">
              {KEYMAP_GROUPS.filter(g => !pocket || g.moves.some(m => pocketKeyboardMove(m.sign))).map((g) => (
                <div key={g.zh} className="sim-keymap-picker-group">
                  <div className="sim-keymap-title">{tr(g)}</div>
                  <div className="sim-keymap-picker-row">
                    {g.moves.map((m) => (
                      <button
                        key={displayMove(m)}
                        type="button"
                        className="sim-keymap-picker-btn"
                        onClick={() => {
                          onKeymapChange({ ...keymap, [editingCode]: m });
                          setEditingCode(null);
                        }}
                      >{displayMove(m)}</button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="sim-keymap-picker-actions">
                <button
                  type="button"
                  className="sim-keymap-picker-clear"
                  disabled={!keymap[editingCode]}
                  onClick={() => {
                    const next = { ...keymap };
                    delete next[editingCode];
                    onKeymapChange(next);
                    setEditingCode(null);
                  }}
                >{t('清除该键', 'Clear this key')}</button>
                <button
                  type="button"
                  className="sim-keymap-picker-cancel"
                  onClick={() => setEditingCode(null)}
                >{t('取消', 'Cancel')}</button>
              </div>
            </div>
          )}

          <div className="sim-keymap-misc">
            <span>{t('其它 (固定):', 'Misc (fixed):')}</span>
            <span>{t('撤销', 'Undo')} <Keycap>Ctrl</Keycap>+<Keycap>Z</Keycap> <Keycap>⌫</Keycap></span>
            <span>{t('重做', 'Redo')} <Keycap>Ctrl</Keycap>+<Keycap>Y</Keycap></span>
          </div>

          <div className="sim-keymap-title" style={{ marginTop: 12 }}>{t('鼠标 / 触控板', 'Mouse / trackpad')}</div>
          <div className="sim-mouse-help">
            <div>
              <span className="sim-mouse-op">{t('单击 sticker', 'Click a sticker')}</span>
              <span className="sim-mouse-act">{t('转该 sticker 所在切片', 'Rotate the slice through it')}</span>
            </div>
            <div>
              <span className="sim-mouse-op">&nbsp;&nbsp;{t('— U 面 → z 切片', '— U face → z slice')}</span>
              <span className="sim-mouse-act">{pocket ? t('最前一行 = F，最后一行 = B', 'Front row = F, back row = B') : t('点最前一行 = F,中央 = S,最后 = B', 'front row = F, middle = S, back = B\'')}</span>
            </div>
            <div>
              <span className="sim-mouse-op">&nbsp;&nbsp;{t('— F / R 面 → y 切片', '— F / R face → y slice')}</span>
              <span className="sim-mouse-act">{pocket ? t('上排 = U，下排 = D', 'Top row = U, bottom row = D') : t('点最上 = U,中央 = E,最下 = D', 'top = U, middle = E, bottom = D\'')}</span>
            </div>
            <div>
              <span className="sim-mouse-op"><Keycap>Shift</Keycap> {t('+ 单击 / 右键单击', '+ click / right click')}</span>
              <span className="sim-mouse-act">{t('逆时针', 'Counter-clockwise')}</span>
            </div>
            {!pocket && <div>
              <span className="sim-mouse-op"><Keycap>Alt</Keycap> {t('+ 单击 / 拖动', '+ click / drag')}</span>
              <span className="sim-mouse-act">{t('宽层转动 (深度=宽度):内层 → Rw/3Lw/...,中线 → x/y/z', 'Wide turn (depth = width): inner → Rw/3Lw/..., center → x/y/z')}</span>
            </div>}
            <div>
              <span className="sim-mouse-op">{t('拖动 sticker', 'Drag sticker')}</span>
              <span className="sim-mouse-act">{t('沿手势方向转该层', 'Rotate slice along drag direction')}</span>
            </div>
            <div>
              <span className="sim-mouse-op">{t('拖动空白', 'Drag empty area')}</span>
              <span className="sim-mouse-act">{t('整体旋转视角', 'Rotate whole cube')}</span>
            </div>
            {doubleClickReset && <div>
              <span className="sim-mouse-op">{t('双击魔方旁的空白处', 'Double-click the empty area beside the puzzle')}</span>
              <span className="sim-mouse-act">{t('重置视角', 'Reset view')}</span>
            </div>}
            <div>
              <span className="sim-mouse-op">{t('滚轮', 'Wheel')}</span>
              <span className="sim-mouse-act">{t('缩放', 'Zoom')}</span>
            </div>
          </div>

          <button type="button" className="sim-keymap-reset" onClick={onResetKeymap}>
            {t('恢复默认', 'Reset defaults')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
