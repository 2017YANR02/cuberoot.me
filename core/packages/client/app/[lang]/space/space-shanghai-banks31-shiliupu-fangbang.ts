import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { highSash, laneDoor } from './space-shanghai-banks31-shiliupu-danfeng-lane-sash';
import { fangbangPlots, type FangbangHouse } from './space-shanghai-banks31-shiliupu-fangbang-plan';
import { arcade } from './space-shanghai-banks31-shiliupu-fangbang-arcade';
import { plaster } from './space-shanghai-banks31-shiliupu-fangbang-plaster';
import type { Shop } from './space-shanghai-banks31-shiliupu-fangbang-shutter';
import { timber } from './space-shanghai-banks31-shiliupu-fangbang-timber';
import { neighbourhood } from './space-shanghai-banks31-shiliupu-lane-kit';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import { casement, drain } from './space-shanghai-banks31-shiliupu-lane-windows';

function service(k: Shop, f: Face, w: number, h: FangbangHouse, end: boolean, seed: number) {
  const n = end ? Math.max(1, Math.floor(w / 3.423)) : h.bays;
  const step = w / n, high = h.eave;
  for (let j = 0; j < n; j++) {
    const g = shift(f, step * (j + .5 - n / 2), 0);
    const i = seed + j, span = Math.min(1.526, .464 * step);
    if (j === seed % n) laneDoor(k, g, .84 * span, i % 4 === 3);
    else {
      box(g, k.brick, 0, .359, .043, step - .022, .854, .129);
      casement(k, g, span, 1.126, 1.433, i % 4 === 2 ? 'board' : 'bars');
    }
    if (high > 6) highSash(k, g, span, 4.247, i);
    if (high > 9) casement(k, g, span, 7.747, 1.512, i % 2 ? 'blank' : 'glass');
  }
  for (const y of [3.536, high - .109]) box(f, k.stain, 0, y, .043, w, .117, .146);
  if (!end) drain(k, f, w / 2 - .247, high, .266);
  else if (h.rise >= 1.247) {
    box(f, k.roof, 0, high + .553, .051, .956, .483, .136);
    for (let i = -2; i <= 2; i++)
      box(f, k.iron, 0, high + .544 + .081 * i, .119, .812, .046, .077);
  }
}

function house(k: Shop, p: Plan, h: FangbangHouse) {
  const [a, b, c, d] = p;
  const { eave, rise, shop, seed } = h;
  const skin = shop === 'rail' ? k.red : shop === 'wood' ? k.stain : seed % 2 ? k.shutter : k.lime;
  k.foundation(p, eave, skin);
  if (rise > 0) pitch(k, p, eave, rise, seed % 5 === 4, h.bays >= 5 ? 1 : 0);
  else k.slab(p, eave - .071, .139, k.roof);
  const draw = shop === 'wood' || shop === 'rail' ? timber : plaster;
  if (shop === 'screen') arcade(k, p, h);
  else draw(k, front(a, b), length(a, b), h);
  service(k, front(c, d), length(c, d), h, false, seed + 1);
  if (h.left) service(k, front(d, a), length(d, a), h, true, seed + 2);
  if (h.right) service(k, front(b, c), length(b, c), h, true, seed + 3);
}

export const shiliupuFangbangSites: ShanghaiSite[] = fangbangPlots.map(({ key, pin, houses }) => ({
  key, ways: [],
  build(lots, material, font) {
    const kit = neighbourhood(key, [0, 0, 0], pin, lots, material, font);
    const screen = kit.add(kit.finish('Old green enamel', 0x326861, .279, .629, .114));
    const k = { ...kit, screen };
    for (const h of houses) house(k, h.ring.map(([x, z]) => [x - pin[0], z - pin[1]]), h);
    return k.complete();
  },
}));
