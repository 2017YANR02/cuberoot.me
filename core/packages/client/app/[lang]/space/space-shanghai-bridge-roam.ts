import { MathUtils, type Vector3 } from 'three';
import { bridgeSlice, bridgeSliceCount, SHANGHAI_BRIDGES, type ShanghaiRoad } from './space-shanghai-bridges';
import { promenadeLane } from './space-shanghai-dongchang-lanes';
import promenade from './space-shanghai-promenade-plan.json';
import { isShanghaiWalkway } from './space-shanghai-streets';

/** A traversable bridge envelope used by the CPU movement index.
 *
 * The visible bridge mesh remains the source of pixels. This tiny envelope is
 * deliberately separate so a streaming tile or a low-detail render cannot
 * remove the walking surface under a person, bicycle or Cybercab.
 */
export type BridgeRoamZone = {
  id: string;
  x: number;
  z: number;
  angle: number;
  length: number;
  width: number;
  deck: number;
  guardInset?: number;
  /** Estimated underside height for vessel routing. This is metadata only and
   * does not add a terrain collider or make the water non-navigable. */
  underDeck: number;
  /** Width of the unobstructed central water lane below the deck. */
  navigationWidth: number;
};

export type BridgeRoadSegment = {
  id: string;
  a: [number, number];
  b: [number, number];
  from: number;
  to: number;
  width: number;
  depth?: number;
  access?: 'steps' | 'walk' | 'nonmotor' | 'ceiling';
  /** OSM stair replaced by this elevated flight, including its underpass. */
  stairWay?: number;
};

export const bridgeRoamZones: readonly BridgeRoamZone[] = [
  ...Object.entries(SHANGHAI_BRIDGES).map(([id, b]) => ({
    id,
    x: b.x,
    z: b.z,
    angle: b.angle,
    // Keep the full authored bridge envelope. Nanpu's approaches and main span
    // share the same visible deck, while bridgeFloorAt's continuity gate keeps
    // a ground traveller from jumping onto the 48.4 m deck.
    length: b.length,
    width: b.width,
    deck: b.deck,
    guardInset: id === 'waibaidu' ? .72 : .85,
    underDeck: id === 'waibaidu' ? 4.55 : 45.72,
    navigationWidth: id === 'waibaidu' ? 8.2 : id === 'nanpu' ? 16.4 : 17.6,
  })),
];

// The river walk and the cycleway diverge at the ferry plaza. Use the
// actual two beams, preserving the open slot between them. The wearing
// course sits 14 mm above the steel. Filled ramps already include it.
function promenadeWalk(segments: BridgeRoadSegment[], decks: number[], flights: number[]) {
  const [x,z] = promenade.anchor;
  type Row = { point: [number,number]; y: number; width: number };
  const row = (l:number,u:number,r:number,v:number,y:number):Row => ({
    point:[x+(l+r)/2,z+(u+v)/2],y:y-.65,width:Math.hypot(r-l,v-u),
  });
  function span(id:string, a:Row, b:Row, depth:number, step=false) {
    segments.push({id,a:a.point,b:b.point,from:a.y,to:step?a.y:b.y,
      width:(a.width+b.width)/2,depth,access:'walk'});
  }
  for (const k of decks) {
    const [finish,depth,l,r] = promenade.decks[k] as [string,number,number[],number[]];
    const cap = finish==='white-steel-girder' ? .014 : 0;
    const at = (i:number) => row(l[i],l[i+2],r[i],r[i+2],(l[i+1]+r[i+1])/2+cap);
    for (let i=3;i<l.length;i+=3) span('walk-'+k+'-'+i,at(i-3),at(i),depth+cap);
  }
  if (decks.includes(14)) {
    // Match the two open-air crossings in dongchang-garden.median().
    for (const [i,j] of [[59,62],[70,72]]) {
      const edge = (v:number[]) => row(v[3*i],v[3*i+2],v[3*j],v[3*j+2],v[3*i+1]+.078);
      span('link-'+i,edge(promenade.decks[12][3] as number[]),
        edge(promenade.decks[14][2] as number[]),.417);
    }
  }
  for (const k of flights) {
    const [,depth,r] = promenade.flights[k] as [string,number,number[]];
    const at = (i:number) => row(r[i],r[i+1],r[i+2],r[i+3],r[i+4]);
    if (k===1) {
      const [,y,d,v] = promenade.slabs[9] as [string,number,number,number[]];
      span('ferry-landing',at(0),row(v[0],v[1],v[8],v[9],y),d);
    }
    for (let i=5;i<r.length;i+=5) span('steps-'+k+'-'+i,at(i-5),at(i),depth,true);
  }
}

export function bridgeRoadSegments(roads: readonly ShanghaiRoad[], heights: readonly number[][]): BridgeRoadSegment[] {
  const segments: BridgeRoadSegment[] = [];
  for (const [roadIndex, road] of roads.entries()) {
    if (!road.bridge) continue;
    // Use the actual Dongchang ramp, including the filled southern runout.
    // A second OSM deck here would both lift players and block the street below.
    const lane=promenadeLane(road);
    if (lane) {
      const {points,levels,widths,depths}=lane;
      for (let i=1;i<points.length;i++) segments.push({id:road.id+'-'+i,
        a:points[i-1],b:points[i],from:levels[i-1],to:levels[i],
        width:(widths[i-1]+widths[i])/2,depth:depths[i-1],access:'nonmotor'});
      // North loop, turn, then the two main decks with their separate
      // south ramps and park stairs. Indices refer to the authored plan.
      if (road.id===promenade.walks[0]) promenadeWalk(segments,[0],[]);
      else if (road.id===promenade.walks[1]) promenadeWalk(segments,[6],[]);
      else promenadeWalk(segments,[12,14,19,23,29],[2]);
      continue;
    }
    if (road.id===1168223632 && road.kind==='steps') {
      promenadeWalk(segments,[],[1]);
      continue;
    }
    const levels = heights[roadIndex];
    if (!levels || levels.length !== road.points.length) continue;
    const access = road.kind === 'steps' ? 'steps' : isShanghaiWalkway(road) ? 'nonmotor' : undefined;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < .1) continue;
      // Keep contiguous slices together so a flat ramp has no extra rail ends.
      const count = bridgeSliceCount(length);
      let last: BridgeRoadSegment | undefined;
      for (let j = 0; j < count; j++) {
        const {ax,az,bx,bz,ay,by,depth} = bridgeSlice(road,a,b,levels[i-1],levels[i],j,count);
        if (last && last.depth === depth) {
          last.b = [bx,bz];
          last.to = by;
          continue;
        }
        last = { id: `${road.id ?? roadIndex}-${i}${j ? '-' + j : ''}`, a:[ax,az], b:[bx,bz],
          from:ay, to:by, width:road.width, ...(depth ? {depth} : {}), ...(access ? {access} : {}) };
        segments.push(last);
      }
    }
  }
  return segments;
}

export type BridgeRoamHit = BridgeRoamZone & {
  along: number;
  across: number;
  floor: number;
};

type BridgeRoadHit = { floor: number; distance: number; blocked: boolean; approach: boolean; restricted?: boolean };
export const bridgeLip = .5;
export const pedestrianWidth = .32;
const deckTolerance = 1.05;

export const bridgeUnderside = (deck: number, depth?: number) => deck - (depth ?? Math.min(2.6, .46 + deck * .04));

// A lens can hit the outer edge of the slab beyond the walkable rail.
// Express named spans and indexed road sections in the same metric frame.
const cameraSpans: BridgeRoadSegment[] = bridgeRoamZones.map(({id,x,z,angle,length,width,deck}) => {
  const dx = Math.sin(angle) * length / 2, dz = Math.cos(angle) * length / 2;
  return { id, a:[x-dx,z-dz], b:[x+dx,z+dz], from:deck, to:deck, width };
});

// A roof can meet any deck overhead, including its edge outside the handrail.
// A lower road at the same XZ must not hide another span. Ignore ramp extensions.
export function bridgeOverheadBlocked(x:number,z:number,y:number,height:number,segments?:readonly BridgeRoadSegment[]): boolean {
  if (segments && bridgeOverheadBlocked(x,z,y,height)) return true;
  for (const {a,b,from,to,width,depth} of segments ?? cameraSpans) {
    if (Math.max(from,to) <= y + deckTolerance || bridgeUnderside(Math.min(from,to),depth) >= y + height) continue;
    const dx=b[0]-a[0], dz=b[1]-a[1], u=x-a[0], v=z-a[1];
    const length2=dx*dx+dz*dz, t=(u*dx+v*dz)/length2;
    if (t<0 || t>1 || (u*dz-v*dx)**2 > length2*width*width/4) continue;
    const deck=MathUtils.lerp(from,to,t);
    if (deck>y+deckTolerance && bridgeUnderside(deck,depth)<y+height) return true;
  }
  return false;
}

export type LowRail = Pick<BridgeRoadSegment,'a'|'b'> & { half:number; top:number; bottom:number };

// Clip against the same XZ segments as the ground controller. Rails stop
// the lens at their actual base and cap, even below the bridge threshold.
export function bridgeCameraFraction(eye: Vector3, end: Vector3, margin: number, limit: number,
  segments: readonly (BridgeRoadSegment | LowRail)[] = cameraSpans) {
  const dx = end.x-eye.x, dy = end.y-eye.y, dz = end.z-eye.z;
  let enter = 0, leave = limit, outside = false;
  // Clip the ray to the time interval inside each half-space. A lens
  // already touching a face can slide along it or move away freely.
  function plane(gap: number, rate: number, pad = margin) {
    if (Math.abs(rate) < 1e-9) return gap <= 0 || gap < pad-1e-9;
    if (rate < 0) {
      if (gap >= 0) outside = true;
      enter = Math.max(enter, (pad-gap)/rate);
    } else {
      leave = Math.min(leave, (pad-gap)/rate);
    }
    return enter < leave;
  }
  const low = Math.min(eye.y,end.y)-margin, high = Math.max(eye.y,end.y)+margin;
  for (const segment of segments) {
    const {a,b} = segment;
    if ('top' in segment) {
      if (low > segment.top || high < segment.bottom) continue;
    } else {
      const peak = Math.max(segment.from,segment.to);
      if (peak < 1 || low > peak+.15) continue;
    }
    const vx = b[0]-a[0], vz = b[1]-a[1], length = Math.hypot(vx,vz);
    const x = eye.x-a[0], z = eye.z-a[1];
    const along = (x*vx+z*vz)/length, forward = (dx*vx+dz*vz)/length;
    const across = (x*vz-z*vx)/length, side = (dx*vz-dz*vx)/length;
    enter = 0;
    leave = limit;
    outside = false;
    const half = 'top' in segment ? segment.half : segment.width/2;
    if (!plane(-along,-forward) || !plane(along-length,forward) ||
        !plane(across-half,side) || !plane(-across-half,-side)) continue;
    if ('top' in segment) {
      if (!plane(eye.y-segment.top,dy) || !plane(segment.bottom-eye.y,-dy)) continue;
    } else {
      const {from,to,depth} = segment;
      const slope = (to-from)/length, deck = from+along*slope;
      const bottom = bridgeUnderside(from,depth), grade = (bridgeUnderside(to,depth)-bottom)/length;
      // Leave ground-level approaches to terrain. Test every stacked deck
      // independently, including a vertical flight and both sloping faces.
      if (Math.min(from,to) < 1 && !plane(1-deck,-forward*slope,0)) continue;
      if (!plane(eye.y-deck-.15,dy-forward*slope) || !plane(bottom+along*grade-eye.y,forward*grade-dy)) continue;
    }
    if (outside) limit = enter;
    if (!limit) break;
  }
  return limit;
}

const safeHalf = (zone: BridgeRoamZone, footprintWidth: number) =>
  zone.width / 2 - Math.max(zone.guardInset ?? .75, footprintWidth / 2 + .24);

/** Return the nearest bridge deck beneath the current XZ point. */
export function bridgeRoamAt(x: number, z: number, footprintWidth = pedestrianWidth): BridgeRoamHit | undefined {
  return zoneAt(x, z, footprintWidth);
}

export type BridgeNavigationHit = BridgeRoamHit & {
  clearance: number;
};

/**
 * Return the open water envelope below a named bridge. The bridge meshes keep
 * their piers and abutments above the water chart, while this helper exposes
 * the conservative centre-lane width and underside height to vessel callers.
 * It never changes pedestrian or vehicle floor resolution.
 */
export function bridgeNavigationAt(x: number, z: number, vesselBeam = 0): BridgeNavigationHit | undefined {
  const hit = zoneAt(x, z);
  if (!hit) return;
  const halfLane = hit.navigationWidth / 2;
  if (vesselBeam < 0 || vesselBeam > hit.navigationWidth || Math.abs(hit.across) + vesselBeam / 2 > halfLane) return;
  return { ...hit, clearance: hit.underDeck };
}

function zoneAt(x: number, z: number, footprintWidth?: number): BridgeRoamHit | undefined {
  let best: BridgeRoamHit | undefined;
  let distance = Infinity;
  for (const zone of bridgeRoamZones) {
    const dx = x - zone.x, dz = z - zone.z;
    const c = Math.cos(zone.angle), s = Math.sin(zone.angle);
    // Three.js rotation.y maps the local bridge Z axis to (sin, cos).
    // Keep the CPU envelope in the same frame as createShanghaiBridges().
    const along = dx * s + dz * c;
    const across = dx * c - dz * s;
    const half = footprintWidth === undefined ? zone.width / 2 : safeHalf(zone, footprintWidth);
    const halfLength = zone.length / 2;
    // Keep exact authored endpoints walkable despite trigonometric round-off.
    // Clamp the accepted coordinate back to the envelope before recovery uses it.
    const epsilon = 1e-5;
    if (half <= 0 || Math.abs(along) > halfLength + epsilon || Math.abs(across) > half + epsilon) continue;
    const boundedAlong = MathUtils.clamp(along, -halfLength, halfLength);
    const boundedAcross = MathUtils.clamp(across, -half, half);
    const d = Math.max(0, Math.abs(boundedAlong) - halfLength) ** 2 + Math.max(0, Math.abs(boundedAcross) - half) ** 2;
    if (!best || d < distance) {
      best = { ...zone, along: boundedAlong, across: boundedAcross, floor: zone.deck };
      distance = d;
    }
  }
  return best;
}

function bridgeRoadAt(x: number, z: number, segments: readonly BridgeRoadSegment[], footprintWidth: number, previous?: number): BridgeRoadHit | undefined {
  let best: BridgeRoadHit | undefined;
  let restricted: BridgeRoadHit | undefined;
  const walking = footprintWidth <= pedestrianWidth;
  for (const segment of segments) {
    // Gatehouse floors limit headroom and camera movement only.
    if (segment.access === 'ceiling') continue;
    const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
    const length2 = dx * dx + dz * dz;
    if (length2 < .01) continue;
    const along = ((x - segment.a[0]) * dx + (z - segment.a[1]) * dz) / length2;
    const t = MathUtils.clamp(along, 0, 1);
    // Flat stair treads and the short ferry links must not project
    // their end caps onto the street or adjacent running lane.
    if (segment.access==='walk' && (along-t)**2*length2>bridgeLip**2) continue;
    const px = segment.a[0] + t * dx, pz = segment.a[1] + t * dz;
    const distance = Math.hypot(x - px, z - pz);
    // A broad pedestrian bridge is still a pedestrian bridge. Keep the
    // existing 0.72 m bicycle access, except on stairs and footways. Only block
    // the strip at its own level, never an independent road underneath.
    if (!walking && (segment.access === 'steps' || segment.access === 'walk' || (segment.access === 'nonmotor' && footprintWidth > .72))) {
      if (along < 0 || along > 1 || distance > (segment.width + footprintWidth) / 2) continue;
      const floor = MathUtils.lerp(segment.from, segment.to, t);
      if (previous !== undefined && Math.abs(previous - floor) > deckTolerance) continue;
      restricted = { floor, distance, blocked: true, approach: false, restricted: true };
      continue;
    }
    // Preserve enough room for the movement capsule and a small rail margin.
    const clearHalf = segment.width / 2 - Math.max(.34, footprintWidth / 2 + .2);
    // Keep a blocked road hit visible to bridgeFloorAt. Falling through to a
    // wider authored bridge envelope after this check would let a car or bike
    // leave a narrow bridge deck and still receive the major-bridge floor.
    // The small detection margin covers the movement capsule at the road lip,
    // while points farther away can still use an independent static envelope.
    if (distance > segment.width / 2 + bridgeLip) continue;
    const floor = MathUtils.lerp(segment.from, segment.to, t);
    // Filter by level before ranking centrelines. At a stacked crossing,
    // another deck can be closer to an axle than the lane carrying it.
    if (previous !== undefined && Math.abs(previous - floor) > deckTolerance) continue;
    // Beyond the end of a span a connected ramp may carry the other axle.
    // Only hand off in the direction of travel, inside the side rails.
    const approach = along !== t && clearHalf > 0 &&
      Math.abs((x - segment.a[0]) * dz - (z - segment.a[1]) * dx) <= clearHalf * Math.sqrt(length2);
    const hit = { floor, distance, blocked: clearHalf <= 0 || distance > clearHalf, approach };
    if (walking && best && best.blocked !== hit.blocked) {
      if (!hit.blocked) best=hit;
    } else if (!best || distance < best.distance) best = hit;
  }
  // A mapped carriageway at a shared crossing takes precedence over
  // the overlapping walking strip. Never turn a blocked deck into land.
  return best && !best.blocked ? best : restricted ?? best;
}

export function bridgeAccessBlocked(x:number,z:number,previous:number|undefined,width:number,segments:readonly BridgeRoadSegment[]) {
  return bridgeRoadAt(x,z,segments,width,previous)?.restricted === true;
}

/** A number is a deck. Only undefined allows terrain below or a connecting
 * ramp to take over. A null blocks movement at a rail on the same level. */
export function bridgeSurfaceAt(x: number, z: number, previous?: number, footprintWidth = pedestrianWidth, segments: readonly BridgeRoadSegment[] = []) {
  const vehicle = footprintWidth > pedestrianWidth;
  const road = bridgeRoadAt(x, z, segments, footprintWidth, previous);
  if (road) {
    // A pedestrian can use the sidewalk inside the wider authored bridge
    // envelope even when the sampled OSM carriageway is outside its narrow
    // lane. Vehicles must keep the road hit as a hard rail, while walkers
    // fall through to zoneAt below so a bridge deck does not become a hole.
    if (road.blocked) {
      if (vehicle && !road.approach) return null;
      if (vehicle) return undefined;
    }
    if (!road.blocked) return road.floor;
  }
  const hit = zoneAt(x, z);
  if (!hit || (previous !== undefined && Math.abs(previous - hit.floor) > deckTolerance)) {
    // A lateral rail is not a ledge to walk off. A pedestrian already
    // underneath still sees the water or pavement below, as does a landing
    // search with no connected deck. Endpoints hand off to the ramp.
    if (!vehicle && previous !== undefined && road?.blocked && !road.approach && road.floor > 1) return null;
    return undefined;
  }
  if (Math.abs(hit.across) > safeHalf(hit, footprintWidth) + 1e-5) return null;
  // The edge of the Waibaidu sidewalk continues beyond the inset of
  // its OSM line. Carry the raised pavement right up to the handrail.
  if (!vehicle && hit.id==='waibaidu' && road && road.floor>hit.floor) return road.floor;
  return hit.floor;
}

export function bridgeFloorAt(x: number, z: number, previous?: number, footprintWidth = pedestrianWidth, segments: readonly BridgeRoadSegment[] = []) {
  return bridgeSurfaceAt(x, z, previous, footprintWidth, segments) ?? null;
}

export function bridgeDeckPoint(zone: BridgeRoamZone, along: number, across = 0) {
  const c = Math.cos(zone.angle), s = Math.sin(zone.angle);
  return { x: zone.x + along * s + across * c, z: zone.z + along * c - across * s, y: zone.deck };
}

export function bridgeRecoveryPoint(x: number, z: number, footprintWidth = pedestrianWidth) {
  const hit = bridgeRoamAt(x, z, footprintWidth);
  if (!hit) return;
  return bridgeDeckPoint(hit,
    MathUtils.clamp(hit.along, -hit.length / 2 + 2, hit.length / 2 - 2),
    MathUtils.clamp(hit.across, -safeHalf(hit, footprintWidth) + .35, safeHalf(hit, footprintWidth) - .35));
}
