import type { FactoryHardware, TurnForces } from './turnFeel';

/** CubeRoot 3x3. This is a design, never a product or a set of measured specifications. */
export const designEditions = ['matte', 'uv'] as const;
export const magnetMeshName = 'CubeRoot/Magnets';
export const circuits = ['side', 'corner', 'edge'] as const;
export type Circuit = typeof circuits[number];
export const capacities = { side: 48, corner: 16, edge: 24 } as const;
export const poles = ['NS', 'SN', 'NN', 'SS'] as const;
export const hubs = ['spider', 'ball', 'magnetic'] as const;
export const feet = ['flat', 'round', 'double'] as const;
export const skins = ['tile', 'sticker', 'split'] as const;
export const suspensions = ['spring', 'maglev'] as const;
export interface Bank {
  count: number;
  power: number;
  poles: typeof poles[number];
  position: number;
}
export interface Design extends Record<Circuit, Bank> {
  edition: typeof designEditions[number];
  hub: typeof hubs[number];
  suspension: typeof suspensions[number];
  foot: typeof feet[number];
  skin: typeof skins[number];
  core: number;
  frame: number;
  // Integer control stops. Ball diameter and external width are in mm.
  diameter: number;
  size: number;
  rounding: number;
  transparency: number;
  travel: number;
  tension: number;
  toe: number;
  rail: number;
  friction: number;
  inertia: number;
  rebound: number;
  forward: number;
  reverse: number;
}

export const designLimits = {
  diameter: [12, 18], size: [48, 64], rounding: [0, 100], transparency: [0, 100],
  travel: [1, 12], tension: [1, 12], toe: [0, 100], rail: [0, 100],
  friction: [0, 100], inertia: [0, 100], rebound: [0, 100],
  forward: [0, 60], reverse: [0, 45],
} as const;
const stops = Object.keys(designLimits) as (keyof typeof designLimits)[];
export function createDesign(edition: Design['edition'] = 'matte'): Design {
  return {
    edition, hub: 'magnetic', suspension: 'maglev', foot: 'double', skin: 'tile',
    core: 0x16898c, frame: 0xf3f1e9, diameter: 16, size: 56, rounding: 55, transparency: 35,
    travel: 6, tension: 6, toe: 55, rail: 60, friction: 42, inertia: 50, rebound: 55,
    forward: 44, reverse: 25,
    side: { count: 48, power: 62, poles: 'NS', position: 65 },
    corner: { count: 16, power: 68, poles: 'SN', position: 75 },
    edge: { count: 0, power: 42, poles: 'NN', position: 55 },
  };
}

export const hexColor = (color: number) => '#' + color.toString(16).padStart(6, '0');
export const installed = (d: Design, key: Circuit) => key === 'side' || d.hub === 'magnetic' ? d[key].count : 0;
export const magnetCount = (d: Design) => circuits.reduce((n, k) => n + installed(d, k), 0);
/** Index of the first socket in a fully assembled design, in draw order. */
export function firstSocket(d: Design, key: Circuit) {
  return circuits.slice(0, circuits.indexOf(key)).reduce((n, k) => n + installed(d, k), 0);
}
export const repels = (p: Bank['poles']) => p[0] === p[1];

/** Explicit version and order. Only bounded numeric fields and sRGB pass through a shared URL.
 * Edition stays in the existing selector so a finish change can't wipe a design. */
export function encodeDesign(d: Design) {
  const values = [hubs.indexOf(d.hub), suspensions.indexOf(d.suspension), feet.indexOf(d.foot), skins.indexOf(d.skin),
    ...stops.map(k => d[k]), ...circuits.flatMap(k => {
      const b = d[k];
      return [b.count, b.power, poles.indexOf(b.poles), b.position];
    })];
  return '1' + values.map(n => n.toString(36).padStart(2, '0')).join('') + hexColor(d.core).slice(1) + hexColor(d.frame).slice(1);
}

export function decodeDesign(code?: string | null, edition?: string | null): Design | undefined {
  // Older saves and shared designs used "original" for a modeled matte shell.
  if (edition === 'original') edition = 'matte';
  if (!code || code.length !== 13 + 2 * (4 + stops.length + 4 * circuits.length)
    || !/^1[0-9a-z]+[0-9a-f]{12}$/.test(code)
    || !designEditions.some(v => v === edition)) return;
  let i = 1;
  let valid = true;
  function read(min: number, max: number) {
    const n = parseInt(code!.slice(i, i + 2), 36);
    i += 2;
    if (n < min || n > max) valid = false;
    return n;
  }
  const d = createDesign(edition as Design['edition']);
  d.hub = hubs[read(0, hubs.length - 1)];
  d.suspension = suspensions[read(0, suspensions.length - 1)];
  d.foot = feet[read(0, feet.length - 1)];
  d.skin = skins[read(0, skins.length - 1)];
  for (const k of stops) d[k] = read(designLimits[k][0], designLimits[k][1]);
  for (const k of circuits) {
    d[k] = { count: read(0, capacities[k]), power: read(0, 100),
      poles: poles[read(0, poles.length - 1)], position: read(0, 100) };
  }
  d.core = parseInt(code.slice(i, i + 6), 16);
  d.frame = parseInt(code.slice(i + 6), 16);
  return valid ? d : undefined;
}

/** One unpaired magnet is visible and adds mass, but contributes no pair torque.
 * A side pair acts farther from the turn axis when moved outwards. At the core
 * the slider brings the two seats closer. These are deliberately dimensionless. */
export function coupling(d: Design, key: Circuit) {
  const b = d[key];
  const pairs = Math.floor(installed(d, key) / 2) / (capacities[key] / 2);
  const lever = key === 'side' ? .76 + .003 * b.position : .55 + .006 * b.position;
  return pairs * (repels(b.poles) ? -1 : 1) * b.power / 100 * lever;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const centered = (n: number) => n / 50 - 1;
export function designPhysics(d: Design, inside = false) {
  const side = coupling(d, 'side');
  const corner = coupling(d, 'corner');
  const edge = coupling(d, 'edge');
  // A middle slice has no corner feet and sees only the neighbouring side seats.
  const field = inside ? .37 * side + .56 * edge : .57 * side + .50 * corner + .34 * edge;
  const axle = d.hub === 'spider' ? 0 : (d.diameter - 15) / 3;
  const spring = d.suspension === 'spring';
  const loose = (d.travel - 6.5) / 5.5;
  const preload = (d.tension - 6.5) / 5.5;
  const rail = centered(d.rail), toe = centered(d.toe);
  const shoe = d.foot === 'round' ? 1 : d.foot === 'double' ? .35 : -1;
  const friction = .24 * centered(d.friction) + (spring ? .046 : -.012)
    - .021 * rail - .009 * shoe + (inside ? .04 : 0);
  const push = .035 * Math.max(0, -edge);
  const forces: TurnForces = {
    loose, preload, strength: clamp((field - .44) * 1.6, -1, 1), push, friction,
    breakaway: .025 * toe - .012 * shoe + .011 * axle,
    rebound: centered(d.rebound), repel: Math.max(0, -field),
  };
  const magnets = magnetCount(d);
  const volume = (d.size / 56) ** 3;
  const mass = (55 + 1.25 * toe + .6 * rail + (d.skin === 'tile' ? 2 : 0)) * volume
    + (d.hub === 'spider' ? 1 : 4 + axle * 1.5) + magnets * .085 + (spring ? 1.4 : 3.2);
  const inertia = clamp(Math.sqrt(mass / 70) * d.size / 56 * (1 + centered(d.inertia) * .36)
    * (inside ? 1.06 : 1), .52, 1.9);
  const alignment = Math.max(0, field) * 38 * (1 - friction * .78 + .035 * axle);
  // Both controls specify the neutral clearance. At zero the corresponding
  // direction is deliberately locked even with a loose, rounded mould.
  const play = 5.2 * loose - 3.6 * preload - 1.65 * toe + 1.8 * rail - .72 * axle
    + 1.4 * centered(d.rounding) - 3 * friction + .8 * field;
  const limit = (base: number, bonus: number, max: number) => base ? clamp(base + bonus, 0, max) : 0;
  const forward = limit(d.forward, play + 1.5 * shoe, 60);
  const reverse = limit(d.reverse, .76 * play + 1.65 * shoe - .9 * toe, 45);
  const mixed = { forward: forward * .64, reverse: reverse * .6 };
  return { forces, mass, magnets, inertia, alignment, field, limits: {
    ...(inside ? { forward: forward * .45, reverse: reverse * .43 } : { forward, reverse }),
    mixed, wide: { forward: forward * .83, reverse: reverse * .82 },
  } };
}

export function designHardware(d: Design): FactoryHardware {
  const { mass, magnets, alignment } = designPhysics(d);
  const hub = d.hub === 'magnetic' && (d.corner.count >= 2 || d.edge.count >= 2);
  const levitates = d.suspension === 'maglev';
  const finish = d.edition === 'uv' ? 'uv' : 'matte';
  return {
    id: '333-cuberoot', edition: d.edition, brand: 'CubeRoot', design: d,
    mechanism: levitates ? (hub ? 'maglev-core' : 'maglev') : hub ? 'core' : magnets ? 'magnetic' : 'plain',
    mm: d.size, grams: Math.round(mass * 10) / 10, magnets, alignment,
    finish, surface: { form: d.skin, frame: d.frame, core: d.core, coreClear: d.transparency > 0,
      filmMm: .12, marginMm: 1.15, radiusMm: 1.1 + .012 * d.rounding, coat: finish },
    controls: { travel: 12, tension: 12 }, travel: d.travel, tension: d.tension,
    magnet: 1, edge: 1, cap: 1,
  };
}

/** Rebuild only when a mould changes. Magnet placement, paint, suspension load
 * and the turn response update in place and preserve the puzzle's move state. */
export function sameMold(a?: Design, b?: Design) {
  if (!a || !b) return a === b;
  return a.hub === b.hub && a.suspension === b.suspension && a.foot === b.foot
    && a.diameter === b.diameter && a.rounding === b.rounding && a.rail === b.rail
    && a.toe === b.toe && a.size === b.size && a.skin === b.skin
    && (a.transparency === 0) === (b.transparency === 0);
}
