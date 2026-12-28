// Shared with the Long Museum survey. Keep this module independent of
// geometry and materials so it can be used from the city seed pass.
export const seam = .5805;
const c = Math.cos(seam), s = Math.sin(seam);

// Only the reach south of the Beipiao conveyor landing. Classify the
// centroids of the full OSM triangulation, as parkSeeds does in the city.
export function westGroveSeedId(id: string, x: number, z: number) {
  return id === 'way/694647240' && (z-7456.8)*c - (x+3707.5)*s > 312
    ? 'way/694647240:westGrove' : id;
}
