import { bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { bindLanes } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import {
  beamGap, board, closed, fences, gateKey, gatePost, kiosk, lamps, paths, podium, trees, yardKey,
} from './space-shanghai-banks31-dongjiadu-shenjiang-court-plan';
import { apartmentKey, attic, residenceWays } from './space-shanghai-banks31-dongjiadu-shenjiang-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export function bindShenjiang(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  if (!keys.has(apartmentKey)) return;
  const i = residenceWays.findIndex(n => host.id === 'way/' + n);
  if (i < 0) return;
  const blockers: ShanghaiPolygon[] = [];
  const overhead = [bayObstacle('shenjiang/flat/' + i, host.points, attic)];
  const obstacle = (b: Survey) =>
    blockers.push(bayObstacle('shenjiang/annex/' + blockers.length, bayRect(b), b.h));
  if (i === 0 && keys.has(gateKey)) {
    for (const b of [board, kiosk, closed, ...podium, gatePost]) obstacle(b);
    overhead.push(bayObstacle('shenjiang/girder', bayRect(beamGap), beamGap.h, beamGap.h - .831));
  }
  if (i === 0 && keys.has(yardKey)) {
    bindLanes(terrain, paths);
    fences.forEach(obstacle);
    for (const [x, z, h] of trees) obstacle({ centre: [x, z], angle: 0, w: h * .042, d: h * .042, h: h * .43 });
    for (const [x, z] of lamps) obstacle({ centre: [x, z], angle: 0, w: .179, d: .184, h: 3.72 });
  }
  terrain.openArcade(host, () => false, blockers, overhead);
}
