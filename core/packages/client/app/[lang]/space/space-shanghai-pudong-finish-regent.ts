import { block, front, planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Regent Shanghai Pudong entrance, Expedia hotel 5135557, photo aa47569c.
// The fixed glass arcs in regent-pudong-arrival end at +.235 m over paving
// at +.2035 m and marble at +.21 m. The shoe profile and metals are estimates.
export const regentFinish: ShanghaiSite = {
  key: 'regentFinish', ways: [], requires: [113520430, 956369929],
  build(lots, material) {
    const { g, outline, finish, group } = block('Regent Pudong revolving door sill', [601.025, 1897.025], lots, material);
    const pad = outline(956369929);
    const door = front(pad[0], pad[pad.length - 1]);
    const bronze = finish('Recessed bronze', 0x433d39, .332, .312, .081);
    const brass = finish('Brass glazing shoe', 0xd3a568, .59, .284, .29);
    const radius = 2.098, start = .689, bays = 14;
    const angles = Array.from({ length: bays + 1 }, (_, i) => start + (Math.PI - 2 * start) * i / bays);
    for (const side of [-1, 1]) {
      // Follow the glass facets exactly. Tuck the outer lip behind the
      // straight door jamb at mid-arc. The turning leaves sweep 2.047 m.
      const edge = (offset: number) => angles.map((a, i) => {
        const taper = Math.min(1, .08 + .38 * Math.abs(i - bays / 2));
        const r = radius + (offset > 0 ? offset * taper : offset);
        return planPoint(door, side * r * Math.sin(a), r * Math.cos(a));
      });
      const strip = (inner: number, outer: number) => ({ points: [...edge(inner), ...edge(outer).reverse()] });
      g.extrude(strip(-.026, .025), .198, .049, bronze);
      g.extrude(strip(-.029, .031), .243, .059, brass);
      g.extrude(strip(-.011, .011), .298, .016, bronze);
    }
    return group();
  },
};
