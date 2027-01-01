import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { signBacking } from './space-shanghai-banks31-laobaidu-signs';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { between, block, front, length, localFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// SOM, Poly One56, Lane 868 Puming Road. The bank to the south is
// relation/19600212 and is already modelled in pudong-tailong.
// https://www.polywuye.com/Product/serviceinfo/1/250
// https://sh.lizihang.com/loupan/597384.html
const level = .118, lobby = 5.62, roof = 73.21, crown = 75.6, floors = 20;
const sides = [-1, 1] as const;

// Each footprint has a surveyed corner at the north-west. Choose the
// long or short wall by compass direction rather than a sorted edge size.
function rectangle(plan: Plan, setback = 0) {
  if (plan.length !== 4) throw Error('Recheck the four sides at Poly One56');
  const [nw, sw, southEnd, northEnd] = plan;
  const ne = between(northEnd, nw, setback / length(northEnd, nw));
  const se = between(southEnd, sw, setback / length(southEnd, sw));
  const x = (nw[0] + sw[0] + se[0] + ne[0]) / 4, z = (nw[1] + sw[1] + se[1] + ne[1]) / 4;
  const w = (length(nw, ne) + length(sw, se)) / 2, d = (length(nw, sw) + length(ne, se)) / 2;
  const angle = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
  const axis = localFace(x, z, angle);
  return {
    w, d, axis, east: front(ne, se), west: front(sw, nw), north: front(nw, ne), south: front(se, sw),
  };
}
type Lot = ReturnType<typeof rectangle>;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const materials = {
    pane: batch(curtain(finish('Grey blue glazing', 0x536e83, .409, .207, .001), 'laminate')),
    foyer: batch(curtain(finish('Club entrance glazing', 0x46575b, .35, .21, .002), 'entrance')),
    clear: batch(architecturalGlass(finish('Balcony guards', 0x819ba3, .334, .178, .003))),
    pale: batch(exteriorFinish(finish('Pale limestone', 0xd2c8b4, .081, .62, .051), 'ashlar')),
    dark: batch(finish('Graphite metal', 0x262f36, .384, .343, .021)),
    trim: batch(exteriorFinish(finish('Silver fascia', 0xadbac1, .447, .347, .074), 'aluminium')),
    bronze: batch(finish('Satin bronze', 0xb48253, .488, .327, .247)),
    floor: batch(exteriorFinish(finish('Paving and roof', 0xa8a49a, .043, .701, .081), 'cladding')),
    hedge: batch(bedding(finish('Terrace planting', 0x425537, .013, .91, .069))),
    light: batch(outlineLight(finish('Soffit lighting', 0xffdb9d, .091, .34, 1.63))),
    red: batch(finish('Entrance runner', 0x84212c, .019, .83, .042)),
  };
  // packedFoliage brightens the shaded branch atlas in the city pass.
  const plant = courtyardTrees(site, 'Forecourt trees', 0x685d91, .017);
  const box = (m: Members, f: Face, u: number, z: number, y: number, w: number, d: number, h: number) =>
    panel(g, f, [w, h, d], [u, y + h / 2, z], m.material);
  function tree(f: Face, u: number, z: number, h: number, species: number, y = .105) {
    plant([...f(u, y, z), h * .323, h * .677, h * .367, h * .316, u + z, species]);
  }
  function planter(f: Face, u: number, z: number, w: number, d: number, h = 0) {
    box(materials.floor, f, u, z, -.25, w, d, .68);
    box(materials.hedge, f, u, z, .43, w - .29, d - .27, .46);
    if (h > 0) tree(f, u, z, h, 2, .68);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, g, box, tree, planter, done };
}
type Kit = ReturnType<typeof kit>;

function transom(k: Kit, f: Face, lo: number, hi: number, left: number, right: number, depth: number) {
  const n = Math.round((right - left) / 1.65);
  sheet(k.foyer, f, lo, hi, left, right, depth, 0, 0, n, 2);
  for (let j = 0; j <= n; j++) {
    const u = left + j * (right - left) / n;
    k.dark.strut(f(u, lo, depth + .044), f(u, hi, depth + .044), .108);
  }
  k.dark.strut(f(left, lo + (hi - lo) * .61, depth + .051),
    f(right, lo + (hi - lo) * .61, depth + .051), .09);
}

function towerLobby(k: Kit, lot: Lot) {
  const { pale, trim, foyer, dark, clear, bronze, light, box } = k;
  const { axis, east: f, west, north, south, w, d } = lot;
  box(k.floor, axis, 0, 0, -.42, w + .47, d + .47, level + .42);
  box(dark, axis, 0, 0, lobby - .19, w + .09, d + .09, .19);
  const end = d / 2 - 1.1;
  for (const edge of [north, south])
    transom(k, edge, level, lobby, 1.23 - w / 2, w / 2 - 1.23, -1.1);
  transom(k, west, level, lobby, -end, end, -1.23);
  transom(k, f, level, lobby, -end, -5.43, -1.23);
  transom(k, f, level, lobby, 5.43, end, -1.23);
  for (const edge of [west, f])
    for (const u of [-23.28, -15.52, -7.76, 7.76, 15.52, 23.28]) {
      box(pale, edge, u, -.467, level, .873, .84, lobby - level);
      box(dark, edge, u, -.467, level, .943, .923, .18);
    }
  box(k.floor, f, 0, 1.61, -.35, 16.17, 3.41, .454);
  box(k.red, f, 0, 1.47, .107, 6.61, 2.88, .037);
  box(dark, f, 0, -3.66, level, 10.87, 5.06, .053);
  box(pale, f, 0, -5.97, level, 10.82, .34, lobby);
  box(foyer, f, 0, -5.72, level, 5.64, .21, 3.71);
  for (const s of sides) {
    box(dark, f, s * 5.43, -3.53, level, .22, 4.65, lobby - level);
    box(bronze, f, s * 3.11, -.1, level, .297, 2.41, 3.16);
    box(bronze, f, s * 1.42, .891, level, .097, .185, 2.83);
    box(dark, f, s * 3.63, -1.2, level, .089, .137, lobby - level);
    box(trim, f, s * 5.94, 1.75, 3.79, .145, 4.13, .261);
    dark.strut(f(s * 5.94, lobby + .52, -.073), f(s * 5.94, 4, 3.57), .081, 6);
    box(bronze, f, s * 2.71, .893, 1.09, .052, .078, .98);
    box(light, f, s * 3.06, -5.76, .233, .133, .079, 3.46);
  }
  sheet(clear, f, level, lobby, -5.47, -3.1, -1.19);
  sheet(clear, f, level, lobby, 3.1, 5.47, -1.19);
  sheet(clear, f, 3.22, lobby, -3.1, 3.1, -1.19);
  sheet(clear, f, level, 3.13, -2.97, -1.32, .79);
  sheet(clear, f, level, 3.13, 1.32, 2.97, .79);
  box(bronze, f, 0, -.11, 2.96, 6.52, 2.52, .328);
  clear.quad(f(-6.08, 3.89, -1.34), f(-6.08, 3.89, 3.81), f(6.08, 3.89, 3.81), f(6.08, 3.89, -1.34));
  box(trim, f, 0, 3.89, 3.75, 12.22, .195, .34);
  for (let j = 0; j < 5; j++)
    box(dark, f, 0, -1.261 + 1.217 * j, 3.779, 12.08, .106, .154);
  for (let j = -4; j <= 4; j++) {
    box(trim, f, j * 1.27, 1.19, 3.722, .079, 5.23, .108);
    for (let i = 0; i < 4; i++) {
      const u = j * 1.27, z = -.653 + 1.217 * i;
      pale.quad(f(u - .46, 3.795, z - .423), f(u + .46, 3.795, z - .423),
        f(u + .46, 3.795, z + .423), f(u - .46, 3.795, z + .423));
      light.quad(f(u - .46, 3.772, z - .423), f(u + .46, 3.772, z - .423),
        f(u + .46, 3.772, z + .423), f(u - .46, 3.772, z + .423));
    }
  }
  const rotor = (a: number, r: number, y: number) => f(Math.cos(a) * r, y, -.075 + Math.sin(a) * r);
  for (let j = 0; j < 3; j++) {
    const a = j * 2 * Math.PI / 3 - .21;
    clear.quad(rotor(a, .056, .211), rotor(a, .056, 2.93), rotor(a, 1.18, 2.93), rotor(a, 1.18, .211));
    bronze.strut(rotor(a, 1.18, .184), rotor(a, 1.18, 2.94), .072);
    for (const y of [.222, 1.14, 2.91]) bronze.strut(rotor(a, .01, y), rotor(a, 1.18, y), .052);
  }
  bronze.strut(f(0, .179, -.075), f(0, 2.98, -.075), .128, 8);
  for (const s of sides) {
    k.planter(f, s * 11, 1.32, 4.72, 1.77);
    k.planter(f, s * 18.74, 1.32, 3.37, 2.09, 4.78);
  }
}

// Deep limestone strips on the east stop just short of each end.
// The two balcony columns return round the corner into the end walls.
function streetElevation(k: Kit, { east: f, d }: Lot) {
  const { pale, pane, dark, clear, trim, box } = k;
  const width = d / 2, shoulder = width - 4.48, pitch = (roof - lobby) / floors;
  sheet(pane, f, lobby, roof, -shoulder, shoulder, -.24, 0, 0, 24, floors);
  for (let i = -12; i <= 12; i++) {
    const u = i * shoulder / 12;
    box(pale, f, u, .047, lobby, .839, .648, roof - lobby);
    if (i === 12) continue;
    for (let j = 0; j < floors; j++) {
      const y = lobby + j * pitch;
      sheet(dark, f, y, y + .59, u + .415, u + shoulder / 12 - .415, -.127);
    }
  }
  for (const s of sides) {
    box(pale, f, (width - .299) * s, .013, lobby, .569, .756, roof - lobby);
    const u = (width + shoulder) * .5 * s;
    sheet(pane, f, lobby, roof, u - 2.24, u + 2.24, -2.13, 0, 0, 3, floors);
    box(dark, f, (shoulder + .175) * s, -1.11, lobby, .21, 2.08, roof - lobby);
    for (let j = 0; j < floors; j++) {
      const y = lobby + j * pitch;
      box(pale, f, u, -.947, y, 4.11, 2.598, .632);
      if (j % 2 === 0) {
        sheet(clear, f, y + .612, y + 1.77, u - 1.86, u + 1.86, .155);
        trim.strut(f(u - 1.86, y + 1.788, .155), f(u + 1.86, y + 1.788, .155), .063);
        for (const dx of [-.93, .93])
          trim.strut(f(u + dx, y + .618, .155), f(u + dx, y + 1.785, .155), .051);
      } else {
        sheet(pane, f, y + .632, y + pitch, u - 1.87, u + 1.87, .079, 0, 0, 3, 1);
        sheet(dark, f, y + .632, y + 1.254, u - 1.87, u + 1.87, .12);
      }
    }
  }
}

// The broad river elevation and the two narrow ends have different
// widths of projecting sill. Join them with a narrow limestone return.
function riverElevation(k: Kit, { west, north, south, w, d }: Lot) {
  const { pane, trim, pale, dark, light, clear, box } = k;
  const pitch = (roof - lobby) / floors;
  for (const edge of [west, north, south]) {
    const river = edge === west;
    const left = river ? -d / 2 : edge === north ? 2.14 - w / 2 : -w / 2;
    const right = river ? d / 2 : edge === south ? w / 2 - 2.14 : w / 2;
    const bays = Math.round((right - left) / 1.49);
    sheet(pane, edge, lobby, roof, left, right, 0, 0, 0, bays, floors);
    for (let j = 1; j < bays; j++) {
      const u = left + j * (right - left) / bays;
      dark.strut(edge(u, lobby, .061), edge(u, roof, .061), .138);
      if (river) trim.strut(edge(u, lobby, .119), edge(u, roof, .119), .074);
    }
    for (let j = 0; j < floors; j++) {
      const y = lobby + j * pitch;
      const u = (left + right) / 2, span = right - left;
      box(dark, edge, u, .039, y, span, .21, .623);
      box(trim, edge, u, .141, y, span, .371, .182);
      sheet(light, edge, y + .039, y + .179, left, right, .35);
    }
    if (river) continue;
    // Half-glazed balcony returns at the ends of the street wall.
    const east = edge === north ? -1 : 1;
    const u = (w / 2 - 1.113) * east, a = u - 1.066, b = u + 1.066;
    box(pale, edge, east * (w / 2 - 2.11), .047, lobby, .331, .375, roof - lobby);
    box(dark, edge, u, -4.09, lobby, 2.26, .241, roof - lobby);
    for (let j = 0; j < floors; j++) {
      const y = lobby + j * pitch;
      sheet(pale, edge, y, y + .629, a, b, .074);
      if (j % 2) sheet(pane, edge, y + .629, y + pitch, a, b, 0, 0, 0, 2, 1);
      else {
        sheet(clear, edge, y + .612, y + 1.77, a, b, .079);
        trim.strut(edge(a, y + 1.788, .079), edge(b, y + 1.788, .079), .063);
      }
    }
  }
  for (const s of sides) {
    box(pale, west, s * (d / 2 - .31), .196, lobby, .62, .467, roof - lobby);
    sheet(k.light, west, lobby, roof, s * (d / 2 - .31) - .069, s * (d / 2 - .31) + .069, .462);
  }
}

function rooftop(k: Kit, { axis, w, d }: Lot, south: boolean) {
  const { dark, pale, trim, box } = k;
  box(dark, axis, 0, 0, roof - .19, w + .49, d + .42, .37);
  for (const s of sides) {
    box(pale, axis, 0, (d / 2 - .064) * s, roof, w, .447, 1.02);
    box(pale, axis, (w / 2 - .061) * s, 0, roof, .435, d - .56, .99);
    box(pale, axis, 0, (d / 2 - .344) * s, crown - .616, w - 1.31, .555, .854);
    box(pale, axis, (w / 2 - .79) * s, 0, crown - .616, .428, d - 1.21, .847);
    for (let j = -3; j <= 3; j++)
      box(dark, axis, 8.21 * s, (d - 2.14) * j / 6, roof + .18, .626, .51, 2.18);
  }
  box(dark, axis, 0, 0, roof + .18, 7.62, 36.96, 1.16);
  for (let j = -3; j <= 3; j++) {
    const z = 6.3 * j;
    for (const s of sides) {
      box(trim, axis, 5.74 * s, z, roof + .185, 2.81, 4.331, 1.02);
      box(dark, axis, 5.74 * s, z, roof + 1.205, 2.41, 3.96, .069);
    }
    box(dark, axis, 0, z, roof + .72, w - 2.561, .42, crown - roof - .74);
  }
  // The two surveyed roof grilles differ. The southern roof has a pale
  // inner grid, while the northern one shows exposed continuous runners.
  for (let j = -4; j <= 4; j++)
    box(south && Math.abs(j) < 4 ? trim : pale, axis, j * 2.061, 0, crown - .159, .836, d - .76, .399);
  for (let j = -6; j <= 6; j++) {
    const z = (d - 1.67) * j / 12;
    box(pale, axis, 0, z, crown + .238, w - 2.19, .413, .287);
    if (south && j !== 6) box(trim, axis, 0, z + 2.08, crown + .241, w - 6.34, .237, .159);
  }
}

function gate(k: Kit, font: Font, approach: Face) {
  const { pale, dark, bronze, floor, trim, clear, light, box } = k;
  // The drive approaches at an angle to the two slabs. These two wings
  // end outside the clear width of service road 1429697418.
  const [x, , z] = approach(99.35, 0, 25.84);
  const f = localFace(x, z, Math.atan2(-12.5, 38.1) + .37 - Math.PI / 2);
  box(pale, f, -7.36, -1.67, -.28, 5.21, 3.42, 3.99);
  box(pale, f, -13.79, -1.71, -.28, 7.69, 3.31, 2.961);
  for (let j = 0; j < 8; j++) box(dark, f, -10.51 - .921 * j, -.051, .33, .13, .194, 1.76);
  printSign(k.g, f, font, '保利', [-6.96, 3.091, .135], 1.42, .622, bronze.material);
  printSign(k.g, f, font, 'One56', [-6.96, 2.423, .136], 2.68, .56, bronze.material, .15);
  box(dark, f, -5.72, .053, 1.1, 1.32, .133, .36);
  printSign(k.g, f, font, '868', [-5.72, 1.27, .141], .746, .204, pale.material);
  box(pale, f, 6.68, -3.45, -.28, 4.12, .39, 3.83);
  for (const u of [4.85, 8.46]) box(pale, f, u, -1.81, -.28, .441, 3.42, 3.68);
  box(floor, f, 6.68, -1.8, 3.4, 4.47, 3.86, .351);
  box(dark, f, 6.68, .36, 2.71, 4.35, 1.36, .171);
  box(light, f, 6.68, .969, 2.64, 4.06, .058, .072);
  sheet(clear, f, 0, 3.41, 4.84, 8.48, -.31);
  box(dark, f, 6.68, -1.49, -.31, 3.47, 2.85, .49);
  box(dark, f, 6.68, -1.31, .118, 3.43, .884, .951);
  box(trim, f, 6.68, -1.31, 1.069, 3.48, .941, .08);
  box(dark, f, 6.68, -.27, .24, .066, .128, 3.18);
  box(dark, f, 6.68, -.27, 2.34, 3.38, .128, .062);
  box(bronze, f, 6.55, -.14, .87, .054, .089, 1.02);
  for (const s of sides) {
    box(pale, f, 4.512 * s, -.061, -.29, .442, .611, 3.97);
    box(bronze, f, 4.274 * s, -1.89, .082, .147, 3.79, .124);
    box(bronze, f, 4.274 * s, -1.89, 2.94, .147, 3.79, .124);
    for (let j = 0; j < 11; j++)
      box(bronze, f, 4.274 * s, -.06 - j * .361, .178, .083, .073, 2.796);
    // The central asphalt strip belongs to the road network. The stone
    // verges, planted shoulders and gate leaves stop outside its width.
    box(floor, f, s * 3.224, -4.33, -.22, 1.606, 26.18, .287);
    for (let j = -8; j <= 4; j++)
      box(dark, f, s * 3.224, 1.946 * j, .067, 1.604, .04, .011);
    k.planter(f, s * 11.36, 1.46, 7.69, 1.86);
    box(k.hedge, f, s * 11.31, 3.421, -.211, 7.66, 2.09, .314);
    box(k.hedge, f, s * 9.13, -10.51, -.221, 9.58, 13.44, .329);
    box(k.hedge, f, s * 4.98, -10.13, .108, 1.16, 12.41, .667);
    for (const [u, v, h, type] of [[9.76, 3.31, 7.47, 2], [7.37, -6.49, 6.62, 1],
      [10.96, -11.03, 8.71, 8], [6.32, -14.93, 5.13, 2]])
      k.tree(f, s * u, v, h + s * .46, type);
  }

  const wall: Face = (u, y, v = 0) => approach(70.63 + v, y, 36.1 - u);
  box(pale, wall, 0, 0, -.24, 7.35, .69, 2.93);
  box(pale, wall, 0, 0, 2.69, 7.64, .793, .155);
  signBacking(dark, wall, 0, 1.491, .441, 6.44, 1.56, .121);
  for (const y of [.78, .898, 1.016, 2.128, 2.246])
    box(trim, wall, 0, .463, y, 6.46, .085, .044);
  printSign(k.g, wall, font, '保利 One56', [0, 1.63, .557], 4.77, .697, pale.material);
  k.planter(wall, 0, 1.341, 7.19, 1.29);
  for (const [u, v] of [[49.3, 26.52], [55.72, 27.61], [61.87, 28.12], [66.7, 31.41]])
    k.planter(approach, u, v, 3.71, 3.23, 7.21 + Math.cos(u));
}

// The diagonal edge of the dark gridded court in the aerial runs
// alongside the lane. It stays flush with the existing city surface.
function forecourt(k: Kit, f: Face) {
  const { dark, trim, clear, floor, light, box } = k;
  const a = f(-4.6, .069, 36.32), b = f(43.28, .069, 36.32);
  const c = f(43.28, .069, 88.44), d = f(-4.6, .069, 39.46);
  dark.quad(a, d, c, b);
  clear.quad(f(-4.6, .088, 36.32), f(-4.6, .088, 39.46), f(43.28, .088, 88.44), f(43.28, .088, 36.32));
  floor.chain([a, b, c, d], .463, 4, true, .134);
  for (let j = 1; j < 22; j++) {
    const x = -4.6 + j * 47.88 / 22;
    trim.strut(f(x, .101, 36.32), f(x, .101, 39.46 + 48.98 * j / 22), j % 4 ? .066 : .192, 4, .044);
  }
  for (let j = 1; j < 24; j++) {
    const z = 36.32 + j * 52.12 / 24;
    const start = -4.6 + Math.max(0, z - 39.46) * 47.88 / 48.98;
    trim.strut(f(start, .117, z), f(43.28, .117, z), j % 4 ? .066 : .184, 4, .041);
  }
  k.planter(f, 18.74, 29.57, 25.12, 2.1);
  for (const x of [1.72, 12.72, 23.72, 34.72]) {
    box(dark, f, x, 33.69, -.21, .273, .273, 1.14);
    box(light, f, x, 33.69, .935, .265, .265, .149);
  }
  for (const x of [18.37, 27.42, 36.47])
    k.planter(f, x, 19.43, 5.49, 3.81, 5.73 + Math.sin(x));
  const greens: Plan[] = [
    [[15.14, -22.9], [17.92, -22.9], [35.84, -4.17], [15.14, -4.17]],
    [[15.14, 5.19], [41.95, 5.19], [54.89, 18.76], [42.35, 27.46], [15.14, 27.46]],
  ];
  for (const ring of greens)
    k.g.extrude({ points: ring.map(([x, z]) => planPoint(f, x, z)) }, -.241, .339, k.hedge.material);
  k.tree(f, 19.3, -16.2, 6.43, 2);
  k.tree(f, 27.1, -8.78, 7.53, 8);
  k.tree(f, 40.7, 10.58, 6.72, 1);
}

// The wider five footprints have a high return around a roof lantern.
// The four narrow ones alternate with these and have a low garden deck.
function lowBuilding(k: Kit, { w, d, axis, west, east, north, south }: Lot, long: boolean) {
  const { pale, dark, trim, pane, clear, floor, bronze, light, box } = k;
  const height = long ? 8.63 : 11.92, levels = long ? 2 : 3;
  const pitch = (height - level) / levels;
  box(floor, axis, 0, 0, -.42, w + .32, d + .31, level + .42);
  for (const edge of [north, south, east, west]) {
    const river = edge === west, entrance = edge === east, flank = !(river || entrance);
    const span = (flank ? w : d) / 2, inset = river ? .91 : .173;
    const bays = Math.round(2 * span / 1.48);
    const bottom = entrance ? level + pitch : level;
    sheet(pane, edge, bottom, height, -span, span, -inset, 0, 0, bays, entrance ? levels - 1 : levels);
    for (let j = 1; j < bays; j++) {
      const u = span * (2 * j / bays - 1);
      dark.strut(edge(u, bottom, .046 - inset), edge(u, height, .046 - inset), .104);
      if (flank && j % 2 === 0) box(pale, edge, u, -.036, level, .476, .396, height - level);
    }
    for (let j = 1; j <= levels; j++) {
      const y = level + j * pitch;
      box(dark, edge, 0, -inset + .052, y - .791, span * 2, .211, .64);
      box(pale, edge, 0, -inset / 2 + .047, y - .378, span * 2, inset + .123, .38);
      if (river && j < levels) {
        sheet(clear, edge, y, y + 1.118, -span + .15, span - .15, .04);
        trim.strut(edge(-span + .15, y + 1.11, .04), edge(span - .15, y + 1.11, .04), .079);
      }
    }
    if (flank) {
      const s = edge === north ? 1 : -1;
      box(pale, edge, s * (span - .437), -.264, level, 1.174, .774, height - level);
      box(pale, edge, s * (long ? 1.93 : 3.31), .037, level, long ? 3.51 : 2.53, .548, height - level);
    } else {
      for (const s of sides)
        box(pale, edge, s * (span - .327), -.39, level, .64, 1.09, height - level);
      sheet(light, edge, height - .446, height - .349, -span, span, .098);
    }
  }

  // Small bronze-framed vestibule opening onto the internal lane.
  const entry = d / 2 - .61;
  for (const s of sides) {
    const u = (entry + 1.08) * s / 2;
    sheet(k.foyer, east, level, level + pitch, u - (entry - 1.08) / 2, u + (entry - 1.08) / 2, -.17);
    box(bronze, east, 1.08 * s, -.037, level, .16, .374, 2.92);
    box(bronze, east, .138 * s, .02, 1.09, .037, .062, .96);
    box(light, east, 1.42 * s, -.042, 1.58, .113, .161, .73);
  }
  sheet(k.foyer, east, level, level + pitch, -1.08, 1.08, -.092, 0, 0, 2, 1);
  box(bronze, east, 0, .231, 2.97, 2.72, 1.16, .159);
  box(floor, east, 0, .379, -.39, 2.51, .819, .51);
  box(floor, west, 0, 1.561, -.37, d - .31, 3.17, .473);
  for (const s of sides) {
    k.planter(west, s * (d / 2 - 1.08), 2.77, 1.39, 1.06);
    box(dark, west, s * 1.113, -.811, level, .096, .209, 2.793);
    box(bronze, west, s * .119, -.726, 1.21, .036, .121, 1.09);
    box(pale, west, s * 1.879, 4.36, -.21, .257, .257, 1.063);
    box(light, west, s * 1.879, 4.36, .853, .236, .236, .18);
  }
  box(dark, west, 0, -.811, 2.826, 2.32, .209, .127);
  box(floor, west, 0, 4.59, -.28, 2.81, 2.94, .351);
  box(floor, west, 0, 8.16, -.29, 2.23, 4.22, .344);
  for (const s of sides) {
    const u = s * (d / 4 + 1.35);
    box(k.hedge, west, u, 6.88, -.26, d / 2 - .6, 6.82, .363);
    box(k.hedge, west, u, 9.66, .103, d / 2 - .67, 1.13, .45);
    box(k.hedge, west, s * (d / 2 + .77), .67, -.28, 1.31, 10.25, .691);
  }
  if (!long) k.tree(west, -3.61, 7.32, 6.18 + Math.cos(axis(0, 0)[0]), 8);
  k.planter(west, long ? -2.35 : 3.36, 6.12, long ? 2.32 : 3.51, 3.08, long ? 4.68 : 6.11);
  box(dark, axis, 0, 0, height - .33, w - .06, d - .06, .33);
  box(floor, axis, 0, 0, height, w - .71, d - .68, .102);
  for (const s of sides) {
    box(pale, axis, 0, (d / 2 - .13) * s, height, w, .263, .46);
    box(pale, axis, (w / 2 - .135) * s, 0, height, .267, d - .51, .46);
  }
  const roofX = long ? 5.61 : 3.63;
  box(pale, axis, roofX, 0, height + .102, 5.12, d - 1.49, .917);
  box(dark, axis, roofX, .11, height + 1.019, 4.61, d - 2.11, .141);
  for (let j = -2; j <= 2; j++)
    box(trim, axis, roofX + j * .88, .11, height + 1.16, .098, d - 2.09, .102);
  if (long) {
    for (let j = -1; j <= 1; j++) {
      const z = j * .91;
      box(pale, axis, -.23, z, height + 1.302, w - .61, .42, .33);
      for (const x of [-w / 2 + .58, w / 2 - .92])
        box(pale, axis, x, z, height + .099, .327, .417, 1.28);
    }
    for (let j = -2; j <= 2; j++) box(dark, axis, -4.23 + j * 1.36, 0, height + .109, 1.09, 3.12, .051);
  } else {
    box(k.hedge, axis, -4.41, .37, height + .11, 5.84, 4.99, .34);
    for (let j = -2; j <= 2; j++)
      box(pale, axis, -4.52 + j * 1.17, 1.17, height + .147, .27, 6.56, .394);
  }
}

const towers: ShanghaiSite[] = [
  { key: 'laobaiduPolyNorth', way: 1429697388, anchor: [817.7, 3479.8] as Point },
  { key: 'laobaiduPolySouth', way: 1429697389, anchor: [850.4, 3557.8] as Point },
].map(({ key, way, anchor }, index) => ({
  key,
  ways: [way],
  build(lots, material, font) {
    const site = block(index === 0 ? 'Poly One56 north' : 'Poly One56 south', anchor, lots, material);
    const k = kit(site), lot = rectangle(site.outline(way));
    towerLobby(k, lot);
    streetElevation(k, lot);
    riverElevation(k, lot);
    rooftop(k, lot, index === 1);
    if (index === 1) {
      const approach = localFace(817.7 - anchor[0], 3479.8 - anchor[1], .37);
      gate(k, font, approach);
      forecourt(k, approach);
    }
    return k.done();
  },
}));

const houses = [
  1429697409, 1429697417, 1429697410, 1429697416, 1429697411, 1429697415, 1429697412, 1429697414, 1429697413,
];

const riverHouses: ShanghaiSite = {
  key: 'laobaiduPolyRiver',
  ways: houses,
  build(lots, material) {
    const site = block('Poly One56 river houses', [792.3, 3552.6], lots, material);
    const k = kit(site);
    for (const way of houses) {
      const plan = site.outline(way), long = length(plan[0], plan[3]) > 20;
      // The NE corner of the last narrow house overlaps the surveyed
      // carriageway by 0.3 m. Recess these four entries along their long
      // axes, keeping the riverside wall and the lane exactly in place.
      lowBuilding(k, rectangle(plan, long ? 1.74 : 0), long);
    }
    return k.done();
  },
};

export const polyOne56: ShanghaiSite[] = [...towers, riverHouses];
