import { SIM_TICKS_PER_SECOND } from '../support/sim-timing';
import { designPhysics, type Design } from './workshop';

export interface FactorySurface {
  /** True adhesive film, fitted faceplates, interlocking coloured shells,
   * integral moulding, printing, dial inlays or paint. Stickerless alone
   * leaves the joins between individual pieces of plastic unconfirmed. */
  form: 'sticker' | 'tile' | 'split' | 'molded' | 'print' | 'inlay' | 'paint' | 'stickerless' | 'unknown';
  /** Some cubes have fitted tiles on the corners and centre, but two
   * full-depth coloured halves on each edge (HuangLong V2). */
  splitEdges?: boolean;
  /** Embedded moving clock hands, independent of how the hour marks are made. */
  inlaidHands?: boolean;
  /** The carrier can be a multi-piece moulding even under black vinyl. */
  splitFrame?: boolean;
  filmMm?: number;
  /** Exposed plastic border and corner radius of the adhesive or paint mask. */
  marginMm?: number;
  radiusMm?: number;
  /** A cut next to the outside bevel can have a wider margin and tighter bend. */
  outsideMarginMm?: number;
  outsideRadiusMm?: number;
  coat?: 'uv' | 'iridescent' | 'textured' | 'nano' | 'gloss' | 'soft-gloss' | 'matte' | 'velvet' | 'frosted' | 'semi-frosted' | 'satin' | 'soft' | 'none' | 'unknown';
  /** sRGB swatches. frame = visible piece body, core = hub or ball only. */
  frame?: number;
  core?: number;
  /** Only split the outer ball from the enclosed axle when both are documented. */
  shaft?: number | 'faces';
  shaftClear?: boolean;
  /** Light passes through the face itself, independently of the frame. */
  faceClear?: boolean;
  /** Optional adhesive sheets on the translucent seasonal editions. */
  stickerKit?: boolean;
  artwork?: 'aqualis' | 'amyth' | 'umbra';
  frameClear?: boolean;
  coreClear?: boolean;
  /** Swap the default left and right pigments on a mirrored Western colour scheme. */
  mirrored?: boolean;
  /** Optional face colours in U R F D L B order. */
  colors?: readonly [number, number, number, number, number, number];
}

/** Only physical attributes cross into the renderer. No catalog, language, URL or source data. */
export interface FactoryHardware {
  /** Only supplied by the virtual CubeRoot 3x3. No factory entry can be overridden. */
  design?: Design;
  id: string;
  edition: string;
  brand: string;
  mechanism: 'plain' | 'magnetic' | 'core' | 'repelling' | 'maglev' | 'maglev-core' | 'maglev-repelling' | 'magdrive' | 'unknown';
  mm?: number;
  grams?: number;
  /** Stock inertia estimate for modified pieces whose new mass is unknown. */
  stockGrams?: number;
  magnets?: number;
  smart?: boolean;
  finish?: 'uv' | 'matte' | 'gloss' | 'sticker' | 'frosted';
  /** Published reference at the documented configuration, in degrees from alignment. */
  alignment?: number;
  sliceAlignment?: number;
  surface?: FactorySurface;
  controls: Partial<Record<'travel' | 'tension' | 'magnet' | 'edge' | 'cap', number>> & { screw?: boolean };
  travel: number;
  tension: number;
  magnet: number;
  edge: number;
  cap: number;
  /** Fractional turns from the neutral screw position, positive tightens. */
  screwTurns?: number;
}

export type TurnForces = {
  loose: number;
  preload: number;
  strength: number;
  push: number;
  friction: number;
  /** Extra effort to unseat an indexed layer, separate from its free return angle. */
  breakaway?: number;
  rebound?: number;
  repel?: number;
};
type Limits = { forward: number; reverse: number };
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const radians = Math.PI / 180;
const smooth = (x: number) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const adjust = (value: number, stops?: number) =>
  stops && stops > 1 ? (value - Math.ceil(stops / 2)) / (stops - 1) : 0;

export function increasingTravel(hw: FactoryHardware) {
  return !!hw.design || hw.brand === 'GAN' || hw.brand === 'DaYan';
}

/** Signed degrees per step as viewed from outside the cap. Counts are from
 * the installed edition. The number of printed repeats is estimated where
 * only a photograph of the cam is available. */
export function factoryDegrees(hw: FactoryHardware) {
  const { controls: c, id, brand } = hw;
  const pitch = (count?: number, repeats = 1) => count ? 360 / count / repeats : 0;
  const step = {
    travel: pitch(c.travel, 2), tension: -pitch(c.tension, 2),
    magnet: pitch(c.magnet, 2), edge: pitch(c.edge, 2), cap: pitch(c.cap),
  };
  if (hw.design) return { ...step, travel: 30, tension: -30 };
  if (id === '222-tengyun-plus') return { ...step, magnet: 45 };
  if (id === '222-gan251-ui') return { ...step, travel: 40, tension: 45, magnet: 20 };
  if (id === 'pyram-gan') return { ...step, travel: 120, tension: 0 };
  // Six compression numbers repeat three times around the Solar S spring seat.
  if (id === 'pyram-solar-s') return { ...step, tension: -20 };
  if (id.startsWith('sq1-gan')) return { ...step, travel: 20, tension: 30 };
  if (id === 'minx-shengshou-yufeng') return { ...step, tension: 30 };
  // TG V2 has 18 positions around both rims. Six travel and corner
  // numbers repeat three times, nine compression and edge numbers twice.
  if (id === '333-tg-v2') return { ...step, travel: -20, tension: -20, magnet: -20, edge: -20 };
  // HuangLong V2 has three runs of 1–6. The outer pitch is estimated
  // from the six lobes under the yellow cam.
  if (id === '333-huanglong-v2') return { ...step, travel: -20, tension: 60 };
  if (id === '333-ms3r') return { ...step, tension: -24, travel: 90 };
  // The holes in the centre plate move counterclockwise for tighter travel.
  // The star turns clockwise for greater compression and carries that plate.
  if (id.startsWith('333-m-pro-v3')) return { ...step, travel: -22.5, tension: 22.5 };
  if (id === '333-tornado-v5') return { ...step, travel: -22.5, tension: 22.5, magnet: 120 / 9, edge: -20 };
  if (id === '333-tornado-v4-ai') return { ...step, travel: -24, tension: 24 };
  // Two copies of 1–5 on the outer scale. The inner pitch is estimated
  // from the opposite windows in the centre of the production part.
  if (id === 'skewb-wingy-v2') return { ...step, travel: 36, tension: -36 };
  if (id === '333-mfg-g3') return { ...step, travel: -30, tension: 30 };
  if (id === '333-zhanchi-v5') return { ...step, travel: 72, tension: -72, magnet: 30, edge: -24 };
  // Opposed scales on the YJ adjustment drums. Aero has an additional
  // independent five-stop cam inside the six-stop ring.
  if (id === '333-mgc3-beta' && hw.edition === 'aero') return { ...step, travel: -36, tension: -30 };
  if (hasMetaHousing(hw) || id === '333-mgc3-beta') return { ...step, tension: -20 };
  if (brand === 'GAN') return { ...step, travel: pitch(c.travel, c.tension === 12 ? 3 : 1), tension: pitch(c.tension) };
  if (brand === 'DaYan') return { ...step, travel: -step.travel };
  if (brand === 'YJ') return { ...step, tension: -pitch(c.tension) };
  if (brand === 'MoYu' && c.magnet === 8) return { ...step, magnet: 15 };
  return step;
}

// The Stellar Ultra teardown shows the META3 housing and six-arm hub.
// Brand, trim, published specs and bundled accessories remain independent.
export function hasMetaHousing(hw?: Pick<FactoryHardware, 'id' | 'edition'>) {
  return hw?.id === '333-meta3' || (hw?.id === '333-stellar' && hw.edition === 'ultra');
}

/** Each face uses one lower magnetic ring and four discs in the upper seat. */
export function fourDiscSeat(hw: Pick<FactoryHardware, 'id' | 'mechanism'>) {
  return hw.mechanism.startsWith('maglev')
    && (hw.id === '333-guhong-pro-plus' || hw.id === '333-zhanchi-v5');
}

export function hasSpareFeet(hw?: Pick<FactoryHardware, 'id' | 'edition'>) {
  return (hw?.id === '333-mgc3-beta' && (hw.edition === 'core' || hw.edition === 'maglev'))
    || (hw?.id === '333-meta3' && hw.edition === 'wing-core');
}

// Each spare is nonmagnetic. The hub and corner magnets and the six
// suspension assemblies all remain installed during a swap.
function installedDrive(hw: FactoryHardware): FactoryHardware['mechanism'] {
  if (hasSpareFeet(hw) && hw.cap === 2) {
    if (hw.mechanism === 'maglev-repelling') return 'maglev-core';
    if (hw.mechanism === 'repelling') return 'core';
  }
  return hw.mechanism;
}

export function factoryForces(hw: FactoryHardware): TurnForces {
  if (hw.design) return designPhysics(hw.design).forces;
  const mechanism = installedDrive(hw);
  const { controls } = hw;
  const spring = !mechanism.startsWith('maglev') && mechanism !== 'magdrive';
  const repelling = mechanism.includes('repelling') || mechanism === 'magdrive';
  const core = repelling || mechanism.includes('core');
  const ed = adjust(hw.edge, controls.edge);
  // ESTAR's 4/2, 6/2, 8/2 and 6/3 are layouts, not an ordered strength
  // scale. Extra rim magnets have a different lever arm from hub magnets.
  const rod = hw.id === 'clock-estar' && controls.magnet
    ? [-.33, 0, .33, .21][hw.magnet - 1] ?? 0
    : adjust(hw.magnet, controls.magnet) * (hw.id === '222-tengyun-plus' ? -1 : 1);
  // VIN3 turns the corner weights through 180°. Its CFRS switch changes
  // mass distribution. It is not an extra set of corner magnets.
  // Independent tip and slice inserts must not change the main detents.
  const localInsert = hw.id === 'pyram-bell-v2' || hw.id === 'sq1-estar';
  const cap = hw.id === '333-vin3' || localInsert || hasSpareFeet(hw) ? 0 : adjust(hw.cap, controls.cap);
  const preload = adjust(hw.tension, controls.tension);
  const loose = adjust(hw.travel, controls.travel) * (increasingTravel(hw) ? 1 : -1)
    - (controls.screw ? (hw.screwTurns ?? 0) * .57 : 0);
  return {
    loose, preload,
    // NeZha uses two strengths with the same 96 positions. The difference
    // is estimated independently of the extra half gram in the strong kit.
    strength: (repelling ? .34 : core ? .1 : -.28)
      + (hw.id === '555-nezha' && hw.edition === 'strong' ? .3 : 0)
      + (controls.edge ? 1.15 : 1.65) * rod + ed * .82 + cap * .32,
    push: repelling ? .03 + ed * .012 : 0,
    friction: (spring ? .071 : 0) + (hw.id === '333-vin3' && hw.cap === 2 ? .023 : 0),
  };
}

// Estimates for the magnet paths at a neutral setting. A source for an
// individual edition takes precedence. A magnet count is not a force.
const reference: Record<FactoryHardware['mechanism'], number> = {
  plain: 0, unknown: 0, magnetic: 8.5, maglev: 10, core: 17, repelling: 24,
  'maglev-core': 21, 'maglev-repelling': 28, magdrive: 36,
};

// Release tolerance is a pointer affordance, independent of magnetic force.
// NxN has a 10° aiming margin plus 2° for high-sensitivity sampling.
// Shorter detents need a smaller tolerance. Keep deliberate partial
// holds on the longer 120° and 180° sweeps too.
function releaseTolerance(step: number) {
  return step === Math.PI / 2 ? 12 * radians : Math.min(step / 12, 8 * radians);
}
export function captureTurn(angle: number, step = Math.PI / 2, field = 0) {
  if (!Number.isFinite(angle) || !Number.isFinite(step) || step <= 0) return;
  const window = Math.max(field, releaseTolerance(step));
  const center = Math.round(angle / step) * step;
  const offset = Math.abs(angle - center);
  // A full 45° field (GAN17) has no dead band. At the exact midpoint
  // neither seat is closer, so allow a deliberate half-turn inspection.
  if (!window || offset >= step / 2 - 1e-8 || offset > window + 1e-8) return;
  return center === 0 ? 0 : center;
}

export function magneticGain({ strength, loose, preload, push }: TurnForces) {
  return clamp(1 + .22 * strength + .14 * loose - .16 * preload + 2 * push, .48, 1.55);
}

/** A detent is measured about the nearest legal position. The self-aligning
 * range from rest, pressure exerted while held, and shoulder clearances are
 * three different quantities. All public angles and speeds are radians and
 * radians/s, except the explicitly labelled reference and diagnostic fields. */
export function turnResponse(
  degrees: number,
  forces: TurnForces,
  alignment: number,
  inertia = 1,
  sensor = 0,
  limits?: Limits & { mixed?: Limits; wide?: Limits },
  magnetic = true,
  bounds?: { min: number; max: number },
) {
  const { loose, preload, strength, push, friction } = forces;
  const step = degrees * radians;
  const resistance = clamp(1 - .105 * loose + .105 * preload + .035 * strength + friction + sensor
    + (forces.breakaway ?? 0), .72, 1.42);
  const magneticDrive = magnetic ? magneticGain(forces) : 0;
  const range = clamp(alignment * magneticDrive, bounds?.min ?? 0, Math.min(bounds?.max ?? Infinity, degrees * .5));
  const field = range * radians;
  const tolerance = releaseTolerance(step);
  // A finger resting on the layer can overcome the free-running torque.
  // Keep a small, exact seat at each pole and smoothly hand control back
  // outside that zone, without ever accumulating error over a double turn.
  const seat = Math.min(.128 * step, field * .53, (5.1 + range * .24) * radians);
  const reach = Math.min(.46 * step, Math.max(seat * 2.35, field * 1.07));
  const damping = clamp(.697 + .10 * preload - .095 * loose - .053 * strength + friction * .55 + sensor
    - .23 * (forces.rebound ?? 0), .48, .95);
  const w = Math.sqrt(1 - damping * damping);
  const flick = 3.4 * resistance * (1 + .17 * strength + range / degrees * .46) / inertia;
  const settle = clamp((1.02 - .12 * strength - .12 * preload + .13 * loose
    - range / degrees * .31 + (push ? 0 : .08) + friction + sensor) * inertia, .54, 1.75);
  const clearance = limits ?? { forward: 36 + 7 * loose - 4 * preload, reverse: 21 + 5 * loose - 4 * preload };

  function held(theta: number, inspecting: boolean, rest: number) {
    const center = Math.round(theta / step) * step;
    const error = theta - center;
    const offset = Math.abs(error);
    // A partial inspection must keep exact offsets away from the pole.
    // Fade in the same field at its outer limit to avoid a discontinuity
    // when the pointer first enters (or leaves) the capture range.
    const window = field;
    if (inspecting && (!window || offset >= window)) return theta;
    // Break away from zero with less dead travel than a pole reached mid-drag.
    const movingLock = center === 0 ? seat * .22 : seat;
    // As the finger stops pushing, let the actual magnets finish the
    // last few degrees. A nonmagnetic track has no such resting torque.
    const restingLock = Math.min(window * .86, step * .14);
    const lock = movingLock + Math.max(0, restingLock - movingLock) * smooth(rest);
    if (offset <= lock) return center;
    const phase = error * (2 * Math.PI / step);
    const drag = (resistance - 1) * Math.sin(phase) * (step / (2 * Math.PI))
      * (inspecting ? 1 - smooth(offset / window) : 1);
    const extent = center === 0 ? Math.min(reach, step * .169) : reach;
    const edge = inspecting ? Math.min(window, extent) : extent;
    const capture = field ? smooth((offset - lock) / (edge - lock)) : 1;
    // Repulsion works against the moving finger alongside friction. It never
    // counts as positive alignment. Inspection still allows an exact offset.
    const repulsion = forces.repel ? Math.sin(phase) * step * .09 * forces.repel : 0;
    return center + (error - drag + repulsion) * capture;
  }
  return {
    flick, settle, step, rangeDegrees: range, seatDegrees: seat / radians, assistDegrees: Math.round(tolerance / radians * 10) / 10,
    /** Test the raw stroke relative to any legal seat, including zero
     * after a previous turn has been baked into the puzzle state. */
    capture(angle: number): number | undefined {
      return captureTurn(angle, step, field);
    },
    drag(angle: number, start = 0, inspecting = false, rest = 0) {
      // The start can be the residue of a previous, interrupted tween.
      return held(start + angle, inspecting, rest) - start;
    },
    release(angle: number, velocity: number) {
      const center = Math.round(angle / step) * step;
      const error = Math.abs(angle - center);
      // A short sample produced by entering/leaving the pole must never
      // propel a correctly seated layer into an extra turn.
      if (error <= Math.max(tolerance, seat, step * .035) + 1e-8) return center;
      const speed = Math.max(0, Math.abs(velocity) - flick);
      const brake = field ? smooth(error / field) : 1;
      const coast = Math.min(.34 * step, speed * .042 * inertia / resistance) * brake;
      return Math.round((angle + Math.sign(velocity) * coast) / step) * step;
    },
    duration(distance: number) {
      return SIM_TICKS_PER_SECOND * (.112 + .082 * Math.sqrt(Math.min(1, Math.abs(distance)))) * settle;
    },
    spring(progress: number) {
      if (progress >= 1) return 1;
      if (progress <= 0) return 0;
      const t = 9.6 * progress;
      return 1 - Math.exp(-damping * t) * (Math.cos(w * t) + damping / w * Math.sin(w * t));
    },
    cut(offset: number, direction: number, pair?: 'mixed' | 'wide') {
      const reverse = offset * direction > 0;
      const track = (pair && limits?.[pair]) || clearance;
      const limit = (reverse ? track.reverse : track.forward) * radians;
      const ratio = Math.abs(offset) / Math.max(limit, 1e-6);
      const load = ratio * ratio * resistance * (reverse ? 1.28 : 1);
      // Estimate the cam path separately from the hard cutting limit. More
      // axial play lets the shoulders lift, preload resists it, and magnets
      // shorten the incoming stroke needed to finish seating the old face.
      const compliance = clamp(1 + .28 * loose - .24 * preload, .65, 1.4);
      const pull = field / step;
      const skew = Math.min(Math.abs(offset), .4 * step);
      const sweep = (reverse ? .085 * step + .86 * skew : .105 * step + .255 * skew)
        * clamp(1.18 + .13 * (resistance - 1) - .6 * pull, .82, 1.25);
      const lift = compliance * (1 + .14 * Math.min(load, 1));
      return { reverse, allowed: ratio <= 1 + 1e-9, load, sweep, lift, limit };
    },
  };
}
export type TurnResponse = ReturnType<typeof turnResponse>;

const normalMass = [87, 87, 55, 70, 107, 128, 154, 184];
const normalEdge = [60, 60, 51, 56, 59, 62, 65, 68];

// Compare like-sized mechanisms. Edge length does not represent the same
// swept radius on a clock, a tetrahedron and a cube. These are reference
// scales for the simulation, in mm and g, not product measurements.
const shapeScale: Record<string, [number, number]> = {
  clock: [104, 127], pyram: [96, 71], skewb: [56, 73],
  fto: [69, 83], minx: [71, 117], sq1: [54, 88],
};

/** Additional rail along an inner strip. A dual-track cube can have the
 * same face and corner magnets as a triple-track edition without the guide
 * along the slice. A finish or case colour alone never adds a magnet. */
export function hasInnerRail({ id, edition }: Pick<FactoryHardware, 'id' | 'edition'>) {
  if (id === '333-gan16') return edition !== 'standard';
  if (id === '333-gan16-ui' || id === '333-gan17') return true;
  if (id === '444-gan460-v2') return edition !== 'sp';
  if (id === '444-jinghong') return true;
  if (id === '444-vin-v2') return edition === 'apex';
  if (id === '555-warrior' || id === '666-warrior' || id === '777-warrior') {
    return edition === 'uv' || edition === 'magnetic';
  }
  return edition === 'triple' || edition === 'triple-uv';
}

// Estimated angular reach at neutral settings. These corrections correspond
// to different paths or bearings, not a conversion of magnet count to torque.
function trackScale(hw: FactoryHardware, slash: boolean) {
  switch (hw.id) {
    case 'clock-estar': return hw.edition === 'standard' ? 1 : 1.3;
    // The Chinese Knot release keeps the centre and edge detents but
    // removes the separate corner wheel detents (QiYi plate CN-06).
    case 'clock-qiyi': return hw.edition === '2025' ? 1 : 1.09;
    case 'clock-shengshou-v2': return 1.16;
    // MGC V2's stronger green edge/corner capsules part during a slash.
    // The weaker vertical magnets align the upper and lower layers.
    case 'sq1-mgc-v2': return slash ? 1.24 : 1;
    // JingHong adds a wing-to-core path to the three existing tracks.
    case '444-jinghong': return 1.08;
    case '444-solar-s4m': return hw.edition.endsWith('-uv') ? 1.11 : 1;
    case '333-meta3': return hw.edition === 'wing' ? 1.13 : 1;
    case 'pyram-gan': return hw.edition.startsWith('enhanced') ? 1.13 : 1;
    case 'skewb-gan': return hw.edition.startsWith('enhanced') ? 1.12 : 1;
    default: return 1;
  }
}

// The GAN562 mechanism diagram and the edition-specific comparisons in
// the local layer archive describe which track is harder to start. They
// do not measure angular reach. These small load differences are estimates.
function layerBreakaway({ id, edition }: FactoryHardware, inside: boolean) {
  const inner = inside ? .05 : -.025;
  switch (id) {
    case '555-gan562-m': return edition === 'uv' || edition === 'frosted' ? inner : 0;
    case '444-gan460-v2': return edition === 'uv' || edition === 'frosted' ? -inner * .5 : 0;
    case '444-aosu-v7': return edition === 'single-uv' ? inner : 0;
    case '444-qiyi-m-pro-v2': case '555-hong': case '666-shadow-v3':
      return edition === 'core-uv' ? inner : 0;
    case '555-nezha': return edition === 'medium' || edition === 'strong' ? inner : 0;
    case '555-mgc5': case '666-mgc6': case '777-mgc7':
      return edition === 'stickerless' ? inner : 0;
    case '444-zhilong': return edition === 'uv' || edition === 'magnetic' ? inner : 0;
    case '444-mgc4': case '555-zhilong': return edition === 'magnetic' ? inner : 0;
    default: return 0;
  }
}

// Use reachable settings for this version. Making the middle stop both
// the reference and the limit flattened the upper half of every scale.
function strongestGain(hw: FactoryHardware) {
  const { controls: c } = hw;
  return magneticGain(factoryForces({
    ...hw, travel: increasingTravel(hw) ? (c.travel ?? 1) : 1, tension: 1,
    magnet: hw.id === '222-tengyun-plus' ? 1 : (c.magnet ?? 1),
    edge: c.edge ?? 1, cap: hasSpareFeet(hw) ? hw.cap : (c.cap ?? 1),
    screwTurns: c.screw ? -1 : 0,
  }));
}

export function factoryResponse(hw: FactoryHardware, degrees = 90, order = 0, inside = false, pitchScale = 1) {
  if (hw.design) {
    const { forces, alignment, inertia, limits, field } = designPhysics(hw.design, inside);
    return turnResponse(degrees, forces, alignment, inertia, 0, limits, field > 0);
  }
  const forces = factoryForces(hw);
  if (order >= 4) forces.breakaway = layerBreakaway(hw, inside);
  const [length, weight] = shapeScale[hw.id.split('-')[0]] ?? [normalEdge[order] ?? 60, normalMass[order] ?? 87];
  const radius = (hw.mm ?? length) / length;
  const mass = (hw.grams ?? hw.stockGrams ?? weight) / weight;
  const inertia = clamp(Math.sqrt(mass) * radius, .75, 1.45)
    * (inside ? 1.08 : 1) * (hw.id === '333-vin3' && hw.cap === 2 ? 1.094 : 1);
  const layers = Math.max(0, order - 3);
  const space = forces.loose - .6 * forces.preload;
  const clearance = (forward: number, reverse: number) => ({
    forward: (forward + 8 * space) * pitchScale, reverse: (reverse + 7 * space) * pitchScale,
  });
  function cuttingLimits() {
    // The nonmagnetic GAN251 V2 publishes cutting limits, not alignment.
    if (hw.id === '222-gan251-v2') {
      return hw.travel === 2 ? { forward: 60, reverse: 30 } : { forward: 54, reverse: 26 };
    }
    if (order === 5 && hw.id === '555-gan562-m') {
      // GAN-562M-29 illustrates two wide turns at 36/20. For a single
      // captive strip estimate from the tighter mixed junction (20/12).
      const mixed = clearance(20, 12);
      return { ...(inside ? mixed : clearance(42, 22)), mixed, wide: clearance(36, 20) };
    }
    // Reference angles for unmeasured strips. The GAN460 M (original,
    // not V2) lists 22/15. Use the GAN562 mixed junction on 5x5 and
    // above, scaling with the angular pitch of the narrower rails.
    if (inside && order >= 4) return order === 4 ? clearance(22, 15) : clearance(20, 12);
    if (inside) return clearance(41, 23);
    return clearance((order === 2 ? 43 : 46) - layers * 5, (order === 2 ? 28 : 26) - layers * 3);
  }
  const limits = cuttingLimits();
  // Inner strips do not sweep the corner-core magnetic path. Use separate
  // values even if an outer face has a published self-alignment angle.
  const sliceOnly = hw.id === 'sq1-volt-v2' && hw.edition.startsWith('slice');
  const slash = degrees === 180;
  // The black-top ESTAR ships a pair of extra slice magnets (tribox).
  // The torque increase is estimated. The 15° U/D specification stays separate.
  if (slash && hw.id === 'sq1-estar' && hw.controls.cap === 2 && hw.cap === 2) forces.strength += .72;
  // A Square-1 has two distinct tracks. Published U/D measurements do
  // not apply to the half-turn of the slice, and vice versa.
  // Black moulding is the only confirmed change on this Pioneer.
  // Borrow the regular edition's setting without marking it as measured.
  const equivalent = hw.id === '333-tornado-v5' && hw.edition === 'pioneer-black' ? 40 : undefined;
  const driveType = installedDrive(hw);
  const changedFeet = driveType !== hw.mechanism;
  const published = inside || changedFeet ? undefined : slash ? hw.sliceAlignment : sliceOnly ? undefined : hw.alignment ?? equivalent;
  const referenceSpan = sliceOnly && !slash ? 0 : reference[driveType];
  const path = slash ? Math.min(16, referenceSpan * 1.22) : referenceSpan * degrees / 90 / (1 + .19 * layers);
  const drive = trackScale(hw, slash) / clamp(radius * mass ** .16, .84, 1.19);
  // Scale the stock angle by the estimated loss of the repelling path.
  // Only the full set of magnets has a published self-alignment angle.
  const adjusted = changedFeet && hw.alignment ? hw.alignment * referenceSpan / reference[hw.mechanism] : undefined;
  let alignment = published ?? adjusted ?? path * drive;
  if (inside) {
    const guided = hasInnerRail(hw);
    alignment = referenceSpan ? (guided ? 12.5 : 8.2) * drive / (1 + .095 * layers) : 0;
    // GAN16's removable corner rods do not adjust the centre/edge-foot
    // magnets. The later GAN17 relay uses the corner stalks as well.
    if (hw.id === '333-gan16') forces.strength = 0;
    forces.strength = forces.strength * .65 + (guided ? .15 : 0);
    forces.push = 0;
  }
  if (published) {
    const peak = strongestGain(hw);
    // The Pioneer is described as exceeding 40°. Keep that reference
    // in the middle and distribute the remaining travel up to half a turn.
    const pioneer = hw.id === '333-tornado-v5';
    const neutral = magneticGain(factoryForces({ ...hw, controls: {} }));
    const gain = magneticGain(forces);
    if (pioneer && peak > neutral && gain > neutral) {
      const fraction = (gain - neutral) / (peak - neutral);
      alignment = (published + (degrees / 2 - published) * fraction) / gain;
    } else {
      // GAN251 Air and Leap are nominal figures. For a stated maximum,
      // pin the strongest available setup to the quoted angle.
      const nominal = hw.id === '222-gan251-m' && hw.edition !== 'pro';
      alignment = published / (pioneer || nominal ? neutral : peak);
    }
  }
  return turnResponse(degrees, forces, alignment, inertia, hw.smart ? .04 : 0, limits, alignment > 0);
}

/** A Pyraminx tip rotates independently of the long edge and its
 * corner-to-core path. Changing main-layer magnets cannot pull a tip. */
export function tipResponse(hw: FactoryHardware) {
  const forces = factoryForces({ ...hw, controls: {}, mechanism: 'magnetic' });
  const magnetic = hw.mechanism !== 'plain' && hw.mechanism !== 'unknown';
  const boosted = hw.id === 'pyram-bell-v2' && hw.cap === 2;
  if (boosted) forces.strength += .4;
  const span = boosted ? 16 : hw.id === 'pyram-weilong' ? 14 : 11;
  return turnResponse(120, forces, magnetic ? span : 0, .61, 0, undefined, magnetic);
}
