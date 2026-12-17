import * as T from 'three';
import type { RetailPart } from '@/lib/wca-hardware/kits/contents';
import type { BoxSpec } from '@/lib/wca-hardware/kits/types';
import type { FactoryChoice } from '../../factorySelection';
import { createPart } from './parts';
import { createCarton } from './carton';
import type { RetailPlan } from './plan';

const { lerp, smoothstep: ease } = T.MathUtils;
const vector = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
type Point = T.Vector3;

function cluster(choice: FactoryChoice, spec: BoxSpec, part: RetailPart) {
  const objects = Array.from({ length: part.count }, (_, i) =>
    createPart(part.kind === 'card' ? { ...part, copyIndex: i } : part, choice, spec));
  const root = new T.Group();
  root.name = part.id;
  const bounds = new T.Box3().setFromObject(objects[0].root, true);
  const size = bounds.getSize(vector());
  const pivot = bounds.getCenter(vector());
  const card = part.kind === 'card' || part.print === 'display-pane';
  const columns = card ? Math.min(3, part.count) : Math.ceil(Math.sqrt(part.count * size.z / size.x));
  const cols = Math.max(1, Math.min(columns, part.count));
  const rows = Math.ceil(part.count / cols);
  const dx = size.x + (card ? .067 : .027), dz = size.z + .031;

  for (const obj of objects) root.add(obj.root);
  function arrange(spread: number) {
    for (let i = 0; i < objects.length; i++) {
      const row = Math.floor(i / cols);
      const x = dx * (i % cols - .5 * (Math.min(cols, objects.length - row * cols) - 1));
      const z = dz * (row - .5 * (rows - 1));
      const pile = card ? 1 - spread : 0;
      objects[i].root.position.set(x * (1 - pile), pile * (size.y + .003) * (.5 * (objects.length - 1) - i), z * (1 - pile));
    }
  }
  arrange(1);
  const extent = vector(size.x + dx * (cols - 1), size.y, size.z + dz * (rows - 1));
  const packed = card ? vector(size.x, size.y * objects.length + .003 * (objects.length - 1), size.z) : extent;
  // Measure with the real hinge, slide or lift path rather than budgeting
  // a universal lid depth. This also keeps folded instruction sheets clear.
  const open = (x: number) => { for (const obj of objects) obj.open?.(x); };
  const footprint = new T.Box3().setFromObject(root, true);
  if (objects[0].open) {
    for (const f of [.33, .66, 1]) {
      open(f);
      footprint.expandByObject(root, true);
    }
    open(0);
  }
  return {
    part, root, extent, packed, pivot, footprint, start: vector(), end: vector(), scale: 1, nested: false,
    open, arrange,
    dispose: () => { for (const obj of objects) obj.dispose(); },
  };
}
export type Cluster = ReturnType<typeof cluster>;

function move(p: Point, a: Point, b: Point, fraction: number, peak: number) {
  // The body needs to clear the rim before translating, and land after it stops.
  p.lerpVectors(a, b, ease(fraction, .28, .78));
  p.y = lerp(a.y, peak, ease(fraction, 0, .31)) + (b.y - peak) * ease(fraction, .74, 1);
}

function rowLayout(nodes: Cluster[], x: number, z: number, limit: number) {
  const box = new T.Box3();
  let left = x, back = z, depth = 0;
  for (const node of nodes) {
    const { min, max } = node.footprint;
    const w = max.x - min.x, d = max.z - min.z;
    if (left > x && left + w > x + limit) {
      left = x;
      back += depth + .128;
      depth = 0;
    }
    node.end.set(left - min.x, node.extent.y / 2 - node.pivot.y, back - min.z);
    box.expandByPoint(min.clone().add(node.end));
    box.expandByPoint(max.clone().add(node.end));
    left += w + .134;
    depth = Math.max(depth, d);
  }
  return box;
}

/** Independent of WebGL so the actual moving assemblies can be inspected
 * at arbitrary times, including reverse seeks and intermediate lid positions. */
export function assemble(choice: FactoryChoice, spec: BoxSpec, plan: RetailPlan, sample: T.Group) {
  const clock = choice.product.event === 'clock';
  const root = new T.Group();
  const parts = plan.parts.map(part => cluster(choice, spec, part));
  const find = (p: RetailPart) => parts.find(o => o.part === p)!;
  const storage = plan.storage && find(plan.storage);
  // Size the cradle from the *closed* case including any rear hinge or
  // charging contacts. A flipped lid may reach well beyond these limits.
  const carton = createCarton(choice, spec, false, storage?.packed);
  const { width: w, height: h, depth: d, slotX, slotZ, side, vertical, wall } = carton.size;
  const cartonlet = plan.box && find(plan.box);
  const papers = plan.papers.map(find);
  const loose = plan.loose.map(find);
  const cargo = [...(cartonlet ? [cartonlet] : []), ...loose];
  const puzzle = new T.Group();
  puzzle.name = 'cube';
  puzzle.add(sample);
  if (clock) sample.rotation.x = -Math.PI / 2;
  root.add(carton.root, puzzle, ...parts.map(o => o.root));

  // Store the puzzle at its actual scale, reserve the front and back edges
  // of the tray and leave clearance for the tuck and the thin card stock.
  const { insert } = carton;
  const floor = carton.floor + .004;
  const half = clock ? .125 : .5;
  const bottom = storage ? storage.packed.y / 2 - storage.pivot.y : half;
  const occupied = storage ? storage.packed.y : half * 2;
  const top = h - .049;
  const headroom = Math.max(.01, top - floor - (insert ? 0 : occupied));
  const start = vector(slotX - (storage?.pivot.x ?? 0), (plan.below ? top - occupied : floor) + bottom,
    slotZ - (storage?.pivot.z ?? 0));
  if (insert) start.set(-insert.x, insert.shelf + bottom, insert.z);
  const paperDepth = insert?.accessoryDepth ?? d - wall * 2 - .06;
  const paperHeight = papers.reduce((n, row) => n + row.packed.y + .004, 0);
  const capacity = Math.min(1, headroom * (plan.below && cargo.length ? .44 : .98) / (paperHeight || 1));
  let level = top - (plan.below ? occupied + .004 : 0);
  for (const node of papers) {
    const size = node.packed;
    const s = Math.min(1, (w - wall * 2 - .046) / size.x, paperDepth / size.z);
    node.scale = s;
    node.start.set(0, level - size.y * capacity * s / 2, insert?.accessoryZ ?? 0);
    level -= capacity * (size.y * s + .004);
  }

  // For tall cartons the second compartment is in front of the case. Small
  // window boxes use a shallow recess under the puzzle instead.
  const space = Math.max(.068, side - wall - .035);
  const maxW = insert || vertical || plan.below ? w - wall * 2 - .047 : space;
  const maxD = insert?.accessoryDepth ?? (vertical && !plan.below ? space : d - wall * 2 - .047);
  const accessoryX = insert || vertical || plan.below ? 0 : (w - side - wall) / 2;
  const accessoryZ = insert?.accessoryZ ?? (vertical && !plan.below ? (d - side - wall) / 2 : 0);
  const scaleLimit = (o: Cluster, width: number, depth: number) => Math.min(1, width / o.packed.x, depth / o.packed.z);
  const separate: Cluster[] = [];
  let fill = 0;
  for (const node of loose) {
    const s = scaleLimit(node, .59, .615);
    const height = node.packed.y * s + .006;
    if (cartonlet && fill + height < .348 && !['case', 'charger', 'bag', 'box', 'tray', 'stand'].includes(node.part.kind)) {
      node.nested = true;
      node.scale = s;
      node.start.y = .157 - fill - height / 2;
      fill += height;
    } else separate.push(node);
  }
  const stack = [...(cartonlet ? [cartonlet] : []), ...separate];
  for (const o of stack) o.scale = scaleLimit(o, maxW, maxD);
  // A wide presentation tray has room for several columns in front of
  // the two sockets. Stagger the removals top-down within each column.
  const count = insert ? Math.max(1, Math.floor(maxW / 1.11)) : 1;
  const column = maxW / count;
  const bins = Array.from({ length: count }, () => ({ objects: [] as Cluster[], height: 0 }));
  for (const item of stack) {
    const bin = bins.reduce((a, b) => a.height <= b.height ? a : b);
    item.scale = Math.min(item.scale, (column - .018) / item.packed.x);
    bin.objects.push(item);
    bin.height += item.scale * item.packed.y;
  }
  for (const [i, bin] of bins.entries()) {
    const fit = Math.max(.015, Math.min(1, (level - floor - bin.objects.length * .004) / (bin.height || 1)));
    const x = accessoryX + column * (i - (count - 1) / 2);
    let base = insert ? Math.max(floor, level - bin.height * fit - bin.objects.length * .004) : floor;
    insert?.support(x, column, floor - .004, base);
    for (const o of bin.objects.reverse()) {
      o.scale *= fit;
      o.start.set(x - o.pivot.x * o.scale, base + (o.packed.y * .5 - o.pivot.y) * o.scale,
        accessoryZ - o.pivot.z * o.scale);
      base += o.packed.y * o.scale + .004;
    }
  }

  // Reserve the swept area of the case, including removable caps and the
  // second leaf of a split case. Closed boxes share the same layout in reverse.
  const reach = storage?.footprint;
  const station = vector(-.23 - (reach?.max.x ?? .5), bottom,
    d / 2 + .171 - (reach?.min.z ?? -.535));
  const landing = vector(storage ? .76 : 0, half, station.z);
  // When a removable case closes it no longer needs the space for the
  // detached lid. Slide the case and the displayed puzzle into that space.
  const rowZ = d / 2 + (storage ? Math.max(.77, storage.packed.z / 2 + .17) : .711);
  const rise = .78 * (d + rowZ) + 1.25 + h;
  const clearance = h + .87;
  const rackX = Math.max(w / 2 + (carton.hinged ? .342 : .18), landing.x + .72);
  const paperIds = new Set(papers);
  const rack = new T.Box3();
  let literature = new T.Box3(), equipment = new T.Box3();
  function layout(aspect: number) {
    const workOrder = [...papers, ...cargo];
    const area = workOrder.reduce((sum, o) =>
      sum + (o.extent.x + .15) * (o.extent.z + .16), 0);
    const available = Math.max(1.44, Math.sqrt(area * (aspect < .88 ? .58 : 1.38)));
    const back = -d / 2 + .015;
    literature = rowLayout(papers, rackX, back, available);
    equipment = rowLayout(cargo, rackX, papers.length ? literature.max.z + (cartonlet ? .372 : .137) : back, available);
    rack.copy(literature).union(equipment);
  }
  layout(1.5);
  const packedShift = vector();
  const origin = vector();
  const temp = vector();
  const finish = vector();
  function pose(seconds: number) {
    const t = seconds;
    if (carton.header) carton.stand(root, 1 - ease(t, .39, plan.open));
    const close = ease(t, plan.allOut + .02, plan.layTime - .08);
    const shift = (rowZ - station.z) * ease(t, plan.allOut + .91, plan.layTime - .01);
    const open = Math.min(ease(t, plan.open, plan.clear), 1 - close);
    carton.open(open);
    packedShift.y = carton.base.position.y;
    const transfer = (t - plan.take) / (plan.unlock - plan.take || 1);
    const release = (t - plan.lift) / (plan.settle - plan.lift);
    const hero = ease(t, plan.pickEnd, plan.duration - .05);
    const tilt = clock ? 0 : .16;
    root.visible = true;
    carton.root.visible = true;
    carton.cover.visible = carton.base.visible = true;
    puzzle.visible = true;
    puzzle.rotation.set(0, 0, 0);
    origin.copy(start).add(packedShift);
    if (storage) {
      storage.root.visible = true;
      storage.root.rotation.set(0, 0, 0);
      storage.root.scale.setScalar(1);
      move(storage.root.position, origin, station, transfer, clearance);
      storage.open(Math.min(ease(t, plan.unlock, plan.caseEnd - .155), 1 - close));
      storage.root.position.z += shift;
      origin.copy(storage.root.position);
    }
    if (insert) origin.set(insert.x, insert.puzzleY, insert.z);
    move(puzzle.position, origin, landing, release, storage && !insert ? 1.85 : clearance);
    puzzle.position.y += hero * rise;
    puzzle.position.z += shift;
    puzzle.rotation.y = (clock ? 0 : -.4) * Math.sin(Math.PI * ease(release, .25, 1)) + hero * tilt;
    if (insert) puzzle.rotation.y += insert.angle * (1 - ease(release, .23, .81));
    puzzle.rotation.x = clock ? hero * 1.18 : 0;
    const kinetic = (node: Cluster, u: number, src: Point, scale: number) => {
      const progress = ease(u, .34, .84);
      const s = lerp(scale, 1, progress);
      const o = node.root;
      o.visible = true;
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(s);
      if (paperIds.has(node)) o.scale.y *= lerp(capacity, 1, progress);
      node.arrange(progress);
      const peak = Math.max(clearance, node.extent.y / 2 + h + .33);
      move(o.position, src, node.end, u, peak);
    };
    for (const [i, paper] of papers.entries()) {
      const u = (t - plan.literature - i * .17) / 1.06;
      kinetic(paper, u, temp.copy(paper.start).add(packedShift), paper.scale);
    }
    if (cartonlet) {
      const u = (t - plan.accessories) / .94;
      kinetic(cartonlet, u, temp.copy(cartonlet.start).add(packedShift), cartonlet.scale);
      cartonlet.open(Math.min(ease(t, plan.accessories + .95, plan.unpack), 1 - close));
    }
    for (const [i, item] of loose.entries()) {
      const u = (t - plan.unpack - i * plan.stagger) / 1.01;
      let s = item.scale;
      if (item.nested && cartonlet) {
        s *= cartonlet.root.scale.x;
        temp.copy(item.start).multiplyScalar(cartonlet.root.scale.x).add(cartonlet.root.position);
      } else temp.copy(item.start).add(packedShift);
      kinetic(item, u, temp, s);
      if (item.part.kind === 'box' || item.part.kind === 'charger') item.open(0);
    }
    finish.copy(puzzle.position);
    if (hero === 1) {
      carton.root.visible = false;
      for (const item of parts) item.root.visible = false;
    }
  }
  function inspect(id: string, open: number, flip: number) {
    if (carton.header) carton.stand(root, 0);
    const outer = id === 'carton' || id === 'carton-lid' || id === 'carton-base';
    carton.root.visible = outer;
    puzzle.visible = id === 'cube';
    if (puzzle.visible) {
      puzzle.position.set(0, 0, 0);
      puzzle.rotation.set(clock ? 1.57 : 0, 0, 0);
    }
    for (const item of parts) {
      item.root.visible = item.part.id === id;
      if (!item.root.visible) continue;
      item.root.position.set(0, 0, 0);
      item.root.scale.setScalar(1);
      item.root.rotation.set(0, 0, Math.PI * flip);
      item.arrange(1);
      item.open(open);
    }
    carton.cover.visible = id !== 'carton-base';
    carton.base.visible = id !== 'carton-lid';
    carton.open(id === 'carton' ? open : 0);
  }
  function dispose() {
    carton.dispose();
    for (const part of parts) part.dispose();
  }
  return { root, carton, puzzle, parts, storage, clock, station, landing, rowZ, rise,
    pose, layout, inspect, dispose, rack, get literature() { return literature; }, get equipment() { return equipment; }, finish };
}

export type Collection = ReturnType<typeof assemble>;
