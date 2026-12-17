// Ported from huazhechen/cuber (MIT) — src/cuber/controller.ts
import { FACE } from "@cuberoot/puzzle-render-core/engine/define";
import Cubelet from "./cubelet";
import CubeGroup from "./group";
import { CornerCut } from "./cornerCut";
import { contactPlan, crossing, turnBand, type Crossing } from "./sliceContact";
import * as THREE from "three";
import World from "../world";
import tweener, { tweenClock } from "@cuberoot/puzzle-render-core/engine/tweener";
import { TwistAction } from "./twister";
import { captureTurn, type TurnResponse } from "../turnFeel";

const PLANE_FACES = [FACE.R, FACE.U, FACE.F, FACE.L, FACE.D, FACE.B];

// Resolve an exact half step toward the start, symmetrically in both directions.
const nearestTurns = (angle: number) => Math.trunc(angle / (Math.PI / 2) + Math.sign(angle) * (.5 - 1e-8));

function releaseGrip(groups: CubeGroup[], target: number, instant: boolean, pose: number, layers?: number[]) {
  const start = layers ? tweenClock() : undefined;
  for (const g of groups) g.releaseFromHand(target, instant, pose, layers, start);
}

export class TouchAction {
  type: string;
  x: number;
  y: number;
  shift: boolean;
  button: number;
  alt: boolean;
  constructor(type: string, x: number, y: number, shift = false, button = 0, alt = false) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.shift = shift;
    this.button = button;
    this.alt = alt;
  }
}

export class Holder {
  public vector: THREE.Vector3;
  public index: number = -1;
  public plane!: THREE.Plane;
  constructor() {
    this.vector = new THREE.Vector3();
  }
}

export default class Controller {
  public dragging = false;
  public rotating = false;
  public angle = 0;
  public contingle = 0;
  public taps: ((index: number, face: FACE | null, opts: { shift: boolean; button: number; alt: boolean }) => void)[];
  // 拖拽 / 整体旋转完成时 (cube.record 之后) 触发的 user-twist 回调。
  // 用于把 drag 出来的 move 自动追加到上层 (PlayerControls) 的解法输入框。
  public userTwist: ((action: TwistAction) => void)[] = [];
  /** Optional teaching constraint. Rejected layer gestures still follow the pointer and settle back to zero. */
  public allowLayerTurn: ((move: string) => boolean) | null = null;
  public onBlockedLayerTurn: ((move: string) => void) | null = null;
  // mousedown 时记录修饰键,handleUp 单击分支用
  private downShift = false;
  private downButton = 0;
  // Alt 拖动按点击深度选择宽层
  private downAlt = false;
  public ray = new THREE.Ray();
  public down = new THREE.Vector2(0, 0);
  public move = new THREE.Vector2(0, 0);
  public matrix = new THREE.Matrix4();
  public holder = new Holder();
  public vector = new THREE.Vector3();
  public group: CubeGroup | null = null;
  /** 宽层 wide turn 的额外 group 列表 (不含 this.group)。空 = 单层切片(现状)。 */
  public wideExtras: CubeGroup[] = [];
  /** 宽层 wide turn 的 notation (如 "Rw"/"3Lw'"/"x")。空串 = 用 this.group.name(现状)。 */
  public wideSign: string = "";
  public axis: string = "y";
  // 6 个 face plane,顺序:0=R(+x) 1=U(+y) 2=F(+z) 3=L(-x) 4=D(-y) 5=B(-z)
  // handleUp() 里按此顺序映射成 FACE 常量
  public planes = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), (-Cubelet.SIZE * 3) / 2),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), (-Cubelet.SIZE * 3) / 2),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), (-Cubelet.SIZE * 3) / 2),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), (-Cubelet.SIZE * 3) / 2),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), (-Cubelet.SIZE * 3) / 2),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), (-Cubelet.SIZE * 3) / 2),
  ];
  public _lock = false;
  get lock(): boolean {
    return this._lock;
  }
  set lock(value: boolean) {
    this.handleUp();
    this._lock = value;
  }

  public _disable = false;
  get disable(): boolean {
    return this._disable;
  }
  set disable(value: boolean) {
    this.setDisabled(value);
  }

  setDisabled(value: boolean, forPinch = false) {
    this.handleUp(value && forPinch);
    // A pinch cancels the live finger but keeps a pose already released
    // for inspection or held by the timeline. Puzzle switches clear both.
    if (!forPinch) this.clearFrozen();
    this._disable = value;
  }

  world: World;
  sensitivity = 0.5;
  /** 拖空白 (无 sticker hit) 时的语义:
   *  'orbit'  — 累积 dx/dy 经 onOrbit 喂给外层改 scene.rotation,跨 ±π/2 commit y/x。
   *  'rotate' — upstream cuber 默认行为:snap 到 x/y/z 单轴 + 90° + 记 TwistAction。
   *  'view'   — 同 orbit 路径但 onOrbit 内不 commit,纯改 scene.rotation。 */
  dragEmpty: 'orbit' | 'rotate' | 'view' = 'orbit';
  /** Orientation exercises treat every drag as a whole-cube gesture. */
  wholeCubeOnly = false;
  /** paint 模式:任何拖拽(含贴纸上)都当 orbit 转视角,绝不拧层;单击仍走 taps(→ 涂色)。
   *  仅 /scramble/solver 立体涂色用,默认关 → /sim 行为不变。需配合 dragEmpty='view'。 */
  public paintMode = false;
  /** 手拧锁(设置面板「手拧」关):指针不能产生任何 move —— 拖贴纸走 orbit 视角(无视
   *  dragEmpty,连 'rotate' 的整体转也不记步),单击不派 taps(转层)。paintMode 的
   *  强化版:paint 保留单击(涂色),这里连单击也吞掉。键盘 / 播放 / 缩放不受影响。 */
  private pointerLocked = false;
  get turnsLocked(): boolean { return this.pointerLocked; }
  set turnsLocked(value: boolean) {
    if (value === this.pointerLocked) return;
    this.pointerLocked = value;
    if (!value) return;
    if (this.rotating || this.cutPending) this.handleUp(true);
    if (this.frozen) this.clearFrozen();
  }
  /** 半转停允许保留两档之间的偏转。靠近任意对齐位松手时回正，Shift 可精确停留。 */
  public holdPartial = false;
  /** One uncommitted grip. The ring of a wide turn moves and records as one. */
  private frozen?: {
    group: CubeGroup; groups: CubeGroup[]; layers?: number[]; sign: string; pose: number;
  };
  private cutPending = false;
  private sampleAt = 0;
  private rest = 0;
  private handResponse?: TurnResponse;
  private sampleAngle = 0;
  private dragShift = false;
  private handBlocked = false;
  private velocity = 0;
  // Drive the on-canvas readout and the actual release from the same
  // pointer sample. Visual easing can lag the hand or already be at 90°.
  private partialTarget(raw: number, response?: TurnResponse) {
    if (this.dragShift) return;
    if (response) return response.capture(raw);
    if (typeof this.world.puzzleKind === 'number') return captureTurn(raw);
  }

  private get inspecting() {
    return this.holdPartial && (!this.wideExtras.length || !!this.group?.cube.instancedRenderer.turnResponse);
  }

  private get response() {
    return this.wideExtras.length ? this.group?.cube.instancedRenderer.turnResponse : this.group?.turnResponse;
  }

  get partialTurn() {
    if (!this.inspecting || this.lock) return null;
    if (this.frozen) return { angle: this.frozen.group.angle, held: true, target: undefined };
    if (!this.rotating || !this.group || this.handBlocked) return null;
    const angle = this.contingle + this.sampleAngle;
    return { angle, held: false, target: this.partialTarget(angle, this.response) };
  }

  // Shift can change while the pointer is stationary over a magnetic seat.
  setTurnShift(shift: boolean) {
    if (!this.holdPartial || !this.rotating || !this.group || shift === this.dragShift) return;
    this.dragShift = shift;
    this.handleMove();
    this.world.dirty = true;
  }

  /** A timeline frame can hold several layers. Release them together before
   *  a real turn, while keeping orbit and camera controls available. */
  releasePlaybackFrame: (() => void) | null = null;
  /** 释放冻结的半转:角度归零 + drop()(烘焙 0° = 无逻辑变化,解锁、清 slice)。 */
  clearFrozen(): void {
    const release = this.releasePlaybackFrame;
    this.releasePlaybackFrame = null;
    release?.();
    if (!this.frozen) return;
    const { groups } = this.frozen;
    this.frozen = undefined;
    for (const group of groups) {
      group.angle = 0;
      group.drop();
    }
    this.world.dirty = true;
  }
  /** 停掉 rAF 循环用(paint 组件卸载时调,避免反复挂载累积空跑循环 + 泄漏整个 world)。 */
  private _loopStopped = false;
  /** orbit 模式下每次 pointermove 触发,delta 是相对上一次的位移 (像素)。 */
  public onOrbit: ((dx: number, dy: number) => void) | null = null;
  /** orbit 模式下追踪上一次 move 坐标 (像素),用来算 delta。 */
  private orbitLastX = 0;
  private orbitLastY = 0;
  /** true = 用户在背景拖 orbit 模式自由视角。FaceHints 等外部模块观察方位变化时用。 */
  public orbiting = false;
  /** true = 转动不出动画(设置面板「动画」关):拖层时不实时跟手(update 不缓动),
   *  松手直接 fast 吸附到 90°(handleUp 走 fast=true);避免拖动留「转到一半」的中间态。 */
  public instantTurns = false;
  /** 用户正在做整体旋转视角的拖动 (orbit 模式 OR rotate 模式的 background drag);
   *  sticker 单层拖不算 — FaceHints 用它决定要不要显示 U/D/L/R/F/B 字母。 */
  get isViewRotating(): boolean {
    return this.orbiting || (this.rotating && this.group === null && this.holder.index === -1);
  }
  constructor(world: World) {
    this.world = world;
    this.taps = [];
    // headless 守卫(PLAN-sr-retirement Phase 1):World ctor 硬建 Controller,
    // 无 rAF 环境(Node)不起指针拖动循环 —— headless 场景没有指针输入,循环无意义。
    if (typeof requestAnimationFrame !== 'undefined') this.loop();
  }

  loop(): void {
    if (this._loopStopped) return;
    requestAnimationFrame(this.loop.bind(this));
    this.update();
  }

  /** Stop this controller permanently when its view is disposed. */
  stop(): void {
    this._loopStopped = true;
    // The scene can be torn down before the playback controls unmount.
    // Release held layers while they still have a cube and a renderer.
    this.clearFrozen();
  }

  update(): void {
    // Resume the actual pointer stroke when the preceding magnetic snap
    // clears the shoulder, even if the finger has stopped moving.
    if (this.cutPending && this.dragging && (!this.frozen ||
      this.frozen.group.cube.table.groups[this.frozen.group.axis].some(g => g.isSettling))) this.handleMove();
    // Continue drawing the magnetic pull after pointer events stop.
    // Logical turns are still committed exactly once, on release.
    if (this.rotating && this.group && this.handResponse && this.rest < 1) {
      const response = this.handResponse;
      const relaxed = (Date.now() - this.sampleAt - 55) / (115 * response.settle);
      if (relaxed > this.rest) {
        this.rest = Math.min(1, relaxed);
        this.angle = response.drag(this.sampleAngle, this.contingle,
          this.inspecting, this.rest);
      }
    }
    let angle = this.contingle + this.angle;
    if (!Number.isFinite(angle)) return;
    if (this.handResponse && Math.abs(angle) >= this.handResponse.step / 2) {
      // A moving finger can still be just short of, or beyond, the pole.
      // Keep that offset visible until the finger rests or lets go. This
      // doesn't move the logical release target or add flick velocity.
      const grip = .7 - .5 * this.handResponse.rangeDegrees / 90;
      angle += (this.contingle + this.sampleAngle - angle) * grip * (1 - this.rest);
    }
    // 动画关:拖动期间不让层/整体实时跟手转(保持在 rest),松手时由 handleUp fast 吸附到 90°,
    // 全程无中间角度。holdPartial(半转停调试)是另一套语义,走它自己的冻结分支,不受此影响。
    if (this.instantTurns && !this.holdPartial) return;
    if (this.rotating) {
      if (this.group) {
        if (this.group.angle != angle) {
          const delta = (angle - this.group.angle) / 2;
          this.group.angle += delta;
          this.world.dirty = true;
        }
        // Usually identical. When widening an interrupted turn, ease
        // each row from its own visible pose into the common stroke.
        for (const g of this.wideExtras) {
          if (g.angle !== angle) g.angle += (angle - g.angle) / 2;
        }
      } else {
        const groups = (this.world.cube as import('./cube').default).table.groups[this.axis[0]];
        for (const group of groups) {
          if (group.angle != angle) {
            const delta = (angle - group.angle) / 2;
            group.angle += delta;
            this.world.dirty = true;
          }
        }
      }
    }
  }

  match(): CubeGroup | null {
    const plane = this.holder.plane.normal;
    const finger = this.holder.vector;
    const index = this.holder.index;
    const order = this.world.cube.order;
    for (const axis of ["x", "y", "z"]) {
      const vector = CubeGroup.AXIS_VECTOR[axis];
      if (vector.dot(plane) === 0 && vector.dot(finger) === 0) {
        let layer = 0;
        switch (axis) {
          case "x":
            layer = index % order;
            break;
          case "y":
            layer = Math.floor((index % (order * order)) / order);
            break;
          case "z":
            layer = Math.floor(index / (order * order));
            break;
        }
        const held = this.frozen?.group;
        if (held && held.axis !== axis && held.cube.instancedRenderer.turnResponse
          && this.frozen?.groups.some(g => g.indices.includes(index))) {
          // hitTest returns the piece's index before the held turn. Pick the
          // layer it belongs to after seating, including a turn past 45°.
          const turns = nearestTurns(this.frozen.pose);
          if (turns) {
            const point = held.cube.cubelets.get(index)!.vector.clone()
              .applyAxisAngle(CubeGroup.AXIS_VECTOR[held.axis], turns * Math.PI / 2);
            layer = Math.round((order - 1) / 2 - vector.dot(point));
          }
        }
        return (this.world.cube as import('./cube').default).table.groups[axis][layer];
      }
    }
    return null;
  }

  // Picking and the six drag planes use the standard three-pitch cube.
  // Undo the workshop's uniform size change before testing either of them.
  private get sizeScale() {
    return this.world.puzzleKind === 3 ? (this.world.cube?.scale?.x ?? 1) : 1;
  }

  private updatePointerRay(point: THREE.Vector2): boolean {
    if (
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      !Number.isFinite(this.world.width) ||
      !Number.isFinite(this.world.height) ||
      this.world.width <= 0 ||
      this.world.height <= 0
    ) {
      return false;
    }
    const x = (point.x / this.world.width) * 2 - 1;
    const y = -(point.y / this.world.height) * 2 + 1;
    this.ray.origin.setFromMatrixPosition(this.world.camera.matrixWorld);
    this.ray.direction.set(x, y, 0.5).unproject(this.world.camera).sub(this.ray.origin).normalize();
    this.matrix.copy(this.world.scene.matrix);
    this.matrix.invert();
    this.ray.applyMatrix4(this.matrix);
    if (this.sizeScale !== 1) this.ray.origin.divideScalar(this.sizeScale);
    return true;
  }

  intersect(point: THREE.Vector2, plane: THREE.Plane): THREE.Vector3 | null {
    if (!this.updatePointerRay(point)) return null;
    const result = this.ray.intersectPlane(plane, new THREE.Vector3());
    if (!result || !Number.isFinite(result.x) || !Number.isFinite(result.y) || !Number.isFinite(result.z)) {
      return null;
    }
    return result;
  }

  handleDown(): void {
    if (this.disable) {
      return;
    }
    if (this.dragging || this.rotating) {
      this.handleUp();
    }
    this.dragging = true;
    this.cutPending = false;
    this.sampleAt = Date.now();
    this.handResponse = undefined;
    this.sampleAngle = this.velocity = this.rest = 0;
    this.dragShift = this.downShift;
    this.handBlocked = false;
    const hit = this.wholeCubeOnly ? null : this.hitTest(this.down);
    this.holder.index = hit?.index ?? -1;
    if (hit) this.holder.plane = hit.plane;
  }

  /** Same geometry as a tap, without starting a drag or changing the held target. */
  hitTest(position: THREE.Vector2): { index: number; face: FACE; plane: THREE.Plane } | null {
    if (this.world.puzzleKind === 'sphere') return this.hitTestSphere(position);
    if (this.world.puzzleKind === 'mirror') return this.hitTestMirror(position);
    if (!this.updatePointerRay(position)) return null;
    const cube = this.world.cube as import('./cube').default;
    const model = cube.instancedRenderer?.sliceModel;
    const layerAt = model?.layerAt ?? ((p: number) =>
      Math.max(0, Math.min(cube.order - 1, Math.floor((p + .5) * cube.order))));
    const size = Cubelet.SIZE * 3;
    const held = typeof this.world.puzzleKind === 'number' ? this.frozen?.group : null;

    // While a layer is held, the silhouette consists of that rotated slab
    // and at most two stationary slabs. Test the real overhang and the
    // newly exposed faces, including the wider outer rows on large cubes.
    const axis = held ? CubeGroup.AXIS_VECTOR[held.axis] : null;
    const dim = axis?.x ? 0 : axis?.y ? 1 : 2;
    const box = new THREE.Box3(new THREE.Vector3().setScalar(-size / 2), new THREE.Vector3().setScalar(size / 2));
    const point = new THREE.Vector3();
    let distance = Infinity;
    let hit: { index: number; face: FACE; plane: THREE.Plane } | null = null;
    const pick = (ray: THREE.Ray, lo: number, hi: number) => {
      if (hi <= lo) return;
      box.min.setComponent(dim, lo * size);
      box.max.setComponent(dim, hi * size);
      if (!ray.intersectBox(box, point)) return;
      const d = point.distanceToSquared(ray.origin);
      if (d >= distance) return;
      distance = d;
      // The largest absolute component of the centred box coordinates
      // identifies the hit face. Nudge seam hits into the selected slab.
      const normal = box.getParameter(point, new THREE.Vector3()).subScalar(.5);
      const plane = this.hitFromNormal(0, normal).plane;
      point.addScaledVector(plane.normal, -1e-7).divideScalar(size);
      const index = (layerAt(point.z) * cube.order + layerAt(point.y)) * cube.order + layerAt(point.x);
      if (axis && ray !== this.ray && !plane.normal.dot(axis)) {
        // A 45° sticker may map to a plane parallel to the camera. Choose
        // a visible logical side so a short continuation stays short.
        const side = this.ray.direction.clone().negate().projectOnPlane(axis);
        if (side.lengthSq() > .04) normal.copy(side);
      }
      hit = this.hitFromNormal(index, normal);
    };
    if (held) {
      const boundary = model?.boundary ?? ((i: number) => i / cube.order - .5);
      const layers = this.frozen?.layers;
      const lo = boundary(layers?.[0] ?? held.layer);
      const hi = boundary((layers?.[layers.length - 1] ?? held.layer) + 1);
      pick(this.ray, -.5, lo);
      pick(this.ray, hi, .5);
      pick(this.ray.clone().applyMatrix4(held.matrix.clone().invert()), lo, hi);
    } else pick(this.ray, -.5, .5);
    return hit;
  }

  private hitFromNormal(index: number, normal: THREE.Vector3) {
    let side = 0;
    for (let i = 1; i < this.planes.length; i++) {
      if (this.planes[i].normal.dot(normal) > this.planes[side].normal.dot(normal)) side = i;
    }
    return { index, face: PLANE_FACES[side], plane: this.planes[side] };
  }

  /** A turned Mirror has steps and overhangs. Intersect each live cuboid in
   *  its own frame, then map its normal back to the logical drag/tap plane. */
  private hitTestMirror(position: THREE.Vector2) {
    if (!this.updatePointerRay(position)) return null;
    const cube = this.world.cube as import('./cube').default;
    const box = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3().setScalar(Cubelet.SIZE));
    const pose = new THREE.Matrix4(), inverse = new THREE.Matrix4();
    const ray = new THREE.Ray(), point = new THREE.Vector3(), normal = new THREE.Vector3();
    let nearest = Infinity;
    let hit: { index: number; face: FACE; plane: THREE.Plane } | null = null;
    for (const piece of cube.initials.values()) {
      if (piece.initial === 13 || !cube.instancedRenderer.getCubeletRenderMatrix(piece.initial, pose)) continue;
      pose.premultiply(cube.matrix);
      ray.copy(this.ray).applyMatrix4(inverse.copy(pose).invert());
      if (!ray.intersectBox(box, point)) continue;
      normal.copy(point);
      const distance = this.ray.origin.distanceToSquared(point.applyMatrix4(pose));
      if (distance >= nearest) continue;
      nearest = distance;
      const x = Math.abs(normal.x), y = Math.abs(normal.y), z = Math.abs(normal.z);
      const axis = x >= y && x >= z ? 0 : y >= z ? 1 : 2;
      const sign = Math.sign(normal.getComponent(axis));
      normal.setFromMatrixColumn(pose, axis).multiplyScalar(sign).normalize();
      hit = this.hitFromNormal(piece.index, normal);
    }
    return hit;
  }

  /** Pick the nearest actual ball, including moving instances. A ray missing all
   *  balls remains a view drag. Snap only the hit normal to a logical face: match() needs
   *  axis-aligned planes to choose the ordinary NxN slice. */
  private hitTestSphere(position: THREE.Vector2): { index: number; face: FACE; plane: THREE.Plane } | null {
    if (!this.updatePointerRay(position)) return null;
    const cube = this.world.cube as import('./cube').default;
    const sphere = new THREE.Sphere(new THREE.Vector3(), Cubelet.SPHERE_RADIUS * cube.scale.x);
    const matrix = new THREE.Matrix4();
    const point = new THREE.Vector3();
    const normal = new THREE.Vector3();
    let nearest = Infinity;
    let hit: { index: number; face: FACE; plane: THREE.Plane } | null = null;
    for (const cubelet of cube.initials.values()) {
      if (!cube.instancedRenderer.getCubeletRenderMatrix(cubelet.initial, matrix)) continue;
      sphere.center.setFromMatrixPosition(matrix).applyMatrix4(cube.matrix);
      if (!this.ray.intersectSphere(sphere, point)) continue;
      const distance = this.ray.origin.distanceToSquared(point);
      if (distance >= nearest) continue;
      normal.subVectors(point, sphere.center).normalize();
      nearest = distance;
      hit = this.hitFromNormal(cubelet.index, normal);
    }
    return hit;
  }

  /** Inspect every exposed seam before taking the lock. A blocked stroke
   * must not force-finish a snap or turn into a sticker tap. */
  private canStartLayer(next: CubeGroup, distance: number, layers?: number[]): boolean {
    const { cube } = next;
    const renderer = cube.instancedRenderer;
    if (!renderer.turnResponse) return true;
    const frozen = this.frozen;
    const held = frozen?.group;
    const pose = frozen?.pose ?? 0;
    const turns = nearestTurns(pose);
    const target = turns * Math.PI / 2;
    const action = frozen && turns ? new TwistAction(frozen.sign, turns < 0, Math.abs(turns)) : null;

    // Parallel slices have no crossing. Re-grabbing the same layer resumes
    // it; a neighbour can start immediately as the first one seats.
    if (frozen && held?.axis === next.axis) {
      if (held === next && !!frozen.layers === !!layers) return true;
      if (this.lock || (action && this.allowLayerTurn?.(action.value) === false)) return false;
      this.frozen = undefined;
      releaseGrip(frozen.groups, target, this.instantTurns && !this.holdPartial, pose, frozen.layers);
      if (action) {
        cube.record(action);
        for (const cb of this.userTwist) cb(action);
      }
      return true;
    }

    // The cube lock permits several parallel snaps, all on one axis.
    const axis = held?.axis ?? Object.keys(cube.table.groups)
      .find(k => k !== next.axis && cube.table.groups[k].some(g => g.isSettling));
    if (!axis) return true;
    const previous = cube.table.groups[axis].filter(g => g === held || g.isSettling);
    const band = turnBand(next, layers);
    const paths: Crossing[] = [];
    const seen = new Set<readonly number[]>();
    for (const group of previous) {
      const wide = group === held ? frozen?.layers : group.settlingBand;
      if (wide && seen.has(wide)) continue;
      if (wide) seen.add(wide);
      const offset = group === held ? pose - target : group.settlingOffset;
      const cut = crossing(turnBand(group, wide), band, offset, distance);
      // Check the release sample, then carry the actual visible error
      // including any lag behind a fast finger.
      const error = group.angle - (group === held ? target : group.targetAngle!);
      paths.push({ ...cut, error });
    }
    const plan = contactPlan(paths, !!held);
    if (!plan.allowed || this.lock) {
      if (frozen) {
        const push = Math.min(1, Math.abs(distance) / (.025 + .16 * plan.load));
        for (const g of frozen.groups) g.angle = pose - (pose - target) * push * .06;
      }
      return false;
    }
    if (action && this.allowLayerTurn?.(action.value) === false) return false;
    const interrupted = renderer.cornerCut;
    interrupted?.dispose();
    // Commit A first. A released turn was already recorded on pointer-up.
    for (const group of previous) if (group !== held) group.finish();
    if (frozen) {
      this.frozen = undefined;
      for (const g of frozen.groups) {
        g.angle = target;
        g.drop();
      }
      if (action) {
        cube.record(action);
        for (const cb of this.userTwist) cb(action);
      }
    }
    if ((!this.instantTurns || this.holdPartial) && (interrupted || paths.some(c => Math.abs(c.error) > 1e-5))) {
      renderer.cornerCut = new CornerCut(axis, next, band, plan, !!held, interrupted);
    }
    return true;
  }

  handleMove(): void {
    if (this.disable) {
      return;
    }
    // orbit 模式 (拖空白 = 切视角):已经进入 orbit 后,每次 move 算 delta 喂回外层
    if (this.orbiting) {
      const dx = this.move.x - this.orbitLastX;
      const dy = this.move.y - this.orbitLastY;
      this.orbitLastX = this.move.x;
      this.orbitLastY = this.move.y;
      if (dx !== 0 || dy !== 0) this.onOrbit?.(dx, dy);
      return;
    }
    if (this.dragging) {
      const dx = this.move.x - this.down.x;
      const dy = this.move.y - this.down.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      // An ordinary tap keeps its original dead zone. Once inspecting a
      // held layer, a few degrees must already move the next strip, even
      // on a high-order puzzle whose full reverse clearance can be smaller
      // than the usual drag threshold.
      const cube = this.world.cube as CubeGroup['cube'];
      const precise = this.holder.index >= 0 && !this.paintMode && !this.turnsLocked
        && cube.instancedRenderer?.turnResponse && ((this.holdPartial && (this.frozen || this.dragShift))
          || (cube.busy && Object.values(cube.table.groups).some(axis => axis.some(g => g.isSettling))));
      if (Math.min(this.world.width, this.world.height) / d > (precise ? 384 : 128)) {
        return;
      }
      // 拖空白 + orbit 模式 → 切到 orbit 分支,不走整体转。
      // paintMode 下任何拖拽(含贴纸上)都走 orbit,绝不拧层(单击没位移 → 不进这里 → handleUp 派 taps 涂色)。
      // turnsLocked(手拧关)同样把贴纸拖当 orbit,且无视 dragEmpty —— 'rotate' 的整体转
      // 会记 x/y/z 进 move list,锁着时同样不该产生。
      if ((this.turnsLocked || this.paintMode || this.holder.index === -1)
        && (this.turnsLocked || this.dragEmpty === 'orbit' || this.dragEmpty === 'view')) {
        this.dragging = false;
        this.orbiting = true;
        this.orbitLastX = this.down.x;
        this.orbitLastY = this.down.y;
        const ox = this.move.x - this.orbitLastX;
        const oy = this.move.y - this.orbitLastY;
        this.orbitLastX = this.move.x;
        this.orbitLastY = this.move.y;
        if (ox !== 0 || oy !== 0) this.onOrbit?.(ox, oy);
        return;
      }
      this.dragging = false;
      this.rotating = true;
      // A held layer can be continued once the new drag direction is known.
      // A timeline preview always belongs to playback instead.
      if (this.holder.index === -1 || this.releasePlaybackFrame) this.clearFrozen();
      if (this.holder.index === -1) {
        if (dx * dx > dy * dy) {
          this.axis = "y";
        } else {
          const half = this.world.width / 2;
          const edge = Cubelet.SIZE * 1.5 * this.sizeScale;
          const lf = new THREE.Vector3(-edge, 0, edge);
          lf.applyMatrix4(this.world.scene.matrix).project(this.world.camera);
          const lx = Math.round(lf.x * half + half);

          const rf = new THREE.Vector3(edge, 0, edge);
          rf.applyMatrix4(this.world.scene.matrix).project(this.world.camera);
          const rx = Math.round(rf.x * half + half);
          if (lf.z < rf.z) {
            if (this.down.x < lx) {
              this.axis = "z'";
            } else {
              this.axis = "x";
            }
          } else {
            if (this.down.x < rx) {
              this.axis = "x";
            } else {
              this.axis = "z";
            }
          }
        }
        this.group = null;
        const contingle: Set<number> = new Set();
        for (const group of (this.world.cube as import('./cube').default).table.groups[this.axis[0]]) {
          let success = group.drag();
          let guard = 8;
          while (!success && guard-- > 0) {
            tweener.finish();
            success = group.drag();
          }
          if (!success) console.warn('[sim] controller whole-cube drag: lock never cleared');
          contingle.add(group.angle);
        }
        if (contingle.size == 1) {
          for (const value of contingle.values()) {
            this.contingle = value;
            break;
          }
        } else {
          this.contingle = 0;
        }
      } else {
        const start = this.intersect(this.down, this.holder.plane);
        const end = this.intersect(this.move, this.holder.plane);
        if (!start || !end) {
          // A fast swipe can put the current ray parallel to the held face plane.
          // Cancel this gesture so pointer-up cannot reinterpret it as a sticker tap.
          this.rotating = false;
          this.dragging = false;
          this.holder.index = -1;
          return;
        }
        this.vector.subVectors(end, start);
        let x = this.vector.x;
        let y = this.vector.y;
        let z = this.vector.z;
        const max = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
        if (!Number.isFinite(max) || max === 0) {
          this.rotating = false;
          this.dragging = false;
          this.holder.index = -1;
          return;
        }
        x = Math.abs(x) === max ? x : 0;
        y = Math.abs(y) === max ? y : 0;
        z = Math.abs(z) === max ? z : 0;
        this.vector.set(x, y, z);
        this.holder.vector.copy(this.vector.multiply(this.vector).normalize());

        this.group = this.match();
        if (!this.group) {
          this.rotating = false;
          return;
        }
        this.vector.crossVectors(this.holder.vector, this.holder.plane.normal);
        this.holder.vector.multiplyScalar(this.vector.x + this.vector.y + this.vector.z);
        const distance = (end.sub(start).dot(this.holder.vector) / Cubelet.SIZE) * Math.PI * this.sensitivity;
        const wide = this.downAlt && !this.group.outerLayer
          ? CubeGroup.wideFromClick(this.group.axis, this.group.layer, this.world.cube.order) : undefined;
        if (!this.canStartLayer(this.group, distance, wide?.layers)) {
          this.cutPending = true;
          this.group = null;
          this.dragging = true;
          this.rotating = false;
          return;
        }
        this.cutPending = false;
        // A second stroke of the held layer continues from its visible
        // offset. Calling drag() on that live hold would drop it at zero.
        const resume = this.group === this.frozen?.group && this.group.isDragging
          && !!this.frozen.layers === !!wide;
        if (resume) this.frozen = undefined;
        else if (this.frozen) this.clearFrozen();
        let success = resume || this.group.drag();
        let guard = 8;
        while (!success && guard-- > 0) {
          tweener.finish();
          success = this.group.drag();
        }
        if (!success) console.warn('[sim] controller layer drag: lock never cleared');
        // 默认单层切片;Alt 修饰键按下 → 走 wide (深度 = 宽度)
        this.wideExtras = [];
        this.wideSign = "";
        if (wide) {
          this.wideSign = wide.sign;
          for (const l of wide.layers) {
            if (l === this.group.layer) continue;
            const g = (this.world.cube as import('./cube').default).table.groups[this.group.axis][l];
            let s = resume || g.drag();
            let guardW = 8;
            while (!s && guardW-- > 0) {
              tweener.finish();
              s = g.drag();
            }
            if (!s) console.warn('[sim] controller wide-extra drag: lock never cleared');
            this.wideExtras.push(g);
          }
        }
        // drag() finishes a previously committed turn, leaving its visual
        // remainder on the group for update() to ease out. Only an uncommitted
        // half turn contributes an offset to the new gesture.
        this.contingle = resume ? this.group.angle : 0;
      }
    }
    if (this.rotating) {
      if (this.group) {
        const start = this.intersect(this.down, this.holder.plane);
        const end = this.intersect(this.move, this.holder.plane);
        if (!start || !end) return;
        this.vector.subVectors(end, start).multiply(this.holder.vector);
        const vector = CubeGroup.AXIS_VECTOR[this.group.axis];
        let angle =
          ((-(this.vector.x + this.vector.y + this.vector.z) * (vector.x + vector.y + vector.z)) / Cubelet.SIZE) *
          Math.PI *
          this.sensitivity;
        if (Number.isFinite(angle)) {
          const { response, inspecting } = this;
          if (response) {
            const cut = this.group.cube.instancedRenderer.cornerCut;
            const cutLoad = cut?.next === this.group ? cut.loadFor(angle + this.contingle) : 0;
            if (cutLoad === null) {
              // Back out to zero without launching a flick through a jam.
              this.handBlocked = true;
              this.handResponse = undefined;
              this.sampleAngle = this.angle = this.velocity = this.rest = 0;
              this.sampleAt = Date.now();
              return;
            }
            // The corner unloads after the first part of the stroke.
            angle /= 1 + .55 * cutLoad * Math.exp(-Math.abs(angle) * 3);
            // Sample finger speed before the magnet bends the visible path.
            // Otherwise crossing a pole could manufacture a second flick.
            const now = Date.now();
            const elapsed = Math.max(4, now - this.sampleAt);
            const advance = angle - this.sampleAngle;
            // A small tremor must not undo the pull of a seated magnet.
            this.rest *= Math.exp(-Math.abs(advance) / (.09 * response.step));
            const velocity = advance * 1000 / elapsed;
            const weight = elapsed > 75 || velocity * this.velocity < 0 ? 1 : 1 - Math.exp(-elapsed / 24);
            this.velocity += weight * (velocity - this.velocity);
            this.sampleAngle = angle;
            this.sampleAt = now;
            // An offset neighbour unseats the starting magnets. The next
            // pole can still pull normally once the shoulder has passed.
            const bearing = cutLoad > 0 && Math.abs(angle + this.contingle) < response.step / 2;
            if (!bearing && (!inspecting || !this.dragShift)) angle = response.drag(angle, this.contingle, inspecting, this.rest);
            this.handResponse = bearing || (inspecting && this.dragShift) ? undefined : response;
          } else this.sampleAngle = angle;
          const blocked = this.allowLayerTurn?.(new TwistAction(this.wideSign || this.group.name, angle + this.contingle < 0).value) === false;
          if (blocked) this.handResponse = undefined;
          this.handBlocked = blocked;
          this.angle = blocked ? Math.max(-Math.PI / 6, Math.min(Math.PI / 6, angle)) : angle;
        }
      } else {
        const dx = this.move.x - this.down.x;
        const dy = this.move.y - this.down.y;
        switch (this.axis) {
          case "y":
            this.angle = (-dx / Cubelet.SIZE) * Math.PI * this.sensitivity;
            break;
          case "x":
            this.angle = (-dy / Cubelet.SIZE) * Math.PI * this.sensitivity;
            break;
          case "z":
            this.angle = (dy / Cubelet.SIZE) * Math.PI * this.sensitivity;
            break;
          case "z'":
            this.angle = (-dy / Cubelet.SIZE) * Math.PI * this.sensitivity;
            break;
          default:
            this.angle = 0;
            break;
        }
      }
    }
  }

  handleUp(cancelled = false): void {
    if (this.cutPending) {
      if (this.frozen) for (const g of this.frozen.groups) g.angle = this.frozen.pose;
      this.cutPending = this.dragging = false;
      this.holder.index = -1;
      return;
    }
    // 手拧锁:单击(dragging 无位移)本会派 taps 转层 —— 吞掉。paintMode 不受影响
    // (它靠 taps 涂色),两者不同时开。
    if (this.dragging && (cancelled || (this.turnsLocked && !this.paintMode))) {
      this.group = null;
      this.wideExtras = [];
      this.wideSign = "";
      this.holder.index = -1;
      this.dragging = false;
      this.rotating = false;
      this.orbiting = false;
      return;
    }
    if (this.dragging) {
      let face: FACE | null = null;
      switch (this.holder.plane) {
        case this.planes[0]:
          face = FACE.R;
          break;
        case this.planes[1]:
          face = FACE.U;
          break;
        case this.planes[2]:
          face = FACE.F;
          break;
        case this.planes[3]:
          face = FACE.L;
          break;
        case this.planes[4]:
          face = FACE.D;
          break;
        case this.planes[5]:
          face = FACE.B;
          break;
      }
      for (const tap of this.taps) {
        tap(this.holder.index, face, { shift: this.downShift, button: this.downButton, alt: this.downAlt });
      }
    }
    if (this.rotating) {
      if (!Number.isFinite(this.angle)) this.angle = 0;
      if (!Number.isFinite(this.contingle)) this.contingle = 0;
      const response = this.response;
      const inspecting = this.inspecting && this.group;
      const groups = this.group ? [this.group, ...this.wideExtras] : [];
      const wide = groups.length > 1 ? groups.map(g => g.layer).sort((a, b) => a - b) : undefined;
      // Decide on release. Shift and the hold setting can change while
      // stationary, and a zero target must release the lock like any other.
      const raw = this.sampleAngle + this.contingle;
      const captured = this.handBlocked ? 0 : inspecting ? this.partialTarget(raw, response) : undefined;
      if (!cancelled && inspecting && captured == null && this.group && !this.lock) {
        for (const g of groups) g.angle = raw;
        this.frozen = { group: this.group, groups, layers: wide, sign: this.wideSign || this.group.name, pose: raw };
        this.group = null;
        this.wideExtras = [];
        this.wideSign = "";
        this.holder.index = -1;
        this.dragging = false;
        this.rotating = false;
        this.orbiting = false;
        this.world.dirty = true;
        return;
      }
      let angle = this.angle;
      if (!cancelled && !this.lock) {
        if (captured != null) {
          angle = captured;
        } else if (response) {
          const velocity = this.velocity * Math.exp(-(Date.now() - this.sampleAt) / 42);
          angle = response.release(angle + this.contingle, velocity);
        } else {
          if (Math.abs(angle) < Math.PI / 4) {
            const speed = (Math.abs(angle) / (Date.now() - this.tick)) * 1000;
            if (speed > .2) angle = Math.sign(angle) * Math.PI / 2;
          }
          angle += this.contingle;
        }
      } else {
        angle = 0;
      }
      if (this.group) {
        const sign = this.wideSign || this.group.name;
        const turns = Math.round(angle / (Math.PI / 2));
        const action = angle === 0 ? null : new TwistAction(sign, turns < 0, Math.abs(turns));
        const allowed = !action || this.allowLayerTurn?.(action.value || new TwistAction(sign, angle < 0).value) !== false;
        const targetAngle = allowed ? angle : 0;
        const released = this.contingle + this.angle;
        releaseGrip(groups, targetAngle, this.instantTurns, released, wide);
        if (!allowed) this.onBlockedLayerTurn?.(sign);
        if (action && allowed) {
          (this.world.cube as import('./cube').default).record(action);
          for (const cb of this.userTwist) cb(action);
        }
      } else {
        const groups = (this.world.cube as import('./cube').default).table.groups[this.axis[0]];
        for (const group of groups) {
          group.twist(angle, this.instantTurns);
        }
        if (angle != 0) {
          let times = Math.round(angle / (Math.PI / 2));
          const reverse = times < 0;
          times = Math.abs(times);
          const action = new TwistAction(this.axis, reverse, times);
          (this.world.cube as import('./cube').default).record(action);
          for (const cb of this.userTwist) cb(action);
        }
      }
    }
    this.group = null;
    this.wideExtras = [];
    this.wideSign = "";
    this.holder.index = -1;
    this.dragging = false;
    this.rotating = false;
    this.orbiting = false;
    this.world.dirty = true;
  }

  tick: number = new Date().getTime();
  hover = -1;
  touch = (action: TouchAction): boolean => {
    if (
      (action.type === "touchstart" ||
        action.type === "mousedown" ||
        action.type === "mousemove" ||
        action.type === "touchmove") &&
      (!Number.isFinite(action.x) || !Number.isFinite(action.y))
    ) {
      return false;
    }
    switch (action.type) {
      case "touchstart":
      case "mousedown":
        this.down.x = action.x;
        this.down.y = action.y;
        this.downShift = action.shift;
        this.downButton = action.button;
        this.downAlt = action.alt;
        this.tick = new Date().getTime();
        this.handleDown();
        break;
      case "mousemove":
      case "touchmove":
        this.dragShift = action.shift;
        this.move.x = action.x;
        this.move.y = action.y;
        this.handleMove();
        break;
      case "touchend":
      case "mouseup": {
        this.dragShift = action.shift;
        // A quick flick can arrive entirely in the release. Let handleMove
        // apply the usual drag threshold to a pending press on the puzzle.
        const pending = this.dragging && this.holder.index >= 0 && !this.paintMode && !this.turnsLocked;
        if ((pending || (this.rotating && this.group)) && !this.orbiting
          && Number.isFinite(action.x) && Number.isFinite(action.y)
          && (pending || this.move.x !== action.x || this.move.y !== action.y)) {
          this.move.set(action.x, action.y);
          this.handleMove();
        }
        this.handleUp();
        break;
      }
      case "touchcancel":
      case "mouseout":
        this.handleUp(true);
        break;
      default:
        return false;
    }
    return true;
  };
}
