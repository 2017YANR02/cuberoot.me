import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

export type Home = { way: number; ring: Plan; eave: number; rise: number; bays: number };
export type Strip = { key: string; pin: Point; homes: Home[] };

// Plan order is SW, NW, NE, SE. Several footprint nodes coincide
// with lane centre lines. Keep each new corner inside its own shell
// and leave the full public lane width clear on both sides.
export const strips: Strip[] = [
  { key: 'shiliupuLujiazhaiNorth', pin: [-710.11, 3024.74], homes: [
    { way: 858824307, eave: 6.611, rise: 1.947, bays: 7, ring: [
      [-724.971, 3017.092], [-725.408, 3010.367], [-698.019, 3009.277], [-698.019, 3015.285],
    ] },
    { way: 858824308, eave: 6.782, rise: 1.821, bays: 7, ring: [
      [-723.588, 3028.828], [-724.106, 3022.683], [-697.511, 3021.196], [-696.62, 3026.021],
    ] },
    { way: 858824309, eave: 6.558, rise: 1.859, bays: 7, ring: [
      [-723.194, 3041.589], [-723.688, 3034.829], [-695.569, 3031.991], [-694.498, 3037.701],
    ] },
  ] },
  { key: 'shiliupuLujiazhaiJukui', pin: [-707.39, 3052.41], homes: [
    { way: 858824310, eave: 6.735, rise: 1.592, bays: 8, ring: [
      [-725.118, 3050.286], [-725.351, 3047.592], [-693.654, 3044.141], [-693.323, 3047.919],
    ] },
    { way: 858824311, eave: 6.916, rise: 1.918, bays: 9, ring: [
      [-724.781, 3061.302], [-725.212, 3055.803], [-690.573, 3053.225], [-689.568, 3058.907],
    ] },
  ] },
  { key: 'shiliupuLujiazhaiMid', pin: [-705.04, 3075.21], homes: [
    { way: 858824312, eave: 6.826, rise: 2.046, bays: 9, ring: [
      [-723.581, 3073.245], [-723.984, 3066.951], [-688.584, 3064.709], [-687.347, 3071.536],
    ] },
    { way: 858824313, eave: 6.922, rise: 2.015, bays: 9, ring: [
      [-723.467, 3086.062], [-724.02, 3078.91], [-686.335, 3077.135], [-685.785, 3083.37],
    ] },
  ] },
  { key: 'shiliupuLujiazhaiSouth', pin: [-707.52, 3109.88], homes: [
    { way: 858824314, eave: 9.783, rise: 2.088, bays: 6, ring: [
      [-719.413, 3100.05], [-720.113, 3091.622], [-697.164, 3089.796], [-696.498, 3098.452],
    ] },
    { way: 858824315, eave: 9.642, rise: 2.292, bays: 6, ring: [
      [-718.398, 3115.19], [-719.129, 3105.681], [-695.868, 3104.057], [-695.329, 3113.512],
    ] },
    { way: 858824316, eave: 9.868, rise: 2.037, bays: 6, ring: [
      [-719.476, 3129.272], [-720.031, 3121.106], [-695.221, 3119.214], [-694.799, 3127.383],
    ] },
  ] },
];

export function bindLujiazhaiGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const { key, homes } of strips) {
    if (!keys.has(key)) continue;
    for (const { way, ring, rise, eave } of homes) {
      const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
      if (i < 0) continue;
      ground[i] = { ...ground[i], id: 'lujiazhai-wall-' + way, points: [...ring, ring[0]],
        minHeight: -1.074, height: eave + rise - .65 };
    }
  }
}
