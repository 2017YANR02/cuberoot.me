import type { Plan } from './space-shanghai-block';
import { riverBend } from './space-xuhui-running';
import { world } from './space-xuhui-survey';

// Pier perimeter in Shanghai metres, OSM contributors, ODbL.
// https://www.openstreetmap.org/way/1382603247
export const yaohuaWharf: Plan = [
  [-3088.33,9502.15],[-3115.72,9510.33],[-3109.98,9534.02],[-3107.11,9533.4],
  [-3102.5,9555.33],[-3104.54,9555.83],[-3057.05,9779.66],[-3041.95,9777.32],
  [-3010.43,9815.03],[-3019.23,9785.09],[-3047.81,9751.34],[-3051.71,9733.73],
  [-3048.79,9729.56],[-3036.16,9727.07],[-3038.18,9719.62],[-3050.57,9721.85],
  [-3055.02,9718.78],[-3078.06,9614.54],[-3075.31,9611.17],[-3073.26,9610.71],
  [-3071.92,9616.75],[-3061.37,9614.44],[-3062.63,9608.35],[-3058.33,9607.39],
  [-3060.62,9599.34],[-3077,9603.08],[-3081.35,9599.66],[-3089.63,9562.21],
  [-3086.71,9558.36],[-3073.37,9554.66],[-3075.39,9547.55],[-3088.61,9550.65],
  [-3093.75,9529.88],[-3081.44,9526.35],
];

// Running deck and railing project 3.4 metres beyond the path centre.
// Close the shallow landward pocket too. A launch cannot enter it from
// the river, although the base water polygon continues below the track.
export const westBundQuays: Plan[] = [
  [world(176,-111),world(214,-111),...riverBend.map(([u,v])=>world(u+4.1,v)),
    world(245,31),world(185,31)],
  // Landing behind the helipad, including its fenders and gangway.
  [world(173,-136),world(227,-136),world(236,-89),world(173,-89)],
  // Former industrial wharf. Include both low pedestrian approaches.
  [world(224,31),world(278.22,37.25),world(298.71,146.37),world(254,156)],
];

/**
 * World-space quay edges used by the river wake pass. Keeping these as a
 * compact segment list lets the shader add a small reflected ripple packet
 * without uploading the whole block geometry or sampling a shoreline texture.
 */
export type VesselRippleEdge = readonly [number, number, number, number];

function rippleEdges(plan: Plan): VesselRippleEdge[] {
  const edges: VesselRippleEdge[] = [];
  for (let i = 1; i < plan.length; i++) {
    const [x0, z0] = plan[i - 1], [x1, z1] = plan[i];
    const length = Math.hypot(x1 - x0, z1 - z0);
    if (length < 2) continue;
    edges.push([x0, z0, x1, z1]);
  }
  return edges;
}

// Only the working edges that can carry a vessel wake are included. This is
// intentionally a static, low-cardinality chart, separate from render meshes.
export const vesselRippleEdges: readonly VesselRippleEdge[] = [
  ...rippleEdges(yaohuaWharf),
  ...westBundQuays.flatMap(rippleEdges),
];
