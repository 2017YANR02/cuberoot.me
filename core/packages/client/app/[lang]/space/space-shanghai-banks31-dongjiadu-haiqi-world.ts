import {
  bindCourt, courtKey, gardenKey, gateKey, solid, streetKey,
} from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { archHeight, gardenObstacles, timber } from './space-shanghai-banks31-dongjiadu-haiqi-garden-plan';
import { bindGate } from './space-shanghai-banks31-dongjiadu-haiqi-gate-plan';
import { gateRoom, housingKeys, top, towers } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { bindStreet } from './space-shanghai-banks31-dongjiadu-haiqi-street-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export function bindHaiqi(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  const b = towers.get(host.id);
  if (!b || !keys.has(b.key)) return;
  const walls = b.side === 'north' ? [gateRoom(host, b)] : [];
  const overhead: ShanghaiPolygon[] = [{ ...host, height: top(b) - .65 }];
  if (b.side === 'north' && keys.has(courtKey) && housingKeys.every(key => keys.has(key))) {
    const garden = keys.has(gardenKey);
    bindCourt(host, terrain, walls, overhead, garden ? gardenObstacles : []);
    if (keys.has(gateKey)) bindGate(host, terrain, walls, overhead);
    if (keys.has(streetKey)) bindStreet(host, terrain, walls);
    if (garden) timber().forEach((p, i) => overhead.push(solid(host, 'post/' + i, p, archHeight)));
  }
  terrain.openArcade(host, () => false, walls, overhead);
}
