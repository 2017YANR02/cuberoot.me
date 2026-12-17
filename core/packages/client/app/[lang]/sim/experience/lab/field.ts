import { Matrix4, Vector3, type Camera, type InstancedMesh, type Object3D } from 'three';
import { gan16Surfaces as GES, suspensionSurfaces, weiLongVersion, workshop } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import type { FactoryChoice } from '../../factorySelection';
import { blue, drawScope, red } from './scope';

export const circuits = ['shell', 'middle', 'corners', 'edges', 'rings'] as const;
export type Physical = typeof circuits[number];
export type Circuit = Physical | 'range';

type Pole = {
  mesh: InstancedMesh;
  instance: number;
  local: Vector3;
  world: Vector3;
  screen: Vector3;
};

export function designCircuit(circuit: Circuit) {
  switch (circuit) {
    case 'shell': return 'side';
    case 'corners': return 'corner';
    case 'edges': return 'edge';
  }
}

export function installed(choice: FactoryChoice, circuit: Circuit) {
  if (circuit === 'range') return true;
  const d = choice.hardware.design;
  if (d) {
    const key = designCircuit(circuit);
    return key ? workshop.installed(d, key) >= 2 : circuit === 'rings' && d.suspension === 'maglev';
  }
  if (choice.hardware.id === '333-weilong-v11') {
    const v = weiLongVersion(choice.legacy?.version);
    return circuit === 'shell' || circuit === 'corners' && v.core > 0
      || circuit === 'edges' && v.edgeRepulsion || circuit === 'rings' && !v.spring;
  }
  if (choice.hardware.id !== '333-gan16') return false;
  return (circuit !== 'middle' || choice.edition.id !== 'standard')
    && (circuit !== 'edges' || !!choice.legacy?.repulsion);
}

export function available(choices: FactoryChoice[]): Circuit[] {
  if (choices.every(choice => choice.hardware.design)) {
    return [...circuits.filter(c => choices.some(choice => installed(choice, c))), 'range'];
  }
  const physical = choices.every(choice => installed(choice, 'shell'));
  if (!physical) return ['range'];
  const rods = choices.some(choice => choice.hardware.id === '333-gan16');
  return [...circuits.filter(c => c === 'edges' && rods || choices.some(choice => installed(choice, c))), 'range'];
}

const isRepelling = (circuit: Circuit) => circuit === 'rings' || circuit === 'edges';

/** Locate the actual inserts in each mould. The two corner-rod housings
 * and eight core sockets are deliberately not assumed to share a radius.
 * Split a shared surface ID by pocket, in the template's local axes. */
function pocket(circuit: Physical, part: string, id: number, x: number, y: number, z: number) {
  switch (circuit) {
    case 'corners':
    case 'edges':
      // GRAPHITE is the opaque insert inside each clear socket.
      if (part === 'core' && id === 4) return (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0);
      if (circuit === 'corners' ? part === 'corner' && id === GES.rodMagnet : part === 'edge' && id === GES.edgeTip) return -1;
      break;
    case 'rings':
      if (part === 'center' && (id === GES.lowerRing || id === GES.upperRing)) return id === GES.lowerRing ? 0 : -1;
      break;
    case 'middle':
      if (id !== GES.disc) break;
      if (part === 'center') return Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 1) : (y > 0 ? 2 : 3);
      if (part === 'edge') return x > z ? -1 : -2;
      break;
    case 'shell':
      if (id !== GES.pole) break;
      if (part === 'corner') return x < y && x < z ? 0 : y < z ? 1 : 2;
      if (part === 'edge') return y > 0 ? -1 : -2;
  }
}

function isBatch(mesh: Object3D): mesh is InstancedMesh {
  return mesh.name.startsWith('SpeedCube/') && 'isInstancedMesh' in mesh && mesh.isInstancedMesh === true;
}

// Surface indices from weilongFeet, weilongCore and the V11 centre
// stack in weilong. The same washer surfaces on spring assemblies
// are never read as magnets (see installed).
function weilong(circuit: Physical, part: string, id: number, x: number, y: number, z: number) {
  if (circuit === 'shell') {
    if (id === 205 && part === 'corner') return x < y && x < z ? 0 : y < z ? 1 : 2;
    if (id === 206 && part === 'edge') return y > 0 ? -1 : -2;
  }
  if (circuit === 'rings' && part === 'center' && (id === 233 || id === 234)) return id === 233 ? 0 : -1;
  if (circuit !== 'corners' && circuit !== 'edges') return;
  if (id === 204 && part === (circuit === 'edges' ? 'edge' : 'corner')) return -1;
  if (part !== 'core' || id !== 273) return;
  // Eight diagonal sockets have three non-zero components. The twelve
  // edge sockets each intersect one principal plane (1.28 mm radius).
  const onPlane = Math.min(Math.abs(x), Math.abs(y), Math.abs(z)) < 2;
  if (onPlane !== (circuit === 'edges')) return;
  const index = (v: number) => v < -2 ? 0 : v > 2 ? 2 : 1;
  return index(x) + 3 * index(y) + 9 * index(z);
}

function suspension(circuit: Physical, part: string, id: number) {
  if (circuit === 'rings' && part === 'center') {
    if (id === suspensionSurfaces.lower) return 0;
    if (id === suspensionSurfaces.upper) return -1;
  }
}

type Sites = { fixed: Pole[]; moving: Pole[]; bank?: workshop.Bank };
export function magnetSites(root: Object3D, circuit: Physical, choice: FactoryChoice): Sites {
  const fixed: Pole[] = [], moving: Pole[] = [];
  const d = choice.hardware.design;
  const key = designCircuit(circuit);
  if (d && key) {
    // The design draws one instance per physical magnet. Follow those very
    // instances during a turn and never invent a pair for the last odd seat.
    const mesh = root.getObjectByName(workshop.magnetMeshName) as InstancedMesh | undefined;
    if (!mesh?.isInstancedMesh) return { fixed, moving };
    const start = workshop.firstSocket(d, key);
    const count = workshop.installed(d, key);
    for (let i = 0; i < count - count % 2; i++) {
      (i % 2 ? moving : fixed).push({
        mesh, instance: start + i, local: new Vector3(0, 0, .24), world: new Vector3(), screen: new Vector3(),
      });
    }
    return { fixed, moving, bank: d[key] };
  }
  const slot = d ? suspension : choice.hardware.id === '333-weilong-v11' ? weilong : pocket;
  root.traverse(mesh => {
    if (!isBatch(mesh)) return;
    const part = mesh.name.slice('SpeedCube/'.length);
    const p = mesh.geometry.getAttribute('position');
    const surface = mesh.geometry.getAttribute('surface');
    const slots = new Map<number, { sum: Vector3; n: number }>();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const key = slot(circuit, part, surface.getX(i), x, y, z);
      if (key == null) continue;
      const centre = slots.get(key) ?? { sum: new Vector3(), n: 0 };
      centre.sum.x += x;
      centre.sum.y += y;
      centre.sum.z += z;
      centre.n++;
      slots.set(key, centre);
    }
    for (const [key, { sum, n }] of slots) {
      const local = sum.divideScalar(n);
      for (let instance = 0; instance < mesh.count; instance++) {
        (key < 0 ? moving : fixed).push({ mesh, instance, local, world: new Vector3(), screen: new Vector3() });
      }
    }
  });
  return { fixed, moving };
}

const instanceMatrix = new Matrix4();
const viewAxis = new Vector3();

// Drawing scales in model units. These set how much the example opens
// and fades, independently of the real turn response or any force units.
const distanceScale: Record<Physical, number> = {
  shell: .16, middle: .11, edges: .074, corners: .055, rings: .023,
};

export function drawField(ctx: CanvasRenderingContext2D, camera: Camera, width: number, height: number,
                          circuit: Physical, sites: ReturnType<typeof magnetSites>, strength: number,
                          specimenWidth: number, specimenHeight: number) {
  const { fixed, moving } = sites;
  if (!fixed.length || !moving.length) return;
  const { bank } = sites;
  const repels = bank ? workshop.repels(bank.poles) : isRepelling(circuit);
  const first = bank?.poles[0] === 'S' ? blue : red;
  const second = repels ? first : first === red ? blue : red;
  const unit = Math.max(.7, Math.min(specimenWidth, specimenHeight) / 250);
  viewAxis.copy(camera.position).normalize();
  // Project after WebGL updates the instance transforms. Slice turns carry
  // the core too, and loaded shoulders have their own axial displacement.
  for (const p of [...fixed, ...moving]) {
    p.mesh.getMatrixAt(p.instance, instanceMatrix);
    p.world.copy(p.local).applyMatrix4(instanceMatrix).applyMatrix4(p.mesh.matrixWorld);
    p.screen.copy(p.world).project(camera);
    p.screen.x = (p.screen.x + 1) * specimenWidth * .5;
    p.screen.y = (1 - p.screen.y) * specimenHeight * .5;
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const point = (p: Pole, color: string, radius: number) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = 'white';
    ctx.lineWidth = unit * .85;
    ctx.beginPath();
    ctx.arc(p.screen.x, p.screen.y, unit * radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  const links = moving.map(p => {
    const q = fixed.reduce((best, other) =>
      p.world.distanceToSquared(other.world) < p.world.distanceToSquared(best.world) ? other : best);
    const gap = p.world.distanceTo(q.world) / distanceScale[circuit];
    const gain = bank ? bank.power / 100 : circuit === 'corners' ? .38 + .30 * strength : 1;
    const power = Math.min(1, gain / (1 + gap * gap));
    const depth = (p.world.dot(viewAxis) + q.world.dot(viewAxis)) * .5;
    return { p, q, depth, gap, power };
  }).sort((a, b) => a.depth - b.depth);
  // Show the poles affected by the turn. A repelling edge approaches the
  // next core pocket, whereas the attractive contacts open as the layer turns.
  const focus = links.reduce((best, other) =>
    (repels ? other.gap <= best.gap + .0001 : other.gap >= best.gap - .0001) ? other : best);
  for (const { p, q, depth, power } of links) {
    const a = q.screen, b = p.screen;
    ctx.globalAlpha = (.35 + .65 * power) * (depth < 0 ? .56 : 1);
    const color = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    color.addColorStop(0, first);
    color.addColorStop(1, second);
    ctx.strokeStyle = color;
    ctx.lineWidth = unit * (.85 + power * 1.3);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (power) ctx.stroke();
    point(q, first, 2.8);
    point(p, second, 2.8);
  }

  const stacked = specimenHeight < height;
  const x = stacked ? width / 2 : (width + specimenWidth) / 2;
  const y = stacked ? (height + specimenHeight) / 2 : height / 2;
  const scale = stacked ? Math.min(width / 215, (height - specimenHeight) / 148)
    : Math.min((width - specimenWidth) / 220, height / 156);
  const a = focus.p.screen, b = focus.q.screen;
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  const radius = Math.max(9 * unit, Math.hypot(a.x - b.x, a.y - b.y) / 2 + 5 * unit);
  const tx = x - (stacked ? 0 : 88 * scale), ty = y - (stacked ? 55 * scale : 0);
  const theta = Math.atan2(ty - cy, tx - cx);
  ctx.globalAlpha = .92;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffffaa';
  ctx.fill();
  ctx.strokeStyle = '#2e71b7';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(cx + radius * Math.cos(theta), cy + radius * Math.sin(theta));
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  point(focus.q, first, 3.4);
  point(focus.p, second, 3.4);
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawScope(ctx, Math.min(1, focus.gap * .5), focus.power, repels, circuit === 'rings', first);
  ctx.restore();
}
