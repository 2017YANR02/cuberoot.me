// Ported from huazhechen/cuber (MIT) — src/cuber/cube.ts
// 高阶优化:cubelets/initials 改 Map<positionIdx, Cubelet>(原 sparse Array 在 N>~100 时浪费),
// 构造从 O(N³) 全量循环改为 O(N²) 表面枚举。
import { GroupTable } from "./group";
import Cubelet from "./cubelet";
import { FACE } from "@cuberoot/puzzle-render-core/engine/define";
import * as THREE from "three";
import Twister, { TwistAction } from "./twister";
import History from "./history";
import tweener from "@cuberoot/puzzle-render-core/engine/tweener";
import InstancedRenderer from "./instanced";
import { FM_REGULAR, type StickeringMaskFn } from "./stickering";
import { engineHomeSid } from './netIndex';
import type { PictureFace } from './pictureCube';

const ONE = new THREE.Vector3(1, 1, 1);
const HALF = 32; // Cubelet.SIZE / 2

interface CubeOptions {
  useStackKernel?: boolean;
}

export default class Cube extends THREE.Group {
  public dirty = true;
  public locks: Map<string, Set<number>>;
  /** 当前位置 → cubelet at that position(随旋转更新) */
  public cubelets: Map<number, Cubelet> = new Map();
  /** 原始位置 → cubelet originally created there(永不变,用于 stick 寻址 + 渲染身份) */
  public initials: Map<number, Cubelet> = new Map();
  public table: GroupTable;
  public order: number;
  /** Mirror Cube (Bump Cube): order-3 logic with non-uniform cuboid geometry. The
   *  logical layer stays uniform; only InstancedRenderer renders non-uniform. */
  public readonly isMirror: boolean;
  /** Ordinary NxN turns with a complete, face-colored sphere for each cubie. */
  public readonly isSphere: boolean;
  public callbacks: (() => void)[] = [];
  public history: History;
  public twister: Twister;
  public instancedRenderer: InstancedRenderer;
  /** 顶面 U 中心 logo mesh(仅奇数阶;偶数阶 / 无 logo 时 visible=false 或不建)。 */
  private logoMesh: THREE.Mesh | null = null;
  /** logo 所贴的 U 面正中心块的 initial 索引(随转动跟随这块实体)。 */
  private logoInitialIdx = -1;
  /** logo 贴片相对该中心块本地坐标系的偏移(U 面 +HALF、抬 lift、绕 x -90° 朝上)。 */
  private logoLocalMat = new THREE.Matrix4();
  /** 防 z-fight 的抬升量(立体贴片 4 / 平贴片 1)。updateLogoTransform 每帧叠到块的实际半高上。 */
  private logoLift = 1;
  private _logoCubieMat = new THREE.Matrix4();
  private _logoPos = new THREE.Vector3();
  private _logoQuat = new THREE.Quaternion();
  private _logoScl = new THREE.Vector3();
  private _logoRT = new THREE.Matrix4();

  constructor(order: number, shape: boolean | 'sphere' = false, options: CubeOptions = {}) {
    super();
    this.twister = new Twister(this, options.useStackKernel);
    const t0 = performance.now();
    this.order = order;
    this.isMirror = shape === true;
    this.isSphere = shape === 'sphere';
    this.scale.set(3 / order, 3 / order, 3 / order);
    // surfacePositions inline,直接展开循环避免 closure / generator 开销
    // N≥50 用 Cubelet.createLite (跳过 THREE.Object3D ctor 重活,~600ms 节省)
    const N = order;
    const N2 = N * N;
    const cubeletsMap = this.cubelets;
    const initialsMap = this.initials;
    const useLite = N >= 50;
    const make = useLite
      ? (idx: number) => Cubelet.createLite(order, idx)
      : (idx: number) => new Cubelet(order, idx);
    // U/D faces: full y=0, y=N-1 slabs
    for (let z = 0; z < N; z++) {
      const zN2 = z * N2;
      for (let x = 0; x < N; x++) {
        let positionIdx = x + zN2;
        let cubelet = make(positionIdx);
        cubeletsMap.set(positionIdx, cubelet);
        initialsMap.set(positionIdx, cubelet);
        positionIdx = x + (N - 1) * N + zN2;
        cubelet = make(positionIdx);
        cubeletsMap.set(positionIdx, cubelet);
        initialsMap.set(positionIdx, cubelet);
      }
    }
    // L/R faces: x=0, x=N-1 (skip y=0 / y=N-1)
    for (let z = 0; z < N; z++) {
      const zN2 = z * N2;
      for (let y = 1; y < N - 1; y++) {
        const yN = y * N;
        let positionIdx = yN + zN2;
        let cubelet = make(positionIdx);
        cubeletsMap.set(positionIdx, cubelet);
        initialsMap.set(positionIdx, cubelet);
        positionIdx = (N - 1) + yN + zN2;
        cubelet = make(positionIdx);
        cubeletsMap.set(positionIdx, cubelet);
        initialsMap.set(positionIdx, cubelet);
      }
    }
    // F/B faces: z=0, z=N-1 (skip all 4 edge bands)
    const lastZN2 = (N - 1) * N2;
    for (let y = 1; y < N - 1; y++) {
      const yN = y * N;
      for (let x = 1; x < N - 1; x++) {
        let positionIdx = x + yN;
        let cubelet = make(positionIdx);
        cubeletsMap.set(positionIdx, cubelet);
        initialsMap.set(positionIdx, cubelet);
        positionIdx = x + yN + lastZN2;
        cubelet = make(positionIdx);
        cubeletsMap.set(positionIdx, cubelet);
        initialsMap.set(positionIdx, cubelet);
      }
    }
    // Odd-order mirror cube only: the engine omits interior cubies, but the mirror needs
    // the dead-center cubie to fill the central cavity that an inner-layer (E/M/S) turn
    // exposes. An even order has no inner layer and no dead-center cubie — nothing to fill.
    // A normal cube hides that cavity behind a CubeGroup panel (see group.ts); the mirror
    // drops the panel and lets this real cubie fill it through the shared mirrorMat path,
    // so the fill is non-uniform + core-pivoted like every other piece. It stays static
    // (d-check leaves exist=false → GroupTable skips it), which is what we want: a box at
    // the core, axis-aligned, never poking out.
    if (this.isMirror && N % 2 === 1) {
      const c = (N - 1) / 2;
      const centerIdx = c + c * N + c * N2;
      const center = make(centerIdx);
      cubeletsMap.set(centerIdx, center);
      initialsMap.set(centerIdx, center);
    }
    const t1 = performance.now();
    this.locks = new Map();
    this.locks.set("x", new Set());
    this.locks.set("y", new Set());
    this.locks.set("z", new Set());
    this.locks.set("a", new Set());
    this.history = new History();
    this.table = new GroupTable(this);
    this.matrixAutoUpdate = false;
    this.updateMatrix();
    const t2 = performance.now();
    this.instancedRenderer = new InstancedRenderer(this);
    if (this.isMirror) this.instancedRenderer.enableMirror();
    const t3 = performance.now();
    this.add(this.instancedRenderer);
    if (order >= 50) {
      console.log(`[Cube ctor N=${order}] cubelets=${(t1 - t0).toFixed(0)}ms groupTable=${(t2 - t1).toFixed(0)}ms instancedRenderer=${(t3 - t2).toFixed(0)}ms total=${(t3 - t0).toFixed(0)}ms`);
    }
  }

  callback(): void {
    for (const lock of this.locks.values()) {
      if (lock.size > 0) {
        return;
      }
    }
    for (const cb of this.callbacks) {
      cb();
    }
  }

  /** 顶面 U 中心 logo。texture=null 或偶数阶(无正中心块)→ 隐藏;否则贴在 U 面正中心块上。
   *  贴片牢牢跟随它所在的实体中心块:整方旋转、转层动画里该块的自旋都跟手(每帧由
   *  updateLogoTransform 用块的实时渲染矩阵复合定位)。 */
  setLogo(texture: THREE.Texture | null, tint = 0xffffff): void {
    const odd = this.order % 2 === 1;
    if (!texture || !odd || this.isSphere) {
      if (this.logoMesh) this.logoMesh.visible = false;
      return;
    }
    if (!this.logoMesh) {
      const geo = new THREE.PlaneGeometry(48, 48);
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 2;                        // 画在贴片之后,贴片上方
      mesh.matrixAutoUpdate = false;               // matrix 由 updateLogoTransform 每帧驱动
      this.add(mesh);
      this.logoMesh = mesh;
    }
    // logo 贴的是 U 面正中心块(x=z=中,y=order-1)。记下它的 initial 索引,以及贴片在该块
    // 本地坐标系里的偏移:U 面在 +HALF,再抬 lift 防 z-fight(立体贴片厚 → 顶面更高,抬 4;
    // 平贴片抬 1,见反馈 #59),绕 x 转 -90° 让平面朝上(+y)。
    const N = this.order;
    const c = (N - 1) / 2;
    this.logoInitialIdx = c + (N - 1) * N + c * N * N;
    this.logoLift = this.instancedRenderer.thickness ? 4 : 1;
    this.logoLocalMat.compose(
      this._logoPos.set(0, HALF + this.logoLift, 0),
      this._logoQuat.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      ONE,
    );
    const mat = this.logoMesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(tint);
    if (mat.map !== texture) { mat.map = texture; mat.needsUpdate = true; }
    this.logoMesh.visible = true;
    this.updateLogoTransform();
    this.dirty = true;
  }

  /** 把 U 面中心 logo 贴片对齐到它所贴的实体中心块的当前渲染矩阵(含转层动画的瞬时旋转 +
   *  整方旋转后的新朝向)。SimPage 每帧渲染前调;非奇数阶 / 无 logo 时空操作。 */
  updateLogoTransform(): void {
    const mesh = this.logoMesh;
    if (!mesh || !mesh.visible) return;
    const m = this.instancedRenderer.getCubeletRenderMatrix(this.logoInitialIdx, this._logoCubieMat);
    if (!m) return;
    // 丢弃块矩阵里的缩放(镜面块非均匀缩放会拉歪 logo plane),只取位置 + 朝向 —— 但顶面
    // 高度必须用块的实际 y 向缩放:镜面 U 中心块矮于标准块,顶面在 HALF·scaleY 处而非 HALF,
    // 否则 logo 悬空在标准块高度上。普通方 scaleY=1 → 退化回 HALF + lift,行为不变。
    m.decompose(this._logoPos, this._logoQuat, this._logoScl);
    this.logoLocalMat.elements[13] = HALF * Math.abs(this._logoScl.y)
      + (this.instancedRenderer.centerCapOffset ?? this.logoLift);
    this._logoRT.compose(this._logoPos, this._logoQuat, ONE);
    mesh.matrix.multiplyMatrices(this._logoRT, this.logoLocalMat);
    mesh.matrixWorldNeedsUpdate = true;
  }

  /** True while any layer is mid-twist (a lock is held). Cleared on drop().
   *  Playback uses this to serialize moves — a new turn waits until the current
   *  one fully finishes, including same-axis / same-face turns that lock() would
   *  otherwise let run in parallel (or that group.twist would cancel+restart). */
  get busy(): boolean {
    for (const lock of this.locks.values()) {
      if (lock.size > 0) return true;
    }
    return false;
  }

  lock(axis: string, layer: number): boolean {
    if (this.locks.get("a")?.has(1)) {
      return false;
    }
    const tmp = this.locks.get(axis);
    if (tmp == undefined) {
      return false;
    }
    for (const lock of this.locks.values()) {
      if (lock != tmp && lock.size > 0) {
        return false;
      }
    }
    tmp.add(layer);
    return true;
  }

  unlock(axis: string, layer: number): void {
    const tmp = this.locks.get(axis);
    tmp?.delete(layer);
  }

  record(action: TwistAction): void {
    this.history.record(action);
  }

  get complete(): boolean {
    const complete = [FACE.U, FACE.D, FACE.L, FACE.R, FACE.F, FACE.B].every((face) => {
      const group = this.table.face(String(FACE[face as 0 | 1 | 2 | 3 | 4 | 5]));
      if (!group) {
        throw Error();
      }
      const first = this.cubelets.get(group.indices[0]);
      if (!first) return true;  // shouldn't happen for face groups
      const color = first.getFace(face as FACE);
      if (this.arrow) {
        const q1 = first.rotation;
        return group.indices.every((idx) => {
          const c = this.cubelets.get(idx);
          if (!c) return true;
          const q2 = c.rotation;
          return color == c.getFace(face as FACE) && (q1.x - q2.x) ** 2 + (q1.y - q2.y) ** 2 + (q1.z - q2.z) ** 2 < 0.1;
        });
      } else {
        return group.indices.every((idx) => {
          const c = this.cubelets.get(idx);
          if (!c) return true;
          return color == c.getFace(face as FACE);
        });
      }
    });
    return complete;
  }

  index(value: number): number {
    return this.initials.get(value)?.index ?? value;
  }

  public _arrow = false;
  set arrow(value: boolean) {
    if (this.isSphere) value = false;
    this._arrow = value;
    this.instancedRenderer.arrow = value;
  }

  get arrow(): boolean {
    return this._arrow;
  }

  /** 释放 GPU 资源 + 清自己内部引用,防 world.cubes[] 切阶累积导致 OOM。
   * 调用后 cube 不可再用 — 调用方应同时从 scene + cubes[] 摘除。 */
  dispose(): void {
    // Stop only this cube's queued work before clearing group.cube or GPU
    // resources. Global finish() would execute callbacks and affect live peers.
    this.twister.dispose();
    for (const axis of ['x', 'y', 'z']) {
      for (const group of this.table.groups[axis] ?? []) {
        group.cancel();
        group.cubelets.length = 0;
      }
    }
    this.instancedRenderer.dispose();
    this.cubelets.clear();
    this.initials.clear();
    this.locks.clear();
    this.callbacks.length = 0;
    // 断 group ↔ cube 循环引用 (groups[axis][layer].cube 指回来) + 释放各 group 惰性扇形横截面几何
    for (const axis of ['x', 'y', 'z']) {
      const arr = this.table.groups[axis];
      if (arr) for (const g of arr) { g.disposeFan(); (g as unknown as { cube: Cube | null }).cube = null; }
    }
  }

  reset(skipRebuild = false): void {
    tweener.finish();
    this.resetPieces(skipRebuild);
  }

  /** Restore the solved pose after the caller releases this cube's active slices. */
  resetPieces(skipRebuild = false): void {
    // 每个 cubelet 复位:旋转归零、index 设回 initial、矩阵刷新。
    // 然后重建 cubelets map(key 应为 cubelet.index, 复位后等于 initial)。
    this.cubelets.clear();
    for (const cubelet of this.initials.values()) {
      cubelet.setRotationFromEuler(new THREE.Euler(0, 0, 0));
      cubelet.index = cubelet.initial;
      cubelet.updateMatrix();
      this.cubelets.set(cubelet.index, cubelet);
    }
    // setup 内调时传 true:末尾自己 rebuildAll,这里跳一次省 ~50ms@N=75。
    if (!skipRebuild) this.instancedRenderer.rebuildAll();
  }

  stick(index: number, face: number, value: string): void {
    const cubelet = this.initials.get(index);
    if (!cubelet) {
      throw Error("invalid cubelet index: " + index);
    }
    cubelet.stick(face, value);
    this.instancedRenderer.applyStick(cubelet.initial, face, value);
    this.dirty = true;
  }

  strip(strip: { [face: string]: number[] | undefined }): void {
    for (const face of [FACE.L, FACE.R, FACE.D, FACE.U, FACE.B, FACE.F]) {
      const key = String(FACE[face as 0 | 1 | 2 | 3 | 4 | 5]);
      const group = this.table.face(key);
      if (!group) {
        throw Error();
      }
      for (const idx of group.indices) {
        this.initials.get(idx)?.stick(face as FACE, "");
      }
      const indexes = strip[key];
      if (indexes == undefined) {
        continue;
      }
      for (const idx of indexes) {
        const cubelet = this.initials.get(idx);
        if (!cubelet) {
          throw Error("invalid cubelet index: " + idx);
        }
        cubelet.stick(face as FACE, "remove");
      }
    }
    this.dirty = true;
  }

  /** 展开面序上的每一格走一遍:块序 U R F D L B,块内 row-major。`visit` 收到该格
   *  所在的 cubelet(可能不存在 → undefined)和这一格朝的世界面。序列化和阶段遮罩
   *  必须逐格对齐,所以只留这一份遍历。 */
  private walkFacelets(visit: (cubelet: Cubelet | undefined, face: FACE) => void): void {
    const N = this.order;
    const at = (x: number, y: number, z: number) => this.cubelets.get(z * N * N + y * N + x);
    let x, y, z;

    y = N - 1;
    for (z = 0; z < N; z++) for (x = 0; x < N; x++) visit(at(x, y, z), FACE.U);

    x = N - 1;
    for (y = N - 1; y >= 0; y--) for (z = N - 1; z >= 0; z--) visit(at(x, y, z), FACE.R);

    z = N - 1;
    for (y = N - 1; y >= 0; y--) for (x = 0; x < N; x++) visit(at(x, y, z), FACE.F);

    y = 0;
    for (z = N - 1; z >= 0; z--) for (x = 0; x < N; x++) visit(at(x, y, z), FACE.D);

    x = 0;
    for (y = N - 1; y >= 0; y--) for (z = 0; z < N; z++) visit(at(x, y, z), FACE.L);

    z = 0;
    for (y = N - 1; y >= 0; y--) for (x = N - 1; x >= 0; x--) visit(at(x, y, z), FACE.B);
  }

  serialize(): string {
    const result: string[] = [];
    this.walkFacelets((cubelet, face) => result.push(cubelet?.getColor(face) ?? "?"));
    return result.join("");
  }

  /** A physical sticker's settled slot and face in puzzle coordinates, independent of the view. */
  getStickerPlacement(homeIndex: number, homeFace: FACE): { positionIndex: number; face: FACE } | null {
    const cubelet = this.initials.get(homeIndex);
    if (this.busy || !cubelet?.initialColors[homeFace]) return null;
    for (const face of [FACE.L, FACE.R, FACE.D, FACE.U, FACE.B, FACE.F]) {
      if (cubelet.getFace(face) === homeFace) return { positionIndex: cubelet.index, face };
    }
    return null;
  }

  /** Flat-net picture fragments in the same URFDLB order as serialize(). Each id is
   * the HOME image tile carried by that physical sticker; rotation keeps artwork
   * upright relative to the piece after face turns. */
  serializePictureFacelets(): Array<{ face: PictureFace; index: number; rotation: 0 | 90 | 180 | 270 }> {
    const result: Array<{ face: PictureFace; index: number; rotation: 0 | 90 | 180 | 270 }> = [];
    const rightFor = (face: FACE): THREE.Vector3 => {
      switch (face) {
        case FACE.B: return new THREE.Vector3(-1, 0, 0);
        case FACE.R: return new THREE.Vector3(0, 0, -1);
        case FACE.L: return new THREE.Vector3(0, 0, 1);
        default: return new THREE.Vector3(1, 0, 0);
      }
    };
    const upFor = (face: FACE): THREE.Vector3 => {
      switch (face) {
        case FACE.U: return new THREE.Vector3(0, 0, -1);
        case FACE.D: return new THREE.Vector3(0, 0, 1);
        default: return new THREE.Vector3(0, 1, 0);
      }
    };
    this.walkFacelets((cubelet, worldFace) => {
      if (!cubelet) {
        result.push({ face: 'U', index: 0, rotation: 0 });
        return;
      }
      const homeFace = cubelet.getFace(worldFace);
      const sid = engineHomeSid(cubelet.initial, homeFace, this.order);
      const transformedRight = rightFor(homeFace).applyQuaternion(cubelet.quaternion);
      const displayRight = rightFor(worldFace);
      const displayUp = upFor(worldFace);
      const x = Math.round(transformedRight.dot(displayRight));
      const y = Math.round(transformedRight.dot(displayUp));
      const rotation: 0 | 90 | 180 | 270 = x > 0 ? 0 : x < 0 ? 180 : y > 0 ? 270 : 90;
      result.push({ face: sid[0] as PictureFace, index: Number(sid.slice(1)), rotation });
    });
    return result;
  }

  /**
   * 每一格的阶段遮罩码,下标与 serialize() 逐格对应。
   *
   * 遮罩定义在 SOLVED 帧的 (cubelet 身份, 该块自己的面) 上 —— 与 3D 渲染器
   * (InstancedRenderer.setStickering)问的是同一对键,所以打乱后标注跟着块走,
   * 两张图不会各标各的。
   */
  serializeStickering(maskFn: StickeringMaskFn): Uint8Array {
    const codes = new Uint8Array(6 * this.order * this.order);
    let i = 0;
    this.walkFacelets((cubelet, face) => {
      codes[i++] = cubelet ? maskFn(cubelet.initial, cubelet.getFace(face)) : FM_REGULAR;
    });
    return codes;
  }
}
