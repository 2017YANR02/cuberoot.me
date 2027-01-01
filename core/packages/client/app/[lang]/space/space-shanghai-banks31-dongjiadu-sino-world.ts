import { bayObstacle, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { courtKeys, courtWay } from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { bindCourt } from './space-shanghai-banks31-dongjiadu-sino-court-world';
import { lotusKey, lotusWay, playKey } from './space-shanghai-banks31-dongjiadu-sino-lotus-plan';
import { bindLotus } from './space-shanghai-banks31-dongjiadu-sino-lotus-world';
import {
  cap, entrance, entryDepth, entryWidth, ground, mansions, northKey, northWay, soffit, southKey, southWay,
  threshold, type Mansion,
} from './space-shanghai-banks31-dongjiadu-sino-plan';
import {
  avenue, blockWest, canopy, directory, endRail, entranceDepth, fountain, fountainRadius, groveNorth,
  escalator, handrail, lamps, lowerRoof, mallRoof, metroLevel, metroPlan, metroRamp, platform, promenadeKey,
  rampBottom, rampEnd,
  rampLevel, rampPlan, rampStart, rampTop, retailBays, rise, shopBase, southBays, station, stationDepth,
  stationCanopy, stationRoof, stationWidth, terrace, terraceSteps, towerRoof, upperPlan,
} from './space-shanghai-banks31-dongjiadu-sino-plaza-plan';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

const homes = new Map(mansions.map(t => ['way/' + t.way, t] as const));
const north = 'way/' + northWay, south = 'way/' + southWay;
const keys = [northKey, southKey, promenadeKey, lotusKey, playKey, ...courtKeys, ...mansions.map(t => t.key)];
export const hasSino = (active: ReadonlySet<string>) => keys.some(key => active.has(key));

function mansion(terrain: ShanghaiTerrain, host: ShanghaiPolygon, t: Mansion, active: ReadonlySet<string>) {
  const id = 'sino/' + t.way;
  const walls: ShanghaiPolygon[] = [], roofs: ShanghaiPolygon[] = [];
  if (t.way === lotusWay) bindLotus(terrain, active, walls, roofs);
  if (t.way === courtWay) bindCourt(terrain, active, walls, roofs);
  if (!active.has(t.key)) {
    if (walls.length) terrain.openArcade(host, () => false, walls, [...roofs, host]);
    return;
  }
  roofs.push(bayObstacle(id, host.points, cap(t)));
  for (const [i, b] of entrance(host.points, t).entries()) {
    const entry = bayRect(b, 0, entryDepth / 2, entryWidth, entryDepth);
    terrain.addPaving(entry, () => threshold - .65);
    roofs.push(bayObstacle(id + '/roof/' + i, bayRect(b, 0, entryDepth / 2, entryWidth + .966,
      entryDepth + .398), soffit + .786, soffit - .106));
    for (const s of [-1, 1]) {
      const x = s * (entryWidth / 2 - .304);
      walls.push(bayObstacle(id + '/post/' + i + '/' + s, bayRect(b, x, entryDepth - .484,
        .549, .579), soffit));
    }
  }
  terrain.openArcade(host, () => false, walls, roofs);
}

function shutters(host: ShanghaiPolygon, back: boolean, roofs: ShanghaiPolygon[]) {
  const p = ring(host.points);
  for (let i = 0; i < p.length; i++) {
    const b = spanFrame(p[(i + 1) % p.length], p[i], 0, 0);
    const n = retailBays(b.w, back);
    const edge = (j: number) => ((!back && i === 1 ? southBays[j] : j / n) - .5) * b.w;
    for (let j = 0; j < n; j++) {
      const main = j === Math.floor(n / 2) || (!back && i === 1 && j === 3);
      if (!main && ((i !== 2 && (back || i !== 1)) || j % 2)) continue;
      const d = main ? entranceDepth : canopy, x = (edge(j) + edge(j + 1)) / 2;
      const cover = bayRect(b, x, d / 2, edge(j + 1) - edge(j), d + .117);
      const y = !back && i === 1 && j === 3 ? stationCanopy : shopBase + .537;
      roofs.push(bayObstacle(host.id + '/awning/' + i + '/' + j, cover, y + .376, y - .368));
    }
  }
}

function paving(terrain: ShanghaiTerrain, walls: ShanghaiPolygon[], entrance?: Survey) {
  terrain.addPaving(blockWest, () => ground - .65);
  for (let i = 1; i <= terraceSteps; i++) {
    const y = ground + i * rise;
    terrain.addPaving(terrace(i), entrance ? (x, z) => Math.min(y, platform(entrance, x, z)) - .65 : () => y - .65);
  }
  terrain.addPaving(rampPlan, x => rampLevel(x) - .65);
  terrain.addPaving(metroPlan, (_x, z) => metroLevel(z) - .65);
  const obstacle = (name: string, points: Plan, h: number) => walls.push(bayObstacle('sino/plaza/' + name, points, h));
  obstacle('map', bayRect(directory), directory.h);
  const pool = Array.from({ length: 28 }, (_, i): Point => {
    const a = Math.PI * i / 14;
    return [fountain[0] + fountainRadius * Math.cos(a), fountain[1] + fountainRadius * Math.sin(a)];
  });
  obstacle('fountain', pool, 1.971);
  for (const s of [-1, 1]) {
    const z = s === 1 ? rampTop - .157 : rampBottom + .157;
    obstacle('ramp/' + s, bayRect(spanFrame([rampStart, z], [rampEnd, z], .086, 1.88)), 1.88);
    const x = metroRamp.x + s * (metroRamp.w / 2 - .119);
    obstacle('metro/' + s, bayRect(spanFrame([x, metroRamp.high], [x, metroRamp.low], .08, 1.863)), 1.863);
  }
  for (const [i, centre] of avenue.entries()) {
    const d = i === 0 || i === 9 || i === 10 ? 3.222 : 4.122;
    obstacle('tree/' + i, bayRect({ centre, w: 1.742, d, h: 1, angle: i > 15 ? .163 : -.006 }), 1.183);
  }
  for (const [i, centre] of [...lamps, ...groveNorth].entries()) {
    const w = i < lamps.length ? .221 : .478;
    obstacle('stem/' + i, bayRect({ centre, w, d: w, h: 4.1, angle: 0 }), 4.1);
  }
}

export function bindSino(terrain: ShanghaiTerrain, host: ShanghaiPolygon, active: ReadonlySet<string>) {
  const house = homes.get(host.id);
  if (house) {
    mansion(terrain, host, house, active);
    return;
  }
  const street = active.has(promenadeKey);
  const back = host.id === north;
  if (!back && host.id !== south) return;
  const building = active.has(back ? northKey : southKey);
  if (!building && (back || !street)) return;
  const walls: ShanghaiPolygon[] = [], roofs: ShanghaiPolygon[] = [];
  const opening = !back && building ? station(host.points) : undefined;
  if (!back && street) paving(terrain, walls, opening?.b);
  if (building) shutters(host, back, roofs);
  if (back) {
    roofs.push(bayObstacle('sino/club', host.points, lowerRoof + 1.139));
    roofs.push(bayObstacle('sino/apartments', upperPlan, towerRoof + 3.27, lowerRoof - .192));
  } else if (opening) {
    const { b, shape } = opening;
    walls.push(bayObstacle('sino/basement', shape, stationRoof));
    const floor = bayRect(b, 0, -stationDepth / 2, stationWidth, stationDepth);
    terrain.addPaving(floor, (x, z) => platform(b, x, z) - .65);
    const d = stationDepth - endRail, z = -(endRail + stationDepth) / 2, r = stationWidth / 2;
    walls.push(bayObstacle('sino/rail', bayRect(b, handrail, z, .139, d), 2.044));
    walls.push(bayObstacle('sino/wallrail', bayRect(b, .114 - r, z, .228, d), 2.044));
    walls.push(bayObstacle('sino/escalator', bayRect(b, (escalator + r) / 2, z, r - escalator, d), 2.044));
    roofs.push(bayObstacle('sino/mall', host.points, mallRoof + 2.417, stationRoof));
  } else roofs.push(host);
  terrain.openArcade(host, () => !back && building, walls, roofs);
}
