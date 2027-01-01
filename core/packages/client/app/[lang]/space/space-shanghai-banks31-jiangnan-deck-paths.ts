import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import { expoDeck, expoDeckLevel, expoDeckWidth, expoStairs } from './space-shanghai-banks31-jiangnan-deck-plan';

// Keep the concourse distinct from street level. Join each stair to the
// slab at the last landing and interpolate only within a flight.
export const expoSpans: BridgeRoadSegment[] = expoDeck.slice(1).map((b, i) => ({
  id: 'expo-deck-' + i, a: expoDeck[i], b, width: expoDeckWidth,
  from: expoDeckLevel, to: expoDeckLevel, depth: .88, access: 'walk',
}));
for (const { id, points, width, elevations } of expoStairs) {
  for (let i = 1; i < points.length; ++i) {
    expoSpans.push({
      id: 'expo-stair-' + id + '-' + i, stairWay: id, a: points[i - 1], b: points[i], width,
      from: elevations[i - 1], to: elevations[i], depth: .48, access: 'steps',
    });
  }
}
