import * as THREE from 'three';
import { createPalmKernels, loadPalmModule } from '@/wasm/half-palm/accelerator';
import type { FingerName, HandModel } from './handModel';
import { createPoseNormalUpdater } from './handModelMano';
import { bindBottomRelaySkin } from './bottomRelaySkin';
import { UlnarPalmSkin } from './ulnarPalmSkin';
import { bindStrokeCrease, type CreaseRegion } from './strokeCrease';
import { IndexSkinFold } from './indexSkinFold';
import { bindFrontIndexPressSkin } from './frontIndexPressSkin';
import { bindFrontIndexClearance } from './frontIndexClearanceSkin';
import { HalfPalmContactTurn } from './halfPalmContactTurn';

type SkinEdge = { a: number; b: number; rest: number; gripRest?: number; share: number };

const strokeFingers = ['index', 'middle', 'ring'] as const;
type StrokeFinger = typeof strokeFingers[number];
export type SkinStroke = Record<StrokeFinger, number> & { middleSlice?: boolean; frontIndexSpan?: boolean; homeFrontKnuckle?: number; frontApproach?: number; upperCornerSeat?: number; upperCornerSpan?: number; upperCornerApproach?: number; preparingRing?: number; pinkyRelay?: boolean; backRingReturn?: number; bottomRelayLoad?: number; bottomRingHold?: number; bottomLayerRadians?: number; backCornerFrame?: boolean; upperIndexWeb?: number; parkedIndexContact?: number; frontIndexPress?: number; frontIndexClearance?: number; frontIndexNailLoad?: number; wideFrontNail?: boolean; frontIndexKnuckleLoad?: number; relayWebRelease?: number; frontMiddleHinge?: number; frontDistalHinge?: number; crease?: CreaseRegion; creaseLoad?: number; frontKnuckleCarry?: number; frontThumbSeated?: boolean; backThumbSeat?: number; upperRelayShape?: number; upperRelayUnload?: number; handoffKnuckles?: number; mixedUpperHandoff?: boolean; homeUpperReturn?: number; homeUpperReturnMs?: number };
const surfaceRegion = { arch: 1, index: 2, middle: 4, ring: 8, middleSlice: 16, upperIndexWeb: 32, ulnar: 64, frontMiddleHinge: 128, relayJoints: 256, firstWeb: 512, bottomRelay: 8192, frontPress: 65536, heldFrontIndex: 32768 } as const;
const creaseBits = { web: 1024, frontWeb: 16384, index: 2048, ring: 4096 } as const;
const edgeLimits = {
  web: { min: .65, max: 1.5, passes: 4, strength: 1, useGrip: false },
  press: { min: .85, max: 1.16, passes: 24, strength: 1.25, useGrip: true },
  grip: { min: .56, max: 1.36, passes: 4, strength: 1, useGrip: true },
};

type KnuckleRing = {
  center: number; neighbors: number[]; blend: number; weight: number;
  restOffset: THREE.Vector3; posedOffset: THREE.Vector3; restEdges: THREE.Vector3[];
};

/** Local contact corrective layered over MANO. A palm adjustment must not
 * propagate learned proximal pose deformations into a stationary fingertip.
 * Preserve its material surface and fade the correction across the proximal
 * skin using the existing skin weights. No bone lengths or weights are edited. */
export class HalfPalmContactSkin {
  readonly turn = new HalfPalmContactTurn();
  private readonly mesh?: THREE.SkinnedMesh;
  private readonly vertices: { index: number; weight: number; finger: FingerName; distal: boolean; target: THREE.Vector3 }[] = [];
  private readonly position?: THREE.BufferAttribute;
  private readonly normal?: THREE.BufferAttribute;
  private readonly savedPosition?: Float32Array;
  private readonly savedNormal?: Float32Array;
  private readonly sourceShape?: Float32Array;
  private readonly updateNormals?: () => void;
  private readonly posedPosition?: THREE.BufferAttribute;
  private readonly posedNormal?: THREE.BufferAttribute;
  private readonly meshInverse = new THREE.Matrix4();
  private readonly tipInverse: Record<FingerName, THREE.Matrix4> = {
    thumb: new THREE.Matrix4(), index: new THREE.Matrix4(), middle: new THREE.Matrix4(),
    ring: new THREE.Matrix4(), pinky: new THREE.Matrix4(),
  };

  private readonly influenceBones: Uint16Array;
  private readonly influenceWeights: Float32Array;
  private readonly boneMatrices: THREE.Matrix4[] = [];

  private readonly current = new THREE.Vector3();
  private readonly skinPosition = new THREE.Vector3();
  private readonly realBones: THREE.Quaternion[] = [];
  private readonly dualBones: THREE.Quaternion[] = [];
  private readonly scaleBones: THREE.Vector3[] = [];
  private kernels?: ReturnType<typeof createPalmKernels>;
  private readonly webEdges: SkinEdge[] = [];
  private readonly middleHingeSkin: { offset: number; bind: THREE.Vector3; bend: number; weight: number }[] = [];
  private readonly frontHingePivot = new THREE.Vector3();
  private readonly frontHingeRotation = new THREE.Quaternion();
  private middleProximalBone = -1;
  private readonly frontMiddleHinge: { offset: number; bend: number; weight: number }[] = [];
  private readonly frontMiddleNormals: number[] = [];
  private middleIntermediateBone = -1;
  private middleDistalBone = -1;
  private readonly returnSkin: { offset: number; influence: number; source: THREE.Vector3; previous: THREE.Vector3; filtered: THREE.Vector3 }[] = [];
  private lastUpperReturnMs?: number;
  private readonly middleShaft: KnuckleRing[] = [];
  private readonly gripDifferentials: { offset: number; neighbors: number[]; weight: number; rest: THREE.Vector3 }[] = [];
  private bottomRelay?: ReturnType<typeof bindBottomRelaySkin>;
  private readonly backRingPalm = new THREE.Quaternion();
  private readonly backRingRoot = new THREE.Quaternion();
  private backRingGrip?: {
    samples: { offset: number; radial: THREE.Vector3; bend: number; weight: number }[];
    palmRest: THREE.Quaternion; rootRest: THREE.Quaternion;
  };
  private readonly creaseRotation = new THREE.Quaternion();
  private middleKnuckleFold?: IndexSkinFold;
  private readonly unloadedKnuckleEdges: SkinEdge[] = [];
  private knuckleEdgesByGripLength: SkinEdge[] = [];
  private readonly middleKnuckleEdges: SkinEdge[] = [];
  private readonly middleRelayEdges: SkinEdge[] = [];
  private readonly relaySpans: SkinEdge[] = [];
  private readonly upperIndexKnuckle: SkinEdge[] = [];
  private readonly strokeCreases: Partial<Record<CreaseRegion, ReturnType<typeof bindStrokeCrease>>> = {};
  private webFold?: IndexSkinFold;
  private readonly welded: number[] = [];
  private readonly firstWebPatch = { positions: [] as number[], normals: [] as number[] };
  private frontNailRootFold?: IndexSkinFold;
  private readonly cornerWeb: { offset: number; neighbors: number[]; weight: number }[] = [];
  private readonly frontNailRootEdges: SkinEdge[] = [];
  private readonly indexShaftSkin: { bone: THREE.Object3D; axis: THREE.Vector3; samples: { offset: number; local: THREE.Vector3; weight: number; wideWeight: number }[] }[] = [];
  private wideIndexFold?: IndexSkinFold;
  private wideIndexMobility?: Float32Array;
  private readonly indexPipSurface: { offset: number; weight: number; neighbors: number[] }[] = [];
  private readonly frontWebNeighbors = new Map<number, number[]>();
  private settleFrontIndex?: ReturnType<typeof bindFrontIndexClearance>;
  private readonly outgoingKnuckleEdges: SkinEdge[] = [];
  private readonly outgoingWebEdges: SkinEdge[] = [];
  private readonly upperIndexShaft: { offset: number; minimum: number; reach: number; web: number; weight: number; facing: number; palmar: number; hinge: number }[] = [];
  // Material cross-sections of the proximal phalanx in the actual starting grip.
  private readonly proximalIndexOffsets: number[] = [];
  private readonly indexShaftSamples: { offset: number; weight: number }[] = [];
  private indexShaftRestSpan = 0;
  private readonly relayShaftLimits: { name: 'index' | 'middle'; fixedKnuckle: boolean; rest: number; response: number;
    samples: { offset: number; weight: number }[]; skin: { offset: number; slide: number }[] }[] = [];
  private readonly shaftSlide: Float32Array;
  private readonly shaftSmoothing: Float32Array;
  private readonly middleDistal = new THREE.Line3();
  private readonly nearestPad = new THREE.Vector3();
  private readonly shaftBase = new THREE.Vector3();
  private readonly shaftHinge = new THREE.Vector3();
  private readonly shaftAxis = new THREE.Vector3();
  private readonly relayWebPivot = new THREE.Vector3();
  private readonly relayWebReach: { offset: number; rest: number }[] = [];
  private readonly relayJointFold?: IndexSkinFold;
  private readonly relayJointEdges: SkinEdge[] = [];
  private readonly relayJointPatch = { positions: [] as number[], normals: [] as number[] };
  private readonly upperIndexEdges: SkinEdge[] = [];
  private readonly upperIndexPatch = { positions: [] as number[], normals: [] as number[] };
  private readonly adjacency: number[][] = [];
  private frontPress?: ReturnType<typeof bindFrontIndexPressSkin>;
  private readonly palmEdges: SkinEdge[] = [];
  private readonly palmStrips: SkinEdge[] = [];
  private readonly archEdges: SkinEdge[] = [];
  private readonly archPatch = { positions: [] as number[], weights: [] as number[], knuckleClearance: [] as number[], normals: [] as number[] };
  private readonly heelSpans: SkinEdge[] = [];
  private readonly palmRays: {
    bone: number; axis: THREE.Vector3; base: THREE.Vector3; length: number;
    skin: { index: number; projection: number; weight: number }[];
  }[] = [];
  private readonly knuckleEdges: Record<StrokeFinger, SkinEdge[]> = { index: [], middle: [], ring: [] };
  private readonly knuckleRings: Record<StrokeFinger, KnuckleRing[]> = { index: [], middle: [], ring: [] };
  private readonly indexSurface: { offset: number; share: number; distalShare: number; blend: number }[] = [];
  private readonly indexBlends = new Map<number, { vertex: number; joint: THREE.Bone; matrix: THREE.Matrix4 }>();
  private readonly gripEdges: Record<StrokeFinger, SkinEdge[]> = { index: [], middle: [], ring: [] };
  private readonly sliceFaces: number[][] = [];
  private readonly adjacentFaces: number[][] = [];
  private sliceTravel?: Float32Array;
  private sliceOriginal?: Float32Array;
  private adjacentBounds?: Float32Array;
  private readonly ulnar?: UlnarPalmSkin;
  private readonly sliceEdges: SkinEdge[] = [];
  private readonly slicePatch = { positions: [] as number[], normals: [] as number[] };
  private readonly relayFold?: IndexSkinFold;
  private readonly indexFold?: IndexSkinFold;
  private readonly indexRollWeights: number[] = [];
  private readonly rollRotation = new THREE.Quaternion();
  private readonly rollAxis = new THREE.Vector3();
  private readonly knucklePatch = {
    index: { positions: [] as number[], normals: [] as number[] },
    middle: { positions: [] as number[], normals: [] as number[] },
    ring: { positions: [] as number[], normals: [] as number[] },
  };
  private readonly webSeams: { copy: number; source: number }[] = [];
  private volumeWeight = 0;
  private webWeight = 0;
  private upWeight = 0;
  private restored = true;
  private active = false;

  constructor(private readonly model: HandModel) {
    const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh | undefined;
    const vertexCount = mesh?.geometry.getAttribute('position').count ?? 0;
    this.shaftSlide = new Float32Array(vertexCount);
    this.shaftSmoothing = new Float32Array(vertexCount);
    this.influenceBones = new Uint16Array(vertexCount * 4);
    this.influenceWeights = new Float32Array(vertexCount * 4);
    if (!mesh) return;
    this.mesh = mesh;
    this.position = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.normal = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    this.savedPosition = new Float32Array(this.position.array.length);
    this.savedNormal = new Float32Array(this.normal.array.length);
    this.sourceShape = new Float32Array(this.position.array.length);

    // Weld the same UV seams as the source, but calculate normals on the
    // final posed surface. Bind-space normals alone are wrong after an inverse
    // skin correction and can make smooth fingers look like angular slabs.
    const posed = new THREE.BufferGeometry();
    this.posedPosition = this.position.clone();
    this.posedNormal = this.normal.clone();
    posed.setAttribute('position', this.posedPosition);
    posed.setAttribute('normal', this.posedNormal);
    posed.setIndex(mesh.geometry.index);
    this.updateNormals = createPoseNormalUpdater(posed);
    const held = new Map<THREE.Object3D, FingerName>();
    for (const [name, finger] of Object.entries(model.fingers))
      finger.tip.traverse(bone => held.set(bone, name as FingerName));
    const indices = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
    for (const _bone of mesh.skeleton.bones) {
      this.boneMatrices.push(new THREE.Matrix4());
      this.realBones.push(new THREE.Quaternion());
      this.dualBones.push(new THREE.Quaternion());
      this.scaleBones.push(new THREE.Vector3());
    }
    // UV seams and neighbouring vertices often have the same influences.
    // Build each packed 3×4 transform once per set of weights and bones.
    const blendKeys = new Map<string, number>();
    const blendVertices: number[] = [], blendOffsets: number[] = [];
    const rigidSkin: boolean[] = [], volumeWeights: number[] = [], webWeights: number[] = [];
    const heldWeights = new Float32Array(this.position.count);
    const middle = model.fingers.middle;
    this.middleProximalBone = mesh.skeleton.bones.findIndex(b => b.name === 'middle-finger-phalanx-proximal');
    this.middleIntermediateBone = mesh.skeleton.bones.findIndex(b => b.name === 'middle-finger-phalanx-intermediate');
    this.middleDistalBone = mesh.skeleton.bones.findIndex(b => b.name === 'middle-finger-phalanx-distal');
    // Position along the terminal phalanx, in units of its bind length.
    // The smooth hinge ends before the pad that drives the second flick.
    const hingeBase = mesh.worldToLocal(middle.tip.getWorldPosition(new THREE.Vector3()));
    const tipOffset = middle.tipOffset?.clone() ?? new THREE.Vector3(middle.segLens[2], 0, 0);
    const distalRay = mesh.worldToLocal(middle.tip.localToWorld(tipOffset)).sub(hingeBase);
    if (distalRay.lengthSq()) distalRay.divideScalar(distalRay.lengthSq());
    const pip = mesh.worldToLocal(middle.mid.getWorldPosition(new THREE.Vector3()));
    this.frontHingePivot.copy(pip);
    const middleAxis = hingeBase.clone().sub(pip);
    if (middleAxis.lengthSq()) middleAxis.divideScalar(middleAxis.lengthSq());
    const middleHinge = new Float32Array(this.position.count);
    const indexIntermediate = new Float32Array(this.position.count);
    const knuckles = { index: new Float32Array(this.position.count), middle: new Float32Array(this.position.count), ring: new Float32Array(this.position.count) };
    for (let index = 0; index < this.position.count; index++) {
      const key = [0, 1, 2, 3].map(k => indices.getComponent(index, k) + '/' + weights.getComponent(index, k)).join(',');
      let blend = blendKeys.get(key);
      if (blend === undefined) {
        blend = blendVertices.length;
        blendKeys.set(key, blend);
        blendVertices.push(index);
      }
      blendOffsets.push(blend * 12);
      let weight = 0, indexTipWeight = 0, indexWeight = 0, indexBone = 0, indexBoneWeight = 0, neighborWeight = 0;
      let forearm = 0, proximal = 0, middleIntermediate = 0, middleTip = 0;
      let finger: FingerName | undefined, strongest = -1, dominant = 0;
      for (let k = 0; k < 4; k++) {
        const bone = mesh.skeleton.bones[indices.getComponent(index, k)], w = weights.getComponent(index, k);
        this.influenceBones[index * 4 + k] = indices.getComponent(index, k);
        this.influenceWeights[index * 4 + k] = w;
        if (w > weights.getComponent(index, dominant)) dominant = k;
        if (held.has(bone) && w > strongest) { strongest = w; finger = held.get(bone); }
        if (held.has(bone)) weight += w;
        if (bone.name.startsWith('index-finger')) {
          indexWeight += w;
          if (bone.name.endsWith('-distal')) indexTipWeight += w;
          if (w > indexBoneWeight) {
            indexBone = this.influenceBones[index * 4 + k];
            indexBoneWeight = w;
          }
        } else neighborWeight = Math.max(neighborWeight, w);
        if (bone.name === 'index-finger-phalanx-proximal') knuckles.index[index] += w;
        if (bone.name === 'index-finger-phalanx-intermediate') indexIntermediate[index] += w;
        if (bone.name === 'middle-finger-phalanx-intermediate') middleIntermediate += w;
        if (bone.name === 'middle-finger-phalanx-distal') middleTip += w;
        if (bone.name === 'middle-finger-phalanx-proximal') knuckles.middle[index] += w;
        if (bone.name === 'ring-finger-phalanx-proximal') knuckles.ring[index] += w;
        if (bone === model.forearm?.bone) forearm += w;
        if (/metacarpal|phalanx-proximal|phalanx-intermediate/.test(bone.name)) proximal += w;
      }
      // Fully retain index-owned material; fade into skin shared with neighboring digits.
      const indexShare = THREE.MathUtils.smoothstep(indexWeight / Math.max(neighborWeight, 1e-6), .05, 1);
      if (indexShare > 0) {
        const distalShare = THREE.MathUtils.smoothstep(indexIntermediate[index] + indexTipWeight, 0, .9);
        this.indexSurface.push({ offset: index * 3, share: indexShare, distalShare, blend });
        if (!this.indexBlends.has(blend))
          this.indexBlends.set(blend, { vertex: index, joint: mesh.skeleton.bones[indexBone], matrix: new THREE.Matrix4() });
      }
      if (knuckles.index[index] >= .5) this.proximalIndexOffsets.push(3 * index);
      // Share the PIP bend across axial sections of the proximal and middle
      // phalanges. Fade out before the MCP, DIP and distal contact surface.
      const alongMiddle = this.current.fromBufferAttribute(this.position, index).sub(pip).dot(middleAxis);
      const hingeMask = THREE.MathUtils.smoothstep(knuckles.middle[index] + middleIntermediate, .3, .85)
        * (1 - THREE.MathUtils.smoothstep(Math.abs(alongMiddle), .48, .84));
      if (hingeMask && this.middleProximalBone >= 0 && this.middleIntermediateBone >= 0)
        this.frontMiddleHinge.push({ offset: index * 3, weight: hingeMask, bend: THREE.MathUtils.smoothstep(alongMiddle, -.91, .91) });
      const alongTip = this.current.fromBufferAttribute(this.position, index).sub(hingeBase).dot(distalRay);
      middleHinge[index] = THREE.MathUtils.smoothstep(middleIntermediate + middleTip, .12, .6)
        * (1 - THREE.MathUtils.smoothstep(alongTip, .18, .54));
      const hingeWeight = middleHinge[index] * THREE.MathUtils.smoothstep(alongTip, -.78, -.31);
      if (hingeWeight) this.middleHingeSkin.push({
        offset: 3 * index,
        bind: new THREE.Vector3().fromBufferAttribute(this.position, index),
        bend: THREE.MathUtils.smoothstep(alongTip, -.82, .77), weight: hingeWeight,
      });
      heldWeights[index] = Math.min(1, weight * 4);
      rigidSkin.push(weights.getComponent(index, dominant) === 1);
      volumeWeights.push(1 - forearm);
      webWeights.push(Math.min(1, proximal * 2) * Math.max(0, 1 - weight * 4));

      if (weight <= 0) continue;
      // With four skin influences a dominant distal weight is at least 1/4.
      // Hold only that contact region; leave intermediate/proximal flesh free.
      const t = Math.min(1, weight * 4);
      this.vertices.push({ index, weight: t * t * (3 - 2 * t), finger: finger!,
        distal: held.has(mesh.skeleton.bones[indices.getComponent(index, dominant)]), target: new THREE.Vector3() });
    }
    // Build adjacency on welded positions so UV islands do not open cracks.
    const canonical = new Map<string, number>(), welded = this.welded;
    for (let i = 0; i < this.position.count; i++) {
      const key = `${this.position.getX(i)},${this.position.getY(i)},${this.position.getZ(i)}`;
      if (!canonical.has(key)) canonical.set(key, i);
      welded.push(canonical.get(key)!);
    }
    const edges = Array.from({length: this.position.count}, () => new Set<number>());
    const faces = mesh.geometry.index!;
    for (let i = 0; i < faces.count; i += 3) {
      const a = welded[faces.getX(i)], b = welded[faces.getX(i+1)], c = welded[faces.getX(i+2)];
      edges[a].add(b).add(c); edges[b].add(a).add(c); edges[c].add(a).add(b);
    }
    this.adjacency = edges.map(row => Array.from(row));
    const handFrame = this.model.group.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const centers = { index: new THREE.Vector3(), middle: new THREE.Vector3(), ring: new THREE.Vector3() };
    const lengths = { index: 0, middle: 0, ring: 0 };
    for (const name of strokeFingers) {
      const finger = this.model.fingers[name];
      this.model.group.worldToLocal(finger.root.getWorldPosition(centers[name]));
      lengths[name] = centers[name].distanceTo(this.model.group.worldToLocal(finger.mid.getWorldPosition(this.current)));
    }
    // Keep the material length of the webs within a soft band. The contact
    // mask pins each pad and prevents a knuckle correction from moving it.
    for (const i of canonical.values()) {
      for (const j of edges[i]) {
        const mobility = webWeights[i] + webWeights[j];
        if (i >= j || !mobility) continue;
        const rest = this.current.fromBufferAttribute(this.position, i)
          .distanceTo(this.skinPosition.fromBufferAttribute(this.position, j));
        for (const name of strokeFingers) {
          const a = knuckles[name][i] * webWeights[i], b = knuckles[name][j] * webWeights[j];
          if (a + b <= 0) continue;
          const edge = { a: i * 3, b: j * 3, rest, share: a / (a + b) };
          this.knuckleEdges[name].push(edge);
          const midpoint = this.current.fromBufferAttribute(this.position, i)
            .lerp(this.skinPosition.fromBufferAttribute(this.position, j), .5).applyMatrix4(handFrame);
          if (midpoint.distanceTo(centers[name]) < lengths[name] * .75) this.gripEdges[name].push(edge);
        }
        this.webEdges.push({ a: i * 3, b: j * 3, rest, share: webWeights[i] / mobility });
      }
    }
    welded.forEach((source, copy) => {
      if (source !== copy) this.webSeams.push({ copy: copy * 3, source: source * 3 });
    });
    for (const name of strokeFingers) {
      // A material edge can keep its length and still fold back through its
      // neighbour. Retain the rest surface offset from each welded one-ring.
      for (const i of canonical.values()) {
        const weight = THREE.MathUtils.smoothstep(knuckles[name][i], .005, .18) * webWeights[i];
        if (!weight || !edges[i].size) continue;
        const neighbors = Array.from(edges[i], j => 3 * j);
        const center = new THREE.Vector3().fromBufferAttribute(this.position, i);
        // Each endpoint contributes half of its rotated edge to the target
        // differential. Preserve the orientation of the dorsal arc and folds.
        const restEdges = neighbors.map(j => center.clone()
          .sub(this.current.fromBufferAttribute(this.position!, j / 3)).multiplyScalar(.5 / neighbors.length));
        const restOffset = new THREE.Vector3();
        for (const edge of restEdges) restOffset.add(edge);
        this.knuckleRings[name].push({ center: i * 3, neighbors, blend: blendOffsets[i],
          weight, restEdges, restOffset, posedOffset: new THREE.Vector3() });
      }
      const normalVertices = new Set<number>();
      welded.forEach((source, i) => {
        if (!knuckles[name][source] || !webWeights[source]) return;
        this.knucklePatch[name].positions.push(i * 3);
        if (name === 'index') this.indexRollWeights.push(knuckles.index[source] * webWeights[source]);
        normalVertices.add(source);
        for (const neighbor of edges[source]) normalVertices.add(neighbor);
      });
      welded.forEach((source, i) => { if (normalVertices.has(source)) this.knucklePatch[name].normals.push(i * 3); });
    }
    // The skin between adjacent metacarpals includes palm-weighted vertices
    // outside the index's proximal bone mask. Tether that material to the
    // surrounding hand while keeping the driving pads fixed.
    const webMobility = welded.map((_, i) => {
      const p = this.current.fromBufferAttribute(this.position!, i).applyMatrix4(handFrame);
      const distance = Math.min(p.distanceTo(centers.index) / lengths.index, p.distanceTo(centers.middle) / lengths.middle);
      return Math.max(middleHinge[i], (1 - THREE.MathUtils.smoothstep(distance, .75, 1.55)) * (1 - heldWeights[i]));
    });
    // The middle can redistribute strain into its side of the web. Keep
    // the withdrawn index in place while this second patch is relaxed.
    const middleMobility = webMobility.map((weight, i) =>
      weight * (1 - THREE.MathUtils.smoothstep(knuckles.index[i] + indexIntermediate[i], .005, .12)));
    // Opposite corners constrain both triangles across a crease. Their
    // material span is captured in the starting grip alongside mesh edges.
    const oppositeCorners = new Map<number, number>();
    for (let i = 0; i < faces.count; i += 3) for (let k = 0; k < 3; k++) {
      const a = welded[faces.getX(i + k)], b = welded[faces.getX(i + (k + 1) % 3)];
      if (!webMobility[a] && !webMobility[b]) continue;
      const c = welded[faces.getX(i + (k + 2) % 3)];
      const key = Math.min(a, b) * welded.length + Math.max(a, b);
      const d = oppositeCorners.get(key);
      if (d === undefined) { oppositeCorners.set(key, c); continue; }
      const mobility = webMobility[c] + webMobility[d];
      if (c !== d && mobility > 0) this.relaySpans.push({ a: 3 * c, b: 3 * d, rest: 0, share: webMobility[c] / mobility });
    }
    const webNormals = new Set<number>();
    for (const i of canonical.values()) {
      if (!webMobility[i]) continue;
      webNormals.add(i);
      for (const j of edges[i]) {
        webNormals.add(j);
        if (webMobility[j] && j < i) continue;
        const rest = this.current.fromBufferAttribute(this.position, i)
          .distanceTo(this.skinPosition.fromBufferAttribute(this.position, j));
        const sum = middleMobility[i] + middleMobility[j];
        if (sum > 0) this.middleRelayEdges.push({ a: 3 * i, b: 3 * j, rest, share: middleMobility[i] / sum });
        this.upperIndexEdges.push({ a: 3 * i, b: 3 * j, rest, share: webMobility[i] / (webMobility[i] + webMobility[j]) });
      }
    }
    welded.forEach((source, i) => {
      if (webMobility[source]) this.upperIndexPatch.positions.push(3 * i);
      if (webNormals.has(source)) this.upperIndexPatch.normals.push(3 * i);
    });
    // Bound material stretch across all three hinges, in the starting grip.
    // The distal pad and nail stay anchored to their own phalanx.
    const jointMobility = Float32Array.from(webMobility);
    for (const name of ['index', 'middle'] as const) {
      const finger = model.fingers[name];
      const base = mesh.worldToLocal(finger.tip.getWorldPosition(new THREE.Vector3()));
      const end = mesh.worldToLocal(finger.tip.localToWorld(finger.tipOffset?.clone()
        ?? new THREE.Vector3(finger.segLens[2], 0, 0)));
      const distal = end.sub(base);
      distal.divideScalar(Math.max(1e-12, distal.lengthSq()));
      for (const i of canonical.values()) {
        let influence = 0;
        for (let k = 0; k < 4; k++) {
          const bone = mesh.skeleton.bones[indices.getComponent(i, k)];
          if (bone.name.startsWith(name + '-finger-')) influence += weights.getComponent(i, k);
        }
        const along = this.current.fromBufferAttribute(this.position, i).sub(base).dot(distal);
        const mobility = influence * (1 - THREE.MathUtils.smoothstep(along, .18, .48));
        jointMobility[i] = Math.max(jointMobility[i], mobility);
      }
    }
    const finger = model.fingers.index;
    const pipCenter = mesh.worldToLocal(finger.mid.getWorldPosition(new THREE.Vector3()));
    const pipRadius = pipCenter.distanceTo(mesh.worldToLocal(finger.root.getWorldPosition(new THREE.Vector3())));
    for (const i of canonical.values()) {
      const radius = this.current.fromBufferAttribute(this.position, i).distanceTo(pipCenter) / pipRadius;
      const weight = (1 - THREE.MathUtils.smoothstep(radius, .52, .86))
        * THREE.MathUtils.smoothstep(knuckles.index[i] + indexIntermediate[i], .2, .75);
      if (weight && edges[i].size) this.indexPipSurface.push({ offset: i * 3, neighbors: Array.from(edges[i], j => 3 * j), weight });
    }
    const mobileJoints = new Map<number, number>();
    for (const i of canonical.values()) if (jointMobility[i]) mobileJoints.set(i * 3, jointMobility[i]);
    this.relayJointFold = new IndexSkinFold(faces, welded, jointMobility, jointMobility, mobileJoints);
    const jointNormals = new Set<number>();
    for (const i of canonical.values()) {
      if (!jointMobility[i]) continue;
      jointNormals.add(i);
      for (const j of edges[i]) {
        jointNormals.add(j);
        if (jointMobility[j] && j < i) continue;
        const rest = this.current.fromBufferAttribute(this.position, i)
          .distanceTo(this.skinPosition.fromBufferAttribute(this.position, j));
        this.relayJointEdges.push({ a: 3 * i, b: 3 * j, rest, share: jointMobility[i] / (jointMobility[i] + jointMobility[j]) });
      }
    }
    welded.forEach((source, i) => {
      if (jointMobility[source]) {
        this.relayJointPatch.positions.push(3 * i);
        if (source === i) this.frontWebNeighbors.set(3 * i, Array.from(edges[i], j => 3 * j));
      }
      if (jointNormals.has(source)) this.relayJointPatch.normals.push(3 * i);
    });
    // Carry the middle MCP's existing contour with its bone. Fade out well
    // before the PIP so neighbouring joints can still flex independently.
    const shaftDirection = model.group.worldToLocal(middle.mid.getWorldPosition(new THREE.Vector3()))
      .sub(centers.middle).normalize();
    for (const ring of this.knuckleRings.middle) {
      const i = ring.center / 3;
      const u = this.current.fromBufferAttribute(this.position, i).applyMatrix4(handFrame)
        .sub(centers.middle).dot(shaftDirection) / lengths.middle;
      const w = THREE.MathUtils.smoothstep(knuckles.middle[i], .40, .82) * middleMobility[i]
        * (1 - THREE.MathUtils.smoothstep(u, .08, .61));
      if (w) this.middleShaft.push({ ...ring, weight: w });
    }
    const relayBones = knuckles.index.map((value, i) => Math.max(value, knuckles.middle[i], webMobility[i]));
    const relayMobility = new Map<number, number>();
    for (const i of canonical.values()) {
      const w = Math.max(webMobility[i], THREE.MathUtils.smoothstep(knuckles.middle[i], 0, .15) * webWeights[i]);
      if (w) relayMobility.set(3 * i, w);
    }
    const middleRoot = mesh.worldToLocal(model.fingers.middle.root.getWorldPosition(new THREE.Vector3()));
    const middleMid = mesh.worldToLocal(model.fingers.middle.mid.getWorldPosition(new THREE.Vector3()));
    this.relayFold = new IndexSkinFold(faces, welded, relayBones, indexIntermediate, relayMobility, {
      position: this.position, center: middleRoot, radius: middleMid.distanceTo(middleRoot) * .58,
    });
    const indexRoot = mesh.worldToLocal(model.fingers.index.root.getWorldPosition(new THREE.Vector3()));
    const indexMid = mesh.worldToLocal(model.fingers.index.mid.getWorldPosition(new THREE.Vector3()));
    this.indexFold = new IndexSkinFold(faces, welded, knuckles.index, indexIntermediate,
      new Map(this.knuckleRings.index.map(ring => [ring.center, ring.weight])), {
        position: this.position, center: indexRoot, radius: indexMid.distanceTo(indexRoot) * .58,
      });
    // Longitudinal material limits measured in the original mesh. Include
    // wrist-weighted palm flesh but pin the wrist seam and all distal pads.
    const inverseBind = mesh.bindMatrix.clone().invert();
    const bindCenter = (index: number) => new THREE.Vector3().setFromMatrixPosition(
      mesh.skeleton.boneInverses[index].clone().invert(),
    ).applyMatrix4(inverseBind);
    const wristIndex = mesh.skeleton.bones.findIndex(b => b.name === 'wrist');
    const middleIndex = mesh.skeleton.bones.findIndex(b => b.name === 'middle-finger-phalanx-proximal');
    if (wristIndex >= 0 && middleIndex >= 0) {
      const wrist = bindCenter(wristIndex);
      const axis = bindCenter(middleIndex).sub(wrist);
      const palmLength = axis.length();
      axis.normalize();
      const points = welded.map((_, i) => new THREE.Vector3().fromBufferAttribute(this.position!, i));
      for (const { bone, end } of model.palmSupports ?? []) {
        const boneIndex = mesh.skeleton.bones.indexOf(bone);
        const base = bindCenter(boneIndex);
        const axis = end.clone().normalize(), length = end.length();
        const skin = [];
        for (const i of canonical.values()) {
          for (let k = 0; k < 4; k++) {
            if (indices.getComponent(i, k) !== boneIndex || !weights.getComponent(i, k)) continue;
            const projection = this.current.subVectors(points[i], base).dot(axis);
            skin.push({ index: 3 * i, projection, weight: weights.getComponent(i, k) });
          }
        }
        this.palmRays.push({ bone: boneIndex, axis, base, length, skin });
      }
      // Pin the boundary of each weighted strip. Material on neighbouring
      // rays can share load; material beyond the palm stays in its authored pose.
      const freedom = new Map<number, number>();
      for (const ray of this.palmRays) for (const v of ray.skin) freedom.set(v.index / 3, Math.min(1, 8 * v.weight));
      // Fade into adjacent mesh rings so the edge of a weighted strip
      // cannot accumulate all of the extension at a single skin edge.
      for (let ring = 0; ring < 3; ring++) {
        for (const [i, w] of [...freedom]) for (const j of edges[i]) {
          if (heldWeights[j] > 0 || Math.abs(this.current.subVectors(points[j], wrist).dot(axis)) < .09 * palmLength) continue;
          freedom.set(j, Math.max(freedom.get(j) ?? 0, .58 * w));
        }
      }
      // Only wrist- and ray-dominated palm flesh is mobile. The finger
      // roots, thumb pad and forearm retain their own calibrated skin shape.
      const supportIndices = new Set([wristIndex, ...this.palmRays.map(ray => ray.bone)]);
      for (const [i, mobility] of freedom) {
        let palmWeight = 0;
        for (let k = 0; k < 4; k++) {
          if (supportIndices.has(indices.getComponent(i, k))) palmWeight += weights.getComponent(i, k);
        }
        const weight = mobility * THREE.MathUtils.smoothstep(palmWeight, .51, .81);
        if (weight > .001) freedom.set(i, weight);
        else freedom.delete(i);
      }
      const normalHalo = new Set<number>();
      for (const [i, wi] of freedom) {
        normalHalo.add(i);
        for (const j of edges[i]) {
          normalHalo.add(j);
          const wj = freedom.get(j) ?? 0;
          if (wj && j < i) continue;
          if (Math.abs(this.current.subVectors(points[j], points[i]).dot(axis)) < .52 * this.current.length()) continue;
          this.archEdges.push({ a: i * 3, b: j * 3, rest: points[i].distanceTo(points[j]), share: wi / (wi + wj) });
        }
      }
      welded.forEach((source, i) => {
        const weight = freedom.get(source);
        if (weight !== undefined) {
          this.archPatch.positions.push(3 * i);
          this.archPatch.weights.push(weight);
          // F and upper U already solve local knuckle strain. Fade the
          // longitudinal adjustment out before their proximal skin patch.
          this.archPatch.knuckleClearance.push(1 - THREE.MathUtils.smoothstep(
            Math.max(knuckles.index[source], knuckles.middle[source]), .015, .07));
        }
        if (normalHalo.has(source)) this.archPatch.normals.push(3 * i);
      });
      const along = points.map(p => this.current.subVectors(p, wrist).dot(axis) / palmLength);
      const mobility = along.map((t, i) => THREE.MathUtils.smoothstep(t, .05, .25)
        * (1 - THREE.MathUtils.smoothstep(t, .88, 1.2)) * (1 - heldWeights[i]));
      const heels = [.03, .12, .21].map(t => [...canonical.values()].filter(i => along[i] >= t && along[i] < t + .09));
      for (const i of canonical.values()) {
        if (!mobility[i]) continue;
        for (const heel of heels) {
          if (along[i] <= .45 || !heel.length) continue;
          // Match along the palm, keeping each material strip on its own side.
          let nearest = heel[0], best = Infinity;
          for (const j of heel) {
            const transverse = this.current.subVectors(points[i], points[j]);
            transverse.addScaledVector(axis, -transverse.dot(axis));
            if (transverse.lengthSq() < best) { nearest = j; best = transverse.lengthSq(); }
          }
          this.heelSpans.push({ a: i * 3, b: nearest * 3, rest: points[i].distanceTo(points[nearest]), share: mobility[i] });
        }
        // Longer links carry wrist-to-knuckle tension across several rings
        // in one pass, following the surface on the same side of the palm.
        let node = i;
        for (let step = 1; step <= 7; step++) {
          let next = node, best = .25;
          for (const j of edges[node]) {
            const axial = (along[node] - along[j]) * palmLength;
            const alignment = axial / points[node].distanceTo(points[j]);
            if (alignment > best && along[j] >= 0) { next = j; best = alignment; }
          }
          if (next === node) break;
          node = next;
          if (step === 3 || step === 7) this.palmStrips.push({
            a: i * 3, b: node * 3, rest: points[i].distanceTo(points[node]),
            share: mobility[i] / (mobility[i] + mobility[node]),
          });
        }
        for (const j of edges[i]) {
          if (mobility[j] && j < i) continue;
          const rest = points[i].distanceTo(points[j]);
          if (Math.abs(along[i] - along[j]) * palmLength < rest * .45) continue;
          this.palmEdges.push({ a: i * 3, b: j * 3, rest, share: mobility[i] / (mobility[i] + mobility[j]) });
        }
      }
    }
    const vertices = new Uint16Array(vertexCount);
    const hingeNormals = new Set<number>();
    for (const { offset } of this.frontMiddleHinge) {
      vertices[offset / 3] |= surfaceRegion.frontMiddleHinge;
      const source = welded[offset / 3];
      hingeNormals.add(source);
      for (const neighbor of edges[source]) hingeNormals.add(neighbor);
    }
    welded.forEach((source, i) => { if (hingeNormals.has(source)) this.frontMiddleNormals.push(3 * i); });
    if (model.fingers.pinky.meta && model.fingers.ring.meta) {
      this.ulnar = new UlnarPalmSkin(model, mesh, handFrame, welded, edges);
      for (const offset of this.ulnar.offsets) vertices[offset / 3] |= surfaceRegion.ulnar;
    }
    for (const offset of this.archPatch.positions) vertices[offset / 3] |= surfaceRegion.arch;
    for (const finger of strokeFingers) {
      for (const offset of this.knucklePatch[finger].positions) vertices[offset / 3] |= surfaceRegion[finger];
    }
    for (const offset of this.upperIndexPatch.positions) vertices[offset / 3] |= surfaceRegion.upperIndexWeb;
    for (const offset of this.relayJointPatch.positions) vertices[offset / 3] |= surfaceRegion.relayJoints;
    for (const { offset } of this.indexSurface) vertices[offset / 3] |= surfaceRegion.heldFrontIndex;
    model.surfacePatch = { vertices, active: 0 };
    const offsets = [0], coords: number[] = [], weightsForPass: number[] = [], means: number[] = [];
    const neighbors: number[] = [];
    for (let vertex = 0; vertex < this.position.count; vertex++) {
      const adjacent = edges[welded[vertex]];
      if (!webWeights[vertex] || !adjacent.size) continue;
      coords.push(vertex * 3);
      weightsForPass.push(webWeights[vertex]);
      means.push(1 / adjacent.size);
      for (const neighbor of adjacent) neighbors.push(3 * neighbor);
      offsets.push(neighbors.length);
    }
    const matrixLength = blendVertices.length * 12;
    const buffers = {
      linear: new Float64Array(matrixLength),
      inverse: new Float64Array(matrixLength),
      volume: new Float64Array(matrixLength),
      bone: new Float64Array(mesh.skeleton.bones.length * 12),
      joints: new Float64Array(mesh.skeleton.bones.length * 11),
      blendVertices: Uint32Array.from(blendVertices), bones: this.influenceBones,
      influences: this.influenceWeights, rigid: Uint8Array.from(rigidSkin, Number),
      coords: Uint32Array.from(coords), weights: Float64Array.from(weightsForPass),
      means: Float64Array.from(means), offsets: Uint32Array.from(offsets),
      neighbors: Uint32Array.from(neighbors),
      scratch: new Float32Array(this.position.array.length),
      posed: this.posedPosition.array as Float32Array,
      posedNormals: this.posedNormal.array as Float32Array,
      positions: this.position.array as Float32Array,
      normals: this.normal.array as Float32Array,
      sourceShape: this.sourceShape,
      blendOffsets: Uint32Array.from(blendOffsets),
      volumeWeights: Float64Array.from(volumeWeights),
    };
    this.kernels = createPalmKernels(buffers);
    void loadPalmModule().then(module => {
      if (!module) return;
      const accelerated = createPalmKernels(buffers, module);
      this.kernels = accelerated;
      // The normal updater reads this same attribute on every invocation.
      this.posedPosition!.array = accelerated.buffers.posed;
      this.posedNormal!.array = accelerated.buffers.posedNormals;
    }).catch(() => { /* Retain the JavaScript kernels if the browser cannot initialize WebAssembly. */ });
  }

  /** Pin the driving pads. Only palm tissue between the thumb and index
   * can redistribute excess bend or reopen a collapsed triangle. */
  private captureFirstWeb(mobility: ReadonlyMap<number, number>, point: (offset: number) => THREE.Vector3): void {
    const mask = new Float32Array(this.welded.length);
    const normals = new Set(mobility.keys());
    for (const [i, weight] of mobility) {
      mask[i / 3] = weight;
      for (const neighbor of this.frontWebNeighbors.get(i)!) normals.add(neighbor);
    }
    const faces = this.mesh!.geometry.index!;
    this.webFold = new IndexSkinFold(faces, this.welded, mask, mask, mobility);
    this.webFold.capture(point, Math.PI / 9);
    this.webFold.captureGripArea(faces, this.welded, mobility, point, .55);
    this.firstWebPatch.positions.length = 0;
    this.firstWebPatch.normals.length = 0;
    this.welded.forEach((source, i) => {
      if (mobility.has(3 * source)) {
        this.firstWebPatch.positions.push(3 * i);
        this.model.surfacePatch!.vertices[i] |= surfaceRegion.firstWeb;
      } else {
        this.model.surfacePatch!.vertices[i] &= ~surfaceRegion.firstWeb;
      }
      if (normals.has(3 * source)) this.firstWebPatch.normals.push(3 * i);
    });
  }

  /** The fingers already flex in their resting grip. Use the length of the
   * actual skinned web there as the starting material shape for F strokes. */
  /** Cache the down-grip material around the MCP before either driving digit leaves it. */
  captureBackRingGrip(): void {
    const mesh = this.mesh, finger = this.model.fingers.ring;
    if (this.backRingGrip || !mesh || !this.position || !finger.meta) return;
    this.model.poseCorrective?.(true);
    this.model.group.updateMatrixWorld(true);
    const center = mesh.worldToLocal(finger.root.getWorldPosition(new THREE.Vector3()));
    const axis = mesh.worldToLocal(finger.mid.getWorldPosition(new THREE.Vector3())).sub(center);
    const length = axis.length();
    axis.normalize();
    const inverse = mesh.getWorldQuaternion(new THREE.Quaternion()).invert();
    const rest = (bone: THREE.Object3D) => bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(inverse).invert();
    const extendedLittle = this.model.extendedLittleFinger;
    const samples = [];
    for (const offset of this.knucklePatch.ring.positions) {
      const i = offset / 3;
      const radial = mesh.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(this.position, i)).sub(center);
      const weight = 1 - THREE.MathUtils.smoothstep(radial.length() / length, extendedLittle ? .67 : .55, extendedLittle ? 1.14 : .88);
      if (!weight) continue;
      const bend = THREE.MathUtils.smoothstep(radial.dot(axis) / length, extendedLittle ? -.72 : -.40, extendedLittle ? .80 : .48);
      samples.push({ offset, radial, bend, weight });
    }
    this.backRingGrip = { samples, palmRest: rest(finger.meta), rootRest: rest(finger.root) };
  }

  private restoreBackRingGrip(posed: Float32Array, weight: number): void {
    const grip = this.backRingGrip;
    if (!grip || !this.mesh) return;
    const finger = this.model.fingers.ring;
    const inverse = this.mesh.getWorldQuaternion(this.creaseRotation).invert();
    const palm = finger.meta!.getWorldQuaternion(this.backRingPalm).premultiply(inverse).multiply(grip.palmRest);
    const root = finger.root.getWorldQuaternion(this.backRingRoot).premultiply(inverse).multiply(grip.rootRest);
    const center = this.mesh.worldToLocal(finger.root.getWorldPosition(this.shaftBase));
    // Interpolate the two rotations about the joint so the crease keeps its volume.
    for (const sample of grip.samples) {
      this.creaseRotation.slerpQuaternions(palm, root, sample.bend);
      this.skinPosition.copy(sample.radial).applyQuaternion(this.creaseRotation).add(center);
      this.current.fromArray(posed, sample.offset).lerp(this.skinPosition, weight * sample.weight).toArray(posed, sample.offset);
    }
  }

  captureBottomRelay(): void {
    if (this.bottomRelay || !this.mesh || !this.position) return;
    const mesh = this.mesh;
    const position = this.position;
    this.model.group.updateMatrixWorld(true);
    this.bottomRelay = bindBottomRelaySkin(this.model, mesh, this.welded, offset => {
      const vertex = offset / 3;
      return mesh.applyBoneTransform(vertex, new THREE.Vector3().fromBufferAttribute(position, vertex));
    });
    for (const offset of this.bottomRelay.offsets) this.model.surfacePatch!.vertices[offset / 3] |= surfaceRegion.bottomRelay;
  }

  captureGripKnuckles(middleSlice = false, bottomRelay = false): void {
    if (!this.mesh || !this.position) return;
    this.model.group.updateMatrixWorld(true);
    const points = new Map<number, THREE.Vector3>();
    const point = (offset: number) => {
      let p = points.get(offset);
      if (!p) {
        const vertex = offset / 3;
        p = new THREE.Vector3().fromBufferAttribute(this.position!, vertex);
        this.mesh!.applyBoneTransform(vertex, p);
        points.set(offset, p);
      }
      return p;
    };
    if (bottomRelay) this.captureBottomRelay();
    if (middleSlice) this.captureSliceWeb(point);
    this.settleFrontIndex = bindFrontIndexClearance(this.mesh, this.model.fingers.index, this.relayJointPatch.positions, point,
      this.model.fingers.thumb.mid, this.frontWebNeighbors);
    this.captureFirstWeb(this.settleFrontIndex.webMobility, point);
    for (const region of ['web', 'index', 'ring', 'frontWeb'] as const) {
      if (!this.model.fingers[region === 'web' || region === 'frontWeb' ? 'index' : region].meta) continue;
      const patch = bindStrokeCrease(this.model, this.mesh, this.welded, point, region);
      this.strokeCreases[region] = patch;
      for (const offset of patch.positions) this.model.surfacePatch!.vertices[offset / 3] |= creaseBits[region];
    }
    this.captureRelayKnuckle(point);
    this.relayJointFold?.capture(point);
    this.captureRelayShafts(point);
    this.captureIndexShaftSkin(point);
    this.captureFrontNailRoot(point);
    this.indexFold?.capture(point);
    this.relayFold?.capture(point);
    const index = this.model.fingers.index;
    const root = this.mesh.worldToLocal(index.root.getWorldPosition(new THREE.Vector3()));
    const hinge = this.mesh.worldToLocal(index.mid.getWorldPosition(this.shaftHinge));
    const axis = this.shaftAxis.subVectors(hinge, root);
    const length = axis.length(), radius = .7 * length;
    axis.normalize();
    // Track two material cross-sections between the MCP and PIP, away from
    // the creases. Opposite signed weights measure their axial separation.
    const bands: number[][] = [[], []];
    for (const offset of this.proximalIndexOffsets) {
      const along = this.current.subVectors(point(offset), root).dot(axis) / length;
      if (along > .08 && along < .38) bands[0].push(offset);
      if (along > .62 && along < .92) bands[1].push(offset);
    }
    this.indexShaftSamples.length = 0;
    this.indexShaftRestSpan = 0;
    if (bands[0].length && bands[1].length) {
      for (const [i, offsets] of bands.entries()) {
        const weight = (i === 0 ? -1 : 1) / offsets.length;
        for (const offset of offsets) {
          this.indexShaftSamples.push({ offset, weight });
          this.indexShaftRestSpan += point(offset).dot(axis) * weight;
        }
      }
    }
    this.upperIndexShaft.length = 0;
    this.frontPress = bindFrontIndexPressSkin(this.model, this.mesh, this.welded, this.adjacency, point);
    if (this.frontPress) for (const i of this.frontPress.offsets)
      this.model.surfacePatch!.vertices[i / 3] |= surfaceRegion.frontPress;
    this.relayWebReach.length = 0;
    const middle = this.model.fingers.middle;
    const middleRoot = this.mesh.worldToLocal(middle.root.getWorldPosition(new THREE.Vector3()));
    const middleLength = this.mesh.worldToLocal(middle.mid.getWorldPosition(new THREE.Vector3())).distanceTo(middleRoot);
    this.returnSkin.length = 0;
    const indexKnuckleVertices = new Set<number>();
    for (const offset of this.upperIndexPatch.positions) {
      const material = point(offset);
      const radiusRatio = Math.min(material.distanceTo(root) / length, material.distanceTo(middleRoot) / middleLength);
      const influence = 1 - THREE.MathUtils.smootherstep(radiusRatio, .5, .92);
      if (influence) this.returnSkin.push({ offset, influence, source: new THREE.Vector3(), previous: new THREE.Vector3(), filtered: new THREE.Vector3() });
      const delta = this.current.subVectors(material, root);
      this.shaftSmoothing[offset / 3] = THREE.MathUtils.smoothstep(delta.length() / length, .2, .92);
      const along = delta.dot(axis);
      const lateral = delta.addScaledVector(axis, -along).length() / length;
      const vertex = offset / 3;
      let ownership = 0, middleOwnership = 0;
      let dominant = vertex * 4;
      for (let k = 0; k < 4; k++) {
        const influence = vertex * 4 + k;
        if (this.influenceWeights[influence] > this.influenceWeights[dominant]) dominant = influence;
        const bone = this.mesh.skeleton.bones[this.influenceBones[influence]].name;
        if (bone.startsWith('index-')) ownership += this.influenceWeights[influence];
        if (bone.startsWith('middle-')) middleOwnership += this.influenceWeights[influence];
      }
      if (this.mesh.skeleton.bones[this.influenceBones[dominant]].name.startsWith('index-')
        && material.distanceTo(root) < .60 * length) indexKnuckleVertices.add(offset);
      if (ownership > .12 && middleOwnership > .12 && point(offset).distanceTo(root) < .65 * length)
        this.relayWebReach.push({ offset, rest: point(offset).distanceTo(hinge) });
      const facing = THREE.MathUtils.smoothstep(along / length, .24, .54)
        * THREE.MathUtils.smoothstep(ownership, .12, .55);
      const weight = THREE.MathUtils.smoothstep(ownership, 0, .12)
        * (1 - THREE.MathUtils.smoothstep(lateral, .48, .90))
        * THREE.MathUtils.smoothstep(along / length, -.8, -.24)
        * (1 - THREE.MathUtils.smoothstep(along / length, .84, 1.22));
      const web = THREE.MathUtils.smoothstep(ownership, .015, .16)
        * (1 - THREE.MathUtils.smoothstep(lateral, .66, 1.1))
        * THREE.MathUtils.smoothstep(along / length, -.98, -.48)
        * (1 - THREE.MathUtils.smoothstep(along / length, .27, .78));
      this.upperIndexShaft.push({
        offset,
        palmar: (1 - THREE.MathUtils.smoothstep(Math.abs(along / length - .13), .23, .83))
          * (1 - THREE.MathUtils.smoothstep(lateral, .40, .95))
          * THREE.MathUtils.smoothstep(ownership, .06, .35),
        hinge: (1 - THREE.MathUtils.smoothstep(point(offset).distanceTo(hinge) / length, .27, .84))
          * THREE.MathUtils.smoothstep(ownership, .04, .5),
        minimum: along - .05 * length, reach: point(offset).distanceTo(hinge), web, weight, facing,
      });
    }
    for (const edge of this.middleRelayEdges) edge.gripRest = point(edge.a).distanceTo(point(edge.b));
    // Settle longer edges before short edges in the knuckle crease.
    this.middleRelayEdges.sort((a, b) => b.gripRest! - a.gripRest!);
    for (const edge of this.relaySpans) edge.gripRest = point(edge.a).distanceTo(point(edge.b));
    this.upperIndexKnuckle.length = 0;
    this.outgoingKnuckleEdges.length = 0;
    this.outgoingWebEdges.length = 0;
    const middleKnuckle = new Set(this.gripDifferentials.map(sample => sample.offset));
    for (const edge of this.upperIndexEdges) {
      const a = point(edge.a), b = point(edge.b);
      edge.gripRest = a.distanceTo(b);
      if (a.distanceTo(root) >= radius || b.distanceTo(root) >= radius) continue;
      this.upperIndexKnuckle.push(edge);
      if (indexKnuckleVertices.has(edge.a) && indexKnuckleVertices.has(edge.b)) {
        this.outgoingKnuckleEdges.push(edge);
      } else {
        const pinA = middleKnuckle.has(edge.a), pinB = middleKnuckle.has(edge.b);
        if (!pinA || !pinB) this.outgoingWebEdges.push({ ...edge, share: pinA ? 0 : pinB ? 1 : edge.share });
      }
    }
    for (const edges of Object.values(this.knuckleEdges)) for (const edge of edges) {
      edge.gripRest = point(edge.a).distanceTo(point(edge.b));
    }
  }

  /** The ring and pinky share skin with the palm outside the proximal bone's
   * influence mask. Capture the material lengths in the actual starting grip. */
  private captureSliceWeb(point: (offset: number) => THREE.Vector3): void {
    const mesh = this.mesh!, geometry = mesh.geometry;
    const count = this.position!.count, canonical = Uint32Array.from({ length: count }, (_, i) => i);
    for (const { copy, source } of this.webSeams) canonical[copy / 3] = source / 3;
    const root = mesh.worldToLocal(this.model.fingers.ring.root.getWorldPosition(new THREE.Vector3()));
    const radius = root.distanceTo(mesh.worldToLocal(this.model.fingers.ring.mid.getWorldPosition(new THREE.Vector3())));
    const mobility = new Float32Array(count), normals = new Set<number>();
    const owner = new Array<string>(count);
    const indices = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
    for (let i = 0; i < count; i++) {
      if (canonical[i] !== i) continue;
      let dominant = 0;
      for (let k = 1; k < 4; k++) if (weights.getComponent(i, k) > weights.getComponent(i, dominant)) dominant = k;
      const bone = mesh.skeleton.bones[indices.getComponent(i, dominant)].name;
      owner[i] = bone.split('-')[0];
      if ((owner[i] !== 'ring' && owner[i] !== 'wrist') || /distal|tip/.test(bone)) continue;
      const distance = point(i * 3).distanceTo(root) / radius;
      mobility[i] = 1 - THREE.MathUtils.smoothstep(distance, .57, .9);
    }
    const seen = new Set<number>(), faces = geometry.index!;
    for (let j = 0; j < faces.count; j += 3) for (let k = 0; k < 3; k++) {
      const a = canonical[faces.getX(j + k)], b = canonical[faces.getX(j + (k + 1) % 3)];
      const sum = mobility[a] + mobility[b], key = Math.min(a, b) * count + Math.max(a, b);
      if (!sum || seen.has(key) || a === b) continue;
      seen.add(key);
      const rest = point(a * 3).distanceTo(point(b * 3));
      this.sliceEdges.push({ a: a * 3, b: b * 3, rest, share: mobility[a] / sum });
      normals.add(a); normals.add(b);
    }
    for (let j = 0; j < faces.count; j += 3) {
      const face = [0, 1, 2].map(k => canonical[faces.getX(j + k)]);
      if (face.every(i => owner[i] === 'ring') && face.some(i => mobility[i])) this.sliceFaces.push(face.map(i => i * 3));
      if (face.every(i => owner[i] === 'middle') || face.every(i => owner[i] === 'pinky')) this.adjacentFaces.push(face.map(i => i * 3));
    }
    this.sliceTravel = new Float32Array(count);
    this.sliceOriginal = new Float32Array(count * 3);
    this.adjacentBounds = new Float32Array(this.adjacentFaces.length * 6);
    for (let i = 0; i < count; i++) {
      if (mobility[canonical[i]]) {
        this.slicePatch.positions.push(i * 3);
        this.model.surfacePatch!.vertices[i] |= surfaceRegion.middleSlice;
      }
      if (normals.has(canonical[i])) this.slicePatch.normals.push(i * 3);
    }
  }

  /** Bound the web correction by the space the articulated ring already has.
   * Overlapping triangle bounds pin that triangle to its original surface. */
  private measureSliceTravel(): void {
    const original = this.sliceOriginal!, travel = this.sliceTravel!, bounds = this.adjacentBounds!;
    travel.fill(Infinity);
    for (let i = 0; i < this.adjacentFaces.length; i++) {
      const [a, b, c] = this.adjacentFaces[i];
      for (let k = 0; k < 3; k++) {
        bounds[6 * i + k] = Math.min(original[a + k], original[b + k], original[c + k]);
        bounds[6 * i + k + 3] = Math.max(original[a + k], original[b + k], original[c + k]);
      }
    }
    for (const [a, b, c] of this.sliceFaces) {
      const loX = Math.min(original[a], original[b], original[c]), hiX = Math.max(original[a], original[b], original[c]);
      const loY = Math.min(original[a + 1], original[b + 1], original[c + 1]), hiY = Math.max(original[a + 1], original[b + 1], original[c + 1]);
      const loZ = Math.min(original[a + 2], original[b + 2], original[c + 2]), hiZ = Math.max(original[a + 2], original[b + 2], original[c + 2]);
      let limit = Infinity;
      for (let j = 0; j < bounds.length && limit > 0; j += 6) {
        const dx = Math.max(bounds[j] - hiX, loX - bounds[j + 3], 0), dy = Math.max(bounds[j + 1] - hiY, loY - bounds[j + 4], 0);
        const dz = Math.max(bounds[j + 2] - hiZ, loZ - bounds[j + 5], 0);
        limit = Math.min(limit, dx * dx + dy * dy + dz * dz);
      }
      travel[a / 3] = Math.min(travel[a / 3], limit);
      travel[b / 3] = Math.min(travel[b / 3], limit);
      travel[c / 3] = Math.min(travel[c / 3], limit);
    }
  }

  private limitSliceTravel(positions: Float32Array): void {
    const original = this.sliceOriginal!, travel = this.sliceTravel!;
    for (const i of this.slicePatch.positions) {
      const dx = positions[i] - original[i], dy = positions[i + 1] - original[i + 1], dz = positions[i + 2] - original[i + 2];
      const length = dx * dx + dy * dy + dz * dz, limit = travel[i / 3];
      if (length <= limit) continue;
      const t = .9 * Math.sqrt(limit / length);
      positions[i] = original[i] + t * dx;
      positions[i + 1] = original[i + 1] + t * dy;
      positions[i + 2] = original[i + 2] + t * dz;
    }
  }

  /** Bind-to-phalanx transforms for the held patch. Vertices in the web can
   * share weights with the thumb or middle finger even when the index is still. */
  private updateIndexBlends(inverse: boolean) {
    const mesh = this.mesh!;
    this.model.group.updateWorldMatrix(true, true);
    const jointInverse = this.meshInverse;
    for (const [i, bone] of mesh.skeleton.bones.entries()) {
      this.boneMatrices[i].multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix);
    }
    for (const { vertex, joint, matrix } of this.indexBlends.values()) {
      const e = matrix.elements;
      e.fill(0);
      for (let k = vertex * 4; k < vertex * 4 + 4; k++) {
        const w = this.influenceWeights[k];
        if (!w) continue;
        const m = this.boneMatrices[this.influenceBones[k]].elements;
        for (let j = 0; j < 16; j++) e[j] += w * m[j];
      }
      matrix.premultiply(jointInverse.copy(joint.matrixWorld).invert());
      if (inverse) matrix.invert();
    }
  }

  /** Remember the displayed shape in the index joints' frames. The wrist and
   * any accepted clearance motion still carry it; adjacent fingers may move. */
  captureHeldIndexSurface(freeWeb = false) {
    const positions = this.position, normals = this.normal;
    if (!positions || !normals || !this.indexSurface.length) return;
    const shape = new Float32Array(this.indexSurface.length * 6);
    const v = new THREE.Vector3();
    this.updateIndexBlends(false);
    this.indexSurface.forEach(({ offset, blend }, i) => {
      const matrix = this.indexBlends.get(blend)!.matrix;
      v.fromArray(positions.array, offset).applyMatrix4(matrix).toArray(shape, 6 * i);
      v.fromArray(normals.array, offset).transformDirection(matrix).toArray(shape, 6 * i + 3);
    });
    return (weight: number) => {
      if (weight <= 0) return;
      if (this.restored) {
        this.savedPosition!.set(positions.array);
        this.savedNormal!.set(normals.array);
        this.restored = false;
      }
      this.model.surfacePatch!.active |= surfaceRegion.heldFrontIndex;
      this.updateIndexBlends(true);
      const base = this.current;
      this.indexSurface.forEach(({ offset, share, distalShare, blend }, i) => {
        // A parked down-grip index can be carried through a wrist turn while
        // the middle crosses the palm. Let their shared web follow both joints.
        const held = weight * share * (freeWeb ? distalShare : 1);
        if (!held) return;
        const matrix = this.indexBlends.get(blend)!.matrix;
        v.fromArray(shape, 6 * i).applyMatrix4(matrix);
        base.fromArray(positions.array, offset).lerp(v, held).toArray(positions.array, offset);
        v.fromArray(shape, 6 * i + 3).transformDirection(matrix);
        base.fromArray(normals.array, offset).lerp(v, held).normalize().toArray(normals.array, offset);
      });
      positions.needsUpdate = normals.needsUpdate = true;
    };
  }

  /** Restore before evaluating any new pose, including a return to home. This
   * keeps MANO's coefficient cache independent of this render-only layer. */
  restore(preserveCapture = false): void {
    if (!preserveCapture) this.active = false;
    if (this.model.surfacePatch) this.model.surfacePatch.active = 0;
    if (this.restored || !this.position || !this.normal) return;
    this.position.array.set(this.savedPosition!);
    this.normal.array.set(this.savedNormal!);
    this.position.needsUpdate = this.normal.needsUpdate = true;
    this.restored = true;
  }

  capture(weight = 1, turnAngle = 0, upward = 1): void {
    if (!this.mesh || !this.position) return;
    this.model.poseCorrective?.(true);
    this.sourceShape!.set(this.position.array);
    this.model.group.updateWorldMatrix(true, false);
    this.model.group.updateMatrixWorld(true);
    this.turn.begin(this.model.group.parent);
    if (turnAngle) {
      for (const name of Object.keys(this.tipInverse) as FingerName[])
        this.tipInverse[name].copy(this.model.fingers[name].tip.matrixWorld).invert();
    }
    const mesh = this.mesh, indices = this.influenceBones, weights = this.influenceWeights;
    const transforms = this.kernels!.buffers.bone;
    for (let i = 0; i < this.boneMatrices.length; i++) {
      const matrix = this.boneMatrices[i].multiplyMatrices(mesh.skeleton.bones[i].matrixWorld, mesh.skeleton.boneInverses[i]);
      packAffine(matrix.multiply(mesh.bindMatrix), transforms, i * 12);
    }
    const toWorld = this.meshInverse.multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse);
    const source = this.sourceShape!;
    for (const vertex of this.vertices) {
      const v = vertex.index * 3, influence = vertex.index * 4;
      const x = source[v], y = source[v+1], z = source[v+2];
      let tx = 0, ty = 0, tz = 0;
      for (let k = 0; k < 4; k++) {
        const w = weights[influence+k];
        if (!w) continue;
        const m = indices[influence+k] * 12;
        tx += w * (transforms[m]*x + transforms[m+1]*y + transforms[m+2]*z + transforms[m+3]);
        ty += w * (transforms[m+4]*x + transforms[m+5]*y + transforms[m+6]*z + transforms[m+7]);
        tz += w * (transforms[m+8]*x + transforms[m+9]*y + transforms[m+10]*z + transforms[m+11]);
      }
      vertex.target.set(tx, ty, tz).applyMatrix4(toWorld);
      if (turnAngle && vertex.distal && this.current.copy(vertex.target).applyMatrix4(this.tipInverse[vertex.finger]).z >= 0)
        this.turn.consider(vertex.finger, vertex.target);
    }
    this.turn.finish(turnAngle, this.model.side === -1 ? 1 : -1);
    if (turnAngle) for (const vertex of this.vertices) this.turn.transform(vertex.finger, vertex.target);
    this.active = true;
    this.volumeWeight = weight;
    this.upWeight = weight * upward;
    this.webWeight = .06 * weight + .94 * this.upWeight;
  }

  apply(frontIndex = 0, frontMiddle = 0, frontBlend?: number, indexRoll = 0, gripStretchWeight = 0, stroke?: Readonly<SkinStroke>, foldRegion?: 'pip' | 'proximal' | 'knuckle'): void {
    if (!stroke?.homeUpperReturn) this.lastUpperReturnMs = undefined;
    // Engage gradually as the long fingers cup; a neutral grip needs no pass.
    let arch = 0;
    for (const name of ['index', 'middle', 'ring', 'pinky'] as const) {
      const q = this.model.fingers[name].meta?.quaternion;
      if (q) arch = Math.max(arch, 1 - q.w * q.w);
    }
    arch = this.archEdges.length ? THREE.MathUtils.smoothstep(arch, .0001, .008) : 0;
    const frontHinge = stroke?.frontMiddleHinge ?? 0;
    const webRelease = stroke?.relayWebRelease ?? 0;
    const crease = stroke?.crease && this.strokeCreases[stroke.crease];
    const creaseLoad = crease ? stroke?.creaseLoad ?? 0 : 0;
    const indexPress = stroke?.frontIndexPress ?? 0;
    const frontNail = stroke?.frontIndexNailLoad ?? 0;
    const corner = this.frontNailRootFold ? stroke?.upperCornerSeat ?? 0 : 0;
    const hasStroke = stroke && (stroke.index || stroke.middle || stroke.ring || stroke.bottomRelayLoad || indexPress);
    if ((!this.active && !hasStroke && !frontNail && !creaseLoad && !webRelease && !frontHinge && frontIndex === 0 && frontMiddle === 0 && !arch) || !this.mesh || !this.position || !this.normal) return;
    const mesh = this.mesh;
    this.model.group.updateMatrixWorld(true);
    this.savedPosition!.set(this.position.array);
    this.savedNormal!.set(this.normal.array);
    // Linear blend skinning shrinks and creases a web when the palm and
    // proximal bones rotate apart. Blend rigid transforms as dual quaternions
    // for this corrective pose, then encode the result back through LBS.
    for (let i = 0; i < mesh.skeleton.bones.length; i++) {
      const bone = this.boneMatrices[i].multiplyMatrices(mesh.skeleton.bones[i].matrixWorld, mesh.skeleton.boneInverses[i]);
      bone.multiply(mesh.bindMatrix).premultiply(mesh.bindMatrixInverse);
      bone.decompose(this.skinPosition, this.realBones[i], this.scaleBones[i]);
      this.dualBones[i].set(this.skinPosition.x, this.skinPosition.y, this.skinPosition.z, 0)
        .multiply(this.realBones[i]);
    }
    this.updateBlends();
    const { kernels } = this;
    const buffers = kernels!.buffers;
    buffers.positions.set(this.position.array);
    buffers.sourceShape.set(this.active ? this.sourceShape! : this.position.array);
    // Retain the source gesture's flesh shape before projecting into the
    // current pose. Synthetic metacarpal joints are outside MANO's pose basis.
    kernels!.project(this.active ? this.volumeWeight : 0);
    const posedPositions = buffers.posed;
    if (stroke?.homeUpperReturn) {
      for (const sample of this.returnSkin) sample.source.fromArray(posedPositions, sample.offset);
    }
    // Stay in posed space through contact correction and smoothing. Encoding
    // and immediately skinning every intermediate result costs extra inverses.
    if (this.active) {
      this.meshInverse.copy(mesh.matrixWorld).invert();
      const segmentScale = this.model.group.matrixWorld.getMaxScaleOnAxis() * .15;
      const toWorld = mesh.matrixWorld.elements, toLocal = this.meshInverse.elements;
      for (const vertex of this.vertices) {
        const i = vertex.index * 3, x = posedPositions[i], y = posedPositions[i+1], z = posedPositions[i+2];
        const target = vertex.target;
        const dx = target.x - (toWorld[0]*x + toWorld[4]*y + toWorld[8]*z + toWorld[12]);
        const dy = target.y - (toWorld[1]*x + toWorld[5]*y + toWorld[9]*z + toWorld[13]);
        const dz = target.z - (toWorld[2]*x + toWorld[6]*y + toWorld[10]*z + toWorld[14]);
        const limit = this.model.fingers[vertex.finger].segLens[2] * segmentScale;
        const lengthSq = dx*dx + dy*dy + dz*dz;
        const w = lengthSq*vertex.weight*vertex.weight > limit*limit ? limit/Math.sqrt(lengthSq) : vertex.weight;
        // Clamp in world units, then transport only the displacement back.
        posedPositions[i] = x + w*(toLocal[0]*dx + toLocal[4]*dy + toLocal[8]*dz);
        posedPositions[i+1] = y + w*(toLocal[1]*dx + toLocal[5]*dy + toLocal[9]*dz);
        posedPositions[i+2] = z + w*(toLocal[2]*dx + toLocal[6]*dy + toLocal[10]*dz);
      }
      // Local non-shrinking relaxation removes the narrow web creases left by
      // inverse contact skinning. Distal contacts and the wrist stay pinned.
      kernels!.smooth(this.volumeWeight);
      this.relaxEdges(posedPositions, this.webEdges, this.webWeight);
      this.limitPalmLength(posedPositions);
    } else {
      // Only the proximal skin can move. The distal pad and nail follow the
      // calibrated bone frame while the knuckle retains its material lengths.
      const frontPress = frontBlend !== undefined;
      if (indexRoll && frontIndex) this.rollIndexSkin(posedPositions, indexRoll * frontIndex);
      if (frontPress && frontBlend < 1) buffers.scratch.set(posedPositions);
      // At U8 the MCP and PIP share the bend. Let their coupled correction
      // below take over without first compressing the knuckle in isolation.
      const freeIndex = frontIndex * (1 - corner);
      if (freeIndex) this.relaxEdges(posedPositions, this.knuckleEdges.index, freeIndex, frontPress ? 'press' : 'web');
      if (frontMiddle) this.relaxEdges(posedPositions, this.knuckleEdges.middle, frontMiddle, frontPress ? 'press' : 'web');
      if (frontPress && frontBlend < 1) {
        for (let k = 0; k < posedPositions.length; k++)
          posedPositions[k] = THREE.MathUtils.lerp(buffers.scratch[k], posedPositions[k], frontBlend);
      }
      if (frontPress) {
        // Blending two folded surfaces can shorten a web edge even when both
        // endpoints of the transition are clear. Recheck local material strain.
        if (frontIndex) this.relaxEdges(posedPositions, this.knuckleEdges.index, frontIndex);
        if (frontMiddle) this.relaxEdges(posedPositions, this.knuckleEdges.middle, frontMiddle);
      }
    }
    if (arch && !this.active) {
      this.model.surfacePatch!.active |= surfaceRegion.arch;
      buffers.scratch.set(posedPositions);
      for (let i = 0; i < 5; i++) this.limitStretch(posedPositions, this.archEdges, 1.08, arch * .7);
      for (let v = 0; v < this.archPatch.positions.length; v++) {
        const i = this.archPatch.positions[v];
        const w = this.archPatch.weights[v] * (frontBlend !== undefined ? this.archPatch.knuckleClearance[v] : 1);
        for (let k = i; k < i + 3; k++) posedPositions[k] = THREE.MathUtils.lerp(buffers.scratch[k], posedPositions[k], w);
      }
    }
    if (gripStretchWeight) {
      for (let pass = 0; pass < 8; pass++)
        this.limitStretch(posedPositions, this.knuckleEdges.index, 1.22, gripStretchWeight, false, true);
    }
    if (hasStroke) for (const finger of strokeFingers) {
      if (!stroke[finger]) continue;
      this.model.surfacePatch!.active |= surfaceRegion[finger];
      this.restoreKnuckleCurvature(posedPositions, finger, stroke[finger], frontBlend !== undefined || gripStretchWeight > 0);
    }
    if (foldRegion === 'knuckle') {
      // Restoring area alone can flip an adjacent face. Alternate area,
      // edge length and bend constraints on the same palm-local patch.
      for (let pass = 0; pass < 4 && gripStretchWeight > 0; pass++) {
        this.indexFold?.preserveKnuckleArea(posedPositions, gripStretchWeight);
        this.limitStretch(posedPositions, this.knuckleEdges.index, 1.30, gripStretchWeight, false, true);
        this.indexFold?.apply(posedPositions, gripStretchWeight, 'knuckle', 6);
      }
    } else if (foldRegion && stroke?.index) {
      this.indexFold?.apply(posedPositions, stroke.index, foldRegion);
    }
    // Keep the calibrated upper relay's shaft and MCP constraints last,
    // especially while the lead finger releases its first sticker.
    const clearance = stroke?.frontIndexClearance ?? 0;
    if (webRelease && !clearance) {
      this.model.surfacePatch!.active |= surfaceRegion.firstWeb;
      for (let pass = 0; pass < 3; pass++) {
        this.webFold?.preserveKnuckleArea(posedPositions, webRelease);
        this.webFold?.apply(posedPositions, webRelease, 'proximal', 5, .10);
      }
    }
    const relayShape = stroke?.upperRelayShape;
    // Give neighbouring skin vertices the same bend at the same distance
    // along the DIP. Individual MANO weights can double the skin back here.
    const distalHinge = Math.max(relayShape ?? 0, stroke?.frontDistalHinge ?? 0);
    if (distalHinge && this.middleIntermediateBone >= 0 && this.middleDistalBone >= 0) {
      const parent = this.boneMatrices[this.middleIntermediateBone], distal = this.boneMatrices[this.middleDistalBone];
      for (const { offset, bind, bend, weight } of this.middleHingeSkin) {
        const target = this.skinPosition.copy(bind).applyMatrix4(parent)
          .lerp(this.nearestPad.copy(bind).applyMatrix4(distal), bend);
        this.current.fromArray(posedPositions, offset).lerp(target, distalHinge * weight).toArray(posedPositions, offset);
      }
    }
    if (relayShape) {
      this.model.surfacePatch!.active |= surfaceRegion.middle | surfaceRegion.upperIndexWeb | surfaceRegion.relayJoints;
      for (let pass = 0; pass < 8; pass++) {
        this.limitStretch(posedPositions, this.relaySpans, 1.16, relayShape, false, true);
        this.limitStretch(posedPositions, this.upperIndexEdges, 1.16, relayShape, false, true);
        this.limitStretch(posedPositions, this.knuckleEdges.middle, 1.18, relayShape, false, true);
      }
    }
    const handoff = stroke?.handoffKnuckles ?? 0;
    const upperWeb = stroke?.upperIndexWeb ?? 0;
    if (upperWeb) {
      this.model.surfacePatch!.active |= surfaceRegion.upperIndexWeb;
      for (let pass = 0; pass < 12; pass++)
        this.limitStretch(posedPositions, this.upperIndexEdges, 1.22, upperWeb, false, true);
      // Preserve the contour of the knuckle itself after distributing tension
      // across the web. Both edge sets use the same resting grip.
      for (let pass = 0; pass < 20; pass++)
        this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.16, upperWeb, false, true);
      buffers.scratch.set(posedPositions);
      this.limitIndexSlide(posedPositions, buffers.scratch, upperWeb, handoff);
      this.seatIndexHinges(posedPositions, upperWeb);
    }
    if (frontHinge && this.frontMiddleHinge.length) {
      this.model.surfacePatch!.active |= surfaceRegion.frontMiddleHinge;
      const pivot = this.nearestPad.copy(this.frontHingePivot).applyMatrix4(this.boneMatrices[this.middleProximalBone]);
      const proximal = this.realBones[this.middleProximalBone], middle = this.realBones[this.middleIntermediateBone];
      for (const { offset, bend, weight } of this.frontMiddleHinge) {
        this.frontHingeRotation.slerpQuaternions(proximal, middle, bend);
        const target = this.skinPosition.fromArray(buffers.positions, offset).sub(this.frontHingePivot)
          .multiply(this.scaleBones[this.middleProximalBone]).applyQuaternion(this.frontHingeRotation).add(pivot);
        this.current.fromArray(posedPositions, offset).lerp(target, frontHinge * weight).toArray(posedPositions, offset);
      }
    }
    if (relayShape) this.settleUpperRelay(posedPositions, relayShape);
    if (handoff) {
      // The web is already under tension when the middle pad takes load.
      // Restore the compressed MCP faces after the shared web has settled.
      for (let pass = 0; pass < 2; pass++) {
        this.indexFold?.preserveKnuckleArea(posedPositions, handoff);
        this.relayFold?.preserveKnuckleArea(posedPositions, handoff);
        this.indexFold?.apply(posedPositions, handoff, 'knuckle', 4);
        this.relayFold?.apply(posedPositions, handoff, 'knuckle', 4);
        for (let sweep = 0; sweep < 5; sweep++) {
          this.limitStretch(posedPositions, this.middleRelayEdges, 1.60, handoff, false, true);
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.20, handoff, false, true);
        }
      }
    }
    if (relayShape) {
      const pivot = mesh.worldToLocal(this.model.fingers.index.mid.getWorldPosition(this.relayWebPivot));
      for (let pass = 0; pass < 14; pass++) {
        this.limitWebReach(posedPositions, pivot, 1.035, relayShape);
        this.limitShaftSpan(posedPositions, relayShape);
        this.limitStretch(posedPositions, this.relayJointEdges, 1.13, relayShape, false, true);
        this.relayJointFold?.apply(posedPositions, relayShape, 'proximal', 2);
        for (let sweep = 0; sweep < 3; sweep++) {
          this.limitStretch(posedPositions, this.middleRelayEdges, 1.18, relayShape, false, true);
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.12, relayShape, false, true);
        }
        if (handoff) {
          this.indexFold?.apply(posedPositions, handoff, 'knuckle', 3);
          this.relayFold?.apply(posedPositions, handoff, 'knuckle', 3);
        }
      }
      // Preserve the material edges on the middle side of the knuckle after
      // the shared web has settled, leaving the driving pad on its trajectory.
      // Engage the creases more gradually while both fingers share the load.
      const creaseRange = THREE.MathUtils.lerp(.09, .172, handoff);
      for (let pass = 0; pass < 20; pass++) {
        this.middleKnuckleFold?.apply(posedPositions, relayShape * .8, 'proximal', 2, .08, creaseRange);
        for (let sweep = 0; sweep < 5; sweep++)
          this.limitStretch(posedPositions, this.middleKnuckleEdges, 1.02, relayShape * .95, false, true, .014 * handoff);
        for (let sweep = 0; sweep < 2; sweep++)
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.20, relayShape, false, true);
      }
      this.middleKnuckleFold?.apply(posedPositions, relayShape * .7, 'proximal', 1, .08, creaseRange);
      this.limitShaftSpan(posedPositions, relayShape);
      if (handoff) {
        // Both fingers still carry load. Distribute the crease correction
        // across the web, then take up tensile strain without moving the pad.
        this.relaxMiddleKnuckle(posedPositions, buffers.scratch, .52 * handoff);
        for (let pass = 0; pass < 3; pass++) {
          for (let sweep = 0; sweep < 3; sweep++)
            this.limitStretch(posedPositions, this.knuckleEdgesByGripLength, 1.07, handoff, false, true, .014);
          this.middleKnuckleFold?.apply(posedPositions, handoff, 'proximal', 3, .055, creaseRange);
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.25, handoff, false, true, .02);
        }
      }
      if (handoff && !stroke?.mixedUpperHandoff) {
        // Both sides share the web, but the bearing finger is already loaded.
        // Retain its settled contour so shortening the outgoing side does
        // not pull the receiver's skin sharply between neighbouring poses.
        for (const { offset } of this.gripDifferentials) {
          for (let i = offset; i < offset + 3; i++) buffers.scratch[i] = posedPositions[i];
        }
        for (let pass = 0; pass < 4; pass++) {
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.17, handoff, false, true, .012);
          this.limitStretch(posedPositions, this.knuckleEdgesByGripLength, 1.045, handoff, false, true, .01);
          this.relayFold?.preserveKnuckleArea(posedPositions, handoff * .016);
        }
        // Let the receiver take up more tension as the outgoing index web clears.
        const transfer = THREE.MathUtils.smootherstep(upperWeb, .3, .9);
        for (const { offset } of this.gripDifferentials) {
          for (let i = offset; i < offset + 3; i++)
            posedPositions[i] = THREE.MathUtils.lerp(buffers.scratch[i], posedPositions[i], transfer);
        }
        // Spread tension into the web before tightening the outgoing MCP.
        // The loaded middle knuckle stays pinned on their shared boundary.
        for (let pass = 0; pass < 5; pass++) {
          this.limitStretch(posedPositions, this.outgoingWebEdges, 1.16, handoff, false, true, .012);
          this.limitStretch(posedPositions, this.outgoingKnuckleEdges, 1.08, handoff, false, true, .012);
        }
        // While both digits share the load, distribute each crease across
        // its neighbours and restore the material lengths of the receiving MCP.
        const sharing = handoff * (1 - THREE.MathUtils.smootherstep(upperWeb, .28, .53));
        if (sharing) {
          this.relaxMiddleKnuckle(posedPositions, buffers.scratch, sharing * .30);
          for (let pass = 0; pass < 4; pass++)
            this.limitStretch(posedPositions, this.knuckleEdgesByGripLength, 1.046, sharing, false, true, .012);
          this.middleKnuckleFold?.apply(posedPositions, sharing, 'proximal', 7, .1);
        }
      }
      if (handoff && stroke?.mixedUpperHandoff) {
        // The mixed-grip lead follows its own contact path. Relaxing the web
        // along that path can compress the incoming MCP after its area solve.
        this.relayFold?.preserveKnuckleArea(posedPositions, handoff);
        this.relayFold?.apply(posedPositions, handoff, 'knuckle', 3);
      }
      const releaseWeight = stroke?.upperRelayUnload ?? 0;
      if (releaseWeight) {
        // Keep the skin supported as the pose fades back to the resting grip.
        const unload = releaseWeight * (2 - releaseWeight);
        const middleEdgeLimit = 1;
        const returning = stroke?.homeUpperReturn ?? 0;
        // The web can slide toward either returning finger. Preserve the area
        // of the folded skin as its edges shorten, then take up any excess
        // strain at the neighbouring index knuckle in the same pass.
        for (let pass = 0; pass < 12; pass++) {
          // Keep both compressive faces open while the web shortens around the returning digits.
          if (returning) {
            this.indexFold?.preserveKnuckleArea(posedPositions, returning);
            this.relayFold?.preserveKnuckleArea(posedPositions, returning);
            this.indexFold?.apply(posedPositions, returning * .65, 'knuckle', 2, .06);
            this.relayFold?.apply(posedPositions, returning, 'knuckle', 2, .06);
          }
          this.middleKnuckleFold?.preserveKnuckleArea(posedPositions, unload * .75);
          this.middleKnuckleFold?.apply(posedPositions, unload * .78, 'proximal', 1, .052);
          for (let sweep = 0; sweep < 5; sweep++)
            this.limitStretch(posedPositions, this.unloadedKnuckleEdges, middleEdgeLimit, unload * 1.42, false, true, .008);
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.181, unload, false, true);
          this.limitWebReach(posedPositions, pivot, 1.0695 - .026 * returning, unload);
        }
        this.relaxMiddleKnuckle(posedPositions, buffers.scratch, .095 * unload + .15 * returning);
        // Settle broad spans first, then short crease edges, so pulling the web
        // back into place does not leave tension concentrated at the finger root.
        // Retain length support while the relay skin fades out into the resting grip.
        const settle = THREE.MathUtils.lerp(unload, Math.sqrt(unload), 1 - relayShape);
        const gripWeight = settle * (.95 + .16 * unload);
        const softRange = .005 - .002 * unload - .002 * returning;
        // Settle the neighbouring PIP crease before the final MCP edge-length projection.
        if (returning) {
          for (let pass = 0; pass < 6; pass++) {
            this.relayJointFold?.apply(posedPositions, returning, 'proximal', 1, .06);
            this.relayFold?.apply(posedPositions, returning * .75, 'knuckle', 3, .06);
            this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.18, returning, false, true);
            this.limitStretch(posedPositions, this.knuckleEdgesByGripLength, 1, returning, false, true, .003);
          }
        }
        if (returning && stroke?.homeUpperReturnMs !== undefined)
          this.smoothReturnSkin(posedPositions, returning, stroke.homeUpperReturnMs);
        for (let pass = 0; pass < 33; pass++)
          this.limitStretch(posedPositions, this.knuckleEdgesByGripLength, middleEdgeLimit, gripWeight, false, true, softRange);
      }
      // As the index clears the second flick, keep the receiver's compressed
      // MCP faces open through the pad-to-nail transition.
      const secondFlick = stroke?.mixedUpperHandoff ? upperWeb * (1 - handoff) * (1 - releaseWeight) : 0;
      if (secondFlick > 0) {
        this.middleKnuckleFold?.preserveKnuckleArea(posedPositions, secondFlick * .75);
        this.relayFold?.apply(posedPositions, secondFlick, 'knuckle', 4, .04);
      }
    }
    const frontIndexLoad = Math.max(0, clearance - webRelease);
    if (clearance) {
      this.model.surfacePatch!.active |= surfaceRegion.relayJoints;
      this.settleFrontIndex?.apply(posedPositions, clearance);
      // Distribute tension around the folding index while keeping the shared
      // web from pulling on the middle knuckle during its loaded stroke.
      for (let pass = 0; pass < 15; pass++) {
        this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.14, clearance, false, true);
        this.limitStretch(posedPositions, this.relayJointEdges, 1.18, clearance, false, true);
        this.relayJointFold?.apply(posedPositions, clearance, 'proximal', 3, .12);
        this.indexFold?.preserveKnuckleArea(posedPositions, clearance);
        this.indexFold?.apply(posedPositions, clearance, 'knuckle', 3);
        for (let sweep = 0; sweep < 3; sweep++) {
          this.limitStretch(posedPositions, this.relayJointEdges, 1.13, clearance, false, true, .006);
          this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.12, clearance, false, true, .006);
          this.limitStretch(posedPositions, this.knuckleEdgesByGripLength, 1.15, clearance, false, true, .006);
        }
      }
      this.relaxEdges(posedPositions, this.upperIndexKnuckle, clearance, 'grip');
      this.relaxEdges(posedPositions, this.knuckleEdgesByGripLength, clearance, 'grip');
      // Restore the palm-side tissue thickness, then distribute it over the MCP crease.
      this.settleFrontIndex?.apply(posedPositions, clearance, true, webRelease);
      this.relaxEdges(posedPositions, this.upperIndexKnuckle, clearance, 'grip');
      // Edge lengths and thickness alone leave a ridge at the loaded MCP.
      // Transport the surrounding surface curvature before pinning the thumb.
      if (frontIndexLoad) this.restoreKnuckleCurvature(posedPositions, 'index', frontIndexLoad, false, this.knuckleRings.index, 10);
      this.restoreKnuckleCurvature(posedPositions, 'middle', clearance, false, this.knuckleRings.middle, 6);
    }
    if (frontNail) {
      this.model.surfacePatch!.active |= surfaceRegion.upperIndexWeb | surfaceRegion.index;
      const pivot = mesh.worldToLocal(this.model.fingers.index.mid.getWorldPosition(this.relayWebPivot));
      // Carry the flesh over the moving MCP, then distribute the pull from
      // the web over its neighbours before limiting the proximal span.
      this.settleFrontIndex?.apply(posedPositions, frontNail * .65);
      for (let pass = 0; pass < 12; pass++) {
        this.limitWebReach(posedPositions, pivot, 1.19, frontNail);
        this.limitStretch(posedPositions, this.upperIndexEdges, 1.16, frontNail, false, true);
        this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.12, frontNail, false, true);
      }
      this.indexFold?.apply(posedPositions, frontNail, 'knuckle', 3);
      this.relaxEdges(posedPositions, this.upperIndexKnuckle, frontNail, 'press');
      // Spread the web's displacement into the proximal surface before
      // restoring its axial span. Keep the contact end of the finger pinned.
      for (let pass = 0; pass < 4; pass++) {
        this.limitWebReach(posedPositions, pivot, 1.20, frontNail * .55);
        this.relaxEdges(posedPositions, this.upperIndexKnuckle, frontNail, 'grip');
      }
      // Smooth short ridges across the proximal web. Offsets at either end
      // of the shaft taper to zero, so the sticker contact stays seated.
      for (let pass = 0; pass < 3; pass++) {
        buffers.scratch.set(posedPositions);
        for (const { offset, web, palmar } of this.upperIndexShaft) {
          const ring = this.frontWebNeighbors.get(offset);
          const weight = frontNail * Math.max(web, palmar) * .48;
          if (!ring?.length || !weight) continue;
          const center = this.skinPosition.set(0, 0, 0);
          for (const j of ring) center.add(this.current.fromArray(buffers.scratch, j));
          center.divideScalar(ring.length);
          this.current.fromArray(buffers.scratch, offset).lerp(center, weight).toArray(posedPositions, offset);
        }
      }
    }
    const sliceWeight = stroke?.middleSlice ? stroke.ring : 0;
    if (sliceWeight && this.sliceOriginal) {
      this.sliceOriginal.set(posedPositions);
      this.model.surfacePatch!.active |= surfaceRegion.middleSlice;
      this.measureSliceTravel();
      this.relaxEdges(posedPositions, this.sliceEdges, sliceWeight, 'press', true);
    }
    const ulnar = stroke?.pinkyRelay ? this.ulnar?.apply(posedPositions) ?? 0 : 0;
    if (ulnar) this.model.surfacePatch!.active |= surfaceRegion.ulnar;
    if (stroke?.backRingReturn) this.restoreBackRingGrip(posedPositions, stroke.backRingReturn);
    if (crease && creaseLoad && stroke?.crease) {
      crease.apply(posedPositions, creaseLoad, stroke.frontKnuckleCarry, .5 * frontIndexLoad, stroke.frontThumbSeated, stroke.backThumbSeat);
      this.model.surfacePatch!.active |= creaseBits[stroke.crease];
    }
    if (frontNail) {
      // Let the web and the base of the index share the displacement left by
      // the saddle correction. Fade the correction before the working pad.
      const pivot = mesh.worldToLocal(this.model.fingers.index.mid.getWorldPosition(this.relayWebPivot));
      for (let pass = 0; pass < 18; pass++) {
        for (const marker of this.upperIndexShaft) {
          const radial = this.current.fromArray(posedPositions, marker.offset).sub(pivot);
          const reach = radial.length(), limit = 1.28 * marker.reach;
          if (reach > limit) radial.multiplyScalar(THREE.MathUtils.lerp(1, limit / reach, frontNail * marker.web))
            .add(pivot).toArray(posedPositions, marker.offset);
        }
        this.limitStretch(posedPositions, this.upperIndexEdges, 1.45, frontNail, false, true);
        this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.22, frontNail, false, true);
      }
      // Restore the MCP contour as it takes the push and again as the web closes.
      const curvature = .10 + .34 * (stroke?.frontIndexKnuckleLoad ?? 0);
      this.restoreKnuckleCurvature(posedPositions, 'index', curvature * frontNail, false, this.knuckleRings.index, 2);
      this.limitShaftSpan(posedPositions, frontNail, 'index', .96);
      // Limit the pull at the MCP and reopen the adjoining web triangles together.
      for (let pass = 0; pass < 2; pass++) {
        this.limitStretch(posedPositions, this.knuckleEdges.index, 1.78, frontNail, false, true);
        crease?.fold.preserveKnuckleArea(posedPositions, frontNail);
        crease?.fold.apply(posedPositions, frontNail, 'proximal', 4, .10);
      }
      for (const { bone, samples } of this.indexShaftSkin) {
        const toMesh = this.meshInverse.copy(mesh.matrixWorld).invert().multiply(bone.matrixWorld);
        for (const { offset, local, weight, wideWeight } of samples) {
          const target = this.skinPosition.copy(local).applyMatrix4(toMesh);
          this.current.fromArray(posedPositions, offset).lerp(target, (stroke?.wideFrontNail ? wideWeight : weight) * frontNail).toArray(posedPositions, offset);
        }
      }
      crease?.settleWideNailWeb?.(posedPositions, frontNail, () => {
        this.limitWebReach(posedPositions, pivot, 1.32, frontNail);
        this.limitStretch(posedPositions, this.knuckleEdges.index, 1.78, frontNail, false, true);
      });
      this.model.surfacePatch!.active |= surfaceRegion.relayJoints;
      // Redistribute the compressed side of the PIP before limiting adjacent face angles.
      for (let pass = 0; pass < 4; pass++) {
        buffers.scratch.set(posedPositions);
        for (const { offset, neighbors, weight } of this.indexPipSurface) {
          const mobility = stroke?.wideFrontNail ? (this.wideIndexMobility?.[offset / 3] ?? 0) : 1;
          if (!mobility) continue;
          const center = this.skinPosition.set(0, 0, 0);
          for (const j of neighbors) center.add(this.current.fromArray(buffers.scratch, j));
          center.divideScalar(neighbors.length);
          this.current.fromArray(buffers.scratch, offset).lerp(center, weight * mobility * frontNail * .5).toArray(posedPositions, offset);
        }
      }
      // Web and crease settling can narrow a section after its shaft has been
      // seated. Restore radial thickness without changing its axial span.
      for (const { bone, axis, samples } of this.indexShaftSkin) {
        const toMesh = this.meshInverse.copy(mesh.matrixWorld).invert().multiply(bone.matrixWorld);
        const axisInMesh = this.shaftAxis.copy(axis).transformDirection(toMesh);
        const center = this.shaftBase.setFromMatrixPosition(toMesh);
        for (const { offset, local, weight, wideWeight } of samples) {
          const p = this.current.fromArray(posedPositions, offset);
          const radial = this.shaftHinge.subVectors(p, center);
          radial.addScaledVector(axisInMesh, -radial.dot(axisInMesh));
          const rest = this.skinPosition.copy(local).applyMatrix4(toMesh).sub(center);
          rest.addScaledVector(axisInMesh, -rest.dot(axisInMesh));
          const scale = Math.min(1.6, rest.length() / Math.max(radial.length(), 1e-8));
          if (scale > 1) p.addScaledVector(radial, (scale - 1) * (stroke?.wideFrontNail ? wideWeight : weight) * frontNail).toArray(posedPositions, offset);
        }
      }
      if (stroke?.wideFrontNail) {
        // The wide brace fixes the web. Settle only the index shaft and PIP
        // so their volume correction cannot pull the resting thumb along.
        this.wideIndexFold?.apply(posedPositions, frontNail, 'proximal', 16, .12);
        // Correct the web-side MCP without moving the loaded end of the finger.
        // Blend the solved positions back across the knuckle to avoid a seam
        // where mobile web triangles meet the shaft.
        if (this.frontNailRootFold) {
          buffers.scratch.set(posedPositions);
          this.frontNailRootFold.preserveKnuckleArea(buffers.scratch, frontNail);
          this.frontNailRootFold.apply(buffers.scratch, frontNail, 'proximal', 4, .12);
          for (const { offset, weight } of this.cornerWeb) {
            this.current.fromArray(posedPositions, offset)
              .lerp(this.skinPosition.fromArray(buffers.scratch, offset), weight * .24)
              .toArray(posedPositions, offset);
          }
        }
        this.indexFold?.apply(posedPositions, frontNail * .60, 'knuckle', 3, .10);
        crease?.fold.apply(posedPositions, frontNail, 'proximal', 3, .08, .09, THREE.MathUtils.degToRad(17));
        this.webFold?.preserveKnuckleArea(posedPositions, .18 * frontNail);
        this.webFold?.apply(posedPositions, .33 * frontNail, 'proximal', 3, .10);
      } else {
        this.relayJointFold?.apply(posedPositions, frontNail, 'proximal', 16, .12);
        for (let pass = 0; pass < 4; pass++) {
          this.limitShaftSpan(posedPositions, frontNail, 'index');
          this.limitWebReach(posedPositions, pivot, 1.35, frontNail);
          this.limitStretch(posedPositions, this.frontNailRootEdges, 1.7, frontNail, false, false);
          this.frontNailRootFold?.preserveKnuckleArea(posedPositions, frontNail);
          this.frontNailRootFold?.apply(posedPositions, frontNail, 'proximal', 4, .12);
        }
        this.limitWebReach(posedPositions, pivot, 1.38, frontNail);
      }
    }
    const homeFront = stroke?.homeFrontKnuckle ?? 0;
    if (homeFront) {
      // Work only on the index side of the web. The pad, nail and supporting
      // middle finger keep their independently posed surfaces.
      this.model.surfacePatch!.active |= surfaceRegion.upperIndexWeb | surfaceRegion.index;
      for (let pass = 0; pass < 6; pass++) {
        this.limitStretch(posedPositions, this.upperIndexKnuckle, 1.14, homeFront, false, true);
        this.indexFold?.preserveKnuckleArea(posedPositions, homeFront);
        this.indexFold?.apply(posedPositions, homeFront, 'knuckle', 3, Infinity, .09,
          THREE.MathUtils.degToRad(6) * (stroke?.frontApproach ?? 0));
      }
    }
    const bottomLoad = stroke?.bottomRelayLoad ?? 0;
    if (bottomLoad && this.bottomRelay) {
      this.bottomRelay.apply(posedPositions, bottomLoad, stroke?.bottomRingHold ?? 0, stroke?.bottomLayerRadians, stroke?.backCornerFrame);
      this.model.surfacePatch!.active |= surfaceRegion.bottomRelay;
    }
    if (indexPress && this.frontPress) {
      this.model.surfacePatch!.active |= surfaceRegion.frontPress;
      this.frontPress.apply(posedPositions, indexPress);
    }
    if (corner && this.frontNailRootFold) {
      if (corner < 1) buffers.scratch.set(posedPositions);
      // Preserve the material distance along the proximal phalanx as the web
      // opens. Couple the length correction to the adjacent skin folds.
      const approach = stroke?.upperCornerApproach ?? 0;
      const moving = 4 * approach * (1 - approach);
      // Tighten the proximal web as the curled pad settles on the corner.
      // An approaching finger still needs room to pass the upper rim.
      const seated = THREE.MathUtils.smootherstep(approach || corner, .8, 1);
      const maxStretch = 1.74 - .06 * seated;
      const crease = .105 + .01 * seated;
      for (let pass = 0; pass < 30; pass++) {
        // Shape the seated web, then let the last two passes redistribute skin
        // tension across the palm and phalanx with their length limits active.
        if (pass === 28) this.settleUpperCornerWeb(posedPositions, seated);
        this.limitShaftSpan(posedPositions, 1, 'index');
        this.limitStretch(posedPositions, this.frontNailRootEdges, maxStretch, 1);
        this.frontNailRootFold.preserveKnuckleArea(posedPositions, 1);
        this.frontNailRootFold.apply(posedPositions, 1, 'proximal', 6, .11, .09, crease);
      }
      if (moving) {
        for (let pass = 0; pass < 6; pass++)
          this.limitStretch(posedPositions, this.knuckleEdges.index, 1.8, moving, false, true);
        this.frontNailRootFold.preserveKnuckleArea(posedPositions, moving);
      }
      if (corner < 1) for (let i = 0; i < posedPositions.length; i++)
        posedPositions[i] = THREE.MathUtils.lerp(buffers.scratch[i], posedPositions[i], corner);
      // The approach blend also contains native MANO skin. Limit its final span.
      this.limitShaftSpan(posedPositions, stroke?.upperCornerSpan ?? corner, 'index');
      this.model.surfacePatch!.active |= surfaceRegion.relayJoints;
    }
    const frontSpanAdjusted = stroke?.frontIndexSpan && this.limitShaftSpan(posedPositions, 1, 'index', -Infinity, true);
    if (frontSpanAdjusted) this.model.surfacePatch!.active |= surfaceRegion.upperIndexWeb;
    this.closeWebSeams(posedPositions);
    this.updateNormals!();
    if (corner) this.smoothUpperCornerNormals(buffers.posedNormals, buffers.scratch, corner);
    kernels!.encode();
    if (this.active) {
      this.position.array.set(buffers.positions);
      this.normal.array.set(buffers.normals);
    } else {
      if (crease && creaseLoad) {
        for (const i of crease.positions)
          for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of crease.normals)
          for (let k = i; k < i + 3; k++) this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], creaseLoad);
      }
      if (arch) {
        for (const i of this.archPatch.positions)
          for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.archPatch.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], arch);
      }
      const jointWeight = Math.max(relayShape ?? 0, clearance, frontNail, corner);
      if (jointWeight) {
        for (const i of this.relayJointPatch.positions)
          for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.relayJointPatch.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], jointWeight);
      }
      if (relayShape || upperWeb || frontNail || frontSpanAdjusted) {
        for (const i of this.upperIndexPatch.positions)
          for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.upperIndexPatch.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], frontSpanAdjusted ? 1 : Math.max(relayShape ?? 0, upperWeb, frontNail));
      }
      if (webRelease && !clearance) {
        for (const i of this.firstWebPatch.positions)
          for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.firstWebPatch.normals)
          for (let k = i; k < i + 3; k++) this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], webRelease);
      }
      if (frontHinge) {
        for (const { offset } of this.frontMiddleHinge)
          for (let k = offset; k < offset + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.frontMiddleNormals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], frontHinge);
      }
      if (indexPress && this.frontPress) {
        for (const i of this.frontPress.offsets) for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.frontPress.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], indexPress);
      }
      if (bottomLoad && this.bottomRelay) {
        for (const i of this.bottomRelay.offsets) for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.bottomRelay.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], bottomLoad);
      }
      if (ulnar && this.ulnar) {
        for (const i of this.ulnar.offsets) for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.ulnar.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], ulnar);
      }
      if (sliceWeight) {
        for (const i of this.slicePatch.positions) for (let k = i; k < i + 3; k++) this.position.array[k] = buffers.positions[k];
        for (const i of this.slicePatch.normals) for (let k = i; k < i + 3; k++)
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], sliceWeight);
      }
      // Keep the original skin outside the active knuckle, including the
      // normals on all supporting fingers. Only normals need a one-ring halo.
      for (const name of strokeFingers) {
        const press = name === 'index' ? frontIndex : name === 'middle' ? frontMiddle : 0;
        const weight = Math.max(press, stroke?.[name] ?? 0, name === 'index' ? frontNail : 0);
        if (!weight) continue;
        const patch = this.knucklePatch[name];
        // The free ring finger only pre-shapes. Fade the knuckle correction
        // with its reach while preserving the palm side of the web.
        const contact = name === 'ring' && stroke?.preparingRing ? .4 * stroke.preparingRing
          : name === 'index' ? stroke?.parkedIndexContact ?? 1 : 1;
        for (const i of patch.positions) for (let k = i; k < i + 3; k++) {
          this.position.array[k] = contact === 1 ? buffers.positions[k]
            : THREE.MathUtils.lerp(this.savedPosition![k], buffers.positions[k], contact);
        }
        for (const i of patch.normals) for (let k = i; k < i + 3; k++) {
          this.normal.array[k] = THREE.MathUtils.lerp(this.savedNormal![k], buffers.normals[k], weight * contact);
        }
      }
    }
    this.position.needsUpdate = true;
    this.normal.needsUpdate = true;
    this.restored = false;
  }

  // Use the existing proximal skin weights for the roll left over at the PIP
  // hinge limit. Work around the actual MCP–PIP shaft in posed mesh space.
  private rollIndexSkin(positions: Float32Array, angle: number): void {
    const finger = this.model.fingers.index;
    this.meshInverse.copy(this.mesh!.matrixWorld).invert();
    const root = this.skinPosition.setFromMatrixPosition(finger.root.matrixWorld).applyMatrix4(this.meshInverse);
    this.rollAxis.setFromMatrixPosition(finger.mid.matrixWorld).applyMatrix4(this.meshInverse).sub(root).normalize();
    this.rollRotation.setFromAxisAngle(this.rollAxis, angle);
    const patch = this.knucklePatch.index.positions;
    for (let j = 0; j < patch.length; j++) {
      const i = patch[j];
      const p = this.current.fromArray(positions, i).sub(root).applyQuaternion(this.rollRotation).add(root);
      const weight = this.indexRollWeights[j];
      positions[i] += (p.x - positions[i]) * weight;
      positions[i + 1] += (p.y - positions[i + 1]) * weight;
      positions[i + 2] += (p.z - positions[i + 2]) * weight;
    }
  }

  /** Carry the proximal skin along the index. Smooth the shift itself so that
   * the gripping mesh keeps its cross section and its existing creases. */
  private limitIndexSlide(positions: Float32Array, baseline: Float32Array, weight: number, handoff: number): void {
    const mesh = this.mesh!, { index, middle } = this.model.fingers;
    const base = mesh.worldToLocal(index.root.getWorldPosition(this.shaftBase));
    const hinge = mesh.worldToLocal(index.mid.getWorldPosition(this.shaftHinge));
    const axis = this.shaftAxis.subVectors(hinge, base).normalize();
    const origin = base.dot(axis), hingeProjection = hinge.dot(axis), slide = this.shaftSlide;
    for (const marker of this.upperIndexShaft) {
      const p = this.current.fromArray(positions, marker.offset);
      // Bound the distance from the skinned web to the PIP in its starting
      // grip. Slide along the shaft to preserve its transverse profile.
      const projection = p.dot(axis);
      const along = hingeProjection - projection;
      const acrossSq = Math.max(0, hinge.distanceToSquared(p) - along * along);
      const allowance = marker.reach * 1.02;
      const excess = along - Math.sqrt(Math.max(0, allowance * allowance - acrossSq));
      slide[marker.offset / 3] = marker.weight * Math.max(0, origin + marker.minimum - projection, excess);
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const edge of this.upperIndexEdges) {
        const a = edge.a / 3, b = edge.b / 3;
        const delta = .32 * (slide[b] - slide[a]);
        slide[a] += edge.share * delta;
        slide[b] -= (1 - edge.share) * delta;
      }
    }

    // Use the moving middle fingertip to keep the pad-facing side of the
    // shaft on its collision-checked surface during contact and recovery.
    const pad = this.middleDistal;
    mesh.worldToLocal(middle.tip.getWorldPosition(pad.start));
    if (middle.tipOffset) pad.end.copy(middle.tipOffset);
    else pad.end.set(middle.segLens[2], 0, 0);
    mesh.worldToLocal(middle.tip.localToWorld(pad.end));
    const padLength = pad.distance();
    for (const { offset, facing } of this.upperIndexShaft) {
      const p = this.current.fromArray(positions, offset);
      const shift = slide[offset / 3] * weight * 1.32;
      let free = 1;
      if (facing && shift) {
        const before = pad.closestPointToPoint(p, true, this.nearestPad).distanceTo(p);
        const target = this.skinPosition.copy(p).addScaledVector(axis, shift);
        const after = pad.closestPointToPoint(target, true, this.nearestPad).distanceTo(target);
        free -= facing * (1 - THREE.MathUtils.smoothstep(Math.min(before, after) / padLength, .53, .86));
      }
      p.addScaledVector(axis, shift * free).toArray(positions, offset);
    }
    this.indexFold?.apply(positions, weight, 'proximal');
    for (let pass = 0; pass < 22; pass++)
      this.limitStretch(positions, this.upperIndexKnuckle, 1.16, weight, false, true);
    for (let pass = 0; pass < 5; pass++) {
      for (const { a, b, share } of this.upperIndexEdges) {
        const left = share * this.shaftSmoothing[a / 3], right = (1 - share) * this.shaftSmoothing[b / 3];
        for (let k = 0; k < 3; k++) {
          const delta = .35 * ((positions[b+k] - baseline[b+k]) - (positions[a+k] - baseline[a+k]));
          positions[a+k] += left * delta;
          positions[b+k] -= right * delta;
        }
      }
      this.limitStretch(positions, this.upperIndexKnuckle, 1.18, weight, false, true);
    }
    this.indexFold?.apply(positions, weight, 'pip');
    // Draw in the shared web as the middle pad takes load, then restore
    // its usual reach as the index settles into the low clearance pose.
    const reachRatio = .98 - .038 * (handoff * (1 - weight));
    for (let pass = 0; pass < 8; pass++) {
      this.limitStretch(positions, this.relaySpans, 1.16, weight, false, true);
      this.limitStretch(positions, this.knuckleEdges.middle, 1.2, weight, false, true);
      this.limitStretch(positions, this.upperIndexEdges, 1.23, weight, false, true);
      for (const marker of this.upperIndexShaft) {
        const p = this.current.fromArray(positions, marker.offset);
        const span = p.distanceTo(hinge), allowance = marker.reach * reachRatio;
        if (span <= allowance || !marker.web) continue;
        p.lerp(hinge, weight * marker.web * (1 - marker.facing) * (1 - allowance / span))
          .toArray(positions, marker.offset);
      }
      for (let sweep = 0; sweep < 9; sweep++)
        this.limitStretch(positions, this.upperIndexKnuckle, 1.15, weight, false, true);
    }
  }

  // Carry the proximal skin over the flexing skeleton after the web has
  // settled. Use a common offset through each crease to retain its shape.
  private seatIndexHinges(positions: Float32Array, weight: number): void {
    const { root, mid } = this.model.fingers.index;
    this.meshInverse.copy(this.mesh!.matrixWorld).invert().multiply(root.matrixWorld);
    const z = this.shaftBase.set(0, 0, 1).transformDirection(this.meshInverse);
    const x = this.shaftAxis.copy(mid.position).transformDirection(this.meshInverse);
    const length = this.shaftHinge.copy(mid.position).applyMatrix4(this.meshInverse)
      .distanceTo(this.current.setFromMatrixPosition(this.meshInverse));
    // Move the crease only into slack measured along the rigid shaft.
    // The transverse correction can still cover the joint while it flexes.
    let span = 0;
    for (const sample of this.indexShaftSamples)
      span += this.current.fromArray(positions, sample.offset).dot(x) * sample.weight;
    const axialTravel = THREE.MathUtils.clamp(this.indexShaftRestSpan - span, 0, length * .105);
    for (const { offset, palmar, hinge } of this.upperIndexShaft) {
      this.current.fromArray(positions, offset)
        .addScaledVector(z, length * weight * .075 * palmar)
        .addScaledVector(x, axialTravel * weight * hinge).toArray(positions, offset);
    }
  }

  private relaxMiddleKnuckle(positions: Float32Array, scratch: Float32Array, strength: number): void {
    // Reconstruct each vertex from its neighbours and the crease in the starting grip.
    this.middleKnuckleRotation();
    for (const { offset, neighbors, weight, rest } of this.gripDifferentials) {
      this.skinPosition.set(0, 0, 0);
      for (const next of neighbors) this.skinPosition.add(this.current.fromArray(positions, next));
      this.skinPosition.divideScalar(neighbors.length).add(this.current.copy(rest).applyQuaternion(this.creaseRotation));
      this.current.fromArray(positions, offset).lerp(this.skinPosition, strength * weight).toArray(scratch, offset);
    }
    // Use the same input surface for every vertex, including when scrubbing backwards.
    for (const { offset } of this.gripDifferentials) this.current.fromArray(scratch, offset).toArray(positions, offset);
  }

  private smoothReturnSkin(positions: Float32Array, strength: number, elapsedMs: number): void {
    // Filter the correction relative to the current MANO surface. Material edges
    // are projected again afterwards; neither a phalanx nor a fingertip is delayed.
    const dt = this.lastUpperReturnMs === undefined ? Infinity : elapsedMs - this.lastUpperReturnMs;
    this.lastUpperReturnMs = elapsedMs;
    // Integrate an input varying linearly across the frame, including long
    // playback frames. A seek or a new return starts with the current shape.
    const interval = dt >= 0 && dt <= 50 ? dt / 3 : Infinity;
    const history = Math.exp(-interval);
    const ramp = interval > 0 ? -Math.expm1(-interval) / interval : 1;
    for (const sample of this.returnSkin) {
      this.current.fromArray(positions, sample.offset).sub(sample.source);
      sample.filtered.multiplyScalar(history).addScaledVector(sample.previous, ramp - history)
        .addScaledVector(this.current, 1 - ramp);
      sample.previous.copy(this.current);
      this.current.lerp(sample.filtered, sample.influence * strength).add(sample.source).toArray(positions, sample.offset);
    }
  }

  private middleKnuckleRotation(): void {
    this.meshInverse.copy(this.mesh!.matrixWorld).invert().multiply(this.model.fingers.middle.root.matrixWorld);
    this.creaseRotation.setFromRotationMatrix(this.meshInverse.extractRotation(this.meshInverse));
  }

  // Use the middle finger's own material around the MCP. Including the
  // neighbouring index web here would pull its parked fingertip out of shape.
  private captureRelayKnuckle(point: (offset: number) => THREE.Vector3): void {
    const mesh = this.mesh!, middle = this.model.fingers.middle;
    const knuckle = mesh.worldToLocal(middle.root.getWorldPosition(new THREE.Vector3()));
    const knuckleRadius = .62 * knuckle.distanceTo(mesh.worldToLocal(middle.mid.getWorldPosition(this.shaftHinge)));
    const count = this.position!.count;
    const mask = new Float32Array(count);
    const mobility = new Map<number, number>();
    for (const offset of this.relayJointPatch.positions) {
      if (point(offset).distanceTo(knuckle) >= knuckleRadius) continue;
      const vertex = offset / 3, first = 4 * vertex;
      let owner = first;
      for (let k = first + 1; k < first + 4; k++)
        if (this.influenceWeights[k] > this.influenceWeights[owner]) owner = k;
      if (!mesh.skeleton.bones[this.influenceBones[owner]].name.startsWith('middle-')) continue;
      let indexWeight = 0;
      for (let k = first; k < first + 4; k++)
        if (mesh.skeleton.bones[this.influenceBones[k]].name.startsWith('index-')) indexWeight += this.influenceWeights[k];
      mobility.set(offset, 1 - THREE.MathUtils.smoothstep(indexWeight, .045, .13));
      mask[vertex] = 1;
    }
    const weld = Array.from({ length: count }, (_, i) => i);
    for (const { source, copy } of this.webSeams) weld[copy / 3] = source / 3;
    // A moving corner can fold a triangle over a stationary edge at the rim.
    // Include its one-ring when measuring creases, keeping the rim pinned.
    for (const { a, b } of this.relayJointEdges) {
      if (mobility.has(a)) mask[b / 3] = 1;
      if (mobility.has(b)) mask[a / 3] = 1;
    }
    this.middleKnuckleFold = new IndexSkinFold(mesh.geometry.index!, weld, mask, mask, mobility);
    this.middleKnuckleFold.capture(point, THREE.MathUtils.degToRad(24));
    // As both fingers return, let the web move on both sides of the crease.
    // Keep a floor on face area so shortening the edges does not pinch it shut.
    const unloadedMobility = new Map<number, number>();
    for (const [offset, weight] of mobility) unloadedMobility.set(offset, 2 + weight);
    this.middleKnuckleFold.captureGripArea(mesh.geometry.index!, weld, unloadedMobility, point, 0.392);
    this.unloadedKnuckleEdges.length = 0;
    this.middleKnuckleEdges.length = 0;
    for (const edge of this.relayJointEdges) {
      edge.gripRest = point(edge.a).distanceTo(point(edge.b));
      const a = mobility.get(edge.a), b = mobility.get(edge.b);
      if (a === undefined || b === undefined) continue;
      // Under load, the edge next to the index can be pinned at both ends.
      // Give each end some mobility as the nail unloads, preserving the
      // original bias toward the middle finger's own material.
      const left = unloadedMobility.get(edge.a)!, right = unloadedMobility.get(edge.b)!;
      this.unloadedKnuckleEdges.push({ ...edge, share: left / (left + right) });
      if (a + b > 0)
        this.middleKnuckleEdges.push({ ...edge, share: a / (a + b) });
    }
    this.gripDifferentials.length = 0;
    const neighborsByVertex = new Map<number, number[]>();
    for (const { a, b } of this.unloadedKnuckleEdges) {
      if (!neighborsByVertex.has(a)) neighborsByVertex.set(a, []);
      if (!neighborsByVertex.has(b)) neighborsByVertex.set(b, []);
      neighborsByVertex.get(a)!.push(b);
      neighborsByVertex.get(b)!.push(a);
    }
    this.middleKnuckleRotation();
    this.creaseRotation.invert();
    for (const [offset, neighbors] of neighborsByVertex) {
      const rest = new THREE.Vector3();
      for (const next of neighbors) rest.add(point(next));
      rest.divideScalar(neighbors.length).sub(point(offset)).negate().applyQuaternion(this.creaseRotation);
      // Fade the correction toward the rim shared with the next finger joint.
      const weight = 1 - .35 * THREE.MathUtils.smoothstep(point(offset).distanceTo(knuckle) / knuckleRadius, .5, 1);
      this.gripDifferentials.push({ offset, neighbors, weight, rest });
    }
    this.knuckleEdgesByGripLength = this.unloadedKnuckleEdges.slice().sort((a, b) => b.gripRest! - a.gripRest!);
  }

  // The skin on the thumb side of the MCP compresses into the web when the
  // index seats on U8. Restore a rounded cross-section around the base of the
  // phalanx. The correction is transverse, so it cannot lengthen the shaft.
  private settleUpperCornerWeb(positions: Float32Array, seated: number): void {
    const mesh = this.mesh!, { index, middle } = this.model.fingers;
    const root = mesh.worldToLocal(index.root.getWorldPosition(this.shaftBase));
    const hinge = mesh.worldToLocal(index.mid.getWorldPosition(this.shaftHinge));
    const length = root.distanceTo(hinge);
    const axis = this.shaftAxis.subVectors(hinge, root).normalize();
    const outward = mesh.worldToLocal(middle.root.getWorldPosition(this.skinPosition));
    outward.subVectors(root, outward);
    outward.addScaledVector(axis, -outward.dot(axis)).normalize();
    // Center the correction on the phalanx side of the web. The free rim
    // tapers to zero as the index rolls onto the corner sticker.
    const center = hinge.copy(root).addScaledVector(axis, .14 * length).addScaledVector(outward, .11 * length);
    for (const { offset, weight } of this.cornerWeb) {
      const p = this.current.fromArray(positions, offset);
      const radius = p.distanceTo(center) / length;
      const influence = 1 - THREE.MathUtils.smootherstep(radius, .04, .28);
      p.addScaledVector(outward, (.085 - .035 * seated) * length * weight * influence).toArray(positions, offset);
    }
  }

  // The inside of the MCP spans both finger- and wrist-weighted triangles.
  // Average their posed surface normals before encoding back into each bone frame.
  private smoothUpperCornerNormals(normals: Float32Array, scratch: Float32Array, load: number): void {
    for (let pass = 0; pass < 40; pass++) {
      for (const { offset, neighbors, weight } of this.cornerWeb) {
        const mean = this.current.set(0, 0, 0);
        for (const n of neighbors) {
          mean.x += normals[n];
          mean.y += normals[n + 1];
          mean.z += normals[n + 2];
        }
        const n = this.skinPosition.set(normals[offset], normals[offset + 1], normals[offset + 2])
          .lerp(mean.normalize(), .72 * weight * load).normalize();
        scratch[offset] = n.x;
        scratch[offset + 1] = n.y;
        scratch[offset + 2] = n.z;
      }
      for (const { offset } of this.cornerWeb) {
        normals[offset] = scratch[offset];
        normals[offset + 1] = scratch[offset + 1];
        normals[offset + 2] = scratch[offset + 2];
      }
    }
    this.closeWebSeams(normals);
  }

  // Use the starting grip as the reference for the skin shared by the MCP and web.
  private captureFrontNailRoot(point: (offset: number) => THREE.Vector3): void {
    const mesh = this.mesh!, index = this.model.fingers.index;
    const root = mesh.worldToLocal(index.root.getWorldPosition(new THREE.Vector3()));
    const pip = mesh.worldToLocal(index.mid.getWorldPosition(new THREE.Vector3()));
    const length = root.distanceTo(pip), mobility = new Map<number, number>();
    const mask = new Float32Array(this.welded.length);
    const web = new Set(this.strokeCreases.web?.positions);
    for (const offset of [...this.relayJointPatch.positions, ...web]) {
      const i = offset / 3;
      if (this.welded[i] !== i) continue;
      let influence = 0, held = 0;
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const name = mesh.skeleton.bones[this.influenceBones[k]].name;
        if (name.startsWith('index-')) influence += this.influenceWeights[k];
        if (name.startsWith('middle-') || name.startsWith('thumb-')) held += this.influenceWeights[k];
      }
      const distance = Math.min(point(offset).distanceTo(root), point(offset).distanceTo(pip)) / length;
      const weight = (1 - THREE.MathUtils.smoothstep(distance, .65, 1.04))
        * (1 - THREE.MathUtils.smoothstep(held, .12, .65))
        * (web.has(offset) ? 1 : THREE.MathUtils.smoothstep(influence, .06, .55));
      if (weight > 0) mobility.set(offset, weight);
    }
    this.cornerWeb.length = 0;
    for (const [offset, neighbors] of this.frontWebNeighbors) {
      const distance = point(offset).distanceTo(root) / length;
      if (distance >= 1.05 || !neighbors.length) continue;
      let held = 0;
      const first = 4 * (offset / 3);
      for (let k = first; k < first + 4; k++) {
        const name = mesh.skeleton.bones[this.influenceBones[k]].name;
        if (name.includes('finger') && !name.startsWith('index-')) held += this.influenceWeights[k];
      }
      const weight = (1 - THREE.MathUtils.smootherstep(distance, .45, 1.05))
        * (1 - THREE.MathUtils.smootherstep(held, .02, .45));
      if (weight) this.cornerWeb.push({ offset, neighbors, weight });
    }
    this.frontNailRootEdges.length = 0;
    const faces = mesh.geometry.index!;
    const seen = new Set<number>();
    for (let i = 0; i < faces.count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const u = this.welded[faces.getX(i + k)];
        const v = this.welded[faces.getX(i + (k + 1) % 3)];
        const a = 3 * u, b = 3 * v;
        const wa = mobility.get(a) ?? 0, wb = mobility.get(b) ?? 0;
        if (wa + wb === 0) continue;
        const id = Math.min(u, v) * mask.length + Math.max(u, v);
        if (seen.has(id)) continue;
        seen.add(id);
        mask[u] = mask[v] = 1;
        this.frontNailRootEdges.push({ a, b, rest: point(a).distanceTo(point(b)), share: wa / (wa + wb) });
      }
    }
    this.frontNailRootFold = new IndexSkinFold(faces, this.welded, mask, mask, mobility);
    this.frontNailRootFold.capture(point, THREE.MathUtils.degToRad(14));
    this.frontNailRootFold.captureGripArea(faces, this.welded, mobility, point, .52);
  }

  // Capture the uncompressed cross sections in each phalanx's grip frame.
  // Taper the correction across the joints, leaving the working pad free.
  private captureIndexShaftSkin(point: (offset: number) => THREE.Vector3): void {
    this.indexShaftSkin.length = 0;
    const mesh = this.mesh!, finger = this.model.fingers.index;
    const gripRoot = mesh.worldToLocal(finger.root.getWorldPosition(new THREE.Vector3()));
    const proximalAxis = mesh.worldToLocal(finger.mid.getWorldPosition(new THREE.Vector3())).sub(gripRoot);
    proximalAxis.divideScalar(proximalAxis.lengthSq());
    const wideMask = new Float32Array(this.welded.length);
    this.wideIndexMobility = wideMask;
    const wideMobility = new Map<number, number>();
    for (const [bone, next] of [[finger.root, finger.mid], [finger.mid, finger.tip]]) {
      const toBone = this.meshInverse.copy(bone.matrixWorld).invert().multiply(mesh.matrixWorld);
      const axis = next.position.clone().divideScalar(next.position.lengthSq());
      const samples = [];
      for (const offset of this.relayJointPatch.positions) {
        const i = offset / 3;
        if (this.welded[i] !== i) continue;
        let ownership = 0;
        for (let k = i * 4; k < i * 4 + 4; k++) {
          const joint = mesh.skeleton.bones[this.influenceBones[k]];
          if (joint.name.startsWith('index-finger-')) ownership += this.influenceWeights[k];
        }
        const local = point(offset).clone().applyMatrix4(toBone);
        const along = local.dot(axis);
        const weight = THREE.MathUtils.smoothstep(ownership, .10, .72)
          * THREE.MathUtils.smoothstep(along, -.24, .24) * (1 - THREE.MathUtils.smoothstep(along, .78, 1.23));
        if (weight) {
          const fromRoot = this.current.copy(point(offset)).sub(gripRoot).dot(proximalAxis);
          const wideWeight = weight * THREE.MathUtils.smoothstep(fromRoot, .23, .58);
          samples.push({ offset, local, weight, wideWeight });
          if (wideWeight) {
            wideMask[i] = Math.max(wideMask[i], wideWeight);
            wideMobility.set(offset, wideMask[i]);
          }
        }
      }
      this.indexShaftSkin.push({ bone, axis: axis.normalize(), samples });
    }
    this.wideIndexFold = new IndexSkinFold(mesh.geometry.index!, this.welded, wideMask, wideMask, wideMobility);
    this.wideIndexFold.capture(point, THREE.MathUtils.degToRad(16));
  }

  // Follow the same two material rings on each proximal phalanx. Only correct
  // longitudinal extension; preserve the cross section, the pad and the nail.
  private captureRelayShafts(point: (offset: number) => THREE.Vector3): void {
    const mesh = this.mesh!;
    this.relayShaftLimits.length = 0;
    for (const name of ['index', 'middle'] as const) {
      const digit = this.model.fingers[name];
      const root = mesh.worldToLocal(digit.root.getWorldPosition(new THREE.Vector3()));
      const axis = mesh.worldToLocal(digit.mid.getWorldPosition(new THREE.Vector3())).sub(root);
      const length = axis.length();
      axis.normalize();
      const bands: number[][] = [[], []];
      const patch = new Set(this.knucklePatch[name].positions);
      if (name === 'index') for (const offset of this.upperIndexPatch.positions) patch.add(offset);
      const slides = new Map<number, number>();
      const fixedKnuckleSlides = new Map<number, number>();
      for (let i = 0; i < this.position!.count; i++) {
        let ownership = 0, dominant = 0;
        for (let j = 0; j < 4; j++) {
          const k = 4 * i + j;
          if (this.influenceWeights[k] > this.influenceWeights[4 * i + dominant]) dominant = j;
          if (mesh.skeleton.bones[this.influenceBones[k]].name === name + '-finger-phalanx-proximal')
            ownership += this.influenceWeights[k];
        }
        if (!ownership) continue;
        const offset = i * 3;
        const u = this.current.subVectors(point(offset), root).dot(axis) / length;
        if (mesh.skeleton.bones[this.influenceBones[4 * i + dominant]].name === name + '-finger-phalanx-proximal') {
          if (u > .08 && u < .38) bands[0].push(offset);
          if (u > .62 && u < .92) bands[1].push(offset);
        }
        const taper = THREE.MathUtils.smoothstep(u, -.35, .08) * (1 - THREE.MathUtils.smoothstep(u, .92, 1.32));
        if (!patch.has(offset) || !taper) continue;
        const mobility = taper * THREE.MathUtils.smoothstep(ownership, .12, .72);
        slides.set(offset, (name === 'middle' ? THREE.MathUtils.smoothstep(u, .38, .75) : u - .5) * mobility);
        // For a single front flick, leave the seated MCP and web in place.
        if (name === 'index' && u > .5) fixedKnuckleSlides.set(offset, THREE.MathUtils.smoothstep(u, .5, .85) * mobility);
      }
      if (!bands[0].length || !bands[1].length) continue;
      const samples = bands.flatMap((offsets, i) => offsets.map(offset => ({ offset, weight: (2 * i - 1) / offsets.length })));
      const rest = samples.reduce((sum, s) => sum + s.weight * point(s.offset).dot(axis), 0);
      for (const profile of [slides, fixedKnuckleSlides]) {
        const response = samples.reduce((sum, s) => sum + s.weight * (profile.get(s.offset) ?? 0), 0);
        if (response > 0) this.relayShaftLimits.push({ name, samples, rest, response, fixedKnuckle: profile === fixedKnuckleSlides,
          skin: Array.from(profile, ([offset, slide]) => ({ offset, slide })) });
      }
    }
  }

  private limitWebReach(positions: Float32Array, pivot: THREE.Vector3, ratio: number, weight: number): void {
    for (const { offset, rest } of this.relayWebReach) {
      const delta = this.current.fromArray(positions, offset).sub(pivot);
      const reach = delta.length(), limit = ratio * rest;
      if (reach > limit)
        delta.multiplyScalar(THREE.MathUtils.lerp(1, limit / reach, weight)).add(pivot).toArray(positions, offset);
    }
  }

  private limitShaftSpan(positions: Float32Array, weight: number, finger?: 'index' | 'middle', minimumRatio = -Infinity, fixedKnuckle = false): boolean {
    let adjusted = false;
    this.closeWebSeams(positions);
    for (const limit of this.relayShaftLimits) {
      const { name, samples, rest, response, skin } = limit;
      if (fixedKnuckle !== limit.fixedKnuckle || finger && name !== finger) continue;
      const { root, mid } = this.model.fingers[name];
      this.meshInverse.copy(this.mesh!.matrixWorld).invert().multiply(root.matrixWorld);
      const axis = this.shaftAxis.copy(mid.position).transformDirection(this.meshInverse);
      let span = 0;
      for (const sample of samples) span += this.current.fromArray(positions, sample.offset).dot(axis) * sample.weight;
      // A single index clearing the front corner can also bunch up on return.
      const target = THREE.MathUtils.clamp(span, minimumRatio * rest, rest);
      if (span === target) continue;
      adjusted = true;
      const correction = (span - target) * weight / response;
      for (const { offset, slide } of skin)
        this.current.fromArray(positions, offset).addScaledVector(axis, -correction * slide).toArray(positions, offset);
    }
    return adjusted;
  }

  private settleUpperRelay(positions: Float32Array, weight: number): void {
    // Alternate length and angle projection: either constraint on its own
    // can leave a narrow triangle stretched or folded into its neighbour.
    for (let pass = 0; pass < 4; pass++) {
      for (let sweep = 0; sweep < 8; sweep++)
        this.limitStretch(positions, this.middleRelayEdges, 1.28, weight, false, true);
      this.relayFold?.apply(positions, weight, 'proximal', 4);
    }
    this.restoreKnuckleCurvature(positions, 'middle', weight, false, this.middleShaft, 16);
    for (const limit of [1.30, 1.45, 1.58])
      for (let pass = 0; pass < 6; pass++)
        this.limitStretch(positions, this.middleRelayEdges, limit, weight, false, true);
    for (let pass = 0; pass < 10; pass++)
      this.limitStretch(positions, this.upperIndexKnuckle, 1.16, weight, false, true);
    this.relayFold?.apply(positions, weight, 'proximal', 8);
    for (let pass = 0; pass < 16; pass++)
      this.limitStretch(positions, this.middleRelayEdges, 1.65, weight, false, true);
    this.relayFold?.apply(positions, weight, 'proximal', 2);
    for (let pass = 0; pass < 6; pass++)
      this.limitStretch(positions, this.upperIndexKnuckle, 1.22, weight, false, true);
  }

  private limitPalmLength(positions: Float32Array): void {
    // On the palm-up side, tether the raised arch to its heel. The flatter
    // palm-down side distributes tension across shorter material strips.
    const up = .65 * this.upWeight, down = .30 * (this.volumeWeight - this.upWeight);
    // Restrain excess longitudinal slide against the posed rigid ray. Keep
    // transverse cupping and the height of the dorsal and palmar surfaces.
    for (const ray of this.palmRays) {
      const transform = this.boneMatrices[ray.bone];
      const base = this.skinPosition.copy(ray.base).applyMatrix4(transform);
      const axis = this.current.copy(ray.axis).transformDirection(transform);
      for (const { index: i, projection, weight } of ray.skin) {
        const along = (positions[i] - base.x) * axis.x + (positions[i+1] - base.y) * axis.y
          + (positions[i+2] - base.z) * axis.z;
        const slip = along - projection, allowance = ray.length * .045;
        const correction = (slip - THREE.MathUtils.clamp(slip, -allowance, allowance))
          * Math.min(1, 6 * weight) * this.volumeWeight;
        positions[i] -= correction * axis.x;
        positions[i+1] -= correction * axis.y;
        positions[i+2] -= correction * axis.z;
      }
    }
    for (let pass = 0; pass < (up ? 12 : 5); pass++) {
      if (up) this.limitStretch(positions, this.heelSpans, 1.04, up, true);
      const stripWeight = pass < 6 ? down : 0;
      if (pass < 3) this.limitStretch(positions, this.palmStrips, 1.045, stripWeight + .16 * up);
      this.limitStretch(positions, this.palmEdges, 1.08, up + stripWeight);
    }
  }

  private limitStretch(positions: Float32Array, edges: SkinEdge[], ratio: number, weight: number,
    fixedHeel = false, fromGrip = false, softRange = 0): void {
    for (const { a, b, rest, gripRest, share } of edges) {
      const dx = positions[b] - positions[a], dy = positions[b+1] - positions[a+1], dz = positions[b+2] - positions[a+2];
      const lengthSq = dx*dx + dy*dy + dz*dz, maxLength = ratio * (fromGrip ? gripRest ?? rest : rest);
      if (lengthSq <= maxLength * maxLength) continue;
      const strain = 1 - maxLength / Math.sqrt(lengthSq);
      // For returning skin, bring the correction in smoothly as an edge becomes taut.
      const excess = weight * strain * (softRange ? strain / (strain + softRange) : 1);
      const left = excess * share, right = fixedHeel ? 0 : excess * (1 - share);
      positions[a] += left * dx; positions[a+1] += left * dy; positions[a+2] += left * dz;
      positions[b] -= right * dx; positions[b+1] -= right * dy; positions[b+2] -= right * dz;
    }
  }

  private relaxEdges(positions: Float32Array, edges: SkinEdge[], weight: number, mode: keyof typeof edgeLimits = 'web', limitSlice = false): void {
    // A fixed palm transfers the F stroke through the MCP. Converge the
    // local material lengths more tightly while the pad and nail stay pinned.
    const { min, max, passes, strength, useGrip } = edgeLimits[mode];
    for (let pass = 0; pass < passes; pass++) {
      for (const edge of edges) {
        const { a, b, share } = edge;
        const rest = useGrip ? edge.gripRest ?? edge.rest : edge.rest;
        const dx = positions[b] - positions[a], dy = positions[b+1] - positions[a+1], dz = positions[b+2] - positions[a+2];
        const length = Math.sqrt(dx*dx + dy*dy + dz*dz);
        if (length < 1e-10) continue;
        const target = THREE.MathUtils.clamp(length, min * rest, max * rest);
        const correction = (1 - target / length) * strength * weight;
        if (!correction) continue;
        const left = correction * share, right = correction * (1 - share);
        positions[a] += left * dx; positions[a+1] += left * dy; positions[a+2] += left * dz;
        positions[b] -= right * dx; positions[b+1] -= right * dy; positions[b+2] -= right * dz;
      }
      if (limitSlice) this.limitSliceTravel(positions);
    }
  }

  private restoreKnuckleCurvature(positions: Float32Array, finger: StrokeFinger, weight: number, limitGrip: boolean,
    rings = this.knuckleRings[finger], passes = limitGrip ? 32 : 64): void {
    const { linear, volume, rigid, blendOffsets } = this.kernels!.buffers;
    for (const ring of rings) {
      ring.posedOffset.set(0, 0, 0);
      addRotatedEdge(ring.posedOffset, ring.restOffset, rigid[ring.center / 3] ? linear : volume, ring.blend);
      for (let k = 0; k < ring.neighbors.length; k++) {
        const vertex = ring.neighbors[k] / 3;
        addRotatedEdge(ring.posedOffset, ring.restEdges[k], rigid[vertex] ? linear : volume, blendOffsets[vertex]);
      }
    }
    // Transport the local curvature with the bone rotation. The pad, nail
    // and adjacent fingers provide fixed boundary positions for this patch.
    for (let pass = 0; pass < passes; pass++) {
      for (const { center, neighbors, posedOffset, weight: mobility } of rings) {
        let x = 0, y = 0, z = 0;
        for (const j of neighbors) { x += positions[j]; y += positions[j+1]; z += positions[j+2]; }
        const w = .8 * weight * mobility;
        positions[center] += w * (x / neighbors.length + posedOffset.x - positions[center]);
        positions[center+1] += w * (y / neighbors.length + posedOffset.y - positions[center+1]);
        positions[center+2] += w * (z / neighbors.length + posedOffset.z - positions[center+2]);
      }
    }
    // A fixed-palm press also needs its calibrated material lengths. During
    // a free hook, projecting those lengths last can pinch the moving web.
    if (limitGrip) this.relaxEdges(positions, this.gripEdges[finger], weight, 'grip');
  }

  private closeWebSeams(positions: Float32Array): void {
    for (const { copy, source } of this.webSeams) {
      positions[copy] = positions[source]; positions[copy+1] = positions[source+1]; positions[copy+2] = positions[source+2];
    }
  }

  private updateBlends(): void {
    const kernels = this.kernels!;
    const { joints, bone } = kernels.buffers;
    for (let i = 0; i < this.boneMatrices.length; i++) {
      packAffine(this.boneMatrices[i], bone, i * 12);
      const q = this.realBones[i], d = this.dualBones[i], scale = this.scaleBones[i];
      const o = i * 11;
      joints[o] = q.x; joints[o + 1] = q.y; joints[o + 2] = q.z; joints[o + 3] = q.w;
      joints[o + 4] = d.x; joints[o + 5] = d.y; joints[o + 6] = d.z; joints[o + 7] = d.w;
      joints[o + 8] = scale.x; joints[o + 9] = scale.y; joints[o + 10] = scale.z;
    }
    kernels.blend();
  }
}

// Packed 3x4 skin transform. An edge is a direction, so translation drops out.
function addRotatedEdge(sum: THREE.Vector3, edge: THREE.Vector3, matrix: Float64Array, m: number): void {
  const { x, y, z } = edge;
  sum.x += matrix[m] * x + matrix[m+1] * y + matrix[m+2] * z;
  sum.y += matrix[m+4] * x + matrix[m+5] * y + matrix[m+6] * z;
  sum.z += matrix[m+8] * x + matrix[m+9] * y + matrix[m+10] * z;
}

function packAffine(matrix: THREE.Matrix4, output: Float64Array, offset: number): void {
  const e = matrix.elements;
  for (let row = 0; row < 3; row++) {
    const o = offset + row * 4;
    output[o] = e[row]; output[o+1] = e[row+4]; output[o+2] = e[row+8]; output[o+3] = e[row+12];
  }
}
