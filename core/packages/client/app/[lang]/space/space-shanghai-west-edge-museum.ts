import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { workshop } from './space-shanghai-west-museum-kit';
import { lower, plan, rectangle } from './space-shanghai-west-museum-plan';

// West Bund Museum Shanghai, courtyard photograph c7e1b1105896307.5f83d12f4312e.
// https://www.behance.net/gallery/105896307/-West-Bund-Museum-Shanghai
// A clipped lawn curves out from a straight edge alongside the glazing.
// Its 3.66 m chord and the drainage slot are estimated against the doors
// and fitted to the existing restaurant-side tree in lowerGarden.
export const westEdgeMuseum: ShanghaiSite = {
  key: 'westEdgeMuseum',
  ways: [],
  requires: [745277168],
  build(lots, material, font) {
    const { box, slab, quad, m, group } = workshop(lots, material, font);
    const x = -16.52, z = -12.43, floor = lower - .015;
    const back = -14.18, radius = 1.83, reach = 3.07;
    const grass: Plan = [];
    for (let i = 0; i <= 32; i++) {
      const a = Math.PI * i / 32;
      grass.push([x + radius * Math.cos(a), back + reach * Math.sin(a)]);
    }
    // Leave the original root bed open. Only lap its narrow metal surround.
    const bed = rectangle(plan, x - .71, x + .71, z - .71, z + .71);
    const top = floor + .036;
    slab(m.green, grass, floor - .012, top, [bed]);

    // Short, uneven tips spring from the clipped surface. Use the local
    // sample index so their position is stable across scene builds.
    for (let i = 0; i < 270; i++) {
      const a = i * 2.399963, r = Math.sqrt((i + .5) / 270);
      const u = x + (radius - .072) * r * Math.cos(a);
      const v = back + .053 + (reach - .124) * r * Math.abs(Math.sin(a));
      if (Math.hypot(u - x, v - z) < .217) continue;
      for (let j = 0; j < 3; j++) {
        const t = a + j * 2.094, c = Math.cos(t), s = Math.sin(t);
        const h = .026 + .028 * ((i * 11 + j * 5) % 19) / 18;
        const blade = (d: number, w: number, y: number) =>
          plan(u + c * d - s * w, top + y, v + s * d + c * w);
        quad(j === 1 ? m.fern : m.green, blade(.008, -.011, -.013), blade(.008, .011, -.013),
          blade(.041, .002, h), blade(.041, -.002, h));
      }
    }

    // Keep the drain off the sliding leaves and stop short of the
    // restaurant opening, whose near jamb is at -18.58 m.
    box(m.ink, plan, -18.386, -12.014, -14.566, -14.47, floor - .021, floor + .006);
    for (const v of [-14.559, -14.48]) {
      box(m.shadow, plan, -18.394, -12.007, v - .009, v + .009, floor - .012, floor + .011);
    }
    const out = group();
    out.name = 'West Bund Museum sunken court lawn';
    return out;
  },
};
