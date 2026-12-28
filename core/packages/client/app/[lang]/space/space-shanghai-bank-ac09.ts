import type { Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, length, localFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Westernmost of three parallel buildings. The shaded open ground floor,
// two projecting glass corners and the set-back middle terrace are visible
// from the river in Atelier Z's photograph of the Houtan waterfront.
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// Southern aspect in Far East Horizon's panorama:
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/39465919/imgs/mobile_r.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214317/439039
// OSM way 865188851 and World Imagery constrain the shell. Window divisions,
// floor heights, mechanical plant, unseen east face and lights are estimates.
const way = 865188851;
const ends = [-1, 1] as const;

export const bankAC09: ShanghaiSite = {
  key: 'bankAC09', ways: [way],
  build(lots, material) {
    const points = lots.get('way/' + way)!.points;
    const a = points.reduce((p, q) => p[1] < q[1] ? p : q);
    const b = points.reduce((p, q) => p[0] > q[0] ? p : q);
    const c = points.reduce((p, q) => p[1] > q[1] ? p : q);
    const bearing = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const { g, finish, group } = block('Houtan river arcade', between(a, c, .5), lots, material);
    g.group.position.y = -1;
    const plaster = new Members(g, exteriorFinish(finish('Ivory render', 0xe9e5d9, .014, .81, .079), 'dash'));
    const stone = new Members(g, finish('Plinth stone', 0x817f78, .034, .78, .031));
    const roof = new Members(g, exteriorFinish(finish('Weathered clay', 0xa95440, .03, .73, .054), 'tile'));
    const rail = new Members(g, finish('Aluminium trim', 0xbec4c1, .43, .45, .045));
    const dark = new Members(g, finish('Glazing bars', 0x273946, .38, .44, .024));
    const glass = new Members(g, heritageFinish(finish('Casements', 0x577383, .23, .26, .061), 'window'));
    const blue = new Members(g, heritageFinish(finish('Blue corner glass', 0x23516d, .41, .16, .185), 'window'));
    const glow = new Members(g, heritageFinish(finish('Lit curtains', 0x96856d, .09, .32, .58), 'window'));
    const lamp = new Members(g, finish('Arcade lamps', 0xffdead, .061, .37, 1.032));
    const L = length(a, b) / 2 - .417, D = length(b, c) / 2 - .466;
    const box = (m: Members, w: number, h: number, d: number, x: number, y: number, z: number) =>
      g.box([w, h, d], [x, y, z], m.material);
    const bar = (m: Members, f: Face, w: number, h: number, d: number, x: number, y: number, z: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    const sheet = (m: Members, f: Face, l: number, r: number, low: number, high: number, z: number) =>
      m.quad(f(r, low, z), f(r, high, z), f(l, high, z), f(l, low, z));
    const light = (n: number) => (n * 67 + 41 * n * n + 8) % 103 < 26 ? glow : glass;
    function sash(f: Face, x: number, y: number, w: number, h: number, shade: Members, count = 3) {
      const l = x - w / 2, r = x + w / 2, lo = y - h / 2, hi = y + h / 2;
      const ring = (b: number, depth: number) => [
        f(l - b, lo - b, depth), f(r + b, lo - b, depth),
        f(r + b, hi + b, depth), f(l - b, hi + b, depth),
      ];
      const back = ring(.092, -.037), edge = ring(.079, .158);
      const lip = ring(.008, .158), seat = ring(0, .024);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        plaster.quad(back[i], back[j], edge[j], edge[i]);
        rail.quad(edge[i], edge[j], lip[j], lip[i]);
        dark.quad(lip[i], lip[j], seat[j], seat[i]);
      }
      for (let k = 0; k < count; k++) {
        const a = l + k * w / count;
        sheet(shade, f, a, a + w / count, lo, hi, .024);
        if (k) bar(rail, f, .053, h + .032, .093, a, y, .063);
      }
      bar(rail, f, w + .039, .054, .087, x, hi - .34, .057);
      bar(stone, f, w + .251, .078, .228, x, lo - .089, .096);
    }

    // The river walk looks through a tall colonnade to the recessed lobby.
    const deck = 5.83, top = 12.71, reach = D - 3.94;
    box(stone, 2 * L + .42, .323, 2 * D + .36, 0, .023, 0);
    box(stone, 2 * L, deck - .12, D + reach, 0, deck / 2, (reach - D) / 2);
    box(plaster, 2 * L + .206, .47, 2 * D + .187, 0, deck - .198, 0);
    box(stone, 2 * L + .318, .123, 2 * D + .294, 0, deck - .371, 0);
    const lobby = localFace(0, reach, 0);
    const pitch = (L - .519) / 3;
    for (let k = -3; k <= 3; k++) {
      const x = k * pitch;
      g.beam([x, .096, D - .545], [x, deck - .25, D - .545], .637, plaster.material, .637, true);
      box(stone, .83, .32, .847, x, .306, D - .545);
      box(plaster, .867, .218, .87, x, deck - .493, D - .545);
      if (k === 3) continue;
      const mid = x + pitch / 2;
      sash(lobby, mid, 2.231, pitch - .683, 3.93, k === -1 || k === 1 ? glow : blue, 4);
      if (k === -1 || k === 1) {
        const leaf = (pitch - .683) / 4;
        bar(dark, lobby, leaf * 2 + .121, .103, .169, mid, 2.886, .083);
        bar(rail, lobby, leaf * 2, .194, .118, mid, .374, .067);
        for (const s of ends) {
          const handle = mid + s * .143;
          bar(dark, lobby, .052, 1.153, .063, handle, 1.421, .186);
          for (const level of [.96, 1.893]) bar(rail, lobby, .077, .069, .188, handle, level, .103);
        }
      }
      box(dark, 1.424, .18, .346, mid, deck - .485, D - 2.19);
      box(lamp, 1.309, .057, .249, mid, deck - .583, D - 2.19);
    }

    // Two solid end bays frame an open service terrace. Its upper level
    // steps back a second time, exposing a long strip of the lower roof.
    const west = localFace(0, D, 0), east = localFace(0, -D, Math.PI);
    const recess = D - 2.713, terrace = localFace(0, recess, 0);
    const inner = 7.82;
    box(plaster, 2 * L, top - deck + .065, D + recess, 0, (top + deck) / 2, (recess - D) / 2);
    box(stone, 2 * inner + .26, .191, D - recess + .235, 0, deck + .035, (recess + D) / 2);
    for (const s of ends) {
      const mid = s * (L + inner) / 2;
      box(plaster, L - inner - .024, top - deck + .032, D - recess + .072,
        mid - s * .012, (top + deck) / 2, (recess + D) / 2 - .036);
      const end = localFace(s * L, 0, -s * Math.PI / 2);
      for (let i = 0; i < 2; i++) {
        const y = deck + 1.737 + i * 3.43;
        for (const j of ends) {
          sash(west, mid + j * 2.139, y, 2.286, 1.491, light(6 + 3 * s + j + i * 13));
          sash(end, j * 1.883, y, 2.13, 1.521, light(14 + 6 * s + 3 * j + i * 5));
        }
      }
      sash(end, 1.968 * s, 2.527, 2.232, 2.343, glass);
      box(rail, .131, top - deck + .146, .138, s * (L - .256), (deck + top) / 2, D + .051);
    }
    for (let k = 0; k < 9; k++) {
      const x = (k - 4) * L / 4.5;
      for (let i = 0; i < 2; i++) sash(east, x, deck + 1.737 + i * 3.43, 2.036, 1.564, light(k + i * 13));
      sash(east, x, 2.74, 1.916, 2.01, light(k + 31));
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * inner / 2;
      sash(terrace, x, deck + 1.711, 2.315, 2.304, light(i + 62));
      sash(terrace, x, deck + 5.138, 2.288, 1.539, light(i + 73));
    }
    // The cooler housings sit behind the parapet. A short gallery
    // projects into the north end of the upper cut-out.
    const walk = deck + 3.442;
    box(plaster, 5.478, .221, 2.419, -5.133, walk, D - 1.594);
    box(plaster, 5.387, .766, .221, -5.156, walk + .454, D - .546);
    box(rail, 5.493, .074, .263, -5.152, walk + .867, D - .546);
    box(plaster, .242, .79, 2.059, -2.579, walk + .455, D - 1.665);
    box(rail, .255, .091, 2.213, -2.579, walk + .878, D - 1.665);
    for (let i = 0; i < 2; i++) {
      const x = -6.523 + i * 2.179;
      box(stone, 1.89, .252, 1.036, x, walk + .205, D - 1.565);
      box(rail, 1.721, 1.482, .869, x, walk + 1.004, D - 1.598);
      for (let k = 0; k < 8; k++) box(dark, 1.414, .055, .053, x, walk + .602 + k * .135, D - 1.157);
    }
    box(plaster, 2 * inner + .126, 1.007, .25, 0, deck + .56, D - .133);
    box(rail, 2 * inner + .177, .084, .31, 0, deck + 1.071, D - .13);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 2.497;
      box(stone, 1.731, .274, .969, x, deck + .205, D - 1.114);
      box(rail, 1.557, .915, .803, x, deck + .773, D - 1.13);
      for (let k = 0; k < 7; k++) box(dark, 1.303, .048, .059, x, deck + .507 + k * .099, D - .719);
    }

    // Blue ribbon glazing wraps both corners, interrupted by the narrow
    // gabled central volume. Spandrels follow the transoms around the turn.
    const high = 16.048, cut = 10.891;
    function curtain(f: Face, w: number, count: number) {
      const lo = top + .106, hi = high - .063;
      for (let k = 0; k < count; k++) {
        const x = -w / 2 + w * k / count, r = x + w / count;
        sheet(blue, f, x, r, lo, lo + .663, .036);
        sheet(blue, f, x, r, lo + .663, hi - .74, .036);
        sheet(glass, f, x, r, hi - .74, hi, .036);
        if (k) bar(dark, f, .068, hi - lo + .098, .149, x, (lo + hi) / 2, .052);
      }
      for (const y of [lo, lo + .663, hi - .74, hi]) bar(dark, f, w + .071, count === 5 ? .089 : .103, .13, 0, y, .073);
    }
    for (const s of ends) {
      const x = s * (L + cut) / 2;
      box(plaster, L - cut + .297, .276, 2 * D + .249, x, top, 0);
      box(dark, L - cut, high - top - .089, 2 * D, x, (top + high + .089) / 2, 0);
      box(rail, L - cut + .311, .161, 2 * D + .321, x, high + .007, 0);
      for (const t of ends) {
        curtain(localFace(x, t * D, t > 0 ? 0 : Math.PI), L - cut, 5);
        box(dark, .137, high - top + .033, .143, s * L, (top + high) / 2, t * D);
      }
      curtain(localFace(s * L, 0, -s * Math.PI / 2), 2 * D, 6);
    }

    const ridge = 19.682, eave = 17.724, z0 = -.735, radius = D - .881;
    const attic = localFace(0, z0 + radius, 0), rear = localFace(0, z0 - radius, Math.PI);
    box(rail, 2 * cut + .087, .163, 2 * D + .112, 0, top - .032, 0);
    box(plaster, 2 * cut + .054, eave - top + .095, 2 * radius, 0, (top + eave - .095) / 2, z0);
    for (let k = -3; k <= 3; k++) {
      sash(attic, k * 2.92, top + 2.021, 2.159, 1.817, light(k + 18));
      sash(rear, k * 2.92, top + 1.921, 1.941, 1.608, light(k + 46));
    }
    box(plaster, 16.284, .22, .847, .38, top + 3.182, z0 + radius + .368);
    const span = cut + .223, slope = radius + .115;
    const peak = (s: number): Vec3 => [s * span, ridge, z0];
    const edge = (s: number, t: number): Vec3 => [s * span, eave, z0 + t * slope];
    roof.quad(edge(-1, 1), edge(1, 1), peak(1), peak(-1));
    roof.quad(edge(1, -1), edge(-1, -1), peak(-1), peak(1));
    for (const s of ends) {
      const f = localFace(s * (cut + .027), z0, -s * Math.PI / 2);
      plaster.triangle(f(-slope, eave), f(slope, eave), f(0, ridge));
      bar(dark, f, .642, 1.025, .065, 0, eave + .747, .019);
      for (let j = 0; j < 6; j++) bar(rail, f, .529, .042, .079, 0, eave + .364 + j * .139, .064);
      for (const t of ends) roof.strut(edge(s, t), peak(s), .128 + t * .006);
      box(rail, 2 * span + .015, .13, .144, 0, eave - .022, z0 + s * slope);
    }
    box(roof, 2 * span + .131, .185, .195, 0, ridge - .019, z0);
    for (const batch of [plaster, stone, roof, rail, dark, glass, blue, glow, lamp]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  },
};
