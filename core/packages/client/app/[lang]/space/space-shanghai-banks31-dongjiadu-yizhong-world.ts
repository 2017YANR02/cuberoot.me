import { bayObstacle, bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { bindLanes } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import {
  bollardDepth, bollards, circuit, entranceTreads, entryKey, gate, gatePiers, oval,
  planeTrees, plaque, plaqueWidth, podium, poleFoot, poleHeight, radius, rails, ramp, schoolPaths, slopeRise,
} from './space-shanghai-banks31-dongjiadu-yizhong-field-plan';
import {
  area, courtyard, crest, grade, groundsKey, levels, linksKey, lintel, lowCourt, northWay, onAxis,
  primaryKey, seat, seating, southPlan, southWay, type OutdoorStair,
} from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

function steps(terrain: ShanghaiTerrain, overhead: ShanghaiPolygon[], stair: OutdoorStair, name: string) {
  for (const [i, step] of stair.treads.entries()) {
    terrain.addPaving(step.plan, () => step.height - .65);
    overhead.push(bayObstacle('primary/' + name + '/' + i, step.plan, step.height));
  }
}

export function bindPrimary(terrain: ShanghaiTerrain, polygons: readonly ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(primaryKey)) return;
  const north = polygons.find(p => p.id === 'way/' + northWay);
  const south = polygons.find(p => p.id === 'way/' + southWay);
  if (!north || !south) return;
  const { rear, covered, entrance, stairs, piers } = southPlan(south.points);
  const upper = [bayObstacle('primary/classes', south.points, crest, lintel)];
  const supports = [bayObstacle('primary/foyer', rear, lintel)];
  piers.forEach((p, i) => supports.push(bayObstacle('primary/pier/' + i, p, lintel)));
  terrain.addPaving(covered, () => grade - .65);
  steps(terrain, upper, stairs, 'south');
  terrain.openArcade(south, (x, z) => onAxis(entrance, [x, z]) > 0, supports, upper);
  const walls: ShanghaiPolygon[] = [];
  const overhead = [bayObstacle('primary/north', north.points, crest)];
  if (keys.has(linksKey)) {
    const { footprint, inside, main, westPath, posts, room, steps: entry } = courtyard(north.points, south.points);
    const wall = (name: string, u: number, v: number) =>
      bayObstacle('primary/' + name, area(footprint, u, 0, v, 1), levels[3] + 1.146, lintel);
    overhead.push(wall('west', 0, .226), wall('east', .776, 1),
      bayObstacle('primary/theatre', inside, lowCourt, lintel));
    walls.push(bayObstacle('primary/hall', room, lintel));
    for (let j = 0; j < seating.rows; j++) {
      const { points, height } = seat(inside, j);
      overhead.push(bayObstacle('primary/bench/' + j, points, height, lowCourt));
    }
    posts.forEach((p, i) => walls.push(bayObstacle('primary/post/' + i, p, lintel)));
    terrain.addPaving(westPath, () => grade - .65);
    terrain.addPaving(main, () => grade - .65);
    steps(terrain, overhead, entry, 'east');
  }
  if (keys.has(groundsKey)) {
    bindLanes(terrain, schoolPaths);
    terrain.addPaving(circuit(radius), () => oval.h - .65);
    rails.forEach((r, i) => walls.push(bayObstacle('primary/fence/' + i, bayRect(r), r.h)));
    planeTrees.forEach(([x, z, h], i) => {
      const r = h * .0238;
      const p: [number, number][] = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
      walls.push(bayObstacle('primary/tree/' + i, p, h * .441));
    });
    for (const s of [-1, 1]) walls.push(bayObstacle('primary/planter/' + s,
      bayRect(gate, s * 8.512, 1.135, 1.51, 1.51), .665));
  }
  if (keys.has(entryKey)) {
    steps(terrain, overhead, entranceTreads, 'gate');
    terrain.addPaving(ramp, (x, z) => slopeRise(onAxis(gate, [x, z])) - .65);
    walls.push(bayObstacle('primary/inscription', bayRect(gate, plaque, 0, plaqueWidth, .563), gate.h),
      bayObstacle('primary/podium', bayRect(podium, 0, 0, podium.w + 1.871), podium.h),
      bayObstacle('primary/pole', bayRect(podium, 0, 0, .186, .182), poleHeight + poleFoot));
    gatePiers.forEach((x, i) => {
      walls.push(bayObstacle('primary/pier/gate/' + i, bayRect(gate, x, 0, .532, .576), gate.h),
        bayObstacle('primary/edge/gate/' + i, bayRect(gate, x, -.878, .379, 5.451), .549));
    });
    bollards.forEach((x, i) => walls.push(bayObstacle('primary/bollard/' + i,
      bayRect(gate, x, bollardDepth, .158, .158), .915)));
  }
  terrain.openArcade(north, () => false, walls, overhead);
}
