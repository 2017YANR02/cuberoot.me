import { between, type Plan, type Point } from './space-shanghai-block';

// U follows the long axis of the terminal. V increases inland. The origin
// is the north corner of the second quay, vertex 219 of way/71118583.
// Keep this frame orthogonal so the width of the flood route is in metres.
export const c = .64, s = Math.sqrt(1-c*c);
export const base: Point = [-251.9, 2789.1];
export const centre = 200;
export const anchor: Point = [base[0] + c*centre, base[1] + s*centre];
export function survey([x,z]: Point): Point {
  const a=x-base[0], b=z-base[1];
  return [c*a+s*b, c*b-s*a];
}
export const ground = .21, landing = 2.2, deck = 4;
export const ramp = [-36.84, -5, 2.5, 31.3] as const;
export const roadStart = ramp[3];
export const ferryStart = 448, ferryEnd = 518, southFoot = 585;
export const clamp = (x: number) => Math.max(0, Math.min(1,x));
export const mix = (a: number, b: number, t: number) => a + (b-a)*t;
export function height(u: number) {
  // The 1.80 m change between phases uses the documented 1:16 ramp.
  // The flanking ramps tie the elevated route to the two modelled streets.
  if (u<ramp[1]) return mix(ground,landing,clamp((u-ramp[0])/(ramp[1]-ramp[0])));
  if (u<ramp[2]) return landing;
  if (u<ramp[3]) return mix(landing,deck,(u-ramp[2])/(ramp[3]-ramp[2]));
  return mix(deck,ground,clamp((u-ferryEnd)/(southFoot-ferryEnd)));
}

export function value(points: Plan, u: number) {
  if (u<=points[0][0]) return points[0][1];
  for (let i=1; i<points.length; i++) {
    const [a,b]=points[i-1], [x,y]=points[i];
    if (u<=x) return mix(b,y,(u-a)/(x-a));
  }
  return points[points.length-1][1];
}

// Reverse OSM vertices 248..206, clipping the adjoining segments at the two
// handoff planes. Preserve the re-entrant boat slip at nodes 234..240.
const edge: Plan = [
  [-361.46,2700],[-361.4,2700.1],[-359.1,2704],[-356.5,2707.7],[-354.7,2710.6],
  [-351.7,2713.9],[-348.5,2716.9],[-343.6,2719],[-340.8,2719.9],[-338.7,2720],
  [-337.9,2719.9],[-337.2,2719.5],[-336.9,2718.3],[-336.9,2716.9],[-337.2,2715.2],
  [-337.7,2713.2],[-336.4,2713.3],[-335.2,2713.8],[-333.8,2714.7],[-332.7,2715.6],
  [-329.1,2720.8],[-326.1,2725],[-322.7,2729.3],[-318.1,2734.9],[-309.6,2742.7],
  [-301.3,2747.5],[-292.2,2756.1],[-286.7,2762.4],[-280.9,2767.9],[-260.5,2787.8],
  [-251.9,2789.1],[-213.3,2831.3],[-188.8,2859.4],[-130.9,2921.3],[-42.9,3039.9],
  [21.9,3124.4],[47.7,3159.3],[62.1,3179],[73.9,3191.6],[88,3207.7],[96.2,3212.4],
  [115.6,3224.3],[123.9,3230],[133.5,3237.4],
  between([133.5,3237.4],[179.9,3301.8],12.6/64.4),
];
export const bank=edge.map(survey);
export const end=bank[bank.length-1][0];
const straight=bank.slice(19);
export const river = (u:number) => value(straight,u);
const atZ = (z:number) => {
  const i=edge.findIndex((p,j)=>j>0 && p[1]>=z && edge[j-1][1]<=z);
  const a=edge[i-1], b=edge[i];
  return survey(between(a,b,(z-a[1])/(b[1]-a[1])))[0];
};
// The adjacent pontoon site measures all eight thresholds in world Z.
export const ports: Plan = [
  [2705,2710.4],[2730.9,2735.7],[2761,2765.5],[2853.7,2858.4],
  [2902.1,2906.7],[2953.3,2958.4],[3006.4,3011.5],[3059.3,3064.3],
].map(([a,b]):Point=>[atZ(a),atZ(b)]);
export const gates = ports.slice(3);

// Landward facade leaves the mapped 6 m carriageway of way/11622536
// and a separate pavement. Its south return meets the ferry approach.
export const back: Plan = [
  [ramp[0],21.9],[-20,20.9],[-5,20.4],[2.5,20.4],[15,28.1],[24,35.22],
  [roadStart,35.22],[43.2,35.22],[125.79,29.96],[171.82,27.04],
  [272.1,17.9],[368.53,11.81],[403,15.22],[417.33,16.66],[ferryStart,22.11],
  [ferryEnd,18.43],[525,18.16],[530,17.99],[550.71,18.28],[574,17.86],[southFoot,15.8],
];
export const street = (u:number) => value(back,u);
export const approachSouth = survey([110,3250]);

// The centre of the pedestrian route through the site is mapped separately
// from the quay. Keep the path under both wave eaves open, even where the
// river wall narrows and the lamps need to change sides. Ways 1007200353
// and 850733205 share the vertex at the north end of the ferry station.
const footway:Plan=[
  [-281.7,2783.6],[-266.8,2797.8],[-258,2805.6],[-192.6,2870.4],[-132.9,2936],
  [-96.9,2982],[-53.3,3035.1],[-16.5,3083.9],[-1.3,3104.7],[12.3,3123.4],[23.8,3142.6],
  [68.1,3195.9],[85.5,3212],[113.4,3229.8],[121.8,3237.8],[134.5,3263.6],
];
const axis=footway.map(survey);
export const pathCentre=(u:number)=>value(axis,u);

export function stations(a:number,b:number, breaks:number[], pitch=Infinity) {
  const stops=[a,...new Set(breaks.filter(v=>v>a+.0001 && v<b-.0001).sort((p,q)=>p-q)),b];
  const points=[a];
  for (let i=1;i<stops.length;i++) {
    const x=stops[i-1],y=stops[i],count=Math.max(1,Math.ceil((y-x)/pitch));
    for (let j=1;j<=count;j++) points.push(j===count ? y : mix(x,y,j/count));
  }
  return points;
}
export const changes = [...straight,...back].map(p=>p[0]).concat(...gates, [...ramp], southFoot);
