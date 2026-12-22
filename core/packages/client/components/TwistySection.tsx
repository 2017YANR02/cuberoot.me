'use client';

import { useState, useRef, useEffect, useMemo, type MutableRefObject } from 'react';
import { userErrorMessage } from '@/lib/user-error';
import { Move } from 'cubing/alg';
import { parseNativePuzzleAlg } from '@cuberoot/puzzle-solvers/native-puzzle-model';
import type { PgInteractionPuzzleId } from '@cuberoot/puzzle-solvers/native-puzzles';
import WebGL from 'three/addons/capabilities/WebGL.js';
import NativePuzzleControls, { type NativeDragDepth } from './NativePuzzleControls';
import { attachNativePgMoveAppend } from './puzzle-models/gestures/nativePgMoveAppend';
import FaceOverlay, { type FaceTable } from './FaceOverlay';
import ReconPlayOverlay from './recon/ReconPlayOverlay';
import { applyTwistyCoreOpacity } from './twistyCoreOpacity';
import { simSpeedToTps, uniformSimTimeline } from '@/lib/sim_timing';
import { pgAlgError } from '@/lib/pg-alg-validation';
import type { TwistyPlaybackPlayer } from '@/lib/twisty-playback';
import {
  setNativePgSoftwareView, supportsNativePgSoftware3D, type NativePgSoftwareView,
} from '@/lib/native-pg-software-view';
import { tr } from '@/i18n/tr';
import { applyFreeOrbitDelta, ORBIT_K } from '@/app/[lang]/sim/engine/viewControls';
import { bindTrackpadZoom, wheelZoomFactor } from '@/lib/cube-trackpad';
import { useT } from '@/hooks/useT';
import './TwistySection.css';

// Pyraminx 4 vertex 方向。screenSlot mode:字母 (U/L/R/B) 不绑定具体 vertex,
// 改成按屏幕方位自动分配 — visible vertex 屏幕 y 最小拿 U,剩下按 x asc 拿 L/R,
// invisible(背面)拿 B。用户拖动让 cube 翻面时,字母无缝跟着屏幕方位走。
// vertex 几何:regular tetrahedron 单位 vertex,1 个 +Y 顶 + 3 个 y=-1/3 azimuth 60/180/300。
const PYRA_FACES: FaceTable = [
  { letter: 'U', normal: [0, 1, 0] },
  { letter: 'L', normal: [-Math.sqrt(6) / 3, -1 / 3, Math.sqrt(2) / 3] },
  { letter: 'R', normal: [Math.sqrt(6) / 3, -1 / 3, Math.sqrt(2) / 3] },
  { letter: 'B', normal: [0, -1 / 3, -2 * Math.sqrt(2) / 3] },
];

// Skewb = cube 几何,轴对齐 normal。
// 顺序 [U, F, R, ...] 是 screenSlot mode 的 slotLetters 约定:
//   slot 0 = 屏幕顶 (U),slot 1 = 屏幕左 (F),slot 2 = 屏幕右 (R)。
// 整体转 (y/x) 后 letter 仍 U/F/R 钉在屏幕方位,不跟 piece 走。
const SKEWB_FACES: FaceTable = [
  { letter: 'U', normal: [0, 1, 0] },
  { letter: 'F', normal: [0, 0, 1] },
  { letter: 'R', normal: [1, 0, 0] },
  { letter: 'L', normal: [-1, 0, 0] },
  { letter: 'B', normal: [0, 0, -1] },
  { letter: 'D', normal: [0, -1, 0] },
];

// Megaminx 12 面 — 顶环 U/F/R/BR/BL/L 顺时针;底环 D/BF/DBR/DR/DL/DBL 对称。
// 标签命名跟 normal 的真实映射需 playwright 校准。
// 几何:dodecahedron 的面中心在 +Y 顶面 + 5 个 polar≈63.435° (= atan(2))、azimuth 0/72/144/216/288;底环 negate。
const MEGA_PHI = Math.atan(2); // polar angle from +Y axis to top-ring face
const MEGA_SIN = Math.sin(MEGA_PHI), MEGA_COS = Math.cos(MEGA_PHI);
function megaTop(deg: number): [number, number, number] {
  const t = deg * Math.PI / 180;
  return [MEGA_SIN * Math.sin(t), MEGA_COS, MEGA_SIN * Math.cos(t)];
}
function neg(v: [number, number, number]): [number, number, number] { return [-v[0], -v[1], -v[2]]; }
const MEGA_U_N: [number, number, number] = [0, 1, 0];
const MEGA_F_N = megaTop(0);
const MEGA_R_N = megaTop(72);
const MEGA_BR_N = megaTop(144);
const MEGA_BL_N = megaTop(216);
const MEGA_L_N = megaTop(288);
const MEGA_FACES: FaceTable = [
  { letter: 'U', normal: MEGA_U_N },
  { letter: 'F', normal: MEGA_F_N },
  { letter: 'R', normal: MEGA_R_N },
  { letter: 'BR', normal: MEGA_BR_N },
  { letter: 'BL', normal: MEGA_BL_N },
  { letter: 'L', normal: MEGA_L_N },
  { letter: 'D', normal: neg(MEGA_U_N) },
  { letter: 'BF', normal: neg(MEGA_F_N) },
  // dodecahedron 12 face 两两 dual:R↔DBL, L↔DBR, BR↔DL, BL↔DR
  // (playwright 校准: alg="DL" 让屏幕左下蓝色面动, alg="DR" 让右下米色面动)
  { letter: 'DBL', normal: neg(MEGA_R_N) },
  { letter: 'DL', normal: neg(MEGA_BR_N) },
  { letter: 'DR', normal: neg(MEGA_BL_N) },
  { letter: 'DBR', normal: neg(MEGA_L_N) },
];

const FACE_TABLES: Record<string, FaceTable | undefined> = {
  skewb: SKEWB_FACES,
  pyraminx: PYRA_FACES,
  megaminx: MEGA_FACES,
  '3x3x3': SKEWB_FACES,
};

// Camera-distance ↔ Scale-slider (0..100) mapping for the cubing.js TwistyPlayer —
// ONE source of truth shared by the settings effect and the wheel/pinch zoom handler.
const CAM_DIST_MIN = 3, CAM_DIST_MAX = 9; // cameraDistance: closest (scale 100) .. farthest (scale 0)
const scaleToDist = (scale: number): number => CAM_DIST_MAX - (scale / 100) * (CAM_DIST_MAX - CAM_DIST_MIN);
const distToScale = (d: number): number => Math.max(0, Math.min(100, Math.round(((CAM_DIST_MAX - d) / (CAM_DIST_MAX - CAM_DIST_MIN)) * 100)));
const clampDist = (d: number): number => Math.max(CAM_DIST_MIN, Math.min(CAM_DIST_MAX, d));

/** sim PuzzleSettings 透传过来,只用其中跟 TwistyPlayer 能映射的字段。
 *  字段说明:
 *  - scale 0..100 → cameraDistance (反向):upstream cuber 50=1.0,这里映 [3, 9]
 *  - viewAngle 0..100 → cameraLongitude:0/100 = ±180°,50 = 0
 *  - viewGradient 0..100 → cameraLatitude:0/100 = ±90°,50 = 0
 *    (跟 SettingDrawer mapYaw/mapPitch 同方向)
 *  - speed 0..100 → exact [0.5, 6] TPS; every expanded Move/Pause leaf is one beat
 *  - hint → hintFacelets 'floating' / 'none'
 */
export interface TwistySettings {
  scale: number;
  viewAngle: number;
  viewGradient: number;
  speed: number;
  hint: boolean;
  /** /sim only: opacity of the non-sticker foundation. Other callers default to 100%. */
  coreOpacity?: number;
  /** 'orbit' = 自由 orbit (默认 cubing.js 行为);'rotate' = pointerup 后 snap cameraLat/Long 到 90° 整数倍 */
  dragEmpty?: 'orbit' | 'rotate' | 'view';
  /** 背面视图小窗 → cubing.js 原生 backView 'top-right' / 'none' */
  backView?: boolean;
  /** 'moves' (默认) = cubing.js setupAnchor 'start';'algorithm' = 'end' (从 setup·alg⁻¹ 播到 setup) */
  playbackMode?: 'moves' | 'algorithm';
  /** 锁定滚轮、触屏缩放。模拟页的触控板捏合仍可调整大小。 */
  lockView?: boolean;
  /** 常显方位字母:true → FaceOverlay 字母常驻,false → 完全不显示(拖动也不浮现)。
   *  字母的唯一开关,对齐引擎路径。仅有 FACE_TABLES 的拼图(skewb / pyraminx / megaminx)生效。 */
  faceLabels?: boolean;
  /** 手拧:false = 指针不能拧动拼图(tap/拖转层被吞),视角旋转 / 缩放照常。
   *  缺省(undefined)= 可拧,旧调用方行为不变。 */
  pointerTurns?: boolean;
}

/** Twisty 播放器区域——动态导入 cubing 库，用构造函数 API 创建（对齐 legacy） */
export default function TwistySection({
  puzzle, puzzleDescription, nativePuzzleId, scramble, alg, playerRef, onPlayerChange, fillPane = false, twistOnClick = false, onUserMove, onScaleChange, settings, backView, playbackMode, hideControls = false, externalControls = false, trackpadZoom = false, viewResetVersion = 0, experimentalStickering, fallbackMoves,
}: {
  puzzle: string;
  /** cubing.js PuzzleGeometry description string (e.g. "c e 0"). When set, the
   *  player renders this puzzle via `experimentalPuzzleDescription` and ignores
   *  `puzzle` — lets /sim show any PuzzleGeometry puzzle (alpha.twizzle.net/explore
   *  set) with no in-house engine. See app/[lang]/sim/pgCatalog.ts. */
  puzzleDescription?: string;
  /** Validated native model with accessible controls and a real layer-drag adapter. */
  nativePuzzleId?: PgInteractionPuzzleId;
  scramble: string;
  alg: string;
  /** 撑满父容器（左栏分栏模式），否则走原 inline 固定宽模式 */
  fillPane?: boolean;
  /** 强制 cubing.js 原生 backView ('top-right' / 'none')，独立于 settings。
   *  undefined = 不接管(走 settings.backView,如 /sim);true/false = 强制开关(recon)。 */
  backView?: boolean;
  /** Explicit setup anchor for callers without /sim settings (for example recon). */
  playbackMode?: 'moves' | 'algorithm';
  /** 隐藏 cubing.js 原生底部控制条(controlPanel:'none'),改用画面内播放/暂停浮层。
   *  嵌成绩弹窗预览时用,详情/提交页默认 false(保留原生 scrubber/play)。 */
  hideControls?: boolean;
  /** /sim supplies the shared PlaybackBar and paints the canvas background.
   *  Unlike hideControls, this mode does not add a preview play overlay. */
  externalControls?: boolean;
  /** /sim offers deliberate trackpad pinch zoom alongside the scale slider. */
  trackpadZoom?: boolean;
  /** Forces the camera home even when the view sliders are already at their defaults. */
  viewResetVersion?: number;
  /** Publish replacements as well as initial readiness to external controls. */
  onPlayerChange?: (player: TwistyPlaybackPlayer | null) => void;
  /** 启用 tap-to-twist:cubing.js 默认 movePressInput="auto" 实际关闭点击转面;
   *  传 true 改成 "basic",DragTracker → raycastMove → experimentalAddMove 链路接通。
   *  对齐 alpha.twizzle.net/explore 行为。 */
  twistOnClick?: boolean;
  /** Native move families with editor-notation labels for manual turns in the 2D fallback. */
  fallbackMoves?: readonly { move: string; label: string }[];
  /** 用户在 player 上 tap/拖动产生 move 时回调。包装了 model.experimentalAddMove,
   *  press handler 走 raycast → addMove → 我们这里截到 move 文本。
   *  程序化设 alg/setup 走 model.alg.set 不经 addMove,不会误触发。 */
  onUserMove?: (moveText: string, anchoredSetup?: { setup: string }) => string | void;
  /** wheel / 双指捏合缩放产生的新 scale (0..100) 回调 — sim 把它写回 settings.scale,
   *  让缩放持久化 + Scale 滑条同步 (对齐 NxN/engine 的 syncScaleToSettings)。 */
  onScaleChange?: (scale: number) => void;
  /** sim 的 PuzzleSettings 子集:scale / yaw / pitch / speed / hint。
   *  其它 NxN-only 项 (thickness / hollow / arrow / coreColor / faceColors) 不传。 */
  settings?: TwistySettings;
  /** 按阶段展示色块(cubing.js 原生 experimentalStickering,如 'OLL'/'Cross')。
   *  undefined = 不接管(保持 player 默认 full);仅 cubing.js 注册了 stickerings
   *  的拼图(megaminx / fto / 3x3 等)有效,其它拼图传了也只是 console.warn + 全暗。 */
  experimentalStickering?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  playerRef?: MutableRefObject<any>;
}) {
  const t = useT();
  const nativeInputValid = useMemo(() => {
    if (!nativePuzzleId) return true;
    try {
      parseNativePuzzleAlg(nativePuzzleId, scramble);
      parseNativePuzzleAlg(nativePuzzleId, alg);
      return true;
    } catch { return false; }
  }, [nativePuzzleId, scramble, alg]);
  const nativeInputValidRef = useRef(nativeInputValid);
  useEffect(() => { nativeInputValidRef.current = nativeInputValid; }, [nativeInputValid]);
  const [nativeDragDepth, setNativeDragDepth] = useState<NativeDragDepth>('auto');
  const nativeDragDepthRef = useRef(nativeDragDepth);
  useEffect(() => { nativeDragDepthRef.current = nativeDragDepth; }, [nativeDragDepth]);
  useEffect(() => {
    setNativeDragDepth('auto');
    nativeDragDepthRef.current = 'auto';
  }, [nativePuzzleId]);
  // Decide before constructing the first player: a failed 3D scene cannot provide
  // its initial-object promise, while the native SVG player needs no WebGL context.
  const [use2D, setUse2D] = useState<boolean | null>(null);
  const software3D = use2D === true && externalControls && supportsNativePgSoftware3D(nativePuzzleId);
  const [softwareStatus, setSoftwareStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const softwareViewRef = useRef<NativePgSoftwareView | null>(null);
  const softwareSettingsRef = useRef(settings);
  const webglCheckedRef = useRef(false);
  const [fallbackTurnAmount, setFallbackTurnAmount] = useState(1);
  useEffect(() => {
    if (webglCheckedRef.current) return;
    webglCheckedRef.current = true;
    setUse2D(!WebGL.isWebGL2Available());
  }, []);
  // NOTE: 用 state 而非 ref 存构造函数——确保 import 完成后触发重渲染
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [Ctor, setCtor] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerInstRef = useRef<any>(null);
  // player 重建 nonce — 每次构造新 player +1,settings effect 依赖它就能在 player
  // 刚生成时立刻把 settings 同步过去(否则 settings 引用没变 effect 不重跑)
  const [playerNonce, setPlayerNonce] = useState(0);
  // hideControls(成绩弹窗预览)时用画面内浮层按钮播放,playing 由 cubing.js playingInfo 同步。
  const [playing, setPlaying] = useState(false);
  const onPlayerChangeRef = useRef(onPlayerChange);
  useEffect(() => { onPlayerChangeRef.current = onPlayerChange; }, [onPlayerChange]);
  const onUserMoveRef = useRef(onUserMove);
  useEffect(() => { onUserMoveRef.current = onUserMove; }, [onUserMove]);
  const onScaleChangeRef = useRef(onScaleChange);
  useEffect(() => { onScaleChangeRef.current = onScaleChange; }, [onScaleChange]);
  // True while a 2-finger pinch-zoom is in progress (until ALL fingers lift) — the
  // skewb pixel-drag handler stands down so a pinch never commits y/x rotations.
  const pinchingRef = useRef(false);
  // Last-applied camera distance. cubing's `cameraDistance` is WRITE-ONLY (its getter
  // throws), so we mirror every write here to read the current zoom for wheel/pinch.
  const liveDistRef = useRef<number>(6);
  // 锁定大小位置 → 禁 wheel / pinch 缩放。用 ref 让 lockView 一变不必重挂监听(deps 只 player/puzzle)。
  const lockViewRef = useRef(false);
  useEffect(() => { lockViewRef.current = !!settings?.lockView; }, [settings?.lockView]);
  // 常显方位字母 → FaceOverlay 初始可见性(live 切换走下方独立 effect)。
  const faceLabelsRef = useRef(false);
  useEffect(() => { faceLabelsRef.current = !!settings?.faceLabels; }, [settings?.faceLabels]);
  // 手拧锁 → addMove wrap 里吞掉指针产生的 move。用 ref 让开关一变不必重建 player。
  const pointerTurnsRef = useRef(true);
  useEffect(() => { pointerTurnsRef.current = settings?.pointerTurns !== false; }, [settings?.pointerTurns]);
  const dragEmptyRef = useRef<'orbit' | 'rotate' | 'view'>('orbit');
  useEffect(() => { dragEmptyRef.current = settings?.dragEmpty ?? 'orbit'; }, [settings?.dragEmpty]);
  // cubing.js clamps requested camera latitude to +/-90 degrees. In pure-view mode
  // we leave its camera fixed and accumulate the same drag deltas on the Three.js
  // puzzle root instead, where both axes are genuinely unbounded.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const freeViewObjectRef = useRef<any>(null);
  const freeViewOrientationRef = useRef<[number, number, number, number]>([1, 0, 0, 0]);
  const simTimingEnabled = settings != null;
  const [pgInputError, setPgInputError] = useState<string | null>(null);
  const pgInputValidRef = useRef(false);

  // NOTE: 自动加载 cubing 库——import 完成后 setCtor 触发重渲染
  useEffect(() => {
    if (!Ctor) {
      import('cubing/twisty').then((mod) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const C = (mod as any).TwistyPlayer || (mod as any).default;
        setCtor(() => C); // NOTE: 用函数式 setState，避免 React 尝试调用构造函数
      }).catch(err => console.warn('Failed to load cubing library:', err));
    }
  }, [Ctor]);

  // 创建 player——只在 ctor / puzzle / twistOnClick / fillPane 变化时重建,
  // 不依赖 scramble/alg,避免每次 alg 变就 rebuild 闪烁。
  useEffect(() => {
    if (!Ctor || use2D === null || !containerRef.current) return;
    const container = containerRef.current;
    container.innerHTML = '';
    const playerInit: Record<string, unknown> = {
      experimentalSetupAlg: (puzzleDescription && !nativePuzzleId) || !nativeInputValid ? '' : scramble,
      alg: (puzzleDescription && !nativePuzzleId) || !nativeInputValid ? '' : alg,
      controlPanel: externalControls || hideControls || !nativeInputValid ? 'none' : 'bottom-row',
    };
    if (externalControls) playerInit.background = 'none';
    if (use2D) playerInit.visualization = '2D';
    // PuzzleGeometry puzzle (explore set) → set the description and omit `puzzle`
    // entirely (mirrors alpha.twizzle.net/explore's `delete config.puzzle`).
    if (puzzleDescription) playerInit.experimentalPuzzleDescription = puzzleDescription;
    else playerInit.puzzle = puzzle;
    if (twistOnClick && !use2D) playerInit.experimentalMovePressInput = 'basic';
    const player = new Ctor(playerInit);
    // timestamp is a player setter, not a constructor config option. /sim starts
    // at setup instead of resolving cubing.js's default timestamp to the end.
    if (externalControls) player.timestamp = 0;
    playerInstRef.current = player;
    setPlayerNonce((n) => n + 1);
    // Legacy native controls keep their existing appearance. /sim inherits the
    // page theme and lets its canvas container own every background choice.
    if (!externalControls) player.style.colorScheme = 'light';


    // onUserMove hook: 包 model.experimentalAddMove。cubing.js 的 press handler
    // (Twisty3DPuzzleWrapper.raycastMove) 是唯一会调到 model.experimentalAddMove
    // 的入口;我们设 alg/setup 走 model.alg.set 不经 addMove。
    // 用 onUserMoveRef 避免每次 prop 变都重新 wrap。
    // 修饰键 → cubing.js 内置:shift = 2nd slice (wide/layer), ctrl = rotation, right-click = invert。
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model = (player as any).experimentalModel;
    const stopNativeAppend = nativePuzzleId && model
      ? attachNativePgMoveAppend(model, nativePuzzleId, {
        enabled: () => pointerTurnsRef.current && nativeInputValidRef.current,
        current: () => playerInstRef.current === player,
        onMove: (text, anchoredSetup) => {
          if (anchoredSetup) return onUserMoveRef.current?.(text, anchoredSetup);
          return onUserMoveRef.current?.(text);
        },
      })
      : undefined;
    if (!nativePuzzleId && model && typeof model.experimentalAddMove === 'function') {
      const orig = model.experimentalAddMove.bind(model);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      model.experimentalAddMove = (mv: any, opts?: unknown) => {
        // 手拧锁(设置面板「手拧」关):raycast 照常跑,但吞掉 move —— 拼图不动、
        // 不记步。这是 tap/拖转层的唯一入口(程序化 alg 走 model.alg.set 不经此),
        // 相机 orbit 与它无关 → 视角照常可拖。
        if (pointerTurnsRef.current === false || !nativeInputValidRef.current) return;
        const text = typeof mv === 'string' ? mv : (mv?.toString?.() ?? String(mv));
        if (puzzleDescription && !nativePuzzleId) {
          // Do not publish a pointer-generated move to the URL before validating it.
          return model.kpuzzle.get().then((kpuzzle: { algToTransformation: (alg: string) => unknown }) => {
            if (playerInstRef.current !== player || !pgInputValidRef.current) return;
            const error = pgAlgError(kpuzzle, text);
            if (error) { setPgInputError(error); return; }
            setPgInputError(null);
            onUserMoveRef.current?.(text);
            return orig(mv, opts);
          }).catch((error: unknown) => {
            if (playerInstRef.current === player) setPgInputError(userErrorMessage(error, { zh: '魔方状态解析失败，请检查输入。', en: 'Could not parse cube notation. Check your input.' }));
          });
        }
        try { onUserMoveRef.current?.(text); } catch { /* swallow */ }
        return orig(mv, opts);
      };
    }

    // Pyraminx tip 支持:cubing.js stickerDat.axis 里只有 face 轴 (F/D/L/R 内部) +
    // 4 个 corner-axis (内部大写 FRL/DRF/DFL/DLR,通过 spinmatch 映回外部 u/l/r/b LAYER move),
    // 没有 tip 轴。raycast 点贴近 tip 时它返回的是 layer 小写,而我们想要 tip 大写。
    // wrap getClosestMoveToAxis:hit point 距某 tip vertex 足够近 (<阈值) 时,把 layer
    // 升级为 tip;外部 family 大小写映射:u↔U / l↔L / r↔R / b↔B。
    //
    // 三段式触控:面中心 → F (big corner / 3-layer);近角 → u/l/r/b (layer / 2-layer);
    // 贴顶点 → U/L/R/B (tip / 1-layer)。
    if (!use2D && puzzle === 'pyraminx') {
      // Pyraminx tip 三段判定:
      //   - F-center 朝外距 ≈ 0.39 (world after PG_SCALE=0.5)
      //   - 大边 mid 距 ≈ 0.7-0.9
      //   - 顶点 (corner vertex) ≈ 1.0+
      // cubing.js stickerDat 没有 tip 轴,但有 4 face 轴 + 4 corner 轴 (内部 FRL/DRF/DFL/DLR
      // → notationToExternal 通过 layer map 项 u→FRL/l→FLD/r→FDR/b→DLR 返回小写 layer)。
      // 默认 click:hit 越接近顶点 → corner 轴胜 → 返回小写 u/l/r/b (layer)。
      // 这里 wrap:小写 layer + hit |point| 大 (世界半径 > TIP_THRESHOLD) = 用户点 tip
      // 区域 → 升 family 为大写 U/L/R/B,在 pyraminxFamilyMap 映为内部 tip frl/fld/...
      // depth=secondSlice (shift) 走 wide ≠ tip,depth=rotation (ctrl) 走 Uv 等。两者直透。
      const LAYER_TO_TIP: Record<string, string> = { u: 'U', l: 'L', r: 'R', b: 'B' };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (async () => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const obj: any = await player.experimentalCurrentThreeJSPuzzleObject();
          if (!obj || playerInstRef.current !== player) return;
          const origClosest = obj.getClosestMoveToAxis?.bind(obj);
          if (typeof origClosest !== 'function') return;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          obj.getClosestMoveToAxis = (point: any, transformations: { invert: boolean; depth?: string }) => {
            const ret = origClosest(point, transformations);
            if (!ret) return ret;
            if (transformations.depth != null && transformations.depth !== 'none') return ret;
            const family: string = ret.move?.family ?? ret.move?.quantum?.family;
            if (!LAYER_TO_TIP[family]) return ret;
            // hit point 距原点 (世界坐标)。Pyraminx 渲染下 PG_SCALE=0.5,顶点 world 距
            // 约 1.0-1.2。 阈值 0.95 = 命中点贴顶点附近 (内 1/4 高度) → tip。
            const d2 = point.x * point.x + point.y * point.y + point.z * point.z;
            if (d2 < 0.90) return ret;
            const tipFam = LAYER_TO_TIP[family];
            try {
              const tipMv = ret.move.modified({ family: tipFam });
              return { move: tipMv, order: ret.order };
            } catch { return ret; }
          };
        } catch { /* dispose / 切 puzzle: 静默回退 */ }
      })();
    }

    if (fillPane) {
      // NOTE: fillPane 模式——ResizeObserver 把像素尺寸直接写入 player，
      // 避免 TwistyPlayer WebGL canvas 在 zoom/resize 时错位（百分比 height 不触发内部 repaint）
      const syncSize = () => {
        const w = container.offsetWidth;
        const h = container.offsetHeight;
        if (w > 0 && h > 0) {
          player.style.width = `${w}px`;
          player.style.height = `${h}px`;
        }
      };
      syncSize();
      const ro = new ResizeObserver(syncSize);
      ro.observe(container);
      container.appendChild(player);
      if (playerRef) playerRef.current = player;
      onPlayerChangeRef.current?.(player);
      return () => {
        ro.disconnect();
        stopNativeAppend?.();
        if (playerRef) playerRef.current = null;
        onPlayerChangeRef.current?.(null);
        playerInstRef.current = null;
      };
    } else {
      player.style.width = '100%';
      player.style.maxWidth = '400px';
      player.style.margin = '12px 0';
      container.appendChild(player);
      if (playerRef) playerRef.current = player;
      onPlayerChangeRef.current?.(player);
      return () => {
        stopNativeAppend?.();
        if (playerRef) playerRef.current = null;
        onPlayerChangeRef.current?.(null);
        playerInstRef.current = null;
      };
    }
    // 故意只在结构性 prop 变 (puzzle / Ctor / fillPane / twistOnClick) 时重建。
    // scramble/alg/puzzleDescription 走下面的 setter 路径,不触发重建。
    // puzzleDescription 不入 deps:改 cut 深度时原地 set(见下方 effect),不重建 player。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Ctor, puzzle, nativePuzzleId, fillPane, twistOnClick, hideControls, externalControls, use2D]);

  // Keep the native model/controller as the sole timeline, but display its real
  // 3D geometry through the CPU projection when a GPU context is unavailable.
  // The SVG host owns its scene and never asks the 2D player for a WebGL vantage.
  useEffect(() => {
    const player = playerInstRef.current;
    const host = containerRef.current;
    if (!software3D || !nativePuzzleId || !player || !host) return;
    let current = true;
    let view: NativePgSoftwareView | undefined;
    setSoftwareStatus('loading');
    // Captures/companion must not mistake the hidden timeline's 2D SVG for the
    // visible view while its geometry is still loading.
    setNativePgSoftwareView(player, { getSvg: () => null, updateSettings() {}, dispose() {} });
    void import('./puzzle-models/nativePgSvgView').then(({ attachNativePgSvgView }) => {
      if (!current || playerInstRef.current !== player) return undefined;
      return attachNativePgSvgView(host, player, nativePuzzleId, {
        settings: () => softwareSettingsRef.current,
        trackpadZoom,
        depth: () => nativeDragDepthRef.current,
        enabled: () => pointerTurnsRef.current && nativeInputValidRef.current,
        current: () => current && playerInstRef.current === player,
        onScaleChange: (scale) => onScaleChangeRef.current?.(scale),
        label: t('立体魔方', '3D puzzle'),
      });
    }).then((next) => {
      if (!next) return;
      if (!current || playerInstRef.current !== player) { next.dispose(); return; }
      view = next;
      softwareViewRef.current = next;
      setNativePgSoftwareView(player, next);
      setSoftwareStatus('ready');
    }).catch((error: unknown) => {
      if (!current || playerInstRef.current !== player) return;
      console.warn('[sim] Native compatibility 3D view failed:', error);
      setNativePgSoftwareView(player, null);
      setSoftwareStatus('failed');
    });
    return () => {
      current = false;
      setNativePgSoftwareView(player, null);
      if (softwareViewRef.current === view) softwareViewRef.current = null;
      view?.dispose();
    };
  }, [software3D, nativePuzzleId, playerNonce, t, trackpadZoom]);

  useEffect(() => {
    softwareSettingsRef.current = settings && backView !== undefined ? { ...settings, backView } : settings;
    softwareViewRef.current?.updateSettings();
  }, [settings, backView]);

  // puzzleDescription 原地同步 — 改 cut 深度(Puzzle Cuts 编辑器)时不重建 player,
  // 对齐 alpha.twizzle.net/explore 的丝滑切割:只把新 description set 到已存在的 player。
  // experimentalPuzzleDescription 是 write-only setter(getter 抛错,同 cameraDistance),
  // cubing.js 原地重建 3D 模型、保留 canvas/scene → 无空屏闪烁。
  // 新建 player 时创建 effect 已用当前 description 构造,prevNonce 守卫跳过二次重建。
  const prevDescRef = useRef<string | undefined>(undefined);
  const prevDescNonceRef = useRef<number>(-1);
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player) return;
    if (prevDescNonceRef.current !== playerNonce) {
      prevDescNonceRef.current = playerNonce;
      prevDescRef.current = puzzleDescription;
      return;
    }
    if (puzzleDescription === prevDescRef.current) return;
    prevDescRef.current = puzzleDescription;
    if (!puzzleDescription) return;
    try {
      player.experimentalModel.animationTimelineLeavesRequest.set([]);
      player.alg = '';
      player.experimentalSetupAlg = '';
      player.experimentalPuzzleDescription = puzzleDescription;
    } catch { /* parser 拒绝就忽略 */ }
  }, [puzzleDescription, playerNonce]);

  // backView prop 强制接管 cubing.js 原生背面视图(recon 用)。undefined 时不碰,
  // 让 settings.backView 那条路径(/sim)负责。
  useEffect(() => {
    if (use2D !== false || backView === undefined) return;
    const player = playerInstRef.current;
    if (!player) return;
    try { player.backView = backView ? 'top-right' : 'none'; } catch { /* */ }
  }, [backView, playerNonce, use2D]);

  // hideControls 浮层:订阅 cubing.js playingInfo → 同步本地 playing(驱动浮层图标)。
  useEffect(() => {
    if (!hideControls) return;
    const player = playerInstRef.current;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const info = (player as any)?.experimentalModel?.playingInfo;
    if (!info || typeof info.addFreshListener !== 'function') return;
    const onPlaying = (v: { playing?: boolean }) => setPlaying(!!v?.playing);
    info.addFreshListener(onPlaying);
    return () => { try { info.removeFreshListener(onPlaying); } catch { /* */ } };
  }, [playerNonce, hideControls]);

  // alg 同步 — player.alg 是 attribute setter,内部 model.alg.set 对相同输入
  // 做对比 (Alg.toString === current.toString) 不会重 trigger,所以这里直接赋值即可。
  // user tap → wrap → 父级 onAlgChange → prop alg 回流后这里 set,parser 等价
  // → cubing.js no-op,不会拨回 timeline。
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || (puzzleDescription && !nativePuzzleId) || !nativeInputValid) return;
    try { player.alg = alg; } catch { /* parser 拒绝就忽略 */ }
  }, [alg, puzzleDescription, nativeInputValid, nativePuzzleId]);

  // PG validation in cubing.js is asynchronous; catching attribute setters cannot
  // catch CurrentPatternProp failures. Validate before publishing either input.
  useEffect(() => {
    const player = playerInstRef.current;
    pgInputValidRef.current = false;
    setPgInputError(null);
    if (!player || !puzzleDescription || nativePuzzleId || !nativeInputValid) return;
    let current = true;
    void player.experimentalModel.kpuzzle.get().then((kpuzzle: { algToTransformation: (alg: string) => unknown }) => {
      if (!current || playerInstRef.current !== player) return;
      const error = pgAlgError(kpuzzle, scramble) ?? pgAlgError(kpuzzle, alg);
      setPgInputError(error);
      pgInputValidRef.current = !error;
      player.experimentalSetupAlg = error ? '' : scramble;
      player.alg = error ? '' : alg;
    }).catch((error: unknown) => {
      if (current && playerInstRef.current === player) setPgInputError(userErrorMessage(error, { zh: '魔方状态解析失败，请检查输入。', en: 'Could not parse cube notation. Check your input.' }));
    });
    return () => { current = false; };
  }, [alg, scramble, puzzleDescription, playerNonce, nativeInputValid, nativePuzzleId]);

  // /sim defines TPS per expanded notation leaf, independent of turn angle.
  // cubing.js defaults a double turn to 1.5× a quarter turn, so supply a custom
  // one-second-per-leaf timeline and let tempoScale convert that baseline to TPS.
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || !simTimingEnabled || !nativeInputValid) return;
    let current = true;
    void import('cubing/alg').then(async ({ Alg, Move, Pause }) => {
      let timelineAlg = alg;
      if (puzzleDescription && !nativePuzzleId) {
        const kpuzzle = await player.experimentalModel.kpuzzle.get();
        if (pgAlgError(kpuzzle, scramble) || pgAlgError(kpuzzle, alg)) timelineAlg = '';
      }
      if (!current || playerInstRef.current !== player) return;
      try {
        const leaves = [...new Alg(timelineAlg).expand().childAlgNodes()]
          .filter((node) => node instanceof Move || node instanceof Pause);
        player.experimentalModel.animationTimelineLeavesRequest.set(uniformSimTimeline(leaves));
      } catch { /* parser rejects incomplete live input */ }
    }).catch(() => { /* invalid puzzle geometry is reported by input validation */ });
    return () => { current = false; };
  }, [alg, scramble, puzzleDescription, playerNonce, simTimingEnabled, nativeInputValid, nativePuzzleId]);

  // setup 同步 — 同上但走 experimentalSetupAlg。
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || (puzzleDescription && !nativePuzzleId) || !nativeInputValid) return;
    try { player.experimentalSetupAlg = scramble; } catch { /* ignore */ }
  }, [scramble, puzzleDescription, nativeInputValid, nativePuzzleId]);

  // A partial or invalid native algorithm keeps the last legal picture and cannot
  // reach the upstream animation expander, including through its own play button.
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || !nativePuzzleId) return;
    if (!nativeInputValid) { try { player.pause(); } catch { /* disposed */ } }
    player.controlPanel = externalControls || hideControls || !nativeInputValid ? 'none' : 'bottom-row';
  }, [nativePuzzleId, nativeInputValid, hideControls, externalControls, playerNonce]);

  // 按阶段展示色块 — cubing.js 原生 experimentalStickering。依赖 playerNonce:
  // player 重建(换拼图)后默认回 full,非 full 值要立刻补挂。undefined = 不接管。
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || experimentalStickering === undefined) return;
    try { player.experimentalStickering = experimentalStickering; } catch { /* ignore */ }
  }, [experimentalStickering, playerNonce]);

  // settings 同步:把 yaw/pitch/scale/speed/hint 映到 TwistyPlayer 属性。
  // 跟 SettingDrawer 里 NxN 的 applySettings 行为一致 — 滑条 0..100 同一坐标系。
  // viewAngle/viewGradient 只在 slider 真变化或 player 重建时同步,
  // 否则保留 cubing.js drag 累积出来的姿态 (跟 NxN orbit 同款)。
  // 视角完全由 settings.viewAngle/viewGradient 驱动(SimPage 的 defaultViewFor 已按拼图 +
  // 渲染器把开局默认写进 settings:megaminx 0/30、pyraminx 30/30、skewb 30/30、fto 30/0),
  // 这里不再对个别拼图硬编 twizzle 朝向。用户手拖 cube 后 cubing.js 自累积姿态,只在
  // slider 真变或 player 重建时才回写(prevYaw/Pitch 门控)。
  const prevYawRef = useRef<number | null>(null);
  const prevPitchRef = useRef<number | null>(null);
  const prevNonceRef = useRef<number>(-1);
  const prevViewResetVersion = useRef(viewResetVersion);
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || !settings) return;
    try { player.tempoScale = simSpeedToTps(settings.speed); } catch { /* */ }
    // Setup and playback stay on the shared model in both visualizations.
    try { player.experimentalSetupAnchor = settings.playbackMode === 'algorithm' ? 'end' : 'start'; } catch { /* */ }
    const resetRequested = prevViewResetVersion.current !== viewResetVersion;
    prevViewResetVersion.current = viewResetVersion;
    if (use2D !== false) {
      if (resetRequested) softwareViewRef.current?.resetView?.();
      return;
    }
    const yawDeg = ((settings.viewAngle - 50) / 50) * 180;
    const pitchDeg = ((50 - settings.viewGradient) / 50) * 90;
    const dist = scaleToDist(settings.scale);
    const isNewPlayer = prevNonceRef.current !== playerNonce;
    const yawChanged = prevYawRef.current !== settings.viewAngle;
    const pitchChanged = prevPitchRef.current !== settings.viewGradient;
    if (resetRequested || (!isNewPlayer && (yawChanged || pitchChanged))) {
      resetFreeViewRoot();
    }
    if (resetRequested || isNewPlayer || yawChanged) {
      try { player.cameraLongitude = yawDeg; } catch { /* */ }
    }
    if (resetRequested || isNewPlayer || pitchChanged) {
      try { player.cameraLatitude = pitchDeg; } catch { /* */ }
    }
    try { player.cameraDistance = dist; liveDistRef.current = dist; } catch { /* */ }
    try { player.hintFacelets = settings.hint ? 'floating' : 'none'; } catch { /* */ }
    try { player.backView = settings.backView ? 'top-right' : 'none'; } catch { /* */ }
    prevYawRef.current = settings.viewAngle;
    prevPitchRef.current = settings.viewGradient;
    prevNonceRef.current = playerNonce;
  }, [settings?.viewAngle, settings?.viewGradient, settings?.scale, settings?.speed, settings?.hint, settings?.backView, settings?.playbackMode, settings, playerNonce, use2D, viewResetVersion]);

  // Recon and other lightweight callers do not pass a full settings object. An
  // explicit prop still needs to drive cubing.js's setup anchor in that path.
  useEffect(() => {
    const player = playerInstRef.current;
    if (!player || !playbackMode) return;
    try { player.experimentalSetupAnchor = playbackMode === 'algorithm' ? 'end' : 'start'; } catch { /* */ }
  }, [playbackMode, playerNonce]);

  const coreOpacity = settings?.coreOpacity ?? 100;
  const coreOpacityEnabled = settings != null;
  useEffect(() => {
    const player = playerInstRef.current;
    if (use2D !== false || !player || !coreOpacityEnabled) return;
    let current = true;
    void applyTwistyCoreOpacity(player, coreOpacity, () => current).catch(() => {
      // cubing.js internals can change independently; visibility still falls back to
      // its supported foundationDisplay path inside the helper.
    });
    return () => { current = false; };
  }, [coreOpacity, coreOpacityEnabled, playerNonce, puzzleDescription, use2D]);

  // 实时整体转 commit:user 拖动 cube,累积旋转 ≥ 对称阈值时自动 commit alg + camera reset。
  // 视觉无缝要求:commit 瞬间 cube state + camera 同步切换,绕过 cubing.js 的
  // experimentalAddMove(它 set catchUpMove → 触发 backwards 动画导致回弹)。
  // 改成:直接 `player.alg = newAlg` + `timestampRequest.set('end')` + sync camera reset,
  // 三件事同一 paint frame。
  //
  // axis 取自该 puzzle 顶点 / 面中心的单位向量,每帧投影 camera 旋转到这根轴累积。
  //
  // 现状(2026-05-19):cubing.js camera 是 2-DOF orbit(yaw + pitch,无 roll),只能
  // 表达绕 +Y 轴的整体转。pyraminx 非 +Y 顶点(L/R/B)对应的转动需 roll,任何 (lat,lon)
  // 拖动产生的瞬时旋转轴在 L/R/B 上的投影都接近 0(几何上正交),accumulator 永远积不起来。
  // 所以这里 pyraminx 只接 U-vertex(+Y);Lv/Rv/Bv 要支持需自己接管 input + 用
  // experimentalSetupTransformation 把朝向塞进 cube state,绕开 cubing.js camera 限制。
  type AxisCfg = { name: string; axis: [number, number, number]; moveCW: string; moveCCW: string };
  type RotateCfg = { thresholdDeg: number; axes: AxisCfg[] };
  const ROTATE_CONFIG: Record<string, RotateCfg> = {
    // U-vertex / +Y;校准 (.tmp/png/pyra_lon-119_v2 vs pyra_lon0_alg-RLUUvi):Uv' = R_y(+120°)
    pyraminx: { thresholdDeg: 120, axes: [{ name: 'U', axis: [0, 1, 0], moveCW: 'Uv', moveCCW: "Uv'" }] },
    // 校准 (.tmp/png/mega_lon-71_alg-RU vs mega_lon0_alg-RUUvi)
    megaminx: { thresholdDeg: 72, axes: [{ name: 'U', axis: [0, 1, 0], moveCW: 'Uv', moveCCW: "Uv'" }] },
    kilominx: { thresholdDeg: 72, axes: [{ name: 'U', axis: [0, 1, 0], moveCW: 'Uv', moveCCW: "Uv'" }] },
    // skewb 走自己的 pixel-based effect (横/纵两轴 80px = 1 commit),不在这里配。
    // (this entry kept empty 以让 ROTATE_CONFIG['skewb'] 仍存在供 algToOrientation 等用)
    skewb: { thresholdDeg: 90, axes: [] },
  };
  const currentAlgRef = useRef(alg);
  useEffect(() => { currentAlgRef.current = alg; }, [alg]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const faceOverlayRef = useRef<any>(null);
  function quatMulRaw(a: number[], b: number[]): [number, number, number, number] {
    return [
      a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
    ];
  }
  function quatAxisAngleRaw(a: [number, number, number], rad: number): [number, number, number, number] {
    const h = rad / 2, s = Math.sin(h);
    return [Math.cos(h), a[0] * s, a[1] * s, a[2] * s];
  }
  // 扫 alg token → 累积 cube state quat。moveCW (`y`) = R_axis(-thr),moveCCW (`y'`) = R_axis(+thr)
  // (sign 校准:y' 让 +Z piece 走到 +X,= R_y(+90°);y 反向。)
  function algToOrientation(algStr: string, cfg: { thresholdDeg: number; axes: { axis: [number, number, number]; moveCW: string; moveCCW: string }[] }): [number, number, number, number] {
    let orient: [number, number, number, number] = [1, 0, 0, 0];
    const tokens = algStr.trim().split(/\s+/).filter(Boolean);
    const D2R = Math.PI / 180;
    for (const tok of tokens) {
      for (const ax of cfg.axes) {
        const thr = cfg.thresholdDeg * D2R;
        let angle = 0;
        if (tok === ax.moveCW) angle = -thr;
        else if (tok === ax.moveCCW) angle = thr;
        else if (tok === ax.moveCW + '2' || tok === ax.moveCCW + '2') angle = 2 * thr;
        else continue;
        const q = quatAxisAngleRaw(ax.axis, angle);
        orient = quatMulRaw(q, orient);
        break;
      }
    }
    return orient;
  }
  function combinedOverlayOrientation(algStr: string): [number, number, number, number] {
    const cfg = ROTATE_CONFIG[puzzle] ?? { thresholdDeg: 0, axes: [] };
    return quatMulRaw(freeViewOrientationRef.current, algToOrientation(algStr, cfg));
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function syncFreeViewObject(obj: any): void {
    try {
      obj.updateMatrix?.();
      obj.updateMatrixWorld?.(true);
      freeViewOrientationRef.current = [
        obj.quaternion.w,
        obj.quaternion.x,
        obj.quaternion.y,
        obj.quaternion.z,
      ];
      faceOverlayRef.current?.setCubeOrientation(combinedOverlayOrientation(currentAlgRef.current));
      obj.scheduleRenderCallback?.();
    } catch { /* cubing.js object was replaced while an async update was settling */ }
  }
  function resetFreeViewRoot(): void {
    const obj = freeViewObjectRef.current;
    freeViewOrientationRef.current = [1, 0, 0, 0];
    if (obj) {
      try {
        obj.rotation.set?.(0, 0, 0);
        if (typeof obj.rotation.set !== 'function') {
          obj.rotation.x = 0; obj.rotation.y = 0; obj.rotation.z = 0;
        }
        syncFreeViewObject(obj);
        return;
      } catch { /* stale object */ }
    }
    try { faceOverlayRef.current?.setCubeOrientation(combinedOverlayOrientation(currentAlgRef.current)); } catch { /* */ }
  }
  // 任何 alg 变化 → 重算 orient → 推 overlay。URL load / commit / 手输都过这条 path。
  useEffect(() => {
    if (use2D !== false) return;
    const cfg = ROTATE_CONFIG[puzzle];
    if (!cfg) return;
    const orient = quatMulRaw(freeViewOrientationRef.current, algToOrientation(alg, cfg));
    try { faceOverlayRef.current?.setCubeOrientation(orient); } catch { /* */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alg, puzzle, playerNonce, use2D]);

  // cubing.js clamps OrbitCoordinatesRequest to latitude +/-90 degrees and wraps
  // longitude. For the simulator's pure View mode (and Drag turn off), intercept
  // only the orbit-control requests produced during a pointer gesture and apply
  // their deltas to the puzzle Object3D. Camera settings, zoom, taps and raycasting
  // keep using cubing.js normally.
  useEffect(() => {
    if (use2D !== false) return;
    const host = containerRef.current;
    const player = playerInstRef.current;
    if (!host || !player) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sceneModel = (player as any).experimentalModel?.twistySceneModel;
    const request = sceneModel?.orbitCoordinatesRequest;
    if (!request || typeof request.set !== 'function' || !sceneModel?.orbitCoordinates) return;

    let live = true;
    let activePointer = -1;
    let ownsOrbit = false;
    let moved = false;
    let releaseTimer: number | null = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let obj: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let originalClosest: ((...args: any[]) => any) | null = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let wrappedClosest: ((...args: any[]) => any) | null = null;
    const originalSet = request.set.bind(request);
    const freeEnabled = (): boolean => (
      dragEmptyRef.current === 'view' || pointerTurnsRef.current === false
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const objectPromise: Promise<any> = player.experimentalCurrentThreeJSPuzzleObject()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then((nextObj: any) => {
        if (!live || playerInstRef.current !== player) return null;
        obj = nextObj;
        freeViewObjectRef.current = nextObj;
        nextObj.rotation.set?.(0, 0, 0);
        syncFreeViewObject(nextObj);

        // PG3D chooses a move by dotting the world-space ray hit with local puzzle
        // axes. Once the root is rotated, convert that hit back to root-local space
        // so click-to-turn still selects the visible face.
        if (typeof nextObj.getClosestMoveToAxis === 'function' && typeof nextObj.worldToLocal === 'function') {
          originalClosest = nextObj.getClosestMoveToAxis.bind(nextObj);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          wrappedClosest = (point: any, ...rest: any[]) => {
            nextObj.updateMatrixWorld?.(true);
            const localPoint = typeof point?.clone === 'function'
              ? nextObj.worldToLocal(point.clone())
              : point;
            return originalClosest?.(localPoint, ...rest);
          };
          nextObj.getClosestMoveToAxis = wrappedClosest;
        }
        return nextObj;
      })
      .catch(() => null);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const wrappedSet = (value: any): void => {
      if (!freeEnabled() || !ownsOrbit) {
        originalSet(value);
        return;
      }
      // TwistyOrbitControls passes a Promise which resolves to the next partial
      // lat/lon. Pinch zoom passes distance only and must continue to the native set.
      void Promise.resolve(value).then(async (next) => {
        if (!live || !freeEnabled()) {
          originalSet(next);
          return;
        }
        const hasOrbitDelta = typeof next?.latitude === 'number' || typeof next?.longitude === 'number';
        if (!hasOrbitDelta) {
          originalSet(next);
          return;
        }
        moved = true;
        if (pinchingRef.current) return;
        const current = await sceneModel.orbitCoordinates.get();
        if (!live) return;
        const dLat = typeof next.latitude === 'number' ? next.latitude - current.latitude : 0;
        const dLon = typeof next.longitude === 'number' ? next.longitude - current.longitude : 0;
        const target = obj ?? await objectPromise;
        if (!target || (!dLat && !dLon)) return;
        const radiansPerDegree = Math.PI / 180;
        applyFreeOrbitDelta(
          target.rotation,
          (-dLon * radiansPerDegree) / ORBIT_K,
          (dLat * radiansPerDegree) / ORBIT_K,
          ORBIT_K,
        );
        syncFreeViewObject(target);
      }).catch(() => { /* player disposed during gesture */ });
    };
    request.set = wrappedSet;

    const onDown = (e: PointerEvent): void => {
      if (!freeEnabled() || pinchingRef.current || activePointer !== -1) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (releaseTimer != null) { window.clearTimeout(releaseTimer); releaseTimer = null; }
      activePointer = e.pointerId;
      ownsOrbit = true;
      moved = false;
    };
    const onUp = (e: PointerEvent): void => {
      if (e.pointerId !== activePointer) return;
      activePointer = -1;
      if (!moved) {
        ownsOrbit = false;
        return;
      }
      // cubing.js adds at most 500ms of post-release inertia. Keep intercepting it
      // so inertia also remains unbounded and never nudges the fixed camera.
      releaseTimer = window.setTimeout(() => {
        releaseTimer = null;
        ownsOrbit = false;
      }, 600);
    };
    host.addEventListener('pointerdown', onDown, true);
    host.addEventListener('pointerup', onUp, true);
    host.addEventListener('pointercancel', onUp, true);

    return () => {
      live = false;
      if (releaseTimer != null) window.clearTimeout(releaseTimer);
      host.removeEventListener('pointerdown', onDown, true);
      host.removeEventListener('pointerup', onUp, true);
      host.removeEventListener('pointercancel', onUp, true);
      if (request.set === wrappedSet) request.set = originalSet;
      if (obj && wrappedClosest && obj.getClosestMoveToAxis === wrappedClosest && originalClosest) {
        obj.getClosestMoveToAxis = originalClosest;
      }
      if (freeViewObjectRef.current === obj) freeViewObjectRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerNonce, puzzle, puzzleDescription, use2D]);

  const freeViewEnabled = settings?.dragEmpty === 'view' || settings?.pointerTurns === false;
  const previousFreeViewRef = useRef(false);
  useEffect(() => {
    if (use2D !== false) return;
    if (previousFreeViewRef.current && !freeViewEnabled) resetFreeViewRoot();
    previousFreeViewRef.current = freeViewEnabled;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freeViewEnabled, playerNonce, use2D]);

  useEffect(() => {
    if (use2D !== false) return;
    const player = playerInstRef.current;
    const cfg = ROTATE_CONFIG[puzzle];
    if (!player || !cfg) return;
    // skewb 走自己的 pixel-based pointer overlay (无限 x/y chain),跳过 orbit-commit。
    if (puzzle === 'skewb') return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const m = (player as any).experimentalModel;
    const sceneModel = m?.twistySceneModel;
    if (!sceneModel?.orbitCoordinates || !m?.alg || !m?.timestampRequest) return;

    // 当有 +Y 之外的 vertex 轴时,纵向拖动要能跨阈值 → 抬 latitudeLimit
    // (cubing.js 默认 35°,卡死任何 90° lat 累积)。
    // pyraminx/megaminx axes 只 +Y,纵拖不 commit,不抬避免相机翻过头。
    const hasNonUAxis = cfg.axes.some((ax) => Math.abs(ax.axis[1]) < 0.99);
    if (hasNonUAxis) {
      try { (player as any).cameraLatitudeLimit = 180; } catch { /* */ }
    }

    // camera 在 (lat, lon) 的姿态 = R_y(lon) * R_x(-lat),用 quaternion 表示。
    // 把 (lat, lon) 转 quat,然后 deltaQ = curQ * inv(prevQ) 是这帧 camera 转了多少。
    // axis-angle 拆出来,投到每条 vertex 轴,累加进 accum,某根超过 threshold 就 commit。
    const D2R = Math.PI / 180;
    function quatFromAxisAngle(a: [number, number, number], rad: number): [number, number, number, number] {
      const h = rad / 2, s = Math.sin(h);
      return [Math.cos(h), a[0] * s, a[1] * s, a[2] * s];
    }
    function quatMul(a: number[], b: number[]): [number, number, number, number] {
      return [
        a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
        a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
        a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
        a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
      ];
    }
    function quatInv(q: number[]): [number, number, number, number] {
      return [q[0], -q[1], -q[2], -q[3]];
    }
    function quatRotate(q: number[], v: [number, number, number]): [number, number, number] {
      // v 当纯虚 quat 处理:result = q * (0,v) * inv(q)
      const vq: [number, number, number, number] = [0, v[0], v[1], v[2]];
      const r = quatMul(quatMul(q, vq), quatInv(q));
      return [r[1], r[2], r[3]];
    }
    function cameraQuat(latDeg: number, lonDeg: number) {
      const qY = quatFromAxisAngle([0, 1, 0], lonDeg * D2R);
      const qX = quatFromAxisAngle([1, 0, 0], -latDeg * D2R);
      return quatMul(qY, qX);
    }
    function quatToAxisAngle(q: number[]): { axis: [number, number, number]; angle: number } {
      // q[0] = cos(θ/2), |q.xyz| = sin(θ/2)
      let w = q[0]; let x = q[1], y = q[2], z = q[3];
      if (w < 0) { w = -w; x = -x; y = -y; z = -z; } // canonical: θ ∈ [0, π]
      const sinHalf = Math.hypot(x, y, z);
      const angle = 2 * Math.atan2(sinHalf, w);
      if (sinHalf < 1e-8) return { axis: [1, 0, 0], angle: 0 };
      return { axis: [x / sinHalf, y / sinHalf, z / sinHalf], angle };
    }
    function quatToOrbit(q: number[]): { lat: number; lon: number } {
      // camera eye direction = q * (0,0,1)
      const e = quatRotate(q as [number, number, number, number], [0, 0, 1]);
      const lat = Math.asin(Math.max(-1, Math.min(1, e[1]))) / D2R;
      const lon = Math.atan2(e[0], e[2]) / D2R;
      return { lat, lon };
    }

    let prevLat: number | null = null;
    let prevLon: number | null = null;
    const accum: number[] = cfg.axes.map(() => 0);  // 每根 vertex 轴的有效转角(rad)
    let cooldownUntil = 0;
    const COOLDOWN_MS = 400;
    const thresholdRad = cfg.thresholdDeg * D2R;

    const onOrbit = (o: { latitude: number; longitude: number }) => {
      if (dragEmptyRef.current !== 'orbit' || pointerTurnsRef.current === false) {
        prevLat = o.latitude; prevLon = o.longitude;
        for (let i = 0; i < accum.length; i++) accum[i] = 0;
        return;
      }
      const now = performance.now();
      // cooldown 期间:同步 prev,zero accum,不 commit。
      if (now < cooldownUntil) {
        prevLat = o.latitude; prevLon = o.longitude;
        for (let i = 0; i < accum.length; i++) accum[i] = 0;
        return;
      }
      if (prevLat === null || prevLon === null) {
        prevLat = o.latitude; prevLon = o.longitude;
        return;
      }
      // 这帧 camera 转了多少
      const prevQ = cameraQuat(prevLat, prevLon);
      const curQ = cameraQuat(o.latitude, o.longitude);
      const deltaQ = quatMul(curQ, quatInv(prevQ));
      const { axis: rotAxis, angle: rotAngle } = quatToAxisAngle(deltaQ);
      prevLat = o.latitude;
      prevLon = o.longitude;
      if (rotAngle < 1e-6) return;
      // 投影到每根 vertex 轴
      for (let i = 0; i < cfg.axes.length; i++) {
        const V = cfg.axes[i].axis;
        const dot = rotAxis[0] * V[0] + rotAxis[1] * V[1] + rotAxis[2] * V[2];
        accum[i] += dot * rotAngle;
      }
      // 检查超 threshold
      for (let i = 0; i < cfg.axes.length; i++) {
        if (Math.abs(accum[i]) < thresholdRad) continue;
        const ax = cfg.axes[i];
        // 推导:visual_pre = render(state, camera_curQ) = project(curQ^-1 * state)。
        //       visual_post = render(T(M) * state, camera_targetQ) = project(targetQ^-1 * T(M) * state)。
        // 视觉相等 ⇒ targetQ = T(M) * curQ。
        // playwright 校准 (Uv 那条):drag 右 (curQ = R_y(-Δ),accum_U<0) → commit Uv',
        // 而 Uv' = R_y(+120°)(CCW 绕 +Y)。所以 accum<0 → moveCCW;moveQ 方向跟 accum 反号:
        //   accum>0(camera CCW 绕 +V)→ commit moveCW(= R_V(-120°),把 camera 转回去 -120°)
        //   accum<0(camera CW 绕 +V)→ commit moveCCW(= R_V(+120°))
        const move = accum[i] > 0 ? ax.moveCW : ax.moveCCW;
        // targetQ = T(M) * curQ(seamless),所以 moveQ ≡ T(M) ≡ alg 给 cube state 的世界旋转
        const moveQ = quatFromAxisAngle(ax.axis as [number, number, number], -Math.sign(accum[i]) * thresholdRad);
        const targetQ = quatMul(moveQ, curQ);
        const { lat: targetLat, lon: targetLon } = quatToOrbit(targetQ);
        try {
          const curAlg = currentAlgRef.current.trim();
          const sep = curAlg.slice(curAlg.lastIndexOf('\n') + 1).includes('//') ? '\n' : ' ';
          const newAlg = curAlg ? `${curAlg}${sep}${move}` : move;
          currentAlgRef.current = newAlg;
          player.alg = newAlg;
          m.timestampRequest.set('end');
          player.cameraLatitude = targetLat;
          player.cameraLongitude = targetLon;
          // commit 当帧同步推 overlay orientation;prop alg round-trip 异步,不推这一次 label 跳 1 frame
          const newOrient = quatMulRaw(freeViewOrientationRef.current, algToOrientation(newAlg, cfg));
          faceOverlayRef.current?.setCubeOrientation(newOrient);
          onUserMoveRef.current?.(move);
        } catch { /* */ }
        cooldownUntil = now + COOLDOWN_MS;
        for (let j = 0; j < accum.length; j++) accum[j] = 0;
        prevLat = targetLat; prevLon = targetLon;
        return;
      }
    };
    sceneModel.orbitCoordinates.addFreshListener(onOrbit);
    return () => {
      try { sceneModel.orbitCoordinates.removeFreshListener(onOrbit); } catch { /* */ }
    };
  // ROTATE_CONFIG 是组件内 const 不变,不入 deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerNonce, puzzle, use2D]);

  // rotate 模式:player 容器上 pointerup 时,把 cameraLat/Long snap 到 puzzle 旋转对称角度。
  //   pyraminx (四面体): 120° (3 重对称 — 顶点轴)
  //   skewb (立方体): 90°
  //   megaminx (十二面体): 72° (5 重对称 — 面轴)
  // cubing.js 自带 orbit 我们不拦截,只在松手后修正。
  useEffect(() => {
    if (use2D !== false) return;
    const el = containerRef.current;
    if (!el) return;
    const Q_DEG = puzzle === 'pyraminx' ? 120 : puzzle === 'megaminx' || puzzle === 'kilominx' ? 72 : 90;
    const onUp = () => {
      if (dragEmptyRef.current !== 'rotate') return;
      const player = playerInstRef.current;
      if (!player) return;
      try {
        const lat = Number(player.cameraLatitude);
        const lon = Number(player.cameraLongitude);
        if (Number.isFinite(lat)) player.cameraLatitude = Math.round(lat / Q_DEG) * Q_DEG;
        if (Number.isFinite(lon)) player.cameraLongitude = Math.round(lon / Q_DEG) * Q_DEG;
      } catch { /* ignore */ }
    };
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [playerNonce, puzzle, use2D]);

  // Face hints (字母指示):TwistyPlayer 用 closed shadow DOM,renderer 拿不到,
  // 改用 HTML overlay。订阅 orbitCoordinates → 自家投影 3D→2D → 绝对定位 span。
  // sticker drag 不改 orbit,所以 lat/lon 没变 = 不点亮(跟 sim NxN 同语义)。
  useEffect(() => {
    if (use2D !== false) return;
    const player = playerInstRef.current;
    const host = containerRef.current;
    const table = FACE_TABLES[puzzle];
    if (!player || !host || !table) return;
    const model = player.experimentalModel?.twistySceneModel?.orbitCoordinates;
    if (!model || typeof model.addFreshListener !== 'function') return;

    const overlay = new FaceOverlay(host, table, {
      // skewb 用 screenSlot mode,3 个 visible slot = U/F/R(屏幕方位钉死,不跟 piece)
      // pyraminx 也 screenSlot(4 vertex 3 visible)。megaminx 仍 piece-follow。
      screenSlot: puzzle === 'pyraminx' || puzzle === 'skewb',
      visibleSlotCount: puzzle === 'skewb' ? 3 : undefined,
    });
    overlay.setCubeOrientation(combinedOverlayOrientation(currentAlgRef.current));
    faceOverlayRef.current = overlay;
    // 字母可见性完全由「字母」(faceLabels) 开关控制 —— 对齐引擎路径(SimPage 渲染循环):
    // 这是字母的唯一开关,开=常驻,关=完全不显示(拖动不再浮现 / 不再 idle 隐藏)。
    // 初始按当前设置;后续 live 切换见下方独立 effect。onOrbit 只随相机重定位字母。
    if (faceLabelsRef.current) overlay.show(); else overlay.hide();
    const onOrbit = (o: { latitude: number; longitude: number; distance: number }) => {
      overlay.setOrbit(o);
    };
    model.addFreshListener(onOrbit);

    let raf = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      overlay.tick(now - last);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      try { model.removeFreshListener(onOrbit); } catch { /* ignore */ }
      overlay.dispose();
      if (faceOverlayRef.current === overlay) faceOverlayRef.current = null;
    };
  }, [playerNonce, puzzle, use2D]);

  // 「字母」开关 live 切换 → 常显 / 隐藏。overlay 实例在上面的 effect 内创建,
  // 经 faceOverlayRef 触达;依赖 playerNonce 让 puzzle 重建后重新套用当前开关。
  useEffect(() => {
    if (use2D !== false) return;
    const ov = faceOverlayRef.current;
    if (!ov) return;
    if (settings?.faceLabels) ov.show(); else ov.hide();
  }, [settings?.faceLabels, playerNonce, use2D]);

  // skewb 拖动直接 commit x/y:横拖 80px/y/y'、纵拖 80px/x/x'。
  // cubing.js 同时收到 pointer events (overlay 默认 pointer-events:none) → 想改 lat/lon。
  // orbit fresh listener 把 cubing.js 拖出的 lat/lon 偏移 reset 回 lockedLat/lockedLon
  // → camera 视觉不动,只有 cube alg state 跟着 y/x 累计转,无限 chain。
  // pointerup 后延迟 600ms 解锁让 cubing.js inertia 平息。
  useEffect(() => {
    if (use2D !== false || puzzle !== 'skewb') return;
    const section = containerRef.current?.parentElement;
    const player = playerInstRef.current;
    if (!section || !player) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const m = (player as any).experimentalModel;
    const sceneModel = m?.twistySceneModel;
    if (!sceneModel?.orbitCoordinates || !sceneModel?.orbitCoordinatesRequest) return;

    const PIXELS_PER_COMMIT = 80;
    const UNLOCK_DELAY_MS = 600;
    let active = false;
    let locking = false;
    let activePid = -1;
    let downX = 0, downY = 0;
    let committedX = 0, committedY = 0;
    let lockedLat: number | null = null;
    let lockedLon: number | null = null;
    let resetting = false;
    let unlockTimer: number | null = null;
    let latestLat: number | null = null;
    let latestLon: number | null = null;

    const commit = (move: string) => {
      try { player.experimentalAddMove(move); } catch { /* */ }
    };

    const onOrbit = (o: { latitude: number; longitude: number; distance: number }) => {
      latestLat = o.latitude;
      latestLon = o.longitude;
      if (!locking || resetting) return;
      if (lockedLat === null) lockedLat = o.latitude;
      if (lockedLon === null) lockedLon = o.longitude;
      const dLat = Math.abs(o.latitude - lockedLat);
      const dLon = Math.abs(o.longitude - lockedLon);
      if (dLat < 1e-3 && dLon < 1e-3) return;
      resetting = true;
      try {
        sceneModel.orbitCoordinatesRequest.set({
          latitude: lockedLat,
          longitude: lockedLon,
          distance: o.distance,
        });
      } catch { /* */ }
      resetting = false;
    };

    const sectionDown = (e: PointerEvent) => {
      if (dragEmptyRef.current !== 'orbit' || pointerTurnsRef.current === false) return;
      if (pinchingRef.current) return; // a pinch-zoom owns this gesture
      if (active) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active = true;
      locking = true;
      activePid = e.pointerId;
      downX = e.clientX;
      downY = e.clientY;
      committedX = 0;
      committedY = 0;
      if (unlockTimer != null) { window.clearTimeout(unlockTimer); unlockTimer = null; }
      if (lockedLat === null) lockedLat = latestLat;
      if (lockedLon === null) lockedLon = latestLon;
    };
    const sectionMove = (e: PointerEvent) => {
      if (pinchingRef.current) return; // suspended while pinch-zooming
      if (!active || e.pointerId !== activePid) return;
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      // 横轴 commit y/y':dx > 0 (向右拖) → y',dx < 0 (向左拖) → y
      // 校准约定:cubing.js camera lon drag 右 → cube 视觉相对左转 (CCW 从上看) ≡ y',
      //          所以横拖 → 对应 cube state alg 加 y'。
      const tx = Math.trunc(dx / PIXELS_PER_COMMIT);
      const deltaX = tx - committedX;
      if (deltaX !== 0) {
        const move = deltaX > 0 ? "y'" : 'y';
        const n = Math.abs(deltaX);
        for (let i = 0; i < n; i++) commit(move);
        committedX = tx;
      }
      // 纵轴 commit x/x':dy > 0 (向下拖) → x',dy < 0 (向上拖) → x
      const ty = Math.trunc(dy / PIXELS_PER_COMMIT);
      const deltaY = ty - committedY;
      if (deltaY !== 0) {
        const move = deltaY > 0 ? "x'" : 'x';
        const n = Math.abs(deltaY);
        for (let i = 0; i < n; i++) commit(move);
        committedY = ty;
      }
    };
    const sectionUp = (e: PointerEvent) => {
      if (e.pointerId !== activePid) return;
      active = false;
      activePid = -1;
      committedX = 0;
      committedY = 0;
      if (unlockTimer != null) window.clearTimeout(unlockTimer);
      unlockTimer = window.setTimeout(() => {
        unlockTimer = null;
        if (!active) {
          locking = false;
          lockedLat = null;
          lockedLon = null;
        }
      }, UNLOCK_DELAY_MS);
    };

    sceneModel.orbitCoordinates.get().then((o: { latitude: number; longitude: number }) => {
      if (typeof o?.latitude === 'number' && latestLat === null) latestLat = o.latitude;
      if (typeof o?.longitude === 'number' && latestLon === null) latestLon = o.longitude;
    }).catch(() => { /* */ });
    sceneModel.orbitCoordinates.addFreshListener(onOrbit);
    section.addEventListener('pointerdown', sectionDown, true);
    section.addEventListener('pointermove', sectionMove, true);
    section.addEventListener('pointerup', sectionUp, true);
    section.addEventListener('pointercancel', sectionUp, true);
    return () => {
      if (unlockTimer != null) window.clearTimeout(unlockTimer);
      try { sceneModel.orbitCoordinates.removeFreshListener(onOrbit); } catch { /* */ }
      section.removeEventListener('pointerdown', sectionDown, true);
      section.removeEventListener('pointermove', sectionMove, true);
      section.removeEventListener('pointerup', sectionUp, true);
      section.removeEventListener('pointercancel', sectionUp, true);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle, playerNonce, use2D]);

  // Wheel (desktop) + 2-finger pinch (mobile) zoom for the cubing.js TwistyPlayer.
  // cubing.js's orbit controls only change lat/lon (never distance) and have NO wheel
  // handler, so zoom is otherwise reachable only via the Scale slider — pyraminx /
  // skewb / megaminx had neither wheel nor pinch zoom. We drive `player.cameraDistance`
  // directly for a smooth gesture, then debounce-sync the final value back to
  // settings.scale (onScaleChange) so it persists + the slider stays in sync (mirrors
  // the NxN/engine syncScaleToSettings). During a pinch we listen in the CAPTURE phase
  // on the container (an ancestor of the player's shadow-DOM canvas) and stopPropagation,
  // so cubing's DragTracker never sees the 2 fingers → no orbit; the skewb pixel-drag
  // handler stands down via pinchingRef (capture order: section ancestor fires first and
  // sees pinchingRef already set on the 2nd-finger pointerdown).
  useEffect(() => {
    if (use2D !== false) return;
    const host = containerRef.current;
    const player = playerInstRef.current;
    if (!host || !player) return;
    const setDist = (d: number): void => {
      const next = clampDist(d);
      liveDistRef.current = next;
      try { player.cameraDistance = next; } catch { /* */ }
    };
    let scaleSyncTimer: number | null = null;
    const syncScale = (): void => {
      if (scaleSyncTimer) window.clearTimeout(scaleSyncTimer);
      scaleSyncTimer = window.setTimeout(() => { onScaleChangeRef.current?.(distToScale(liveDistRef.current)); }, 200);
    };

    const pts = new Map<number, { x: number; y: number }>();
    const onWheel = (e: WheelEvent): void => {
      if (lockViewRef.current || !e.deltaY) return;
      e.preventDefault();
      setDist(liveDistRef.current * (trackpadZoom ? 1 / wheelZoomFactor(e) : e.deltaY > 0 ? 1.08 : 0.92));
      syncScale();
    };
    const detachZoom = trackpadZoom ? bindTrackpadZoom(host, factor => {
      if (pts.size) return; // Touchscreen pinch is already handled by pointer events.
      setDist(liveDistRef.current / factor);
      syncScale();
    }, onWheel) : undefined;
    if (!trackpadZoom) host.addEventListener('wheel', onWheel, { passive: false });

    let startFingerDist = 0, startCamDist = 0;
    const fingerDist = (): number => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const onDown = (e: PointerEvent): void => {
      if (e.pointerType !== 'touch') return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // Even when locked, distinguish iOS touch gestures from a trackpad pinch.
      if (lockViewRef.current) return;
      if (pts.size === 2) {
        pinchingRef.current = true;
        startFingerDist = fingerDist();
        startCamDist = liveDistRef.current;
        e.stopPropagation();
      }
    };
    const onMove = (e: PointerEvent): void => {
      if (e.pointerType !== 'touch' || !pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchingRef.current && pts.size === 2) {
        e.stopPropagation();
        e.preventDefault();
        const ratio = fingerDist() / Math.max(startFingerDist, 1);
        setDist(startCamDist / Math.max(ratio, 0.01)); // fingers apart → closer camera
      }
    };
    const onUp = (e: PointerEvent): void => {
      if (e.pointerType !== 'touch' || !pts.has(e.pointerId)) return;
      const endingPinch = pinchingRef.current && pts.size === 2; // this lift drops 2 → 1
      if (endingPinch) e.stopPropagation();
      pts.delete(e.pointerId);
      if (endingPinch) syncScale();
      // keep pinchingRef true (skewb stays suspended) until ALL fingers lift, so a
      // lingering single finger can't resume a pixel-drag from a stale baseline.
      if (pts.size === 0) pinchingRef.current = false;
    };
    host.addEventListener('pointerdown', onDown, true);
    host.addEventListener('pointermove', onMove, true);
    host.addEventListener('pointerup', onUp, true);
    host.addEventListener('pointercancel', onUp, true);
    return () => {
      if (scaleSyncTimer) window.clearTimeout(scaleSyncTimer);
      if (detachZoom) detachZoom();
      else host.removeEventListener('wheel', onWheel);
      host.removeEventListener('pointerdown', onDown, true);
      host.removeEventListener('pointermove', onMove, true);
      host.removeEventListener('pointerup', onUp, true);
      host.removeEventListener('pointercancel', onUp, true);
      pinchingRef.current = false;
    };
  }, [playerNonce, puzzle, use2D, trackpadZoom]);

  // Install after the pinch listener so a second finger cancels a layer gesture
  // before the native pointer adapter can commit it. The 2D path never asks for
  // a Three.js object or camera.
  useEffect(() => {
    const host = containerRef.current;
    const player = playerInstRef.current;
    if (use2D !== false || !nativePuzzleId || !host || !player) return;
    let live = true;
    let detach: (() => void) | undefined;
    void import('./puzzle-models/gestures/nativePgPointer').then(({ attachNativePgPointer }) => {
      if (!live || playerInstRef.current !== player) return;
      detach = attachNativePgPointer(host, player, nativePuzzleId, {
        enabled: () => pointerTurnsRef.current && nativeInputValidRef.current && dragEmptyRef.current !== 'view',
        depth: () => nativeDragDepthRef.current,
        pinching: () => pinchingRef.current,
      });
    });
    return () => { live = false; detach?.(); };
  }, [nativePuzzleId, playerNonce, puzzleDescription, use2D, backView, settings?.backView]);

  return (
    <div className={`twisty-section${fillPane ? ' twisty-section--fill' : ''}${use2D && (!software3D || softwareStatus === 'failed') ? ' twisty-section--2d' : ''}${nativePuzzleId ? ' twisty-section--manual' : ''}`}>
      {puzzleDescription && pgInputError && <div role="alert">
        {tr({ zh: '公式不适用于当前项目，请修改输入。', en: 'This algorithm is not valid for the selected puzzle. Please edit the input.' })}
        {' '}{pgInputError}
      </div>}
      <div ref={containerRef} className={`twisty-container${software3D && softwareStatus !== 'failed' ? ' twisty-container--software' : ''}`} />
      {(use2D || nativePuzzleId) && (
        <div className="twisty-fallback">
          {software3D && softwareStatus === 'loading' && <p className="twisty-fallback-notice" role="status">
            {t('正在加载立体模型…', 'Loading the 3D model…')}
          </p>}
          {use2D && (!software3D || softwareStatus === 'failed') && <p className="twisty-fallback-notice" role="status">
            {t('3D 不可用，已显示二维展开图', '3D is unavailable. Showing a 2D net.')}
          </p>}
          {!nativeInputValid && <p className="twisty-native-error" role="alert">
            {t('记号无效或公式过长。请修正红色文本后继续。', 'Invalid notation or an oversized algorithm. Correct the highlighted text to continue.')}
          </p>}
          {nativePuzzleId && <NativePuzzleControls
            id={nativePuzzleId}
            disabled={playerNonce === 0 || (software3D && softwareStatus === 'loading') || !nativeInputValid || settings?.pointerTurns === false}
            showDragDepth={use2D === false || (software3D && softwareStatus === 'ready')}
            depth={nativeDragDepth}
            onDepthChange={setNativeDragDepth}
            onMove={(token) => {
              const player = playerInstRef.current;
              if (!player || !nativeInputValidRef.current || !pointerTurnsRef.current) return;
              void Promise.resolve(player.experimentalAddMove(token)).catch(() => { /* disposed */ });
            }}
          />}
          {fallbackMoves && fallbackMoves.length > 0 && (
            <div className="twisty-fallback-controls" role="group" aria-label={t('手动转动', 'Manual turns')}>
              <label className="twisty-fallback-angle-label">
                <span>{t('转动角度', 'Turn angle')}</span>
                <select
                  className="btn-secondary twisty-fallback-angle"
                  aria-label={t('转动角度', 'Turn angle')}
                  value={fallbackTurnAmount}
                  onChange={(event) => setFallbackTurnAmount(Number(event.target.value))}
                >
                  <option value={1}>72°</option>
                  <option value={-1}>−72°</option>
                  <option value={2}>144°</option>
                  <option value={-2}>−144°</option>
                </select>
              </label>
              {fallbackMoves.map(({ move, label }) => (
                <button
                  key={move}
                  type="button"
                  className="btn-secondary twisty-fallback-move"
                  disabled={playerNonce === 0 || settings?.pointerTurns === false}
                  onClick={() => {
                    const player = playerInstRef.current;
                    if (!player || pointerTurnsRef.current === false) return;
                    try {
                      const token = new Move(move).modified({ amount: fallbackTurnAmount }).toString();
                      player.experimentalAddMove(token);
                    } catch { /* The native parser owns move validation. */ }
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {hideControls && !externalControls && nativeInputValid && alg.trim().length > 0 && (
        <ReconPlayOverlay
          playing={playing}
          onToggle={() => { try { playerInstRef.current?.togglePlay(); } catch { /* */ } }}
        />
      )}
    </div>
  );
}
