import { heritageFinish } from './space-bund-heritage-finish';
import {
  block, counterclockwise, front, length, localFace, offsetPoint, planPoint, scaled,
  type Face, type Plan,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The city pavement can drop from the building datum (-.65) to bare land
// (-1.002). Follow the built soffits of B01, B02, B05, L04 and L09, including
// their recessed floors and detached column shoes. Never close an entire
// lot under a set-back lobby. All measurements are from the sibling meshes.
const north = 612410364, middle = 612410365, office = 1004817060;
const yuezhou = 611106093, guohua = 1330539160;

export const bankU11: ShanghaiSite = {
  key: 'bankU11', ways: [], requires: [north, middle, office, yuezhou, guohua],
  build(lots, material) {
    const { g, outline, finish, group } = block('North Bund recessed foundations', [-440, -350], lots, material);
    const anchor = (x: number,z: number): [number, number] =>
      [x-g.group.position.x, z-g.group.position.z];
    const stone = heritageFinish(finish('bush hammered granite', 0x797a71, .06, .873, .046), 'granite');
    const fired = heritageFinish(finish('terracotta facing', 0x916956, .045, .801, .053), 'brick');
    function support(points: Plan, underside = 0, m = stone) {
      // Keep the outer arris 15 mm inside each edge, including re-entrant
      // corners. Bed below rough ground and key into the floor above.
      const p = counterclockwise(points), loop = [p[p.length - 1], ...p, p[0]];
      const inset = p.map((_, i) => offsetPoint(loop, i + 1, .015));
      g.extrude({ points: inset }, -.419, .429 + underside, m);
    }
    function sill(f: Face, x: number, w: number, rear: number, nose: number, y = 0) {
      support([[x - w/2, rear], [x + w/2, rear], [x + w/2, nose], [x - w/2, nose]]
        .map(([u, d]) => planPoint(f, u, d)), y);
    }

    const [nw, sw, se, ne] = outline(north), row = front(se, sw), w = length(sw, se);
    support(scaled([nw, planPoint(row, -w/2, -1.14), planPoint(row, w/2, -1.14), ne],
      1.001, anchor(-344,-119)), -.13, fired);
    const porches = front(nw, ne);
    for (let i = -2; i <= 2; i++) {
      const x = i * length(nw, ne) / 6;
      sill(porches, x, 4.302, -.082, .614, -.11);
      sill(porches, x, 3.983, .545, 1.6955, -.079);
    }

    const p = outline(middle), span = length(p[1], p[2]);
    support(p, 0, fired);
    const bearing = Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]);
    const entry = localFace(...anchor(-316.1,-50.9), bearing), back = -length(p[0], p[1])/2 + .16;
    for (const x of [-span/4, 0, span/4]) {
      sill(entry, x, 3.592, back - 1.5515, back + .0935, .1585);
      sill(entry, x, 3.853, back - 1.9325, back - 1.4535);
    }

    const centre = outline(office), court = front(centre[1], centre[0]);
    support(centre);
    support([[-23.28, -.016], [23.3, -.016], [23.241, 25.56], [14.6, 25.56],
      [-9.95, 14.37], [-20.63, 8.19], [-23.28, 4.06]].map(([u,d]) => planPoint(court, u, d)));

    const r = outline(yuezhou), chain = [r[15], ...r, r[0]];
    support(r.map((v,i) => i >= 2 && i <= 5 ? offsetPoint(chain, i+1, -.058) : v), 0, fired);
    for (const i of [13,15]) sill(front(r[(i+1)%16], r[i]), 0, 4.964, -.074, 1.516);

    // The two boomerang piers touch down outside the pentagonal lobby.
    const tower = outline(guohua), loop = [tower[4], ...tower, tower[0]];
    const lobby = scaled(tower, .796, anchor(-543,-360)), doors = front(lobby[4], lobby[0]);
    support(lobby);
    for (const i of [0,3]) {
      const [x,z] = offsetPoint(loop, i+1, 2.848);
      sill(localFace(x,z,0), 0, 1.976, -.967, .967);
    }
    for (const s of [-1,1]) {
      sill(doors, s * 5.43, .318, -.0435, 1.7255);
      for (const x of [1.466,3.916]) sill(doors, s*x, 2.384, .0615, .2285);
    }
    return group();
  },
};
