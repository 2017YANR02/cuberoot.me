import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { planter } from './space-shanghai-banks31-dongjiadu-planting';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, type Face, type Lot, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export function wharf(name: string, anchor: Point, lots: Lot, material: MaterialFactory, font: Font,
  brick = 0x995a45) {
  const site = block(name, anchor, lots, material);
  const { g, finish } = site;
  const paint = (m: Material) => new Members(g, m);
  const m = {
    ochre: paint(heritageFinish(finish('Sandstone', 0xb5a38d, .055, .679, .104), 'ashlar')),
    pale: paint(heritageFinish(finish('Limestone', 0xded2be, .07, .596, .166), 'trim')),
    blue: paint(heritageFinish(finish('Blue brick', 0x706d67, .045, .73, .091), 'brick')),
    red: paint(heritageFinish(finish('Fired brick', brick, .05, .719, .107), 'brick')),
    iron: paint(finish('Ironwork', 0x282929, .427, .37, .062)),
    zinc: paint(exteriorFinish(finish('Roof vents', 0x555756, .4, .43, .09), 'louvre')),
    slate: paint(heritageFinish(finish('Slate roof', 0x545655, .142, .58, .071), 'slate')),
    bronze: paint(heritageFinish(finish('Door fittings', 0x926a44, .51, .32, .184), 'bronze')),
    wood: paint(heritageFinish(finish('Panelled doors', 0x533833, .12, .51, .195), 'wood')),
    foliage: paint(planter(finish, 'Terrace planting')),
    glass: paint(curtain(finish('Steel windows', 0x4b626c, .328, .193, .001), 'laminate')),
    shop: paint(curtain(finish('Shop windows', 0x657777, .224, .223, .001), 'entrance')),
    light: paint(finish('Warm lamps', 0xffdaa0, .05, .4, 1.51)),
  };
  const complete = () => {
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  };
  return { ...site, m, font, complete };
}
export type Wharf = ReturnType<typeof wharf>;

export const both = [-1, 1] as const;

// Fold the reveals into the glazing. The sill and lintel cover their ends.
export function jamb(m: Members, f: Face, u: number, y0: number, y1: number, w: number, d: number, back = 0) {
  const l = u - w / 2, r = u + w / 2;
  sheet(m, f, y0, y1, l, r, d, 0, 0, w, y1 - y0);
  m.quad(f(l, y0, back), f(l, y0, d), f(l, y1, d), f(l, y1, back));
  m.quad(f(r, y0, d), f(r, y0, back), f(r, y1, back), f(r, y1, d));
}

export function balcony(m: Wharf['m'], f: Face, x: number, y: number, w: number, d: number, ornate = false) {
  const l = x - w / 2 + .056, r = x + w / 2 - .056;
  box(ornate ? m.pale : m.iron, x, y - .092, d / 2, w, .196, d, f);
  for (const h of [.118, 1.004])
    m.iron.strut(f(l, y + h, d), f(r, y + h, d), .053);
  const n = Math.ceil(w / .87);
  for (let i = 0; i <= n; i++) {
    const u = l + (r - l) * i / n;
    if (i !== 0 && i !== n) panel(m.iron, u, y + .506, d, .051, 1.01, f);
    if (i === 0 || i === n) {
      m.iron.strut(f(u, y, d), f(u, y + 1.03, d), .072);
      m.iron.strut(f(u, y + 1.004, d), f(u, y + 1.004), .058);
    } else if (ornate) {
      const a = f(u, y + .16, d), b = f(u, y + .96, d);
      const left = f(u - .266, y + .56, d), right = f(u + .266, y + .56, d);
      m.iron.chain([a, left, b, right], .029, 3, true);
    }
  }
}
