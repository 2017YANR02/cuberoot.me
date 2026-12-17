import { weiLongVersion, type WeiLongId } from './weiLongVersions';
import { magneticGain, turnResponse } from '../turnFeel';

export const HARDWARE_MODELS = [
  'gan17', 'aolong-v6', 'weilong-v11', 'mfg-large', 'mfg-compact',
  'gan16-ui', 'super-aolong-ai', 'tornado-v4-ai',
] as const;
export type HardwareModel = typeof HARDWARE_MODELS[number];

export interface MaglevSettings {
  /** Omitted on legacy GAN16 links. */
  model?: HardwareModel;
  version?: WeiLongId;
  travel: number;
  tension: number;
  magnet: number;
  repulsion: boolean;
  edgeMagnet?: number;
  cap?: number;
  screwTurns?: number;
  spring?: boolean;
}

export const MAGLEV_DEFAULT: Readonly<MaglevSettings> = {
  travel: 3, tension: 6, magnet: 2, repulsion: true,
};

export const AOLONG_DEFAULT: Readonly<MaglevSettings> = {
  model: 'aolong-v6', travel: 4, tension: 4, magnet: 2, repulsion: true,
};

// The click counts and directions describe the physical mechanisms. Mid-range
// starting positions and force curves are simulator choices. A negative step
// advances counterclockwise as seen from outside the open centre.
const gan = {
  drive: 'gan', travel: 6, tension: 12, degrees: { travel: 20, tension: 30 },
  magnets: 3, edgeMagnets: 0, removable: true, defaults: MAGLEV_DEFAULT,
} as const;
const aolong = {
  drive: 'moyu', travel: 8, tension: 8, degrees: { travel: 22.5, tension: -22.5 },
  magnets: 0, edgeMagnets: 0, removable: false, defaults: AOLONG_DEFAULT,
} as const;
const mfg = {
  drive: 'mfg', travel: 6, tension: 6, degrees: { travel: -30, tension: 30 },
  magnets: 3, edgeMagnets: 3, removable: false,
  defaults: { travel: 3, tension: 3, magnet: 2, edgeMagnet: 2, repulsion: true },
} as const;

export function tuningProfile(model?: HardwareModel, version?: WeiLongId): {
  drive: 'gan' | 'moyu' | 'mfg' | 'tornado';
  travel: number;
  tension: number;
  degrees: Readonly<{ travel: number; tension: number }>;
  magnets: number;
  edgeMagnets: number;
  removable: boolean;
  defaults: Readonly<MaglevSettings>;
} {
  switch (model) {
    case 'gan17': return { ...gan, defaults: { ...MAGLEV_DEFAULT, model } };
    case 'gan16-ui': return { ...gan, magnets: 0, removable: false, defaults: { ...MAGLEV_DEFAULT, model, repulsion: false } };
    case 'aolong-v6': return aolong;
    case 'weilong-v11': {
      const v = weiLongVersion(version);
      // PiCubeShop KAxpKx_IQ-Q 0:34 and MackeeCube kQSElXYLPDQ 26:23
      // show 3/3 across all four blue 8-magnet kits.
      // The stock 8M UV is also shown at 3/3 before any adjustment
      // (Bằng Speedcuber kCYyEAn6RyA, 211–216 s).
      const preset = v.id === '8m' || v.ferrocore || (v.picube && v.core === 8) ? 3 : AOLONG_DEFAULT.travel;
      return { ...aolong, defaults: { ...AOLONG_DEFAULT, model, version: v.id,
        travel: preset, tension: preset, spring: v.spring, repulsion: v.edgeRepulsion } };
    }
    case 'mfg-large':
    case 'mfg-compact': return { ...mfg, defaults: { ...mfg.defaults, model } };
    case 'super-aolong-ai': return { ...aolong, magnets: 8,
      defaults: { ...AOLONG_DEFAULT, model, magnet: 4, repulsion: false, spring: false } };
    case 'tornado-v4-ai': return {
      drive: 'tornado', travel: 5, tension: 5, degrees: { travel: -24, tension: 24 },
      magnets: 5, edgeMagnets: 0, removable: false,
      defaults: { model, travel: 3, tension: 3, magnet: 3, repulsion: false, spring: true },
    } as const;
    default: return gan;
  }
}

export function maglevSettings(input?: Partial<MaglevSettings>): MaglevSettings {
  const profile = tuningProfile(input?.model, input?.version);
  const defaults: MaglevSettings = profile.defaults;
  const detent = (key: 'travel' | 'tension' | 'magnet' | 'edgeMagnet', count: number) => {
    const value = input?.[key];
    return value != null && Number.isInteger(value) && value > 0 && value <= count ? value : defaults[key]!;
  };
  return {
    ...defaults, travel: detent('travel', profile.travel), tension: detent('tension', profile.tension),
    magnet: detent('magnet', profile.magnets),
    ...(profile.edgeMagnets && { edgeMagnet: detent('edgeMagnet', profile.edgeMagnets) }),
    ...(profile.removable && { repulsion: input?.repulsion ?? defaults.repulsion }),
    ...(input?.model === 'super-aolong-ai' && { spring: !!input.spring }),
  };
}

// Inertia and encoder drag only affect hand turns. They never advance the playback clock.

// Normalise each manufacturer's scale once for mechanics and audio. The
// stiffness and coupling offsets approximate the non-interchangeable hubs.
export function tuningForces(settings: MaglevSettings) {
  const { model, travel, tension, magnet, edgeMagnet, repulsion, spring } = settings;
  const profile = tuningProfile(model, settings.version);
  const v11 = model === 'weilong-v11' ? weiLongVersion(settings.version) : undefined;
  // A different factory stop on the same cam changes the initial feel,
  // but should not shift the force curve for an identical setting.
  const neutral = v11?.picube ? AOLONG_DEFAULT : profile.defaults;
  const loose = (travel - neutral.travel) / (profile.travel - 1) * (profile.drive === 'gan' ? 1 : -1);
  // The grey Ferrocore V2 has a firmer spring at its 3/3 factory preset.
  const ferro = v11?.ferrocore;
  const preload = (tension - neutral.tension) / (profile.tension - 1) + (ferro ? .13 : 0);
  const coupling = profile.magnets ? (magnet - profile.defaults.magnet) * 2 / (profile.magnets - 1) : 0;
  const edge = (edgeMagnet ?? 2) - 2;
  const bias = v11 ? (v11.core === 0 ? -.27 : v11.core === 8 ? .06 : .23) + (ferro ? .39 : v11.picube ? .17 : 0)
    : model === 'aolong-v6' ? .28 : model === 'gan17' ? .20
    : model === 'mfg-large' ? .18 : model === 'mfg-compact' ? .27
    : model === 'tornado-v4-ai' ? -.12 : model === 'super-aolong-ai' ? .08 : 0;
  const strength = bias + coupling * (profile.edgeMagnets ? .68 : 1) + edge * .26;
  const push = repulsion ? (profile.drive === 'moyu' ? (v11 && v11.core !== 20 ? .021 : .038) : profile.drive === 'mfg'
    ? (model === 'mfg-large' ? .031 : .021) + edge * .006 : .027) : 0;
  return { loose, preload, strength, push, friction: spring ? .071 : 0 };
}

/** The MAX's 55/30 and the two G3s' 45/35 pairs are published references.
 * The V11 reverse limit is from a review. Per-detent curves are estimates. */
export function maglevClearance({ model, version, travel, tension, spring }: MaglevSettings) {
  const profile = tuningProfile(model, version);
  const space = (profile.drive === 'gan' ? travel - 1 : profile.travel - travel) / (profile.travel - 1);
  const give = (profile.tension - tension) / (profile.tension - 1);
  if (profile.drive === 'mfg') return { forward: 37 + 6 * space + 2 * give, reverse: 22 + 9 * space + 4 * give };
  if (model === 'weilong-v11') {
    const { id, ferrocore } = weiLongVersion(version);
    const flex = ferrocore ? -.35 : spring ? 1.1 : 0;
    // Cubelelo 0uwf02X2y_4 at 3:40 reports ~35° across stock versions.
    // Loosening past neutral reduces resistance, but the shoulders still
    // meet at the same limit. Magnetic capture has its own, smaller range.
    const stock = id === '20m' || id === '8m' || id === 'magnetic' || id === 'magnetic-uv';
    const reverse = stock
      ? 35 + Math.min(0, 8 * (profile.defaults.travel - travel) / (profile.travel - 1)
        + 5 * (profile.defaults.tension - tension) / (profile.tension - 1))
      : 19 + 8 * space + 5 * give + flex;
    return { forward: 40 + 10 * space + 3 * give + flex, reverse };
  }
  if (profile.drive === 'moyu') {
    const flex = spring ? 1.2 : 0;
    return { forward: 42 + 9 * space + 3 * give + flex, reverse: 18 + 9 * space + 5 * give + flex };
  }
  if (profile.drive === 'tornado') return { forward: 41 + 8 * space + 3 * give, reverse: 19 + 8 * space + 5 * give };
  return { forward: 43 + 8 * space + 4 * give, reverse: 19 + 7 * space + 4 * give };
}

/** Legacy URLs must resolve to the same magnetic path as their stock edition.
 * GAN16 MAX specifies a 30–40 degree range. Others without published data
 * use estimates, in degrees, keyed by the installed magnet configuration. */
export function maglevResponse(settings: MaglevSettings, reference?: number, edition?: string) {
  const model = settings.model;
  const v = model === 'weilong-v11' ? weiLongVersion(settings.version) : undefined;
  const smart = model === 'gan16-ui' || model?.endsWith('-ai') || v?.ai;
  const standard = !model && edition === 'standard';
  const large = !model && edition === 'max-l';
  // GAN's sheet gives 30–35° for the 56 mm Standard, 30–40° for
  // MAX and only the 35° ceiling for MAX-L. Estimate its neutral
  // point using the ratio of the MAX with the same magnetic network.
  const gan16 = standard ? 32.5 : large ? 35 * (35 / 40) : 35;
  const span = !model ? gan16 : reference ?? (v ? (v.core === 20 ? (v.ferrocore ? 32 : 27) : v.core === 8 ? (v.edgeRepulsion ? 22 : 17) : 8)
    : model === 'aolong-v6' ? 28 : model === 'super-aolong-ai' ? 20
    : model === 'mfg-large' ? 25 : model === 'mfg-compact' ? 23
    : model === 'tornado-v4-ai' ? 13 : model === 'gan16-ui' ? 30
    : model === 'gan17' ? 45 : 35);
  const force = tuningForces(settings);
  // Remove the factory bias from the reference itself, retaining the change
  // from the selected rods and independently adjustable edge magnets.
  const profile = tuningProfile(model, settings.version);
  // The smart GAN16 has fixed rods. Use the loosest, lightest setting
  // for the quoted ceiling, preserving all six travel and twelve preload stops.
  const anchor = model === 'gan16-ui'
    ? { ...profile.defaults, travel: profile.travel, tension: 1 } : profile.defaults;
  const baseline = magneticGain(tuningForces(anchor));
  const inertia = standard ? Math.sqrt(62 / 64) : large ? Math.sqrt(68.3 / 64) * (57 / 56)
    : model === 'mfg-compact' ? .91 : model === 'gan17' ? .93
    : model === 'super-aolong-ai' && edition === 'uv' ? 1.07 * Math.sqrt(77 / 75)
    : smart ? 1.07 : 1;
  const bounds = !model ? { min: large ? 0 : 30, max: standard || large ? 35 : 40 }
    : reference ? { min: 0, max: reference } : undefined;
  return turnResponse(90, force, span / baseline, inertia, smart ? .04 : 0, maglevClearance(settings), true, bounds);
}
