import { Mesh, type BufferGeometry, type Material, type Object3D } from 'three';
import { woodBend } from './space-shanghai-bank-e02';
import { CityGeometry } from './space-shanghai-geometry';
import { anchor } from './space-shanghai-qiantan-taikoo-kit';
import { course } from './space-shanghai-qiantan-taikoo-loop';
import { woodDeck } from './space-shanghai-qiantan-wood-bridge-deck';
import { woodGates, type WoodBatches, type WoodFinish, type WoodRoute } from './space-shanghai-qiantan-wood-bridge-gates';
import { Members } from './space-shanghai-tower-members';

const title = 'Taikoo Li Qiantan Wood Zone rooftop bend';
const id = 'authored/pudong/bankE02';
const revision = 'riverfront-20261226';
const finishes = {
  wood: ['dark-thermowood-ash', 2352], teak: ['warm-ash', 5396], dark: ['charcoal', 3252],
  glass: ['glass-clear', 168], metal: ['offwhite-metal', 1900], track: ['Sky Loop EPDM', 40],
  lamp: ['warm-linear', 428], hedge: ['boxwood', 1100], shop: ['cafe-steel', 278],
} as const;
type Batch = Mesh<BufferGeometry, Material>;
const attached = new WeakMap<Object3D, () => void>();

function surveyAxes(o: Object3D) {
  const q = o.quaternion, s = o.scale;
  return q.x === 0 && q.y === 0 && q.z === 0 && q.w === 1 && s.x === 1 && s.y === 1 && s.z === 1;
}

function findBatches(group: Object3D) {
  const data = group.userData, p = group.position;
  if (data.spacePudongSite !== 'bankE02' || (data.spaceName ?? group.name) !== title ||
      !surveyAxes(group) || group.children.length !== 9) return;
  if (!(Math.abs(p.x-anchor[0]) < .0005 && Math.abs(p.y+.65) < .00001 && Math.abs(p.z-anchor[1]) < .0005)) return;
  const blender = data.spaceId !== undefined;
  if (blender && (data.spaceId !== id || data.spaceFootprints !== 'way/1206370540' ||
      data.spaceLujiazuiRevision !== revision || data.spaceRiverfrontTriangles !== 14914)) return;
  if (!blender && (group.name !== title || data.spaceFootprints !== undefined || data.spaceLujiazuiRevision !== undefined)) return;
  const parts = {} as Record<WoodFinish, Batch>;
  for (const key of Object.keys(finishes) as (keyof typeof finishes)[]) {
    const [suffix, count] = finishes[key], name = 'Taikoo Li Qiantan Wood ' + suffix;
    const mesh = group.children.find(o => (o.userData.spaceName ?? o.name) === name);
    if (!(mesh instanceof Mesh) || Array.isArray(mesh.material) || !surveyAxes(mesh) || mesh.position.lengthSq() !== 0) return;
    if (blender ? mesh.userData.spaceId !== revision + '/' + id + '/' + name : mesh.material.name !== name) return;
    const { attributes: a, index } = mesh.geometry;
    if (a.position?.itemSize !== 3 || a.normal?.itemSize !== 3 || a.uv?.itemSize !== 2 ||
        a.position.count !== a.uv.count || a.position.count !== a.normal.count ||
        (index?.count ?? a.position.count) !== count*3) return;
    if (key !== 'hedge' && key !== 'shop') parts[key] = mesh;
  }
  return parts;
}

function matchesBend(geometry: BufferGeometry, route: WoodRoute) {
  const { bearing, half, drop, start, end } = woodBend;
  const c = Math.cos(bearing), s = Math.sin(bearing), p = geometry.attributes.position;
  for (const d of [start, end]) for (const side of [-half, half]) {
    const [x,y,z] = route.section(d, side, -drop);
    let matched = false;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i) - (x*c-z*s)) < .00004 && Math.abs(p.getY(i) - (y+.21)) < .00004 &&
          Math.abs(p.getZ(i) - (x*s+z*c)) < .00004) matched = true;
    }
    if (!matched) return false;
  }
  return true;
}

// Keep the stream's buffers intact, including glass which can remain resident
// while the other three fly-in batches are unloaded. A draw-range change alone
// would still leave the original glass in BundWalk's collision index.
function withoutCrossings(original: BufferGeometry, omitted: Set<number>) {
  const index = original.index?.array, keep: number[] = [];
  for (let i = 0; i < (index?.length ?? original.attributes.position.count); i += 3) {
    if (!omitted.has(i)) keep.push(index?.[i] ?? i, index?.[i+1] ?? i+1, index?.[i+2] ?? i+2);
  }
  return original.clone().setIndex(keep);
}

// Install after the complete tile is bound and release before demotion.
// The scene, stream and native walk all keep the same bankE02 group.
export function finishWoodBridge(group: Object3D): (() => void) | undefined {
  if (attached.has(group)) return;
  const parts = findBatches(group);
  if (!parts) return;
  const path = course(true);
  if (!matchesBend(parts.track.geometry, path)) return;
  const g = new CityGeometry(), m = {} as WoodBatches;
  const geometry = {} as Record<WoodFinish, BufferGeometry>;
  const byMaterial = new Map<Material, Batch>();
  for (const role of Object.keys(parts) as WoodFinish[]) {
    const mesh = parts[role];
    if (byMaterial.has(mesh.material)) return;
    geometry[role] = mesh.geometry;
    byMaterial.set(mesh.material, mesh);
    m[role] = new Members(g, mesh.material);
  }
  const openings = woodGates(path, geometry, m);
  if (!openings) return;
  woodDeck(path, openings.gates, m);
  for (const batch of Object.values(m)) batch.flush();
  const added = [...g.finish().children] as Batch[];
  const changed: { owner: Batch; original: BufferGeometry; replacement: BufferGeometry }[] = [];
  for (const mesh of added) {
    const owner = byMaterial.get(mesh.material)!;
    mesh.name = 'Sky Loop north span ' + owner.name;
    mesh.castShadow = owner.castShadow;
    mesh.receiveShadow = owner.receiveShadow;
    mesh.renderOrder = owner.renderOrder;
    mesh.geometry.rotateY(-woodBend.bearing).translate(0, .21, 0);
    mesh.geometry.computeBoundingSphere();
    const original = owner.geometry, omitted = openings.cuts.get(original);
    if (omitted) changed.push({ owner, original, replacement: withoutCrossings(original, omitted) });
  }
  const release = () => {
    if (attached.get(group) !== release) return;
    attached.delete(group);
    for (const { owner, original, replacement } of changed) {
      if (owner.geometry === replacement) owner.geometry = original;
      replacement.dispose();
    }
    for (const mesh of added) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  };
  attached.set(group, release);
  try {
    for (const { owner, replacement } of changed) owner.geometry = replacement;
    group.add(...added);
  } catch (error) {
    release();
    throw error;
  }
  return release;
}
