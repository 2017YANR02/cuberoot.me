import { useMemo, useSyncExternalStore } from 'react';
import { workshop } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { persistItem } from '@/lib/safe-storage';
import type { FactoryChoice } from '../factorySelection';

type Design = workshop.Design;
export type Scheme = { name: string; design: Design };
const key = 'sim.cuberoot.3x3.designs.v1';
const changed = 'sim-designs-changed';

function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener('storage', update);
  };
}
function read() {
  try { return localStorage.getItem(key); } catch { return null; }
}

function decode(raw: string | null): Scheme[] {
  try {
    const values: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(values)) return [];
    return values.flatMap(v => {
      if (typeof v?.name !== 'string' || !v.name.trim() || v.name.length > 32 || typeof v.code !== 'string') return [];
      const design = workshop.decodeDesign(v.code, v.edition);
      return design ? [{ name: v.name, design }] : [];
    });
  } catch { return []; }
}

export function useSchemes() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => decode(raw), [raw]);
}

export function writeScheme(item: Scheme, remove = false) {
  const all = decode(read()).filter(s => s.name !== item.name);
  if (!remove) all.unshift(item);
  const list = all.map(({ name, design }) => ({
    name, edition: design.edition, code: workshop.encodeDesign(design),
  }));
  if (!persistItem(key, JSON.stringify(list))) return false;
  window.dispatchEvent(new Event(changed));
  return true;
}

/** Share only the recipe. The name, history, scramble and artwork stay local. */
export function designLink(d: Design) {
  const url = new URL(window.location.pathname, window.location.origin);
  url.search = new URLSearchParams({
    puzzle: '3', renderer: 'speed', hardware: 'cuberoot', edition: d.edition, design: workshop.encodeDesign(d),
  }).toString();
  return url.href;
}

export function presets(edition: Design['edition']) {
  const balanced = workshop.createDesign(edition);
  const plain = workshop.createDesign(edition);
  plain.hub = 'spider';
  plain.suspension = 'spring';
  plain.side.count = plain.corner.count = plain.edge.count = 0;
  plain.transparency = 0;
  plain.skin = 'sticker';
  plain.frame = 0x22242c;
  const strong = workshop.createDesign(edition);
  strong.corner.power = 94;
  strong.side.power = 84;
  strong.edge = { poles: 'NS', count: 24, position: 76, power: 58 };
  strong.tension = 8;
  strong.core = 0x355abc;
  return { balanced, plain, strong };
}

// The comparison player consumes the same physical hardware as the live cube.
// The temporary sample ID identifies an option in this dialog only.
export function sample({ name, design }: Scheme, index: number): FactoryChoice {
  const hardware = workshop.designHardware(design);
  return {
    product: {
      event: '333', id: hardware.id, brand: 'CubeRoot', name: ['魔方根', 'CubeRoot'], year: null,
      basis: 'approximate', role: 'alternative', info: ['', ''], sources: [],
    },
    edition: { id: 'design-' + index, name: [name, name], mechanism: hardware.mechanism },
    hardware, archived: false,
  };
}
