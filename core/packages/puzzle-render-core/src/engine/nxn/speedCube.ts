import {
  Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Camera, type Object3D, type Texture,
} from 'three';
import { hasAnchor, inspectionKind, removableSkin, type InspectionPart } from './inspection';
import { weiPoPorts } from './layerCharge';
import { hasSolarWeb } from './layerMold';
import { layerContactDefines } from './layerContact';
export { canSpreadPart, inspectableParts, inspectionParts, removableSkin, type InspectionPart } from './inspection';
export { previewCornerCut } from './cornerCut';
import { FACE, SIZE, supportsSpeedOrder, type SpeedOrder } from '../define';
import { SpeedAssemblyGroup } from '../speedAssembly';
import { factoryResponse, hasSpareFeet, increasingTravel, tipResponse, turnResponse, type FactoryHardware, type TurnResponse } from '../turnFeel';
export * as workshop from '../workshop';
export { suspensionSurfaces } from './workshopMold';
export { factoryPlastics, factoryScaleColors } from './factoryThreeMaterials';
export { innerTravel, usesStarDial } from './factoryThreeCenter';
export { factoryDegrees, fourDiscSeat, hasMetaHousing, hasSpareFeet, increasingTravel, factoryForces, factoryResponse, tipResponse, type FactorySurface, type FactoryHardware, type TurnResponse } from '../turnFeel';
import type ClockBoard from '../clock/clockBoard';
import { SpeedClock } from '../clock/speedClock';
import type FtoCube from '../fto/FtoCube';
import { buildSpeedFto } from '../fto/speedFto';
import type Sq1Cube from '../sq1/Sq1Cube';
import { buildSpeedSq1 } from '../sq1/speedSq1';
import type MegaminxCube from '../mega/MegaminxCube';
import { buildSpeedMega } from '../mega/speedMega';
import type PyraCube from '../pyra/PyraCube';
import type SkewbCube from '../skewb/SkewbCube';
import { buildSpeedPyra } from '../pyra/speedPyra';
import { buildSpeedSkewb } from '../skewb/speedSkewb';
import { SpeedMirror } from '../mirror/speedMirror';
import type Cube from './cube';
import {
  CAP_CROWN, stickerHeight, hasWeightCover, layerHardware, layerMechanism, makeSpeedGeometry, speedBasis, speedDirection, speedKind, type SpeedMold,
} from './speedCubeGeometry';
import { yjHousing } from './factoryThreeYJ';
import { factoryThree, factoryPorts } from './factoryThree';
import { sameMold, type Circuit } from '../workshop';
import { hubSurface, workshopMold, workshopPaint } from './workshopMold';
import { WorkshopMagnets } from './workshopMagnets';
import { chargingPorts, hardwareFor } from './speedHardware';
import type { HardwareMold } from './hardwareMold';
import { moyuTravel } from './moyuCam';
export { moyuCrest } from './moyuCam';
import { camLevel, maglevMechanism } from './maglevMechanism';
import { maglevResponse, maglevSettings, tuningProfile, type HardwareModel, type MaglevSettings } from './maglev';
export {
  AOLONG_DEFAULT, MAGLEV_DEFAULT, HARDWARE_MODELS, maglevClearance, maglevSettings, maglevResponse,
  tuningProfile, tuningForces, type MaglevSettings, type HardwareModel,
} from './maglev';
import { WeiLongGuide, type WeiLongLight } from './weilongGuide';
export { cancelWeiLongPractice, cueWeiLong, practiceWeiLong, weiLongShortcuts, WEILONG_LIGHTS, type WeiLongLight } from './weilongGuide';
import { weiLongVersion, type WeiLongId } from './weiLongVersions';
export { WEILONG_VERSIONS, weiLongVersion, type WeiLongId, type WeiLongVersion } from './weiLongVersions';
import { faceOutline, type FaceOutline } from './faceOutline';
import { GES } from './gan16';
export { GES as gan16Surfaces } from './gan16';
import { gan17Shell } from './gan17';
import { LABEL_BASE, LATCH, PAD, POM, speedDimensions } from './speedMold';
import { configureSurface } from '../speedSurface';
import { abs, aolongAbs, BodyTexture, defaultInk, facePigments, gan16Abs, mirroredAbs, speedMaterial, updateHardwarePaint } from './speedCubeMaterial';

export function factoryPose(hw: FactoryHardware): MaglevSettings {
  return {
    travel: hw.travel, tension: hw.tension, magnet: hw.magnet, edgeMagnet: hw.edge, cap: hw.cap, screwTurns: hw.screwTurns,
    repulsion: hw.mechanism.includes('repelling') || hw.mechanism === 'magdrive',
    spring: !hw.mechanism.startsWith('maglev') && hw.mechanism !== 'magdrive',
  };
}

type StampPosition = { row?: number; column?: number; width?: number; rotation?: number };

export interface SpeedCubeOptions {
  finish: 'stock' | 'uv' | 'matte';
  /** 0 is assembled, 1 fully separated. */
  spread: number;
  maglev?: MaglevSettings;
  factory?: FactoryHardware;
  /** Transient view of a single bank of magnets in the CubeRoot workshop. */
  magnetView?: Circuit;
  /** One face of the included transparent sticker sheet. Owned by the caller. */
  print?: Texture;
  /** Print directly on the moving part. NxN indices start at the back left of U. */
  /** patch is the width of the faint print surround in mask-width units. */
  decal?: StampPosition & { texture: Texture; tint?: number; patch?: number; reverse?: StampPosition };
  light?: WeiLongLight;
  uncap?: boolean;
  bare?: boolean;
  part?: InspectionPart;
}

/** Only model-specific advertisements identify a mold. WCU_MY3 and
 * QY-QYSC are protocol families shared by multiple products. */
export function liveSpeedCubeOptions(deviceName?: string | null, finish?: 'original' | 'uv' | 'matte'): SpeedCubeOptions | null {
  const name = deviceName?.trim() ?? '';
  const model = /^GAN[ _-]*16[ _-]*ui(?=$|[ _(-]|[0-9a-f]{4}$)/i.test(name) ? 'gan16-ui'
    : /^XMD-TornadoV4-i(?:$|[-_ (])/i.test(name) ? 'tornado-v4-ai' : undefined;
  if (model) return { finish: finish === 'matte' ? 'matte' : 'uv', spread: 0, maglev: maglevSettings({ model }) };
  return finish && finish !== 'original' ? { finish, spread: 0 } : null;
}

const axes = ['x', 'y', 'z'] as const;
const paint = ['paintX', 'paintY', 'paintZ'];

function binding(cube: Cube, order: SpeedOrder, index: number, bodyId: number, dimensions: FaceOutline = speedDimensions[order]) {
  const basis = speedBasis(index, order);
  const slots = bodyId < 0 ? [] : paint.map((_, channel) => {
    const p = new Vector3().setFromMatrixColumn(basis, channel);
    const face = p.x ? (p.x > 0 ? FACE.R : FACE.L) : p.y ? (p.y > 0 ? FACE.U : FACE.D)
      : (p.z > 0 ? FACE.F : FACE.B);
    return cube.instancedRenderer.stickerSlots.findIndex(s => s.cubeletInitial === index && s.face === face);
  });
  const { half, cut, corner, wing, center } = dimensions;
  const kind = speedKind(index, order);
  const active = (v: number) => Math.abs(v) === (order - 1) / 2;
  const p = speedDirection(index, order);
  const pitch = 2 * cut / Math.max(1, order - 2);
  const coord = (v: number) => active(v) ? Math.sign(v) * (half + cut) / 2 : v * pitch;
  const home = new Vector3(coord(p.x), coord(p.y), coord(p.z));
  const outer = (v: number) => active(v) ? Math.sign(v) : 0;
  return {
    kind, index, basis, slots, bodyId, home, direction: home.clone().normalize(),
    localCenter: home.clone().applyMatrix4(basis.clone().transpose()),
    faces: new Vector3(outer(p.x), outer(p.y), outer(p.z)),
    radius: kind === 'center'
      ? order >= 5 && p.lengthSq() === ((order - 1) / 2) ** 2 ? dimensions.hub ?? pitch * .385 : center
      : kind === 'edge' ? wing : corner,
  };
}

// Three stores instance data at float precision. Avoid issuing a new upload
// (and invalidating the stationary scene used by the image exporter) on orbit.
function setPose(mesh: InstancedMesh, index: number, m: Matrix4) {
  const values = mesh.instanceMatrix.array;
  for (let j = 0; j < 16; j++) {
    if (values[index * 16 + j] !== Math.fround(m.elements[j])) {
      mesh.setMatrixAt(index, m);
      return true;
    }
  }
  return false;
}

// Keep the same vertices for the kinematics. Only partition triangle
// indices, so contacts, circuit boards and poles render before the lens.
function separateGlass(geometry: BufferGeometry, hardware?: HardwareMold, cover?: FactoryHardware['surface']) {
  const palette = hardware?.palette ?? {};
  const glass = new Set(Object.keys(palette).map(Number).filter(id => palette[id][1] === 'clear'));
  if (cover?.faceClear) for (let i = 0; i < 3; i++) glass.add(LATCH + i);
  if (cover?.frameClear) {
    for (const channel of [POM, PAD, GES.clear, GES.cavity]) glass.add(channel);
  }
  if (!glass.size && !cover?.faceClear && !hardware?.guided) return false;
  // Decorative ink sits over a clear adhesive. Render the plate and its
  // latches before the sheet. Classic stickers form an opaque first pass.
  if (cover?.artwork) glass.add(LABEL_BASE);
  const clearCaps = hardware?.guided || cover?.faceClear && (cover.form !== 'sticker' || !!cover.artwork);
  const clearBase = cover?.faceClear && cover.form === 'sticker' && !cover.artwork;
  const ids = geometry.getAttribute('surface'), index = geometry.getIndex()!;
  const clear = [], covers = [];
  let opaque = 0;
  for (let k = 0; k < index.count; k += 3) {
    const a = index.getX(k), b = index.getX(k + 1), c = index.getX(k + 2);
    const surface = ids.getX(a);
    if ((clearCaps && surface <= 2) || (clearBase && surface === LABEL_BASE)) covers.push(a, b, c);
    else if (glass.has(surface)) clear.push(a, b, c);
    else {
      if (k !== opaque) {
        index.array[opaque] = a;
        index.array[opaque + 1] = b;
        index.array[opaque + 2] = c;
      }
      opaque += 3;
    }
  }
  if (!clear.length && !covers.length) return false;
  index.array.set(clear, opaque);
  index.array.set(covers, opaque + clear.length);
  if (opaque) geometry.addGroup(0, opaque, 0);
  geometry.addGroup(opaque, clear.length + covers.length, 1);
  return true;
}

// Counter the default camera tilt when presenting a mould to the viewer.
// Manual orbit is applied to this pose by the normal cube camera.
function aimPart(m: Matrix4, front: Vector3, up: Vector3) {
  const view = new Matrix4().lookAt(front, new Vector3(), up).transpose();
  m.makeRotationY(Math.PI / 6).multiply(new Matrix4().makeRotationX(-Math.PI / 6)).multiply(view);
}

type Batch = {
  kind: SpeedMold;
  inspection: InspectionPart;
  mesh: InstancedMesh;
  bindings: ReturnType<typeof binding>[];
  colors: InstancedBufferAttribute[];
  adjust?: ReturnType<typeof maglevMechanism>;
  layerAdjust?: ReturnType<typeof layerMechanism>;
};

// Keep the existing NxN state machine authoritative, including queued and
// partially completed turns. One instance batch for each distinct mould.
class SpeedCube extends Group {
  private readonly neighbors: Matrix4[];
  private readonly nearby?: BodyTexture;
  private readonly material: ReturnType<typeof speedMaterial>;
  private readonly clearCore?: ReturnType<typeof speedMaterial>;
  private readonly unit: Vector3;
  private readonly travel: number;
  private readonly filmHeight: number;
  private readonly centerCaps = new Set<Mesh>();
  private readonly printSlots = new Map<number, { id: number; width: number }>();
  private readonly hardware?: HardwareMold;
  private readonly guide?: WeiLongGuide;
  private readonly magnets?: WorkshopMagnets;
  private readonly originalScale?: Vector3;
  private magnetPosition?: number;
  private edgePosition?: number;
  private capPosition?: number;
  private readonly settledCore = new Quaternion();
  private readonly corePose = new Matrix4();
  private readonly guideTurn = new Matrix4();
  private readonly anchorTurn = new Matrix4();
  private readonly batches: Batch[];
  private readonly hidden: { mesh: Object3D; visible: boolean }[];
  private readonly outlines: InstancedBufferAttribute;
  private readonly transform = new Matrix4();
  private readonly offset = new Vector3();
  private readonly center = new Vector3();
  private readonly ink = new Color();
  private readonly stockColors?: ReadonlyMap<number, Color>;
  private readonly coreAxes = [new Vector3(), new Vector3(), new Vector3()];
  private spread = 0;
  private clearance = 0;
  private part?: SpeedCubeOptions['part'];
  private readonly isolated = new Matrix4();
  private colorVersion = -1;
  private stickerVersion = -1;
  private outlineVersion = -1;

  constructor(private readonly cube: Cube, private readonly order: SpeedOrder,
              readonly model?: HardwareModel, readonly spring = false, readonly version?: WeiLongId,
              private readonly factory?: FactoryHardware, appearance = factory) {
    super();
    this.name = 'SpeedCube';
    const skin = appearance?.surface;
    this.filmHeight = stickerHeight(order, appearance);
    if (skin?.colors && !(skin.stickerKit && skin.form === 'sticker')) this.stockColors = facePigments(skin.colors);
    else if (skin?.mirrored) this.stockColors = mirroredAbs;
    const design = order === 3 ? factory?.design : undefined;
    const hardware = this.hardware = design ? workshopMold(design)
      : factory && order === 3 ? factoryThree(factory)
      : factory && order <= 7 ? layerHardware(factory) : hardwareFor(model, spring, version, appearance?.edition);
    const ports = factory && order === 3 ? factoryPorts(factory) : chargingPorts(model, version);
    const aolong = order === 3 && (!!hardware?.moyu || factory?.brand === 'MoYu'
      || model === 'aolong-v6' || model === 'super-aolong-ai' || model === 'weilong-v11');
    const dimensions = faceOutline(order, appearance);
    const { half, cut } = dimensions;
    this.unit = new Vector3().setScalar(order * SIZE / (2 * half));
    this.travel = order >= 8 ? half * 1.1 : order > 4 ? 34 : order === 4 ? 26 : 21;
    // Only exposed pieces occupy a slot in the occlusion buffer. The 4x4
    // has eight interior indices in the NxN grid but just one physical hub.
    const surface = Array.from(cube.initials.keys()).filter(i => speedKind(i, order) !== 'core')
      .map((i, id) => binding(cube, order, i, id, dimensions));
    this.neighbors = surface.map(() => new Matrix4());
    if (order > 4) this.nearby = new BodyTexture(surface.length);
    if (hardware?.guided) this.guide = new WeiLongGuide();
    this.material = speedMaterial(this.neighbors, order, this.nearby, aolong, hardware, model, this.guide, dimensions);
    if (design) {
      this.originalScale = cube.scale.clone();
      cube.scale.multiplyScalar(design.size / 56);
      cube.updateMatrix();
      this.material.defines.WORKSHOP_HUB = hubSurface.toFixed(1);
      this.material.uniforms.hubTransmission = { value: design.transparency / 100 };
      this.material.uniforms.revealMagnets = { value: false };
    }
    const tenYears = appearance?.id === '222-gan251-m' && !!skin?.faceClear;
    const blackTracks = appearance?.id === '333-gan17' && appearance.edition === 'new-black';
    const doublePrint = tenYears || blackTracks;
    if (appearance) {
      for (const b of surface) if (b.faces.y > 0 || (doublePrint && b.faces.y < 0)) {
        const width = b.kind === 'corner' || order === 2 ? half - cut : 2 * cut / (order - 2);
        this.printSlots.set(b.index, { id: b.bodyId, width });
      }
      this.material.defines.MOULD_DECAL = 1;
      this.material.uniforms.stampMap = { value: null };
      this.material.uniforms.stampTint = { value: new Color() };
      this.material.uniforms.stampPatch = { value: 0 };
      this.material.uniforms.stampPlacement = { value: new Vector3(-2, 0, 0) };
      if (doublePrint) {
        this.material.defines.PAIRED_STAMPS = 1;
        if (tenYears) this.material.defines.ANNIVERSARY_251 = 1;
        this.material.uniforms.reversePlacement = { value: new Vector3(-2, 0, 0) };
      }
    }
    // The 2x2 mechanism provides its own internal resins. Only its
    // translucent plate goes through the optical pass used by the 3x3s.
    const gan = order === 3 && appearance?.brand === 'GAN';
    // V11 Guided has light pipes and its own optical pass.
    const cover = gan || (order === 3 && skin?.faceClear && !hardware?.guided) ? skin
      : tenYears ? { ...skin, frameClear: false, frame: undefined } : undefined;
    if (hasWeightCover(appearance)) {
      this.material.defines.WEIGHT_COVER = 1;
      this.material.uniforms.coverSlide = { value: 0 };
    }
    if (cover?.frame != null && !cover.frameClear) this.material.defines.GAN_FRAME = 1;
    // The ivory carrier picks up colour through a separate thin tile.
    // Clear and black special editions have different transmission paths.
    if (order === 3 && skin?.form === 'tile' && !skin.faceClear && !skin.frameClear && !blackTracks) {
      if (gan && appearance?.edition !== 'minions') this.material.defines.IVORY_CARRIER = '.46';
      if (appearance?.id === '333-weilong-v11') this.material.defines.IVORY_CARRIER = '.34';
    }
    if (cover?.artwork) {
      this.material.defines.PRINT_SHEET = 1;
      this.material.uniforms.sheet = { value: null };
      this.material.uniforms.showSheet = { value: false };
    }
    if (cover?.frameClear || cover?.faceClear) {
      if (cover.frameClear) this.material.defines.CLEAR_GAN_FRAME = 1;
      if (cover.faceClear) this.material.defines.CLEAR_GAN_PLATE = 1;
    }
    if (order === 3 && (ports || appearance && yjHousing(appearance))) {
      Object.assign(this.material.defines, {
        PERFORATED_LID: 1, LID_HALF: (cut - dimensions.gap / 2).toFixed(3), LID_RADIUS: dimensions.center.toFixed(3),
      });
    }
    if (appearance && yjHousing(appearance)) {
      Object.assign(this.material.defines, { YJ_SCALE: 1, SCALE_SURFACE: '170.0', SCALE_FACES: '1.5' });
    }
    if (skin?.coat === 'velvet') {
      this.material.defines.VELVET_SURFACE = 1;
      this.material.uniforms.velvet = { value: 1 };
    }
    if (skin?.coat === 'iridescent') {
      this.material.defines.IRIDESCENT_UV = 1;
      this.material.uniforms.iridescence = { value: 1 };
    }
    if (appearance?.id === '333-mgc3-beta' && skin?.faceClear) this.material.defines.CLEAR_BETA = 1;
    if (appearance?.id === '333-guhong-pro-plus') this.material.defines.GUHONG_PAD = 1;
    if (appearance?.id === '333-gan-i4') this.material.defines.I4_PAD = 1;
    const wells = hardware?.wellSurface;
    if (wells) this.material.defines.OIL_WELLS = wells.toFixed(1);
    const step = wells ? 2.94 : appearance?.id === '333-huanglong-v2' ? 3.11 : appearance?.id === '333-waverider-v2' ? 2.24
      : appearance?.id === '333-aolong-v5-ai' ? 2.52 : 0;
    if (step && hardware?.padSurface) {
      this.material.defines.ARC_PAD = hardware.padSurface.toFixed(1);
      this.material.defines.ARC_STEP = step.toFixed(2);
    }
    if (skin?.splitFrame && skin.form === 'sticker') this.material.defines.SPLIT_FRAME = 1;
    if (appearance?.id === '222-weipo-v5-ai') this.material.defines.WEIPO_CHANNELS = 1;
    if (hasSolarWeb(appearance)) this.material.defines.SOLAR_WEB = 1;
    Object.assign(this.material.defines, layerContactDefines(appearance));
    if (appearance?.id === '666-aoshi-v4' && skin?.coreClear) this.material.defines.MILKY_GLOBE = 1;
    if (skin?.form === 'sticker' && appearance?.id.endsWith('-warrior')) this.material.defines.BRIGHT_LABELS = 1;
    if (appearance?.id === '333-gan16-ui' && appearance.edition === 'minions') this.material.defines.LIME_CARRIAGE = 1;
    if (appearance?.id === '333-gan16' && appearance.edition === 'amyth') this.material.defines.AMYTH = 1;
    if (appearance?.id === '333-tornado-v4-ai' && appearance.edition === 'zephyr') this.material.defines.ZEPHYR = 1;
    if (appearance?.edition === 'aqualis') this.material.defines.PEARL = 1;
    if (model === 'gan17' && appearance?.edition === 'umbra') this.material.defines.SMOKED_BALL = gan17Shell.toFixed(1);
    if (blackTracks) this.material.defines.BLACK_TRACKS = 1;
    if (order === 3 && skin?.form === 'paint') {
      const scale = 2 * half / (appearance?.mm || 2 * half);
      this.material.defines.PAINT_MARGIN = ((skin.marginMm ?? 1.4) * scale).toFixed(3);
      this.material.defines.PAINT_RADIUS = ((skin.radiusMm ?? .78) * scale).toFixed(3);
    }
    if (order === 3 && (skin?.form === 'split' || skin?.form === 'molded' || skin?.splitEdges)) {
      if (skin.splitEdges) this.material.defines.SPLIT_EDGES = 1;
      this.material.defines.SPLIT_BODY = (hardware?.bodySurface ?? 3).toFixed(1);
      this.material.defines.SPLIT_PAD = (hardware?.padSurface ?? 8).toFixed(1);
      if (appearance?.id === '333-aolong-v5-ai' || appearance?.id === '333-waverider-v2') {
        this.material.defines.MATCH_CENTER = 1;
      }
    }
    if (order === 3 || (factory && order <= 7)) {
      // Share the live uniforms between transparent and opaque draws.
      this.clearCore = this.material.clone();
      this.clearCore.name = 'SpeedCube/Polycarbonate';
      this.clearCore.uniforms = this.material.uniforms;
      this.clearCore.transparent = true;
    }

    // Even cubes have a concealed belt at the twelve edge positions.
    const families = new Map<string, ReturnType<typeof binding>[]>([
      ['core', [binding(cube, 3, 13, -1)]],
    ]);
    if (order % 2 === 0) {
      families.set('guide', Array.from({ length: 27 }, (_, i) => i)
        .filter(i => speedKind(i) === 'edge').map(i => binding(cube, 3, i, -1)));
    }
    // Distinct rails of a high-order cube have distinct stems. Only group
    // pieces congruent under proper rotations, including paired wings.
    for (const b of surface) {
      const holes = ports && b.kind === 'center' && (ports.all || b.faces.y < 0);
      const anchor = order === 2 && hasAnchor(factory) && b.index === 0;
      const yellow = order === 2 && factory?.id === '222-weipo-v5-ai' && b.faces.y < 0;
      // The four apertures are part of the yellow caps. Keep their local
      // axis with the piece, even after a twist, recolour or blindfold mask.
      const axis = yellow ? [0, 1, 2].find(i => b.basis.elements[4 * i + 1] < -.5) : undefined;
      const key = axis != null ? 'socket-' + axis : anchor ? 'anchor' : holes ? 'charging'
        : b.kind + ':' + b.localCenter.x + ':' + b.localCenter.y;
      const family = families.get(key);
      if (family) family.push(b);
      else families.set(key, [b]);
    }
    this.batches = Array.from(families, ([key, bindings]) => {
      const kind: SpeedMold = key === 'guide' ? 'guide' : bindings[0].kind;
      // Isolation draws the first instance only. Show the marked white
      // lid when the covers match. A dedicated socket lid stays separate.
      if (order === 3 && kind === 'center') bindings.sort((a,b) => b.faces.y - a.faces.y);
      const contacts = key.startsWith('socket-')
        ? { axis: Number(key.at(-1)), ...weiPoPorts }
        : key === 'charging' ? ports : undefined;
      const geometry = makeSpeedGeometry(kind, order, bindings[0].localCenter, hardware, contacts,
        factory, key === 'anchor', appearance);
      geometry.setAttribute('bodyInfo', new InstancedBufferAttribute(
        Float32Array.from(bindings.flatMap(b => [...b.localCenter.toArray(), b.bodyId])), 4));
      if (appearance) {
        // The original mould axes are signed coordinate axes. They alone
        // determine which of the nine prints travels on each moving tile.
        const tag = (m: Matrix4, i: number) => m.elements[i] + 2*m.elements[i+1] + 3*m.elements[i+2];
        geometry.setAttribute('printAxes', new InstancedBufferAttribute(
          Float32Array.from(bindings.flatMap(b => [tag(b.basis, 0), tag(b.basis, 4)])), 2));
      }
      const colors = paint.map(name => {
        const a = new InstancedBufferAttribute(new Float32Array(bindings.length * 4), 4);
        geometry.setAttribute(name, a);
        return a;
      });
      const material = this.clearCore && separateGlass(geometry, hardware, cover)
        ? [this.material, this.clearCore] : kind === 'core' && this.clearCore ? this.clearCore : this.material;
      const mesh = new InstancedMesh(geometry, material, bindings.length);
      const { x, y } = bindings[0].localCenter;
      if (kind === 'center' && x === 0 && y === 0) this.centerCaps.add(mesh);
      mesh.name = 'SpeedCube/' + kind;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.add(mesh);
      const adjust = order === 3 && kind !== 'guide' && (kind !== 'core' || hardware?.pose)
        ? maglevMechanism(geometry, kind, hardware) : undefined;
      const layerAdjust = factory && order !== 3 ? layerMechanism(geometry) : undefined;
      const p = speedDirection(bindings[0].index, order).applyMatrix4(bindings[0].basis.clone().transpose());
      const inspection = inspectionKind(order, kind, key, p.x, p.y);
      return { kind, mesh, bindings, colors, adjust, layerAdjust, inspection };
    });
    if (design) {
      this.magnets = new WorkshopMagnets(this.batches);
      this.add(this.magnets.mesh);
    }
    const r = cube.instancedRenderer;
    r.turnOutline = dimensions;
    const { flags, color } = r.getStickerOutline();
    this.outlines = flags;
    this.material.uniforms.outlineColor.value = color;
    if (order >= 4) {
      const border = cut / (2 * half);
      const pitch = 2 * border / (order - 2);
      r.sliceModel = {
        coreLayer: axis => order % 2 ? (order - 1) / 2 : this.keyedLayer(axis),
        boundary: i => i <= 0 ? -.5 : i >= order ? .5 : (i - 1) * pitch - border,
        layerAt: p => p < -border ? 0 : p >= border ? order - 1 : 1 + Math.floor((p + border) / pitch),
        settle: group => {
          if (order % 2 === 0 && group.layer === this.keyedLayer(group.axis)) {
            this.settledCore.premultiply(group.quaternion).normalize();
          }
        },
        reset: () => this.settledCore.identity(),
      };
    }
    // Hide cavity blockers only on inner slices. Keep the real hub in view.
    const panels = axes.flatMap(axis => cube.table.groups[axis].slice(1, -1));
    this.hidden = [r.staticFrame, r.movingFrame, r.staticSticker, r.movingSticker,
      r.staticInner, r.movingInner, ...panels]
      .map(mesh => ({ mesh, visible: mesh.visible }));
    for (const { mesh } of this.hidden) mesh.visible = false;
    r.add(this);
    r.staticFrame.addEventListener('dispose', this.dispose);
  }

  configure(options: SpeedCubeOptions) {
    this.spread = Math.max(0, Math.min(1, options.spread || 0));
    configureSurface(this.material, options);
    if (options.factory?.design && this.magnets) {
      workshopPaint(this.material, options.factory.design);
      this.magnets.configure(options.factory.design, options.magnetView);
      this.material.uniforms.revealMagnets.value = !!options.magnetView;
      this.material.transparent = !!options.magnetView;
    }
    if (this.material.uniforms.stampPlacement) {
      const { decal } = options;
      const n = this.order, mid = Math.floor((n - 1) / 2);
      const place = (u: Vector3, mark?: StampPosition, back = false) => {
        const row = mark?.row ?? mid;
        const index = (mark?.column ?? mid) + (back ? n * n * (n - 1 - row) : n * (n - 1) + n * n * row);
        const cap = mark && this.printSlots.get(index);
        u.set(cap?.id ?? -2, 1 / ((cap?.width ?? 1) * (mark?.width ?? .83)), (mark?.rotation ?? 0) * Math.PI / 180);
      };
      this.material.uniforms.stampMap.value = decal?.texture ?? null;
      this.material.uniforms.stampPatch.value = decal?.patch ?? 0;
      this.material.uniforms.stampTint.value.setHex(decal?.tint ?? 0xffffff);
      place(this.material.uniforms.stampPlacement.value, decal);
      const back = this.material.uniforms.reversePlacement;
      if (back) place(back.value, decal?.reverse, true);
    }
    if (this.material.uniforms.sheet) {
      this.material.uniforms.sheet.value = options.print ?? null;
      this.material.uniforms.showSheet.value = !!options.print;
    }
    this.material.uniforms.spread.value = this.spread;
    const gap = this.order === 3 && options.part === 'center' ? this.spread * 12 : 0;
    const slide = this.material.uniforms.coverSlide;
    const weightCover = slide && (options.part === 'corner' || options.part === 'edge');
    // First withdraw the lid along its locating pins, then put it beside
    // the mould so all bores can be inspected from straight above.
    if (slide) slide.value = weightCover ? 19.3 * MathUtils.smoothstep(this.spread, .43, .96) : 0;
    const lift = weightCover ? 14 : this.order === 3 ? 20.5 : 9;
    this.material.uniforms.lidLift.value = lift * this.spread + gap;
    if (this.order === 3) {
      const settings = options.factory && !options.maglev ? factoryPose(options.factory) : maglevSettings(options.maglev);
      this.guide?.setLight(this.cube, options.light);
      this.material.uniforms.magnet.value = settings.magnet;
      updateHardwarePaint(this.material, this.hardware, settings);
      this.material.uniforms.uncap.value = options.uncap ? 1 : 0;
      this.part = options.part;
      this.material.uniforms.isolated.value = this.part ? 1 : 0;
      for (const batch of this.batches) {
        if (batch.kind !== 'center') batch.adjust?.(settings, this.spread, gap);
      }
      this.magnetPosition = settings.magnet;
      this.poseDials(settings);
      this.isolatePart(!!options.uncap, !!removableSkin(options.factory, this.part));
      if (options.maglev || !options.factory) this.cube.instancedRenderer.turnResponse = maglevResponse(settings, options.factory?.alignment, options.factory?.edition);
    }
    if (this.order !== 3 && (this.part || options.part)) {
      this.part = options.part;
      this.isolateLayerPart(options.bare);
    }
    const skin = options.bare && removableSkin(options.factory, this.part);
    const range = skin && this.batches.find(b => b.mesh.visible)?.mesh.geometry.userData.faceRange;
    this.material.uniforms.bareRange.value.set(range?.[0] ?? 0, range?.[1] ?? 0, skin === 'sticker' ? 1 : 0);
    const renderer = this.cube.instancedRenderer;
    if (options.factory && !options.maglev) {
      if (this.order !== 3) this.previewLayers(options.factory);
      renderer.turnResponse = factoryResponse(options.factory, 90, this.order);
    } else if (this.order !== 3) {
      renderer.turnResponse = defaultTurnResponse(90, this.order);
    }
    if (this.order >= 3) {
      renderer.innerTurnResponse = options.factory ? factoryInnerResponse(options.factory, this.order)
        : defaultTurnResponse(90, this.order, true);
    }
    this.cube.dirty = true;
  }

  previewLayers(hw: FactoryHardware) {
    for (const batch of this.batches) batch.layerAdjust?.(hw);
    this.cube.dirty = true;
  }

  // Move only the selected mechanism. The force response remains at
  // the committed detent while the plastic catches up to the pointer.
  poseDials(settings: MaglevSettings) {
    if (this.order !== 3) return;
    const profile = tuningProfile(this.model, this.version);
    const stops = this.factory?.controls.travel ?? profile.travel;
    const level = camLevel(settings.travel, stops);
    if (this.factory) {
      const travel = this.factory.controls.travel;
      const free = travel && travel > 1 ? level / (travel - 1) : .5;
      this.clearance = .42 * (increasingTravel(this.factory) ? free : 1 - free)
        - (settings.screwTurns ?? 0) * .21;
    } else this.clearance = profile.drive === 'gan'
      ? level * .09 : profile.drive === 'moyu' ? .42 - moyuTravel(settings.travel)
        : (profile.travel - 1 - level) * (.42 / (profile.travel - 1));
    // Keep even the finest decal strokes above the convex centre of the lid.
    this.cube.instancedRenderer.centerCapOffset = this.unit.y * (
      this.clearance + this.travel * this.spread + this.material.uniforms.lidLift.value + CAP_CROWN + this.filmHeight + .025
    );
    const adjuster = this.part === 'adjuster';
    const gap = this.part === 'center' || adjuster ? this.spread * 12 : 0;
    const rotary = (this.factory ? !!this.factory.controls.magnet : profile.magnets > 3) && settings.magnet !== this.magnetPosition;
    const edge = this.factory?.controls.edge && settings.edgeMagnet !== this.edgePosition;
    const cap = this.factory?.controls.cap && settings.cap !== this.capPosition;
    const feet = cap && hasSpareFeet(this.factory);
    this.magnetPosition = settings.magnet;
    this.edgePosition = settings.edgeMagnet;
    this.capPosition = settings.cap;
    for (const batch of this.batches) {
      if (batch.kind === 'center') batch.adjust?.(settings, this.spread, gap, adjuster);
      else if (((rotary || (cap && !feet)) && batch.kind === 'corner') || ((edge || feet) && batch.kind === 'edge')) {
        batch.adjust?.(settings, this.spread, gap);
      }
    }
    this.cube.dirty = true;
  }

  private isolateLayerPart(bare = false) {
    const part = this.part;
    const stamp = this.material.uniforms.stampPlacement?.value.x;
    const marked = (b: Batch) => b.bindings.findIndex(p => p.bodyId === stamp);
    const candidates = this.batches.filter(b => b.inspection === part);
    const active = candidates.find(b => marked(b) >= 0) ?? candidates[0];
    if (!active) this.part = undefined;
    this.material.uniforms.isolated.value = active ? 1 : 0;
    for (const batch of this.batches) {
      batch.mesh.visible = !active || batch === active;
      batch.mesh.count = active ? 1 : batch.bindings.length;
    }
    if (!active) return;
    const { bindings, mesh, kind } = active;
    const markedIndex = marked(active);
    // Prefer the printed piece. Keep the binding and all per-instance
    // attributes together when moving it to the first slot for inspection.
    const orangeWing = kind === 'edge' && hasSolarWeb(this.factory);
    const first = markedIndex >= 0 ? markedIndex : bindings.findIndex(p => p.faces.y > 0
      && (!orangeWing || (p.faces.x < 0 && p.home.z < 0)));
    if (first > 0) {
      [bindings[0], bindings[first]] = [bindings[first], bindings[0]];
      for (const name of ['bodyInfo', 'printAxes']) {
        const attr = mesh.geometry.getAttribute(name);
        if (!attr) continue;
        for (let c = 0; c < attr.itemSize; c++) {
          const value = attr.getComponent(0, c);
          attr.setComponent(0, c, attr.getComponent(first, c));
          attr.setComponent(first, c, value);
        }
        attr.needsUpdate = true;
      }
      this.colorVersion = -1;
    }
    const g = mesh.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const pivot = g.boundingSphere!.center.clone();
    const rise = this.centerCaps.has(mesh) ? this.material.uniforms.lidLift.value : 0;
    pivot.z += rise / 2;
    const m = this.isolated.identity();
    if (part === 'contact') {
      m.makeRotationX(-Math.PI / 2).multiply(bindings[0].basis);
    } else if (kind === 'edge' && hasSolarWeb(this.factory)) {
      aimPart(m, new Vector3(.07, 1, .046), new Vector3(-1, 0, 1));
    } else if ((kind === 'corner' || kind === 'edge') && this.factory?.surface?.form === 'sticker') {
      const front = kind === 'corner' ? new Vector3(.58, -.83, 1) : new Vector3(-1, -.72, .86);
      aimPart(m, front, new Vector3(-1, kind === 'corner' ? -1 : 0, -1));
    } else if (kind === 'corner' || kind === 'edge' || kind === 'guide') {
      // Face the inner wall and at least one side of the foot toward the
      // default camera. Looking down the stem would hide the entire rail.
      // On the S2M the three sockets and their keeper are on the other
      // side of the foot. Show them as soon as the plates come off.
      const sockets = bare && kind === 'corner' && this.factory?.id === '222-solar-s'
        && this.factory.edition === 'magnetic';
      const front = sockets ? new Vector3(1, .76, 1)
        : kind === 'corner' ? new Vector3(-.1, -.93, -.58) : new Vector3(.38, -.93, -.71);
      const up = sockets ? new Vector3(0, -1, 0) : new Vector3(1, kind === 'corner' ? 1 : 0, 1);
      aimPart(m, front, up);
    } else if (kind === 'center' && bindings[0].faces.y > 0) {
      m.makeRotationX(Math.PI / 2).multiply(bindings[0].basis);
      if (markedIndex >= 0) m.premultiply(new Matrix4().makeRotationZ(this.material.uniforms.stampPlacement.value.z));
    }
    const diameter = 2 * g.boundingSphere!.radius + rise;
    const scale = 1.43 * this.order * SIZE / Math.max(1, diameter);
    m.scale(new Vector3(scale, scale, scale));
    m.setPosition(pivot.negate().applyMatrix4(m));
  }

  // Reuse the actual moving mould, not a preview copy. Its axial centre
  // stays on the orbit pivot as the rod slides out or the lid lifts off.
  private isolatePart(uncap: boolean, peelable: boolean) {
    const { part, spread } = this;
    const ports = this.factory ? factoryPorts(this.factory) : chargingPorts(this.model, this.version);
    const adjuster = part === 'adjuster';
    for (const { mesh, bindings, kind } of this.batches) {
      // Use the charging face to inspect the lid, a plain face for the bare dial.
      const other = ports && !ports.all && kind === 'center' && (bindings[0].faces.y < 0) === adjuster;
      mesh.visible = !part || (kind === (adjuster ? 'center' : part) && !other);
      mesh.count = part ? 1 : bindings.length;
    }
    if (!part) return;
    const m = this.isolated.identity();
    const mid = new Vector3();
    let scale = this.model === 'gan16-ui' ? 1.8 - .5 * Math.max(0, (spread - .46) / .54) : 1.8;
    if (adjuster) {
      // The loose Ferrocore screw extends well below the dial. Keep the
      // complete stack in view, including the bare screw when tipped.
      const lift = Math.max(0, (spread - .22) / .78);
      const tilt = Math.min(1, spread * 1.75) * Math.PI / 2;
      const bolt = this.version && weiLongVersion(this.version).ferrocore ? Math.sin(tilt) : 0;
      mid.z = 22.55 + 6.6 * spread + 10.7 * lift + bolt * (10.5 * lift - 7.3);
      scale = 48 / (11.9 + 3 * spread + 4.5 * lift + bolt * (5.4 - 2.3 * lift));
      m.makeRotationX(-tilt);
    } else if (part === 'center') {
      mid.z = uncap ? 16.8 + 13.85 * spread : 19.05 + 16.25 * spread;
      scale = 39 / (13.1 + (uncap ? 11.6 : 14.7) * spread);
      // Present the scale face-on, then tip the stack to show ring spacing.
      m.makeRotationX(-Math.min(1, spread * 1.75) * Math.PI / 2);
    } else if (part !== 'core') {
      const corner = part === 'corner';
      const up = new Vector3(-1, corner ? -1 : 0, -1).normalize();
      if (peelable && !this.material.defines.WEIGHT_COVER) {
        // With the inner seam facing the camera both stickers on an edge
        // are hidden. Keep one outer plate and one riding face in view,
        // at the same angle before and after removing the surface.
        const front = corner ? new Vector3(-.88, -.66, .81) : new Vector3(-1, -.76, .87);
        aimPart(m, front, up);
      } else {
        const side = new Vector3(1, 0, -1).normalize();
        m.makeBasis(side, up, side.clone().cross(up)).transpose();
      }
      const extraction = tuningProfile(this.model).drive === 'mfg'
        ? (corner ? 6.15 : 3.675) * Math.max(0, (spread - .2) / .8)
        : this.hardware && !this.hardware.ganRods ? 0 : (corner ? 5.6 : 3.4) * spread;
      mid.copy(up).multiplyScalar((corner ? -28.7 : -24.3) + extraction);
      const cover = this.material.defines.WEIGHT_COVER ? this.material.uniforms.lidLift.value : 0;
      mid.z += cover * .5;
      mid.x += this.coverSlide * .5;
      scale = 39 / ((corner ? 20.2 : 18.5) + extraction + .5 * Math.hypot(cover, this.coverSlide));
    }
    m.scale(this.unit.clone().multiplyScalar(scale));
    m.setPosition(mid.negate().applyMatrix4(m));
  }

  get coverSlide(): number { return this.material.uniforms.coverSlide?.value ?? 0; }
  get bareRange(): Vector3 { return this.material.uniforms.bareRange.value; }

  // Match the shader's moving covers when fitting the camera.
  lidLift(mesh: Mesh): number | null {
    if (!this.centerCaps.has(mesh)) {
      return this.material.defines.WEIGHT_COVER && (this.part === 'edge' || this.part === 'corner')
        ? this.material.uniforms.lidLift.value : 0;
    }
    return this.order === 3 && this.material.uniforms.uncap.value ? null : this.material.uniforms.lidLift.value;
  }

  private syncPaint({ colors, bindings }: Batch) {
    const r = this.cube.instancedRenderer;
    const pigments = this.hardware?.moyu || this.factory?.brand === 'MoYu' || this.model === 'aolong-v6' || this.model === 'super-aolong-ai' || this.model === 'weilong-v11' ? aolongAbs
      : this.factory ? (this.factory.brand === 'GAN' ? gan16Abs : abs)
        : this.order === 3 && (!this.model || this.model.startsWith('gan')) ? gan16Abs : abs;
    for (let i = 0; i < bindings.length; i++) {
      for (let j = 0; j < 3; j++) {
        const slot = bindings[i].slots[j];
        if (slot >= 0) {
          const { visible, face } = r.stickerSlots[slot];
          if (visible) r.staticSticker.getColorAt(slot, this.ink);
          else this.ink.set(0x404249);
          // Compare against this physical face. A user can assign another
          // face's exact diagram colour, or paint a single sticker with it.
          const hex = this.ink.getHex();
          const color = hex === defaultInk[face] ? (this.stockColors ?? pigments).get(hex) ?? this.ink : this.ink;
          colors[j].setXYZW(i, color.r, color.g, color.b, this.outlines.getX(slot));
        }
      }
    }
    for (const attr of colors) attr.needsUpdate = true;
  }

  // A concealed corner keys the even-order hub to one of each pair of inner
  // slices. Its side on the next axis changes when the hub turns.
  private keyedLayer(axis: string) {
    const p = this.offset.set(-1, -1, -1).applyQuaternion(this.settledCore);
    return this.order / 2 - ((axis === 'x' ? p.x : axis === 'y' ? p.y : p.z) > 0 ? 0 : 1);
  }

  // The hub stays put on face turns of an odd cube. Its three positive centre
  // positions capture whole-cube and slice turns without centre spin.
  private alignCore() {
    const { instancedRenderer: r, table } = this.cube;
    const pose = this.corePose.identity();
    if (this.order % 2 === 1) {
      const origin = (this.order ** 3 - 1) / 2;
      for (let a = 0; a < 3; a++) {
        const center = origin + (this.order - 1) / 2 * this.order ** a;
        if (r.getCubeletRenderMatrix(center, this.transform, false)) {
          this.coreAxes[a].setFromMatrixPosition(this.transform).normalize();
        }
      }
      pose.makeBasis(this.coreAxes[0], this.coreAxes[1], this.coreAxes[2]);
      r.cornerCut?.applyCore(pose);
      return -1;
    }
    const axis = axes.findIndex(k => table.groups[k].some(g => g.angle !== 0));
    if (this.order === 2) {
      // One anchored corner carries the concealed centre assembly. Cancel
      // just its active turn when determining the pose of the other half.
      r.getCubeletRenderMatrix(0, pose);
      pose.setPosition(0, 0, 0);
      if (axis >= 0) {
        const side = (this.cube.initials.get(0)!.index >> axis) & 1;
        this.anchorTurn.makeRotationFromQuaternion(table.groups[axes[axis]][side].quaternion).transpose();
      }
    } else {
      pose.makeRotationFromQuaternion(this.settledCore);
      if (axis >= 0) {
        const key = axes[axis];
        const layer = table.groups[key][this.keyedLayer(key)];
        this.anchorTurn.makeRotationFromQuaternion(layer.quaternion);
        pose.premultiply(this.anchorTurn);
        this.anchorTurn.transpose();
      }
      r.cornerCut?.applyCore(pose);
    }
    return axis;
  }

  private alignGuide(b: ReturnType<typeof binding>, axis: number) {
    const m = this.transform.copy(this.corePose);
    if (axis >= 0) {
      const side = this.offset.copy(b.direction).applyMatrix4(m).getComponent(axis);
      if (Math.abs(side) > 0.5) {
        const group = this.cube.table.groups[axes[axis]][side > 0 ? this.order - 1 : 0];
        this.guideTurn.makeRotationFromQuaternion(group.quaternion);
        m.premultiply(this.anchorTurn).premultiply(this.guideTurn);
      }
    }
    this.offset.copy(b.direction).applyMatrix4(m).multiplyScalar(this.spread * 7);
    m.multiply(b.basis).setPosition(this.offset.multiply(this.unit));
  }

  override updateMatrixWorld(force?: boolean) {
    const r = this.cube.instancedRenderer;
    const colorVersion = r.staticSticker.instanceColor?.version ?? 0;
    const stickerVersion = r.staticSticker.instanceMatrix.version;
    const recolor = colorVersion !== this.colorVersion || stickerVersion !== this.stickerVersion
      || this.outlines.version !== this.outlineVersion;
    const m = this.transform;
    const axis = this.alignCore();
    let moved = false;
    for (const batch of this.batches) {
      if (recolor && batch.kind !== 'core' && batch.kind !== 'guide') this.syncPaint(batch);
      const { mesh, bindings } = batch;
      if (this.part) {
        if (mesh.visible && setPose(mesh, 0, this.isolated)) mesh.instanceMatrix.needsUpdate = true;
        continue;
      }
      let changed = false;
      for (let i = 0; i < bindings.length; i++) {
        const b = bindings[i];
        if (batch.kind === 'core') {
          m.copy(this.corePose);
        } else if (batch.kind === 'guide') {
          this.alignGuide(b, axis);
        } else {
          if (!r.getCubeletRenderMatrix(b.index, m)) continue;
          m.setPosition(0, 0, 0);
          this.offset.copy(b.direction).applyMatrix4(m).multiplyScalar(this.spread * this.travel + this.clearance * b.faces.length());
          // The moulds already contain their home positions in millimetres.
          if (r.cornerCut) this.offset.addScaledVector(r.cornerCut.lift(b.index), 1 / this.unit.x);
          this.center.copy(b.home).applyMatrix4(m).add(this.offset);
          const body = this.neighbors[b.bodyId].copy(m).setPosition(this.center);
          // The fourth row is free in this rotation + centre representation.
          // Positive/negative outer faces have small radii, inner ones large.
          body.elements[3] = b.faces.x;
          body.elements[7] = b.faces.y;
          body.elements[11] = b.faces.z;
          body.elements[15] = b.radius;
          m.multiply(b.basis).setPosition(this.offset.multiply(this.unit));
        }
        if (setPose(mesh, i, m.scale(this.unit))) changed = true;
      }
      if (changed) {
        mesh.instanceMatrix.needsUpdate = true;
        moved = true;
      }
    }
    this.magnets?.update(moved);
    this.guide?.update(this.cube, this.corePose, !!this.part, moved || recolor);
    if (moved) this.nearby?.refresh(this.neighbors);
    this.colorVersion = colorVersion;
    this.stickerVersion = stickerVersion;
    this.outlineVersion = this.outlines.version;
    super.updateMatrixWorld(force);
  }

  dispose = () => {
    const r = this.cube.instancedRenderer;
    if (this.order >= 4) r.sliceModel = undefined;
    r.cornerCut?.dispose();
    r.turnOutline = undefined;
    r.turnResponse = r.innerTurnResponse = undefined;
    if (this.order === 3) {
      r.centerCapOffset = undefined;
    }
    this.magnets?.dispose();
    if (this.originalScale) {
      this.cube.scale.copy(this.originalScale);
      this.cube.updateMatrix();
    }
    this.guide?.dispose();
    this.nearby?.dispose();
    r.staticFrame.removeEventListener('dispose', this.dispose);
    this.removeFromParent();
    for (const { mesh, visible } of this.hidden) mesh.visible = visible;
    for (const { mesh } of this.batches) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.material.dispose();
    this.clearCore?.dispose();
    enabled.delete(this.cube);
    this.cube.dirty = true;
  };
}

export type SpeedPuzzle = Cube | PyraCube | SkewbCube | MegaminxCube | FtoCube | Sq1Cube | ClockBoard;
export { CLOCK_FACE_Z, CLOCK_PITCH } from '../clock/speedClock';
const enabled = new WeakMap<SpeedPuzzle, SpeedCube | SpeedAssemblyGroup | SpeedClock | SpeedMirror>();
const installedHardware = new WeakMap<SpeedPuzzle, FactoryHardware>();
const turnPaths = new WeakMap<object, { face: TurnResponse; slice?: TurnResponse; tip?: TurnResponse }>();

/** A strip one pitch wide at the hub's lever arm. Use the same physical
 * cut planes as the picker. Decorative face fillets do not set limits. */
export function factoryInnerResponse(hw: FactoryHardware, order: number) {
  if (order < 4 || !supportsSpeedOrder(order)) return factoryResponse(hw, 90, order, true);
  const pitch = ({ cut, half }: FaceOutline, n: number) => Math.atan(2 * cut / ((n - 2) * half));
  const reference = order === 4 ? 4 : 5;
  const scale = pitch(faceOutline(order, hw), order) / pitch(speedDimensions[reference], reference);
  return factoryResponse(hw, 90, order, true, scale);
}

export function defaultTurnResponse(degrees: number, order = 0, inner = false) {
  const span = (inner ? 7 : 12) * degrees / 90 / (1 + Math.max(0, order - 3) * .13);
  // Without a stock profile, scale the shoulder travel with the row
  // pitch relative to the turning radius, including the 8x8 and 9x9.
  const pitch = 3 / Math.max(3, order);
  const limits = order >= 3 ? { forward: (inner ? 31 : 36) * pitch, reverse: (inner ? 18 : 21) * pitch } : undefined;
  return turnResponse(degrees, { loose: 0, preload: 0, strength: 0, push: 0, friction: .05 }, span, 1, 0, limits);
}

export function speedTurnResponse(cube: object, track: 'face' | 'slice' | 'tip' = 'face'): TurnResponse | undefined {
  const path = turnPaths.get(cube);
  return path?.[track] ?? (track === 'tip' ? path?.face : undefined);
}

export function previewMaglevDials(cube: SpeedPuzzle, pose: MaglevSettings) {
  const model = enabled.get(cube);
  const factory = installedHardware.get(cube);
  if (model instanceof SpeedCube && !('puzzleType' in cube) && cube.order === 3) {
    model.poseDials(pose);
  } else if (factory) {
    const state = { ...factory, travel: pose.travel, tension: pose.tension, magnet: pose.magnet,
      edge: pose.edgeMagnet ?? factory.edge, cap: pose.cap ?? factory.cap, screwTurns: pose.screwTurns };
    if (model instanceof SpeedAssemblyGroup || model instanceof SpeedClock) model.preview(state);
    else if (model instanceof SpeedCube) model.previewLayers(state);
  }
}

/** Pick in the physical frame, including the current y2 rotation. */
export function speedClockRotor(board: ClockBoard) {
  const model = enabled.get(board);
  return model instanceof SpeedClock ? model.rotor : null;
}

/** Normalized viewport radius for the explicit fit action. Measure the
 * projected parts only on demand, never while the spread slider moves.
 * Instanced bounds can be stale after a turn, so use current transforms. */
export function speedCubeExtent(cube: SpeedPuzzle, camera: Camera): number {
  const model = enabled.get(cube);
  if (!model) return 0;
  camera.updateMatrixWorld();
  const projection = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const transform = new Matrix4(), instance = new Matrix4(), point = new Vector3();
  let extent = 0;
  model.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const positions = mesh.geometry.getAttribute('position');
    const lift = model instanceof SpeedCube ? model.lidLift(mesh) : 0;
    const slide = model instanceof SpeedCube ? model.coverSlide : 0;
    const bare = model instanceof SpeedCube && model.bareRange;
    const surface = (lift !== 0 || (bare && bare.y > 0)) && mesh.geometry.getAttribute('surface');
    const count = mesh instanceof InstancedMesh ? mesh.count : 1;
    for (let i = 0; i < count; i++) {
      transform.multiplyMatrices(projection, mesh.matrixWorld);
      if (mesh instanceof InstancedMesh) {
        mesh.getMatrixAt(i, instance);
        transform.multiply(instance);
      }
      const { index, drawRange } = mesh.geometry;
      const clipped = model instanceof SpeedCube && index && drawRange.count < index.count;
      const length = clipped ? drawRange.count : positions.count;
      for (let k = 0; k < length; k++) {
        const j = clipped ? index.getX(drawRange.start + k) : k;
        point.fromBufferAttribute(positions, j);
        const id = surface && surface.getX(j);
        if (bare && j >= bare.x && j < bare.y && (!bare.z || id < 3)) continue;
        if (id === 2 || id === LATCH + 2 || (id === LABEL_BASE && mesh.name === 'SpeedCube/center')) {
          if (lift === null) continue;
          point.z += lift;
          point.x += slide;
        }
        point.applyMatrix4(transform);
        extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
      }
    }
  });
  return extent;
}

function buildAssembly(cube: Exclude<SpeedPuzzle, Cube | ClockBoard>, factory?: FactoryHardware) {
  switch (cube.puzzleType) {
    case 'fto': return buildSpeedFto(cube, factory);
    case 'sq1': return buildSpeedSq1(cube, factory);
    case 'megaminx': return buildSpeedMega(cube, factory);
    case 'skewb': return buildSpeedSkewb(cube, factory);
    case 'pyraminx': return buildSpeedPyra(cube, factory);
  }
}

/** Replace only the visuals. Logical pieces, notation and timelines stay live. */
export function setSpeedCube(cube: SpeedPuzzle, options: SpeedCubeOptions | null): void {
  let model = enabled.get(cube);
  if (!options) {
    turnPaths.delete(cube);
    installedHardware.delete(cube);
    model?.dispose();
    enabled.delete(cube);
    return;
  }
  const hardware = !('puzzleType' in cube) && cube.order === 3 ? options.maglev?.model : undefined;
  const spring = hardware === 'super-aolong-ai' && !!options.maglev?.spring;
  const version = hardware === 'weilong-v11' ? weiLongVersion(options.maglev?.version).id : undefined;
  // Standard uses the same GES controls as MAX but has no middle seats.
  const standard = options.factory?.id === '333-gan16' && options.factory.edition === 'standard';
  // The anniversary smart cube keeps its original dial state and response,
  // including the interchangeable suspension. Its shell uses the linked shoe.
  const linked = options.factory?.id === '333-super-aolong-ai';
  const factory = options.maglev && !standard && !linked ? undefined : options.factory;
  const current = installedHardware.get(cube);
  const replace = current?.id !== options.factory?.id || current?.edition !== options.factory?.edition
    || !sameMold(current?.design, options.factory?.design)
    || current?.surface?.form !== options.factory?.surface?.form
    || current?.surface?.artwork !== options.factory?.surface?.artwork;
  if (model && (replace || (model instanceof SpeedCube &&
      (model.model !== hardware || model.spring !== spring || model.version !== version)))) {
    model.dispose();
    model = undefined;
  }
  if (options.factory) installedHardware.set(cube, options.factory);
  else installedHardware.delete(cube);
  if (!model) {
    if ('puzzleType' in cube && cube.puzzleType === 'clock') {
      model = new SpeedClock(cube, factory);
      cube.add(model);
    } else if ('puzzleType' in cube) {
      model = new SpeedAssemblyGroup(cube, buildAssembly(cube, factory));
    } else if (cube.isMirror) {
      if (cube.order !== 3) return;
      model = new SpeedMirror(cube);
    } else {
      if (!supportsSpeedOrder(cube.order) || cube.isSphere) return;
      model = new SpeedCube(cube, cube.order, hardware, spring, version, factory, options.factory);
    }
    enabled.set(cube, model);
  }
  if ('puzzleType' in cube) {
    const path = (step: number) => options.factory ? factoryResponse(options.factory, step) : defaultTurnResponse(step);
    const degrees = cube.puzzleType === 'megaminx' ? 72
      : cube.puzzleType === 'clock' || cube.puzzleType === 'sq1' ? 30 : 120;
    turnPaths.set(cube, {
      face: path(degrees),
      slice: cube.puzzleType === 'sq1' ? path(180) : undefined,
      tip: cube.puzzleType === 'pyraminx' && options.factory ? tipResponse(options.factory) : undefined,
    });
  }
  model.configure(options);
}
