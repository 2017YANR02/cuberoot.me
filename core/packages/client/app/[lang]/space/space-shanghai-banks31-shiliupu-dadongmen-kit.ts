import type { Font } from 'three/addons/loaders/FontLoader.js';
import { length, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export type Location = {
  key: string; way: number; pin: Point; paint: number; glazing: number;
  plan: 'north' | 'south' | 'west'; corners: Partial<Record<number, Point>>;
};

export const plots: Location[] = [
  { key: 'shiliupuDadongmenNorth', way: 505641147, pin: [-462.25, 3309.95], plan: 'north',
    corners: { 5: [-465.77, 3302.33], 7: [-472.54, 3308.49] }, paint: 0xd3cbb8, glazing: 0x748997 },
  { key: 'shiliupuDadongmenSouth', way: 505641145, pin: [-455.65, 3339.35], plan: 'south',
    corners: {}, paint: 0xded3bc, glazing: 0x668394 },
  { key: 'shiliupuDadongmenWest', way: 505641146, pin: [-494.05, 3311.55], plan: 'west',
    corners: { 0: [-509.8, 3310.2], 2: [-478.09, 3310.28], 3: [-506.28, 3302.68] },
    paint: 0xe3dbcb, glazing: 0x79929d },
];

export const first = 3.476, pitch = 3.106;
export const beam = first + pitch, roof = first + 7 * pitch;

export function housing(site: Location, lots: Lot, material: MaterialFactory, font: Font) {
  const { key, pin, paint, glazing, way, corners } = site;
  const k = office(key, pin, lots, material, font, paint, glazing);
  const lintel = k.add(exteriorFinish(k.finish('Existing lintels', 0xa49986, .071, .734, .059), 'ashlar'));
  const enamel = k.add(k.finish('Pale enamel', 0xd9dcd3, .192, .367, .11));
  const louvres = k.add(k.finish('Old awnings', 0x596c69, .153, .468, .052));
  const fabric = k.add(k.finish('Cotton', 0xa95547, .061, .805, .078));
  const p = k.outline(way);
  // At ground level several old corners extend into the four metre
  // service roads. The two lower storeys follow the kerbs at these spots.
  const base = p.map((point, i): Point => {
    const city = corners[i];
    return city ? [city[0] - pin[0], city[1] - pin[1]] : point;
  });
  return { ...k, site, p, base, lintel, enamel, louvres, fabric };
}

export type Housing = ReturnType<typeof housing>;

export function walls(k: Housing) {
  const { p, base, pier, lintel } = k;
  k.foundation(base, roof, pier);
  // Restore the exact upper contour with a return at the beam and a
  // matching roof patch. Each end can have a different offset, or none.
  const at = ([x, z]: Point, y: number): [number, number, number] => [x, y, z];
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length;
    if (base[i] === p[i] && base[j] === p[j]) continue;
    const a = p[i], b = p[j];
    pier.quad(at(a, beam), at(b, beam), at(b, roof), at(a, roof), 0, 0, length(a, b), roof - beam);
    if (base[i] !== p[i]) {
      lintel.triangle(at(a, beam), at(base[i], beam), at(b, beam));
      pier.triangle(at(a, roof), at(b, roof), at(base[i], roof));
    }
    if (base[j] !== p[j]) {
      lintel.triangle(at(b, beam), at(base[i], beam), at(base[j], beam));
      pier.triangle(at(b, roof), at(base[j], roof), at(base[i], roof));
    }
  }
}
