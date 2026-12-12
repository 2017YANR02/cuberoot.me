// Ported from huazhechen/cuber (MIT) — src/cuber/world.ts
import Cube from "./nxn/cube";
import { SIZE } from "@cuberoot/puzzle-render-core/engine/define";
import * as THREE from "three";
// headless 抽包边界(PLAN-sr-retirement Phase 1):交互层(指针 Controller、手 rig、
// SMPL-X 资产 fetch)全部 client-only,World 只留 `import type` + 注入槽 —— 值层面
// 零依赖,core 可整体进 headless 包。client 侧经 `worldInteraction.attachInteraction`
// 注入 Controller;SimPage 另注入 handsFactory / smplxLoader(只有它有手/全身 UI)。
import type Controller from "./nxn/controller";
import Sq1Cube from "@cuberoot/puzzle-render-core/engine/sq1/Sq1Cube";
import SquareFamilyCube from "@cuberoot/puzzle-render-core/engine/squareFamily/SquareFamilyCube";
import IvyCube from "./ivy/IvyCube";
import DinoCube from "./dino/DinoCube";
import DuoCube from "./duo/DuoCube";
import MagicCube from "./magic/MagicCube";
import RediCube from "./redi/RediCube";
import RexCube from "./rex/RexCube";
import HeliCube from "./heli/HeliCube";
import GearCube from "./gear/GearCube";
import SkewbCube from "@cuberoot/puzzle-render-core/engine/skewb/SkewbCube";
import PyraCube from "@cuberoot/puzzle-render-core/engine/pyra/PyraCube";
import MegaminxCube from "@cuberoot/puzzle-render-core/engine/mega/MegaminxCube";
import FtoCube from "./fto/FtoCube";
import { R_IN as FTO_INRADIUS } from "./fto/ftoGeometry";
import GhostCube from "./ghost/GhostCube";
import { GHOST_DISPLAY_QUATERNION } from "./ghost/ghostModel";
import ClockBoard from "./clock/clockBoard";
import { APEX_UP_QUAT } from "@cuberoot/puzzle-render-core/engine/pyra/pyraGeometry";
import FaceHints, { IVY_CORNER_HINTS, DINO_CORNER_HINTS, REDI_CORNER_HINTS, REX_CORNER_HINTS, HELI_EDGE_HINTS, SKEWB_CORNER_HINTS, PYRA_VERTEX_HINTS, MEGA_FACE_HINTS, MEGA_HINT_LAYOUT, FTO_FACE_HINTS } from "./face_hints";
import { HOME_SCENE_ROT } from "./viewControls";
import type { WorldHands, HandsCubeLike } from "./world-hands";

/** SMPL-X 全身资产(loadSmplxFullBody 的返回形状;loader 由 client 注入)。 */
export interface SmplxBodyAsset { geometry: THREE.BufferGeometry; heightM: number }

/** Puzzle slot — NxN cube (order >= 1), SQ1, Ivy, Dino, Redi, Rex (corner-turning),
 *  Heli (edge-turning Helicopter Cube), Skewb (deep-cut corner-turning), or Pyraminx
 *  (vertex-turning tetrahedron). Skewb + Pyraminx are the in-house engine alternatives
 *  to the cubing.js TwistyPlayer renders (chosen via the `renderer` toggle).
 *
 *  `clock` is the odd one out: it has **no 3D form at all** (Rubik's Clock is a flat
 *  two-sided board — cubing.js and twizzle both hard-code it to 2D). Its ClockBoard is a
 *  mesh-less Group; the picture comes from the DOM overlay `SimClockBoard`. It still
 *  lives here so `world.cube` / the twister contract hold and the player controls drive
 *  it unchanged. */
export type PuzzleKind = number | 'sq1' | 'sq2' | 'sq4' | 'ivy' | 'dino' | 'redi' | 'rex' | 'heli' | 'gear' | 'skewb' | 'pyraminx' | 'pyraminx_duo' | 'megaminx' | 'fto' | 'ghost' | 'mirror' | 'mirror2' | 'sphere' | 'clock' | 'magic' | 'mmagic';
type HandsFraming = 'hands' | 'cube';

export default class World<HandsRig extends WorldHands = WorldHands> {
  public width = 1;
  public height = 1;

  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;

  /** Polymorphic cube. NxN puzzles use Cube; SQ1 uses Sq1Cube; Ivy uses IvyCube;
   *  Dino uses DinoCube. Consumers that reach into NxN-specific fields
   *  (instancedRenderer, table, locks) must first check `world.puzzleKind` is a number. */
  public cube!: Cube | Sq1Cube | SquareFamilyCube | IvyCube | DinoCube | DuoCube | RediCube | RexCube | HeliCube | GearCube | SkewbCube | PyraCube | MegaminxCube | FtoCube | GhostCube | ClockBoard | MagicCube;

  public ambient: THREE.AmbientLight;
  public directional: THREE.DirectionalLight;
  /** Extra rim lights added/removed with the SQ1 puzzle (it's a small object
   *  with many oblique faces; needs more wraparound than NxN). */
  private sq1RimLights: THREE.DirectionalLight[] = [];

  private cubes: Cube[] = [];
  private sq1Cube: Sq1Cube | null = null;
  private squareFamilyCubes: Partial<Record<'sq2' | 'sq4', SquareFamilyCube>> = {};
  private ivyCube: IvyCube | null = null;
  private dinoCube: DinoCube | null = null;
  private rediCube: RediCube | null = null;
  private rexCube: RexCube | null = null;
  private heliCube: HeliCube | null = null;
  private gearCube: GearCube | null = null;
  private skewbCube: SkewbCube | null = null;
  private pyraCube: PyraCube | null = null;
  private duoCube: DuoCube | null = null;
  private magicCubes: Partial<Record<'magic' | 'mmagic', MagicCube>> = {};
  private megaCube: MegaminxCube | null = null;
  private ftoCube: FtoCube | null = null;
  private ghostCube: GhostCube | null = null;
  /** 魔表:mesh-less「引擎」,只为撑住 world.cube / twister 契约(画面在 DOM 层)。 */
  private clockBoard: ClockBoard | null = null;
  /** Mirror Cube (Bump Cube) — a Cube with non-uniform geometry, keyed by order
   *  (3 = 'mirror', 2 = 'mirror2'); separate cache so it never collides with the
   *  plain cube of the same order in cubes[order]. */
  private mirrorCubes: Record<number, Cube> = {};
  private sphereCube: Cube | null = null;
  /** Current puzzle kind, mirrors what was last passed to setPuzzle. */
  public puzzleKind: PuzzleKind = 3;
  public callbacks: (() => void)[] = [];

  /** 手部指法 rig(3x3 专属)。惰性建:设置面板首次打开「手指」才实例化。 */
  public hands: HandsRig | null = null;
  /** 记录「手指」开关，syncHands 只为标准二至四阶挂载手模。 */
  private handsWanted = false;
  private handsFraming: HandsFraming = 'hands';

  /** 调试:「SMPL-X 全身」查看 —— 开 = 藏拼图与手,只显示原版 SMPL-X neutral
   *  T-pose 全身(米制原样零变形,等比缩放满框)。手/前臂比例的上游解剖真值
   *  参照。资产 gitignored 逐机转换,缺失时开关无效果(console.info 一次)。 */
  private smplxBody: THREE.Group | null = null;
  private smplxBodyWanted = false;
  private smplxBodyLoading = false;

  /** 指针交互控制器 —— client 经 attachInteraction 注入(headless 不注入,层转
   *  逻辑照常走 twister/tweener)。definite-assignment:client 消费方(SimPage /
   *  PlayerControls / SettingDrawer)一律在注入后访问。 */
  public controller!: Controller;
  /** 手 rig 工厂(client 注入;syncHands 惰性调用)。headless / 无手 UI 页不注入。 */
  public handsFactory: (() => HandsRig) | null = null;
  /** SMPL-X 全身资产 loader(client 注入;setSmplxBodyVisible 惰性调用)。 */
  public smplxLoader: (() => Promise<SmplxBodyAsset>) | null = null;

  /** 方位指示器,拖动时淡入,挂在 scene 下跟随 scene.rotation。
   *  faceHints = 6 面字母(U/D/L/R/F/B,NxN/SQ1);ivyHints = Ivy 的 4 个角转
   *  轴字母(R/L/D/B)—— 角转魔方没有 6 面转动,显示 4 个角标才贴切。 */
  public faceHints!: FaceHints;
  public ivyHints!: FaceHints;
  /** Dino/Redi corner-turn labels — all 8 body-diagonal corners (Dino: 3-letter
   *  UFR-style tokens; Redi: F L B R / f l b r). */
  public dinoHints!: FaceHints;
  public rediHints!: FaceHints;
  public rexHints!: FaceHints;
  public heliHints!: FaceHints;
  public skewbHints!: FaceHints;
  /** Pyraminx vertex-turn labels — 4 vertices U/L/R/B. */
  public pyraHints!: FaceHints;
  /** Megaminx 12 face-turn labels at the face centers. */
  public megaHints!: FaceHints;
  /** FTO 8 face-turn labels at the octahedron face centers. */
  public ftoHints!: FaceHints;
  public ghostHints!: FaceHints;

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.matrixAutoUpdate = false;
    // 初始视角的单一源(嵌入页的「重置视角」按钮回的就是它)。
    this.scene.rotation.set(HOME_SCENE_ROT.x, HOME_SCENE_ROT.y, HOME_SCENE_ROT.z);

    // NOTE: ambient + directional 组合 (×π 是 three r155+ 物理光照补偿)
    // directional 给贴片侧面阴影,配合 cubelet.thickness=true 出立体感
    this.ambient = new THREE.AmbientLight(0xffffff, Math.PI * 0.75);
    this.scene.add(this.ambient);
    this.directional = new THREE.DirectionalLight(0xffffff, Math.PI * 0.4);
    this.directional.position.set(SIZE, SIZE * 3, SIZE * 2);
    this.scene.add(this.directional);
    this.scene.updateMatrix();

    this.camera = new THREE.PerspectiveCamera(50, 1, 1, SIZE * 32);
    // 手部补光在 layer 1(只照手);相机不 enable 该 layer 的话 three 连灯都不收集。
    this.camera.layers.enable(1);
    this.camera.position.x = 0;
    this.camera.position.y = 0;
    this.camera.position.z = 0;

    this.faceHints = new FaceHints();
    this.scene.add(this.faceHints);
    // Ivy: corner-turner — 4 twist-axis labels (R/L/D/B) at the corners, pushed a
    // bit farther out than face labels since corners are farther from center.
    this.ivyHints = new FaceHints(SIZE, IVY_CORNER_HINTS, 3.0);
    this.scene.add(this.ivyHints);
    // Dino: 8 corners, 3-letter labels → push out + shrink so they read without
    // crowding (Dino corners are open gaps, so 3.3 sits in the notch, unoccluded).
    // Redi: 8 single-letter labels — it HAS solid corner caps (vertices ≈3.46·SIZE),
    // so the labels must float past them (3.7) or depthTest hides them behind a cap.
    this.dinoHints = new FaceHints(SIZE, DINO_CORNER_HINTS, 3.3, 0.78);
    this.scene.add(this.dinoHints);
    this.rediHints = new FaceHints(SIZE, REDI_CORNER_HINTS, 3.7, 1.1);
    this.scene.add(this.rediHints);
    // Rex: 8 corners, 3-letter labels (like Dino) but its petals reach the vertices
    // (solid caps), so float the labels out past them (3.7) and shrink (0.78).
    this.rexHints = new FaceHints(SIZE, REX_CORNER_HINTS, 3.7, 0.78);
    this.scene.add(this.rexHints);
    // Heli: 12 edge labels (2-letter, like UF) at the edge midpoints. The solid
    // reaches the cube corners (~3.46·SIZE) but only ~2.83·SIZE along edge axes, so
    // float them to 3.4 to clear the geometry; shrink a bit so 12 don't crowd.
    this.heliHints = new FaceHints(SIZE, HELI_EDGE_HINTS, 3.4, 0.82);
    this.scene.add(this.heliHints);
    // Skewb: 8 corners, 3-letter labels like Dino/Rex. Corner pieces keep solid cube
    // corners (vertices ≈3.46·SIZE), so float labels out past them (3.7) + shrink (0.78).
    this.skewbHints = new FaceHints(SIZE, SKEWB_CORNER_HINTS, 3.7, 0.78);
    this.scene.add(this.skewbHints);
    // Pyraminx: 4 vertex labels. The cube group carries an apex-up rotation; apply the
    // same to the hints so each label sits on the displayed vertex. Float them past the
    // tetra vertices (≈2.6·SIZE out) and single-letter sized like Ivy.
    this.pyraHints = new FaceHints(SIZE, PYRA_VERTEX_HINTS, 3.0, 1.0);
    this.pyraHints.quaternion.copy(APEX_UP_QUAT);
    this.scene.add(this.pyraHints);
    // Megaminx: 12 face labels at the dodecahedron face centers (inradius ≈2.4·SIZE),
    // floated just past the faces and shrunk so 12 labels don't crowd.
    this.megaHints = new FaceHints(
      SIZE, MEGA_FACE_HINTS, MEGA_HINT_LAYOUT.distanceMul, MEGA_HINT_LAYOUT.sizeMul,
    );
    this.scene.add(this.megaHints);
    // Anchor each letter just above its face so it still identifies the hit surface at an oblique angle.
    this.ftoHints = new FaceHints(SIZE, FTO_FACE_HINTS, FTO_INRADIUS / SIZE + 0.07, 0.65, FTO_INRADIUS);
    this.scene.add(this.ftoHints);
    this.ghostHints = new FaceHints(SIZE, undefined, 3.0);
    this.ghostHints.quaternion.copy(GHOST_DISPLAY_QUATERNION);
    this.scene.add(this.ghostHints);
    this.setPuzzle(3);
  }

  set dirty(value: boolean) {
    this.cube.dirty = value;
  }

  get dirty(): boolean {
    return this.cube.dirty;
  }

  /** Unified puzzle switch. Pass a number for NxN or a named in-house puzzle. */
  setPuzzle(kind: PuzzleKind): void {
    if (this.cube) {
      // SQ2/SQ4 instances are cached. Settle their global tween before taking the
      // cube off-scene so it cannot keep mutating invisibly and reappear polluted.
      if (this.cube instanceof SquareFamilyCube) this.cube.finishAnimations();
      if (this.cube instanceof GhostCube || this.cube instanceof DuoCube || this.cube instanceof MagicCube) this.cube.twister.finish();
      this.scene.remove(this.cube);
    }
    if (kind === 'sq1') {
      if (this.sq1Cube == null) {
        this.sq1Cube = new Sq1Cube();
        this.sq1Cube.callbacks.push(this.callback);
      }
      this.cube = this.sq1Cube;
      // SQ1: Controller reaches into cube.table.groups (NxN layer state) on
      // empty-space drag, which Sq1Cube doesn't have. Disable it; SimPage
      // installs a separate sq1 drag-rotate handler that updates this.cube.rotation.
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'sq2' || kind === 'sq4') {
      if (this.squareFamilyCubes[kind] == null) {
        const cube = new SquareFamilyCube(kind);
        cube.callbacks.push(this.callback);
        this.squareFamilyCubes[kind] = cube;
      }
      this.cube = this.squareFamilyCubes[kind];
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'ivy') {
      if (this.ivyCube == null) {
        this.ivyCube = new IvyCube();
        this.ivyCube.callbacks.push(this.callback);
      }
      this.cube = this.ivyCube;
      // Like SQ1, Ivy has no NxN layer table; disable the NxN controller. SimPage
      // installs a whole-cube drag-rotate handler for it.
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights(); // small oblique solid — reuse the wrap-around rig
    } else if (kind === 'dino') {
      if (this.dinoCube == null) {
        this.dinoCube = new DinoCube();
        this.dinoCube.callbacks.push(this.callback);
      }
      this.cube = this.dinoCube;
      // Dino: same as SQ1 — the NxN Controller doesn't apply. SimPage installs a
      // dedicated dino drag-to-turn + view-rotate handler. Reuse the SQ1 rim-light
      // rig (Dino is a small object with many oblique tetra facets too).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'redi') {
      if (this.rediCube == null) {
        this.rediCube = new RediCube();
        this.rediCube.callbacks.push(this.callback);
      }
      this.cube = this.rediCube;
      // Redi: corner-turning like Dino — the NxN Controller doesn't apply. SimPage
      // installs a dedicated redi drag-to-turn + view-rotate handler. Reuse the SQ1
      // rim-light rig (many oblique facets on the corner + edge pieces).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'rex') {
      if (this.rexCube == null) {
        this.rexCube = new RexCube();
        this.rexCube.callbacks.push(this.callback);
      }
      this.cube = this.rexCube;
      // Rex: corner-turning (deep-cut FTO) — NxN Controller doesn't apply. SimPage
      // installs a dedicated rex drag-to-turn + view-rotate handler. Reuse the SQ1
      // rim-light rig (42 CSG pieces with many oblique curved facets).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'heli') {
      if (this.heliCube == null) {
        this.heliCube = new HeliCube();
        this.heliCube.callbacks.push(this.callback);
      }
      this.cube = this.heliCube;
      // Heli: edge-turning (Helicopter Cube) — NxN Controller doesn't apply. SimPage
      // installs a dedicated heli drag-to-turn + view-rotate handler. Reuse the SQ1
      // rim-light rig (32 solid wedge pieces with many oblique facets).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'gear') {
      if (this.gearCube == null) {
        this.gearCube = new GearCube();
        this.gearCube.callbacks.push(this.callback);
      }
      this.cube = this.gearCube;
      // Gear: geared 180° face flips — NxN Controller doesn't apply. SimPage installs
      // a dedicated gear drag-to-turn + view-rotate handler (corner-gesture registry).
      // Reuse the SQ1 rim-light rig (toothed wheels with many oblique flanks).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'skewb') {
      if (this.skewbCube == null) {
        this.skewbCube = new SkewbCube();
        this.skewbCube.callbacks.push(this.callback);
      }
      this.cube = this.skewbCube;
      // Skewb: deep-cut corner-turning — NxN Controller doesn't apply. SimPage installs
      // a dedicated skewb drag-to-turn + view-rotate handler (corner-gesture registry).
      // Reuse the SQ1 rim-light rig (14 solid wedge pieces with many oblique facets).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'pyraminx') {
      if (this.pyraCube == null) {
        this.pyraCube = new PyraCube();
        this.pyraCube.callbacks.push(this.callback);
      }
      this.cube = this.pyraCube;
      // Pyraminx: vertex-turning tetrahedron — NxN Controller doesn't apply. SimPage
      // installs a dedicated pyra drag-to-turn + view-rotate handler (corner-gesture
      // registry). Reuse the SQ1 rim-light rig (14 wedge pieces, many oblique facets).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'pyraminx_duo') {
      if (this.duoCube == null) {
        this.duoCube = new DuoCube();
        this.duoCube.callbacks.push(this.callback);
      }
      this.cube = this.duoCube;
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'magic' || kind === 'mmagic') {
      if (!this.magicCubes[kind]) {
        const cube = new MagicCube(kind);
        cube.callbacks.push(this.callback);
        this.magicCubes[kind] = cube;
      }
      this.cube = this.magicCubes[kind];
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'megaminx') {
      if (this.megaCube == null) {
        this.megaCube = new MegaminxCube();
        this.megaCube.callbacks.push(this.callback);
      }
      this.cube = this.megaCube;
      // Megaminx: face-turning dodecahedron — NxN Controller doesn't apply. SimPage
      // installs a dedicated mega drag-to-turn + view-rotate handler (corner-gesture
      // registry). Reuse the SQ1 rim-light rig (62 solid wedge pieces, many oblique facets).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'fto') {
      if (this.ftoCube == null) {
        this.ftoCube = new FtoCube();
        this.ftoCube.callbacks.push(this.callback);
      }
      this.cube = this.ftoCube;
      // FTO: face-turning octahedron — NxN Controller doesn't apply. SimPage installs a
      // dedicated fto drag-to-turn + view-rotate handler (corner-gesture registry). Reuse
      // the SQ1 rim-light rig (51 solid wedge cells, many oblique facets).
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'ghost') {
      if (this.ghostCube == null) {
        this.ghostCube = new GhostCube();
        this.ghostCube.callbacks.push(this.callback);
      }
      this.cube = this.ghostCube;
      if (this.controller) this.controller.disable = true;
      this._ensureSq1Lights();
    } else if (kind === 'clock') {
      if (this.clockBoard == null) {
        this.clockBoard = new ClockBoard();
        this.clockBoard.callbacks.push(this.callback);
      }
      this.cube = this.clockBoard;
      // 魔表没有 3D:这个 Group 里没有 mesh,画面由 DOM 层的 SimClockBoard 出。NxN
      // Controller 的空白拖转视角对一张平面板毫无意义 → 关掉;灯光也不必装(没东西可照)。
      if (this.controller) this.controller.disable = true;
      this._removeSq1Lights();
    } else if (kind === 'sphere') {
      if (this.sphereCube == null) {
        this.sphereCube = new Cube(3, 'sphere');
        this.sphereCube.callbacks.push(this.callback);
      }
      this.cube = this.sphereCube;
      if (this.controller) this.controller.disable = false;
      this._removeSq1Lights();
    } else if (kind === 'mirror' || kind === 'mirror2') {
      const n = kind === 'mirror2' ? 2 : 3;
      if (this.mirrorCubes[n] == null) {
        const c = new Cube(n, true);
        c.callbacks.push(this.callback);
        c.instancedRenderer.thickness = true;
        this.mirrorCubes[n] = c;
      }
      this.cube = this.mirrorCubes[n];
      // A Mirror Cube IS an NxN — the NxN Controller applies unchanged (logical layer is
      // uniform; only the geometry is non-uniform), so no dedicated drag handler and
      // no rim-light rig (it's a full cube like NxN, not a small oblique solid).
      if (this.controller) this.controller.disable = false;
      this._removeSq1Lights();
    } else {
      if (this.cubes[kind] == undefined) {
        this.cubes[kind] = new Cube(kind);
        this.cubes[kind].callbacks.push(this.callback);
        this.cubes[kind].instancedRenderer.thickness = true;
      }
      this.cube = this.cubes[kind];
      if (this.controller) this.controller.disable = false;
      this._removeSq1Lights();
    }
    this.puzzleKind = kind;
    this.scene.add(this.cube);
    this.syncHands();
    this.applySmplxBody(); // 全身查看开着时新 cube 实例也要藏

    // Camera framing is a pure function of puzzleKind (per-puzzle refHalf in resize()),
    // so it MUST re-frame the moment the kind changes — otherwise a puzzle switched in
    // after init keeps the previous puzzle's frame (e.g. FTO, which needs a wider
    // refHalf than NxN-3, renders oversized until some later resize happens to run).
    // width/height default to 1, so this is safe before SimPage sets the real size.
    this.resize();
    this.dirty = true;
  }

  /** A full editor can visit several orders and mirror variants in one mount. */
  disposeNxnCubes(): void {
    for (const cube of [...Object.values(this.cubes), ...Object.values(this.mirrorCubes)]) cube.dispose();
    this.cubes = [];
    this.mirrorCubes = {};
  }

  /** Release only the SQ2/SQ4 resources owned by this World instance. */
  disposeSquareFamilyCubes(): void {
    for (const cube of Object.values(this.squareFamilyCubes)) cube?.dispose();
    this.squareFamilyCubes = {};
  }

  disposeGhostCube(): void {
    this.ghostCube?.dispose();
    this.ghostCube = null;
  }

  disposeDuoCube(): void {
    this.duoCube?.dispose();
    this.duoCube = null;
  }

  disposeMagicCubes(): void {
    for (const cube of Object.values(this.magicCubes)) cube?.dispose();
    this.magicCubes = {};
  }

  disposeSphereCube(): void {
    this.sphereCube?.dispose();
    this.sphereCube = null;
  }

  /** Legacy property — kept for back-compat. Number kinds only. */
  set order(value: number) {
    this.setPuzzle(value);
  }

  get order(): number {
    return this.cube.order;
  }

  callback = (): void => {
    for (const cb of this.callbacks) {
      cb();
    }
  };

  /** Add four extra directional lights wrapping the SQ1 — back, below, left,
   *  right — to highlight the oblique facets that the single NxN key light
   *  misses. Intensities low enough that the existing key light still reads
   *  as the dominant top-front light. */
  private _ensureSq1Lights(): void {
    if (this.sq1RimLights.length > 0) return;
    const d = SIZE;
    // 8 corners of a bounding cube, mirroring /demo/sq1's lighting rig — gives
    // the small oblique facets enough wrap-around to read all 6 hint tiles.
    const positions: [number, number, number][] = [
      [+d * 3, +d * 3, +d * 3], [-d * 3, +d * 3, +d * 3],
      [+d * 3, +d * 3, -d * 3], [-d * 3, +d * 3, -d * 3],
      [+d * 3, -d * 3, +d * 3], [-d * 3, -d * 3, +d * 3],
      [+d * 3, -d * 3, -d * 3], [-d * 3, -d * 3, -d * 3],
    ];
    for (const p of positions) {
      const l = new THREE.DirectionalLight(0xffffff, Math.PI * 0.15);
      l.position.set(p[0], p[1], p[2]);
      this.scene.add(l);
      this.sq1RimLights.push(l);
    }
    this.scene.updateMatrix();
  }

  private _removeSq1Lights(): void {
    for (const l of this.sq1RimLights) this.scene.remove(l);
    this.sq1RimLights.length = 0;
  }

  /** 设置面板「手指」开关(applySettings 驱动)。实际显隐还看当前拼图。 */
  setHandsWanted(want: boolean, framing: HandsFraming = 'hands'): void {
    if (this.handsWanted === want && this.handsFraming === framing) return;
    this.handsWanted = want;
    this.handsFraming = framing;
    this.syncHands();
    this.resize(); // refHalf 随手显隐变化(见 resize)
  }

  /** 手 rig 显隐 = 「想要」 且为标准二至四阶。
   *  手模 = MANO 独占(2026-07-11 内置 generic-hand 退役)。 */
  private syncHands(): void {
    const active = this.handsWanted && (this.puzzleKind === 2 || this.puzzleKind === 3 || this.puzzleKind === 4);
    if (active && this.hands == null && this.handsFactory) {
      this.hands = this.handsFactory();
      this.hands.setFullBody(this.handsFullBodyWanted); // rig 晚于设置到位的回放
      this.hands.setAvatar?.(this.handsAvatar, ...this.handsAvatarPlacement);
      this.scene.add(this.hands);
    }
    if (this.hands) {
      this.hands.setEnabled(active);
      if (this.smplxBodyOn) this.hands.visible = false;
      this.hands.attachCube(active ? (this.cube as unknown as HandsCubeLike) : null);
      this.dirty = true;
    }
  }

  /** 设置「全身人物」(SimSettings.fullBody 驱动):手 rig 的 SMPL-X 全身随手
   *  出场。意愿常存,rig 晚建时 syncHands 回放;far 包络随之放宽(人体纵深
   *  远超手,见 resize)。 */
  private handsAvatar = '';
  private handsAvatarPlacement: [number, number, number] = [0, 0, 1];
  setHandsAvatar(src: string, x = 0, y = 0, scale = 1): void {
    if (this.handsAvatar === src && this.handsAvatarPlacement[0] === x && this.handsAvatarPlacement[1] === y && this.handsAvatarPlacement[2] === scale) return;
    this.handsAvatar = src;
    this.handsAvatarPlacement = [x, y, scale];
    this.hands?.setAvatar?.(src, x, y, scale);
    this.dirty = true;
  }

  private handsFullBodyWanted = false;
  setHandsFullBody(want: boolean): void {
    if (this.handsFullBodyWanted === want) return;
    this.handsFullBodyWanted = want;
    this.hands?.setFullBody(want);
    this.resize();
  }

  /** 调试开关(SimSettings.showSmplxBody 驱动):SMPL-X 全身查看。首开惰性
   *  fetch + 建 mesh(654KB,一次);资产缺失静默降级(开关无效果)。 */
  setSmplxBodyVisible(want: boolean): void {
    if (this.smplxBodyWanted === want) return;
    this.smplxBodyWanted = want;
    if (want && this.smplxBody == null && !this.smplxBodyLoading && this.smplxLoader) {
      this.smplxBodyLoading = true;
      void this.smplxLoader()
        .then(({ geometry, heightM }) => {
          // 平色近似手部肤色(比例核对用,不必烘贴图);光照同场景现有灯。
          const mat = new THREE.MeshStandardMaterial({ color: 0xd9af94, roughness: 0.8, metalness: 0 });
          const mesh = new THREE.Mesh(geometry, mat);
          mesh.raycast = () => { /* 不可拾取 */ };
          // 米 → 世界:身高 5.4×SIZE ≈ 满框(refHalf=SIZE*3,留 ~10% 边距);
          // bbox 中心归零(资产脚底不在 y=0)。
          const s = (SIZE * 5.4) / heightM;
          mesh.scale.setScalar(s);
          geometry.computeBoundingBox();
          const c = geometry.boundingBox!.getCenter(new THREE.Vector3()).multiplyScalar(s);
          mesh.position.set(-c.x, -c.y, -c.z);
          const g = new THREE.Group();
          g.add(mesh);
          this.smplxBody = g;
          this.scene.add(g);
          this.applySmplxBody();
        })
        .catch((e: unknown) => {
          this.smplxBodyLoading = false;
          console.info("[sim] SMPL-X 全身资产不可用(scripts/convert-mano.py 转换后可用):", e);
        });
    }
    this.applySmplxBody();
  }

  /** 全身查看生效中(开关开 && 资产已加载)。渲染循环用它压掉方位字母。 */
  get smplxBodyOn(): boolean {
    return this.smplxBodyWanted && this.smplxBody != null;
  }

  /** 全身查看态落地:开 = 只看人(拼图 + 手 rig 隐藏)。setPuzzle 换 cube
   *  实例后也要补一次(visible 挂在实例上)。 */
  private applySmplxBody(): void {
    const on = this.smplxBodyOn;
    if (this.smplxBody) this.smplxBody.visible = on;
    if (this.cube) this.cube.visible = !on;
    if (this.hands) this.hands.visible = !on && this.hands.isEnabled;
    this.dirty = true;
  }

  scale = 1;
  perspective = 5;
  /** 视图平移 (世界单位)。camera + lookAt 同时偏移,保持视线方向不变。 */
  panX = 0;
  panY = 0;
  private _lookAtTarget = new THREE.Vector3();
  resize(): void {
    const handsOn = this.hands?.isEnabled === true;
    const bodyOn = handsOn && this.hands?.fullBodyOn === true;
    // 变焦架构 = 变 FOV,相机 z 恒 refHalf·perspective(≈19.5×SIZE)。全身人物
    // 的身体就站在相机位一带(胸口 z≈19×SIZE,过肩视角),继续开广角只会鱼眼
    // 穿胸 —— scale 低于常规下限 0.3 的部分改为「后拉相机」(dolly),FOV 封在
    // 0.3 档,apparent size 连续。
    // 全身常显(2026-07-16 用户规格:开了「全身人物」任何缩放都必须看到人)——
    // 常规缩放域(滑杆 0.5~1.5)相机 z 恰在躯干带里(胸 19×SIZE、头后 ~50×SIZE,
    // 背面剔除下从体内看不到自己 = 「开了人也没有」,用户抓)。全身模式把整个
    // 缩放域 ×0.07 重映射进后拉段:0.5~1.5 → 0.035~0.105,全域低于「相机整体
    // 出体」阈 ≈0.11(头后余量,2026-07-12 实测),人必然全身入画;FOV 恒 0.3
    // 档、纯 dolly,滑杆语义(大=近)不变。旧「变焦穿越带」淡出随之删除。
    const scaleEff = bodyOn ? this.scale * 0.07 : this.scale;
    const fovScale = bodyOn ? Math.max(scaleEff, 0.3) : scaleEff;
    const dolly = bodyOn ? fovScale / scaleEff : 1; // ≥1
    const min = this.height / Math.min(this.width, this.height) / fovScale / this.perspective;
    const fov = (2 * Math.atan(min) * 180) / Math.PI;

    this.camera.aspect = this.width / this.height;
    this.camera.fov = fov;
    // Frame reference half-extent (fov is size-agnostic, so the camera distance
    // is what scales a puzzle to fit). SIZE*3 frames NxN order-3. SQ1 is a
    // larger octagonal solid — corner vertices reach ≈(W,W) in xz and the
    // stacked layers ≈SIZE*2.2 in y, bounding-sphere radius ≈250 (> NxN-3's
    // ~166) — so at the NxN reference it overflows the viewport. SIZE*4.6 pulls
    // it back to the same ~0.85 fill the NxN view has. NxN path unchanged.
    const isSquare = this.puzzleKind === 'sq1' || this.puzzleKind === 'sq2' || this.puzzleKind === 'sq4';
    const isDino = this.puzzleKind === 'dino';
    const isRedi = this.puzzleKind === 'redi';
    const isRex = this.puzzleKind === 'rex';
    const isHeli = this.puzzleKind === 'heli';
    const isGear = this.puzzleKind === 'gear';
    const isSkewb = this.puzzleKind === 'skewb';
    const isMega = this.puzzleKind === 'megaminx';
    const isFto = this.puzzleKind === 'fto';
    const isGhost = this.puzzleKind === 'ghost';
    // Dino/Redi/Rex/Heli/Skewb cubes span [-2,2]·SIZE (corners at ~3.5·SIZE); the megaminx
    // dodecahedron reaches ~3.0·SIZE at its vertices; the FTO octahedron ~3.2·SIZE; ~4.0
    // frames them to the NxN-3 fill.
    // Wide framing fits the forearms. Cube framing keeps the embedded demo's puzzle scale.
    const frameHands = bodyOn || (handsOn && this.handsFraming === 'hands');
    const refHalf = this.puzzleKind === 'magic' ? SIZE * 3.25 : this.puzzleKind === 'mmagic' ? SIZE * 4.25 : isSquare ? SIZE * 4.6 : (isDino || isRedi || isRex || isHeli || isGear || isSkewb || isMega || isFto || isGhost) ? SIZE * 4.0 : frameHands ? SIZE * 3.9 : SIZE * 3;
    const distance = refHalf * this.perspective * dolly;
    this.camera.position.x = this.panX;
    this.camera.position.y = this.panY;
    this.camera.position.z = distance;
    // near/far margins: SQ1/Dino/Redi/Rex/Heli/Skewb/Mega/FTO solids are deeper along view, so widen the near cut.
    // 手开着时按手部几何真包络放宽:HAND_SCALE=2.6(MANO 按 0.9 棱块指宽重标)
    // 后腕(~6×SIZE)+ 前臂/袖 188U(7.6×SIZE)+ 袖半径 ≈ 14.2×SIZE,near/far
    // 各取 15/15.5 ——
    // 整体转动能把臂甩向相机,包络不足时 near 切进臂里,臂被切出「管状开口 /
    // 皮圈」假象(2026-07-06 实测:腕缝「乱开」根因之一)。near 必须钳正 ——
    // 视角滑杆低段(mapPerspective 下限 2)distance 仅 7.8×SIZE,margin 一减为负,
    // 透视投影 near≤0 = 投影矩阵损坏,大图小图在任意角度出现乱切面(2026-07-04 实测根因)。
    // 全身人物:身体站在镜头侧 z≈+1800~+2400(过肩视角),nearMargin 15(近面
    // = 魔方前 960)会把整个躯干裁掉只剩残臂。near 面位于世界 z=+margin×SIZE
    // (轴向情形,与 dolly 无关)—— 人体最深点(肩背/头后)z 可达 ~50×SIZE,
    // margin 40 恰在头中间切一刀(2026-07-12 拉远「无头人」实测),58 整体罩住。
    const nearMargin = handsOn ? (bodyOn ? 58 : 15) : isSquare || isDino || isRedi || isRex || isHeli || isGear || isSkewb || isMega || isFto || isGhost ? 5 : 4;
    this.camera.near = Math.max(distance - SIZE * nearMargin, SIZE * 0.4);
    // 全身人物:人体站在魔方后方(−z 纵深 ~1m ≈ 数十 SIZE),far 随开关放宽
    // (加载完成由宿主触发 resize，加载中/失败保留近景)。swap 背视
    // 图下人体在 far 侧(视深 ≈ distance + 42×SIZE,pitch/yaw 斜置再加成),
    // 64 会把上半身裁掉只剩腿(2026-07-12 swap 远景实测),放宽到 84。
    this.camera.far = distance + SIZE * (handsOn ? (bodyOn ? 84 : 15.5) : 8);
    this._lookAtTarget.set(this.panX, this.panY, 0);
    this.camera.lookAt(this._lookAtTarget);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }
}
