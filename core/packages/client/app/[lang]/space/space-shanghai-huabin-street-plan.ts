import type { Vector3 } from 'three';
import type { Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

// OSM way/499565654. Metres east along the lane and south across the
// lane, with local heights relative to block()'s -0.65 m datum.
export const huabinStreetOrigin: Point = [-4987, 12538.66];
export const huabinStreetSlope = -Math.atan2(67.4, 232.68);
export const huabinStreetLevel = .2;
export const huabinRoadLevel = .115;
export const huabinGateStation = -65.75;
export const huabinGateFront = -7.9;
export const huabinGateBack = -24;
export const huabinShopRoof = 4.12;
export const huabinLane = {
  start: -234, walkEnd: 28, end: 31, half: 4.57, south: 7.96, crossing: 3.6, radius: 2.6,
  west: -235.3, east: 36.35, skew: .081, tip: .0185,
};
// Both turns into Huabin follow the same 2.6 m kerb. The rear wheel
// cuts inside the steering arc, so the asphalt widens at the junction.
export function huabinCornerArc(inset = 0): Point[] {
  const { half, crossing, radius } = huabinLane;
  return Array.from({length:13}, (_,i) => {
    const t = i * Math.PI/24;
    return [crossing + radius - (radius - inset)*Math.sin(t), -half - radius + (radius - inset)*Math.cos(t)];
  });
}
const corner = huabinCornerArc();
function turnWidth(v: number) {
  if (v >= 0) return huabinLane.crossing;
  for (let i = 1; i < corner.length; i++) {
    const [u,z] = corner[i], [a,b] = corner[i-1];
    if (v >= z) return u + (a-u)*(v-z)/(b-z);
  }
  return huabinLane.crossing;
}

// Drop only the walking band across each driveway. The tyre line and
// the two curved returns keep the full entry width.
export const gateDrop = { first:8, reach:5.25, start:-corner[8][1] };
export const huabinWalkGrades: StreetGrade[] = [];
export const huabinWalkSides: StreetGrade[] = [];
export const huabinWalkWest: Point[] = [[-238,3.12],[-244,1.64],[-244,3.8],[-238,6.33]];
for (const s of [-1,1]) {
  const { start, half, west, tip, south } = huabinLane;
  const edge = s < 0 ? -huabinGateFront : south;
  const high = huabinStreetLevel, low = huabinRoadLevel;
  const pt = (u: number,v: number): Point => [u,s*v];
  // The pavement narrows as the 6 m mapped road meets the river walk.
  const verge: GradeCorner[] = [
    [pt(start,half),high], [pt(west,half),high+(tip-high)*(start-west)/4],
    ...huabinWalkWest.map(([u,v]):GradeCorner=>[pt(u,v),tip]), [pt(start,edge),high],
  ];
  huabinWalkGrades.push(...grades(verge[6],verge[0],verge[1],verge[2],verge[5]),
    ...grades(verge[5],verge[2],verge[3],verge[4]));
  for (let i=1;i<verge.length;i++) kerb(huabinWalkSides,-.11,verge[i-1],verge[i],s<0);
  const cuts = [...corner.slice(gateDrop.first).map(p => -p[1]),edge];
  const height = cuts.map((_,i) => i === 0 || i === cuts.length-1 ? high : i === 1 ? (low+high)/2 : low);
  for (const side of [-1,1]) {
    const ramp = (d: number,v: number) => pt(huabinGateStation + side*d,v);
    const inner = cuts.map((v,i): GradeCorner => [ramp(turnWidth(s*v),v),height[i]]);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i-1], b = cuts[i];
      huabinWalkGrades.push(...grades(
        inner[i-1], inner[i],
        [ramp(gateDrop.reach,b),high], [ramp(gateDrop.reach,a),high]));
      kerb(huabinWalkSides,low,inner[i-1],inner[i],s*side<0);
    }
  }
}
// Match the two affine triangles of the skewed ramp. The tip stays
// 8.5 mm above the original asphalt to avoid a coincident face.
export function huabinLaneProfile(u: number, v: number) {
  const { start, end, west, east, half, skew, tip } = huabinLane;
  const t = u < start ? (u - start) / (west - start) : u > end ? Math.max(
    (u-end)/(east + half*skew - end), (u-end-(v+half)*skew)/(east - half*skew - end),
  ) : 0;
  return huabinRoadLevel + t * (tip - huabinRoadLevel);
}
// The forecourts continue around the two end walls facing Longwu Road.
export const huabinForecourts = [
  [4, 11.74, -26, huabinGateFront],
  [4, 8.81, huabinLane.south, 22.36],
];

// The same rectangles locate the brick walls and the ground obstacles.
// Keep the entrance gap on both sides of the lane free of building solids.
export type HuabinStreetBuilding = readonly [
  left: number, right: number, front: number, back: number, floors: 1 | 2 | 3,
];
export const huabinStreetBuildings = {
  east: [-55, 4, huabinGateFront, -16.1, 1],
  eastReturn: [-6.5, 4, -16.1, -26, 1],
  northCorner: [-99, -76.5, huabinGateFront, -25, 3],
  northShops: [-135.5, -99, huabinGateFront, -18.2, 2],
  west: [-217, -155, huabinGateFront, -18.1, 1],
  southEast: [-7.5, 4, huabinLane.south, 22.36, 3],
  southShops: [-42, -7.5, huabinLane.south, 20.66, 2],
  southCorner: [-55.1, -42, huabinLane.south, 22.36, 3],
  southWest: [-106, -75, huabinLane.south, 21.76, 3],
  southRow: [-150, -114, huabinLane.south, 20.86, 2],
} as const satisfies Record<string, HuabinStreetBuilding>;

export const huabinTreeStations = [-211, -196, -182, -168, -152, -137, -124, -104, -99, -87, -76, -52, -39, -27, -16, -4];
export const huabinTreePit = { v:5.42, width:1.55, depth:1.54, height:.34 };
export const huabinLampStations = [-212, -176, -141, -108, -72, -44, -12];
// The eastern turn out of the gate needs wider clearance for rear wheels.
// Both row meshes and collisions share the break and the clear width.
export const huabinPlanter = { v:3.66, width:1.53, depth:.412 };
export const huabinPlanterStations = Array.from({length:42}, (_,i) => ({i, u:-154 + i*3.49}))
  .filter(({u}) => (u < huabinGateStation-9 || u > huabinGateStation+14) && Math.abs(u+110) >= 4.8);
// The OSM platform node is near the southern end of the waiting area.
// The 2020 views put the two roofs farther north on the same pavement.
export const huabinBusStop = {
  x: -4912.22, z: 12536.59, angle: Math.atan2(64.45, 24.08), shelters: [-4.52, 4.52],
  start: -49.2, end: 45.6, front: 2.25, back: -4.45, verge: -22.25, turf: .155, grassStart: -43.2,
  northRun: 2.4, southRun: 1.2, walkLevel: .163,
  hydrant: 1.962, posts: [-20.8, 17.7], postEdge: 1.93,
  bin: { station:-11.25, offset:1.918, width:.86, depth:.39 },
  nameplate: { station:-31.5, offset:-4.81, span:1.91 },
  trees: [[-36, -11.1], [-30, -16.3], [-24.5, -13.7], [-19, -18.5], [-13.2, -16.2],
    [-6.8, -17.9], [1, -16.8], [7.8, -18.6], [16, -17.2], [25.3, -18.1], [41.2, -17.2]],
};
export function huabinBusLevel(u: number) {
  const { start, end, northRun, southRun, walkLevel } = huabinBusStop;
  const north = Math.max(0, 1 - (u-start)/northRun);
  const south = Math.max(0, 1 - (end-u)/southRun);
  return huabinStreetLevel + north*(huabinLane.tip-huabinStreetLevel) + south*(walkLevel-huabinStreetLevel);
}

function frame(x: number, z: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u: number, v: number): Point => [x + u * c - v * s, z + u * s + v * c];
}
const project = frame(...huabinStreetOrigin, huabinStreetSlope);
export { project as huabinStreetPoint };
export const huabinStreetFootprints: ShanghaiPolygon[] = Object.entries(huabinStreetBuildings).map(
  ([id, [l, r, front, back, floors]]) => {
    const a = Math.min(front, back), b = Math.max(front, back);
    return {
      id: 'huabinStreet/' + id, kind: 'building',
      points: [project(l, a), project(r, a), project(r, b), project(l, b), project(l, a)],
      height: floors === 3 ? 11.61 : floors === 2 ? 7.97 : huabinShopRoof,
    };
  },
);

// The back panels and posts stop a pedestrian. The overhanging canopies,
// low kerbs and planting outside each trunk stay out of the ground index.
export const huabinStreetFurniture: ShanghaiPolygon[] = [];
function solid(map: typeof project, name: string, u: number, v: number, w: number, d: number, height: number) {
  const l = u - w / 2, r = u + w / 2, a = v - d / 2, b = v + d / 2;
  huabinStreetFurniture.push({
    id: 'huabinStreet/' + name, kind: 'building', height,
    points: [map(l, a), map(r, a), map(r, b), map(l, b), map(l, a)],
  });
}
for (const side of [-1, 1]) {
  const pit = huabinTreePit;
  for (const u of huabinTreeStations) solid(project, 'tree/' + side + '/' + u, u, side*pit.v, pit.width, pit.depth, 3.1);
  for (const u of huabinLampStations) solid(project, 'lamp/' + side + '/' + u, u, side * 4.99, .17, .17, 4.12);
  const pot = huabinPlanter;
  for (const {i,u} of huabinPlanterStations) solid(project, 'box/' + side + '/' + i, u, side*pot.v, pot.width, pot.depth, .61);
}
const stop = frame(huabinBusStop.x, huabinBusStop.z, huabinBusStop.angle);
export { stop as huabinBusPoint };
for (const u of huabinBusStop.shelters) solid(stop, 'shelter/' + u, u, 0, 5.26, .17, 2.94);
solid(stop, 'hydrant', 0, huabinBusStop.hydrant, .25, .22, 1.05);
const { bin, nameplate } = huabinBusStop;
solid(stop, 'bin', bin.station, bin.offset, bin.width, bin.depth, 1.04);
for (const s of [-1,1]) solid(stop, 'roadName/' + s, nameplate.station + s*nameplate.span/2, nameplate.offset, .084, .084, 2.84);
for (const u of huabinBusStop.posts) solid(stop, 'busLamp/' + u, u, huabinBusStop.postEdge, .21, .21, 7.7);
for (const [u, v] of huabinBusStop.trees) solid(stop, 'verge/' + u, u, v, .32, .32, 3.6);

// The active terrain instance owns this registration. A rejected street
// increment must keep the old OSM levels and car offsets.
const pavedStreets = new WeakSet<object>();
const datum = -.65;

// Register the top of the asphalt, paving and bus platform. The street
// mouth follows the west kerb of Longwu Road, with a shorter apron at the canal.
export function huabinStreetPaving(terrain: Pick<ShanghaiTerrain, 'addPaving'>) {
  const lane = huabinLane;
  const c = Math.cos(huabinStreetSlope), s = Math.sin(huabinStreetSlope);
  const [x0, z0] = huabinStreetOrigin;
  terrain.addPaving([
    project(lane.start, huabinGateFront), project(lane.walkEnd, huabinGateFront),
    project(lane.walkEnd, -lane.half), project(lane.east - lane.half*lane.skew, -lane.half),
    project(lane.east + lane.half*lane.skew, lane.half), project(lane.walkEnd, lane.half),
    project(lane.walkEnd, lane.south), project(lane.start, lane.south),
    project(lane.start, lane.half), project(lane.west, lane.half),
    project(lane.west, -lane.half), project(lane.start, -lane.half),
  ], (x, z) => {
    const u = (x - x0) * c + (z - z0) * s, v = (z - z0) * c - (x - x0) * s;
    const span = Math.abs(u-huabinGateStation);
    if (Math.abs(v) <= lane.half || span < turnWidth(v)) return datum + huabinLaneProfile(u,v);
    if (Math.abs(v) > gateDrop.start && span < gateDrop.reach) return datum + huabinRoadLevel;
    return datum + huabinStreetLevel;
  });
  const world = ([u,y,v]: Vec3): Vec3 => {
    const [x,z] = project(u,v);
    return [x,y+datum,z];
  };
  for (const [a,b,c] of huabinWalkGrades) registerGrade(terrain,[world(a),world(b),world(c)]);
  for (const [l,r,a,b] of huabinForecourts)
    terrain.addPaving([project(l,a),project(r,a),project(r,b),project(l,b)], () => datum + huabinStreetLevel);
  const { start, grassStart, end, front, back, verge, turf, angle, x, z } = huabinBusStop;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  terrain.addPaving([stop(start,back),stop(end,back),stop(end,front),stop(start,front)],
    (u,v) => datum + huabinBusLevel((u-x)*cos+(v-z)*sin));
  terrain.addPaving([stop(grassStart,verge),stop(end,verge),stop(end,back),stop(grassStart,back)], () => datum+turf);
  pavedStreets.add(terrain);
}

type StreetTrack = {
  points: Vector3[];
  distances: number[];
  length: number;
  stops: {distance: number}[];
  next: number[];
  guide?: (position: Vector3, direction: Vector3) => void;
};

// Ease the two car centres apart around the kiosk and back onto the
// mapped lane before Longwu Road. Match the sedan's two axle contacts.
export function huabinStreetTrafficTrack(terrain: Pick<ShanghaiTerrain, 'roads'>) {
  if (!pavedStreets.has(terrain)) return;
  const road = terrain.roads.findIndex(r => r.id === 499565654 && !r.bridge && !r.oneway && r.width === 6);
  if (road < 0) return;
  const [x0,z0] = huabinStreetOrigin, c = Math.cos(huabinStreetSlope), s = Math.sin(huabinStreetSlope);
  const {west,east,skew} = huabinLane;
  const floor = (u: number, v: number) => u < west || u > east + skew*v ? -.64 : datum + huabinLaneProfile(u,v);
  const unit = (t: number) => Math.max(0,Math.min(1,t));
  const ease = (t: number) => t*t*(3-2*t);
  // Derivative with respect to metres along a 12 m transition.
  const rate = (t: number) => t*(1-t)/2;
  const guide = (p: Vector3, heading: Vector3) => {
    const u = (p.x-x0)*c + (p.z-z0)*s;
    if (u < west-2 || u > east+2) return;
    const v0 = (p.z-z0)*c - (p.x-x0)*s;
    const along = heading.x*c + heading.z*s;
    if (Math.abs(v0) > 3 || Math.abs(along) < .95) return;
    const side = Math.sign(along), initial = (heading.z*c - heading.x*s)/along;
    const lane = unit((u+4)/12), approach = unit((u-23)/12);
    const offset = side*(1.82 + .75*ease(lane));
    const v = offset + (v0-offset)*ease(approach);
    const slope = side*.75*rate(lane) + (v0-offset)*rate(approach) + initial*ease(approach);
    const rear = floor(u-1.415,v-1.415*slope), front = floor(u+1.415,v+1.415*slope);
    p.set(x0 + u*c - v*s, (rear+front)/2, z0 + u*s + v*c);
    heading.set(c-slope*s,(front-rear)/2.83,s+slope*c).normalize().multiplyScalar(side);
  };
  const install = (track: StreetTrack) => {
    track.guide = guide;
    // The western OSM node is shared with the riverside footpath. End the
    // dead-end tracks where the full vehicle still fits on level asphalt.
    // Shorten the actual distances so the queue keeps its original spacing.
    const station = (p: Vector3) => (p.x-x0)*c + (p.z-z0)*s;
    const eastbound = station(track.points[0]) < west;
    if (!eastbound && track.next.length) return;
    const points = eastbound ? track.points : track.points.slice().reverse();
    const end = huabinLane.start + 3;
    const i = points.findIndex(p => station(p) > end);
    if (i < 1 || station(points[0]) > west) return;
    const a = points[i-1], b = points[i];
    const tip = a.clone().lerp(b,(end-station(a))/(station(b)-station(a)));
    track.points = [tip,...points.slice(i)];
    if (!eastbound) track.points.reverse();
    const distances = [0];
    for (let j=1;j<track.points.length;j++) {
      distances.push(distances[j-1] + track.points[j].distanceTo(track.points[j-1]));
    }
    const length = distances.at(-1)!;
    for (const stop of track.stops) {
      stop.distance = eastbound ? Math.max(0,stop.distance-track.length+length) : Math.min(stop.distance,length);
    }
    track.distances = distances;
    track.length = length;
  };
  return {road,install};
}
