import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';

export function streetBlock(name: string, anchor: Point, lots: Lot, material: MaterialFactory, font: Font,
  stoneTint = 0xbda594, windowType: 'laminate' | 'apartment' = 'laminate',
  finishType: 'ashlar' | 'brick' | 'cladding' = 'ashlar') {
  const site = block(name, anchor, lots, material);
  const { g, finish } = site;
  const paint = (m: Material) => new Members(g, m);
  const m = {
    stone: paint(exteriorFinish(finish(finishType === 'ashlar' ? 'Ashlar' : 'Wall panels', stoneTint, .06, .61, .09), finishType)),
    trim: paint(finish('Pale stone', 0xe4d7c8, .081, .59, .16)),
    iron: paint(finish('Dark rails', 0x383734, .412, .34, .076)),
    bronze: paint(exteriorFinish(finish('Bronze band', 0x997554, .47, .36, .159), 'bronze')),
    copper: paint(finish('Rose cladding', 0xcc907b, .303, .457, .158)),
    roof: paint(finish('Concrete deck', 0x797773, .079, .68, .061)),
    plant: paint(exteriorFinish(finish('Roof vents', 0x43484b, .43, .431, .058), 'louvre')),
    glass: paint(curtain(finish('Windows', 0x526775, .418, .213, .001), windowType)),
    door: paint(curtain(finish('Entrance glass', 0x717f82, .366, .206, .001), 'entrance')),
    letter: paint(finish('Red metal', 0xb42d29, .24, .436, 1.43)),
    lamp: paint(finish('Gold lettering', 0xffcc74, .152, .344, 1.51)),
  };
  const slab = (p: Plan, y: number, height: number, a = m.trim) =>
    g.extrude({ points: p }, y, height, a.material);
  // Pavement and the street are higher than the city plane (local -.35).
  // Carry bases down to the lower one even on the side without a pavement.
  const footing = (p: Plan, top: number, a = m.stone) => slab(p, -.398, top + .398, a);
  const complete = () => {
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  };
  return { ...site, m, font, slab, footing, complete };
}
export type StreetBlock = ReturnType<typeof streetBlock>;
