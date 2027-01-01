import { huabinGardenPaving } from './space-shanghai-huabin-garden-plan';
import { huabinEntries, huabinGatePoint, huabinGateRamps, huabinGateSlabs } from './space-shanghai-huabin-gate-plan';
import { huabinSteps } from './space-shanghai-huabin-homes-plan';
import { huabinStreetPaving, huabinStreetSlope } from './space-shanghai-huabin-street-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Register when the map is activated, independently of mesh streaming.
// Gate paving and entrance steps use block()'s datum in local metres.
export function huabinPaving(terrain: ShanghaiTerrain) {
  huabinStreetPaving(terrain);
  huabinGardenPaving(terrain);
  const datum = -.65;
  for (const { left, right, back, front, top } of huabinGateSlabs) {
    // Share a millimetre along both joins. A rotated boundary may otherwise
    // fall outside both neighbours in the point-in-polygon test.
    terrain.addPaving([
      huabinGatePoint(left, back - .001), huabinGatePoint(right, back - .001),
      huabinGatePoint(right, front + .001), huabinGatePoint(left, front + .001),
    ], () => datum + top);
  }
  const c = Math.cos(huabinStreetSlope), s = Math.sin(huabinStreetSlope);
  for (const { start, run, point, level } of huabinGateRamps) {
    const [u, v] = huabinGatePoint(0, start);
    const at = (a: number, t: number) => huabinGatePoint(...point(a, t));
    terrain.addPaving([at(0, 0), at(0, 1), at(1, 1), at(1, 0)],
      (x, z) => datum + level(((x - u) * s - (z - v) * c) / run));
  }
  for (const { point, half } of huabinEntries) {
    for (const { start, end, top, overhang } of huabinSteps) {
      const w = half + overhang;
      terrain.addPaving([point(-w, start), point(w, start), point(w, end), point(-w, end)], () => datum + top);
    }
  }
}
