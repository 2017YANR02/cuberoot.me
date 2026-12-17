import { Matrix4, Quaternion, Vector3 } from 'three';
import { SIZE } from '../define';
import tweener, { type Tween } from '../tweener';
import { contactPlan, crossing, turnBand, type ContactPlan, type Crossing, type TurnBand } from './sliceContact';
import CubeGroup from './group';

const smooth = (p: number) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);
const contains = (band: TurnBand, layer: number) => layer >= band.lo && layer <= band.hi;

// AXIS_VECTOR points toward the low end of each axis. A face can lift
// outwards. An inner strip stays on its rail and opens the two neighbouring
// slabs in opposite directions. Moving it bodily would close the other gap.
function yieldSide(band: TurnBand, layer: number, sign: number) {
  if (!band.inner) return contains(band, layer) ? -sign : 0;
  return (sign > 0 ? layer < band.lo : layer > band.hi) ? sign : 0;
}

/** A and B share pieces, but the puzzle permutation must be committed in
 * order. Carry A's actual visible remainder on top of the newly acquired
 * B slice. Membership is by physical piece, after A and before B. */
export class CornerCut {
  private readonly a: Vector3;
  private readonly b: Vector3;
  private readonly slots: Uint16Array;
  private readonly transforms: Matrix4[];
  private readonly lifts: Vector3[];
  private readonly old = new Matrix4();
  private readonly incoming = new Matrix4();
  private readonly undo = new Matrix4();
  private opposite?: ContactPlan;
  private readonly error: number;
  private readonly core: number;
  private readonly play: number;
  private timer?: Tween;
  private clock = 0;
  private progress = 0;
  private readonly carry?: Map<number, {
    rotation: Quaternion; position: Vector3; matrix: Matrix4; lift: Vector3;
  }>;
  private readonly blend = new Quaternion();
  private finalAngle?: number;

  constructor(
    previousAxis: string,
    readonly next: CubeGroup,
    private readonly band: TurnBand,
    private plan: ContactPlan,
    private held: boolean,
    interrupted?: CornerCut,
    private readonly preview = false,
  ) {
    this.error = Math.max(...plan.paths.map(c => Math.abs(c.error)));
    this.a = CubeGroup.AXIS_VECTOR[previousAxis];
    this.b = CubeGroup.AXIS_VECTOR[next.axis];
    const { cube } = next;
    const { order, instancedRenderer: renderer } = cube;
    // The two neighbours of a strip share the available axial play. Cap
    // their travel by the moulded shoulder height, in grid units.
    const shape = renderer.turnOutline;
    const shoulder = shape ? (shape.shoulder + shape.gap / 2) * order / (2 * shape.half) : .08;
    this.play = Math.min(.12, Math.max(.02, shoulder));
    // All pieces on a line parallel to the intersection have the same
    // correction. Cache by row/column, including the stationary neighbours.
    this.transforms = Array.from({ length: order * order }, () => new Matrix4());
    this.lifts = this.transforms.map(() => new Vector3());
    this.core = order ** 3;
    this.slots = new Uint16Array(this.core + 1);
    const stride = (axis: string) => axis === 'x' ? 1 : axis === 'y' ? order : order * order;
    const row = stride(previousAxis), column = stride(next.axis);
    for (const [index, piece] of cube.cubelets) {
      this.slots[piece.initial] = Math.floor(index / row) % order * order + Math.floor(index / column) % order;
    }
    const key = renderer.sliceModel?.coreLayer ?? (() => Math.floor(order / 2));
    this.slots[this.core] = key(previousAxis) * order + key(next.axis);

    // A third gesture may start while the previous pair is still in
    // contact. Collapse that pose once per piece. Never chain old timers.
    if (interrupted) {
      this.carry = new Map();
      for (const id of [...cube.initials.keys(), this.core]) {
        const pose = interrupted.transform(id);
        this.carry.set(id, {
          rotation: new Quaternion().setFromRotationMatrix(pose),
          position: new Vector3().setFromMatrixPosition(pose),
          matrix: new Matrix4(), lift: new Vector3(),
        });
      }
    }
    // A scrubbed stroke supplies its own clock. Keep the transforms alive at
    // the end of the stroke so that a backwards seek can reopen the seam.
    if (preview) this.clock = 1;
    this.update();
    if (!preview) this.run();
  }

  // A quick pointer can cross a whole face between display frames. Give
  // the shoulders time to pass even then. A deliberately held offset,
  // however, can be inspected at any point by stopping the second finger.
  private run() {
    const response = this.band.response;
    const distance = this.error / response.step;
    const duration = response.duration(distance) * (.37 + .32 * Math.min(1, Math.sqrt(distance * 4)));
    const start = this.clock;
    this.timer = tweener.tween(start, 1, duration * (1 - start), t => {
      this.clock = t;
      this.update();
      this.next.cube.dirty = true;
      return t === 1;
    }, 'linear');
  }

  // A finger can back out and push the other way without lifting.
  // Test the requested direction immediately, but switch the rendered
  // shoulders only when the visible stroke actually crosses zero.
  private direction(angle: number) {
    if (!this.held || angle * this.plan.paths[0].direction >= 0) return this.plan;
    return this.opposite ??= contactPlan(this.plan.paths.map(c => ({
      ...crossing(c.band, this.band, c.offset, angle), error: c.error,
    })), true);
  }

  loadFor(angle: number) {
    const plan = this.direction(angle);
    return plan.allowed ? plan.load : null;
  }

  release(target: number) {
    // On a very short stroke the second group can drop at zero before
    // its first render. Let A finish seating even without a B tween.
    if (Math.abs(this.next.angle - target) < 1e-6) this.finalAngle = target;
    if (!this.held) return;
    this.plan = this.direction(this.next.angle);
    this.held = false;
    if (this.clock !== this.progress) {
      if (this.timer) tweener.cancel(this.timer);
      this.clock = this.progress;
      this.run();
    }
  }

  get detached() { return this.finalAngle !== undefined; }

  /** Forward cutting brings the two neighbouring edge pieces together.
   * Project both rounded shoulders onto candidate contact normals. The
   * least separating displacement gives the travel needed along the two
   * axles. Lengths are in grid units, angles in radians. */
  private forwardLift(u: number, v: number, borderA: number, borderB: number) {
    const { order, instancedRenderer: r } = this.next.cube;
    const shape = r.turnOutline;
    const scale = shape ? order / (2 * shape.half) : 1;
    const arm = order / 2;
    const gap = shape ? shape.gap * scale : 0;
    const radius = shape ? (shape.wing || shape.corner) * scale : .29;
    const cu = Math.cos(u), cv = Math.cos(v);
    const dx = arm * Math.abs(Math.sin(u)) - borderB * (1 - cu) - gap;
    const dy = arm * Math.abs(Math.sin(v)) - borderA * (1 - cv) - gap;
    let travel = Math.min(dx / .6, dy);
    for (let i = 1; i < 12 && travel > 0; i++) {
      const x = i / 12, y = 1 - x;
      // A fillet replaces a sharp corner by a circular arc.
      const roundA = x * cu + y - Math.hypot(x * cu, y);
      const roundB = x + y * cv - Math.hypot(x, y * cv);
      travel = Math.min(travel, (dx * x + dy * y - radius * (roundA + roundB)) / (.6 * x + y));
    }
    return Math.max(0, travel);
  }

  // On narrow inner tracks the old row must seat earlier. Find the
  // largest fraction of the two proposed angles that fits the rounded
  // shoulders. Preserving the ratio keeps both gestures moving instead
  // of stopping the incoming one until the old layer has snapped flat.
  private fitStrips(crossings: Crossing[], remaining: number, v: number) {
    let scale = 1;
    for (const cut of crossings) {
      if (!cut.band.inner && !this.band.inner) continue;
      const u = cut.error * remaining;
      for (const { a, b, reverse, lift } of cut.contacts) {
        if (reverse) continue;
        const gap = this.play * lift;
        if (this.forwardLift(u * scale, v * scale, a.border, b.border) <= gap) continue;
        let low = 0, high = scale;
        for (let step = 0; step < 10; step++) {
          const f = (low + high) / 2;
          if (this.forwardLift(u * f, v * f, a.border, b.border) <= gap) low = f;
          else high = f;
        }
        scale = low;
      }
    }
    return scale;
  }

  update() {
    const angle = this.finalAngle ?? this.next.angle;
    const { paths: crossings, sweep, takeup } = this.direction(angle);
    const stroke = Math.min(1, Math.abs(angle) / sweep);
    const p = this.progress = this.held ? Math.min(stroke, this.clock) : this.clock;
    if (p >= 1 && !this.preview) {
      this.dispose();
      return;
    }

    // The incoming shoulder rises before the first layer seats. Use
    // the tightest remaining clearance if several parallel strips return.
    const seated = smooth((p - takeup) / (1 - takeup));
    const entry = Math.min(Math.abs(angle), p * sweep) * Math.sign(angle);
    let clearance = 1;
    for (const cut of crossings) {
      const u = cut.error * (1 - seated);
      clearance = Math.min(clearance, smooth(cut.limit / Math.max(1e-6, Math.abs(u))));
    }
    const proposed = clearance * (entry * (.88 + .12 * seated) + (angle - entry) * smooth((p - .48) / .52));
    const fit = this.fitStrips(crossings, 1 - seated, proposed);
    const v = proposed * fit;
    const remaining = (1 - seated) * fit;

    // The live meshes already include Rb(angle). Replace it by
    // Rb(v) Ra(u) on each shared strip without shearing the plastic.
    const { order } = this.next.cube;
    this.incoming.makeRotationAxis(this.b, v);
    this.undo.makeRotationAxis(this.b, -angle);
    for (let i = 0; i < order; i++) {
      const moving = crossings.find(c => contains(c.band, i));
      this.old.makeRotationAxis(this.a, (moving?.error ?? 0) * remaining);
      for (let j = 0; j < order; j++) {
        const slot = i * order + j;
        const m = this.transforms[slot];
        if (contains(this.band, j)) m.multiplyMatrices(this.incoming, this.old).multiply(this.undo);
        else m.copy(this.old);
        this.lifts[slot].set(0, 0, 0);
      }
    }

    for (const cut of crossings) {
      const u = cut.error * remaining;
      const pressure = Math.abs(Math.sin(u) * Math.sin(v));
      for (const { a, b, reverse, lift } of cut.contacts) {
        const push = reverse ? Math.min(.17, 1.46 * pressure * lift)
          : Math.min(.26, Math.max(pressure * lift, this.forwardLift(u, v, a.border, b.border) * (1 + .1 * lift)));
        const gap = SIZE * (cut.band.inner || this.band.inner
          ? Math.min(push, this.play * lift) : push);
        // Each slab opens only as much as its most loaded contact needs.
        // Two crossing inner layers share four contacts, not four stacked lifts.
        for (let i = 0; i < order; i++) {
          const up = yieldSide(cut.band, i, a.sign) * gap * (reverse ? .17 : 1);
          const reach = reverse ? (contains(cut.band, i) ? 1 : .55) : .6;
          for (let j = 0; j < order; j++) {
            const out = yieldSide(this.band, j, b.sign) * gap * reach;
            const travel = this.lifts[i * order + j];
            const da = travel.dot(this.a), db = travel.dot(this.b);
            if (Math.abs(up) > Math.abs(da)) travel.addScaledVector(this.a, up - da);
            if (Math.abs(out) > Math.abs(db)) travel.addScaledVector(this.b, out - db);
          }
        }
      }
    }
    for (let slot = 0; slot < this.transforms.length; slot++) this.transforms[slot].setPosition(this.lifts[slot]);
    this.carry?.forEach((prior, id) => {
      const fade = 1 - smooth(p);
      this.blend.identity().slerp(prior.rotation, fade);
      prior.matrix.makeRotationFromQuaternion(this.blend)
        .setPosition(prior.lift.copy(prior.position).multiplyScalar(fade))
        .multiply(this.transforms[this.slots[id]]);
      prior.lift.setFromMatrixPosition(prior.matrix);
    });
  }

  private transform(id: number) {
    return this.carry?.get(id)?.matrix ?? this.transforms[this.slots[id]];
  }

  apply(initial: number, matrix: Matrix4) {
    matrix.premultiply(this.transform(initial));
  }

  /** The hub follows its keyed layer, but never the separation between
   * shoulders. Deriving it from three lifted centres would skew the core. */
  applyCore(matrix: Matrix4) {
    matrix.premultiply(this.transform(this.core)).setPosition(0, 0, 0);
  }

  lift(initial: number) {
    return this.carry?.get(initial)?.lift ?? this.lifts[this.slots[initial]];
  }

  dispose() {
    if (this.timer) tweener.cancel(this.timer);
    const renderer = this.next.cube.instancedRenderer;
    if (renderer.cornerCut === this) renderer.cornerCut = undefined;
  }
}

/** Reversible, single-seam experiment on an idle sample cube. Angles are
 * in engine coordinates, relative to the chosen seat. Do not enqueue turns
 * or advance the page's tweener while seeking the experiment. */
export function previewCornerCut(previous: CubeGroup, next: CubeGroup, error: number, direction: number) {
  const { cube } = next;
  const renderer = cube.instancedRenderer;
  if (cube !== previous.cube || cube.busy || renderer.cornerCut || previous.axis === next.axis ||
      !renderer.turnResponse || !Number.isFinite(error) || !Number.isFinite(direction) || !direction) return;
  const band = turnBand(next);
  const contact = crossing(turnBand(previous), band, error, direction);
  const plan = contactPlan([{ ...contact, error }], true);
  const group = plan.allowed ? next : previous;
  const sign = Math.sign(direction);
  if (!group.holdPreview(plan.allowed ? sign * band.response.step : 0)) return;
  if (plan.allowed) {
    renderer.cornerCut = new CornerCut(previous.axis, next, band, plan, true, undefined, true);
  } else {
    previous.angle = error;
  }
  let active = true;
  return {
    seek(stroke: number) {
      if (!active || !Number.isFinite(stroke)) return;
      // Same blocked compliance as Controller.canStartLayer. Only the
      // previous layer flexes under pressure, and no turn is committed.
      group.angle = plan.allowed ? sign * stroke
        : error * (1 - .06 * Math.min(1, Math.abs(stroke) / (.025 + .16 * plan.load)));
    },
    dispose() {
      if (!active) return;
      active = false;
      renderer.cornerCut?.dispose();
      group.angle = 0;
      group.drop();
    },
  };
}
