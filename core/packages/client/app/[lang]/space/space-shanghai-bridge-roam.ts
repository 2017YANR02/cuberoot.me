import { MathUtils } from 'three';
import { SHANGHAI_BRIDGES } from './space-shanghai-bridges';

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

export function bridgeRoadSegments(roads: readonly { id?: number; bridge: boolean; points: [number, number][]; width: number }[], heights: readonly number[][]): BridgeRoadSegment[] {
  const segments: BridgeRoadSegment[] = [];
  for (const [roadIndex, road] of roads.entries()) {
    if (!road.bridge) continue;
    const levels = heights[roadIndex];
    if (!levels || levels.length !== road.points.length) continue;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < .1) continue;
      segments.push({ id: `${road.id ?? roadIndex}-${i}`, a, b, from: levels[i - 1], to: levels[i], width: road.width });
    }
  }
  return segments;
}

export type BridgeRoamHit = BridgeRoamZone & {
  along: number;
  across: number;
  floor: number;
};

type BridgeRoadHit = { floor: number; distance: number; blocked: boolean; approach: boolean };
export const bridgeLip = .5;
export const pedestrianWidth = .32;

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

function bridgeRoadAt(x: number, z: number, segments: readonly BridgeRoadSegment[], footprintWidth: number): BridgeRoadHit | undefined {
  let best: BridgeRoadHit | undefined;
  for (const segment of segments) {
    const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
    const length2 = dx * dx + dz * dz;
    if (length2 < .01) continue;
    const along = ((x - segment.a[0]) * dx + (z - segment.a[1]) * dz) / length2;
    const t = MathUtils.clamp(along, 0, 1);
    const px = segment.a[0] + t * dx, pz = segment.a[1] + t * dz;
    const distance = Math.hypot(x - px, z - pz);
    // Preserve enough room for the movement capsule and a small rail margin.
    const clearHalf = segment.width / 2 - Math.max(.34, footprintWidth / 2 + .2);
    // Keep a blocked road hit visible to bridgeFloorAt. Falling through to a
    // wider authored bridge envelope after this check would let a car or bike
    // leave a narrow bridge deck and still receive the major-bridge floor.
    // The small detection margin covers the movement capsule at the road lip,
    // while points farther away can still use an independent static envelope.
    if (distance > segment.width / 2 + bridgeLip) continue;
    const floor = MathUtils.lerp(segment.from, segment.to, t);
    // Beyond the end of a span a connected ramp may carry the other axle.
    // Only hand off in the direction of travel, inside the side rails.
    const approach = along !== t && clearHalf > 0 &&
      Math.abs((x - segment.a[0]) * dz - (z - segment.a[1]) * dx) <= clearHalf * Math.sqrt(length2);
    const hit = { floor, distance, blocked: clearHalf <= 0 || distance > clearHalf, approach };
    if (!best || distance < best.distance) best = hit;
  }
  return best;
}

/** A number is a deck. Only undefined allows terrain below or a connecting
 * ramp to take over. A null blocks a vehicle at a rail on the same level. */
export function bridgeSurfaceAt(x: number, z: number, previous?: number, footprintWidth = pedestrianWidth, segments: readonly BridgeRoadSegment[] = []) {
  const vehicle = footprintWidth > pedestrianWidth;
  const road = bridgeRoadAt(x, z, segments, footprintWidth);
  if (road) {
    if (previous !== undefined && Math.abs(previous - road.floor) > 1.05) return undefined;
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
  const hit = zoneAt(x, z, vehicle ? undefined : footprintWidth);
  if (!hit || (previous !== undefined && Math.abs(previous - hit.floor) > 1.05)) return undefined;
  if (vehicle && Math.abs(hit.across) > safeHalf(hit, footprintWidth) + 1e-5) return null;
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
