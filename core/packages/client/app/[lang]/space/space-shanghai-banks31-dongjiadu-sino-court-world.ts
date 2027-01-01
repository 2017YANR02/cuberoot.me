import { atSurvey, bayObstacle, bayRect, spanFrame } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  archKey, basinR, columns, courtKey, disk, fan, gardenKey, gateTowers, lamps, mirror,
  northArch, pavilion, play, playKey, porchLights, rails, rim, roundel, screen, seat, shade,
  shadePiers, southArch, spot, statue, walkKey, waterKey,
} from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { avenue, seating, trees, upperGrove } from './space-shanghai-banks31-dongjiadu-sino-grove-plan';
import { ground } from './space-shanghai-banks31-dongjiadu-sino-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export function bindCourt(terrain: ShanghaiTerrain, active: ReadonlySet<string>,
  walls: ShanghaiPolygon[], roofs: ShanghaiPolygon[]) {
  const id = 'sino/park/';
  const add = (name: string, plan: Plan, top: number) =>
    walls.push(bayObstacle(id + name, plan, top));
  const post = (name: string, [x, z]: Point, w: number, h: number) =>
    add(name, bayRect(spot(x, z, 0, w, w, h)), h);

  if (active.has(courtKey)) {
    terrain.addPaving(rim, () => ground - .65);
    for (const [i, p] of lamps.entries()) post('pole/' + i, p, .391, 4.621);
  }
  if (active.has(archKey)) {
    for (const [i, b] of [northArch, southArch].entries()) {
      const inside = gateTowers(b) - .239;
      const right = b.w / 2, outside = right - inside;
      for (const s of [-1, 1]) add('arch/' + i + '/' + s,
        bayRect(b, s * (inside + outside / 2), 0, outside, b.d + .57), b.h);
      roofs.push(bayObstacle(id + 'lintel/' + i, bayRect(b), b.h + .198, b.h - 1.551));
    }
    add('screen', bayRect(screen, 0, .361, screen.w + .394, screen.d), screen.h);
    const bowl = { ...screen, centre: atSurvey(screen, 0, 1.349) };
    add('pot', disk(bowl, 2.539), 1.341);
  }
  if (active.has(waterKey)) {
    add('moon', fan(), .764);
    add('roundel', disk(roundel, basinR), .764);
    add('mirror', bayRect(mirror), .764);
    add('island', disk(statue, statue.w / 2), statue.h);
    for (const [i, p] of porchLights.entries()) post('low/' + i, p, .861, 1.434);
    for (const [i, p] of columns.entries()) post('column/' + i, p, .956, 4.836);
    for (const s of [-1, 1]) add('grille/' + s, bayRect(pavilion, s * (pavilion.w / 2 - .437), 0,
      .155, pavilion.d - 1.467), 4.478);
    roofs.push(bayObstacle(id + 'pavilion', bayRect(pavilion), pavilion.h, 3.726));
    terrain.addPaving(bayRect(pavilion), () => .177 - .65);
  }
  if (active.has(playKey)) {
    for (const [i, line] of rails.entries()) {
      for (let j = 1; j < line.length; j++)
        add('wall/' + i + '/' + j, bayRect(spanFrame(line[j - 1], line[j], .358, 2.361)), 2.361);
    }
    terrain.addPaving(bayRect(shade), () => .231 - .65);
    roofs.push(bayObstacle(id + 'shade', bayRect(shade), shade.h, 3.191));
    for (const [i, p] of shadePiers.entries()) post('shade/' + i, p, .434, 3.518);
    for (const s of [-1, 1]) post('stool/' + s, atSurvey(play, -12.09, s * 3.166), .814, .659);
    add('pergola', bayRect(seat), seat.h);
  }
  const planted = (z: number) => active.has(upperGrove(z) ? gardenKey : walkKey);
  if (!active.has(gardenKey) && !active.has(walkKey)) return;
  for (const [i, [x, z]] of trees.entries()) {
    if (planted(z)) post('stem/' + i, [x, z], .456, 4.345);
  }
  for (const [i, [x, z, , angle]] of avenue.entries()) {
    if (planted(z)) add('bed/' + i, bayRect(spot(x, z, angle, 2.952, 1.714, 1.117)), 1.117);
  }
  for (const [i, b] of seating.entries()) {
    if (planted(b.centre[1])) add('seat/' + i, bayRect(b), b.h);
  }
}
