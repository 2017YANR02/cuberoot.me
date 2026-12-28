import { block, length, localFace, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { houtanCrown } from './space-shanghai-houtan-crown';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Middle of the three waterfront wings. Both southern views show pairs
// of narrow openings and a small box below the highest stair window.
// https://www.openstreetmap.org/way/865188852
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/39465919/imgs/mobile_r.jpg
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// Reveal profiles, folded edges, apron grades and planting are estimated.
// The tall glazed stair next door belongs to the separate eastern shell.
const way = 865188852;
const anchor: Point = [-3293.925, 8571.1];

export const houtanStairDetails: ShanghaiSite = {
  key: 'houtanStairDetails',
  ways: [],
  requires: [way],
  build(lots, material, _font, roads) {
    const { g, group, outline, finish } = block('Houtan middle wing', anchor, lots, material);
    const ring = outline(way);
    const [a, b, c] = ring;
    if (ring.length !== 4 || Math.abs(length(b, c) - 14.303) > .05 || Math.abs(length(a, b) - 47.71) > .05)
      throw new Error('Recheck the Houtan south stair and the two alleys');
    const angle = Math.atan2(b[1] - c[1], b[0] - c[0]), at = localFace(0, 0, angle);
    const end = 23.608, half = 6.943, grade = -.063, rise = 3.391;
    const south: Face = (x, y, d = 0) => at(x, y, end + d);
    const paving = new Members(g, exteriorFinish(finish('Pale paving', 0xa6a49d, .024, .798, .041), 'terrace'));
    const plaster = new Members(g, finish('Window piers', 0xe7e1d7, .045, .746, .068));
    const zinc = new Members(g, finish('Dull zinc', 0x929d9c, .44, .413, .062));
    const dark = new Members(g, finish('Frame shadow', 0x364145, .214, .677, .027));
    const grass = new Members(g, bedding(finish('South turf', 0x69874e, .014, .904, .031)));
    const sprays = new Members(g, plantMaterial(finish('South crowns', 0xb2d295, .011, .892, .02)));

    // bankAC10 already has a door, two steps and a single light under
    // the hood. Wrap the existing tread edges, without covering the light.
    const entry = 1.229, top = .4515, toe = .8845;
    for (let i = 0; i < 2; i++) {
      const y = grade - .006 - .139 * i, d = i ? toe : top, side = 1.54 + .09 * i;
      fold(zinc, south, entry - side, entry + side, [[y - .04, d - .016],
        [y - .04, d + .007], [y + .006, d + .007], [y + .006, d - .058], [y - .012, d - .058]]);
    }
    fold(zinc, south, entry - 1.661, entry + 1.661, [[2.798, 1.156],
      [2.798, 1.221], [3.018, 1.221], [3.031, 1.123], [2.976, 1.123]]);
    for (const sign of [-1, 1]) {
      solid(zinc, south, [entry + sign * 1.657, 2.895, .577], [.038, .245, 1.276]);
      solid(dark, south, [entry + sign * 1.073, 1.327, -.016], [.091, 2.782, .142]);
    }
    solid(dark, south, [entry, 2.687, -.021], [2.219, .114, .155]);

    // Retain each original recessed pair of panes, blinds and lamp.
    // Pull the narrow plaster mullions forward from the dark frame.
    for (let i = 0; i < 5; i++) {
      const base = grade + i * rise;
      for (const [x, sill, h] of [[-5.127, 1.039, 1.508], [-2.094, 1.039, 1.508], [4.481, 1.859, 1.278]])
        solid(plaster, south, [x, base + sill + h / 2, -.056], [.214, h + .031, .198]);
    }
    const cabinet = 4.481, boxY = grade + 4 * rise + 1.288;
    solid(plaster, south, [cabinet, boxY, .241], [1.073, .681, .425]);
    solid(dark, south, [cabinet - .079, boxY, .455], [.752, .508, .041]);
    for (let i = -3; i <= 3; i++)
      zinc.strut(south(cabinet - .479, boxY + .071 * i, .483), south(cabinet + .314, boxY + .071 * i, .483), .026);
    for (const s of [-1, 1])
      solid(zinc, south, [cabinet + s * .366, boxY - .342, .195], [.059, .082, .481]);

    // Carry the short returns around the hip roof, with two downpipes
    // outside the window pairs. The shoes end below the first sill.
    const hip = 15.045, eave = 17.285;
    fold(zinc, south, -half - .198, half + .198, [[eave + .156, .033], [eave + .135, .254],
      [eave + .249, .254], [eave + .259, .202], [eave + .199, .202]]);
    for (const s of [-1, 1]) {
      const side: Face = (u, y, d = 0) => at(s * (half + d), y, -s * u);
      const a = s * (end + .107), b = s * (hip - .154);
      fold(zinc, side, Math.min(a, b), Math.max(a, b), [[eave + .118, .049],
        [eave + .118, .183], [eave + .233, .183], [eave + .239, .114]]);
      const x = s * 6.536;
      zinc.chain([south(x, 17.462, .192), south(x, 17.207, .192),
        south(x, .113, .192), south(x, -.121, .381)], .103, 6);
      for (let k = 0; k < 5; k++)
        solid(dark, south, [x, .784 + k * rise, .119], [.13, .077, .268]);
      solid(dark, south, [x, -.306, .503], [.284, .051, .383]);
      for (const j of [-1, 0, 1])
        zinc.strut(south(x + .067 * j, -.277, .319), south(x + .067 * j, -.277, .674), .026);
    }

    // The rear strip ends exactly at the south edge of way 700036319.
    // Its west corner shares the grade of the adjacent colonnade alley.
    const right = half + .0445, left = -6.9902;
    const road = roads.find(r => r.id === 700036319);
    if (road) {
      const local = ([x, z]: Point): Point => [
        (x - anchor[0]) * Math.cos(angle) + (z - anchor[1]) * Math.sin(angle),
        (z - anchor[1]) * Math.cos(angle) - (x - anchor[0]) * Math.sin(angle),
      ];
      const [x, z] = local(road.points[0]), [u, v] = local(road.points[1]);
      const slope = (v - z) / (u - x);
      const edge = (t: number) => z + slope * (t - x) + road.width / 2 * Math.hypot(1, slope);
      const north = -end - .0545;
      if (!(edge(left) > -25 && edge(right) < -24))
        throw new Error('Recheck the Houtan stair block service road');
      paving.quad(at(left, .01, edge(left)), at(left, -.01657, north),
        at(right, -.01657, north), at(right, .01, edge(right)), left, edge(left), right, north);
    }

    // Notch the pavement around the actual tread widths. The first ramp
    // meets the lower riser and the last one falls back to the old ground.
    const west = -9.638, wall = .0545, front = 2.565, limit = 6.447;
    const sill = -.309, level = -.224, low = -.327;
    function mat(m: Members, l: number, r: number, back: number, far: number, y: number, h: number) {
      m.quad(south(l, y, back), south(l, h, far), south(r, h, far), south(r, y, back), l, back, r, far);
    }
    const alley = (u: number) => 22.6349 - .003595 * (u + 6.9903) - end;
    paving.quad(south(west, -.324, alley(west)), south(west, sill, wall),
      south(left, sill, wall), south(left, -.324, alley(left)), west, alley(west), left, wall);
    const backStep = .4255;
    mat(paving, west, entry - 1.574, wall, backStep, sill, sill);
    mat(paving, entry + 1.574, right, wall, backStep, sill, sill);
    mat(paving, west, entry - 1.664, backStep, toe, sill, sill);
    mat(paving, entry + 1.664, right, backStep, toe, sill, sill);
    mat(paving, west, right, toe, front, sill, level);
    mat(paving, west, -6.82, front, limit, level, low);
    mat(grass, -6.82, -.843, front, limit, level, low);
    mat(paving, -.843, 3.331, front, limit, level, low);
    mat(grass, 3.331, right, front, limit, level, low);
    const edge = (x: number, d: number, y: number) => south(x, y, d);
    function skirt(a: Vec3, b: Vec3) {
      paving.quad(a, [a[0], -.441, a[2]], [b[0], -.441, b[2]], b);
    }
    skirt(edge(west, alley(west), -.324), edge(west, wall, sill));
    skirt(edge(west, wall, sill), edge(west, toe, sill));
    skirt(edge(west, toe, sill), edge(west, front, level));
    skirt(edge(west, front, level), edge(west, limit, low));
    skirt(edge(west, limit, low), edge(right, limit, low));
    for (const [x, d, h, radius, seed] of [[-4.543, 4.71, 5.307, 1.922, 5], [5.228, 4.652, 7.081, 2.08, 6]]) {
      const y = level + (low - level) * (d - front) / (limit - front);
      houtanCrown(dark, sprays, south, [x, y - .027, d], h, radius, seed);
    }
    for (const m of [paving, plaster, zinc, dark, grass, sprays]) m.flush();
    return group();
  },
};
