import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

export const shopKey = 'shiliupuRenminShops', gateKey = 'shiliupuRenminShikumen';
export const laneKey = 'shiliupuWutongLane', courtKey = 'shiliupuWutongSouth';
export const shops = [858807444, 858807443, 858807442, 858807441];
export const gate = 858807440;
export const lanes = [858807436, 858807437, 858807438, 858807439, 858807445];
export const courts = [858807428, 408450810, 858807429, 858807430];

// Several road corners in the source map cut through the old
// surveyed roof polygons. Move only the wall ends facing those lanes.
// Keep the party wall shared by 441 and 440 on the same end point.
const setbacks: Record<number, Record<number, Point>> = {
  858807429: {
    4: [-718.166, 2819.921],
    5: [-718.276, 2817.086],
    6: [-717.973, 2817.086],
    7: [-716.729, 2828.516],
  },
  858807430: {
    0: [-750.026, 2840.315],
    1: [-732.22, 2837.364],
    2: [-731.275, 2848.433],
    6: [-740.013, 2853.391],
    7: [-743.777, 2853.821],
    8: [-745.175, 2848.871],
  },
  858807436: {
    0: [-691.694, 2710.974],
    1: [-685.805, 2708.743],
    2: [-684.16, 2713.126],
  },
  858807437: {
    0: [-702.791, 2715.14],
    1: [-694.81, 2712.118],
  },
  858807438: {
    0: [-674.886, 2734.042],
    1: [-682.888, 2735.553],
    3: [-682.942, 2713.14],
  },
  858807439: {
    5: [-720.939, 2720.128],
    6: [-717.306, 2719.108],
    7: [-709.798, 2716.954],
    8: [-706.383, 2716.138],
  },
  858807440: {
    11: [-661.033, 2730.408],
    12: [-668.35, 2732.304],
    13: [-681.319, 2703.826],
    14: [-687.672, 2696.075],
  },
  858807441: {
    2: [-687.672, 2696.075],
  },
};

export function renminCorners(way: number, ground: Plan): Plan {
  const edits = setbacks[way];
  return ground.map((p, i) => edits?.[i] ?? p);
}

export function bindRenminLaneGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  function bind(key: string, ids: number[]) {
    if (!keys.has(key)) return;
    for (const id of ids) {
      if (!setbacks[id]) continue;
      const i = ground.findIndex(p => p.id === 'way/' + id && p.kind === 'building');
      if (i < 0) continue;
      const p = ground[i], open = p.points.slice(0, -1);
      const ring = renminCorners(id, open);
      ground[i] = { ...p, id: 'renmin-recess-' + id, points: [...ring, ring[0]], minHeight: -1.074 };
    }
  }
  bind(shopKey, shops);
  bind(gateKey, [gate]);
  bind(laneKey, lanes);
  bind(courtKey, courts);
}
