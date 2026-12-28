'use client';
// allow-hydration-volatile-state: the route wrapper imports this entire module with ssr:false.

/**
 * /sim — 虚拟魔方 Playground / Player / Algs / Director (Next.js port).
 *
 * Vite source: packages/client-vite/src/pages/sim/SimPage.tsx.
 *
 * Twisty puzzles (pyraminx / skewb / megaminx) render via cubing.js
 * TwistyPlayer (see components/TwistySection). NxN + SQ1 use the local
 * huazhechen/cuber WebGL engine in cuber/.
 */

import { Tooltip } from '@/components/Tooltip';
import { userErrorMessage } from '@/lib/user-error';
import { AppFailure } from '@/components/StartupStatus';
import { writeClipboardText } from '@/lib/clipboard';
import MoreToggle from '@/components/MoreToggle';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import {
  useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type RefObject,
} from 'react';
import dynamic from 'next/dynamic';
import { useQueryStates, parseAsInteger, parseAsString, parseAsStringEnum, type inferParserType } from 'nuqs';
import CollapsibleSection from './CollapsibleSection';
import PageHeading from '@/components/PageHeading';
import { useTranslation } from 'react-i18next';
import SimMenuSelect from './SimMenuSelect';
import { PuzzleTypeSelect } from './PuzzleTypeSelect';
import { persistItem } from '@/lib/safe-storage';
import { bindWorldZoom, MIN_VIEW_SCALE } from './engine/viewZoom';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import { NXN_ORDER_DEFAULT, NXN_ORDER_MAX, NXN_ORDER_MIN } from '@/lib/nxn-order';
// THREE is type-only at module scope — runtime instance is dynamically imported
// inside the world-init effect so the ~1.2MB three bundle doesn't ship with
// pyraminx/skewb/megaminx (which use cubing.js TwistyPlayer, not THREE).
import type * as THREE from 'three';
import { BookOpen, ArrowLeftRight, ArrowRight } from '@app-foundation/icons/lucide';
import World, { type PuzzleKind } from './engine/world';
import type { GripDemoMount } from './grips/gripDemo';
import { attachInteraction } from './worldInteraction';
import HandsRig from './engine/hands/handsRig';
import { loadSmplxFullBody } from './engine/hands/handModelMano';
import { bspSceneAudit, exportSimSvgBsp } from './sim_svg_export_bsp';
import { exportSimSvg, simSceneSignature, type SimSvgView } from './sim_svg_export';
import { capMark, loadLogoTexture } from './engine/nxn/logo';
import { MaglevDials } from './maglevDials';
import { useFactorySelection, resetFactory } from './factorySelection';
import { captureSetup, setupQuery } from './experience/config';
import { hasKit } from '@/lib/wca-hardware/kits';
import { asSize, historyHref, puzzleForSize, requiresPlainCaps, sizeForPuzzle, specialEvents, type Discipline } from '@/lib/wca-hardware/events';
import { workshop, setSpeedCube, previewMaglevDials, inspectableParts, inspectionParts, factoryPose, WEILONG_LIGHTS, type WeiLongLight, MAGLEV_DEFAULT, tuningProfile, type SpeedPuzzle } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { RoomCube } from './room-cube';
import { lightRoomCube } from './room-lighting';
import { ROOM_THEMES, normalizeRoomTheme, roomCubeActive } from './room-themes';
import { exportSimSvgSchematic, hasSchematicFacelets } from './sim_svg_export_schematic';
import { renderCubeNetSvg } from '@/lib/cube-net-svg';
import { exportSimPlanSvg } from './sim_plan_export';
import type Cube from './engine/nxn/cube';
import { engineHomeSid } from './engine/nxn/netIndex';
import {
  countPictureFaces, renderPictureCubeNetSvg,
} from './engine/nxn/pictureCube';
import { SIZE, supportsSpeedCube } from './engine/define';
import { createBackView, type BackView } from './engine/backView';
import Toucher from './Toucher';
import { TwistAction } from './engine/nxn/twister';
import CubeGroup from './engine/nxn/group';
import Sq1Cube from './engine/sq1/Sq1Cube';
import tweener, { type Tween } from './engine/tweener';
import {
  endSquareMotion,
  isSquarePuzzleCube,
  isSquarePuzzleKind,
  squareTrack,
  squareHasSliceTrack,
  squareSliceRelease,
  squareDragCommit,
  squareDragDelta,
  squareDragSnapBack,
  squareDragStart,
  squareSlashValid,
  squareSliceLiveApply,
  squareSliceLiveSnapBack,
  squareSliceLiveStart,
  squareTwistSlice,
  type SquareDragStart,
  type SquareSliceLive,
  type SquareTurnDrag,
} from './engine/squareDragRouter';
import GearCube from './engine/gear/GearCube';
import { gearMoveToString, parseGearMoves } from './engine/gear/gearState';
import {
  orbitScene, orbitSceneFree, orbitSceneAutoRotate, foldViewIntoTurns, snapViewToQuadrant,
  type BodyTurn, type ViewTurns,
} from './engine/viewControls';
import type { CornerGestureCtx } from './engine/cornerTurnGesture';
import { createCornerGestureResolver } from './engine/cornerGestureRegistry';
import { FACE } from './engine/define';
import { toWca as toWcaSkewb, type SkewbNotation } from '@cuberoot/shared/skewb-notation';
import { KILOMINX_FACE_MOVES, toCubingKilominx, fromCubingKilominx, type KilominxNotation } from '@/lib/kilominx-notation';
import TwistySection from '@/components/TwistySection';
import CutEditor from './CutEditor';
import {
  loadSettings, saveSettings, applySettings,
  TRANS_CORE, withCustomLogoAccess, withTransCore,
  DEFAULT_SETTINGS, mapOrbitK, mapTurnDragFactor, resetWorldView, type SimSettings,
} from './SettingDrawer';
import { resolveBackViewOptions, useBackViewMotion } from '@/components/PlaybackBar';
import { SimAnimationPanel, SimBackViewButton, SimFullscreenButton, layoutSimOverlay, swapSimView } from './SimAnimationPanel';
import { MIRROR_CROSS_HREF } from '@cuberoot/shared/site-directory';
import PlayerControls, { stripHandMarks, type SimPuzzle } from './PlayerControls';
import AppLink from '@/components/AppLink';
import { toCubingFtoFaceAliases } from './engine/fto/ftoState';
import { wcaToReconEvent } from '@/lib/wca-events';
import { reconEventForSim, buildReconSubmitQuery } from '@/lib/sim-recon-link';
import { DEFAULT_CUSTOM_CUTS, PG_DEF_BY_ID, isPgPuzzleId } from './pgCatalog';
import { isPgInteractionPuzzleId } from '@cuberoot/puzzle-solvers/native-puzzles';
import { isTwistyPuzzle } from './twistyPuzzles';
import type { SimBridge } from '@/components/puzzle-image/PuzzleImageStudio';
import { getNativePgSoftwareView } from '@/lib/native-pg-software-view';
import type { DrawExport } from '@/components/puzzle-draw/types';
import type { TwistyPlayerLike } from '@/components/puzzle-image/SimCaptureGroup';
import type { TwistyPlaybackPlayer } from '@/lib/twisty-playback';
import { attachNative2DCompanion, type Native2DCompanionPlayer } from '@/lib/puzzle-image/native-2d-companion';
import { useImageSpec } from '@/components/puzzle-image/useImageSpec';
import { rotationDefaultsFor } from '@/lib/puzzle-image/defaults';
import { readSpecFromParams, type InheritedFields } from '@/lib/puzzle-image/codec';
import type { ImageSpec, PuzzleType } from '@/lib/puzzle-image/types';
import { parseMask, MASK_COLOR } from '@/lib/puzzle-image/mask-core';
import { toEngineMask } from '@/lib/puzzle-image/puzzle-mask';
import type { StickeringMaskFn } from './engine/nxn/stickering';
import {
  CUSTOM_STICKERING, CUSTOM_TREATMENTS, CUSTOM_BRUSHES, customMaskFn, pickedSids, paintSids, CustomMaskHistory,
  type CustomMaskSnapshot, type PickGrain,
} from '@/components/sim-embed/customStickering';
import { resolveStageMaskFn, visualcubeMaskForStickering } from './engine/nxn/vcStageMask';
import { isPresetMask, presetMaskFn } from './engine/nxn/maskConfig';
import { displayStageMask, useStageDimming } from '@/lib/sim-stage-dimming';
import { useSimMasks } from './useSimMasks';
import { resolveEngineArrows } from './engine/nxn/vcArrowBridge';
import { resolveCaps, SIM_RENDERERS, type SimRendererChange, type SpeedCubeView } from './simCaps';
import SimCubeNet from './_SimCubeNet';
import ClockBoard from './engine/clock/clockBoard';
import { ClockGesture } from './engine/clock/clockGesture';
import SimClockBoard from '@/components/sim-embed/SimClockBoard';
import { useMembership } from '@/hooks/useMembership';
import {
  loadKeymap, saveKeymap, resetKeymap as resetKeymapStorage, type KeyMove,
} from './keymap';
import { DRAW_PUZZLES, normalizeDrawPuzzle } from './puzzleOptions';
import { pocketKeyboardMove } from './pocketMoves';
import { engineHistoryAlgorithm } from './engineHistory';
import './sim.css';

import { useT } from "@/hooks/useT";

import AlgsPanel from './AlgsPanel';
const PuzzleImageStudio = dynamic(() => import('@/components/puzzle-image/PuzzleImageStudio'));
const PuzzleDrawWorkspace = dynamic(() => import('./PuzzleDrawWorkspace'), { ssr: false });

export { TWISTY_PUZZLES, isTwistyPuzzle } from './twistyPuzzles';
export type { TwistyPuzzle } from './twistyPuzzles';

/** Twisty puzzles (cubing.js by default) that ALSO have an in-house Three.js engine
 *  renderer — the user picks which one via the `renderer` toggle (skill: keep both). */
export const ENGINE_TWISTY = new Set<string>(['skewb', 'pyraminx', 'megaminx', 'fto']);

/** Cubing.js `experimentalPuzzleDescription` for ENGINE_TWISTY puzzles that are NOT a
 *  built-in TwistyPlayer puzzle id (skewb/pyraminx/megaminx are built-ins; FTO is a
 *  PuzzleGeometry octahedron). Fed to TwistySection so the cubing.js renderer still works.
 *  Copied verbatim from the vendored puzzle-geometry `FTO` entry. */
const ENGINE_TWISTY_DEF: Record<string, string> = { fto: 'o f 0.333333333333333' };

/** 每种拼图的开局默认视角(内部 0..100 的 viewAngle/viewGradient)。以显示度数表达意图:
 *  megaminx 正对一面(左右 0°),fto 平视(上下 0°),pyraminx 与所有还原态是正方体的拼图都
 *  30° / 30°。度→内部要按当前渲染器换算:左右在 twisty(cubing.js)量程 ±180°(系数 3.6)、
 *  在引擎 ±90°(系数 1.8);上下两渲染器都是 ±90°(系数 1.8)。同一 viewAngle 字段在两渲染器
 *  下含义不同,所以换拼图 / 换渲染器时必须按目标重算这两值,不能跨拼图沿用。 */
function defaultViewFor(kind: SimPuzzle, twisty: boolean): { viewAngle: number; viewGradient: number } {
  // Keep the clock readable while exposing the right-hand wheel rims.
  const yawDeg = kind === 'clock' ? 28 : kind === 'megaminx' || kind === 'kilominx' ? 0 : 30;
  const pitchDeg = kind === 'clock' ? 18 : kind === 'fto' ? 0 : 30;
  const yawFactor = twisty ? 3.6 : 1.8;
  return { viewAngle: 50 - yawDeg / yawFactor, viewGradient: 50 - pitchDeg / 1.8 };
}

/** Per-puzzle calibration (degrees) that makes the exotic image-panel preview show the SAME
 *  orientation as the left 3D: sr rotation = yawSign·yaw + yaw offset (about world-y; sr remaps
 *  to z for sq1/pyraminx) and pitchSign·pitch + pitch offset (about world-x), where yaw/pitch
 *  are the sim's own scene.rotation (SettingDrawer mapYaw/mapPitch). Calibrated against the left
 *  via Playwright. A puzzle ABSENT here is not yet calibrated and falls back to the sr-iso anchor
 *  (no regression) — see the mirror effect. */
const SR_ANGLE_BASE: Partial<Record<PuzzleType, {
  yaw: number; pitch: number; yawSign: 1 | -1; pitchSign: 1 | -1;
}>> = {
  // sr identity shows the R-face where the sim shows F → ~+90 yaw; both signs match the sim.
  // Calibrated at the DEFAULT view (左右 30) against the engine's own render by pixel-counting
  // the projected faces: engine F:R green/red area = 2.08 and U-white fraction = 0.306. yaw 86
  // lands the companion F:R at 2.10 and pitch +4 lands white at 0.315 (both within ~2%). The
  // earlier {100,0} left the companion nearly F-on (R a sliver, F:R ≈ 5) — mis-calibrated once
  // the renderer default moved to the engine; re-measured 2026-07-21. sr's flat shading reveals
  // slightly less per degree than the 72mm bevel camera, so the fit is exact at the default
  // view and approximate off it (default-精确 policy, shared by the other bases).
  skewb: { yaw: 86, pitch: 4, yawSign: 1, pitchSign: 1 },
  // sq1 identity = bird's-eye on top (spin axis z); yaw maps straight (z = sim yaw), pitch
  // offsets −90 (front-on is 90° from bird's-eye): x = pitch_sim − 90. Verified z−36/x−59 = left.
  sq1: { yaw: 0, pitch: -90, yawSign: 1, pitchSign: 1 },
  // pyraminx. sim = in-house engine: apex-up tetra, F(green)
  // flat-on at yaw 0. sr's z spins the apex axis (red flat z0 / green z120 / blue z240, true
  // degrees) and x pitches bird's-eye(0)→front-on(−90), composed z-then-x = the engine's
  // Euler(yaw→pitch) order, so both axes map 1:1: z = simYaw + 120, x = simPitch − 90.
  // yaw biased 120→112 so the DEFAULT (左右 30) R-face sliver width pixel-matches the
  // engine's 72mm camera (sr reveals the side slightly less per degree — 默认精确 policy).
  // (The previous {60,−91} kite base targeted the cubing.js TwistyPlayer edge-forward default,
  // stale since the renderer default moved to the engine.) Colours: srSchemeFor(pyraminx).
  pyraminx: { yaw: 112, pitch: -90, yawSign: 1, pitchSign: 1 },
  // megaminx (spin axis y). sim = in-house engine: dodeca RESTS on D, so F sits in the upper
  // belt with its normal tilted UP 26.57° (90 − 63.43 face-normal step). sr identity is F
  // dead-on at the camera → geometric offset −26.57; biased to −19 so the DEFAULT (上下 30)
  // U-band width pixel-matches the engine's 72mm camera (sr reveals the top slightly less
  // per degree — same 默认精确/off-default-approximate policy as the other bases). (The
  // previous −12.6 matched cubing.js's edge-forward default — stale since the renderer
  // default moved to the engine.) Colours: srSchemeFor(megaminx) sr12→cubing map.
  megaminx: { yaw: 0, pitch: -19, yawSign: 1, pitchSign: 1 },
};

/** Narrow `world.cube` to the NxN Cube type. Returns null for every non-NxN engine puzzle.
 *  正向判断(NxN = 数字阶数、镜面、球形),不再用排除法枚举 —— 旧写法漏了 'pyraminx',
 *  stickering effect 对 PyraCube 取 instancedRenderer 直接崩整页(?puzzle=pyraminx 白屏)。 */
function asNxN(world: World): Cube | null {
  const k = world.puzzleKind;
  return (typeof k === 'number' || k === 'mirror' || k === 'mirror2' || k === 'sphere') ? (world.cube as Cube) : null;
}

/** 3x3 sticker click rules. See Vite original for the geometry derivation. */
const CLICK_RULES_3X3: Record<string, { sign: string; reverse: boolean }> = {
  '3_0_2_2': { sign: 'F', reverse: true },
  '3_2_2_2': { sign: 'F', reverse: false },
  '3_0_2_0': { sign: 'B', reverse: false },
  '3_2_2_0': { sign: 'B', reverse: true },
  '3_0_2_1': { sign: 'S', reverse: true },
  '3_2_2_1': { sign: 'S', reverse: false },
  '3_1_2_2': { sign: 'M', reverse: false },
  '3_1_2_0': { sign: 'M', reverse: true },
  '5_0_2_2': { sign: 'U', reverse: false },
  '5_2_2_2': { sign: 'U', reverse: true },
  '5_0_0_2': { sign: 'D', reverse: true },
  '5_2_0_2': { sign: 'D', reverse: false },
  '5_1_2_2': { sign: 'M', reverse: true },
  '5_1_0_2': { sign: 'M', reverse: false },
  '5_0_1_2': { sign: 'E', reverse: true },
  '5_2_1_2': { sign: 'E', reverse: false },
  '1_2_1_2': { sign: 'E', reverse: true },
  '1_2_1_0': { sign: 'E', reverse: true },
  '1_2_0_0': { sign: 'D', reverse: false },
  '0_0_2_2': { sign: 'U', reverse: true },
  '0_0_2_0': { sign: 'U', reverse: false },
  '0_0_0_2': { sign: 'D', reverse: false },
  '0_0_0_0': { sign: 'D', reverse: true },
  '0_0_2_1': { sign: 'S', reverse: false },
  '0_0_0_1': { sign: 'S', reverse: true },
  '0_0_1_2': { sign: 'E', reverse: false },
  '0_0_1_0': { sign: 'E', reverse: true },
};

interface SimCubeMin {
  history: { moves: number; redoStack: unknown[] };
  twister: {
    undo: () => void;
    redo: () => void;
    twist: (a: TwistAction, fast: boolean, force: boolean) => boolean;
    setup: (e: string) => void;
    push: (e: string) => void;
  };
  callbacks: (() => void)[];
  complete: boolean;
  dirty: boolean;
}

const DAISY_SETUP = 'F2 R2 B2 L2';

const SIM_QUERY_PARSERS = {
  tool: parseAsStringEnum(['sim', 'capture', 'draw', 'image'] as const)
    .withDefault('sim')
    .withOptions({ history: 'push' }),
  puzzle: parseAsString.withDefault('3').withOptions({ clearOnDefault: false }),
  event: parseAsStringEnum(specialEvents),
  // Custom-cut PuzzleGeometry description for the Puzzle Cuts editor (e.g. "c f 0.255").
  cuts: parseAsString,
  drawPuzzle: parseAsString,
  imageAlg: parseAsString,
  alg: parseAsString,
  algHtml: parseAsString,
  algRef: parseAsString,
  setup: parseAsString,
  // The timer uses csTimer's face names. Share the convention with the text:
  // DR/DL already exist in cubing.js but denote different faces there.
  kiloNotation: parseAsStringEnum(['cstimer', 'cubing'] as const).withDefault('cstimer'),
  // Playback setup anchor. Written when the selector changes so copied links
  // reproduce whether the alg starts at setup or finishes at setup.
  anchor: parseAsStringEnum(['start', 'end'] as const),
  imageInverse: parseAsStringEnum(['1'] as const),
  // An explicit group renderer selects the sticker CubeRoot model. Leave an
  // omitted renderer distinct so only new simulator views default to matte.
  renderer: parseAsStringEnum([...SIM_RENDERERS]),
  // Exact IDs are validated against the active puzzle's own catalog.
  hardware: parseAsString,
  design: parseAsString,
  edition: parseAsString,
  film: parseAsStringEnum(['1', 'theme'] as const),
  capMagnet: parseAsInteger,
  screw: parseAsInteger,
  light: parseAsStringEnum([...WEILONG_LIGHTS]),
  edgeMagnet: parseAsInteger,
  spring: parseAsStringEnum(['1'] as const),
  finish: parseAsStringEnum(['uv', 'matte'] as const),
  spread: parseAsInteger,
  travel: parseAsInteger,
  tension: parseAsInteger,
  magnet: parseAsInteger,
  repulsion: parseAsStringEnum(['0'] as const),
  uncap: parseAsStringEnum(['1'] as const),
  bare: parseAsStringEnum(['1'] as const),
  part: parseAsStringEnum([...inspectionParts]),
  // 按阶段展示色块(twizzle edit 的 Stickering,issue #27)。默认 'full' 省略;
  // 值 = cubing.js 阶段名(OLL/Cross/CMLL…),NxN 走引擎遮罩,megaminx/fto 走
  // cubing.js 原生。不支持的拼图忽略(下拉也隐藏)。
  stickering: parseAsString.withDefault('full'),
  // 阶段配色朝向(整体转前缀,lib/cube-orientation 的 24 档):遮罩位置不变,
  // 只重贴六面颜色。默认 ''(UF,恒等)省略;仅 NxN 引擎遮罩消费。
  stickeringRot: parseAsString.withDefault(''),
  // 自定义阶段的本位贴纸样式，可分享。旧链接 U:0,2;F:3-5 使用 stickeringPick；
  // 新画笔 regular=U:0,2|dim=F:3-5 将各格样式单独保存。
  stickeringMask: parseAsString.withDefault(''),
  // 当前画笔(同时兼容旧链接的统一样式)与未设置贴纸的默认样式。
  stickeringPick: parseAsStringEnum([...CUSTOM_BRUSHES]).withDefault('regular'),
  stickeringRest: parseAsStringEnum([...CUSTOM_TREATMENTS]).withDefault('ignored'),
};

interface SimDocumentSeed {
  params: Record<string, string>;
  settings?: SimSettings;
  imageSpec?: ImageSpec;
  timestamp?: number;
  capture?: { setup: string; alg: string };
  sceneRotation?: [number, number, number, THREE.EulerOrder];
}

interface SimEditorProps {
  scope?: string;
  active: boolean;
  seed?: SimDocumentSeed;
  snapshotRef?: RefObject<(() => Promise<SimDocumentSeed>) | null>;
  onModeChange: (mode: 'sim' | 'draw') => void;
  onNew: (puzzle: SimPuzzle) => void;
  onImport: () => void;
  onUndo?: () => void;
  redo?: boolean;
  busy: boolean;
}

function SimEditor({ scope = '', active, seed, snapshotRef, onModeChange, onNew, onImport, onUndo, redo, busy }: SimEditorProps) {
  const t = useT();
  const { i18n } = useTranslation();
  const { isMember } = useMembership();
  // 管理员自建遮罩(DB)。首屏为空 → 按代码清单渲染;拉到后 stickering effect 重跑。
  const stageDimming = useStageDimming();
  const { rows: simMaskRows } = useSimMasks();

  // Sim editor state in the URL (replace semantics — not navigation).
  // puzzle ALWAYS appears in the URL (clearOnDefault:false keeps even '3'); a mount
  // effect force-writes it so a bare /sim resolves to /sim?puzzle=3 — the puzzle
  // identity is never silently dropped (which used to read back as a 3x3 fallback).
  const seedQuery = useMemo(() => {
    if (!seed) return null;
    return Object.fromEntries(Object.entries(SIM_QUERY_PARSERS).map(([key, parser]) => {
      const raw = key === 'stickering' && seed.params[key] === 'cross_full' ? 'Cross' : seed.params[key];
      return [key, (raw === undefined ? null : parser.parse(raw)) ?? ('defaultValue' in parser ? parser.defaultValue : null)];
    })) as inferParserType<typeof SIM_QUERY_PARSERS>;
  }, [seed]);
  const urlKeys = useMemo(() => Object.fromEntries(Object.keys(SIM_QUERY_PARSERS).map(key => [key, `${scope}${key}`])), [scope]);
  const [urlQuery, setQuery] = useQueryStates(SIM_QUERY_PARSERS, { history: 'replace', scroll: false, urlKeys });
  const [queryInitialized, setQueryInitialized] = useState(!seed);
  const requested = !queryInitialized && seedQuery ? seedQuery : urlQuery;
  useEffect(() => {
    // URL flush resolves before every subscriber renders. Keep the seed until
    // this document has observed the atomic update, avoiding a wrong-workspace flash.
    if (seedQuery && !queryInitialized && Object.entries(seedQuery)
      .every(([key, value]) => urlQuery[key as keyof typeof urlQuery] === value)) setQueryInitialized(true);
  }, [seedQuery, queryInitialized, urlQuery]);

  const algParam = requested.alg || '';
  const setupParam = requested.setup || '';
  const imageMode = requested.tool === 'image';
  const animationMode = !scope;
  const drawMode = !animationMode && (requested.tool === 'draw' || imageMode);
  const captureMode = !animationMode && !drawMode;
  const activeRef = useRef(active);
  activeRef.current = active;
  const [panelExpanded, setPanelExpanded] = useState(false);
  const panelId = `${scope}sim-task-panel`;
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = pageRef.current;
    const viewport = window.visualViewport;
    if (!page || !viewport) return;
    const syncViewport = () => {
      for (const [name, value] of [
        ['--sim-visible-height', `${viewport.height}px`],
        ['--sim-visible-top', `${viewport.offsetTop}px`],
      ]) {
        if (page.style.getPropertyValue(name) !== value) page.style.setProperty(name, value);
      }
    };
    syncViewport();
    viewport.addEventListener('resize', syncViewport);
    viewport.addEventListener('scroll', syncViewport);
    return () => {
      viewport.removeEventListener('resize', syncViewport);
      viewport.removeEventListener('scroll', syncViewport);
      page.style.removeProperty('--sim-visible-height');
      page.style.removeProperty('--sim-visible-top');
    };
  }, []);
  const [openPanel, setOpenPanel] = useState<'appearance' | 'algs' | null>('appearance');
  // Drawing owns its puzzle; entering a template must never replace the animation.
  const [initialDrawPuzzle] = useState(() => normalizeDrawPuzzle(requested.puzzle));
  const drawPuzzle = imageMode ? 'fto' : normalizeDrawPuzzle(requested.drawPuzzle ?? initialDrawPuzzle);
  const [drawOrder, setDrawOrder] = useState(typeof drawPuzzle === 'number' ? drawPuzzle : 3);
  useEffect(() => { if (typeof drawPuzzle === 'number') setDrawOrder(drawPuzzle); }, [drawPuzzle]);
  const [initialImageAlg] = useState(() => imageMode || requested.puzzle === 'fto' ? requested.alg ?? '' : '');

  const puzzleParam: SimPuzzle = useMemo(() => {
    const raw = requested.puzzle;
    if (!raw) return NXN_ORDER_DEFAULT;
    if (raw === 'sq1' || raw === 'sq2' || raw === 'sq4') return raw;
    if (raw === 'ivy') return 'ivy';
    if (raw === 'dino') return 'dino';
    if (raw === 'redi') return 'redi';
    if (raw === 'rex') return 'rex';
    if (raw === 'heli') return 'heli';
    if (raw === 'gear') return 'gear';
    if (isTwistyPuzzle(raw)) return raw;
    if (raw === 'pyraminx_duo') return raw;
    if (raw === 'ghost') return 'ghost';
    if (raw === 'custom') return 'custom';
    if (raw === 'mirror' || raw === 'mirror2' || raw === 'sphere') return raw;
    if (raw === 'clock') return 'clock';
    if (raw === 'magic' || raw === 'mmagic') return raw;
    if (isPgPuzzleId(raw)) return raw as SimPuzzle;
    const n = parseInt(raw, 10);
    if (!Number.isFinite(n) || n < NXN_ORDER_MIN || n > NXN_ORDER_MAX) return NXN_ORDER_DEFAULT;
    return n;
  }, [requested.puzzle]);

  const [storedSettings, setSettings] = useState<SimSettings>(() => {
    const saved = resolveBackViewOptions(seed?.settings ?? { ...loadSettings(), viewMode: 'cube' as const });
    if (!requested.anchor) return saved;
    return { ...saved, playbackMode: requested.anchor === 'end' ? 'algorithm' : 'moves' };
  });
  // Resolve the actual model before sharing or snapshotting. A saved picture
  // or room still needs the simple renderer, as do standalone drawing views.
  const defaultMatte = animationMode && supportsSpeedCube(puzzleParam)
    && !roomCubeActive(puzzleParam, storedSettings.roomTheme)
    && !(typeof puzzleParam === 'number' && storedSettings.pictureCube);
  const query = useMemo(() => {
    if (requested.hardware === 'cuberoot' && requested.edition === 'original' && requested.renderer === 'speed') {
      // A legacy workshop URL carries a real recipe. Keep its controls on a modeled edition.
      if (requested.design) return { ...requested, edition: 'matte', renderer: 'speed' as const };
      return { ...requested, hardware: null, edition: null, renderer: 'group' as const };
    }
    if (!requested.renderer && defaultMatte && !requested.hardware && !requested.finish) {
      return { ...requested, renderer: 'speed' as const, hardware: 'cuberoot', edition: 'matte' };
    }
    return { ...requested, renderer: requested.renderer ?? 'group' };
  }, [requested, defaultMatte]);

  const discipline = animationMode && query.event && puzzleForSize[asSize(query.event)] === puzzleParam
    ? query.event : undefined;
  const [maskedEvent, setMaskedEvent] = useState<Discipline | null>(null);
  const blind = !!discipline && maskedEvent === discipline;
  // Keep finish and spread in the URL when visiting a puzzle without a
  // physical model. Return to them automatically on a supported order.
  const selectedRenderer = (query.renderer === 'speed' && !supportsSpeedCube(puzzleParam))
    || (puzzleParam === 'clock' && query.renderer === 'cubing') ? 'group' : query.renderer;
  const speedActive = selectedRenderer === 'speed';
  // Old links without a hardware ID can still specify a surface.
  const customFinish = query.hardware === 'cuberoot'
    ? (query.edition === 'uv' ? 'uv' : 'matte')
    : !query.hardware ? query.finish : null;
  const stockActive = speedActive && !customFinish && !!sizeForPuzzle(puzzleParam);
  const { choice, lines } = useFactorySelection(stockActive, puzzleParam, query);
  // Never apply workshop data to a real product, another order, or a different renderer.
  const custom = useMemo(() => {
    if (puzzleParam !== 3 || !speedActive || query.hardware !== 'cuberoot' || !query.design) return;
    const d = query.design === '1' ? workshop.createDesign(query.edition === 'uv' ? 'uv' : 'matte')
      : workshop.decodeDesign(query.design, query.edition);
    return d && workshop.designHardware(d);
  }, [puzzleParam, speedActive, query.hardware, query.design, query.edition]);
  // Keep the draft for this page only. A stock link cannot load it, and
  // named saves are the only designs written to persistent storage.
  const draftDesign = useRef<workshop.Design | undefined>(undefined);
  useEffect(() => {
    if (custom?.design) draftDesign.current = custom.design;
  }, [custom]);
  const [magnetView, setMagnetView] = useState<workshop.Circuit>();
  const factory = choice?.hardware ?? custom;
  const legacy = choice?.legacy;
  const speedCube = useMemo<SpeedCubeView | null>(() => speedActive && (!stockActive || factory) ? {
    finish: factory ? 'stock' : customFinish ?? 'uv',
    magnetView: factory?.design && !query.part ? magnetView : undefined,
    spread: Math.max(0, Math.min(100, query.spread ?? 0)),
    factory,
    bare: !!factory && query.bare === '1',
    part: factory && query.part && inspectableParts(typeof puzzleParam === 'number' ? puzzleParam : 0, factory).includes(query.part)
      ? query.part : undefined,
    ...(puzzleParam === 3 && {
      maglev: legacy,
      light: legacy?.version === 'ai-guided' ? query.light ?? 'guide' : undefined,
      uncap: !!factory && query.uncap === '1',
    }),
  } : null, [speedActive, stockActive, puzzleParam, factory, magnetView, legacy, query.light, customFinish, query.spread, query.uncap, query.bare, query.part]);
  const setCubeLight = useCallback((light: WeiLongLight) => {
    void setQuery({ light: light === 'guide' ? null : light });
  }, [setQuery]);
  // Recreate the dial only for a different drive. Restoring a link must
  // never spin or sound the previous model's ratchet.
  const dials = useMemo(() => new MaglevDials(legacy ?? (factory ? factoryPose(factory) : MAGLEV_DEFAULT),
    legacy ? undefined : factory),
    // All subsequent changes on the same drive are synchronised below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [legacy?.model, legacy?.version, factory?.id, factory?.edition]);
  const exploded = !!(speedCube?.spread || speedCube?.part);
  const inspecting = exploded || !!speedCube?.uncap;
  const lidVisible = puzzleParam === 3 && !speedCube?.part && !speedCube?.uncap;

  // Force the puzzle id into the URL on mount (clearOnDefault:false keeps it there):
  // a bare /sim becomes /sim?puzzle=3 so the project is always explicit and never
  // silently resolves to the 3x3 fallback.
  useEffect(() => {
    void setQuery({
      // The drawing editor waits for an exact match with its seed before accepting edits.
      ...(seed ? requested : {}),
      ...(!seed && requested.hardware === 'cuberoot' && requested.edition === 'original' && {
        renderer: query.renderer, hardware: query.hardware, edition: query.edition,
      }),
      puzzle: String(puzzleParam),
      ...(query.stickering === 'cross_full' ? { stickering: 'Cross' } : {}),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The puzzle-image studio is mounted as the /sim 图像 panel — every puzzle has it. Its
  // puzzle is NOT chosen inside the panel — the sim's own puzzle dropdown is the single
  // selector, mapped here into the studio's vocabulary (mirror → cube of that order).
  // spec 渲染器(visualcube / sr)认识的拼图走完整 studio;其余(fto / 枫叶 / 恐龙 /
  // 齿轮 / PG 目录 / 自定义切割…)走 engine-only 模式 —— 伴图 = 实时矢量镜像(引擎
  // world 走 BSP/示意导出;twisty 渲染时从 TwistyPlayer vantage 投影,同截图 SVG 路径),
  // 面板只剩预览 + 截图组 + SVG/PNG 下载。
  const imgSpecRenderable = typeof puzzleParam === 'number' || puzzleParam === 'mirror'
    || puzzleParam === 'mirror2' || puzzleParam === 'sq1' || puzzleParam === 'skewb'
    || puzzleParam === 'pyraminx' || puzzleParam === 'megaminx';
  const imageStudioEngineOnly = !imgSpecRenderable;
  const imgPuzzle = useMemo((): { puzzleType: PuzzleType; cubeSize: number } => {
    if (typeof puzzleParam === 'number') return { puzzleType: 'cube', cubeSize: puzzleParam };
    if (puzzleParam === 'mirror') return { puzzleType: 'cube', cubeSize: 3 };
    if (puzzleParam === 'mirror2') return { puzzleType: 'cube', cubeSize: 2 };
    if (puzzleParam === 'sq1' || puzzleParam === 'skewb'
      || puzzleParam === 'pyraminx' || puzzleParam === 'megaminx') {
      return { puzzleType: puzzleParam, cubeSize: 3 };
    }
    return { puzzleType: 'cube', cubeSize: 3 };
  }, [puzzleParam]);
  // A twisty puzzle is rendered by the in-house engine when it has an engine
  // alternative AND the renderer toggle is off cubing.js (default 'cubing' keeps the
  // cubing.js TwistyPlayer). The non-cubing view is always the engine + group panel
  // ('group'; stale 'engine' links land here too). `twisty` = "use the cubing.js path"
  // — false for engine-skewb, which then falls through to the World/Three.js route below.
  const useEngine = isTwistyPuzzle(puzzleParam) && ENGINE_TWISTY.has(puzzleParam)
    && query.renderer !== 'cubing';
  // A PuzzleGeometry puzzle (explore set) renders via cubing.js TwistyPlayer's
  // experimentalPuzzleDescription — twisty-class, no in-house engine. FTO is a promoted
  // engine-twisty whose cubing.js render also needs a description (it's not a built-in id).
  // Custom Puzzle Cuts: the editor writes query.cuts immediately (slider stays
  // responsive). TwistySection now updates the puzzle IN PLACE via the player's
  // experimentalPuzzleDescription setter (no element teardown / flash — see
  // TwistySection), so this only needs a short coalescing window to batch the
  // rapid input events of a slider drag, not the old anti-rebuild debounce.
  const customCuts = query.cuts && query.cuts.trim() ? query.cuts : DEFAULT_CUSTOM_CUTS;
  const [debouncedCuts, setDebouncedCuts] = useState(customCuts);
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedCuts(customCuts), 60);
    return () => window.clearTimeout(id);
  }, [customCuts]);

  const pgDef = puzzleParam === 'custom'
    ? debouncedCuts
    : typeof puzzleParam === 'string'
      ? (PG_DEF_BY_ID[puzzleParam] ?? ENGINE_TWISTY_DEF[puzzleParam])
      : undefined;
  const twisty = (isTwistyPuzzle(puzzleParam) || pgDef !== undefined) && !useEngine;

  // 「去复盘」头部链接:把当前打乱 / 解法交给 /recon/submit,与 recon 表单的「去模拟器」互为往返。
  // 引擎版 skewb/pyra/mega 的自有记号尚未贯通 /recon；FTO 在交接时换算模拟器与 EIF 的面名。
  // 解法先剥手部记号(FTN / 换手 / 推法),否则 recon 的 alg 解析会被这些注解噎住。
  const reconHref = useMemo(() => {
    const ev = discipline ? wcaToReconEvent(discipline) : useEngine && puzzleParam !== 'fto' ? null : reconEventForSim(puzzleParam);
    if (!ev) return null;
    const solution = ev === 'fto' ? algParam : stripHandMarks(algParam);
    return `/recon/submit?${buildReconSubmitQuery(ev, setupParam, solution, { fromSimulator: true })}`;
  }, [useEngine, puzzleParam, setupParam, algParam, discipline]);

  const containerRef = useRef<HTMLDivElement>(null);
  const turnReadout = useRef<HTMLOutputElement>(null);
  // Slot below the cube canvas that PlayerControls portals its playback bar into
  // (twizzle-style controls directly under the puzzle). state (not ref) so the
  // portal re-renders once the node mounts.
  const [apiDocHost, setApiDocHost] = useState<HTMLDivElement | null>(null);
  const [captureStickeringSlot, setCaptureStickeringSlot] = useState<HTMLDivElement | null>(null);
  const [playbackSlot, setPlaybackSlot] = useState<HTMLDivElement | null>(null);
  // Background selector host in the canvas tools row; state updates its portal
  // when switching between animation and capture mode.
  const [bgSlot, setBgSlot] = useState<HTMLDivElement | null>(null);
  const worldRef = useRef<World | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const [lessonSlot, setLessonSlot] = useState<HTMLDivElement | null>(null);
  const [showLesson, setShowLesson] = useState(false);
  const lessonFrame = useRef<((dt: number) => void) | null>(null);
  // The practice scene stays at its playback position. Both teaching variants
  // draw into the existing stage renderer and share its canvas and resize loop.
  const mountLesson = useCallback<GripDemoMount>(({ host, puzzle, onFrame, onRendered }) => {
    const renderer = rendererRef.current;
    const practice = worldRef.current;
    const practiceCube = practice && asNxN(practice);
    if (!renderer || !practice || !practiceCube) throw new Error('Simulator stage unavailable');
    const lesson = new World();
    if (puzzle && puzzle !== 3) lesson.setPuzzle(puzzle);
    attachInteraction(lesson);
    lesson.faceHints.hide();
    const draw = (dt: number) => {
      if (lesson.width !== practice.width || lesson.height !== practice.height) {
        lesson.width = practice.width;
        lesson.height = practice.height;
        lesson.resize();
      }
      if (onFrame?.(lesson, dt)) lesson.dirty = true;
      if (!lesson.dirty && !lesson.cube.dirty) return;
      renderer.clear();
      renderer.render(lesson.scene, lesson.camera);
      onRendered?.(lesson);
      lesson.dirty = false;
      lesson.cube.dirty = false;
    };
    practiceCube.twister.setAnimationPaused(true);
    lessonFrame.current = draw;
    return {
      world: lesson, interactionTarget: host, invalidate() { lesson.dirty = true; },
      dispose() {
        if (lessonFrame.current === draw) {
          lessonFrame.current = null;
          practice.dirty = true;
        }
        practiceCube.twister.setAnimationPaused(false);
        lesson.controller.stop();
        lesson.disposePuzzles();
      },
    };
  }, []);
  const toucherRef = useRef<Toucher | null>(null);
  // Back-view mini window (NxN / SQ1 only — twisty puzzles use cubing.js native
  // backView). Second renderer shares world.scene with a camera mirrored 180°
  // about Y, rendered into an overlay canvas so snapshots/exports stay clean.
  const swapTweenRef = useRef<Tween | null>(null);
  const backFrameRef = useRef<HTMLDivElement>(null);
  const backViewButtonRef = useRef<HTMLButtonElement>(null);
  const playbackSettingsButtonRef = useRef<HTMLButtonElement>(null);
  const backViewRef = useRef<BackView | null>(null);
  const backSizeRef = useRef<number>(140);
  const wasCompleteRef = useRef(false);
  const moveHistoryRef = useRef<((redo: boolean) => void) | null>(null);
  const userMoveRef = useRef<((action: TwistAction | string, anchoredSetup?: { setup: string }) => string | void) | null>(null);
  // Debug "hold partial turn": closure that snaps the currently-frozen SQ1/Ivy
  // partial turn back to its pre-drag pose (NxN's frozen layer lives in the
  // controller). Cleared by clearPartialFreeze() — called before any new gesture,
  // on toggle-off, and (ref dropped) after any committed cube change.
  const partialSnapBackRef = useRef<(() => void) | null>(null);
  const clearPartialFreeze = useCallback(() => {
    if (partialSnapBackRef.current) { partialSnapBackRef.current(); partialSnapBackRef.current = null; }
    worldRef.current?.controller.clearFrozen();
    if (worldRef.current) worldRef.current.dirty = true;
  }, []);
  // pyraminx / skewb / megaminx TwistyPlayer instance — used by PlayerControls
  // to jumpToStart + play during animateScramble.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const twistyPlayerRef = useRef<any>(null);
  const [twistyPlaybackPlayer, setTwistyPlaybackPlayer] = useState<TwistyPlaybackPlayer | null>(null);
  const [viewResetVersion, setViewResetVersion] = useState(0);
  const firstBlankPress = useRef<Promise<boolean> | null>(null);

  const [orderState, setOrder] = useState<number>(3);
  // Pin the UI's logical order during the render that changes the URL too, before
  // the world-sync effect runs (e.g. selecting sphere while a 2×2 is active).
  const order = puzzleParam === 'sphere' ? 3 : orderState;
  const puzzleKind = puzzleParam;
  const [fullscreen, setFullscreen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try { return localStorage.getItem('sim.fullscreen') === '1'; } catch { return false; }
  });
  // Load the large flat-template bundle only after the user first enters drawing.
  // Keep it mounted afterwards so switching back to the simulator does not discard work.
  const [drawVisited, setDrawVisited] = useState(drawMode);
  const [drawDocument, setDrawDocument] = useState<DrawExport | null>(null);
  useEffect(() => {
    if (drawMode) setDrawVisited(true);
  }, [drawMode]);
  // Skewb notation choice — only meaningful when puzzleKind === 'skewb'.
  const [skewbNotation, setSkewbNotationState] = useState<SkewbNotation>(() => {
    if (typeof window === 'undefined') return 'wca';
    try { return localStorage.getItem('sim.skewb.notation') === 'sarah' ? 'sarah' : 'wca'; }
    catch { return 'wca'; }
  });
  const setSkewbNotation = useCallback((n: SkewbNotation) => {
    setSkewbNotationState(n);
    persistItem('sim.skewb.notation', n);
  }, []);
  const toPlayerText = useCallback((text: string) => {
    if (puzzleParam === 'fto' && query.renderer === 'cubing') return toCubingFtoFaceAliases(text);
    if (puzzleParam === 'skewb') return toWcaSkewb(text, skewbNotation);
    if (puzzleParam === 'kilominx') return toCubingKilominx(text, query.kiloNotation);
    return text;
  }, [puzzleParam, skewbNotation, query.kiloNotation, query.renderer]);
  const setKilominxNotation = useCallback((next: KilominxNotation, setup: string, alg: string) => {
    setQuery({ kiloNotation: next, setup: setup || null, alg: alg || null });
  }, [setQuery]);
  const fallbackMoves = useMemo(() => puzzleParam === 'kilominx'
    ? KILOMINX_FACE_MOVES.map((move) => ({ move, label: fromCubingKilominx(move, query.kiloNotation) }))
    : undefined, [puzzleParam, query.kiloNotation]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    persistItem('sim.fullscreen', fullscreen ? '1' : '0');
  }, [fullscreen]);

  const [engineFailed, setEngineFailed] = useState(false);
  const [engineAttempt, setEngineAttempt] = useState(0);
  const [worldTick, setWorldTick] = useState(0);
  // Publish only after setPuzzle + settings have completed. The URL changes before
  // that parent effect; children must not replay the new puzzle on the old cube.
  const [activeCube, setActiveCube] = useState<World['cube'] | null>(null);
  // Normalize old saves and embedded presets too. Puzzles without a hand
  // model can still use hints even if the hand preference is remembered.
  const supportsHands = resolveCaps(puzzleKind, selectedRenderer, exploded, speedCube?.uncap).supports.hands;
  const settings = useMemo(() => supportsHands && storedSettings.hands && storedSettings.hint
    ? { ...storedSettings, hint: false } : storedSettings, [storedSettings, supportsHands]);
  const roomsActive = !twisty && !speedActive && roomCubeActive(puzzleParam, settings.roomTheme);
  const netMode = !blind && !showLesson && !roomsActive && !speedActive && settings.viewMode === 'net' && typeof puzzleParam === 'number';
  const clockMode = puzzleParam === 'clock' && !speedActive;
  const flatMode = netMode || clockMode;
  const showBackViewFrame = animationMode && !blind && !twisty && !flatMode;
  const backViewAnimation = useBackViewMotion(
    backFrameRef, backViewButtonRef, settings.backView, showBackViewFrame && active && worldTick > 0 && !settings.hint,
    playbackSettingsButtonRef,
  );
  const pictureCubeActive = !roomsActive && !speedActive && typeof puzzleParam === 'number'
    && settings.pictureCube
    && countPictureFaces(settings.pictureFaces) > 0;
  const pictureImageStudioEngineOnly = imageStudioEngineOnly || pictureCubeActive || roomsActive || speedActive;
  useEffect(() => {
    if (!query.anchor) return;
    const playbackMode = query.anchor === 'end' ? 'algorithm' : 'moves';
    setSettings((prev) => prev.playbackMode === playbackMode ? prev : { ...prev, playbackMode });
  }, [query.anchor]);
  const handleSettingsChange = useCallback((next: SimSettings) => {
    if (next.playbackMode !== settings.playbackMode) {
      void setQuery({ anchor: next.playbackMode === 'algorithm' ? 'end' : 'start' });
    }
    setSettings(previous => resolveBackViewOptions(next, next.hint && !previous.hint ? 'hint' : 'backView'));
  }, [setQuery, settings.playbackMode]);
  const [keymap, setKeymap] = useState<Record<string, KeyMove>>(() => loadKeymap());
  const keymapRef = useRef(keymap);
  useEffect(() => { keymapRef.current = keymap; saveKeymap(keymap); }, [keymap]);

  // The current-state image is one source inside the drawing workspace.
  const imageOpen = active && captureMode;

  // 交换主图 ↔ 伴图(伴图铺满画布、实时 3D 缩进左上小框)。观察偏好,走 localStorage。
  // 交换态下渲染器/world 真调到小框尺寸(resize 闭包读 imgSwapRef;CSS 只钉显示位),
  // 否则 Toucher 的像素坐标与射线拾取对不上,小框里没法拖。
  const [imgSwap, setImgSwap] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try { return localStorage.getItem('sim.img.swap') === '1'; } catch { return false; }
  });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    persistItem('sim.img.swap', imgSwap ? '1' : '0');
  }, [imgSwap]);
  const imgSwapRef = useRef(false);
  const resizeMainViewRef = useRef<(() => void) | null>(null);

  const settingsRef = useRef(settings);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  // 自定义阶段的选取粒度是临时的「怎么解释点击」,不进 URL
  // (进 URL 的只有选中清单 stickeringMask —— 那才是可分享的内容)。
  const [customGrain, setCustomGrain] = useState<PickGrain>('sticker');
  const paintSnapshot = useMemo<CustomMaskSnapshot>(() => ({
    mask: paintSids(query.stickeringMask, [], query.stickeringPick, query.stickeringPick),
    rest: query.stickeringRest,
  }), [query.stickeringMask, query.stickeringPick, query.stickeringRest]);
  const maskHistory = useRef({ puzzle: puzzleParam, history: new CustomMaskHistory(paintSnapshot) });
  const [, refreshMaskHistory] = useState(0);
  // Navigation and puzzle changes start a new history; local writes already set current.
  useEffect(() => {
    const state = maskHistory.current;
    if (state.puzzle !== puzzleParam || !state.history.matches(paintSnapshot)) {
      maskHistory.current = { puzzle: puzzleParam, history: new CustomMaskHistory(paintSnapshot) };
      refreshMaskHistory(n => n + 1);
    }
  }, [puzzleParam, paintSnapshot]);
  const writeCustomMask = useCallback((next: CustomMaskSnapshot) => {
    setQuery({ stickeringMask: next.mask || null, stickeringRest: next.rest });
    refreshMaskHistory(n => n + 1);
  }, [setQuery]);
  const recordCustomMask = useCallback((next: CustomMaskSnapshot) => {
    if (maskHistory.current.history.record(next)) writeCustomMask(next);
  }, [writeCustomMask]);
  const undoCustomMask = useCallback(() => {
    const next = maskHistory.current.history.undo();
    if (next) writeCustomMask(next);
  }, [writeCustomMask]);
  const redoCustomMask = useCallback(() => {
    const next = maskHistory.current.history.redo();
    if (next) writeCustomMask(next);
  }, [writeCustomMask]);
  // 点击处理装在 world 初始化的闭包里(只注册一次),要读最新状态只能过 ref。
  const customPickRef = useRef<((idx: number, face: FACE) => void) | null>(null);

  // 换拼图 / 换渲染器 → 把视角落到该拼图的开局默认(defaultViewFor)。同为 NxN 只换阶数时
  // 不重置,保留用户手调的角度;其余(换拼图类型、engine↔cubing 切换、首次挂载)都重取默认。
  // 单个 viewAngle 字段在两渲染器下度数含义不同,所以这是唯一自洽的做法 —— 不能跨拼图沿用。
  const prevViewPuzzleRef = useRef<SimPuzzle | null>(null);
  useEffect(() => {
    const prev = prevViewPuzzleRef.current;
    prevViewPuzzleRef.current = puzzleParam;
    if (prev === null && seed?.settings) return;
    if (typeof prev === 'number' && typeof puzzleParam === 'number') return; // 仅换阶数,保留手调
    const dv = defaultViewFor(puzzleParam, twisty);
    setSettings((s) => (s.viewAngle === dv.viewAngle && s.viewGradient === dv.viewGradient
      ? s : { ...s, viewAngle: dv.viewAngle, viewGradient: dv.viewGradient }));
  }, [puzzleParam, twisty, seed]);

  // Host for the 图像 preview, floated over the canvas' top-left (the studio portals
  // its preview section in here — see PuzzleImageStudio previewHost). State, not a
  // ref, because the studio must re-render once the host element exists.
  const [imageHost, setImageHost] = useState<HTMLDivElement | null>(null);

  // The studio panel is driven entirely by the sim: its puzzle comes from the sim's
  // `puzzle=` dropdown (imgPuzzle — keeps `pzl` out of the URL) and its alg + colour
  // scheme are the sim's own (imgInherit — keeps `alg`/`case`/`sch` out too). Both are
  // injected into the codec so a cold `?img_…` link parses `view`/rotation against the
  // right puzzle and the panel never holds a second, conflicting copy of the sim's state.
  const imgInherit = useMemo<InheritedFields>(() => {
    const fc = settings.faceColors;
    const raw = [setupParam, algParam].filter((x) => x && x.trim()).join(' ');
    // Skewb: translate Sarah → WCA (as the left TwistyPlayer does) before the sr preview parses it,
    // so both sides read the notation identically. sr's skewb parser only knows R/U/L/B and would
    // mis-split Sarah's UL/UR into U+L; toWcaSkewb is identity for the default WCA notation, so this
    // only changes anything for Sarah users. (No chirality translation is needed — sr and cubing.js
    // agree on R/U/L/B move semantics, verified.)
    const applied = toPlayerText(raw);
    const stageMask = imgPuzzle.puzzleType === 'cube'
      ? visualcubeMaskForStickering(imgPuzzle.cubeSize, query.stickering)
      : '';
    const stageColors = query.stickeringRot && query.stickering !== 'full'
      && query.stickering !== CUSTOM_STICKERING
      ? orientedCubeFaceColors(query.stickeringRot, fc)
      : fc;
    return {
      algType: 'alg', algorithm: applied,
      stageMask, maskAlg: '',
      faceU: stageColors.U, faceR: stageColors.R, faceF: stageColors.F,
      faceD: stageColors.D, faceL: stageColors.L, faceB: stageColors.B,
    };
  }, [settings.faceColors, setupParam, algParam, toPlayerText,
      imgPuzzle, query.stickering, query.stickeringRot]);
  const [imgSpec, setImgSpec] = useImageSpec(`${scope}img_`, { puzzle: imgPuzzle, inherit: imgInherit },
    seed?.imageSpec ?? (seed ? readSpecFromParams(seed.params, 'img_', { puzzle: imgPuzzle, inherit: imgInherit }) : undefined));
  // Static/spec rendering is an exact fallback only when it can encode every visible
  // piece of simulator state. Engine-only puzzles and picture/room scenes have no
  // accurate spec model. They and unsupported stage stickerings must wait for the
  // live mirror, including after changing puzzles while an export menu is open.
  const stickeringAffectsView = query.stickering !== 'full'
    && resolveCaps(puzzleParam, query.renderer).supports.stickering;
  const staticFallbackExact = seed?.timestamp === undefined && !pictureImageStudioEngineOnly && (!stickeringAffectsView
    || (typeof puzzleParam === 'number'
      && visualcubeMaskForStickering(puzzleParam, query.stickering) !== ''));

  // trans(X 光)不是单纯换张伴图,而是接管内核外观的预设:选中时内核色 / 内核不透明度
  // 由 TRANS_CORE 顶掉,3D 与伴图同吃这一份 —— 否则会出现「大魔方实心、小图半透明」。
  // 持久化的 settings 一个字节不动(saveSettings 存的仍是 settings),切回别的视图立刻恢复;
  // 外观区那两行同步锁死(PlayerControls 的 transCore),不给出「滑块 100% 而图是 50%」的假读数。
  const transCore = !speedActive && typeof puzzleParam === 'number' && imgSpec.cubeView === 'trans';
  const plainCaps = requiresPlainCaps(discipline);
  const centerMark = useMemo(() => !plainCaps && settings.logo === 'factory'
    ? capMark(speedCube?.maglev, speedCube?.factory) : undefined,
  [plainCaps, settings.logo, speedCube?.maglev, speedCube?.factory]);
  const renderSettings = useMemo(() => {
    // Suppress incompatible layers only in the live view. User preferences,
    // including uploaded pictures, stay intact for the classic renderer.
    const current = withCustomLogoAccess({ ...settings, backView: animationMode && settings.backView }, isMember);
    const neutral = '#aeb2b5'; // The neutral practice shell is a physical, theme-independent material.
    return {
      ...withTransCore(current, transCore),
      // Dragging the slider should only update the physical model. The shared
      // settings and gesture bindings change only when crossing zero.
      speedCube: speedActive, exploded, capMark: centerMark,
      ...(speedActive && {
        coreStyle: 'normal' as const, roomTheme: 'off' as const, pictureCube: false, pictureBaseColors: false,
      }),
      ...(inspecting && { faceLabels: false, hands: false, handsSkeleton: false, showSmplxBody: false, hint: false, logo: lidVisible ? current.logo : 'none' as const }),
      ...(exploded && { dragEmpty: 'view' as const, pointerTurns: false }),
      ...(plainCaps && { logo: 'none' as const }),
      ...(blind && {
        faceColors: { U: neutral, D: neutral, L: neutral, R: neutral, F: neutral, B: neutral },
        pictureCube: false, pictureBaseColors: false, roomTheme: 'off' as const,
        backView: false, faceLabels: false, hint: false, logo: 'none' as const, capMark: undefined,
      }),
    };
  }, [settings, isMember, transCore, animationMode, speedActive, exploded, inspecting, lidVisible, centerMark, plainCaps, blind]);
  const renderSettingsRef = useRef(renderSettings);
  useEffect(() => { renderSettingsRef.current = renderSettings; }, [renderSettings]);

  // Lay out the back-view mini window: size it ~30% of the smaller container
  // dimension (clamped). Single source of truth for the square pixel size
  // consumed by the back renderer's setSize.
  const layoutBackView = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const size = layoutSimOverlay(container);
    if (backSizeRef.current !== size) {
      backSizeRef.current = size;
      backViewRef.current?.setSize(size);
    }
  }, []);

  const ensureCubeCallback = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    const cube = w.cube as unknown as SimCubeMin;
    const tag = '_simBound';
    const cubeAny = cube as unknown as Record<string, unknown>;
    if (cubeAny[tag]) return;
    cubeAny[tag] = true;
    cube.callbacks.push(() => {
      const wnow = worldRef.current;
      if (!wnow) return;
      const c = wnow.cube as unknown as SimCubeMin;
      wasCompleteRef.current = c.complete;
    });
  }, []);

  // World init. Twisty puzzles (pyraminx/skewb/megaminx) don't use the cuber
  // engine — they render via cubing.js TwistyPlayer in <TwistySection> below.
  // Dependencies let cleanup tear down a live cuber instance when the user
  // switches NxN ↔ twisty. Mode changes retain the existing scene and timeline.
  useEffect(() => {
    if (twisty || drawMode) return;
    if (worldRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    const listeners = new AbortController();
    const cleanups: Array<() => void> = [];
    function dispose() {
      listeners.abort();
      for (const release of cleanups.splice(0).reverse()) {
        try { release(); } catch (error) { console.warn('[sim] cleanup failed', error); }
      }
    }
    setEngineFailed(false);

    void (async () => {
      // Dynamic import — keeps three (~1.2MB) out of the initial sim bundle.
      // Only NxN / SQ1 puzzles instantiate the renderer; twisty puzzles
      // (pyraminx/skewb/megaminx) skip this effect via the `twisty` guard.
      const THREE = await import('three');
      const diagnosticsModule = process.env.NODE_ENV !== 'production'
        ? await import('./engine/hands/uContactRecorder') : null;
      if (listeners.signal.aborted) return;

      // A recently released GPU can briefly refuse a new stencil buffer.
      // Hand Three an existing context so a failed attempt leaves no half-
      // constructed renderer listening for a later context restoration.
      const canvas = document.createElement('canvas');
      const attributes = { antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true };
      const openContext = () => {
        const context = canvas.getContext('webgl2', attributes);
        return context && 'texStorage2D' in context && !context.isContextLost() ? context : null;
      };
      let gl = openContext();
      for (const delay of [90, 270, 810]) {
        if (gl) break;
        await new Promise(resolve => window.setTimeout(resolve, delay));
        if (listeners.signal.aborted) return;
        gl = openContext();
      }
      if (!gl) throw new Error('WebGL 2 context unavailable');
      const renderer = new THREE.WebGLRenderer({ ...attributes, canvas, context: gl });
      cleanups.push(() => renderer.forceContextLoss(), () => renderer.dispose());

    const world = new World();
    canvas.addEventListener('webglcontextrestored', () => { world.dirty = true; }, { signal: listeners.signal });
    const drawScene = (renderer: THREE.WebGLRenderer, _scene: THREE.Scene, camera: THREE.Camera) =>
      world.renderScene(renderer, camera, renderSettingsRef.current.roomTheme === 'off');
    cleanups.push(
      () => world.disposePuzzles(),
      () => world.hands?.dispose(),
      () => world.controller?.stop(),
      () => {
        if (swapTweenRef.current) tweener.cancel(swapTweenRef.current);
        swapTweenRef.current = null;
      },
    );
    const handRecorder = diagnosticsModule ? new diagnosticsModule.UContactRecorder(() =>
      (world.puzzleKind === 2 || world.puzzleKind === 3 || world.puzzleKind === 4) ? world.cube as import('./engine/nxn/cube').default : null) : null;
    if (handRecorder) {
      window.__simHandRecorder = handRecorder.api;
      cleanups.push(() => {
        if (window.__simHandRecorder === handRecorder.api) delete window.__simHandRecorder;
        handRecorder.dispose();
      });
    }
    attachInteraction(world); // 指针控制器 client 注入(engine 核心已 headless 化)
    world.handsFactory = () => {
      const rig = new HandsRig();
      handRecorder?.bind(rig);
      let bodyVisible = false;
      rig.subscribeLoadState(() => {
        if (bodyVisible !== rig.fullBodyOn) {
          bodyVisible = rig.fullBodyOn;
          world.resize();
        }
        world.dirty = true;
      });
      return rig;
    };
    world.smplxLoader = loadSmplxFullBody;
    worldRef.current = world;
    cleanups.push(() => { worldRef.current = null; });
    // 手部标定/穿模 oracle 的句柄(scratchpad Playwright 脚本经它驱动 rig 内部)。
    // 仅 dev:生产 build 里 NODE_ENV 被替换成字面量,整个分支被摇掉。
    if (process.env.NODE_ENV !== 'production') {
      const diagnostics = window as unknown as { __simWorld?: World };
      diagnostics.__simWorld = world;
      cleanups.push(() => { if (diagnostics.__simWorld === world) delete diagnostics.__simWorld; });
    }
    // Any committed cube change (move / scramble / reset / replay fires callbacks)
    // re-poses the pivots, so a stale SQ1/Ivy freeze snap-back would corrupt them —
    // just drop the closure (don't snap). NxN's frozen layer is released by the
    // controller / PlayerControls before such ops.
    world.callbacks.push(() => { partialSnapBackRef.current = null; });

    renderer.autoClear = false;
    // cuber bf18e8d: explicit display colour pipeline (room themes restore it on exit).
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setClearColor(0xffffff, 0);
    // Render at ≥2× device pixels (supersampled) so high-contrast tilted edges — e.g. the
    // megaminx's bold black seams against white/colour faces — don't stairstep on 1× displays
    // where 4×MSAA alone isn't enough. Capped at 2.5× to bound fill cost on hi-DPI screens.
    const displayRatio = Math.min(Math.max(window.devicePixelRatio, 2), 2.5);
    renderer.setPixelRatio(displayRatio);
    rendererRef.current = renderer;
    cleanups.push(() => { rendererRef.current = null; });

    container.appendChild(renderer.domElement);
    cleanups.push(() => renderer.domElement.remove());
    renderer.domElement.style.outline = 'none';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.display = 'block';

    const toucher = new Toucher();
    cleanups.push(() => { toucherRef.current = null; toucher.destroy(); });
    toucher.init(renderer.domElement, world.controller.touch);
    toucherRef.current = toucher;
    const onTurnShift = (event: KeyboardEvent) => {
      if (event.key === 'Shift' && !event.repeat && toucher.target === renderer.domElement) {
        world.controller.setTurnShift(event.shiftKey);
      }
    };
    canvas.addEventListener('keydown', onTurnShift, { signal: listeners.signal });
    canvas.addEventListener('keyup', onTurnShift, { signal: listeners.signal });

    const Q = Math.PI / 2;

    // 拖动改的是 world.scene.rotation,而「左右 / 上下」滑杆存的是 0..100,两者之间没有
    // 回路 —— 所以拖完视角后读数会停在拖动前的旧值。这里反算 mapYaw / mapPitch 写回,
    // 与滚轮缩放后回写 scale 是同一套路(syncScaleToSettings)。
    //  · debounce 到手停:拖动中每帧 setState 会把整棵 React 树卷进拖拽帧。
    //  · 存浮点不 round:滑杆一格 = 1.8°,round 会让松手瞬间吸附一下。
    //  · applySettings 只在值真的变了才写 rotation,写回当前姿态不会反弹。
    const settingsFromYaw = (r: number) => (Math.atan2(Math.sin(r), Math.cos(r)) / Q + 1) * 50;
    const settingsFromPitch = (r: number) => (1 - Math.atan2(Math.sin(r), Math.cos(r)) / Q) * 50;
    let viewSyncTimer: number | null = null;
    cleanups.push(() => { if (viewSyncTimer !== null) window.clearTimeout(viewSyncTimer); });
    const syncViewToSettings = () => {
      if (viewSyncTimer) window.clearTimeout(viewSyncTimer);
      viewSyncTimer = window.setTimeout(() => {
        const w = worldRef.current;
        if (!w) return;
        // 滑杆只跨 ±90°,'view' 模式下视角可以转出这个范围 —— 出界就别写回:钳到端点会
        // 让 applySettings 把姿态硬拉回 ±90°(拖到一半镜头自己跳)。读数停在端点附近、
        // 转回范围内自动跟上,是这里唯一不打架的取法。两轴各自判断。
        const inRange = (v: number) => v >= 0 && v <= 100;
        const yaw = settingsFromYaw(w.scene.rotation.y);
        const pitch = settingsFromPitch(w.scene.rotation.x);
        setSettings((prev) => {
          const viewAngle = inRange(yaw) ? yaw : prev.viewAngle;
          const viewGradient = inRange(pitch) ? pitch : prev.viewGradient;
          return prev.viewAngle === viewAngle && prev.viewGradient === viewGradient
            ? prev
            : { ...prev, viewAngle, viewGradient };
        });
      }, 250);
    };
    /** 所有 orbit 手势的唯一出口 —— 新增手势别再直接调 orbitScene,读数会漏同步。 */
    const orbitView = (dx: number, dy: number, fromTrackpad = false) => {
      const k = mapOrbitK(settingsRef.current.sensitivity);
      if (world.puzzleKind === 'clock' || renderSettingsRef.current.dragEmpty === 'view' || renderSettingsRef.current.pointerTurns === false) {
        orbitSceneFree(world, dx, dy, k);
      } else {
        // In auto-rotate mode, leave no excess yaw for the next pointer drag to commit.
        if (fromTrackpad && settingsRef.current.dragEmpty === 'orbit' && asNxN(world)) {
          const yaw = world.scene.rotation.y;
          dx = (Math.max(-Q, Math.min(Q, yaw + dx * k)) - yaw) / k;
        }
        orbitScene(world, dx, dy, k);
      }
      syncViewToSettings();
    };

    /** 「自动转体」折出来的那个 90°:落成瞬时整体转体 + 记一步。
     *
     *  /sim 这档**两根轴都折**:俯仰折得不精确(非象限偏航下会跳一帧,见 `ViewTurns`),
     *  但它要把上下拖也记成一步 `x`,宁可跳也不能不记。纯视觉的求解器画板只折偏航。 */
    const wholeCubeTurns = (cube: NonNullable<ReturnType<typeof asNxN>>): ViewTurns => {
      const turn = (axis: 'x' | 'y'): BodyTurn => ({
        quantum: Math.PI / 2,
        commit: (positive) => {
          world.controller.clearFrozen();
          const action = new TwistAction(axis, positive, 1);
          if (cube.twister.twist(action, true, true)) userMoveRef.current?.(action);
        },
      });
      return { y: turn('y'), x: turn('x') };
    };

    world.controller.onOrbit = (dx, dy) => {
      const k = mapOrbitK(settingsRef.current.sensitivity);
      const cube = asNxN(world);
      // 手拧锁 → 按 'view' 处理:纯改 scene.rotation(无界,可以上下颠倒着看),
      // 不把跨 ±90° 的视角折成 y/x 记步。
      if (renderSettingsRef.current.dragEmpty === 'view' || renderSettingsRef.current.pointerTurns === false) {
        orbitSceneFree(world, dx, dy, k);
      } else if (cube) {
        orbitSceneAutoRotate(world, dx, dy, k, wholeCubeTurns(cube));
      } else {
        // 整体转体吃不下的拼图(这条路只有 NxN 走,留作防御)→ 钳住。
        orbitScene(world, dx, dy, k);
      }
      syncViewToSettings();
    };

    world.controller.taps.push((idx, face, opts) => {
      if (face === null) return;
      const cube = asNxN(world);
      if (!cube) return;
      // 自定义阶段编辑中:这一下是「选贴纸」,不是转层。
      const pick = customPickRef.current;
      if (pick) { pick(idx, face); return; }
      world.controller.clearFrozen();
      // 「动画」关 → 单击表面转动也瞬切(fast=true),与拖层 / 键盘一致。
      const fast = settingsRef.current.animatePlayback === false;
      const N = cube.order;
      const x = idx % N;
      const y = Math.floor((idx % (N * N)) / N);
      const z = Math.floor(idx / (N * N));
      const modInvert = opts.shift || opts.button === 2;

      if (N === 3) {
        const rule = CLICK_RULES_3X3[`${face}_${x}_${y}_${z}`];
        if (rule) {
          const action = new TwistAction(rule.sign, rule.reverse !== modInvert, 1);
          if (cube.twister.twist(action, fast, true)) userMoveRef.current?.(action);
          return;
        }
      }

      let axis: 'x' | 'y' | 'z';
      let layer: number;
      switch (face) {
        case FACE.U: axis = 'z'; layer = z; break;
        case FACE.F: axis = 'y'; layer = y; break;
        case FACE.R: axis = 'y'; layer = y; break;
        case FACE.L: axis = 'y'; layer = y; break;
        default: return;
      }
      const reverse = opts.shift || opts.button === 2;
      const group = cube.table.groups[axis]?.[layer];
      if (!group) return;
      let sign: string;
      if (N === 1) {
        sign = axis;
      } else {
        sign = opts.alt ? CubeGroup.wideFromClick(axis, layer, N).sign : group.name;
      }
      const action = new TwistAction(sign, reverse, 1);
      if (cube.twister.twist(action, fast, true)) userMoveRef.current?.(action);
    });

    world.controller.userTwist.push((action) => {
      userMoveRef.current?.(action);
    });

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    renderer.domElement.addEventListener('contextmenu', onContextMenu, { signal: listeners.signal });

    const resize = () => {
      // float-size 先算(从容器全尺寸出),交换态的小框渲染尺寸取它。
      layoutBackView();
      const swapped = imgSwapRef.current;
      const w = swapped ? backSizeRef.current : container.clientWidth;
      const h = swapped ? backSizeRef.current : container.clientHeight;
      if (w <= 0 || h <= 0) return;
      const size = renderer.getSize(new THREE.Vector2());
      // In drawing mode the 104–184 px inset is also the source of the
      // realistic preview and PNG. Keep its CSS / pointer coordinates, but
      // give the raster at least the studio's full 1000 px export resolution.
      const highRes = swapped && activeRef.current && renderSettingsRef.current.speedCube;
      const ratio = highRes ? 1024 / w : displayRatio;
      if (size.x === w && size.y === h && world.width === w && world.height === h
          && renderer.getPixelRatio() === ratio) return;
      world.width = w;
      world.height = h;
      world.resize();
      if (renderer.getPixelRatio() === ratio) {
        renderer.setSize(w, h, true);
      } else {
        // Change both at once so the inset ratio never applies to a full viewport.
        renderer.setDrawingBufferSize(w, h, ratio);
        renderer.domElement.style.width = `${w}px`;
        renderer.domElement.style.height = `${h}px`;
      }
      // setSize clears the drawing buffer. ResizeObserver can run after this
      // frame's animation callback, so repaint before the browser presents it.
      renderer.clear();
      drawScene(renderer, world.scene, world.camera);
      world.dirty = true;
    };
    resizeMainViewRef.current = resize;
    cleanups.push(() => { resizeMainViewRef.current = null; });
    resize();
    window.addEventListener('resize', resize, { signal: listeners.signal });
    const ro = new ResizeObserver(resize);
    cleanups.push(() => ro.disconnect());
    ro.observe(container);

    const settingsFromScale = (s: number) => Math.round((s - 0.5) * 100);
    let scaleSyncTimer: number | null = null;
    cleanups.push(() => { if (scaleSyncTimer !== null) window.clearTimeout(scaleSyncTimer); });
    const syncScaleToSettings = () => {
      if (scaleSyncTimer) window.clearTimeout(scaleSyncTimer);
      scaleSyncTimer = window.setTimeout(() => {
        const w = worldRef.current;
        if (!w) return;
        if (w.scale < 0.5 || w.scale > 1.5) return;
        const v = Math.max(0, Math.min(100, settingsFromScale(w.scale)));
        setSettings((prev) => prev.scale === v ? prev : { ...prev, scale: v });
      }, 250);
    };
    const screenDeltaToWorld = (dxPx: number, dyPx: number) => {
      const w = worldRef.current;
      if (!w) return { x: 0, y: 0 };
      const cubeWorldSize = SIZE * 3;
      const px = w.height;
      const k = (cubeWorldSize / w.scale) / Math.max(px, 1);
      return { x: -dxPx * k, y: dyPx * k };
    };

    // Pointer state for pinch / pan / SQ1 drag.
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartDist = 0;
    let pinchStartScale = 0;
    let pinchStartCenter = { x: 0, y: 0 };
    let pinchStartPan = { x: 0, y: 0 };
    let pinching = false;
    cleanups.push(bindWorldZoom(renderer.domElement, world, {
      locked: () => settingsRef.current.lockView,
      touching: () => activePointers.size > 0,
      orbit: (dx, dy) => orbitView(dx, dy, true),
      onZoom: syncScaleToSettings,
    }));
    let mousePanning = false;
    let panLastX = 0;
    let panLastY = 0;
    let sq1Rotating = false;
    let sq1LastX = 0;
    let sq1LastY = 0;
    let sq1Drag: SquareDragStart | null = null;
    let sq1DragLastDelta = 0;
    // SQ1 tracks both the live slash and the shape-dependent U/D rails.
    let sq1Slice: SquareSliceLive | null = null;
    const SQ1_DRAG_THRESHOLD_PX = 4;
    let sq1Pending = false;
    let sq1DownX = 0;
    let sq1DownY = 0;
    let sq1MovedPastThreshold = false;
    // Discrete corner/edge-turn gesture controllers. Every engine puzzle below shares
    // one pointer flow; each adapter only supplies its cube-specific pick/resolve logic.
    const cornerCtx: CornerGestureCtx = {
      world,
      dom: renderer.domElement,
      settings: () => ({ ...renderSettingsRef.current, holdPartialTurn: resolveCaps(world.puzzleKind, 'engine').supports.holdPartialTurn && settingsRef.current.holdPartialTurn }),
      pinching: () => pinching,
      emitMove: (token) => userMoveRef.current?.(token),
      orbit: orbitView,
      clearPartialFreeze,
      setPartialSnapBack: (fn) => { partialSnapBackRef.current = fn; },
    };
    const cornerGestures = createCornerGestureResolver(cornerCtx);
    const clockGesture = new ClockGesture(cornerCtx);
    const cornerGestureFor = (kind: unknown) => kind === 'clock' ? clockGesture : cornerGestures(kind);
    cleanups.push(() => clockGesture.cancel());
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y);

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1)) {
        e.preventDefault();
        if (settingsRef.current.lockView) return;
        mousePanning = true;
        panLastX = e.clientX;
        panLastY = e.clientY;
        renderer.domElement.setPointerCapture(e.pointerId);
        return;
      }
      if (isSquarePuzzleKind(worldRef.current?.puzzleKind) && (e.pointerType !== 'mouse' || e.button === 0)) {
        const isTouchMulti = e.pointerType === 'touch' && activePointers.size >= 1;
        if (!isTouchMulti) {
          const r0 = renderer.domElement.getBoundingClientRect();
          sq1DownX = e.clientX - r0.left;
          sq1DownY = e.clientY - r0.top;
          sq1Pending = true;
          sq1MovedPastThreshold = false;
          sq1Drag = null;
          sq1Slice = null;
          sq1DragLastDelta = 0;
          sq1Rotating = false;
          sq1LastX = e.clientX;
          sq1LastY = e.clientY;
          if (e.pointerType !== 'touch') renderer.domElement.setPointerCapture(e.pointerId);
        }
        if (e.pointerType === 'touch') {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (activePointers.size === 2) {
            if (sq1Slice) { squareSliceLiveSnapBack(sq1Slice); sq1Slice = null; } // pinch cancels a live slice
            if (sq1Drag?.kind === 'turn') squareDragSnapBack(sq1Drag);
            world.dirty = true;
            sq1Drag = null;
            sq1Rotating = false;
            sq1Pending = false;
            sq1MovedPastThreshold = false;
          }
        }
        if (e.pointerType !== 'touch') return;
      }
      const downCg = cornerGestureFor(worldRef.current?.puzzleKind);
      if (downCg && (e.pointerType !== 'mouse' || e.button === 0)) {
        const isTouchMulti = e.pointerType === 'touch' && activePointers.size >= 1;
        if (!isTouchMulti) downCg.begin(e);
        if (e.pointerType === 'touch') {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (activePointers.size === 2) downCg.cancel();
        }
        if (e.pointerType !== 'touch') return;
      }
      if (e.pointerType !== 'touch') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const [a, b] = [...activePointers.values()];
        pinchStartDist = dist(a, b);
        pinchStartScale = world.scale;
        pinchStartCenter = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        pinchStartPan = { x: world.panX, y: world.panY };
        pinching = true;
        sq1Rotating = false;
        cornerGestureFor(worldRef.current?.puzzleKind)?.onPinchStart();
        world.controller.setDisabled(true, true);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (mousePanning && e.pointerType === 'mouse') {
        const d = screenDeltaToWorld(e.clientX - panLastX, e.clientY - panLastY);
        panLastX = e.clientX;
        panLastY = e.clientY;
        world.panX += d.x;
        world.panY += d.y;
        world.resize();
        return;
      }
      if (isSquarePuzzleKind(worldRef.current?.puzzleKind)) {
        const rmove = renderer.domElement.getBoundingClientRect();
        const localX = e.clientX - rmove.left;
        const localY = e.clientY - rmove.top;
        const exact = settingsRef.current.holdPartialTurn && e.shiftKey;
        if (sq1Slice) {
          squareSliceLiveApply(sq1Slice, localY, exact);
          worldRef.current.dirty = true;
          return;
        }
        if (sq1Drag && sq1Drag.kind === 'turn') {
          const w = worldRef.current;
          const d = squareDragDelta(sq1Drag, w.scene, w.camera, localX, localY, w.width, w.height);
          if (d != null) {
            const scaled = d * mapTurnDragFactor(settingsRef.current.sensitivity);
            sq1DragLastDelta = scaled;
            squareTrack(w.cube, sq1Drag, scaled, exact);
            w.dirty = true;
          }
          return;
        }
        if (sq1Rotating) {
          const dx = e.clientX - sq1LastX;
          const dy = e.clientY - sq1LastY;
          sq1LastX = e.clientX;
          sq1LastY = e.clientY;
          orbitView(dx, dy);
          return;
        }
        if (sq1Pending && !sq1MovedPastThreshold && !pinching) {
          const dx = localX - sq1DownX;
          const dy = localY - sq1DownY;
          if (Math.hypot(dx, dy) >= SQ1_DRAG_THRESHOLD_PX) {
            sq1MovedPastThreshold = true;
            const w = worldRef.current;
            const c = w.cube;
            // 手拧锁:不解析抓取 → sq1Drag 留 null → 落到下方 orbit 分支。
            if (isSquarePuzzleCube(c) && renderSettingsRef.current.pointerTurns !== false) {
              c.twister.finish();
              tweener.finish();
              sq1Drag = squareDragStart(c, w.scene, w.camera, sq1DownX, sq1DownY, w.width, w.height);
              // If a prior hold-partial freeze is live, sq1DragStart just captured
              // its rotated pivots as the start pose — snap back & re-capture clean.
              // (Orbit returns null → freeze preserved so you can inspect it.)
              if (sq1Drag && partialSnapBackRef.current) {
                clearPartialFreeze();
                if (sq1Drag.kind === 'turn') {
                  sq1Drag = squareDragStart(c, w.scene, w.camera, sq1DownX, sq1DownY, w.width, w.height);
                }
              }
            }
            if (sq1Drag?.kind === 'slice') {
              const c2 = w.cube;
              if (!isSquarePuzzleCube(c2)) return;
              const sliceDir: 1 | -1 = (localY < sq1DownY) ? -1 : 1;
              if ((settingsRef.current.holdPartialTurn || squareHasSliceTrack(c2)) && squareSlashValid(c2)) {
                clearPartialFreeze();
                sq1Slice = squareSliceLiveStart(c2, sliceDir, sq1DownY);
                squareSliceLiveApply(sq1Slice, localY, exact);
                w.dirty = true;
              } else {
                const ok = squareTwistSlice(c2, sliceDir);
                if (ok) userMoveRef.current?.('/');
              }
              sq1Drag = null;
            } else if (sq1Drag) {
              if (sq1Drag.startEastHalf && Math.abs(dy) > Math.abs(dx) * 1.5) {
                const c2 = w.cube;
                if (!isSquarePuzzleCube(c2)) return;
                const sliceDir: 1 | -1 = (dy < 0) ? -1 : 1;
                if ((settingsRef.current.holdPartialTurn || squareHasSliceTrack(c2)) && squareSlashValid(c2)) {
                  squareDragSnapBack(sq1Drag); // undo the small cap rotation before flipping
                  clearPartialFreeze();
                  sq1Slice = squareSliceLiveStart(c2, sliceDir, sq1DownY);
                  squareSliceLiveApply(sq1Slice, localY, exact);
                  w.dirty = true;
                } else {
                  const ok = squareTwistSlice(c2, sliceDir);
                  if (ok) userMoveRef.current?.('/');
                }
                sq1Drag = null;
                return;
              }
              const d = squareDragDelta(sq1Drag, w.scene, w.camera, localX, localY, w.width, w.height);
              if (d != null) {
                const scaled = d * mapTurnDragFactor(settingsRef.current.sensitivity);
                sq1DragLastDelta = scaled;
                squareTrack(w.cube, sq1Drag, scaled, exact);
                w.dirty = true;
              }
            } else {
              sq1Rotating = true;
              sq1LastX = sq1DownX + rmove.left;
              sq1LastY = sq1DownY + rmove.top;
              const dx2 = e.clientX - sq1LastX;
              const dy2 = e.clientY - sq1LastY;
              sq1LastX = e.clientX;
              sq1LastY = e.clientY;
              orbitView(dx2, dy2);
            }
            return;
          }
        }
      }
      const moveCg = cornerGestureFor(worldRef.current?.puzzleKind);
      if (moveCg && moveCg.onMove(e)) return;
      if (e.pointerType !== 'touch') return;
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinching && activePointers.size === 2) {
        e.preventDefault();
        if (settingsRef.current.lockView) return;
        const [a, b] = [...activePointers.values()];
        const ratio = dist(a, b) / Math.max(pinchStartDist, 1);
        world.scale = Math.max(MIN_VIEW_SCALE, pinchStartScale * ratio);
        const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const d = screenDeltaToWorld(center.x - pinchStartCenter.x, center.y - pinchStartCenter.y);
        world.panX = pinchStartPan.x + d.x;
        world.panY = pinchStartPan.y + d.y;
        world.resize();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (mousePanning && e.pointerType === 'mouse') {
        mousePanning = false;
        try { renderer.domElement.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
        return;
      }
      // Keep the final pointer position subject to the same cut test as the preview.
      if (e.type === 'pointerup' && (sq1Slice || sq1Drag?.kind === 'turn'
        || (sq1Pending && !sq1MovedPastThreshold && !pinching))) onPointerMove(e);
      if (sq1Drag && sq1Drag.kind === 'turn') {
        const w = worldRef.current;
        if (w) {
          const c = w.cube;
          if (isSquarePuzzleCube(c)) {
            if (e.type === 'pointercancel' || renderSettingsRef.current.pointerTurns === false) {
              squareDragSnapBack(sq1Drag);
              w.dirty = true;
            } else if (settingsRef.current.holdPartialTurn && (e.shiftKey || !sq1Drag.captured)) {
              // Hold-partial: freeze where released (pivots already live-dragged),
              // register snap-back, do NOT commit.
              const frozen: SquareTurnDrag = sq1Drag;
              endSquareMotion(frozen);
              partialSnapBackRef.current = () => squareDragSnapBack(frozen);
            } else {
              const move = squareDragCommit(c, sq1Drag, sq1DragLastDelta);
              if (move) userMoveRef.current?.(move);
            }
          }
        }
        sq1Drag = null;
        sq1DragLastDelta = 0;
        sq1MovedPastThreshold = false;
        sq1Pending = false;
        try { renderer.domElement.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      if (sq1Slice) {
        const captured = sq1Slice.response?.capture(sq1Slice.raw ?? 0);
        const aligned = captured === 0 || captured === Math.PI;
        if (e.type === 'pointercancel' || renderSettingsRef.current.pointerTurns === false) {
          squareSliceLiveSnapBack(sq1Slice);
          world.dirty = true;
        } else if (!sq1Slice.response || (settingsRef.current.holdPartialTurn && (e.shiftKey || !aligned))) {
          const frozen = sq1Slice;
          endSquareMotion(frozen);
          partialSnapBackRef.current = () => squareSliceLiveSnapBack(frozen);
        } else if (squareSliceRelease(world.cube, sq1Slice)) {
          userMoveRef.current?.('/');
        }
        sq1Slice = null;
        sq1MovedPastThreshold = false;
        sq1Pending = false;
        try { renderer.domElement.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      if (sq1Rotating) {
        sq1Rotating = false;
        sq1MovedPastThreshold = false;
        sq1Pending = false;
        if (renderSettingsRef.current.dragEmpty === 'rotate') snapViewToQuadrant(world);
        try { renderer.domElement.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      if (e.type !== 'pointercancel' && sq1Pending && !sq1MovedPastThreshold && isSquarePuzzleKind(worldRef.current?.puzzleKind)
        && renderSettingsRef.current.pointerTurns !== false) {
        const w = worldRef.current;
        if (isSquarePuzzleCube(w.cube)) {
          const hit = squareDragStart(w.cube, w.scene, w.camera, sq1DownX, sq1DownY, w.width, w.height);
          if (hit?.kind === 'slice') {
            const ok = squareTwistSlice(w.cube, 1, clearPartialFreeze);
            if (ok) userMoveRef.current?.('/');
          }
        }
      }
      sq1Pending = false;
      cornerGestureFor(worldRef.current?.puzzleKind)?.onUp(e);
      // 'rotate' 模式松手会 snapViewToQuadrant(上面 sq1、以及 corner gesture 的 onUp
      // 里各一处),那是拖动之后又一次改姿态 —— 补一次同步,否则读数停在吸附前的角度。
      syncViewToSettings();
      if (e.pointerType !== 'touch') return;
      activePointers.delete(e.pointerId);
      if (pinching && activePointers.size < 2) {
        pinching = false;
        world.controller.setDisabled(asNxN(world) === null, true);
        syncScaleToSettings();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown, { signal: listeners.signal });
    renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: false, signal: listeners.signal });
    renderer.domElement.addEventListener('pointerup', onPointerUp, { signal: listeners.signal });
    renderer.domElement.addEventListener('pointercancel', onPointerUp, { signal: listeners.signal });

    // Back-view mini window. Lazily spins up a second WebGL renderer (shared
    // createBackView helper) the first time the user enables it. Rendered in
    // lockstep with the main view (only inside the dirty block) so they never
    // drift.
    const renderBackView = (w: World, activeHints: World['faceHints']) => {
      if (!renderSettingsRef.current.backView &&
          backViewAnimation.current?.playState !== 'running') return;
      const host = backFrameRef.current;
      if (!host) return;
      if (!backViewRef.current) {
        backViewRef.current = createBackView(THREE, SIZE, backSizeRef.current, drawScene);
        host.appendChild(backViewRef.current.domElement);
      }
      backViewRef.current.render(w, (camera) => { activeHints.prepareForCamera(camera); });
      // 小窗绘制把字母切到了背视相机;还原主相机状态,否则下一帧
      // tick 又切回来会永久标 dirty,开着背视小窗就变成 60fps 空转。
      activeHints.prepareForCamera(w.camera);
    };

    cleanups.push(() => {
      backViewRef.current?.dispose();
      backViewRef.current = null;
    });
    let raf = 0;
    cleanups.push(() => cancelAnimationFrame(raf));
    let lastFrameAt = performance.now();
    const resetFrameClock = () => { lastFrameAt = performance.now(); };
    document.addEventListener('visibilitychange', resetFrameClock);
    cleanups.push(() => document.removeEventListener('visibilitychange', resetFrameClock));
    const loop = () => {
      const now = performance.now();
      const dt = now - lastFrameAt;
      lastFrameAt = now;
      if (!activeRef.current || document.hidden) { raf = requestAnimationFrame(loop); return; }
      if (lessonFrame.current) {
        lessonFrame.current(dt);
        raf = requestAnimationFrame(loop);
        return;
      }
      // Corner-turners (Ivy/Dino/Redi) surface their own twist-axis labels at the
      // corners instead of the 6-face U/D/L/R/F/B letters (those don't describe a
      // corner turn — skill pitfall #10); each puzzle picks its set by puzzleKind.
      const activeHints = world.puzzleKind === 'ivy' ? world.ivyHints
        : world.puzzleKind === 'dino' ? world.dinoHints
          : world.puzzleKind === 'redi' ? world.rediHints
            : world.puzzleKind === 'rex' ? world.rexHints
              : world.puzzleKind === 'heli' ? world.heliHints
                : world.puzzleKind === 'skewb' ? world.skewbHints
                  : world.puzzleKind === 'pyraminx' || world.puzzleKind === 'pyraminx_duo' ? world.pyraHints
                    : world.puzzleKind === 'megaminx' ? world.megaHints
                      : world.puzzleKind === 'fto' ? world.ftoHints
                        : world.puzzleKind === 'ghost' ? world.ghostHints
                        : world.faceHints;
      const allHints = [world.faceHints, world.ivyHints, world.dinoHints, world.rediHints, world.rexHints, world.heliHints, world.skewbHints, world.pyraHints, world.megaHints, world.ftoHints, world.ghostHints];
      // 方位字母完全由设置面板「字母」开关控制:开=该拼图的方位标签常驻,关=完全不显示
      // (拖视角 / 拖层时也不再浮现 —— 这个开关是字母的唯一开关,用户明确要求)。
      // SMPL-X 全身查看时字母无意义(拼图已藏),一并压掉。
      const { roomTheme, pictureCube, pictureFaces, faceLabels } = renderSettingsRef.current;
      const pictureLabelsHidden = roomCubeActive(world.puzzleKind, roomTheme)
        || (typeof world.puzzleKind === 'number' && pictureCube && countPictureFaces(pictureFaces) > 0);
      const showLabels = resolveCaps(world.puzzleKind, 'engine').supports.faceLabels
        && faceLabels === true
        && !world.smplxBodyOn
        && !pictureLabelsHidden;
      if (showLabels) activeHints.show(); else activeHints.hide();
      activeHints.setCameraOverlay(true);
      for (const h of allHints) if (h !== activeHints) h.hide();
      let hintsAnimating = false;
      for (const h of allHints) if (h.tick(dt, h === activeHints ? world.camera : undefined)) hintsAnimating = true;
      if (hintsAnimating) world.dirty = true;
      // Scrubbed poses are evaluated synchronously. Keep visibility fades
      // working while inspecting a frame or toggling the hand model.
      // The formula clock also advances turns when no hand rig has been loaded.
      if (world.controller.releasePlaybackFrame ? world.hands?.tickFade(dt) : world.tickHands(dt, now)) {
        world.dirty = true;
      }
      if (world.dirty || world.cube.dirty) {
        // Keep pointer-rate updates out of the React editor and playback tree.
        const readout = turnReadout.current;
        if (readout) {
          const turn = world.controller.partialTurn;
          let text = '';
          if (turn) {
            const degrees = (a: number) => Math.round(Math.abs(a) * 180 / Math.PI) + '°';
            const hint = turn.held ? t('已停住', 'Held')
              : turn.target == null ? t('松手停住', 'Release to hold')
              : t('松手回到', 'Release to snap to') + ' ' + degrees(turn.target);
            text = degrees(turn.angle) + '  ' + hint;
          }
          if (readout.textContent !== text) readout.textContent = text;
        }
        // 让 U 面中心 logo 贴片跟住它所贴的实体中心块(转层动画 + 整方旋转都跟手)。
        // 仅 NxN/镜面 Cube 有此方法,duck-type 调用,其它拼图自动跳过。
        (world.cube as { updateLogoTransform?: () => void }).updateLogoTransform?.();
        renderer.clear();
        drawScene(renderer, world.scene, world.camera);
        renderBackView(world, activeHints);
        world.dirty = false;
        world.cube.dirty = false;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    setWorldTick(n => n + 1);
    })().catch(error => {
      if (listeners.signal.aborted) return;
      dispose();
      setActiveCube(null);
      setEngineFailed(true);
      console.warn('[sim] engine initialization failed', error);
    });
    return dispose;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [twisty, drawMode, engineAttempt]);

  const applyPuzzle = useCallback((kind: SimPuzzle) => {
    if (typeof kind === 'number') setOrder(kind);
    // Shape variants are NxN under the hood — pin `order` to their logical order so the
    // NxN scramble/play path (which reads `order`) drives a standard 3x3 / 2x2.
    else if (kind === 'mirror' || kind === 'sphere') setOrder(3);
    else if (kind === 'mirror2') setOrder(2);
    const world = worldRef.current;
    const wk = kind as PuzzleKind; // narrowed at runtime: number / sq1 / … / heli / 'skewb'
    if (!world) return;
    if (world.puzzleKind !== wk) {
      world.setPuzzle(wk);
      wasCompleteRef.current = true;
    }
    // A new World starts on 3×3. Load optional assets only after selecting the URL puzzle.
    ensureCubeCallback();
    applySettings(world, renderSettingsRef.current);
    setActiveCube(world.cube);
  }, [ensureCubeCallback]);

  // URL is the sole puzzle-state entry point. Keeping user requests separate from
  // applyPuzzle avoids a local world/order write racing the previous puzzleParam.
  const handlePuzzle = useCallback((kind: SimPuzzle) => {
    void setQuery({ puzzle: String(kind) });
  }, [setQuery]);

  // The speedcube reuses the active World and playback. Only a change of the
  // twisty path above needs to create or release the WebGL scene.
  const handleRendererChange = useCallback<SimRendererChange>((engine, model, edition, next) => {
    if (engine === 'group' && model === 'cuberoot' && puzzleParam === 3 && edition !== 'original') {
      // A select, a dial and a slider can all move before the URL has
      // flushed. Patch the latest draft without rewriting the edition.
      const draft = draftDesign.current ?? custom?.design;
      if (typeof next === 'function') {
        if (!draft || !custom) return;
        const updated = draftDesign.current = next(draft);
        void setQuery({ design: workshop.encodeDesign(updated), ...(draft.skin !== updated.skin && { bare: null }) });
        return;
      }
      const design = next === 'resume' ? draft ?? workshop.createDesign()
        : next === undefined && custom ? draft : next;
      if (design) {
        const variant = edition === 'matte' || edition === 'uv' ? edition : design.edition;
        draftDesign.current = { ...design, edition: variant };
        void setQuery({
          ...resetFactory,
          hardware: 'cuberoot', renderer: 'speed', edition: variant, design: workshop.encodeDesign(design),
          film: null, finish: null,
          ...(!custom || custom.design?.skin !== design.skin ? { bare: null } : {}),
        });
        return;
      }
    }
    if (model === 'cuberoot' && edition == null) edition = 'matte';
    const stock = !!model && model !== 'cuberoot';
    const physical = stock || (model === 'cuberoot' && (edition === 'uv' || edition === 'matte'));
    // Keep cutaways for factory comparisons. Never carry virtual parameters into a product.
    void setQuery({
      ...resetFactory,
      renderer: engine === 'cubing' ? 'cubing' : physical ? 'speed' : edition === 'original' ? 'group' : null,
      hardware: physical ? model : null, design: null,
      edition: physical ? edition ?? null : null,
      finish: null, film: null, bare: null,
      ...(!stock && { uncap: null, part: null }),
      ...(!physical && { spread: null }),
      ...(custom && { uncap: null, part: null, spread: null }),
    });
  }, [setQuery, puzzleParam, custom]);

  // Controls read the URL puzzle directly. Always sync engine puzzles, even when
  // a newly created World already has the requested default cube: applyPuzzle
  // also restores the logical order after returning from a world-less renderer.
  useEffect(() => {
    if (twisty) return;
    applyPuzzle(puzzleParam);
  }, [twisty, puzzleParam, applyPuzzle, worldTick]);

  // 按阶段展示色块 → NxN 引擎(镜面单色不适用;twisty 的 megaminx/fto 由下方
  // TwistySection 的 experimentalStickering prop 接管)。依赖 puzzleParam / worldTick:
  // 换拼图 / 换阶数(world.setPuzzle 造新 Cube = 新 InstancedRenderer)与 world 重建后
  // 都要重挂遮罩。上面的 URL-sync effect 先跑(声明在前),这里读到的已是新 cube。
  // 当前阶段的遮罩函数。3D 渲染器和平面伴图(net / wca / plan 导出)都问这一份,
  // 免两处各判一次阶段名 —— 判得不一样,两张图就会标注不同的块。
  // 自定义阶段是用户点出来的清单,先截住(否则「custom」会被当未知阶段名);
  // 其余:引擎自带阶段优先,它不认的名字(visualcube 搬来的整套 MASK)落到 vc 遮罩桥。
  const stickeringMaskFor = useCallback((cube: Cube): StickeringMaskFn | null => {
    if (typeof puzzleParam !== 'number') return null;
    // Preserve explicit brush choices when editing individual stickers.
    if (query.stickering === CUSTOM_STICKERING) {
      return customMaskFn(cube.order, query.stickeringMask, query.stickeringPick, query.stickeringRest);
    }
    const mask = isPresetMask(query.stickering)
      ? presetMaskFn(cube.order, query.stickering, simMaskRows)
      : resolveStageMaskFn(cube.order, query.stickering);
    return displayStageMask(mask, stageDimming);
  }, [puzzleParam, query.stickering, query.stickeringMask,
    query.stickeringPick, query.stickeringRest, simMaskRows, stageDimming]);

  useEffect(() => {
    if (twisty) return;
    const world = worldRef.current;
    if (!world) return;
    if (world.cube instanceof Sq1Cube) {
      world.cube.setStickering(query.stickering);
      return;
    }
    const cube = asNxN(world);
    if (!cube) return;
    cube.instancedRenderer.setStickering(stickeringMaskFor(cube));
    cube.instancedRenderer.setFaceColorOverride(
      typeof puzzleParam === 'number' && query.stickeringRot && query.stickering !== 'full' && query.stickering !== CUSTOM_STICKERING
        ? orientedCubeFaceColors(query.stickeringRot, settings.faceColors)
        : null,
    );
  }, [twisty, worldTick, puzzleParam, stickeringMaskFor, query.stickering, query.stickeringRot, settings.faceColors]);

  // 自定义阶段直接使用画笔，拖拽转视角(paintMode)，避免点歪时拧动魔方。
  // 切换其他阶段后恢复正常转层。
  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    const active = !twisty && !exploded && typeof puzzleParam === 'number'
      && query.stickering === CUSTOM_STICKERING;
    if (!active) {
      customPickRef.current = null;
      world.controller.paintMode = false;
      return;
    }
    world.controller.paintMode = true;
    customPickRef.current = (idx, face) => {
      const cube = asNxN(world);
      if (!cube) return;
      const sids = pickedSids(cube, idx, face, customGrain);
      if (sids.length === 0) return;
      // 清空后写 null,让默认值把参数从 URL 里摘掉。
      const current = maskHistory.current.history.current;
      recordCustomMask({ ...current, mask: paintSids(current.mask, sids, query.stickeringPick) });
    };
    return () => {
      customPickRef.current = null;
      world.controller.paintMode = false;
    };
  }, [twisty, worldTick, puzzleParam, exploded, query.stickering, query.stickeringMask,
    query.stickeringPick, customGrain, recordCustomMask]);

  useEffect(() => {
    const world = worldRef.current;
    const canvas = rendererRef.current?.domElement;
    const cube = world && asNxN(world);
    if (!world || !canvas || !cube || twisty || exploded || typeof puzzleParam !== 'number'
      || query.stickering !== CUSTOM_STICKERING) return;
    let lastTarget = '';
    const clear = () => {
      if (!lastTarget) return;
      lastTarget = '';
      cube.instancedRenderer.setStickerPreview(null);
      world.dirty = true;
    };
    const hover = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.buttons || world.controller.disable
        || world.controller.dragging || world.controller.rotating || world.controller.orbiting) { clear(); return; }
      const rect = canvas.getBoundingClientRect();
      const point = world.controller.move.clone().set(
        (event.clientX - rect.left) * world.width / rect.width,
        (event.clientY - rect.top) * world.height / rect.height,
      );
      const hit = world.controller.hitTest(point);
      const sids = hit ? pickedSids(cube, hit.index, hit.face, customGrain) : [];
      const target = sids.join(',');
      if (target === lastTarget) return;
      lastTarget = target;
      const ids = new Set(sids);
      cube.instancedRenderer.setStickerPreview(ids.size ? (initial, face) => ids.has(engineHomeSid(initial, face, cube.order)) : null);
      world.dirty = true;
    };
    canvas.addEventListener('pointermove', hover);
    canvas.addEventListener('pointerdown', clear);
    canvas.addEventListener('pointerleave', clear);
    canvas.addEventListener('pointercancel', clear);
    canvas.addEventListener('wheel', clear);
    window.addEventListener('keydown', clear);
    return () => {
      clear();
      canvas.removeEventListener('pointermove', hover);
      canvas.removeEventListener('pointerdown', clear);
      canvas.removeEventListener('pointerleave', clear);
      canvas.removeEventListener('pointercancel', clear);
      canvas.removeEventListener('wheel', clear);
      window.removeEventListener('keydown', clear);
    };
  }, [twisty, worldTick, puzzleParam, exploded, query.stickering, customGrain]);

  const prevSettingsRef = useRef<SimSettings | null>(null);
  const seededViewRef = useRef<World | null>(null);
  useEffect(() => {
    const world = worldRef.current;
    if (!world || !roomsActive || settings.roomTheme === 'off') return;
    const rooms = new RoomCube(world.cube as Cube, settings.roomTheme);
    const restoreLighting = settings.roomTheme === 'whimsy' && rendererRef.current
      ? lightRoomCube(rendererRef.current, world.scene, (world.cube as Cube).order) : undefined;
    world.dirty = true;
    return () => { restoreLighting?.(); rooms.dispose(); world.dirty = true; };
  }, [roomsActive, settings.roomTheme, puzzleParam, worldTick, twisty]);

  useEffect(() => {
    // 存的是用户自己的设置(settings),喂给引擎的是叠了 trans 预设的那份(renderSettings)。
    if (!scope) saveSettings(settings);
    const world = worldRef.current;
    if (world) applySettings(world, renderSettings, prevSettingsRef.current ?? undefined);
    if (world && seed?.sceneRotation && seededViewRef.current !== world) {
      world.scene.rotation.set(...seed.sceneRotation);
      seededViewRef.current = world;
      world.dirty = true;
    }
    // Turning hold-partial OFF clears any frozen partial turn (SQ1/Ivy snap-back +
    // NxN layer release via controller, done inside clearPartialFreeze).
    if (prevSettingsRef.current?.holdPartialTurn && !settings.holdPartialTurn) clearPartialFreeze();
    prevSettingsRef.current = renderSettings;
  }, [settings, renderSettings, clearPartialFreeze, scope, seed, worldTick]);

  // Keep the mesh mounted while tuning the finish and spread. On a renderer
  // switch, restore the stock mesh before a room theme takes over its visibility.
  useEffect(() => {
    const world = worldRef.current;
    if (!speedActive || !world || world.puzzleKind !== puzzleParam) return;
    const cube = world.cube as SpeedPuzzle;
    return () => { setSpeedCube(cube, null); };
  }, [speedActive, puzzleParam, worldTick]);
  useEffect(() => {
    const world = worldRef.current;
    if (!speedCube || !world || world.puzzleKind !== puzzleParam) return;
    const cube = world.cube as SpeedPuzzle;
    const artwork = !blind && !plainCaps && speedCube.factory?.surface?.artwork;
    const mark = !blind && (puzzleParam !== 3 || !speedCube.part || speedCube.part === 'center') && centerMark;
    const redraw = () => {
      if (worldRef.current) worldRef.current.dirty = true;
    };
    const print = artwork ? loadLogoTexture('/images/brands/gan-' + artwork + '-film.svg', redraw) : undefined;
    const decal = mark ? { ...mark, texture: loadLogoTexture(mark.src, redraw) } : undefined;
    setSpeedCube(cube, { ...speedCube, print, decal, spread: speedCube.spread / 100 });
    world.dirty = true;
    const maglev = speedCube.maglev ?? (speedCube.factory && factoryPose(speedCube.factory));
    if (!maglev) return;
    dials.sync(maglev);
    return dials.bind('model', pose => previewMaglevDials(cube, { ...maglev, ...pose }));
  }, [speedCube, puzzleParam, worldTick, dials, blind, plainCaps, centerMark]);
  useEffect(() => () => dials.dispose(), [dials]);

  // Re-layout the back-view window and force a
  // repaint when the toggle flips, the puzzle engine changes, or the world is
  // (re)created. applySettings already marks world.dirty, but layout depends on
  // the DOM frame which only the component owns.
  useEffect(() => {
    layoutBackView();
    const world = worldRef.current;
    if (world) world.dirty = true;
  }, [settings.backView, twisty, worldTick, layoutBackView]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reapply = () => {
      const w = worldRef.current;
      if (w) applySettings(w, renderSettings, renderSettings);
    };
    const mo = new MutationObserver(reapply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', reapply);
    return () => { mo.disconnect(); mq.removeEventListener('change', reapply); };
  }, [renderSettings]);

  const handleUndo = useCallback(() => {
    if (query.stickering === CUSTOM_STICKERING && typeof puzzleParam === 'number') { undoCustomMask(); return; }
    clearPartialFreeze();
    moveHistoryRef.current?.(false);
  }, [query.stickering, puzzleParam, undoCustomMask, clearPartialFreeze]);

  const handleRedo = useCallback(() => {
    if (query.stickering === CUSTOM_STICKERING && typeof puzzleParam === 'number') { redoCustomMask(); return; }
    clearPartialFreeze();
    moveHistoryRef.current?.(true);
  }, [query.stickering, puzzleParam, redoCustomMask, clearPartialFreeze]);

  // Swap the main view with the back-view mini window: spin the camera 180°
  // about the vertical axis so the face that was behind comes to the front
  // (and the mini window, always the mirror, swaps in turn). Always a pure
  // view change, never a cube.twister move: the face-letter labels are
  // children of world.scene (not of the cube), so only a scene rotation moves
  // them — a cube twist changes sticker colors but leaves the labels in
  // place. A cube twist also doesn't survive touching the solve textarea
  // (jumpToStep rebuilds the cube from setup + recorded moves on every click/
  // caret move, silently discarding it), while scene.rotation is untouched by
  // that rebuild.
  const handleSwapView = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    swapSimView(world, swapTweenRef, w => {
      // 'orbit' mode folds any ±90° view excess into real y moves as the user
      // drags past it (foldViewIntoTurns, via onOrbit) — a swap's 180° flip is no
      // different, so fold it here too instead of leaving scene.rotation.y
      // sitting out of range: otherwise the *next* background drag, however
      // tiny, would silently absorb this whole leftover swing into a spurious
      // recorded move the user never actually dragged. Instant (fast=true)
      // compensating twists keep the view visually unchanged — same trick
      // onOrbit already relies on mid-drag. 'rotate' mode never reads
      // scene.rotation (it derives whole-cube turns from raw pixel deltas), so
      // it needs no reconciliation; 'view' mode never commits moves at all.
      const cube = asNxN(w);
      if (cube && renderSettingsRef.current.dragEmpty === 'orbit') {
        foldViewIntoTurns(w, {
          y: {
            quantum: Math.PI / 2,
            commit: (positive) => {
              w.controller.clearFrozen();
              const action = new TwistAction('y', positive, 1);
              if (cube.twister.twist(action, true, true)) userMoveRef.current?.(action);
            },
          },
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!active || !animationMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (lessonFrame.current) return;
      const target = e.target as HTMLElement | null;
      // 菜单内编辑与键盘拖拽只操作菜单，不能同时转动魔方。
      if (target?.closest('[role="dialog"], [role="listbox"], [role="menu"]')) return;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ')) {
        e.preventDefault();
        if (e.shiftKey) handleRedo(); else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyY')) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.code === 'Backspace') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = keymapRef.current[e.code];
      if (!k) return;
      const world = worldRef.current;
      if (!world) return;
      const cube = asNxN(world);
      if (cube) {
        if (world.puzzleKind === 2 && !pocketKeyboardMove(k.sign)) return;
        e.preventDefault();
        world.controller.clearFrozen();
        const action = new TwistAction(k.sign, k.reverse, 1);
        if (cube.twister.twist(action, false, true)) userMoveRef.current?.(action);
        return;
      }
      // Gear cube: same physical keys as 3x3 — the 6 basic faces (U R F D L B) route
      // to a single 180° flip, x/y/z (+ prime) to a whole-cube rotation (issue #38);
      // wide/slice keys don't parse and stay silent no-ops (don't swallow the keystroke).
      if (world.cube instanceof GearCube) {
        const gear = world.cube;
        const moves = parseGearMoves(new TwistAction(k.sign, k.reverse, 1).value);
        if (moves.length !== 1) return;
        e.preventDefault();
        clearPartialFreeze();
        if (gear.twister.twist(moves[0], false, true)) {
          userMoveRef.current?.(gearMoveToString(moves[0]));
        }
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, animationMode, handleUndo, handleRedo, clearPartialFreeze]);

  const onAlgChange = useCallback((alg: string, algHtml?: string) => {
    return setQuery({ alg: alg || null, algHtml: algHtml || null });
  }, [setQuery]);

  const [formulaSelection, setFormulaSelection] = useState(0);
  const onVariantSelect = useCallback((algRef: string | null) => {
    if (algRef) setFormulaSelection(n => n + 1);
    void setQuery({ algRef });
  }, [setQuery]);

  const onSetupChange = useCallback((setup: string) => {
    setQuery({ setup: setup || null });
  }, [setQuery]);

  const copySimLink = useCallback(async (setup: string, alg: string, algHtml?: string, algRef?: string) => {
    const url = new URL(window.location.href);
    // nuqs updates React before flushing browser history. Merge its current state
    // and the immediate drafts so a copy after a turn / notation switch is complete.
    for (const [key, value] of Object.entries({ ...query, setup, alg, algHtml, algRef })) {
      if (value == null || value === '') url.searchParams.delete(key);
      else url.searchParams.set(key, String(value));
    }
    await writeClipboardText(url.toString());
  }, [query]);

  const onStickeringChange = useCallback((stickering: string) => {
    let setup: string | null | undefined;
    if (stickering === 'Daisy' && !setupParam.trim() && !algParam.trim()) setup = DAISY_SETUP;
    else if (query.stickering === 'Daisy' && setupParam === DAISY_SETUP && !algParam.trim()) setup = null;
    setQuery({
      stickering: stickering === 'full' ? null : stickering,
      ...(setup !== undefined ? { setup } : {}),
    });
  }, [algParam, query.stickering, setQuery, setupParam]);

  useEffect(() => {
    if (typeof puzzleParam === 'number' && query.stickering === 'Daisy' && !setupParam.trim() && !algParam.trim()) {
      setQuery({ setup: DAISY_SETUP });
    }
  }, [algParam, puzzleParam, query.stickering, setQuery, setupParam]);

  const onAlgPick = useCallback((setup: string, alg: string, _caseName: string, algHtml?: string, algRef?: string) => {
    setFormulaSelection(n => n + 1);
    void setQuery({ setup: setup || null, alg: alg || null, algHtml: algHtml || null, algRef: algRef || null });
  }, [setQuery]);

  const getCanvas = useCallback((): HTMLCanvasElement | null => {
    return rendererRef.current?.domElement ?? null;
  }, []);
  const getWorld = useCallback((): World | null => worldRef.current, []);
  const getRenderer = useCallback((): THREE.WebGLRenderer | null => rendererRef.current, []);

  const resetView = () => {
    const next = { ...settingsRef.current, ...defaultViewFor(puzzleParam, twisty), scale: DEFAULT_SETTINGS.scale };
    if (swapTweenRef.current) {
      tweener.cancel(swapTweenRef.current);
      swapTweenRef.current = null;
    }
    if (worldRef.current) resetWorldView(worldRef.current, next);
    setSettings(next);
    if (twisty) setViewResetVersion((version) => version + 1);
  };

  const isBlankCanvasPress = async (event: ReactMouseEvent<HTMLDivElement>): Promise<boolean> => {
    if (!active || !animationMode || flatMode || event.button !== 0
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
    const { clientX, clientY, target } = event;
    const player = twistyPlayerRef.current as (HTMLElement & TwistyPlayerLike & {
      experimentalCurrentThreeJSPuzzleObject?: () => Promise<THREE.Object3D>;
    }) | null;
    const softwareSvg = getNativePgSoftwareView(player)?.getSvg();
    if (softwareSvg && target === softwareSvg) return true;
    const coordinates = (surface: Element) => {
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
    };

    try {
      const world = worldRef.current;
      const canvas = rendererRef.current?.domElement;
      if (world && canvas && target === canvas) {
        const point = coordinates(canvas);
        if (!point) return false;
        const { x, y } = point;
        if (asNxN(world)) {
          return world.controller.hitTest(world.controller.move.clone().set(x * world.width, y * world.height)) === null;
        }
        const { Raycaster, Vector2 } = await import('three');
        if (worldRef.current !== world || !canvas.isConnected) return false;
        const ray = new Raycaster();
        ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), world.camera);
        return ray.intersectObject(world.cube, true).length === 0;
      }
      // The WebGL canvas lives inside cubing.js's closed shadow tree, so this
      // event reaches the simulator with the player itself as its target.
      if (!player || target !== player || !player.experimentalCurrentVantages
        || !player.experimentalCurrentThreeJSPuzzleObject) return false;
      const [vantages, puzzle, { Raycaster, Vector2 }] = await Promise.all([
        player.experimentalCurrentVantages(), player.experimentalCurrentThreeJSPuzzleObject(), import('three'),
      ]);
      // Prefer the back-view inset if both view rectangles contain the point.
      for (const view of [...vantages].reverse()) {
        const point = coordinates(view.contentWrapper ?? player);
        if (!point) continue;
        const camera = await view.camera();
        if (twistyPlayerRef.current !== player || !player.isConnected) return false;
        const ray = new Raycaster();
        ray.setFromCamera(new Vector2(point.x * 2 - 1, 1 - point.y * 2), camera);
        return ray.intersectObject(puzzle, true).length === 0;
      }
      return false;
    } catch {
      return false;
    }
  };

  const resetOnBlankDoubleClick = async (event: ReactMouseEvent<HTMLDivElement>) => {
    const first = firstBlankPress.current;
    firstBlankPress.current = null;
    if (!first) return;
    const [firstBlank, secondBlank] = await Promise.all([first, isBlankCanvasPress(event)]);
    if (firstBlank && secondBlank && activeRef.current) resetView();
  };

  const getFlatSvg = useCallback(() => containerRef.current?.querySelector<SVGSVGElement>(
    '.sim-clock .iclock-svg, .sim-net > .sim-net-svg',
  ) ?? null, []);
  const getImageSvg = useCallback(() => imageHost?.querySelector<SVGSVGElement>('.vc-preview svg') ?? null, [imageHost]);

  const simBridge = useMemo<SimBridge>(() => ({
    getCanvas, getWorld, getRenderer,
    // Drawing exports follow the selected image view (including plan), not the
    // live 3D canvas shown in the small companion window.
    getSvg: captureMode ? getImageSvg : flatMode ? getFlatSvg : undefined,
    // cubing.js TwistyPlayer(自定义切割 / PG 目录拼图 / renderer='cubing'):
    // 引擎 world 不在场时,截图组从它的 vantage 取 scene+camera 做 SVG 投影 / PNG。
    getTwistyPlayer: () => twistyPlayerRef.current,
    setup: seed?.capture?.setup ?? setupParam, alg: seed?.capture?.alg ?? algParam,
  }), [getCanvas, getWorld, getRenderer, captureMode, getImageSvg, flatMode, getFlatSvg, setupParam, algParam, seed]);

  useEffect(() => {
    if (!snapshotRef) return;
    snapshotRef.current = async () => {
      const params = Object.fromEntries(Object.entries(query)
        .filter(([, value]) => value !== null).map(([key, value]) => [key, String(value)]));
      params.tool = 'capture';
      let timestamp: number | undefined;
      const world = worldRef.current;
      if (world && world.puzzleKind === puzzleParam) {
        params.setup = engineHistoryAlgorithm(world.cube.history);
        params.alg = '';
        params.anchor = 'start';
      } else if (twistyPlaybackPlayer) {
        twistyPlaybackPlayer.pause();
        timestamp = (await twistyPlaybackPlayer.experimentalModel.detailedTimelineInfo.get()).timestamp;
      } else {
        throw new Error(t('魔方尚未就绪', 'The puzzle is not ready'));
      }
      return { params, settings: structuredClone(settings), imageSpec: { ...imgSpec }, timestamp,
        sceneRotation: world ? [world.scene.rotation.x, world.scene.rotation.y, world.scene.rotation.z, world.scene.rotation.order] : undefined,
        capture: { setup: setupParam, alg: algParam } };
    };
    return () => { snapshotRef.current = null; };
  }, [snapshotRef, query, puzzleParam, twistyPlaybackPlayer, settings, imgSpec, setupParam, algParam, t]);

  useEffect(() => {
    if (seed?.timestamp === undefined || !twistyPlaybackPlayer) return;
    let current = true;
    void twistyPlaybackPlayer.experimentalModel.indexer.get().then(() => {
      if (current) twistyPlaybackPlayer.timestamp = seed.timestamp!;
    });
    return () => { current = false; };
  }, [seed, twistyPlaybackPlayer]);

  // Keep the (seeded) image spec in step with the sim as its puzzle / alg / colours
  // change after mount — the codec injection only runs on the cold-load seed, so every
  // later change is pushed here. The panel dropped these controls, so the sim is the sole
  // writer and there is nothing to clobber. A puzzle-type change also snaps the viewport
  // rotation to the new puzzle's clean iso (what clicking a puzzle chip used to do).
  useEffect(() => {
    // engine-only 拼图(fto / 枫叶…)不消费 spec(伴图直出 engineSvg),别把
    // 'cube' 默认映射 + 视角标定写进 URL 的 img_* 参数。
    if (pictureImageStudioEngineOnly || !staticFallbackExact) return;
    const patch: Partial<ImageSpec> = {};
    if (imgSpec.puzzleType !== imgPuzzle.puzzleType) patch.puzzleType = imgPuzzle.puzzleType;
    if (imgSpec.cubeSize !== imgPuzzle.cubeSize) patch.cubeSize = imgPuzzle.cubeSize;
    if (imgSpec.algType !== imgInherit.algType) patch.algType = imgInherit.algType;
    if (imgSpec.algorithm !== imgInherit.algorithm) patch.algorithm = imgInherit.algorithm;
    if (imgSpec.stageMask !== imgInherit.stageMask) patch.stageMask = imgInherit.stageMask;
    if (imgSpec.maskAlg !== imgInherit.maskAlg) patch.maskAlg = imgInherit.maskAlg;
    if (imgSpec.faceU !== imgInherit.faceU) patch.faceU = imgInherit.faceU;
    if (imgSpec.faceR !== imgInherit.faceR) patch.faceR = imgInherit.faceR;
    if (imgSpec.faceF !== imgInherit.faceF) patch.faceF = imgInherit.faceF;
    if (imgSpec.faceD !== imgInherit.faceD) patch.faceD = imgInherit.faceD;
    if (imgSpec.faceL !== imgInherit.faceL) patch.faceL = imgInherit.faceL;
    if (imgSpec.faceB !== imgInherit.faceB) patch.faceB = imgInherit.faceB;
    if (patch.puzzleType !== undefined || patch.cubeSize !== undefined) {
      const d = rotationDefaultsFor({ puzzleType: imgPuzzle.puzzleType, puzzleVariant: imgSpec.puzzleVariant });
      patch.rotateAxis1 = d.axis1; patch.rotateAngle1 = d.angle1;
      patch.rotateAxis2 = d.axis2; patch.rotateAngle2 = d.angle2;
    }
    // Mirror the sim's 左右 / 上下 / 透视 onto the CUBE preview (visualcube). visualcube
    // shares the sim's base orientation (F-forward, offset 0) and has a `dist` knob, so
    // the camera maps straight in (sign-flipped): preview = (−simYaw, −simPitch), and 透视
    // → dist — a full three-way link.
    if (imgPuzzle.puzzleType === 'cube') {
      const a1 = Math.round((1 - settings.viewAngle / 50) * 90);        // 左右
      const a2 = Math.round((settings.viewGradient / 50 - 1) * 90);     // 上下
      const distVal = Math.round((2 + (settings.perspective / 100) * 8) * 10) / 10; // 透视 → dist
      if (imgSpec.dist !== distVal) patch.dist = distVal;
      if (imgSpec.rotateAxis1 !== 'y') patch.rotateAxis1 = 'y';
      if (imgSpec.rotateAxis2 !== 'x') patch.rotateAxis2 = 'x';
      if (imgSpec.rotateAngle1 !== a1) patch.rotateAngle1 = a1;
      if (imgSpec.rotateAngle2 !== a2) patch.rotateAngle2 = a2;
    } else {
      // sr-puzzlegen exotics (sq1 / pyraminx / megaminx / skewb) — a visualcube-style clean
      // vector companion whose colours (PuzzleImage srSchemeFor) + orientation mirror the left.
      // 透视 also drives the sr preview camera (PuzzleImage srCameraDist reads `dist`), so keep
      // img_dist live and in step with the slider — it used to go stale here (never consumed).
      const distVal = Math.round((2 + (settings.perspective / 100) * 8) * 10) / 10;
      if (imgSpec.dist !== distVal) patch.dist = distVal;
      const base = SR_ANGLE_BASE[imgPuzzle.puzzleType];
      if (base) {
        // CALIBRATED: feed the sim's ABSOLUTE world angle (scene.rotation = Euler(pitch, yaw, 0),
        // yaw = (viewAngle/50−1)·90 about world-y, pitch = (1−viewGradient/50)·90 about world-x —
        // SettingDrawer mapYaw/mapPitch) with the puzzle's base offset/sign, so 左右/上下 track the
        // left exactly. PuzzleImage remaps y→z for sq1/pyraminx (their spin axis) and drives the
        // sr camera distance from 透视 (img_dist) via srCameraDist.
        const a1 = Math.round((settings.viewAngle / 50 - 1) * 90 * base.yawSign + base.yaw);
        const a2 = Math.round((1 - settings.viewGradient / 50) * 90 * base.pitchSign + base.pitch);
        if (imgSpec.rotateAxis1 !== 'y') patch.rotateAxis1 = 'y';
        if (imgSpec.rotateAxis2 !== 'x') patch.rotateAxis2 = 'x';
        if (imgSpec.rotateAngle1 !== a1) patch.rotateAngle1 = a1;
        if (imgSpec.rotateAngle2 !== a2) patch.rotateAngle2 = a2;
      } else {
        // NOT yet calibrated → anchor at the puzzle's canonical sr iso + the sim's slider
        // deviation (slope 1.8 = the sim's 90°/50-unit); tracks 左右/上下 approximately.
        const def = rotationDefaultsFor({ puzzleType: imgPuzzle.puzzleType, puzzleVariant: imgSpec.puzzleVariant });
        const a1 = Math.round(def.angle1 + (settings.viewAngle - 30) * 1.8);
        const a2 = Math.round(def.angle2 + (33 - settings.viewGradient) * 1.8);
        if (imgSpec.rotateAxis1 !== def.axis1) patch.rotateAxis1 = def.axis1;
        if (imgSpec.rotateAxis2 !== def.axis2) patch.rotateAxis2 = def.axis2;
        if (imgSpec.rotateAngle1 !== a1) patch.rotateAngle1 = a1;
        if (imgSpec.rotateAngle2 !== a2) patch.rotateAngle2 = a2;
      }
    }
    if (Object.keys(patch).length > 0) setImgSpec(patch);
  }, [pictureImageStudioEngineOnly, staticFallbackExact, imgPuzzle, imgInherit, imgSpec,
      settings.viewAngle, settings.viewGradient, settings.perspective, setImgSpec]);

  // ── 引擎 BSP 伴图镜像(sr / visualcube 伴图退役,Phase 3)────────────────
  // 3D 投影伴图(异形 iso + NxN cube normal)不再走 sr-puzzlegen / visualcube 的
  // 近似角度标定,而是把引擎场景本身经 BSP 解析隐面消除导出为矢量 SVG
  // (sim_svg_export_bsp)—— 相机/配色/状态与左边同源,天然一致,无毛刺。rAF
  // 低频采样场景几何签名,连续两拍不变(≈0.25s 静止)才导出一次;twist 动画 /
  // 拖动期间不重算,伴图显示上一静止帧。原核分色(BSP 会画错色)、超高阶爆量
  // (SVG_TOO_COMPLEX)时置 null 回退旧渲染器(cube→visualcube,异形→sr)。
  // 回退后悔药:/sim?img_engine=sr 强制全程旧路径(单 URL);部署级一键回退走
  // env NEXT_PUBLIC_SR_FALLBACK=1(build 时内联,免逐 URL 传参)。
  // img_engine:engine(默认)/ sr(强制旧路径)/ both(并排对照,两条路线同时画)。
  const [imgEngineMode] = useState<'engine' | 'sr' | 'both'>(() => {
    if (process.env.NEXT_PUBLIC_SR_FALLBACK === '1') return 'sr';
    if (typeof window === 'undefined') return 'engine';
    try {
      const v = new URLSearchParams(window.location.search).get('img_engine');
      return v === 'sr' || v === 'both' ? v : 'engine';
    } catch { return 'engine'; }
  });
  const srCompanionForced = imgEngineMode === 'sr';
  const [engineSvg, setEngineSvg] = useState<string | null>(null);
  const [engineSvgUnavailable, setEngineSvgUnavailable] = useState(false);
  const engineSvgSourceRef = useRef('');
  const [engineSvgSettled, setEngineSvgSettled] = useState(false);
  useEffect(() => {
    const active = imageOpen && (!srCompanionForced || pictureCubeActive || roomsActive || !staticFallbackExact);
    setEngineSvgUnavailable(false);
    // Keep the last frame while the same renderer settles after a resize or
    // settings change. Clearing it used to flash a different spec-rendered cube
    // for several sampling frames. A different puzzle/view must never reuse it.
    const source = `${puzzleParam}|${query.renderer}|${imgSpec.cubeView}|${imgSpec.puzzleVariant}`;
    if (engineSvgSourceRef.current !== source) {
      engineSvgSourceRef.current = source;
      setEngineSvg(null);
      setEngineSvgSettled(false);
    }
    if (!active) {
      // The cube can change while this mirror is hidden. Never reveal a cached
      // image from the previous visit when the user returns to capture.
      setEngineSvg(null);
      setEngineSvgSettled(false);
      return;
    }
    const publishEngineSvg = (svg: string | null) => {
      setEngineSvg(svg);
      setEngineSvgSettled(true);
    };
    // 贴纸遮罩(mask 直映):有派生表的拼图把灰化烙进镜像;没有的整程置 null,
    // PuzzleImage 落回 spec 渲染器(sr/visualcube 认 mask)—— 哪条路都不丢遮罩。
    // engine-only 拼图没有遮罩编辑入口,忽略 URL 残值(免把伴图饿死在等待帧)。
    const maskIds = pictureImageStudioEngineOnly ? null : parseMask(imgSpec.stickerMask || '');
    const maskKeys = maskIds?.size ? toEngineMask(imgPuzzle.puzzleType, maskIds) : null;
    if (maskIds?.size && maskKeys === undefined) { publishEngineSvg(null); return; }
    // 伴图复杂度上限:普通阶几何 ≈ 88 三角/块 + 204 三角/贴纸,6x6 ≈ 5.7 万已是
    // 主线程单帧 ~1s 量级;更高阶(至 N≥50 换简化几何前)会到百万级,必须掐断。
    // 超限在收集阶段即抛(几十 ms),伴图回退 visualcube,不卡页面。
    const MAX_TRIS = 64_000;
    let raf = 0;
    let frame = 0;
    let lastSig = '';
    let stable = 0;
    let exportedSig = '';
    let disposed = false;
    let nativeCompanionPlayer: TwistyPlayerLike | null = null;
    let stopNativeCompanion: (() => void) | undefined;
    let native2DActive = false;
    // twisty 拼图(PG 目录 / 自定义切割 / cubing.js 渲染的 fto)无引擎 world:伴图
    // 从 TwistyPlayer vantage 取 scene+camera,喂截图 SVG 同款投影导出器(painter,
    // 颜色 sRGB 直存)。vantage 异步解析,缓存供采样拍同步用;每拍都发起刷新(不只
    // 解析一次):自定义切割改 experimentalPuzzleDescription 时 player 原地换内部
    // scene,缓存住旧 scene 伴图就冻住了。player 实例换了(切拼图)立即作废缓存。
    let twistyView: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; el: Element } | null = null;
    let twistyRefreshing = false;
    let twistyFor: unknown = null;
    const refreshTwistyView = (tp: TwistyPlayerLike): void => {
      if (twistyRefreshing || !tp.experimentalCurrentVantages) return;
      twistyRefreshing = true;
      void (async () => {
        const vantage = [...await tp.experimentalCurrentVantages!()][0];
        if (!vantage) return;
        const camera = await vantage.camera();
        const scene = await vantage.scene.scene();
        if (disposed || native2DActive || twistyPlayerRef.current !== tp) return;
        twistyView = { scene, camera, el: (vantage.contentWrapper ?? tp) as unknown as Element };
      })().finally(() => { twistyRefreshing = false; });
    };
    const tick = (): void => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      // Prime the mirror in its first three frames; after that sample at ~7.5Hz.
      // Initial settling should not expose the fallback renderer for ~400ms.
      if (++frame > 3 && frame % 8 !== 0) return;
      const world = worldRef.current;
      if (world) {
        if (roomsActive || speedCube) {
          // Detailed models use the actual WebGL image, never an unrelated flat net
          // or hundreds of thousands of SVG triangles. No extra render loop is needed.
          // The speedcube updates its instance buffers during matrix traversal.
          // Sample the last rendered frame so the probe itself cannot keep the
          // scene signature changing while the cube is at rest.
          if (!speedCube) world.scene.updateMatrixWorld(true);
          const surface = speedCube ? `speed|${JSON.stringify(speedCube)}` : `rooms|${settings.roomTheme}`;
          const sig = `${surface}|${simSceneSignature(world)}`;
          if (sig !== lastSig) { lastSig = sig; stable = 0; return; }
          if (stable < 1) { stable++; return; }
          if (sig === exportedSig) return;
          const canvas = rendererRef.current?.domElement;
          if (!canvas) return;
          exportedSig = sig;
          publishEngineSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image width="100%" height="100%" href="${canvas.toDataURL('image/png')}"/></svg>`);
          return;
        }
        if (pictureCubeActive && typeof world.puzzleKind === 'number') {
          const nxn = world.cube as Cube;
          // Export only after the instanced scene has settled. Besides avoiding an
          // in-between orientation, this prevents rebuilding every sticker object
          // at 7.5 Hz while the cube is idle (important for higher-order NxN).
          world.scene.updateMatrixWorld(true);
          const sig = `picture|${nxn.order}|${simSceneSignature(world)}`;
          if (sig !== lastSig) { lastSig = sig; stable = 0; return; }
          if (stable < 1) { stable++; return; }
          if (sig === exportedSig) return;
          const facelets = nxn.serializePictureFacelets();
          const maskFn = stickeringMaskFor(nxn);
          const stickering = maskFn ? nxn.serializeStickering(maskFn) : null;
          exportedSig = sig;
          publishEngineSvg(renderPictureCubeNetSvg({
            order: nxn.order,
            facelets,
            faces: settings.pictureFaces,
            faceColors: settings.faceColors,
            bodyColor: renderSettings.coreColor,
            pictureBaseColors: settings.pictureBaseColors,
            stickerOpacity: renderSettings.stickerOpacity,
            stickering: stickering ?? undefined,
          }));
          return;
        }
        // 平面视图(net / wca / plan)——NxN 从 cube.serialize() 逻辑态直出,不走 3D
        // 投影的静止采样(逻辑态即时、无相机)。签名 = 视图 + 序列化串,复原帧作标的
        // 遮罩天然随打乱携带。视图/配色变由 effect 重跑(重置 exportedSig)。
        //  net:展开十字;wca(记分表)= tnoodle 平面,cube 侧与 net 同一展开图
        //  (render.ts 两者同出 renderUnfoldedSvg)→ 复用 renderCubeNetSvg;
        //  plan:俯视 OLL 图 → exportSimPlanSvg,内部直接调 visualcube 本体渲染
        //  (引擎只喂 stickerColors),SVG 与 studio 的 plan 输出逐字节同款。
        {
          const cv = imgSpec.cubeView;
          const flat = typeof world.puzzleKind === 'number'
            && (cv === 'net' || cv === 'wca' || cv === 'plan');
          if (flat) {
            const nxn = world.cube as Cube;
            const serialized = nxn.serialize();
            // 阶段遮罩:3D 是渲染器按 slot 改色,平面图从逻辑态直出、看不见那一层,
            // 所以在这里把同一个 maskFn 沿 serialize() 的格序算一遍喂给导出器 ——
            // 不然选了 OLL,大魔方灰了侧面而小图还是整颗满色。
            const maskFn = stickeringMaskFor(nxn);
            const stickering = maskFn ? nxn.serializeStickering(maskFn) : null;
            // 图片面板的逐贴纸遮罩写在还原槽位。把同一 maskFn 交给 Cube 序列化,
            // 让选区跟着贴纸走到当前局面;直接按当前位置涂会在做转动后遮错格。
            const imageMaskFn = imgSpec.stickerMask
              ? customMaskFn(nxn.order, imgSpec.stickerMask, 'ignored', 'regular')
              : null;
            const imageMaskCodes = imageMaskFn ? nxn.serializeStickering(imageMaskFn) : null;
            const stickerMask = imageMaskCodes ? {
              selected: imageMaskCodes,
              color: imgSpec.maskColor || MASK_COLOR,
            } : undefined;
            const sig = cv + '|' + nxn.order + '|' + serialized
              + '|' + (stickering ? stickering.join('') : '')
              + '|' + (imageMaskCodes ? imageMaskCodes.join('') : '')
              + '|' + (stickerMask?.color ?? '');
            if (sig === exportedSig) return;
            exportedSig = sig;
            try {
              const fc = settings.faceColors;
              publishEngineSvg(cv === 'plan'
                // plan 透视投影随 spec 的 dist/opacity/旋转变 → 传 imgSpec,渲染旋钮
                // 复用 specToCubeOptions,与 VC 路逐字节同(net 是 2D emitter,无关 spec)。
                // 壳体色/两个不透明度改由外观区的内核色那组管(spec 里那三行只留给 /visualcube
                // 页),所以喂进去之前先按当前设置覆盖,plan 伴图才跟 3D 一致。
                ? exportSimPlanSvg({
                  serialized,
                  order: nxn.order,
                  faceColors: fc,
                  stickering: stickering ?? undefined,
                  stickerMask,
                  spec: {
                    ...imgSpec,
                    cubeColor: renderSettings.coreColor,
                    cubeOpacity: renderSettings.coreOpacity,
                    stickerOpacity: renderSettings.stickerOpacity,
                  },
                })
                : renderCubeNetSvg({
                  serialized, order: nxn.order, faceColors: fc,
                  stickering: stickering ?? undefined,
                  stickerMask,
                }));
            } catch (err) {
              console.warn('[sim] flat companion export failed', err);
              publishEngineSvg(null);
            }
            return;
          }
        }
        world.scene.updateMatrixWorld(true);
        const sig = simSceneSignature(world);
        if (sig !== lastSig) { lastSig = sig; stable = 0; return; }
        if (stable < 1) { stable++; return; }
        if (sig === exportedSig) return;
        exportedSig = sig;
        try {
          // The spherical shell uses raw shader colours; the painter exporter
          // reconstructs those colours on its real curved triangles. A flat NxN
          // schematic or spec fallback would change the shape.
          if (world.puzzleKind === 'sphere') {
            publishEngineSvg(exportSimSvg({ world, renderer: rendererRef.current, maxTriangles: MAX_TRIS }));
            return;
          }
          // 拼图带示意小面(userData.schematicPoly)→ SR 范式示意导出器:每个小面
          // 独立多边形 + 黑描边,共享棱逐比特重合;其余拼图走实模 BSP 投影。
          if (hasSchematicFacelets(world.scene)) {
            // 伴图是引擎镜像 → 外观取的就是 3D 那份设置(内核色 / 内核不透明度 /
            // 贴纸不透明度 / 黑边),不再走 img_* spec 的壳体色三件套:同一个概念一份值,
            // 左边 3D 什么样右边就什么样(退役对照表 §2b:inset 模型衬底=壳体,贴纸=sticker)。
            // trans(X 光)视图的银壳 50% 已经由 renderSettings 顶在设置里(withTransCore),
            // 3D 与这里同吃 —— 所以此处不再有第二处 trans 判断。
            publishEngineSvg(exportSimSvgSchematic({
              world,
              // 黑边 = 网格缝宽占小面的百分比(inset 模型):比例量纲天然与视口尺寸、
              // 阶数无关 —— 交换态小框视口、40 阶小贴纸下观感都恒定,也正因如此才能
              // 和 3D 贴纸几何共用同一个数(见 define.STICKER_GAP_DEFAULT)。
              inset: renderSettings.stickerGap / 100,
              bodyColor: renderSettings.coreColor,
              bodyOpacity: renderSettings.coreOpacity,
              stickerOpacity: renderSettings.stickerOpacity,
              // 背面 = 只要壳透明就画,判据同 visualcube drawing.ts(`cubeOpacity<100`
              // 即渲 hiddenFaces),不是"仅 trans 视图"。normal 视图把壳不透明度调低
              // (X 光)时 VC 会透出 B/L/D 背贴纸,引擎也必须跟。
              showHidden: renderSettings.coreOpacity < 100,
              mask: maskKeys?.size
                ? { keys: maskKeys, color: imgSpec.maskColor || MASK_COLOR }
                : undefined,
              // 箭头标注(退役对照表 §2b):DSL `U0U2-red` → 引擎贴纸世界中心线段。
              // NxN 专属(resolveEngineArrows 自查 schematicInstancedPoly + N≥2,非
              // NxN 返 []);面朝背时导出器 project 得 null 自动跳过。
              arrows: typeof puzzleParam === 'number'
                ? resolveEngineArrows(world.scene, imgSpec.arrows, puzzleParam, imgSpec.defaultArrowColor)
                : undefined,
            }));
            return;
          }
          if (bspSceneAudit(world.scene).miscolors) { publishEngineSvg(null); return; } // 原核分色:回退旧渲染器
          publishEngineSvg(exportSimSvgBsp({ world, maxTriangles: MAX_TRIS }));
        } catch (err) {
          if (!(err instanceof Error && err.message.startsWith('SVG_TOO_COMPLEX'))) {
            console.warn('[sim] BSP companion export failed', err);
          }
          publishEngineSvg(null); // 本帧回退旧渲染器
        }
        return;
      }
      // twisty 路径。通常由 spec 精确渲染;engine-only 或 spec 表达不了当前阶段
      // (例如 megaminx LS)时才走 vantage 镜像。
      if (!pictureImageStudioEngineOnly && staticFallbackExact) {
        if (exportedSig) { exportedSig = ''; publishEngineSvg(null); }
        return;
      }
      const tp = twistyPlayerRef.current as TwistyPlayerLike | null;
      if (!tp) {
        if (nativeCompanionPlayer) {
          stopNativeCompanion?.();
          stopNativeCompanion = undefined;
          nativeCompanionPlayer = null;
          native2DActive = false;
          publishEngineSvg(null);
          setEngineSvgUnavailable(false);
        }
        if (exportedSig) { exportedSig = ''; publishEngineSvg(null); }
        return;
      }
      const softwareView = getNativePgSoftwareView(tp);
      if (softwareView) {
        stopNativeCompanion?.();
        stopNativeCompanion = undefined;
        nativeCompanionPlayer = null;
        native2DActive = true;
        twistyView = null;
        const svg = softwareView.getSvg()?.outerHTML ?? null;
        if (svg !== exportedSig) {
          exportedSig = svg ?? '';
          publishEngineSvg(svg);
          setEngineSvgUnavailable(false);
        }
        return;
      }
      if (isPgInteractionPuzzleId(puzzleParam)) {
        if (nativeCompanionPlayer !== tp) {
          stopNativeCompanion?.();
          nativeCompanionPlayer = tp;
          native2DActive = true;
          stopNativeCompanion = attachNative2DCompanion(tp as unknown as Native2DCompanionPlayer, {
            current: () => !disposed && twistyPlayerRef.current === tp && !getNativePgSoftwareView(tp),
            onUpdate: (frame) => {
              native2DActive = frame.status !== 'inactive';
              // The exact native SVG already includes the actual timeline
              // pattern and any in-progress 2D transition; never rebuild it from
              // setup + alg or request a nonexistent 3D vantage in this mode.
              twistyView = null;
              exportedSig = '';
              publishEngineSvg(frame.svg);
              setEngineSvgUnavailable(frame.status === 'unavailable');
            },
          });
        }
        if (native2DActive) return;
      }
      if (tp !== twistyFor) { twistyFor = tp; twistyView = null; }
      refreshTwistyView(tp); // 每拍刷新缓存(异步),本拍仍用手头这份
      if (!twistyView) return;
      const rect = twistyView.el.getBoundingClientRect();
      const view: SimSvgView = {
        scene: twistyView.scene,
        camera: twistyView.camera,
        width: Math.max(1, Math.round(rect.width)),
        height: Math.max(1, Math.round(rect.height)),
      };
      view.scene.updateMatrixWorld(true);
      const sig = simSceneSignature(view);
      if (sig !== lastSig) { lastSig = sig; stable = 0; return; }
      if (stable < 1) { stable++; return; }
      if (sig === exportedSig) return;
      exportedSig = sig;
      try {
        publishEngineSvg(exportSimSvg({ world: view, srgbColors: true }));
      } catch (err) {
        console.warn('[sim] twisty companion export failed', err);
        publishEngineSvg(null);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { disposed = true; cancelAnimationFrame(raf); stopNativeCompanion?.(); };
  }, [imageOpen, srCompanionForced, pictureCubeActive, roomsActive, speedCube, settings.roomTheme, pictureImageStudioEngineOnly, query.renderer,
      staticFallbackExact,
      imgSpec.stickerMask, imgSpec.maskColor, imgPuzzle.puzzleType,
      // 伴图外观跟 3D 走同一份设置(见上面 exportSimSvgSchematic 的注释);trans 预设
      // 已经叠在 renderSettings 里,所以这里跟着它走而不是原始 settings。
      renderSettings.coreColor, renderSettings.coreOpacity, renderSettings.coreStyle,
      renderSettings.stickerOpacity, renderSettings.stickerGap,
      // plan companion 透视投影随这些旋钮变(specToCubeOptions 单一源):dist(透视)、
      // 旋转、背景。net/BSP 不用,但一并列入无害(只多一次同结果重算)。
      imgSpec.dist, imgSpec.rotateAxis1, imgSpec.rotateAxis2,
      imgSpec.rotateAngle1, imgSpec.rotateAngle2, imgSpec.backgroundColor,
      imgSpec.arrows, imgSpec.defaultArrowColor, imgSpec.cubeView, puzzleParam,
      // plan 的「隐去侧面灰格」+ 阶段遮罩:都只改 stickerColors,不改 serialize(),
      // 所以 exportedSig 认不出来 —— 不列进来切开关整个伴图不会重画。
      imgSpec.hideGreySides, imgSpec.stageMask, imgSpec.maskAlg,
      imgSpec.planSideRule, imgSpec.planUpRule, imgSpec.planShowYellow,
      imgSpec.planForceShow, imgSpec.planForceHide,
      settings.faceColors, settings.ghostFaceColors, settings.pictureBaseColors, settings.pictureFaces, stickeringMaskFor]);

  // 主图 ↔ 伴图交换态生效条件(与画布 wrap 的 --imgswap class 同一判据):把它写进
  // resize 闭包读的 ref,再触发一次重排,渲染器在全幅 ↔ 左上小框之间切换。
  const imgSwapActive = captureMode || (!showLesson && imageOpen && imgSwap && !flatMode);
  useEffect(() => {
    imgSwapRef.current = imgSwapActive;
    resizeMainViewRef.current?.();
  }, [imgSwapActive, speedActive, active]);

  const selectedPuzzle = drawMode ? drawPuzzle : puzzleParam;
  const archiveHref = historyHref(selectedPuzzle, discipline, choice?.archived ? undefined : choice);
  const selectPuzzle = (puzzle: SimPuzzle, event?: Discipline) => {
    if (puzzle === selectedPuzzle && discipline === event) return;
    if (animationMode && puzzle === selectedPuzzle) {
      setMaskedEvent(null);
      void setQuery({ event: event ?? null, ...(event && { renderer: 'speed' as const }) });
      return;
    }
    if (animationMode) {
      // Start a new simulator document. The old URL still owns its formula and setup.
      const destination = new URL(window.location.pathname, window.location.origin);
      destination.searchParams.set('puzzle', String(puzzle));
      if (event) destination.searchParams.set('event', event);
      if ((speedActive || event) && supportsSpeedCube(puzzle)) {
        destination.searchParams.set('renderer', 'speed');
        if (speedActive && customFinish) {
          destination.searchParams.set('hardware', 'cuberoot');
          destination.searchParams.set('edition', customFinish);
        }
      }
      if (requested.renderer === 'group' && !event && supportsSpeedCube(puzzle)) destination.searchParams.set('renderer', 'group');
      saveSettings({ ...settingsRef.current, scale: DEFAULT_SETTINGS.scale });
      window.location.assign(destination.href);
    } else if (drawMode) {
      void setQuery({ tool: 'draw', drawPuzzle: String(puzzle) });
    } else {
      handlePuzzle(puzzle);
    }
  };
  const workspaceMode = animationMode ? 'sim' : 'draw';
  const changeTool = (tool: 'sim' | 'draw') => {
    if (tool === workspaceMode) return;
    void setQuery({
      // Legacy creation links share puzzle/alg with animation until the first mode
      // change. Snapshot the departing document before animation can edit those keys.
      ...(drawMode || tool === 'draw' ? {
        drawPuzzle: query.drawPuzzle ?? String(drawMode ? drawPuzzle : normalizeDrawPuzzle(query.puzzle)),
        imageAlg: query.imageAlg ?? (imageMode ? initialImageAlg : puzzleParam === 'fto' ? algParam : initialImageAlg),
      } : {}),
    });
    onModeChange(tool);
  };

  const resizeLabel = t('拖动调整面板宽度', 'Drag to resize panel');
  const resizeLabelId = `${scope}sim-resize-label`;
  const reconLink = animationMode && reconHref && (
    <Tooltip content={t('把当前打乱 / 解法带去发布复盘', 'Take this scramble / solution to a reconstruction')}>{tip => <AppLink {...tip}
      href={reconHref}
      prefetch={false}
      className="sim-open-recon"
    >
      {t('去复盘', 'Open in Recon')}
      <ArrowRight className="sim-open-recon-arrow" size={16} aria-hidden="true" />
    </AppLink>}</Tooltip>
  );

  return (
    <div ref={pageRef} hidden={!active} className={`sim-page${fullscreen && animationMode ? ' sim-page--fullscreen' : ''}${panelExpanded ? ' sim-page--panel-expanded' : ''}`} data-finger-lesson={showLesson || undefined} data-board-bg={settings.boardBg} data-workspace={animationMode ? 'sim' : 'draw'} data-draw-source={captureMode ? 'state' : undefined}>
      <header className="sim-header">
        <PageHeading titleClassName="sim-title">{t('模拟', 'Sim')}</PageHeading>
        <div className="sim-project-controls"
          data-custom-order={typeof selectedPuzzle === 'number' && (selectedPuzzle < 2 || selectedPuzzle > 7) ? selectedPuzzle : undefined}>
          <PuzzleTypeSelect
            value={selectedPuzzle}
            isZh={i18n.language.startsWith('zh')}
            allowedValues={drawMode ? DRAW_PUZZLES : undefined}
            minOrder={drawMode ? 2 : NXN_ORDER_MIN}
            maxOrder={drawMode ? 20 : NXN_ORDER_MAX}
            onChange={selectPuzzle}
            discipline={discipline}
            onDiscipline={animationMode ? event => selectPuzzle(puzzleForSize[asSize(event)], event) : undefined}
          />
        </div>
        {active && <SimMenuSelect
          ariaLabel={t('工作模式', 'Workspace mode')}
          value={workspaceMode}
          items={[{ value: 'sim', label: t('动画', 'Animation') }, { value: 'draw', label: t('绘图', 'Drawing') }]}
          disabled={busy}
          onChange={changeTool}
        />}
        {!drawMode && (
          <MoreToggle type="button" className="sim-panel-toggle" expanded={panelExpanded} aria-controls={panelId}
            onClick={() => {
              if (panelExpanded && document.activeElement instanceof HTMLElement
                && document.activeElement.closest(`#${panelId}`)) document.activeElement.blur();
              setPanelExpanded(expanded => !expanded);
            }}>
            {panelExpanded ? t('收起面板', 'Collapse panel') : t('展开面板', 'Expand panel')}
          </MoreToggle>
        )}
        {animationMode && puzzleParam === 'mirror' && <AppLink className="sim-open-recon" prefetch={false}
          href={MIRROR_CROSS_HREF}>{t('镜面训练', 'Mirror Cube Practice')}</AppLink>}
        {animationMode && puzzleKind === 3 && <AppLink className="sim-open-recon" prefetch={false}
          href={algParam ? '/sim/fingertricks?' + new URLSearchParams({ alg: algParam, ...(query.algHtml && { algHtml: query.algHtml }) }) : '/sim/fingertricks'}>
          {t('指法搜索', 'Finger tricks')}
        </AppLink>}
        {animationMode && (puzzleKind === 2 || puzzleKind === 3 || puzzleKind === 4) && <AppLink href={puzzleKind === 3 ? '/sim/grips' : '/sim/grips?order=' + puzzleKind} prefetch={false} className="sim-open-recon">
          {t('起手与手法', 'Grip & turn atlas')}
        </AppLink>}
        {animationMode && supportsHands && (
          <AppLink className="sim-open-recon" href={`/sim/hand?tone=${settings.skinTone}`} prefetch={false} target="_blank" rel="noopener">
            {t('手部调试', 'Hand Studio')}
          </AppLink>
        )}
        <div className="sim-spacer" />
        <AppLink className="sim-open-recon" href={archiveHref + '#overview'} prefetch={false}>
          {t('魔方发展史', 'Puzzle history')}
          <ArrowRight className="sim-open-recon-arrow" size={16} aria-hidden="true" />
        </AppLink>
        {reconLink}
      </header>

      {!animationMode && (
        <div className="sim-drawing-toolbar sim-actions" aria-label={t('绘图操作', 'Drawing actions')}>
          <button type="button" disabled={busy} onClick={onImport}>{t('基于动画当前状态', 'From current animation state')}</button>
          <button type="button" disabled={busy} onClick={() => onNew(selectedPuzzle)}>{t('全新绘图', 'New drawing')}</button>
          {onUndo && <button type="button" disabled={busy} onClick={onUndo}>{redo ? t('重做替换', 'Redo replacement') : t('撤销替换', 'Undo replacement')}</button>}
        </div>
      )}

      <div className="sim-body" style={{ display: drawMode ? 'none' : undefined }} aria-hidden={drawMode}>
        <SimAnimationPanel
          active={active && animationMode} containerRef={containerRef} boardBg={settings.boardBg}
          flat={flatMode} imageSwapped={imgSwapActive} playbackRef={setPlaybackSlot}
          onMouseDownCapture={(event) => {
            if (event.detail === 1) firstBlankPress.current = isBlankCanvasPress(event);
          }}
          onDoubleClick={resetOnBlankDoubleClick}
          backFrameRef={twisty ? undefined : backFrameRef}
          showFrame={showBackViewFrame && !showLesson} backView={settings.backView}
          onSwap={handleSwapView} onHide={() => setSettings(prev => ({ ...prev, backView: false }))}
          belowCanvas={!animationMode && <div className="sim-canvas-tools">
            <div className="sim-bg-overlay" ref={setBgSlot} />
            <div className="sim-capture-stage-slot" ref={setCaptureStickeringSlot} />
          </div>}
          beforeCanvas={<>
            {/* ResizeDivider also uses label as its native title. Name it via aria-labelledby. */}
            <span hidden id={resizeLabelId}>{resizeLabel}</span>
            <Tooltip content={resizeLabel}>{tip => <ResizeDivider {...tip} className="sim-pane-divider" direction={-1}
              label="" aria-labelledby={resizeLabelId}
              getSize={element => element.closest('.sim-body')?.querySelector('.sim-side')?.getBoundingClientRect().width ?? 0}
              onResize={(element, requested) => {
                const body = element.closest<HTMLElement>('.sim-body');
                if (!body) return;
                const width = Math.max(280, Math.min(requested, body.clientWidth - 240));
                body.style.setProperty('--sim-side-width', `${width / body.clientWidth * 100}%`);
                return width;
              }} />}</Tooltip>
            {roomsActive && <div className="sim-room-toolbar">
              <SimMenuSelect
                ariaLabel={t('立体房间主题', '3D room theme')}
                value={settings.roomTheme}
                items={[
                  ...ROOM_THEMES.map(theme => ({ value: theme.id, label: t(theme.zh, theme.en) })),
                  { value: 'off', label: t('普通色块', 'Classic colors') },
                ]}
                onChange={value => handleSettingsChange({ ...settings, roomTheme: normalizeRoomTheme(value) })}
              />
            </div>}
          </>}
        >
          <div className="sim-finger-lesson-slot" ref={setLessonSlot} />
          {speedActive && typeof puzzleParam === 'number' && settings.holdPartialTurn && !showLesson && !blind && (
            <output className="sim-turn-readout" ref={turnReadout} aria-live="off" />
          )}
          {engineFailed && !twisty && !drawMode && <AppFailure onRetry={() => setEngineAttempt(attempt => attempt + 1)} />}
          {netMode && (
            <SimCubeNet
              getWorld={getWorld}
              worldTick={worldTick}
              order={order}
              userMoveRef={userMoveRef}
              faceColors={settings.faceColors}
              pictureCube={settings.pictureCube}
              pictureBaseColors={settings.pictureBaseColors}
              pictureFaces={settings.pictureFaces}
              getStickeringMask={stickeringMaskFor}
              pointerTurns={settings.pointerTurns !== false}
            />
          )}
          {puzzleParam === 'clock' && speedActive && animationMode && settings.pointerTurns !== false && (
            <button type="button" className="sim-clock-flip" onClick={() => {
              const board = worldRef.current?.cube;
              if (!(board instanceof ClockBoard)) return;
              board.twister.finish();
              board.twister.twist({ kind: 'flip' }, settings.animatePlayback === false, true);
              userMoveRef.current?.('y2');
            }}>{t('翻面', 'Flip')} y2</button>
          )}
          {clockMode && (
            <SimClockBoard
              getWorld={getWorld}
              worldTick={worldTick}
              userMoveRef={userMoveRef}
              pointerTurns={settings.pointerTurns !== false}
              coreOpacity={renderSettings.coreOpacity}
            />
          )}
          {twisty && !drawMode ? (
            <TwistySection
              puzzle={String(puzzleParam)}
              puzzleDescription={pgDef}
              nativePuzzleId={isPgInteractionPuzzleId(puzzleParam) ? puzzleParam : undefined}
              // Keep editor / URL notation intact; translate at the player boundary.
              scramble={toPlayerText(setupParam)}
              alg={toPlayerText(algParam)}
              fillPane
              twistOnClick
              playerRef={twistyPlayerRef}
              onPlayerChange={setTwistyPlaybackPlayer}
              externalControls
              trackpadZoom
              viewResetVersion={viewResetVersion}
              // 按阶段展示色块:cubing.js 原生支持的拼图直接透传阶段名(其余拼图
              // 不传 — undefined = TwistySection 不接管该属性)。
              experimentalStickering={(puzzleParam === 'megaminx' || puzzleParam === 'fto') ? query.stickering : undefined}
              settings={renderSettings}
              fallbackMoves={fallbackMoves}
              onUserMove={(moveText, anchoredSetup) => {
                // moveText is already cubing.js canonical (`Uv`/`BL2`); pass raw
                // to skip TwistAction parsing which would eat multi-char families.
                return userMoveRef.current?.(puzzleParam === 'kilominx'
                  ? fromCubingKilominx(moveText, query.kiloNotation)
                  : moveText, anchoredSetup);
              }}
              // wheel / pinch zoom on twisty → persist as settings.scale (the settings
              // effect re-applies cameraDistance; mirrors the NxN syncScaleToSettings).
              onScaleChange={(scale) => setSettings((prev) => (prev.scale === scale ? prev : { ...prev, scale }))}
            />
          ) : null}
          {/* 图像面板的预览浮在画布左上角(与右上角背面小窗对称),内容由
              PuzzleImageStudio portal 进来 —— 面板折叠时 studio 不挂载,这里自然空着。
              portal 的容器必须是它独占的节点(React 不能同时管容器的 children 和
              portal 内容),所以关闭钮挂在外层、host 是里面那层。 */}
          {/* 常挂:studio 常驻侧栏,预览总要有个 portal 落点。关掉只是 display:none
              (若卸载,previewHost 变 null → studio 会把预览渲回侧栏里)。 */}
          <div className="sim-image-overlay" style={{ display: imageOpen && !showLesson ? 'block' : 'none' }}>
            <div className="sim-image-overlay-host" ref={setImageHost} />
            {/* 交换主图 ↔ 伴图:与背面小窗右下角的交换钮同款。开着时伴图铺满画布、
                实时 3D 缩进左上小框(纯 CSS 换位,见 .sim-canvas-wrap--imgswap)。
                net 视图没有可缩的主 3D → 不给按钮。 */}
            {!flatMode && (
              <Tooltip placement="bottom" content={t('交换主图与伴图', 'Swap main view / companion image')}>{tip => <button {...tip}
                type="button"
                className="sim-backview-swap sim-image-swap"
                onClick={() => setImgSwap((v) => !v)}
                aria-pressed={imgSwap}
                aria-label={t('交换主图与伴图', 'Swap main view / companion image')}
              >
                <ArrowLeftRight size={14} />
              </button>}</Tooltip>
            )}
          </div>
        </SimAnimationPanel>

        <aside className="sim-side" data-site-surface="panel" id={panelId}>
          {puzzleParam === 'custom' && (
            <div className="sim-cut-editor-wrap">
              <CutEditor value={customCuts} onChange={(d) => setQuery({ cuts: d })} />
            </div>
          )}
          <PlayerControls
            discipline={discipline}
            blind={blind}
            onBlindChange={hide => setMaskedEvent(hide && discipline ? discipline : null)}
            idPrefix={scope}
            active={active && animationMode}
            world={worldRef.current}
            activeCube={activeCube}
            clearFrozen={clearPartialFreeze}
            alg={algParam}
            algHtml={query.algHtml ?? undefined}
            algRef={query.algRef ?? undefined}
            formulaSelection={formulaSelection}
            onVariantSelect={onVariantSelect}
            onLibraryPick={onAlgPick}
            setup={setupParam}
            onAlgChange={onAlgChange}
            onSetupChange={onSetupChange}
            toPlaybackText={toPlayerText}
            order={order}
            puzzleKind={puzzleKind}
            settings={settings}
            onSettingsChange={handleSettingsChange}
            onResetView={resetView}
            canUseCustomLogo={isMember}
            transCore={transCore ? TRANS_CORE : null}
            keymap={keymap}
            onKeymapChange={setKeymap}
            onResetKeymap={() => setKeymap(resetKeymapStorage())}
            userMoveRef={userMoveRef}
            moveHistoryRef={moveHistoryRef}
            twistyPlayerRef={twistyPlayerRef}
            twistyPlaybackPlayer={twistyPlaybackPlayer}
            skewbNotation={skewbNotation}
            onSkewbNotationChange={setSkewbNotation}
            kilominxNotation={query.kiloNotation}
            onKilominxNotationChange={setKilominxNotation}
            onCopyLink={copySimLink}
            renderer={selectedRenderer}
            speedCube={speedCube && {
              ...speedCube, dials, onLightChange: setCubeLight,
              stock: choice && {
                selected: choice, lines, archiveHref, discipline, plainCaps,
                applySetup: hasKit(choice) ? sample => {
                  if (sample.product.event !== choice.product.event || !hasKit(sample)) return;
                  void setQuery({ ...setupQuery(captureSetup(sample)), finish: null, bare: null });
                } : undefined,
                adjust: patch => { void setQuery(patch === 'reset' ? resetFactory : patch); },
                applyFilm: film => { void setQuery({ film, bare: null }); },
                reveal: (open, reassemble) => {
                  void setQuery({ uncap: open ? '1' : null, ...(reassemble && { spread: null, part: null, bare: null }) });
                },
              },
              onSpreadChange: spread => { void setQuery({ spread }); },
              onMagnetView: custom ? setMagnetView : undefined,
              onInspectDesign: custom ? (uncap, reassemble) => {
                void setQuery({ uncap: uncap ? '1' : null, ...(reassemble && { spread: null, part: null, bare: null }) });
              } : undefined,
              onPartChange: part => { void setQuery({ part: part ?? null, bare: null }); },
              onBareChange: bare => { void setQuery({ bare: bare ? '1' : null }); },
              onMaglevChange: (settings, uncap, spread) => {
                const defaults = tuningProfile(settings.model, settings.version).defaults;
                void setQuery({
                  // Keep the exact stock edition while tuning.
                  travel: settings.travel === defaults.travel ? null : settings.travel,
                  tension: settings.tension === defaults.tension ? null : settings.tension,
                  magnet: settings.magnet === defaults.magnet ? null : settings.magnet,
                  edgeMagnet: settings.edgeMagnet === defaults.edgeMagnet ? null : settings.edgeMagnet ?? null,
                  spring: settings.spring && !defaults.spring ? '1' : null,
                  repulsion: settings.repulsion === defaults.repulsion ? null : '0',
                  ...(uncap !== undefined && { uncap: uncap ? '1' as const : null }),
                  ...(spread !== undefined && { spread: spread || null, part: null, bare: null }),
                });
              },
            }}
            onRendererChange={handleRendererChange}
            showLesson={showLesson}
            onLessonActive={setShowLesson}
            lessonSlot={lessonSlot}
            mountLesson={mountLesson}
            playbackSlot={playbackSlot}
            playbackSettingsButtonRef={playbackSettingsButtonRef}
            canvasTools={<div className="sim-canvas-tools">
              <div className="sim-bg-overlay" ref={setBgSlot} />
              <div className="sim-capture-stage-slot" ref={setCaptureStickeringSlot} />
            </div>}
            captureStickeringSlot={captureStickeringSlot}
            appearanceOpen={openPanel === 'appearance'}
            onAppearanceToggle={() => setOpenPanel(panel => panel === 'appearance' ? null : 'appearance')}
            bgSlot={bgSlot}
            fullscreenButton={<SimFullscreenButton fullscreen={fullscreen} setFullscreen={setFullscreen} />}
            backViewButton={!flatMode && <SimBackViewButton buttonRef={backViewButtonRef}
              settings={settings} onSettingsChange={setSettings} />}
            stickering={query.stickering}
            onStickeringChange={onStickeringChange}
            stickeringRot={query.stickeringRot}
            onStickeringRotChange={(v) => setQuery({ stickeringRot: v === '' ? null : v })}
            stickeringMask={query.stickeringMask}
            onStickeringMaskClear={() => recordCustomMask({ ...maskHistory.current.history.current, mask: '' })}
            onCustomUndo={undoCustomMask}
            onCustomRedo={redoCustomMask}
            canCustomUndo={maskHistory.current.history.past.length > 0}
            canCustomRedo={maskHistory.current.history.future.length > 0}
            customGrain={customGrain}
            onCustomGrainChange={setCustomGrain}
            customPick={query.stickeringPick}
            onCustomPickChange={(v) => setQuery({
              stickeringMask: paintSids(query.stickeringMask, [], query.stickeringPick, query.stickeringPick) || null,
              stickeringPick: v,
            })}
            customRest={query.stickeringRest}
            onCustomRestChange={(v) => recordCustomMask({ ...maskHistory.current.history.current, rest: v })}
          />
          {/* Each drawing keeps its own export state across source changes. */}
          {!animationMode && <>
            <div className="sim-api-slot" ref={setApiDocHost} hidden={!captureMode} />
            <section className="sim-capture-controls" hidden={!captureMode}>
              <h2 className="sim-panel-title">{t('图片与导出', 'Image & export')}</h2>
              <PuzzleImageStudio
                spec={imgSpec}
                onSpecChange={setImgSpec}
                simBridge={simBridge}
                previewHost={imageHost}
                apiDocHost={apiDocHost}
                engineSvg={engineSvg}
                engineSvgUnavailable={engineSvgUnavailable}
                // Do not flash the spec renderer while the first engine frame is
                // still settling. A completed failed export may use its exact fallback.
                staticFallbackExact={staticFallbackExact && (twisty || srCompanionForced || engineSvgSettled)}
                engineOnly={pictureImageStudioEngineOnly}
                compare={imgEngineMode === 'both' && !pictureCubeActive && !roomsActive && !speedActive}
              />
            </section>
          </>}
          {animationMode && <CollapsibleSection
            open={openPanel === 'algs'}
            onToggle={() => setOpenPanel(panel => panel === 'algs' ? null : 'algs')}
            icon={BookOpen}
            label={t('公式', 'Algs')}
          >
            <AlgsPanel open={openPanel === 'algs'} selectedRef={query.algRef ?? undefined}
              onSelect={onAlgPick}
              activePuzzle={puzzleParam}
            />
          </CollapsibleSection>}
        </aside>
      </div>

      {drawVisited && (
        <div style={{ display: drawMode ? 'contents' : 'none' }}>
          <PuzzleDrawWorkspace
            active={active && drawMode}
            puzzle={drawPuzzle}
            order={typeof drawPuzzle === 'number' ? drawPuzzle : drawOrder}
            onDocumentChange={setDrawDocument}
            fto={{
              algorithm: query.imageAlg ?? initialImageAlg,
              onAlgorithmChange: (algorithm) => setQuery({ imageAlg: algorithm }),
              inverse: query.imageInverse === '1',
              onInverseChange: (inverse) => setQuery({ imageInverse: inverse ? '1' : null }),
            }}
            exportPanel={drawDocument ? (
              <PuzzleImageStudio
                spec={imgSpec}
                onSpecChange={setImgSpec}
                externalImage={drawDocument}
                staticFallbackExact={true}
              />
            ) : null}
          />
        </div>
      )}
    </div>
  );
}

/** Two tasks, with independent mounted documents so switching is lossless. */
export default function SimPage() {
  const t = useT();
  const [route, setRoute] = useQueryStates({
    ...SIM_QUERY_PARSERS,
    drawSource: parseAsStringEnum(['state', 'free']),
    drawingId: parseAsString,
  }, { history: 'replace', scroll: false });
  const animation = route.tool === 'sim';
  const snapshotRef = useRef<(() => Promise<SimDocumentSeed>) | null>(null);
  const nextId = useRef(Math.max(1, Number(route.drawingId) || 1));
  const [documents, setDocuments] = useState<{ id: string; seed: SimDocumentSeed }[]>(() => {
    if (animation && !route.drawingId) return [];
    const id = route.drawingId ?? '1';
    const raw = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
    let params = { ...Object.fromEntries(raw), ...Object.fromEntries(Object.entries(route)
      .filter(([, value]) => value !== null).map(([key, value]) => [key, String(value)])) };
    const prefix = `drawing${id}_`;
    if (raw.has(`${prefix}tool`)) params = Object.fromEntries([...raw]
      .filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), value]));
    if (route.drawSource === 'state') params.tool = 'capture';
    return [{ id, seed: { params } }];
  });
  const [selectedId, setSelectedId] = useState(documents[0]?.id ?? '');
  const [replacementUndone, setReplacementUndone] = useState(false);
  useEffect(() => {
    if (route.drawingId && documents.some(doc => doc.id === route.drawingId)) setSelectedId(route.drawingId);
  }, [route.drawingId, documents]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const importing = useRef(false);

  const replaceDrawing = (seed: SimDocumentSeed) => {
    const id = String(++nextId.current);
    setDocuments(current => [...current.filter(doc => doc.id === selectedId), { id, seed }]);
    setSelectedId(id);
    setReplacementUndone(false);
    void setRoute({ tool: 'draw', drawSource: null, drawingId: id });
  };
  const importAnimation = async () => {
    if (importing.current) return;
    importing.current = true;
    setBusy(true);
    setError('');
    try {
      if (!snapshotRef.current) throw new Error(t('魔方尚未就绪', 'The puzzle is not ready'));
      replaceDrawing(await snapshotRef.current());
    } catch (cause) {
      setError(userErrorMessage(cause, { zh: '无法读取动画状态，请重试。', en: 'Unable to read the animation state.' }));
    } finally {
      importing.current = false;
      setBusy(false);
    }
  };
  const changeMode = (mode: 'sim' | 'draw') => {
    if (mode === 'draw' && documents.length === 0) { void importAnimation(); return; }
    setError('');
    void setRoute({ tool: mode === 'sim' ? null : 'draw', drawSource: null, drawingId: selectedId || null });
  };
  const newDrawing = (puzzle: SimPuzzle) => replaceDrawing({ params: {
    tool: 'draw', puzzle: String(normalizeDrawPuzzle(puzzle)), drawPuzzle: String(normalizeDrawPuzzle(puzzle)), imageAlg: '',
  } });
  const undoReplacement = documents.length > 1 ? () => {
    const previous = documents.find(doc => doc.id !== selectedId)!;
    setSelectedId(previous.id);
    setReplacementUndone(undone => !undone);
    void setRoute({ drawingId: previous.id });
  } : undefined;

  return <>
    <SimEditor active={animation} snapshotRef={snapshotRef} onModeChange={changeMode}
      onNew={newDrawing} onImport={() => { void importAnimation(); }} busy={busy} />
    {documents.map(doc => <SimEditor key={doc.id} scope={`drawing${doc.id}_`} seed={doc.seed}
      active={!animation && selectedId === doc.id} onModeChange={changeMode}
      onNew={newDrawing} onImport={() => { void importAnimation(); }} onUndo={undoReplacement} redo={replacementUndone} busy={busy} />)}
    {error && <div className="sim-drawing-error" role="alert">{error}</div>}
  </>;
}
