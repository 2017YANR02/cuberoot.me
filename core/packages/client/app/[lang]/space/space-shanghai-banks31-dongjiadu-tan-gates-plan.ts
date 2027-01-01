import { atSurvey, bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  clock, eastAnnex, eastGate, garage, gateKey, northGate, southGate,
} from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Place the two leaves in their open positions along the inside wall.
// All dimensions are shared with the low collision and camera surfaces.
function entry(b: Survey, z: number, left: number, wl: number, right: number, wr: number, reach: number) {
  const d = b === northGate ? 1.376 : 1.083;
  function side(x: number, w: number) {
    const hinge = x - Math.sign(x) * (w / 2 - .151);
    const pier: Survey = { ...b, centre: atSurvey(b, x, z), w, d, h: b.h - .254 };
    const rail: Survey = {
      centre: atSurvey(b, hinge, z - d / 2 - reach / 2), angle: b.angle + Math.PI / 2,
      w: reach, d: .217, h: b === northGate ? 3.076 : 2.251,
    };
    return { pier, rail };
  }
  // Continue the entrance stonework across the frontage of the clock
  // and overlap the parking apron. Leave the lawn behind the booth.
  const apron: Survey = b === northGate
    ? { ...b, centre: atSurvey(b, -1.159, .732), w: 13.998, d: 7.364, h: .026 }
    : { ...b, d: 3.731, h: .026 };
  return { apron, left: side(left, wl), right: side(right, wr) };
}

export const north = entry(northGate, 1.074, -3.786, 1.289, 4.421, 2.323, 2.881);
export const south = entry(southGate, .438, -3.527, 1.789, 4.157, 3.018, 1.885);
export const east = entry(eastGate, .091, -4.212, 1.913, 3.978, 1.875, 2.215);
export const eastEnd = entry(eastAnnex, .171, -3.679, 3.174, 2.871, 1.824, 1.885);
export const entries = [north, south, east, eastEnd];
export const driveway: Survey = { ...garage, centre: atSurvey(garage, 0, garage.d * .5 + 1.198), d: 2.572, h: .008 };

export function bindGates(terrain: ShanghaiTerrain, walls: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(gateKey)) return;
  const block = (b: Survey) => walls.push(bayObstacle('shanghaiTan/gate/' + walls.length, bayRect(b), b.h));
  const pad = (b: Survey) => terrain.addPaving(bayRect(b), () => b.h - .65);
  block(clock);
  block(garage);
  pad(driveway);
  for (const { apron, left, right } of entries) {
    pad(apron);
    for (const { pier, rail } of [left, right]) {
      block(pier);
      block(rail);
    }
  }
}
