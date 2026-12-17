/**
 * /sim 手部程序化皮肤贴图烘焙 — albedo / bump / roughness 三张图,运行时
 * canvas 生成零下载。做法:UV 空间光栅化 GLB 网格三角形,逐像素重心插值出
 * **手系 3D 位置 + 法线**,在 3D 域求值程序化特征 —— 值噪声在 3D 连续,
 * 对碎片化 UV 岛(实测单指末节横跨半张图)天然无缝;岛外空隙 BFS 泛洪外扩,
 * mipmap 缩级不吃黑边。左右手 UV 布局不一致(实测 max diff 0.042),两手各烘。
 *
 * 特征清单:
 *  - albedo:连续肤色、指节和掌纹明暗；
 *  - bump:毛孔、指背细纹、掌侧屈痕；近景的细沟和隆起由 handDetail 按实际皮肤伸缩调节；
 *  - roughness:直接画物理值(材质 roughness=1 不再乘系数),皮肤 ~0.54。
 *  掌背明暗仍走顶点色(低频,与贴图相乘复合,见 handModelGltf
 *  bakeVertexTint),贴图只管中高频。
 *
 * 指甲不画进贴图:立体甲片(handModelGltf 蒙皮薄壳)是唯一指甲 —— 画甲与
 * 甲片曾叠成「一指三甲」(2026-07-08 用户抓的),贴图侧整体移除。
 *
 * 契约:必须在 adaptGltfHand 之后、模型入场景 / 摆 home 姿态之前调用
 * (group 无父级 = matrixWorld 即手系;骨骼在绑定姿态,关节世界位可信)。
 */
import * as THREE from "three";
import { SIZE } from "../define";
import { HAND_DIGITS, HAND_SCALE, WRIST_LOCAL, type HandModel } from "./handModel";
import { JOINT_CHAINS } from "./handModelGltf";

const U = (SIZE / 64) * HAND_SCALE;

// ---------- 确定性值噪声(imul 哈希,无随机状态 —— 跨运行可复现,测试锁死) ----------

function hash3(x: number, y: number, z: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise3(x: number, y: number, z: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
  const fx = x - x0, fy = y - y0, fz = z - z0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
  const c00 = hash3(x0, y0, z0) + (hash3(x0 + 1, y0, z0) - hash3(x0, y0, z0)) * sx;
  const c10 = hash3(x0, y0 + 1, z0) + (hash3(x0 + 1, y0 + 1, z0) - hash3(x0, y0 + 1, z0)) * sx;
  const c01 = hash3(x0, y0, z0 + 1) + (hash3(x0 + 1, y0, z0 + 1) - hash3(x0, y0, z0 + 1)) * sx;
  const c11 = hash3(x0, y0 + 1, z0 + 1) + (hash3(x0 + 1, y0 + 1, z0 + 1) - hash3(x0, y0 + 1, z0 + 1)) * sx;
  return (c00 + (c10 - c00) * sy) * (1 - sz) + (c01 + (c11 - c01) * sy) * sz;
}

/** 双倍频值噪声,均值 ~0.5。f = 基频(1/世界单位)。 */
function fbm2(x: number, y: number, z: number, f: number): number {
  return vnoise3(x * f, y * f, z * f) * 0.65 +
    vnoise3(x * f * 2.13 + 17.7, y * f * 2.13 + 9.1, z * f * 2.13 + 31.4) * 0.35;
}

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/** 手、融合前臂、全身皮肤共用。颜色为 sRGB，bump/roughness 为线性数据。
 * 细颗粒负责微表面，低频只轻微改变肤色，避免远看像泥斑。返回 pores 供皱纹使用。 */
function sampleSkinSurface(x: number, y: number, z: number, acc: Float32Array): number {
  const pores = fbm2(x, y, z, 1 / (.94 * U));
  const mottle = fbm2(x, y, z, 1 / (11 * U)) - .5;
  const tone = vnoise3(x / (5 * U) + 71.3, y / (5 * U) + 13.9, z / (5 * U) + 47.1) - .5;
  const grain = pores - .5;
  const value = 1 + mottle * .068 + grain * .048;
  acc[0] = .86 * value * (1 + tone * .014);
  acc[1] = .692 * value * (1 - mottle * .012);
  acc[2] = .596 * value * (1 - tone * .024);
  acc[3] = .5 + grain * .23 - .11 * clamp01((-grain - .12) * 5);
  acc[4] = .535 + grain * .085 + mottle * .062;
  return pores;
}

// ---------- 特征定义(烘焙前从骨骼/蒙皮一次性推导) ----------

/** Each field uses an orthonormal basis in the unposed hand. The thumb has
 * its own opposition plane. A global palm/back normal swaps its creases. */
export interface WrinkleJoint {
  px: number; py: number; pz: number;
  axis: THREE.Vector3;
  across: THREE.Vector3;
  dorsal: THREE.Vector3;
  kind: 'knuckle' | 'middle' | 'distal' | 'palm';
  width: number;
  radius: number;
  seed: number;
  reach2: number;
}

// Broad depression, narrow trough and raised lip. Colour survives minification
// even when a grazing highlight can no longer resolve the height gradient.
function fold(acc: Float32Array, offset: number, width: number, weight: number): void {
  const d = offset / width;
  if (Math.abs(d) > 3.8 || weight < .005) return;
  const valley = weight * (.72 * Math.exp(-d * d) + .28 * Math.exp(-.21 * d * d));
  const lip = weight * Math.exp(-1.3 * (d - 1.55) ** 2);
  const shade = 1 - .145 * valley + .03 * lip;
  acc[0] *= shade;
  acc[1] *= shade;
  acc[2] *= shade;
  acc[3] += .09 * lip - .29 * valley;
  acc[4] += .075 * valley - .026 * lip;
}

/** Skin detail in bind coordinates, shared by the animated hands and body. */
export function applyWrinkles(
  wrinkles: WrinkleJoint[], hx: number, hy: number, hz: number,
  nz: number, pores: number, acc: Float32Array,
): void {
  for (const wj of wrinkles) {
    const dwx = hx - wj.px, dwy = hy - wj.py, dwz = hz - wj.pz;
    const d2 = dwx * dwx + dwy * dwy + dwz * dwz;
    if (d2 > wj.reach2) continue;
    const { axis, across, dorsal, width, radius, kind, seed } = wj;
    const s = dwx * axis.x + dwy * axis.y + dwz * axis.z;
    const t = (dwx * across.x + dwy * across.y + dwz * across.z) / radius;
    if (Math.abs(s) > 2.6 * width || Math.abs(t) > 1.35) continue;
    const variation = vnoise3(hx / (4 * U), hy / (4 * U), hz / (4 * U)) - .5;
    const jitter = (variation * 1.65 + (pores - .5) * .65) * U;
    if (kind === 'palm') {
      // s runs wrist → knuckles, t runs little finger → thumb.
      const u = s / width;
      const palm = .55 * clamp01(nz * 1.7) * clamp01((1 - Math.abs(t)) * 5)
        * clamp01((1 - Math.abs(u)) * 5);
      if (palm > 0) {
        const x = s + jitter;
        fold(acc, x - width * (.56 - .10 * t - .28 * t * t), .85 * U, palm * clamp01(.78 - t));
        fold(acc, x - width * (.03 + .21 * t + .19 * t * t), .68 * U, palm * clamp01(.86 + t));
        fold(acc, (t - .11 - .78 * (u + .22) ** 2) * radius + jitter, .9 * U, .78 * palm * clamp01((.45-u)*3));
        fold(acc, x - width * (.13 + .26 * t), .46 * U, .36 * palm * clamp01(.9 + t));
      }
      continue;
    }
    const h = (dwx * dorsal.x + dwy * dorsal.y + dwz * dorsal.z) / radius;
    const edge = clamp01((1.28 - Math.abs(t)) * 3.5) * clamp01((1.8 - Math.abs(h)) * 3);
    if (!edge) continue;
    const zone = edge * Math.exp(-.76 * (s / width) ** 2);
    // Preserve the skin hue across joints. The curved surface and roughness
    // carry the broad highlight, the individual folds carry the shadows.
    acc[4] -= zone * .024;
    const back = edge * clamp01(.32 + h * 1.35);
    const pad = .29 * edge * clamp01(.12 - h * 1.35);
    const arc = width * (.25 * t * t + seed * .16 * t);
    const x = s + jitter;
    if (back > 0) {
      const weight = .25 * back * (kind === 'knuckle' ? .48 : kind === 'middle' ? .94 : .77)
        * (.88 + variation * .5);
      fold(acc, x - arc + .18 * width, .66 * U, weight);
      fold(acc, x + arc - .34 * width, .56 * U, weight * (.78 - .16 * t));
      fold(acc, x - 1.5 * arc + .72 * width, .47 * U, weight * clamp01(.58 + seed * t));
      fold(acc, x + arc - .88 * width, .41 * U, weight * clamp01(.47 - seed * t));
      fold(acc, x - width * (.09 + .45 * t), .36 * U, weight * .36);
    }
    if (pad > 0) {
      const crease = x - arc * 1.25;
      if (kind === 'middle') {
        fold(acc, crease + .29 * width, .79 * U, pad * 1.12);
        fold(acc, crease - .32 * width, .61 * U, pad * .8);
      } else {
        fold(acc, crease - (kind === 'knuckle' ? width : 0), .75 * U, pad);
      }
    }
  }
}

export interface HandMapsData {
  size: number;
  albedo: Uint8ClampedArray<ArrayBuffer>; // RGBA(sRGB)
  bump: Uint8ClampedArray<ArrayBuffer>;   // R height
  rough: Uint8ClampedArray<ArrayBuffer>;  // RGBA 灰度(物理值)
  /** 光栅化直接覆盖的像素占比(外扩前)—— 测试判据。 */
  coverage: number;
}

function dominantBone({ skinIndex, skinWeight }: THREE.BufferGeometry['attributes'], i: number) {
  let best = 0;
  let weight = skinWeight.getX(i);
  for (let k = 1; k < 4; k++) {
    const w = skinWeight.getComponent(i, k);
    if (w > weight) { best = k; weight = w; }
  }
  return skinIndex.getComponent(i, best);
}

function fingerPadFrame(base: THREE.Vector3, p3: THREE.Vector3, p4: THREE.Vector3, back: THREE.Vector3, radius: number) {
  const along = p4.clone().sub(p3);
  const length = along.length();
  along.normalize();
  const across = new THREE.Vector3().crossVectors(along, back).normalize();
  const normal = new THREE.Vector3().crossVectors(along, across);
  const shaft = p3.clone().sub(base);
  const span = shaft.length();
  shaft.normalize();
  const lateral = new THREE.Vector3().crossVectors(shaft, back).normalize();
  const inside = new THREE.Vector3().crossVectors(shaft, lateral);
  return { p3, radius, along, length, across, normal, shaft, span, lateral, inside };
}
export type FingerPadFrame = ReturnType<typeof fingerPadFrame>;

function writePalm(point: THREE.Vector3, nz: number, flow: THREE.BufferAttribute, k: number, mm: number, side: number) {
  const { smoothstep } = THREE.MathUtils;
  const x = (point.x - WRIST_LOCAL.x) / mm, z = (point.z - WRIST_LOCAL.z) / mm;
  const palm = smoothstep(nz, -.34, .54) * smoothstep(z, -4, 5)
    * smoothstep(x, 1, 17) * (1 - smoothstep(x, 92, 104));
  flow.setXYZW(k, x, (point.y - WRIST_LOCAL.y) / mm * side, 0, palm);
}

function writeFinger(frame: FingerPadFrame, point: THREE.Vector3, pad: THREE.BufferAttribute,
  flow: THREE.BufferAttribute, k: number, mm: number, id: number) {
  const { smoothstep, lerp } = THREE.MathUtils;
  const { p3, radius, along, length, across, normal, shaft, span, lateral, inside } = frame;
  point.sub(p3);
  const u = point.dot(shaft);
  const distal = smoothstep(u / length, -.28, .11);
  const x = lerp(u, point.dot(along), distal);
  const y = lerp(point.dot(lateral), point.dot(across), distal);
  const facing = lerp(point.dot(inside), point.dot(normal), distal) / radius;
  const skin = smoothstep(facing, -.19, .57);
  const fingerWeight = smoothstep((u + span) / mm, -3, 10);
  const tip = smoothstep(x / length, .04, .31);
  pad.setXYZW(k, (x - .66*length) / mm, y / mm, skin * tip, id);
  flow.setZ(k, skin * fingerWeight * (1 - tip));
  flow.setW(k, flow.getW(k) * (1 - fingerWeight));
}

// A different topology cannot borrow MANO vertex IDs. Evaluate the same fields
// on the fitted bind surface, before live skinning. Only wrist/digit bones
// own hand detail, so adjacent sleeve, face and torso vertices stay untagged.
export function projectHandRelief(model: HandModel, geo: THREE.BufferGeometry, toFrame: THREE.Matrix4,
  digitByBone: ReadonlyMap<number, number>, rest: THREE.BufferAttribute, pad: THREE.BufferAttribute,
  flow: THREE.BufferAttribute) {
  const { position, normal } = geo.attributes;
  const mm = model.unitScale / 1000;
  const point = new THREE.Vector3(), outward = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const digit = digitByBone.get(dominantBone(geo.attributes, i));
    if (digit === undefined) continue;
    point.fromBufferAttribute(position, i).applyMatrix4(toFrame);
    outward.fromBufferAttribute(normal, i).transformDirection(toFrame);
    // The shader selects R then L with +1/-1. Pattern seeds use model.side (R = -1).
    rest.setXYZW(i, point.x, point.y, point.z, -model.side);
    writePalm(point, outward.z, flow, i, mm, model.side);
    const frame = model.fingerPadFrames?.[digit];
    if (frame) writeFinger(frame, point, pad, flow, i, mm, (digit + 1) * model.side);
  }
}

/** 皱纹环带列表(bind 手系;契约同 computeHandMaps:group 无父级、骨骼绑定
 *  姿态)。从烘焙核抽出:onepiece 全身烘焙在手入场景之后才跑,届时关节已摆
 *  姿,只能用此处 bind 时缓存的列表(model.bakeWrinkles)。 */
export function buildHandWrinkles(model: HandModel): WrinkleJoint[] {
  const mesh = model.meshes[0] as THREE.SkinnedMesh;
  model.group.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const posA = geo.getAttribute("position");
  const nVert = posA.count;
  const toHand = mesh.matrixWorld;
  const P = new Float32Array(nVert * 3);
  {
    const v = new THREE.Vector3();
    for (let i = 0; i < nVert; i++) {
      v.fromBufferAttribute(posA, i).applyMatrix4(toHand);
      P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
    }
  }
  // Keep the material anchored even while MANO writes pose offsets to position.
  geo.setAttribute('bindHand', new THREE.BufferAttribute(P, 3));
  const boneNames = mesh.skeleton.bones.map((b) => b.name);
  const domBone = new Int32Array(nVert);
  for (let i = 0; i < nVert; i++) domBone[i] = dominantBone(geo.attributes, i);
  const domName = (i: number): string => boneNames[domBone[i]] ?? "";

  const jointPos = (name: string): THREE.Vector3 => {
    const o = model.group.getObjectByName(name);
    if (!o) throw new Error(`hand bake: bone ${name} missing`);
    return o.getWorldPosition(new THREE.Vector3());
  };

  /** 某骨 dominant 顶点到骨段轴的平均径向距离(手指圆柱半径估计)。 */
  const boneRadius = (bone: string, a: THREE.Vector3, b: THREE.Vector3): number => {
    const ax = b.clone().sub(a);
    const len = ax.length();
    ax.normalize();
    let sum = 0, n = 0;
    const v = new THREE.Vector3();
    for (let i = 0; i < nVert; i++) {
      if (domName(i) !== bone) continue;
      v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(a);
      const s = THREE.MathUtils.clamp(v.dot(ax), 0, len);
      sum += Math.sqrt(Math.max(0, v.lengthSq() - s * s));
      n++;
    }
    return n > 0 ? sum / n : 7 * U;
  };

  // Two local frames in millimetres. fingerPad.xy runs along/across the
  // finger, z masks the fingertip, w seeds the pattern. ridgeFlow.xy runs
  // from the wrist towards the fingers and thumb, zw masks the rest of the
  // finger and the palm. Fade each field before its frame becomes invalid.
  const pad = new THREE.BufferAttribute(new Float32Array(nVert * 4), 4);
  const flow = new THREE.BufferAttribute(new Float32Array(nVert * 4), 4);
  const mm = model.unitScale / 1000;
  const point = new THREE.Vector3();
  const normals = geo.getAttribute('normal');
  const outward = new THREE.Vector3();
  const frames: FingerPadFrame[] = [];
  for (let k = 0; k < nVert; k++) {
    point.fromArray(P, k * 3);
    outward.fromBufferAttribute(normals, k).transformDirection(toHand);
    writePalm(point, outward.z, flow, k, mm, model.side);
  }
  const wrinkles: WrinkleJoint[] = [];
  for (const [i, name] of HAND_DIGITS.entries()) {
    const chain = JOINT_CHAINS[name];
    const p1 = jointPos(chain.drive[0]);
    const p2 = jointPos(chain.drive[1]);
    const p3 = jointPos(chain.drive[2]);
    const p4 = jointPos(chain.end);
    const finger = model.fingers[name];
    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(finger.rootBase);
    const addJoint = (p: THREE.Vector3, direction: THREE.Vector3, kind: WrinkleJoint['kind'], radius: number) => {
      const axis = direction.normalize();
      const across = new THREE.Vector3().crossVectors(back, axis).normalize();
      const dorsal = new THREE.Vector3().crossVectors(axis, across);
      const width = radius * (kind === 'knuckle' ? .91 : kind === 'middle' ? .71 : .59);
      wrinkles.push({ px: p.x, py: p.y, pz: p.z, axis, across, dorsal, kind, width, radius,
        seed: Math.sin((i + 1) * 17 + width), reach2: (3 * radius) ** 2 });
    };
    // The thumb's first pivot is inside the thenar eminence.
    if (name !== 'thumb') addJoint(p1, p2.clone().sub(p1), 'knuckle', boneRadius(chain.drive[0], p1, p2));
    addJoint(p2, p3.clone().sub(p1), 'middle', boneRadius(chain.drive[1], p2, p3));
    const radius = boneRadius(chain.drive[2], p3, p4);
    addJoint(p3, p4.clone().sub(p2), 'distal', radius);
    const frame = fingerPadFrame(name === 'thumb' ? p2 : p1, p3, p4, back, radius);
    frames.push(frame);
    for (let k = 0; k < nVert; k++) {
      const bone = domName(k);
      if (bone !== chain.drive[0] && bone !== chain.drive[1] && bone !== chain.drive[2] && bone !== chain.end) continue;
      writeFinger(frame, point.fromArray(P, k * 3), pad, flow, k, mm, (i + 1) * model.side);
    }
  }
  model.fingerPadFrames = frames;

  geo.setAttribute('fingerPad', pad);
  geo.setAttribute('ridgeFlow', flow);

  const row = jointPos(JOINT_CHAINS.index.drive[0]).sub(jointPos(JOINT_CHAINS.pinky.drive[0]));
  const palm = jointPos(JOINT_CHAINS.middle.drive[0]).sub(WRIST_LOCAL);
  const center = WRIST_LOCAL.clone().addScaledVector(palm, .55);
  wrinkles.push({ px: center.x, py: center.y, pz: center.z, kind: 'palm', seed: 0,
    width: palm.length() * .48, radius: row.length() * .63, reach2: palm.lengthSq(),
    axis: palm.normalize(), across: new THREE.Vector3(0, model.side, 0), dorsal: new THREE.Vector3(0, 0, -1) });
  return wrinkles;
}

function writeSkinPixel(albedo: Uint8ClampedArray, bump: Uint8ClampedArray, rough: Uint8ClampedArray,
  mask: Uint8Array, i: number, acc: Float32Array) {
  const o = i * 4;
  albedo[o] = acc[0] * 255; albedo[o + 1] = acc[1] * 255; albedo[o + 2] = acc[2] * 255;
  bump[o] = bump[o + 1] = bump[o + 2] = acc[3] * 255;
  rough[o] = rough[o + 1] = rough[o + 2] = Math.max(.455, acc[4]) * 255;
  albedo[o + 3] = bump[o + 3] = rough[o + 3] = 255;
  mask[i] = 1;
}

/**
 * 纯计算核(Node 可测,不碰 DOM):光栅化 + 逐像素特征求值 + BFS 外扩。
 * yieldEveryTris > 0 时每 N 个三角形让出一次事件循环(浏览器主线程防长任务)。
 */
export async function computeHandMaps(model: HandModel, size: number, yieldEveryTris = 0, signal?: AbortSignal): Promise<HandMapsData> {
  signal?.throwIfAborted();
  const mesh = model.meshes[0] as THREE.SkinnedMesh;
  if (!mesh.isSkinnedMesh) throw new Error("hand bake: meshes[0] is not a skinned mesh");
  model.group.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const posA = geo.getAttribute("position");
  const nrmA = geo.getAttribute("normal");
  const uvA = geo.getAttribute("uv");
  const nVert = posA.count;

  // 顶点 → 手系(mesh 在 inner 对齐变换下,matrixWorld 即手系;同 bakeVertexTint)
  const toHand = mesh.matrixWorld;
  const nrmMat = new THREE.Matrix3().getNormalMatrix(toHand);
  const P = new Float32Array(nVert * 3);
  const NN = new Float32Array(nVert * 3);
  {
    const v = new THREE.Vector3();
    for (let i = 0; i < nVert; i++) {
      v.fromBufferAttribute(posA, i).applyMatrix4(toHand);
      P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
      v.fromBufferAttribute(nrmA as THREE.BufferAttribute, i).applyMatrix3(nrmMat).normalize();
      NN[i * 3] = v.x; NN[i * 3 + 1] = v.y; NN[i * 3 + 2] = v.z;
    }
  }

  // ---- 皱纹环带(bind 手系;同时缓存到 model 供 onepiece 全身烘焙复用 ——
  //      体烘焙发生在手已摆姿入场景之后,届时关节世界位已非 bind,重建不出) ----
  const wrinkles = buildHandWrinkles(model);
  model.bakeWrinkles = wrinkles;

  // ---- 光栅化 ----
  const S = size;
  const albedo = new Uint8ClampedArray(S * S * 4);
  const bump = new Uint8ClampedArray(S * S * 4);
  const rough = new Uint8ClampedArray(S * S * 4);
  const mask = new Uint8Array(S * S);

  const acc = new Float32Array(5);

  const index = geo.getIndex();
  const triCount = (index ? index.count : nVert) / 3;
  const vIdx = (t: number, k: number): number => (index ? index.getX(t * 3 + k) : t * 3 + k);

  for (let t = 0; t < triCount; t++) {
    if (yieldEveryTris > 0 && t > 0 && t % yieldEveryTris === 0) {
      await new Promise((r) => setTimeout(r, 0));
      signal?.throwIfAborted();
    }
    const ia = vIdx(t, 0), ib = vIdx(t, 1), ic = vIdx(t, 2);
    // UV → 像素(GLB 约定 v=0 顶行;CanvasTexture 侧配 flipY=false 对齐)
    const xa = uvA.getX(ia) * S, ya = uvA.getY(ia) * S;
    const xb = uvA.getX(ib) * S, yb = uvA.getY(ib) * S;
    const xc = uvA.getX(ic) * S, yc = uvA.getY(ic) * S;
    const area = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(xa, xb, xc)));
    const x1 = Math.min(S - 1, Math.ceil(Math.max(xa, xb, xc)));
    const y0 = Math.max(0, Math.floor(Math.min(ya, yb, yc)));
    const y1 = Math.min(S - 1, Math.ceil(Math.max(ya, yb, yc)));
    const inv = 1 / area;

    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const cx = px + 0.5, cy = py + 0.5;
        let w0 = ((xb - cx) * (yc - cy) - (xc - cx) * (yb - cy)) * inv;
        let w1 = ((xc - cx) * (ya - cy) - (xa - cx) * (yc - cy)) * inv;
        let w2 = 1 - w0 - w1;
        // 边缘余量:轻微负重心也收(细长三角形像素中心采样漏点,外扩兜底但
        // 岛内缝隙外扩不到,放宽 3% 直接堵上)
        if (w0 < -0.03 || w1 < -0.03 || w2 < -0.03) continue;
        w0 = clamp01(w0); w1 = clamp01(w1); w2 = clamp01(w2);
        const wsum = w0 + w1 + w2;
        w0 /= wsum; w1 /= wsum; w2 /= wsum;

        const hx = P[ia * 3] * w0 + P[ib * 3] * w1 + P[ic * 3] * w2;
        const hy = P[ia * 3 + 1] * w0 + P[ib * 3 + 1] * w1 + P[ic * 3 + 1] * w2;
        const hz = P[ia * 3 + 2] * w0 + P[ib * 3 + 2] * w1 + P[ic * 3 + 2] * w2;
        let nx = NN[ia * 3] * w0 + NN[ib * 3] * w1 + NN[ic * 3] * w2;
        let ny = NN[ia * 3 + 1] * w0 + NN[ib * 3 + 1] * w1 + NN[ic * 3 + 1] * w2;
        let nz = NN[ia * 3 + 2] * w0 + NN[ib * 3 + 2] * w1 + NN[ic * 3 + 2] * w2;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;

        // ===== 逐像素特征求值(全部 3D 域) =====
        const pores = sampleSkinSurface(hx, hy, hz, acc);

        applyWrinkles(wrinkles, hx, hy, hz, nz, pores, acc);

        writeSkinPixel(albedo, bump, rough, mask, py * S + px, acc);
      }
    }
  }

  const coverage = floodFillMaps(S, mask, [albedo, bump, rough]);

  return { size: S, albedo, bump, rough, coverage };
}

/** BFS 泛洪外扩:空像素从最近的已覆盖像素复制(多源 BFS ≈ 最近传播),填满
 *  全图 —— mipmap 任意缩级都采不到黑边。返回外扩前覆盖率。 */
function floodFillMaps(S: number, mask: Uint8Array, arrs: Uint8ClampedArray[]): number {
  let seedCount = 0;
  const queue = new Int32Array(S * S);
  let head = 0, tail = 0;
  for (let i = 0; i < S * S; i++) {
    if (mask[i]) { queue[tail++] = i; seedCount++; }
  }
  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % S, cy = (cur / S) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const qx = cx + dx, qy = cy + dy;
        if (qx < 0 || qx >= S || qy < 0 || qy >= S) continue;
        const ni = qy * S + qx;
        if (mask[ni]) continue;
        mask[ni] = 1;
        const src = cur * 4, dst = ni * 4;
        for (const arr of arrs) {
          for (let k = 0; k < 4; k++) arr[dst + k] = arr[src + k];
        }
        queue[tail++] = ni;
      }
    }
  }
  return seedCount / (S * S);
}

/** 非蒙皮肢体件(前臂)皮肤烘焙纯计算核:同款基础肤色 / 斑驳 / 毛孔公式在
 *  几何局部系求值(无皱纹 / 指甲特征)。几何与手同按 U 建模,噪声频率一致,
 *  腕缝两侧肤质颗粒 / 色斑统计连续。 */
export function computeLimbMaps(geo: THREE.BufferGeometry, size: number): {
  albedo: Uint8ClampedArray<ArrayBuffer>;
  bump: Uint8ClampedArray<ArrayBuffer>;
  rough: Uint8ClampedArray<ArrayBuffer>;
} {
  const posA = geo.getAttribute("position");
  const uvA = geo.getAttribute("uv");
  const S = size;
  const albedo = new Uint8ClampedArray(S * S * 4);
  const bump = new Uint8ClampedArray(S * S * 4);
  const rough = new Uint8ClampedArray(S * S * 4);
  const mask = new Uint8Array(S * S);

  const acc = new Float32Array(5);

  const index = geo.getIndex();
  const triCount = (index ? index.count : posA.count) / 3;
  const vIdx = (t: number, k: number): number => (index ? index.getX(t * 3 + k) : t * 3 + k);

  for (let t = 0; t < triCount; t++) {
    const ia = vIdx(t, 0), ib = vIdx(t, 1), ic = vIdx(t, 2);
    const xa = uvA.getX(ia) * S, ya = uvA.getY(ia) * S;
    const xb = uvA.getX(ib) * S, yb = uvA.getY(ib) * S;
    const xc = uvA.getX(ic) * S, yc = uvA.getY(ic) * S;
    const area = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(xa, xb, xc)));
    const x1 = Math.min(S - 1, Math.ceil(Math.max(xa, xb, xc)));
    const y0 = Math.max(0, Math.floor(Math.min(ya, yb, yc)));
    const y1 = Math.min(S - 1, Math.ceil(Math.max(ya, yb, yc)));
    const inv = 1 / area;

    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const cx = px + 0.5, cy = py + 0.5;
        let w0 = ((xb - cx) * (yc - cy) - (xc - cx) * (yb - cy)) * inv;
        let w1 = ((xc - cx) * (ya - cy) - (xa - cx) * (yc - cy)) * inv;
        let w2 = 1 - w0 - w1;
        if (w0 < -0.03 || w1 < -0.03 || w2 < -0.03) continue;
        w0 = clamp01(w0); w1 = clamp01(w1); w2 = clamp01(w2);
        const wsum = w0 + w1 + w2;
        w0 /= wsum; w1 /= wsum; w2 /= wsum;

        const hx = posA.getX(ia) * w0 + posA.getX(ib) * w1 + posA.getX(ic) * w2;
        const hy = posA.getY(ia) * w0 + posA.getY(ib) * w1 + posA.getY(ic) * w2;
        const hz = posA.getZ(ia) * w0 + posA.getZ(ib) * w1 + posA.getZ(ic) * w2;

        sampleSkinSurface(hx, hy, hz, acc);

        writeSkinPixel(albedo, bump, rough, mask, py * S + px, acc);
      }
    }
  }

  floodFillMaps(S, mask, [albedo, bump, rough]);
  return { albedo, bump, rough };
}

export interface HandBakedMaps {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
}

/** 手与全身共用材质接入，避免开启人物后肤色/颗粒强度突然改变。 */
export function applyBakedSkinMaps(material: THREE.MeshStandardMaterial, maps: HandBakedMaps): void {
  material.color.setRGB(1, 1, 1);
  material.map = maps.albedo;
  material.bumpMap = maps.bump;
  material.bumpScale = 1.12;
  material.roughnessMap = maps.rough;
  material.roughness = 1;
  material.needsUpdate = true;
}

function dataToTexture(arr: Uint8ClampedArray<ArrayBuffer>, size: number, srgb: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("hand bake: 2d context unavailable");
  ctx.putImageData(new ImageData(arr, size, size), 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.anisotropy = 4; // 掠视指侧仍保留细纹；渲染器会钳到设备支持的上限。
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 浏览器包装:计算 → canvas → CanvasTexture(flipY=false 对齐 GLB UV 约定)。 */
export async function bakeHandTextures(model: HandModel, size = 1024, signal?: AbortSignal): Promise<HandBakedMaps> {
  // 实测 1024² 全手 ~0.9s:120 tris/片 ≈ 45ms,让出事件循环不卡长任务。
  const data = await computeHandMaps(model, size, 120, signal);
  signal?.throwIfAborted();
  return { albedo: dataToTexture(data.albedo, size, true), bump: dataToTexture(data.bump, size, false), rough: dataToTexture(data.rough, size, false) };
}

/** 前臂浏览器包装:几何轻(lathe 48 tris)特征轻(无皱纹/甲),同步烘完。 */
export function bakeLimbTextures(geo: THREE.BufferGeometry, size = 512): HandBakedMaps {
  const data = computeLimbMaps(geo, size);
  return { albedo: dataToTexture(data.albedo, size, true), bump: dataToTexture(data.bump, size, false), rough: dataToTexture(data.rough, size, false) };
}

// ---------------------------------------------------------------- onepiece 全身

export interface BodyBakeInput {
  position: Float32Array; // 体空间(米,onepiece 资产原样)
  normal: Float32Array;
  uv: Float32Array;       // box_unwrap 无重叠图集
  index: Uint32Array;
  /** 体空间 → 各侧手系(smplxBody 用 relLive·T_side 预算)。 */
  toFrame: { R: THREE.Matrix4; L: THREE.Matrix4 };
  /** bind 时缓存的皱纹列表(model.bakeWrinkles;手烘焙失败时空数组降级为纯基肤)。 */
  wrinkles: { R: WrinkleJoint[]; L: WrinkleJoint[] };
}

/**
 * onepiece 全身烘焙纯计算核:与手同一套「UV 光栅化 + 3D 手系域特征」。
 * 基肤(毛孔/斑驳)一律在**右手系**求值 —— 单一相似映射下噪声场全网格连续
 * (含左手区),不存在任何拼接线;皱纹特征各在其手系域求值(reach 有限,
 * 远离该手自动归零)。掌纹按各自的手系法线 z 淡出。
 */
export async function computeBodyMaps(input: BodyBakeInput, size: number, yieldEveryTris = 0, signal?: AbortSignal): Promise<HandMapsData> {
  signal?.throwIfAborted();
  const { position, normal, uv, index } = input;
  const nVert = position.length / 3;
  const S = size;

  // 顶点 → 双手系位置/法线(法线用 normalMatrix,允许 toFrame 带均匀缩放)
  const PR = new Float32Array(nVert * 3);
  const NR = new Float32Array(nVert * 3);
  const PL = new Float32Array(nVert * 3);
  const NL = new Float32Array(nVert * 3);
  {
    const v = new THREE.Vector3();
    const nmR = new THREE.Matrix3().getNormalMatrix(input.toFrame.R);
    const nmL = new THREE.Matrix3().getNormalMatrix(input.toFrame.L);
    for (let i = 0; i < nVert; i++) {
      v.set(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]).applyMatrix4(input.toFrame.R);
      PR[i * 3] = v.x; PR[i * 3 + 1] = v.y; PR[i * 3 + 2] = v.z;
      v.set(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]).applyMatrix4(input.toFrame.L);
      PL[i * 3] = v.x; PL[i * 3 + 1] = v.y; PL[i * 3 + 2] = v.z;
      v.set(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]).applyMatrix3(nmR).normalize();
      NR[i * 3] = v.x; NR[i * 3 + 1] = v.y; NR[i * 3 + 2] = v.z;
      v.set(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]).applyMatrix3(nmL).normalize();
      NL[i * 3] = v.x; NL[i * 3 + 1] = v.y; NL[i * 3 + 2] = v.z;
    }
  }

  const albedo = new Uint8ClampedArray(S * S * 4);
  const bump = new Uint8ClampedArray(S * S * 4);
  const rough = new Uint8ClampedArray(S * S * 4);
  const mask = new Uint8Array(S * S);
  const acc = new Float32Array(5);
  const wrR = input.wrinkles.R;
  const wrL = input.wrinkles.L;

  const triCount = index.length / 3;
  const lerp3 = (A: Float32Array, ia: number, ib: number, ic: number, w0: number, w1: number, w2: number, o: number): number =>
    A[ia * 3 + o] * w0 + A[ib * 3 + o] * w1 + A[ic * 3 + o] * w2;

  // Dense character meshes have many subpixel triangles. Yield on elapsed
  // work instead of adding a timer delay to every small triangle batch.
  let sliceStart = performance.now();
  for (let t = 0; t < triCount; t++) {
    if (yieldEveryTris > 0 && t > 0 && t % yieldEveryTris === 0 && performance.now() - sliceStart >= 6) {
      await new Promise((r) => setTimeout(r, 0));
      signal?.throwIfAborted();
      sliceStart = performance.now();
    }
    const ia = index[t * 3], ib = index[t * 3 + 1], ic = index[t * 3 + 2];
    const xa = uv[ia * 2] * S, ya = uv[ia * 2 + 1] * S;
    const xb = uv[ib * 2] * S, yb = uv[ib * 2 + 1] * S;
    const xc = uv[ic * 2] * S, yc = uv[ic * 2 + 1] * S;
    const area = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(xa, xb, xc)));
    const x1 = Math.min(S - 1, Math.ceil(Math.max(xa, xb, xc)));
    const y0 = Math.max(0, Math.floor(Math.min(ya, yb, yc)));
    const y1 = Math.min(S - 1, Math.ceil(Math.max(ya, yb, yc)));
    const inv = 1 / area;

    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const cx = px + 0.5, cy = py + 0.5;
        let w0 = ((xb - cx) * (yc - cy) - (xc - cx) * (yb - cy)) * inv;
        let w1 = ((xc - cx) * (ya - cy) - (xa - cx) * (yc - cy)) * inv;
        let w2 = 1 - w0 - w1;
        if (w0 < -0.03 || w1 < -0.03 || w2 < -0.03) continue;
        w0 = clamp01(w0); w1 = clamp01(w1); w2 = clamp01(w2);
        const wsum = w0 + w1 + w2;
        w0 /= wsum; w1 /= wsum; w2 /= wsum;

        const hx = lerp3(PR, ia, ib, ic, w0, w1, w2, 0);
        const hy = lerp3(PR, ia, ib, ic, w0, w1, w2, 1);
        const hz = lerp3(PR, ia, ib, ic, w0, w1, w2, 2);
        const nzR = lerp3(NR, ia, ib, ic, w0, w1, w2, 2);

        const pores = sampleSkinSurface(hx, hy, hz, acc);

        if (wrR.length > 0) {
          applyWrinkles(wrR, hx, hy, hz, nzR, pores, acc);
        }
        if (wrL.length > 0) {
          const lx = lerp3(PL, ia, ib, ic, w0, w1, w2, 0);
          const ly = lerp3(PL, ia, ib, ic, w0, w1, w2, 1);
          const lz = lerp3(PL, ia, ib, ic, w0, w1, w2, 2);
          const nzL = lerp3(NL, ia, ib, ic, w0, w1, w2, 2);
          applyWrinkles(wrL, lx, ly, lz, nzL, pores, acc);
        }

        writeSkinPixel(albedo, bump, rough, mask, py * S + px, acc);
      }
    }
  }

  const coverage = floodFillMaps(S, mask, [albedo, bump, rough]);
  return { size: S, albedo, bump, rough, coverage };
}

/** onepiece 全身浏览器包装(默认 2048²:体表 ~10× 手表面积,纹素密度略低于
 *  手单烘可接受;每批按实际耗时让出事件循环)。 */
export async function bakeBodyTextures(input: BodyBakeInput, size = 2048, signal?: AbortSignal): Promise<HandBakedMaps> {
  const data = await computeBodyMaps(input, size, 120, signal);
  signal?.throwIfAborted();
  return { albedo: dataToTexture(data.albedo, size, true), bump: dataToTexture(data.bump, size, false), rough: dataToTexture(data.rough, size, false) };
}
