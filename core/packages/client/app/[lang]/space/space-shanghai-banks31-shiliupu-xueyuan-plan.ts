import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bindSchoolGround } from './space-shanghai-banks31-shiliupu-xueyuan-school-plan';

type Plot = {
  key: string;
  way: number;
  pin: Point;
  levels: number;
  height: number;
  corners: Partial<Record<number, Point>>;
};

export const eastRear: Plot = {
  key: 'shiliupuXueyuanEastRear', way: 505641165, pin: [-623.15, 3087.45], levels: 6, height: 19.2,
  corners: { 5: [-625.42, 3081.4], 7: [-642.53, 3085.61] },
};
export const eastRow: Plot = {
  key: 'shiliupuXueyuanEast', way: 505641167, pin: [-622.7, 3109.8], levels: 6, height: 19.2,
  corners: { 4: [-603.6, 3100.63], 5: [-622.82, 3104.33], 7: [-641.18, 3108.01] },
};
export const westRear: Plot = {
  key: 'shiliupuXueyuanWestRear', way: 858824320, pin: [-668.05, 3097.4], levels: 8, height: 25.6,
  corners: { 10: [-648.04, 3088.16], 11: [-647, 3102.68] },
};
export const westRow: Plot = {
  key: 'shiliupuXueyuanWest', way: 505641162, pin: [-667.95, 3117.35], levels: 6, height: 19.2,
  corners: {},
};
export const dongliu: Plot = {
  key: 'shiliupuDongliu', way: 505641168, pin: [-573.7, 3071.7], levels: 7, height: 22.4,
  corners: { 0: [-590.72, 3081.45], 3: [-592.7, 3070.41] },
};
export const jukui: Plot = {
  key: 'shiliupuJukui', way: 858824300, pin: [-652, 3035.35], levels: 2, height: 8.347,
  corners: { 1: [-642.2, 3030.31], 2: [-641.75, 3039.39] },
};
export const zhonghua: Plot = {
  key: 'shiliupuZhonghuaEast', way: 858824318, pin: [-522.65, 3113.7], levels: 3, height: 11.571,
  corners: {},
};
export const flats = [eastRear, eastRow, westRear, westRow, dongliu];

export function parcel(plot: Plot, points: Plan): Plan {
  return points.slice(0, -1).map((point, i) => plot.corners[i] ?? point);
}

export function bindXueyuanGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  bindSchoolGround(ground, keys);
  for (const plot of [...flats, jukui, zhonghua]) {
    if (!keys.has(plot.key)) continue;
    const id = plot.way;
    const i = ground.findIndex(o => o.kind === 'building' && o.id === 'way/' + id);
    if (i < 0) continue;
    const lot = ground[i], ring = parcel(plot, lot.points);
    ground[i] = { ...lot, id: 'xueyuan-wall-' + id, points: [...ring, ring[0]],
      minHeight: -1.074, height: plot.height - .65 };
  }
}
