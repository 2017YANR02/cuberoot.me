import { DoubleSide } from 'three';
import { between, block, front, length, localFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Greenland Riverside Club, 500 Yunjin Road. This outline is a roof over
// an open street (building=roof, wall=no), shared with the two retail wings.
// https://www.openstreetmap.org/way/793718871
// https://www.sohu.com/a/314837456_120044126 (second photo, looking along the court)
// https://5b0988e595225.cdn.sohucs.com/images/20190518/ddc619828a1242c6b6bbf47c86788661.jpeg
// The two levels, black web trusses, light roof grid and cafe awnings are
// visible. Estimate spans between the mapped returns, rise and member sizes.
const way = 793718871;
const grade = .35, spring = 20.6;
const up = ([x, z]: Point, y: number): Vec3 => [x, y, z];

function court(lots: Lot, material: MaterialFactory) {
  const { g, finish, outline, group } = block('GRC covered court', [-4388, 9644], lots, material);
  const m = {
    tile: new Members(g, exteriorFinish(finish('Limestone paving', 0xd0c6b5, .04, .66, .112), 'square')),
    veil: new Members(g, finish('Fritted roof', 0xb1d6d2, .12, .28, .184)),
    chalk: new Members(g, finish('Ivory steel', 0xe3e3db, .25, .36, .175)),
    dark: new Members(g, finish('Manganese trusses', 0x322d34, .46, .339, .057)),
    glass: new Members(g, architecturalGlass(finish('Bridge glazing', 0x50798a, .21, .17))),
    blue: new Members(g, finish('Blue light boxes', 0x4c8ad2, .118, .27, .937)),
    glow: new Members(g, finish('Opal downlights', 0xffdfa6, .119, .24, 2.46)),
    cane: new Members(g, finish('Cafe joinery', 0x886043, .079, .53, .1)),
    leaf: new Members(g, finish('Planting', 0x527238, .017, .71, .093)),
  };
  m.leaf.material.side = m.veil.material.side = DoubleSide;
  m.veil.material.transparent = true;
  m.veil.material.opacity = .73;
  m.veil.material.depthWrite = false;
  const p = outline(way);
  g.extrude({ points: p }, -.52, grade + .52, m.tile.material);
  // Lower the two exposed thresholds in steps to the surrounding paving.
  for (const [a, b] of [[p[0], p[1]], [p[3], p[4]]]) {
    const f = front(a, b);
    for (let j = 1; j <= 2; j++) {
      const h = grade + .52 - .157 * j;
      panel(g, f, [length(a, b) - 1.6, h, .369], [0, h / 2 - .52, .367 * (j - .5)], m.tile.material);
    }
  }
  return { g, m, p, group };
}
type Court = ReturnType<typeof court>;

// Each station ties a western elbow to the opposite shop line. The two
// short west-facing bays are flat returns outside the shallow roof vault.
function canopy({ m, p }: Court) {
  const { chalk, veil, dark, blue, glow } = m;
  const north = between(p[13], p[0], .2);
  const sections: [Point, Point][] = [
    [north, p[0]], [p[11], p[1]], [p[10], between(p[1], p[2], .28)],
    [p[9], between(p[1], p[2], .68)], [p[6], p[2]],
    [p[5], between(p[2], p[3], .47)], [p[4], p[3]],
  ];
  for (const [a, b, c, d] of [[p[13], north, p[11], p[12]], [p[8], p[9], p[6], p[7]]]) {
    veil.quad(up(a, spring), up(d, spring), up(c, spring), up(b, spring));
    for (let j = 0; j <= 4; j++) {
      chalk.strut(up(between(a, d, j / 4), spring - .08), up(between(b, c, j / 4), spring - .08), .104, 4, .22);
      if (j < 4) chalk.strut(up(between(a, b, j / 4), spring), up(between(d, c, j / 4), spring), .086);
    }
  }
  const at = (i: number, t: number, u: number, dy = 0) => {
    const a = between(...sections[i], u), b = between(...sections[i + 1], u);
    return up(between(a, b, t), spring + 2.48 * u * (1 - u) + dy);
  };
  for (let i = 0; i < sections.length - 1; i++) {
    const rows = [3, 3, 4, 3, 7, 8][i];
    for (let j = 0; j <= 12; j++) {
      const u = j / 12, girder = j === 2 || j === 10;
      const h = girder ? .74 : j === 0 || j === 12 ? .38 : .136;
      chalk.strut(at(i, 0, u, .042 - h / 2), at(i, 1, u, .042 - h / 2), girder ? .34 : .104, 4, h);
      if (j === 12) continue;
      const v = (j + 1) / 12;
      for (let k = 0; k <= rows; k++) {
        const t = k / rows, s = (k + 1) / rows;
        if (k < rows) veil.quad(at(i, t, u), at(i, s, u), at(i, s, v), at(i, t, v));
        if (i && !k) continue;
        const major = k === 0 || k === rows;
        chalk.strut(at(i, t, u, major ? -.222 : -.084), at(i, t, v, major ? -.222 : -.084),
          major ? .256 : .117, 4, major ? .56 : .21);
      }
    }
    // The longer bays south of the bend need intermediate supports.
    // Keep shafts off both bridges and away from the open shop entrances.
    const supports = i === 0 ? [.09] : i === 4 ? [0, 4 / 7] : i === 5 ? [0, .375, .964] : [0];
    for (const t of supports) for (const u of [1 / 6, 5 / 6]) {
      const [x, y, z] = at(i, t, u);
      const post = (mat: Members, lo: number, hi: number, width: number) =>
        mat.strut([x, lo, z], [x, hi, z], width, 10);
      post(chalk, grade, y - .612, .491);
      post(dark, grade, grade + .19, .612);
      post(chalk, y - .938, y - .613, .612);
      for (const h of [4.45, 10.94, 17.31]) {
        post(blue, h, h + .77, .499);
        post(dark, h + .77, h + .91, .507);
      }
      post(glow, 4.36, 4.45, .521);
    }
    for (let j = 1; j < rows; j += 2) for (const u of [1 / 3, 2 / 3]) {
      const [x, y, z] = at(i, j / rows, u);
      const lamp = y - 2.32;
      dark.strut([x, y - .091, z], [x, lamp, z], .024);
      dark.strut([x, lamp + .228, z], [x, lamp, z], .306, 8);
      glow.strut([x, lamp + .04, z], [x, lamp - .043, z], .278, 8);
    }
  }
}

// Clip the ends to the actual wing lines. This keeps the 5.6 m-wide
// landings flush with I01 and I07 even on the oblique southern bridge.
function landing(a: Point, b: Point, t: number) {
  return (offset: number) => between(a, b, t + offset / length(a, b));
}
type Landing = ReturnType<typeof landing>;
function bridge({ g, m }: Court, west: Landing, east: Landing, level: number, bays: number) {
  const { dark, glass, blue, glow, chalk } = m;
  const top = level + 4.8;
  const plan = (t: number, v: number) => between(west(v), east(v), t);
  const at = (t: number, y: number, v: number) => up(plan(t, v), y);
  const deck: Plan = [west(-2.8), east(-2.8), east(2.8), west(2.8)];
  for (const [floor, depth] of [[level, .684], [top, .416]]) {
    g.extrude({ points: deck }, floor - depth, depth - .058, dark.material);
    g.extrude({ points: deck }, floor - .058, .058, m.tile.material);
  }
  for (const side of [-1, 1]) {
    const face = (t: number, y: number, v = 2.653) => at(t, y, side * v);
    for (const [y, h] of [[level, 4.384], [top, 1.163]]) {
      glass.quad(face(0, y), face(0, y + h), face(1, y + h), face(1, y));
      dark.strut(face(0, y + .065), face(1, y + .065), .101, 4, .132);
      dark.strut(face(0, y + h), face(1, y + h), .111, 4, .082);
      for (let j = 0; j <= bays * 3; j++) {
        const t = j / (bays * 3);
        dark.strut(face(t, y), face(t, y + h), y === top ? .043 : .068);
      }
    }
    // Two superposed rows of open triangles, reflected about the middle chord.
    for (const y of [level + .101, level + 2.196, top - .506])
      dark.strut(face(0, y, 2.724), face(1, y, 2.724), .196, 4, .205);
    for (let j = 0; j < bays; j++) {
      const mid = face((j + .5) / bays, level + 2.196, 2.724);
      for (const y of [level + .101, top - .506]) {
        dark.chain([face(j / bays, y, 2.724), mid, face((j + 1) / bays, y, 2.724)], .186, 4, true);
      }
      const t = (j + .5) / bays;
      glow.strut(face(t - .031, level - .699, 2.205), face(t + .031, level - .699, 2.205), .091, 4, .045);
    }
    chalk.strut(face(0, top - .362, 2.19), face(1, top - .362, 2.19), .127, 4, .343);
    // Narrow green strips behind the glass leave the top path unobstructed.
    for (const t of [.28, .72]) {
      dark.strut(face(t - .088, top + .169, 2.34), face(t + .088, top + .169, 2.34), .397, 4, .338);
      for (let k = -6; k <= 6; k++) {
        const u = t + k * .013, h = top + .693 + .135 * Math.sin(k * 1.867);
        const a = face(u, top + .324, 2.34);
        for (const r of [-1, 1]) {
          m.leaf.triangle(a, face(u - .011, h, 2.34 + .126 * r), face(u + .017, h - .166, 2.34 + .216 * r));
        }
      }
    }
  }
  // The blue themed ceiling can be seen through both glazed sides.
  for (let j = 0; j < bays * 2; j++) {
    const a = (j + .027) / (2 * bays), b = (j + .973) / (2 * bays);
    const y = top - .491;
    blue.quad(at(a, y, -2.12), at(b, y, -2.12), at(b, y, 2.12), at(a, y, 2.12));
    for (const v of [-1.81, 1.81]) glow.strut(at(a, y - .01, v), at(b, y - .01, v), .056);
  }
}

function terrace({ g, m }: Court, f: Face) {
  const { dark, chalk, cane, leaf } = m;
  // A bowed fabric hood with a dropped dark binding over the two seats.
  const hood = (j: number, d: number, dy = 0) => f(1.69 * j / 5, 3.02 - .36 * (j / 5) ** 2 + dy, d);
  for (let j = -5; j < 5; j++) {
    chalk.quad(hood(j, -1.36), hood(j, 1.36), hood(j + 1, 1.36), hood(j + 1, -1.36));
    chalk.quad(hood(j, 1.36, -.024), hood(j, -1.36, -.024), hood(j + 1, -1.36, -.024), hood(j + 1, 1.36, -.024));
    dark.strut(hood(j, -.946, -.048), hood(j + 1, -.946, -.048), .072, 4, .102);
    for (const d of [-1.36, 1.36]) dark.strut(hood(j, d), hood(j + 1, d), .075, 4, .144);
  }
  for (const side of [-1, 1]) {
    dark.strut(f(1.55 * side, grade, -.946), f(1.55 * side, 2.719, -.946), .075);
    dark.strut(hood(5 * side, -1.36), hood(5 * side, 1.36), .081);
    const u = .765 * side;
    panel(g, f, [.559, .094, .56], [u, grade + .422, 0], cane.material);
    for (const d of [-.231, .231]) {
      dark.strut(f(u - .22 * side, grade, d), f(u - .22 * side, grade + .4, d), .035);
      dark.strut(f(u + .185 * side, grade, d), f(u + .37 * side, grade + .963, d), .042);
    }
    cane.strut(f(u + side * .267, grade + .465), f(u + side * .36, grade + .957), .552, 4, .052);
  }
  panel(g, f, [.792, .071, .819], [0, grade + .748, 0], dark.material);
  dark.strut(f(0, grade), f(0, grade + .725), .086, 8);
  panel(g, f, [.482, .042, .482], [0, grade + .02, 0], dark.material);

  // Woven planter screens along the outside edge of the seating run.
  const z = 1.44;
  panel(g, f, [2.034, .644, .435], [0, grade + .412, z], cane.material);
  panel(g, f, [1.964, .041, .39], [0, grade + .738, z], dark.material);
  for (const u of [-.94, .94]) dark.strut(f(u, grade, z), f(u, grade + .155, z), .102, 4, .32);
  for (let j = -4; j <= 4; j++) {
    const u = j * .195;
    for (const s of [-1, 1]) {
      const d = z + .231 + s * .012;
      cane.strut(f(u - s * .187, grade + .11, d), f(u + s * .187, grade + .72, d), .039);
    }
    for (let k = 0; k < 7; k++) {
      const a = 2.4 * k + j, c = Math.cos(a), l = Math.sin(a);
      const height = grade + 1.061 + .125 * Math.sin(5 * a);
      const shoulder = (s: number) => f(u + c * .129 - l * s, height, z + l * .135 + c * s);
      leaf.quad(f(u, grade + .74, z), shoulder(.071), f(u + c * .308, height - .037, z + l * .273), shoulder(-.071));
    }
  }
}

export const bankI06: ShanghaiSite = {
  key: 'bankI06', ways: [way],
  build(lots, material) {
    const q = court(lots, material);
    const { p, m } = q;
    canopy(q);
    bridge(q, landing(p[8], p[7], .5), landing(p[1], p[2], .78), 10.4, 6);
    bridge(q, landing(p[5], p[4], .72), landing(p[2], p[3], .82), 5.6, 5);
    for (const t of [.36, .48, .6]) {
      const [x, z] = between(p[1], p[2], t);
      terrace(q, localFace(x - 6.61, z - .58, Math.PI / 2 + .093));
    }
    for (const mat of Object.values(m)) mat.flush();
    const result = q.group();
    for (const mesh of result.children) if (mesh.name === m.veil.material.name) mesh.castShadow = false;
    return result;
  },
};
