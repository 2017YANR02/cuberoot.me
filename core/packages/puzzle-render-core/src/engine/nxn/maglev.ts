import { SIM_TICKS_PER_SECOND } from '../../support/sim-timing';

/** GAN16 Maglev MAX. The manual specifies the detents and the medium rod.
 * The two starting dial positions and the response curves are simulator choices. */
export interface MaglevSettings {
  /** Omitted on legacy GAN16 links. */
  model?: 'aolong-v6';
  travel: number;
  tension: number;
  magnet: number;
  repulsion: boolean;
}

export const MAGLEV_DEFAULT: Readonly<MaglevSettings> = {
  travel: 3, tension: 6, magnet: 2, repulsion: true,
};

// 20-magnet ball core, fixed edge and corner coupling. Middle detents
// are our starting point, not a claim about the factory preset.
export const AOLONG_DEFAULT: Readonly<MaglevSettings> = {
  model: 'aolong-v6', travel: 4, tension: 4, magnet: 2, repulsion: true,
};

export function maglevSettings(input?: Partial<MaglevSettings>): MaglevSettings {
  const aolong = input?.model === 'aolong-v6';
  const defaults = aolong ? AOLONG_DEFAULT : MAGLEV_DEFAULT;
  const detent = (key: 'travel' | 'tension' | 'magnet', count: number) => {
    const value = input?.[key];
    return value != null && Number.isInteger(value) && value > 0 && value <= count ? value : defaults[key];
  };
  if (aolong) return { ...defaults, travel: detent('travel', 8), tension: detent('tension', 8) };
  return {
    travel: detent('travel', 6), tension: detent('tension', 12), magnet: detent('magnet', 3),
    repulsion: input?.repulsion ?? MAGLEV_DEFAULT.repulsion,
  };
}

const quarter = Math.PI / 2;
const radians = Math.PI / 180;

/** Empirical clearances in degrees. The loose end approximates the published
 * 55° / 30° pair. No per-detent measurements are available for the MAX. */
export function maglevClearance({ model, travel, tension }: MaglevSettings) {
  if (model === 'aolong-v6') {
    // The MoYu distance scale closes the gap as its number increases.
    const gap = (8 - travel) / 7, give = (8 - tension) / 7;
    return { forward: 42 + 9 * gap + 3 * give, reverse: 18 + 9 * gap + 5 * give };
  }
  const space = (travel - 1) / 5;
  const yieldRoom = (12 - tension) / 11;
  return {
    forward: 43 + 8 * space + 4 * yieldRoom,
    reverse: 19 + 7 * space + 4 * yieldRoom,
  };
}

/** Only used by the physical model. Distances are radians, speeds radians/s.
 * Force, damping and inertia are perceptual fits, not a measured force curve. */
export function maglevResponse(settings: MaglevSettings) {
  const { travel, tension, magnet, repulsion } = settings;
  const aolong = settings.model === 'aolong-v6';
  const loose = aolong ? (4 - travel) / 7 : (travel - 3) / 5;
  const preload = aolong ? (tension - 4) / 7 : (tension - 6) / 11;
  const strength = aolong ? .28 : magnet - 2;
  const limits = maglevClearance(settings);
  const resistance = 1 - .105 * loose + .105 * preload + .035 * strength;
  const pull = .095 + .041 * strength;
  const torque = (r: number) => Math.sin(4 * r) * (pull - (aolong ? .038 : repulsion ? .027 : 0) * Math.cos(4 * r));
  const flick = 3.4 * resistance * (1 + .22 * strength + (repulsion ? 0 : .14));
  const settle = 1 - .16 * strength - .15 * preload + .14 * loose + (repulsion ? 0 : .09);
  // Underdamped step response. A stiffer centre closes the gap sooner and
  // limits overshoot. Loose centres and stronger magnets rebound farther.
  const damping = .68 + .10 * preload - .095 * loose - .053 * strength;
  const w = Math.sqrt(1 - damping * damping);
  return {
    flick, settle,
    drag(angle: number, start: number) {
      const a = angle / resistance;
      return a - torque(start + a) + torque(start);
    },
    release(angle: number, velocity: number) {
      // A flick can cross the magnetic saddle. Holding still or reversing
      // one's finger before release removes that extra momentum.
      const speed = Math.max(0, Math.abs(velocity) - flick);
      const coast = Math.min(.54, speed * .043 / resistance);
      return Math.round((angle + Math.sign(velocity) * coast) / quarter) * quarter;
    },
    duration(distance: number) {
      return SIM_TICKS_PER_SECOND * (.114 + .078 * Math.sqrt(Math.min(1, distance))) * settle;
    },
    spring(progress: number) {
      if (progress >= 1) return 1;
      const t = 9.6 * progress;
      return 1 - Math.exp(-damping * t) * (Math.cos(w * t) + damping / w * Math.sin(w * t));
    },
    // Both signs are expressed as viewed from outside their respective faces.
    // U' followed by R loads a rounded shoulder. U then R loads its back edge.
    cut(offset: number, direction: number) {
      const reverse = offset * direction > 0;
      const limit = (reverse ? limits.reverse : limits.forward) * radians;
      const ratio = Math.abs(offset) / limit;
      const load = ratio * ratio * resistance * (reverse ? 1.28 : 1);
      return { reverse, allowed: ratio <= 1 + 1e-9, load };
    },
  };
}
