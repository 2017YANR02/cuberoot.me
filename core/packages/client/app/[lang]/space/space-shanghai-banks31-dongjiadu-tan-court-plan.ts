import { atSurvey, bayObstacle, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const courtKey = 'dongjiaduShanghaiTanCourt';
export const annexWay = 858839023;
export const court: Survey = { centre: [-245.99, 3600.624], angle: -.045,
  w: 15.847, d: 31.325, h: .071 };
export const pond: Survey = { centre: [-266.442, 3596.527], angle: -.0482,
  w: 8.942, d: 8.412, h: .154 };
export const deck: Survey = { centre: atSurvey(pond, 0, -5.545), angle: pond.angle,
  w: 8.132, d: 3.006, h: .168 };
export const netHalf = 5.485 + .914;

// Split the west fence in three. An opening to either side of
// the net allows a direct walk to both halves from the garden.
const w = court.w / 2, d = court.d / 2;
function fence(u: number, v: number, a: number, b: number, gate = false) {
  return { ...spanFrame(atSurvey(court, u, v), atSurvey(court, a, b), .121, 3.447), gate };
}
export const fences = [
  fence(-w, -d, w, -d), fence(w, -d, w, d), fence(w, d, -w, d),
  fence(-w, d, -w, 4.813), fence(-w, 2.277, -w, -2.277, true), fence(-w, -4.813, -w, -d, true),
];
export function bindCourt(terrain: ShanghaiTerrain, host: ShanghaiPolygon) {
  const walls = fences.map((f, i) => bayObstacle('tan/fence/' + i, bayRect(f), court.h + f.h));
  walls.push(bayObstacle('tan/net', bayRect(court, 0, 0, 2 * netHalf + .144, .116), court.h + 1.07));
  // Water remains impassable even though the curb itself is below
  // the terrain index's minimum wall height of .4 world metres.
  walls.push(bayObstacle('tan/pond', bayRect(pond), 1.063));
  const p = ring(host.points);
  const east = spanFrame(p[2], p[1], 1.478, .096);
  for (const f of [court, deck]) terrain.addPaving(bayRect(f), () => f.h - .65);
  terrain.addPaving(bayRect(east, 0, east.d / 2, 4.812, east.d), () => east.h - .65);
  const south = spanFrame(p[3], p[2], 3.114, 3.84);
  for (const s of [-1, 1]) {
    walls.push(bayObstacle('tan/blue/' + s, bayRect(south, s * 5.075, 2.875, .177, .177), south.h));
    walls.push(bayObstacle('tan/lamp/' + s, bayRect(deck, s * 3.449, 1.168, .223, .223), 1.063));
  }
  terrain.openArcade(host, () => false, walls, [
    bayObstacle('tan/annex', p, 9.808), bayObstacle('tan/awning', bayRect(east, 0, .936, 4.679, 1.921), 3.66, 3.329),
    bayObstacle('tan/blue', bayRect(south, 0, south.d / 2, 10.884, south.d), south.h, 3.187),
  ]);
}
