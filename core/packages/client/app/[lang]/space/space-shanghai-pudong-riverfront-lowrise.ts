import { block, front, length, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { houtanCrown } from './space-shanghai-houtan-crown';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The FEHORIZON views show a broad blue east clerestory over a low dark
// lobby, narrow paired lights on the long wall and vegetation below them.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/39465919/imgs/mobile_r.jpg
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107158/219519
// Site limits and road alignments follow OSM. Trims, paths, interior
// screening and tree sizes are estimates. bankG10 owns the whole shell.
const g10Way = 700036317;
const g10Anchor: Point = [-3301, 8520];

// Project the near edge of one of the straight road segments into the
// facade frame. This keeps the asymmetric apron flush at both corners.
function roadEdge(f: Face, road: ShanghaiRoad, i: number) {
  const [x, , z] = f(0, 0), [a, , b] = f(1, 0);
  const local = ([e, n]: Point) => {
    const dx = e - g10Anchor[0] - x, dz = n - g10Anchor[1] - z;
    return [dx * (a - x) + dz * (b - z), dz * (a - x) - dx * (b - z)];
  };
  const [u, d] = local(road.points[i]), [v, t] = local(road.points[i + 1]);
  const slope = (t - d) / (v - u);
  if (!(Math.abs(slope) < .2)) throw new Error('Recheck the Houtan long hall road alignment');
  return (at: number) => d + (at - u) * slope - road.width * .5 * Math.hypot(1, slope);
}

export const pudongG10RiverfrontLowrise: ShanghaiSite = {
  key: 'pudongG10RiverfrontLowrise',
  ways: [],
  requires: [g10Way],
  build(lots, material, _font, roads) {
    const { g, outline, finish, group } = block('Houtan long hall approaches', g10Anchor, lots, material);
    const ring = outline(g10Way);
    if (ring.length !== 7 || Math.abs(length(ring[2], ring[3]) - 32.929) > .08 ||
        Math.abs(length(ring[3], ring[4]) - 78.139) > .08 || Math.abs(ring[4][0] + 32.6) > .08)
      throw new Error('Recheck Houtan long hall outline');
    const east = front(ring[2], ring[3]), south = front(ring[3], ring[4]), west = front(ring[4], ring[5]);
    const lobby: Face = (u, y, d) => east(u + 3.2, y, d);
    const dock: Face = (u, y, d) => west(u + 2.58, y, d);
    const stone = new Members(g, exteriorFinish(finish('Apron stone', 0x97968d, .028, .72, .018), 'terrace'));
    const coping = new Members(g, finish('Anodised edges', 0xb7b9b4, .44, .33, .055));
    const steel = new Members(g, finish('Dark framing', 0x343e41, .214, .596, .035));
    const screen = new Members(g, finish('Warm lobby lining', 0xb8ac97, .025, .72, .224));
    const green = new Members(g, bedding(finish('South verge', 0x507343, .008, .91, .036)));
    const leaves = new Members(g, plantMaterial(finish('South foliage', 0xb5d598, .008, .91, .026)));

    // The last 30 mm of the landing are missing between the apron and the
    // top step. End the nose at the original rise and retain all three treads.
    const side = (m: Members, a: Vec3, b: Vec3) =>
      m.quad(a, [a[0], -.414, a[2]], [b[0], -.414, b[2]], b);
    const a = lobby(-7.28, .215, 5.7), b = lobby(-7.28, .215, 5.73);
    const c = lobby(7.28, .215, 5.73), d = lobby(7.28, .215, 5.7);
    stone.quad(a, b, c, d, -7.28, 5.7, 7.28, 5.73);
    stone.quad(b, lobby(-7.28, .06, 5.73), lobby(7.28, .06, 5.73), c, -7.28, .215, 7.28, .06);
    side(stone, a, b);
    side(stone, c, d);

    function approach(f: Face, edge: (u: number) => number, start: number, y: number, width: number, end: number) {
      const l = f(-width, y, start), r = f(width, y, start);
      const p = f(-end, .01, edge(-end)), q = f(end, .01, edge(end));
      // Map the actual corners in metres. A rectangular UV on a tapered
      // apron puts a visible kink in every joint across the diagonal.
      stone.triangle(l, p, q, -width, start, -end, edge(-end), end, edge(end));
      stone.triangle(l, q, r, -width, start, end, edge(end), width, start);
      side(stone, l, p);
      side(stone, q, r);
    }
    const lane = roads.find(r => r.id === 700036319), street = roads.find(r => r.id === 985390930);
    // Taper the lower landing to the straight section of Yaolong Road.
    // The western service platform has no steps and slopes the other way.
    if (street) approach(lobby, roadEdge(lobby, street, 2), 6.762, -.2265, 7.275, 4.51);
    if (lane) approach(dock, roadEdge(dock, lane, 1), 3.88, .211, 4.64, 5.56);

    // Separate the ten high windows with shallow blue-grey cover strips.
    // Stop just below the existing galvanised sill and above the lintel.
    for (let i = -4; i <= 4; i++)
      solid(steel, east, [i * 2.91, 10.11, .019], [.127, 5.639, .054]);
    fold(steel, east, -14.684, 14.684, [[7.097, -.009], [7.097, .131], [7.161, .131], [7.168, -.009]]);
    fold(coping, east, -14.685, 14.685, [[12.947, -.007], [12.951, .185], [13.017, .185], [13.063, -.007]]);
    // Returned metal fascias finish both low roofs without extending the
    // canopy over the south windows or covering the existing downlights.
    for (const s of [-1, 1]) {
      solid(steel, lobby, [s * 7.219, 4.168, 2.462], [.059, .243, 4.956]);
      solid(coping, dock, [s * 4.576, 4.619, 1.816], [.044, .254, 3.773]);
      solid(steel, lobby, [s * 6.05, .356, 4.49], [.243, .299, .243]);
    }
    fold(coping, lobby, -7.231, 7.231, [[4.073, 4.938], [4.076, 4.996], [4.29, 4.996], [4.31, 4.838]]);
    fold(steel, dock, -4.586, 4.586, [[4.49, 3.565], [4.49, 3.715], [4.747, 3.715], [4.746, 3.534]]);

    // The original handles straddle the middle of the nine glass bays.
    // Double doors and a transom occupy only the central three bays.
    const pitch = 12.8 / 9;
    // At both jambs the original render and reveal share one plane.
    // An inset liner and the threshold cover the coincident inner faces.
    solid(stone, lobby, [0, .221, 2.846], [12.776, .034, 1.902]);
    for (const s of [-1, 1]) solid(coping, lobby, [s * 6.4, 2.11, 2.824], [.109, 3.806, 1.867]);
    solid(steel, lobby, [0, 1.433, 3.581], [.049, 2.418, .092]);
    solid(steel, lobby, [0, 2.624, 3.595], [3 * pitch, .107, .084]);
    for (let i = -4; i <= 4; i++) {
      const u = pitch * i;
      if (Math.abs(i) < 2) continue;
      const depth = Math.abs(i) === 3 ? 2.406 : 2.094;
      const low = Math.abs(i) === 4 ? .32 : Math.abs(i) === 3 ? .714 : i > 0 ? 1.528 : 1.173;
      solid(screen, lobby, [u, (3.753 + low) / 2, depth], [pitch - .057, 3.753 - low, .071]);
      solid(steel, lobby, [u, low + .03, depth + .058], [pitch - .052, .072, .092]);
    }
    solid(screen, lobby, [0, 1.559, 1.995], [1.871, 2.602, .101]);
    fold(screen, lobby, -2.13, 2.13, [[3.12, 1.924], [3.13, 2.331], [3.45, 2.382], [3.461, 1.982]]);
    for (const s of [-1, 1]) {
      const u = s * pitch * 1.5;
      solid(coping, lobby, [u, 1.456, 3.612], [.087, 2.49, .058]);
      solid(screen, lobby, [u, 2.127, 2.316], [.097, 3.815, .822]);
    }

    if (lane) {
      // bankG10 already includes a maintenance walk and five grated drains.
      // Begin beyond its kerb. Leave openings to the lane at either end.
      const verge = roadEdge(south, lane, 0);
      for (const [l, r, mat] of [
        [-38.97, -34.22, stone], [-34.22, -5.82, green], [-5.82, -3.7, stone],
        [-3.7, 32.86, green], [32.86, 38.97, stone],
      ] as const) {
        const p = south(l, -.0095, 1.5455), q = south(r, -.0095, 1.5455);
        const L = south(l, .01, verge(l)), R = south(r, .01, verge(r));
        mat.triangle(p, L, R, l, 1.5455, l, verge(l), r, verge(r));
        mat.triangle(p, R, q, l, 1.5455, r, verge(r), r, 1.5455);
        if (l < -38) side(mat, p, L);
        if (r > 38) side(mat, R, q);
      }
      // A few spreading crowns behind the service lane. Keep the narrow
      // walk open below them, and tie the sprays to the branch tips.
      for (const [i, [u, v, h, r]] of [
        [-29.9, 2.84, 5.94, 2.21], [-21.3, 3.16, 6.84, 2.51], [-14.5, 2.87, 5.38, 1.83],
        [-9.2, 3.14, 6.21, 2.35], [1.49, 3.28, 5.89, 2.24], [10.65, 3.11, 7.02, 2.53],
        [19.36, 3.52, 6.36, 2.33], [27.61, 3.27, 6.77, 2.71],
      ].entries()) {
        houtanCrown(steel, leaves, south, [u, -.026, v], h, r, i, verge);
      }
    }
    for (const m of [stone, coping, steel, screen, green, leaves]) m.flush();
    return group();
  },
};
