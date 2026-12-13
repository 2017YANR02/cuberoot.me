/**
 * /sim 手部 MediaPipe Hands 风格 21 关键点骨架叠加层。
 * 画风对齐 mediapipe.solutions.drawing_styles 官方默认(BGR→RGB 换算):
 * 掌部 6 点(腕 + 拇指 CMC + 四指 MCP)红、拇指桃、食指紫、中指黄、无名指绿、
 * 小指蓝;掌部连线灰且比指骨线粗(thickness 3 vs 2),关键点带白描边(×1.2)。
 *
 * 每条掌骨和指骨均以绑定长度连接。四指以固定掌骨基底和绑定骨长随当前蒙皮拟合。
 * 可见皮肤先写入左右手各自的模板值，骨架仅在同一只手的轮廓内显影。
 */
import * as THREE from "three";
import { bindFingerSkeleton } from "./handSkeletonFit";
import { bindSkeletonEnvelope } from "./handSkeletonEnvelope";
import { SIZE } from "../define";
import { HAND_SCALE, WRIST_LOCAL, type HandModel, type FingerJoints, type FingerName } from "./handModel";

const U = (SIZE / 64) * HAND_SCALE;

/** mediapipe drawing_styles 默认色(源码 BGR 常量转 RGB)。 */
const COLORS = {
  palm: 0xff3030,   // _RED:掌部关键点
  thumb: 0xffe5b4,  // _PEACH
  index: 0x804080,  // _PURPLE
  middle: 0xffcc00, // _YELLOW
  ring: 0x30ff30,   // _GREEN
  pinky: 0x1565c0,  // _BLUE
  line: 0x808080,   // _GRAY:掌部连线
  border: 0xe0e0e0, // WHITE_COLOR:点白描边
} as const;
type SkeletonColor = keyof typeof COLORS;
export type SkeletonMatKey = SkeletonColor | 'mask';

/** 参照原版像素比例(点半径 5px ≈ 指宽 1/3)折算到手模单位。 */
const DOT_R = 3.8 * U;
const BORDER_SCALE = 1.22;
const FINGER_LINE_R = 1.2 * U;
const PALM_LINE_R = 1.7 * U;
/** 线 < 白边 < 点(depthTest 关掉后靠 renderOrder 定谁盖谁,同 mediapipe 画序)。 */
const ORDER_LINE = 8;
const ORDER_BORDER = 9;
const ORDER_DOT = 10;

const noRaycast = (): void => { /* 与手网格一致:不可拾取 */ };

/** 材质透明常开(手部淡入淡出直接驱动 opacity;深度关闭的叠加层留在透明
 *  通道里才能稳定按 renderOrder 排最后)。toneMapped 关掉保色值精确。 */
export function makeHandSkeletonMats(side: 1 | -1 = 1): Record<SkeletonMatKey, THREE.MeshBasicMaterial> {
  const out = {} as Record<SkeletonMatKey, THREE.MeshBasicMaterial>;
  const stencilRef = side === 1 ? 1 : 2;
  out.mask = new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, transparent: true,
    stencilWrite: true, stencilRef, stencilZPass: THREE.ReplaceStencilOp,
  });
  for (const key of Object.keys(COLORS) as SkeletonColor[]) {
    out[key] = new THREE.MeshBasicMaterial({
      color: COLORS[key],
      stencilWrite: true, stencilRef, stencilFunc: THREE.EqualStencilFunc,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    });
  }
  return out;
}

// 共享单位几何:球 scale=半径;柱经 rotateZ 后沿 x、高 1,scale=(长,半径,半径)。
const unitSphere = new THREE.SphereGeometry(1, 12, 8);
const unitBone = new THREE.CylinderGeometry(1, 1, 1, 10, 8).rotateZ(-Math.PI / 2);

function makeMesh(geo: THREE.BufferGeometry, mat: THREE.Material, order: number): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = order;
  m.raycast = noRaycast;
  return m;
}

function addDot(parent: THREE.Object3D, pos: THREE.Vector3, mat: THREE.Material, borderMat: THREE.Material, meshes: THREE.Mesh[]) {
  const border = makeMesh(unitSphere, borderMat, ORDER_BORDER);
  border.scale.setScalar(DOT_R * BORDER_SCALE);
  border.position.copy(pos);
  const dot = makeMesh(unitSphere, mat, ORDER_DOT);
  dot.scale.setScalar(DOT_R);
  dot.position.copy(pos);
  parent.add(border, dot);
  meshes.push(border, dot);
  return [border, dot];
}

const alongX = new THREE.Vector3(1, 0, 0);
const linkDirection = new THREE.Vector3();

function placeLink(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, radius: number): void {
  linkDirection.subVectors(b, a);
  const length = linkDirection.length();
  mesh.scale.set(length, radius, radius);
  mesh.position.addVectors(a, b).multiplyScalar(.5);
  if (length > 0) mesh.quaternion.setFromUnitVectors(alongX, linkDirection.divideScalar(length));
}

// MANO's synthetic tip marks the outer skin. The visible bone ends inside the pad.
export function skeletonTipOffset(finger: FingerJoints): THREE.Vector3 {
  const end = finger.tipOffset?.clone() ?? new THREE.Vector3(finger.segLens[2], 0, 0);
  return end.setLength(Math.max(0, end.length() - DOT_R * BORDER_SCALE));
}

export function addHandSkeleton(model: HandModel, mats: Record<SkeletonMatKey, THREE.MeshBasicMaterial>): void {
  const { group, fingers, meshes } = model;
  // A second draw of the same deformed surface tests against the already drawn
  // cube, other hand and body. It also works when the one-piece skin is visible.
  const skin = model.meshes[0] as THREE.SkinnedMesh;
  const mask = skin.clone(false);
  // Subdivision leaves the contact mesh (and its clone) with a zero draw
  // range. Write the stencil on the actual curved surface. A second draw
  // of the coarse triangles would fail the depth test between vertices.
  const display = skin.children.find(child => child instanceof THREE.SkinnedMesh);
  if (display) {
    display.onBeforeRender = (_renderer, _scene, _camera, _geometry, material) => {
      material.stencilWrite = mats.mask.visible;
      material.stencilRef = mats.mask.stencilRef;
      material.stencilZPass = THREE.ReplaceStencilOp;
    };
  }
  mask.material = mats.mask;
  mask.raycast = noRaycast;
  mask.renderOrder = ORDER_LINE - 1;
  mask.layers.enable(1);
  skin.parent!.add(mask);

  const graphics: Parameters<typeof bindSkeletonEnvelope>[1] = [];
  const origin = new THREE.Vector3();
  function marker(parent: THREE.Object3D, pos: THREE.Vector3, mat: THREE.Material, fitSurface = false) {
    const pair = addDot(parent, pos, mat, mats.border, meshes);
    graphics.push({ mesh: pair[0], dot: pair[1], radius: DOT_R * BORDER_SCALE, dotRatio: 1 / BORDER_SCALE, fitSurface });
    return pair;
  }
  function addSegment(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, mat: THREE.Material, radius: number) {
    const line = makeMesh(unitBone, mat, ORDER_LINE);
    placeLink(line, from, to, radius);
    parent.add(line);
    meshes.push(line);
    graphics.push({ mesh: line, radius });
    return line;
  }
  const rest = model.bindSurface
    ? new THREE.BufferAttribute(model.bindSurface, 3)
    : skin.geometry.getAttribute('position').clone() as THREE.BufferAttribute;
  const palmCenters: THREE.Vector3[] = [];
  const updates: (() => void)[] = [];
  const toHand = new THREE.Matrix4(), skinToHand = new THREE.Matrix4(), local = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = a.clone();
  for (const name of Object.keys(fingers) as FingerName[]) {
    const f = fingers[name], end = skeletonTipOffset(f);
    addSegment(group, WRIST_LOCAL, (f.meta ?? f.root).position, mats.line, PALM_LINE_R);
    const palm = f.meta && addSegment(f.meta, origin, f.root.position, mats.line, PALM_LINE_R);
    const bones = [f.root, f.mid, f.tip];
    const offsets = [f.mid.position, f.tip.position, end];
    const segments = bones.map((joint, i) => ({
      joint,
      line: addSegment(joint, origin, offsets[i], mats[name], FINGER_LINE_R),
      dots: marker(joint, origin, i === 0 ? mats.palm : mats[name], name === 'index' || name === 'middle' || (name === 'pinky' && i === 1)),
    }));
    const tipDots = marker(f.tip, end, mats[name]);
    if (!palm || !f.meta) continue;
    const meta = f.meta, center = new THREE.Vector3();
    palmCenters.push(center);
    const points = [meta.position.clone(), a.clone(), a.clone(), a.clone(), a.clone()];
    const fit = bindFingerSkeleton(skin, rest, f, [PALM_LINE_R, FINGER_LINE_R, FINGER_LINE_R, FINGER_LINE_R],
      name === 'index' || name === 'middle' ? DOT_R * BORDER_SCALE : 0);
    updates.push(() => {
      bones.forEach((joint, i) => points[i + 1].setFromMatrixPosition(joint.matrixWorld).applyMatrix4(toHand));
      points[4].copy(end).applyMatrix4(f.tip.matrixWorld).applyMatrix4(toHand);
      if (envelope) fit(points, skinToHand, envelope, name === 'middle' && model.preserveMiddleHinge,
        name === 'index' && model.preserveIndexShaft);
      center.copy(points[0]).lerp(points[1], .65);
      local.copy(meta.matrixWorld).invert().multiply(group.matrixWorld);
      placeLink(palm, origin, a.copy(points[1]).applyMatrix4(local), PALM_LINE_R);
      for (let i = 0; i < segments.length; i++) {
        const { joint, line, dots } = segments[i];
        local.copy(joint.matrixWorld).invert().multiply(group.matrixWorld);
        a.copy(points[i + 1]).applyMatrix4(local);
        b.copy(points[i + 2]).applyMatrix4(local);
        placeLink(line, a, b, FINGER_LINE_R);
        for (const dot of dots) dot.position.copy(a);
        if (joint === f.tip) for (const dot of tipDots) dot.position.copy(b);
      }
    });
  }
  // Cross the metacarpals below the web spaces. A direct line between MCPs
  // can traverse the air between two individually flexed fingers.
  const links = palmCenters.slice(1).map(() => addSegment(group, origin, origin, mats.line, PALM_LINE_R));
  marker(group, WRIST_LOCAL, mats.palm);
  let envelope: ReturnType<typeof bindSkeletonEnvelope> | undefined;
  model.updatePalmLinks = (prepare = false) => {
    group.updateWorldMatrix(true, false);
    group.updateMatrixWorld(true);
    toHand.copy(group.matrixWorld).invert();
    skinToHand.multiplyMatrices(toHand, skin.matrixWorld);
    if (prepare || mats.line.visible) {
      envelope ??= bindSkeletonEnvelope(skin, graphics);
      envelope.updateSkin(skinToHand);
    }
    for (const update of updates) update();
    links.forEach((mesh, i) => placeLink(mesh, palmCenters[i], palmCenters[i + 1], PALM_LINE_R));
    envelope?.fitRadii(toHand);
  };
  model.updatePalmLinks(mats.line.visible);
}
