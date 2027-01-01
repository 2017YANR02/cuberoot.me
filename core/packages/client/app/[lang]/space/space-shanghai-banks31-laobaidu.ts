import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { laobaiduBaifuda } from './space-shanghai-banks31-laobaidu-baifuda';
import { laobaiduWeifangCare } from './space-shanghai-banks31-laobaidu-baifuda-care';
import { baifudaWestSites } from './space-shanghai-banks31-laobaidu-baifuda-west';
import { bureauSites } from './space-shanghai-banks31-laobaidu-bureau';
import { bureauYardSites } from './space-shanghai-banks31-laobaidu-bureau-yard';
import { tangqiaoCosco } from './space-shanghai-banks31-laobaidu-cosco';
import { guoxinSites } from './space-shanghai-banks31-laobaidu-guoxin';
import { tangqiaoHub } from './space-shanghai-banks31-laobaidu-hub';
import { jiahua, jiahuaClub } from './space-shanghai-banks31-laobaidu-jiahua';
import { laobaiduJi } from './space-shanghai-banks31-laobaidu-ji';
import { jingchengSites } from './space-shanghai-banks31-laobaidu-jingcheng';
import { lantingTowers } from './space-shanghai-banks31-laobaidu-lanting';
import { lantingCourt } from './space-shanghai-banks31-laobaidu-lanting-court';
import { laobaiduLanxin } from './space-shanghai-banks31-laobaidu-lanxin';
import { maoxingSites } from './space-shanghai-banks31-laobaidu-maoxing';
import { navaleSites } from './space-shanghai-banks31-laobaidu-navale';
import { navaleCourt } from './space-shanghai-banks31-laobaidu-navale-court';
import { laobaiduNcb } from './space-shanghai-banks31-laobaidu-ncb';
import { tangqiaoPier } from './space-shanghai-banks31-laobaidu-pier';
import { pierHouse } from './space-shanghai-banks31-laobaidu-pier-house';
import { tangqiaoBus } from './space-shanghai-banks31-laobaidu-plan';
import { laobaiduQianshen } from './space-shanghai-banks31-laobaidu-qianshen';
import { polyOne56 } from './space-shanghai-banks31-laobaidu-poly';
import { puchengSites } from './space-shanghai-banks31-laobaidu-pucheng';
import { pudianSites } from './space-shanghai-banks31-laobaidu-pudian';
import { pudianClub } from './space-shanghai-banks31-laobaidu-pudian-club';
import { pudianCourt } from './space-shanghai-banks31-laobaidu-pudian-court';
import { pudianYellow } from './space-shanghai-banks31-laobaidu-pudian-yellow';
import { pudongHotel } from './space-shanghai-banks31-laobaidu-pudong-hotel';
import { punanFuel } from './space-shanghai-banks31-laobaidu-punan';
import { pumingWind } from './space-shanghai-banks31-laobaidu-puming';
import { laobaiduPumingSchool } from './space-shanghai-banks31-laobaidu-puming-school';
import { shimaoMall } from './space-shanghai-banks31-laobaidu-shimao';
import { signBacking } from './space-shanghai-banks31-laobaidu-signs';
import { laobaiduTailongGarden } from './space-shanghai-banks31-laobaidu-tailong';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { wharfSites } from './space-shanghai-banks31-laobaidu-wharf';
import { xiangyuanSites } from './space-shanghai-banks31-laobaidu-xiangyuan';
import { laobaiduXinmiao } from './space-shanghai-banks31-laobaidu-xinmiao';
import { yanlordSites } from './space-shanghai-banks31-laobaidu-yanlord';
import { laobaiduZhangOffice } from './space-shanghai-banks31-laobaidu-zhang-office';
import { laobaiduZhangRain } from './space-shanghai-banks31-laobaidu-zhang-rain';
import { zhangShedsSites } from './space-shanghai-banks31-laobaidu-zhang-sheds';
import { laobaiduZhendong } from './space-shanghai-banks31-laobaidu-zhendong';
import {
  between, block, counterclockwise, front, length, localFace, panel, planPoint, scaled, sides,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// KPF, Embankment Square at Puming and Weishan roads, not the similarly
// named project at Minsheng Wharf. See design/space/references/banks31-laobaidu.md.
// https://www.kpf.com/project/embankment-square
// https://www.credaward.com/project/178549/
// https://www.21hu.cn/wp-content/uploads/2020/01/00b4370214d3a9335752d54e30dca76d.jpg
type Wing = 'N1' | 'N2' | 'N3' | 'N5' | 'S1' | 'S2' | 'S3' | 'MT';
type Side = 'north' | 'east' | 'south' | 'west';
type Tower = {
  wing: Wing; way: number; anchor: Point; floors: number; crown: number;
  entrance: Side; core: Point; // normalised centre of the lift overrun
};
const annexWay = 1005505087;
const towers: Tower[] = [
  { wing: 'N1', way: tangqiaoBus.way, anchor: [850, 4398], floors: 8, crown: 40, entrance: 'south', core: [.56, .74] },
  { wing: 'N2', way: 911102969, anchor: [814, 4447], floors: 8, crown: 40, entrance: 'east', core: [.57, .5] },
  { wing: 'N3', way: 1005462273, anchor: [789, 4493], floors: 8, crown: 40, entrance: 'north', core: [.58, .23] },
  // The map calls this N4. Both the developer plan and the letting plan label it N5.
  { wing: 'N5', way: 1005462274, anchor: [858, 4517], floors: 8, crown: 40, entrance: 'west', core: [.69, .47] },
  { wing: 'S1', way: 1005462275, anchor: [762, 4552], floors: 10, crown: 49, entrance: 'east', core: [.61, .48] },
  { wing: 'S2', way: 1005462276, anchor: [711, 4596], floors: 7, crown: 35.5, entrance: 'east', core: [.69, .47] },
  { wing: 'S3', way: 1005462277, anchor: [761, 4640], floors: 17, crown: 80.5, entrance: 'north', core: [.5, .51] },
  { wing: 'MT', way: 1005462278, anchor: [843, 4621], floors: 21, crown: 100, entrance: 'east', core: [.5, .53] },
];
const level = .115;

// Work in the axes of each surveyed rectangle, even on the skew corner at S1.
// The north-west corner of each of these nine footprints is northernmost.
function lotAxes(points: Plan) {
  const ring = counterclockwise(points);
  if (ring.length !== 4) throw Error('Recheck the Tangqiao office footprint');
  const i = ring.findIndex(p => p[1] === Math.min(...ring.map(q => q[1])));
  const [nw, ne, se, sw] = [...ring.slice(i), ...ring.slice(0, i)];
  const w = (length(nw, ne) + length(sw, se)) / 2;
  const d = (length(nw, sw) + length(ne, se)) / 2;
  const at = (x: number, z: number): Point =>
    between(between(nw, ne, x / w), between(sw, se, x / w), z / d);
  const rect = (x: number, z: number, width: number, depth: number): Plan => [
    at(x, z), at(x + width, z), at(x + width, z + depth), at(x, z + depth),
  ];
  return { w, d, at, rect };
}
type Axes = ReturnType<typeof lotAxes>;

// The little returns belong to the actual office plates, not a pattern
// printed on the glass. The narrower ends face the diagonal pedestrian lane.
function officePlate(wing: Wing, { w, d, at }: Axes) {
  const x0 = wing === 'S2' ? 1.97 : 1.49;
  const x1 = w - .68, z0 = wing === 'N1' ? tangqiaoBus.inset : .78, z1 = d - .9;
  const plan: Plan = [at(x0, z0)];
  if (wing === 'N1' || wing === 'N5') {
    const n = wing === 'N1' ? 6 : 3;
    const run = wing === 'N1' ? 11.7 : 4.05;
    for (let j = 0; j < n; j++) {
      const x = x1 - run * (1 - j / n);
      plan.push(at(x, z0 + (z1 - z0) * j / n), at(x, z0 + (z1 - z0) * (j + 1) / n));
    }
  } else {
    plan.push(at(x1, z0), at(x1, z1));
  }
  if (wing === 'N3') {
    for (let j = 0; j < 4; j++) {
      const x = x0 + 3.03 * (4 - j);
      plan.push(at(x, z1 - 2.64 * j), at(x, z1 - 2.64 * (j + 1)));
    }
    plan.push(at(x0, z1 - 10.56));
  } else plan.push(at(x0, z1));
  return plan;
}

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (material: Material) => new Members(g, material);
  const finishes = {
    pane: batch(curtain(finish('Insulated office windows', 0x405a70, .48, .217, .001), 'laminate')),
    foyer: batch(curtain(finish('Ground floor glazing', 0x5f7279, .33, .23, .001), 'entrance')),
    clear: batch(architecturalGlass(finish('Entrance and guards', 0x91aab4, .29, .166, .001))),
    mullion: batch(finish('Black anodised mullions', 0x202932, .46, .32, .049)),
    copper: batch(finish('Copper coloured blades', 0x935b43, .48, .35, .063)),
    rail: batch(exteriorFinish(finish('Satin frames and fins', 0xc4c3bb, .38, .35, .084), 'aluminium')),
    stone: batch(exteriorFinish(finish('Honed stone', 0xb6b0a4, .06, .62, .066), 'ashlar')),
    screen: batch(exteriorFinish(finish('Louvred plant screens', 0x505961, .38, .44, .04), 'louvre')),
    bed: batch(bedding(finish('Garden planting', 0x425a38, .015, .89, .058))),
    lamp: batch(finish('Lobby light', 0xffdea2, .11, .34, 1.67)),
    glow: batch(outlineLight(finish('Frame washers', 0xffd595, .09, .41, 1.38))),
  };
  function slab(m: Members, points: Plan, lo: number, hi: number) {
    g.extrude({ points }, lo, hi - lo, m.material);
  }
  function done() {
    for (const m of Object.values(finishes)) m.flush();
    return site.group();
  }
  const plant = courtyardTrees(site, 'Courtyard and terrace crowns', 0x655e93, .016);
  return { ...finishes, g, plant, slab, done };
}
type Kit = ReturnType<typeof kit>;

function direction(a: Point, b: Point): Side {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 'north' : 'south';
  return dz > 0 ? 'east' : 'west';
}

function finDepth(a: Point, b: Point) {
  const side = direction(a, b);
  return side === 'west' ? 1.48 : side === 'east' ? .48 : .69;
}

// The straight rails meet in plan at the intersection of the two offset
// lines. At a recessed corner the offset shortens a rail instead of
// extending it. Simply stopping at the edge of the glass leaves a gap.
function railEnds(plate: Plan, i: number) {
  const n = plate.length, a = plate[i], b = plate[(i + 1) % n];
  const w = length(a, b), tx = (a[0] - b[0]) / w, tz = (a[1] - b[1]) / w;
  const out = finDepth(a, b) - .17;
  const offset = (p: Point, q: Point) => {
    const span = length(p, q), nx = (q[1] - p[1]) / span, nz = (p[0] - q[0]) / span;
    return (finDepth(p, q) - .17 - (tx * nz - tz * nx) * out) / (tx * nx + tz * nz);
  };
  const start = -w / 2 + offset(b, plate[(i + 2) % n]);
  const end = w / 2 + offset(plate[(i + n - 1) % n], a);
  if (!(end > start)) throw Error('Check frame offset at Tangqiao return ' + i);
  return { start, end, out };
}

// KPF's west-facing fins stand clear of the glazing by up to 1.5 m.
// The bronzed secondary blades stop at the roof. Only the outer steel
// frames, with daylight between them, continue around the garden.
function curtainWall(k: Kit, tower: Tower, plate: Plan, lo: number, roof: number, font: Font) {
  const tall = tower.floors > 10, rows = tower.floors - 2;
  // The outer frame defines the silhouette across the water. Keep the
  // metal section continuous above the parapet in the distant facade.
  const frame = tall ? .372 : .349;
  const pitch = (roof - lo) / rows;
  const crown = tower.crown + level;
  let uv = tower.floors * 11;
  sides(plate, (a, b, i, w) => {
    const f = front(a, b), side = direction(a, b);
    const { start, end, out } = railEnds(plate, i);
    const depth = out + .17;
    const bays = Math.max(1, Math.round(w / (tall ? 6.82 : 4.52)));
    const panes = Math.max(1, Math.round(w / bays / 1.49));
    const step = w / bays, left = -w / 2;
    sheet(k.pane, f, lo, roof, left, -left, 0, uv, 0, uv + bays * panes, rows);
    uv += bays * panes;
    for (let row = 1; row < rows; row++) {
      const y = lo + row * pitch;
      sheet(k.mullion, f, y - .127, y + .075, left, -left, .056);
      if (!tall) sheet(k.rail, f, y + .08, y + .131, left, -left, .065);
    }
    for (let j = 0; j < bays; j++) {
      const u = left + j * step;
      for (let p = 1; p < panes; p++) {
        const x = u + step * p / panes;
        panel(k.g, f, [.095, roof - lo, .197], [x, (lo + roof) / 2, .107], k.copper.material);
      }
      // Recessed black web between the glass and the outer fin. The upper
      // strip is also visible from inside the terrace at roof level.
      const post = j === 0 ? start : u;
      if (depth > .79 || j === 0) {
        panel(k.g, f, [.088, roof - lo, .195], [u, (lo + roof) / 2, .095], k.mullion.material);
        for (let r = 1; r <= rows; r += tall ? 3 : 2)
          k.mullion.strut(f(u, lo + pitch * r, .1), f(post, lo + pitch * r, out), .113);
      } else {
        panel(k.g, f, [.13, roof - lo, out], [u, (lo + roof) / 2, out / 2], k.mullion.material);
      }
      panel(k.g, f, [frame, crown - lo, .331], [post, (lo + crown) / 2, out], k.rail.material);
      sheet(k.mullion, f, lo, crown, post - .059, post + .059, depth + .011);
      if (j % 2 === 0 || tall)
        sheet(k.glow, f, lo + .3, crown - .26, post - .048, post + .048, depth + .032);
    }
    // Split into the two-storey rectangles of the river pavilions or the
    // three very tall glazed fields of the two landmark towers.
    const tiers = tall ? [0, Math.round(rows / 3), Math.round(2 * rows / 3)] :
      Array.from({ length: Math.ceil(rows / 2) }, (_, j) => 2 * j);
    for (const y of [...tiers.map(t => lo + pitch * t), crown]) {
      panel(k.g, f, [end - start + .31, frame, .337], [(start + end) / 2, y, out], k.rail.material);
      sheet(k.glow, f, y - .045, y + .045, start, end, depth + .021);
    }
    // Inscribed names visible from the promenade in KPF's photographs.
    // Use only the available glyphs. No replacement logo or missing glyphs.
    if (side === 'west' && w > 22) {
      const sign = tower.wing === 'N1' ? '华福证券' : tower.wing === 'N2' ? 'Freshippo' :
        tower.wing === 'MT' ? 'CR LAND' : undefined;
      if (sign) {
        const x = tall ? 0 : -w * .153, y = roof - (tall ? 4.51 : 2.01);
        const width = tall ? 12.26 : 10.72, h = tower.wing === 'N1' ? 2.35 : 1.76;
        signBacking(k.mullion, f, x, y, depth + .226, width + .647, h + .516, .246);
        printSign(k.g, f, font, sign, [x, y, depth + .309], width, h, k.lamp.material);
      }
    }
  });
}

// Leave the entrance panels transparent. The stone returns, vertical slats
// over the lift hall and luminous ceiling sit behind the pair of glazed doors.
function vestibule(k: Kit, f: Face, wing: Wing, font: Font, top: number, span: number) {
  const { g, stone, mullion, copper, clear, lamp } = k;
  const height = top - level;
  const mid = (top + level) / 2, depth = 4.7;
  const door = 1.39;
  panel(g, f, [span * 2, height, .19], [0, mid, -depth], stone.material);
  for (const sign of [-1, 1]) {
    panel(g, f, [.18, height, depth - .071], [sign * span, mid, -(depth + .071) / 2], stone.material);
    panel(g, f, [.74, height, .88], [sign * (span - .9), mid, -1.8], stone.material);
    panel(g, f, [.104, 3.3, .22], [sign * door, level + 1.65, .04], mullion.material);
    panel(g, f, [.048, 3.27, .089], [sign * .024, level + 1.635, .015], mullion.material);
    panel(g, f, [.046, .92, .06], [sign * .15, level + 1.24, .231], k.rail.material);
    for (const y of [.84, 1.64])
      panel(g, f, [.041, .048, .219], [sign * .15, level + y, .109], k.rail.material);
    sheet(clear, f, level, top, sign < 0 ? -span : door, sign < 0 ? -door : span, .014);
    sheet(clear, f, level, level + 3.29, sign < 0 ? -door : 0, sign < 0 ? 0 : door, .005);
    panel(g, f, [.094, height, .147], [sign * (span + door) / 2, mid, .033], mullion.material);
    panel(g, f, [.158, .137, 3.66], [sign * 2.36, top - .071, -2.26], lamp.material);
    panel(g, f, [.38, 3.9, .55], [sign * 1.54, level + 1.95, -depth + .31], stone.material);
    // Paired lift doors with a shadow joint, and the two planters visible
    // beside the stone piers in the entrance hall photograph.
    const x = sign * (span - 1.99);
    sheet(k.rail, f, level, level + 3.57, sign < 0 ? -1.27 : .05, sign < 0 ? -.05 : 1.27, -depth + .361);
    panel(g, f, [.064, 3.72, .079], [sign * 1.31, level + 1.86, -depth + .391], lamp.material);
    panel(g, f, [.79, .714, .79], [x, level + .357, -1.38], stone.material);
    panel(g, f, [.716, .049, .716], [x, level + .733, -1.38], mullion.material);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4, u = .62 * Math.cos(a), v = .581 * Math.sin(a);
      const leaf = (side: number) => f(x + u * .57 + v * side, level + 1.44, -1.38 + v * .57 - u * side);
      const base = f(x, level + .71, -1.38), tip = f(x + u, level + 1.82 + .36 * Math.sin(j * 1.14), -1.38 + v);
      k.bed.quad(base, leaf(1 / 6), tip, leaf(-1 / 6));
    }
  }
  panel(g, f, [2.79, 3.86, .17], [0, level + 1.93, -depth + .24], mullion.material);
  panel(g, f, [2.66, .101, .15], [0, level + 3.78, -depth + .366], lamp.material);
  panel(g, f, [span * 2, .14, .183], [0, level + 3.28, .052], mullion.material);
  sheet(clear, f, level + 3.31, top, -door, door, .022);
  sheet(lamp, f, level + 4, top, -span, span, -depth + .214);
  for (let j = -17; j <= 17; j++) {
    panel(g, f, [.19, height - 4, .351], [j * (span - .17) / 17, mid + 2, -depth + .473], copper.material);
  }
  panel(g, f, [span * 2 + .45, .183, 1.77], [0, level + 4.52, .814], k.rail.material);
  panel(g, f, [span * 2 + .19, .059, .082], [0, level + 4.41, 1.574], lamp.material);
  panel(g, f, [span * 2 + .4, .533, 2.18], [0, level - .276, 1], stone.material);
  panel(g, f, [3.49, .036, 1.55], [0, level, 1.115], k.screen.material);
  sheet(k.rail, f, .213, .254, -door, door, .031);
  panel(g, f, [.97, 2.32, .46], [span + .66, 1.16, .365], mullion.material);
  printSign(g, f, font, wing, [span + .66, 1.84, .616], .7, .42, lamp.material);
}

function lobby(k: Kit, tower: Tower, plate: Plan, centre: Point, deck: number, font: Font) {
  const ground = scaled(plate, tower.wing === 'N1' ? tangqiaoBus.scale : .957, centre);
  k.slab(k.stone, ground, -.4, level);
  k.slab(k.mullion, plate, deck - .25, deck);
  let doors = 0;
  sides(ground, (a, b, i, w) => {
    const f = front(a, b), top = deck - .25, height = top - level;
    const entry = direction(a, b) === tower.entrance && w > 15;
    const span = entry ? 5.43 : 0;
    if (entry) {
      vestibule(k, f, tower.wing, font, top, span);
      doors++;
    }
    const panels = (l: number, r: number) => {
      const count = Math.max(1, Math.round((r - l) / 2.03));
      sheet(k.foyer, f, level, top, l, r, 0, i, 0, i + count, 2);
      for (let j = 0; j < count; j++) {
        const u = l + j * (r - l) / count;
        panel(k.g, f, [.089, height, .157], [u, level + height / 2, .036], k.mullion.material);
      }
      sheet(k.mullion, f, level + height * .5 - .066, level + height * .5 + .066, l, r, .076);
    };
    if (entry) {
      panels(-w / 2, -span);
      panel(k.g, f, [.089, height, .157], [-span, level + height / 2, .036], k.mullion.material);
      panels(span, w / 2);
    } else panels(-w / 2, w / 2);
    panel(k.g, f, [w, .284, .25], [0, top - .135, .1], k.screen.material);
    sheet(k.lamp, f, top - .35, top - .283, -w / 2, w / 2, .153);
  });
  if (doors !== 1) throw Error('Check the entrance alignment for Tangqiao ' + tower.wing);
}

function ornamental(k: Kit, [x, z]: Point, ground: number, h: number, turn: number) {
  k.plant([x, ground, z, h * .31, h * .69, h * .356, h * .291, turn, h < 4 ? 1 : 8]);
}

function plantScreen(k: Kit, axes: Axes, tower: Tower, roof: number, plate: Plan) {
  const { at, rect, w, d } = axes;
  const high = tower.floors > 10;
  const width = w * (high ? .43 : .324), depth = d * (high ? .43 : .283);
  const x = tower.core[0] * w - width / 2, z = tower.core[1] * d - depth / 2;
  const h = Math.min(tower.crown - roof - .23, high ? 4.12 : 3.04);
  const screen = rect(x, z, width, depth);
  k.slab(k.screen, screen, roof, roof + h);
  k.slab(k.rail, rect(x - .13, z - .13, width + .26, depth + .26), roof + h, roof + h + .146);
  sides(screen, (a, b, i, span) => {
    const f = front(a, b), count = Math.ceil(span / 2.6);
    for (let j = 0; j < count; j++) {
      const u = span * (j / count - .5);
      panel(k.g, f, [.094, h, .124], [u, roof + h / 2, .062], k.rail.material);
    }
    for (let j = 1; j < 5; j++)
      sheet(k.mullion, f, roof + h * j / 5 - .041, roof + h * j / 5 + .041, -span / 2, span / 2, .058);
    if (i === 3) {
      panel(k.g, f, [1.89, 2.29, .171], [0, roof + 1.145, .098], k.mullion.material);
      sheet(k.lamp, f, roof + 2.19, roof + 2.24, -.85, .85, .209);
    }
  });
  if (high) {
    // Roof access, exhaust grilles and upstands behind the visible cage.
    for (const side of [-1, 1]) {
      const u = x + width * (side < 0 ? .143 : .631);
      k.slab(k.mullion, rect(u, z + depth * .22, width * .214, depth * .56), roof + h + .146, roof + h + .3);
      for (let j = 0; j < 8; j++)
        k.slab(k.rail, rect(u + .1, z + depth * (.23 + .069 * j), width * .214 - .2, .28), roof + h + .3, roof + h + .418);
    }
    // Roof fans sit in rows beside the two service cores, below the frame.
    for (const side of [-1, 1]) {
      const u = x + width / 2 + side * (width / 2 + 3.99);
      k.slab(k.rail, rect(u - 2.38, z, 4.76, depth), roof, roof + 1.48);
      const n = Math.floor(depth / 4.25);
      for (let j = 0; j < n; j++) {
        const t = z + (j + .5) * depth / n;
        const circle: Plan = Array.from({length: 12}, (_, i) => {
          const angle = i * Math.PI / 6;
          return at(u + 1.72 * Math.cos(angle), t + 1.72 * Math.sin(angle));
        });
        k.slab(k.mullion, circle, roof + 1.48, roof + 1.79);
        for (let i = 0; i < 6; i++) {
          const [x1, z1] = circle[i], [x2, z2] = circle[i + 6];
          k.rail.strut([x1, roof + 1.85, z1], [x2, roof + 1.85, z2], .095);
        }
      }
      for (const offset of [0, .6]) {
        const outer = u + side * offset, inner = w / 2 + side * (1.23 - offset);
        const [x1, z1] = at(outer, z - 1.12 - offset), [x2, z2] = at(inner, z - 1.12 - offset);
        const [x0, z0] = at(outer, z), [x3, z3] = at(inner, z);
        k.rail.chain([[x0, roof + .65, z0], [x1, roof + .65, z1],
          [x2, roof + .65, z2], [x3, roof + .65, z3]], .34, 6);
      }
    }
    return;
  }
  // Six low buildings have planted terraces. Keep the lift entrance and
  // a walking strip along the inner edge of the open rooftop frame.
  const lawnWidth = Math.min(9.7, x - 7.4);
  const gardenZ = tower.wing === 'N3' ? 4.37 : d * .233;
  const depthBed = tower.wing === 'N3' ? d * .42 : d * .56;
  k.slab(k.stone, rect(4.18, gardenZ, lawnWidth, depthBed), roof, roof + .32);
  k.slab(k.bed, rect(4.37, gardenZ + .19, lawnWidth - .38, depthBed - .38), roof + .32, roof + .54);
  for (const station of [gardenZ + .38, gardenZ + depthBed - 1.62]) {
    k.slab(k.bed, rect(4.59, station, lawnWidth - .82, 1.05), roof + .54, roof + .97);
    k.slab(k.copper, rect(4.53 + lawnWidth, station, .59, 3.09), roof + .39, roof + .55);
    for (const dz of [.19, 2.69])
      k.slab(k.mullion, rect(4.56 + lawnWidth, station + dz, .52, .18), roof, roof + .39);
  }
  for (const t of [.29, .67])
    ornamental(k, at(4.2 + lawnWidth * t, gardenZ + depthBed * (1 - t)), roof + .53, 2.6 + t, d * t);
  // On the longer plates a strip of roof beds runs beside the core, with
  // pavers spanning the small joints between them.
  if (w > 50) {
    const gardenSide = tower.core[1] > .44 ? d * .18 : d * .66;
    const start = 17.3, len = (w - start - (tower.wing === 'N1' ? 16.3 : 6.2)) / 3;
    for (let i = 0; i < 3; i++) {
      const station = start + i * len;
      k.slab(k.mullion, rect(station, gardenSide, len - .85, 2.45), roof, roof + .3);
      k.slab(k.bed, rect(station + .18, gardenSide + .18, len - 1.21, 2.09), roof + .3, roof + .61);
      const side = tower.core[1] > .44 ? -.61 : 2.55;
      k.slab(k.copper, rect(station + .16, gardenSide + side, len - 1.17, .52), roof, roof + .39);
    }
  }
  const guard = scaled(plate, .963, at(w / 2, d / 2));
  sides(guard, (a, b, _, span) => {
    const f = front(a, b);
    sheet(k.clear, f, roof, roof + 1.13, -span / 2, span / 2, 0);
    k.rail.strut(f(-span / 2, roof + 1.16), f(span / 2, roof + 1.16), .079);
  });
}

function campusAxis([ax, az]: Point) {
  return localFace(740.8 - ax, 4495.6 - az, Math.atan2(98, 187.5));
}

// The axial view towards the MT tower passes the water court between
// S1 and S2. Keep its paving level with the opening in the service lane.
// https://www.credaward.com/wp-content/uploads/application_project/104112/01.jpg
function approach(k: Kit, anchor: Point) {
  const axis = campusAxis(anchor);
  const strip = (m: Members, x: number, z: number, w: number, d: number, y: number, h: number) =>
    panel(k.g, axis, [w, h, d], [x, y + h / 2, z], m.material);
  strip(k.stone, 40.8, 69.5, 70.4, 23, -.39, .445);
  strip(k.screen, 40.8, 69.5, 70.4, 7.5, .055, .012);
  for (const side of [-1, 1]) {
    strip(k.rail, 40.8, 69.5 + side * .44, 70.4, .12, .067, .013);
    for (let j = 0; j < 4; j++) {
      const x = 11.6 + j * 17.25, z = 69.5 + side * 8.62;
      strip(k.mullion, x, z, 10.3, 3.68, .055, .113);
      strip(k.bed, x, z, 10.05, 3.42, .168, .23);
      ornamental(k, planPoint(axis, x, z), .398, 7.52 + .62 * Math.sin(x), j + side);
      strip(k.lamp, x, z - side * 1.87, 9.87, .055, .081, .053);
    }
    // Continue the planting on opposite sides of Runjiang Road, outside
    // the carriageway and well short of the pedestrian axis at x=75.
    for (const x of [23, 55]) {
      const z = side < 0 ? -7.24 : 11.7;
      strip(k.stone, x, z, 23.6, 3.13, -.4, .68);
      strip(k.bed, x, z, 23.3, 2.84, .28, .217);
      ornamental(k, planPoint(axis, x, z), .497, 7.06, side * x);
    }
  }
}

// The site plan measures the court from the Binjiang Avenue / Runjiang
// Road junction. Keep the promenade and both road carriageways intact.
// https://www.credaward.com/wp-content/uploads/application_project/104112/1.jpg
// https://www.credaward.com/wp-content/uploads/application_project/104112/32.jpg
function southCourt(k: Kit, anchor: Point) {
  const axis = campusAxis(anchor);
  const p = (x: number, z: number) => planPoint(axis, x, z);
  function piece(m: Members, x: number, z: number, w: number, d: number, bottom: number, h: number) {
    panel(k.g, axis, [w, h, d], [x + w / 2, bottom + h / 2, z + d / 2], m.material);
  }
  const floor = .057;
  // The city's uncut ground still covers B1. Depict the stripes, planted
  // islands and low perimeter steps at street level without a blind pit.
  piece(k.stone, 76, 7, 46, 91, -.38, floor + .38);
  for (let j = 0; j < 8; j++) {
    piece(k.screen, 80 + 5.3 * j, 10, 2.23, 85, floor, .018);
    for (let t = 0; t < 3; t++)
      piece(k.mullion, 80.13 + 5.3 * j + .69 * t, 8.3, .18, 1.63, floor, .021);
  }
  // Wide stone treads, two ramps with glass returns and brass handrails.
  for (let j = 0; j < 6; j++) {
    const h = .129 * (6 - j), z = 28 + j * 1.72;
    piece(k.rail, 79, z, 20, 1.72, floor + .019, h);
    piece(k.lamp, 79.15, z + 1.72, 19.7, .035, floor + h - .064, .036);
    piece(k.mullion, 99.2, z, 3.22, 1.72, floor + .019, h + .115);
    piece(k.bed, 99.32, z + .11, 2.98, 1.51, floor + .134 + h, .31);
  }
  piece(k.rail, 79, 25.4, 29, 2.6, floor + .019, .774);
  for (let j = 0; j < 5; j++)
    piece(k.rail, 99.65, 25.4 - (j + 1) * .44, 8.35, .44, floor + .019, .129 * (5 - j));
  for (const x of [103.05, 105.52, 108]) {
    k.rail.strut(axis(x, 1.92, 28), axis(x, 1.135, 39.16), .123);
    k.clear.quad(axis(x, .85, 28), axis(x, 1.86, 28), axis(x, 1.08, 39.16), axis(x, .09, 39.16));
  }
  for (const x of [103.08, 105.57]) {
    k.screen.quad(axis(x, .85, 28), axis(x, .09, 39.16), axis(x + 2.39, .09, 39.16), axis(x + 2.39, .85, 28));
  }
  for (let j = 0; j < 4; j++) {
    const x = 115.77 + j * .98;
    piece(k.rail, x, 44.24, .98, 47.62, floor + .019, .14 * (j + 1));
    piece(k.lamp, x - .025, 44.54, .024, 46.95, floor + .14 * (j + 1) - .065, .033);
  }
  // Individual outlines follow the overhead view. Keep a clear path down
  // the centre between the asymmetric banks of trees.
  const beds: Plan[] = [
    [[81, 14], [86, 14], [89, 19], [84, 25], [81, 23]],
    [[91, 14], [99, 14], [99, 23], [94, 23], [91, 19]],
    [[110, 14], [117, 14], [117, 23], [114, 26], [110, 22]],
    [[81, 42], [94, 42], [98, 47], [93, 51], [81, 51]],
    [[102, 42], [112, 42], [114, 46], [109, 51], [104, 49]],
    [[80, 53], [85, 53], [91, 61], [84, 69], [80, 68]],
    [[114, 52], [114, 68], [106, 75], [102, 70], [105, 60]],
    [[81, 72], [87, 68], [93, 74], [92, 83], [84, 86], [81, 83]],
    [[94, 77], [100, 76], [105, 82], [102, 89], [94, 89]],
    [[107, 77], [112, 72], [115, 75], [115, 88], [110, 88]],
  ];
  beds.forEach((data, i) => {
    const plan = data.map(([x, z]) => p(x, z));
    const [x, z] = plan.reduce<Point>(([u, v], [x, z]) => [u + x / plan.length, v + z / plan.length], [0, 0]);
    k.slab(k.mullion, plan, floor + .021, .521);
    k.slab(k.bed, scaled(plan, .916, [x, z]), .521, .765);
    ornamental(k, [x, z], .75, 4.85 + (i % 3) * .62, i * .923);
    sides(plan, (a, b, j, w) => {
      const f = front(a, b);
      if (j === 0 || j === 2)
        panel(k.g, f, [w - .24, .106, .54], [0, .505, .11], k.copper.material);
      const count = Math.max(1, Math.floor(w / 1.27));
      for (let index = 0; index < count; index++) {
        const u = (index + .5) * w / count - w / 2;
        sheet(k.lamp, f, .159, .256, u - .062, u + .062, .026);
      }
    });
  });
}

// In KPF's aerial view the south volume on the second MT outline is a
// low pavilion. The gap between both mapped outlines remains open.
function southPavilion(k: Kit, annex: Axes) {
  const { rect, w, d } = annex, roof = 12.42;
  const shell = rect(.69, .69, w - 1.38, d - 1.38);
  k.slab(k.stone, shell, -.41, level);
  k.slab(k.rail, shell, roof - .26, roof);
  sides(shell, (a, b, _, span) => {
    const f = front(a, b), count = Math.round(span / 1.41);
    sheet(k.foyer, f, level, 5.14, -span / 2, span / 2, 0, 0, 0, count, 1);
    sheet(k.pane, f, 5.14, roof - .26, -span / 2, span / 2, 0, 0, 3, count, 4);
    for (let i = 0; i < count; i++) {
      const x = span * (i / count - .5);
      panel(k.g, f, [.149, 7.52, .41], [x, 8.81, .17], k.rail.material);
      if (i % 3 === 0)
        panel(k.g, f, [.35, 5.12, .41], [x, 2.56, .14], k.stone.material);
    }
    panel(k.g, f, [span, .33, .48], [0, 5.14, .132], k.rail.material);
    sheet(k.lamp, f, 4.93, 5.01, -span / 2, span / 2, .392);
  });
  k.slab(k.screen, rect(6, 4, w - 12, d * .34), roof, roof + 1.71);
  for (let i = 0; i < 9; i++)
    k.slab(k.rail, rect(6.49 + i * (w - 13) / 9, 4.21, .22, d * .34 - .42), roof + 1.71, roof + 1.88);
  k.slab(k.bed, rect(4.09, d - 6.4, w - 8.18, 2.78), roof, roof + .38);
}

const embankmentSites: ShanghaiSite[] = towers.map(tower => ({
  key: 'tangqiao' + tower.wing,
  ways: tower.wing === 'MT' ? [tower.way, annexWay] : [tower.way],
  build(lots, material, font) {
    const site = block('Embankment Square ' + tower.wing, tower.anchor, lots, material);
    const axes = lotAxes(site.outline(tower.way)), plate = officePlate(tower.wing, axes);
    const centre = axes.at(axes.w / 2, axes.d / 2);
    const k = kit(site);
    const deck = level + (tower.wing === 'MT' ? 9.96 : 9.12);
    const roof = deck + (tower.floors - 2) * 4.5;
    lobby(k, tower, plate, centre, deck, font);
    curtainWall(k, tower, plate, deck, roof, font);
    k.slab(k.stone, plate, roof - .137, roof);
    plantScreen(k, axes, tower, roof, plate);
    if (tower.wing === 'S1') approach(k, tower.anchor);
    if (tower.wing === 'MT') {
      southPavilion(k, lotAxes(site.outline(annexWay)));
      southCourt(k, tower.anchor);
    }
    return k.done();
  },
}));

export const laobaiduSites: ShanghaiSite[] = [
  ...embankmentSites, pumingWind, tangqiaoCosco, laobaiduNcb, ...polyOne56, laobaiduTailongGarden,
  jiahua, jiahuaClub, ...guoxinSites, ...xiangyuanSites, ...wharfSites, shimaoMall,
  tangqiaoPier, pierHouse, tangqiaoHub, ...lantingTowers, lantingCourt,
  laobaiduQianshen, laobaiduLanxin, laobaiduJi, ...puchengSites, laobaiduZhendong,
  laobaiduBaifuda, laobaiduWeifangCare,
  ...baifudaWestSites, laobaiduPumingSchool, ...bureauSites, ...bureauYardSites,
  laobaiduZhangOffice, laobaiduZhangRain, ...jingchengSites, ...pudianSites, pudianCourt,
  ...navaleSites, navaleCourt, laobaiduXinmiao, pudianYellow, pudianClub, pudongHotel, punanFuel,
  ...zhangShedsSites, ...yanlordSites, ...maoxingSites,
];
