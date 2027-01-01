import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { bedding } from './space-shanghai-garden';
import { huabinEntries } from './space-shanghai-huabin-gate-plan';
import { huabinCanopy, huabinHouses, huabinLobbyDepth, huabinSteps } from './space-shanghai-huabin-homes-plan';
import { galleryLight } from './space-shanghai-jinmao-light';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The doors, lights, brickwork and supporting slabs belong to the houses.
// Here the aerial view supplies the shallow roof pans and planting between
// entrances. Small finishes are estimates. See references/huabin-gate.md.
const anchor: Point = [-5110, 12410];

function palette({ g, finish }: ReturnType<typeof block>, plot: Plot) {
  return {
    roof: new Members(g, plot.surface('Pale canopy tops', 'concrete', 0xb1a9a5, .054, .81, .075)),
    zinc: new Members(g, finish('Drip edges', 0xbec1b8, .371, .426, .066)),
    shade: new Members(g, finish('Dark reveals', 0x443d37, .132, .652, .052)),
    soffit: new Members(g, regentFinish(finish('Ivory lining', 0xf0e7d7, .062, .715, .27), 'solid')),
    opal: new Members(g, galleryLight(finish('Porch diffusers', 0xffe8bf, .052, .462, 1.19))),
    granite: new Members(g, plot.surface('Step edging', 'concrete', 0xb5a99a, .071, .77, .066)),
    kerb: new Members(g, plot.surface('Planter walls', 'concrete', 0x72655d, .04, .83, .05)),
    hedge: new Members(g, bedding(finish('Low planting', 0x485d35, .024, .9, .053))),
  };
}
type Palette = ReturnType<typeof palette>;
const soffitStart = huabinLobbyDepth - .03;
const soffitY = huabinCanopy.bottom - .0225;

// A shallow common vestibule in the external projection. Stop short of
// the original facade. The UV channels carry ambient and warm lamp return
// through Blender, so these small openings need no dynamic point lights.
function vestibule(f: Face, half: number, m: Palette, variation: number) {
  const d = huabinLobbyDepth, floor = huabinSteps[0].top, ceiling = soffitY;
  const rear = .13, end = soffitStart, left = -1.555, right = 1.555;
  const portal = (variation - 1) * .142;
  const horizontal = (batch: Members, a: number, b: number, z0: number, z1: number, h: number) =>
    batch.quad(f(a,h,z1), f(b,h,z1), f(b,h,z0), f(a,h,z0));
  const overhead = (batch: Members, a: number, b: number, z0: number, z1: number, y: number,
    daylight = .73, warm = .12) => batch.quad(f(a,y,z0), f(b,y,z0), f(b,y,z1), f(a,y,z1),
    daylight, warm, daylight, warm);

  // Stone panels end behind the brick door posts. The brighter head of
  // the opening is immediately below a concealed light in the ceiling.
  for (const side of [-1, 1]) {
    const inward: Face = (u, y, out = 0) => f(side * (right - out), y, side * u);
    const [a, b] = side > 0 ? [rear, end] : [-end, -rear];
    sheet(m.soffit, inward, floor, ceiling, a, b, 0, .57, .021, .68, .245);
    sheet(m.kerb, inward, floor, floor + .158, a, b, .008);
    sheet(m.zinc, inward, 1.052, 1.076, a, b, .016);
    const [p, q] = side < 0 ? [left, portal - .687] : [portal + .687, right];
    sheet(m.soffit, f, floor, 1.877, p, q, rear, .76, .018, .76, .176);
    sheet(m.soffit, f, 1.877, 2.473, p, q, rear, .76, .176, .76, .525);
    sheet(m.kerb, f, floor, floor + .158, p, q, rear + .007);
    sheet(m.zinc, f, 1.052, 1.076, p, q, rear + .009);
    const jamb = portal + side * .688;
    sheet(m.zinc, f, floor, 2.407, jamb - .034, jamb + .034, rear + .024);
    sheet(m.shade, f, floor, 2.407, jamb - .05, jamb + .05, rear + .017);
    // The stone plinth and its slim cap turn the corner below the lamps.
    const [l, r] = side > 0 ? [1.65, half] : [-half, -1.65];
    sheet(m.kerb, f, floor, floor + .219, l, r, d - .009);
    sheet(m.granite, f, floor + .218, floor + .241, l, r, d - .006);
    const outside: Face = (u, y, out = 0) => f(side * (half + out), y, -side * u);
    const [a0, b0] = side > 0 ? [-d + .011, -.006] : [.006, d - .011];
    sheet(m.kerb, outside, floor, floor + .219, a0, b0, .004);
    sheet(m.granite, outside, floor + .218, floor + .241, a0, b0, .009);
    const u = side * 1.917;
    for (const y of [1.975, 2.385]) sheet(m.zinc, f, y - .013, y + .013, u - .064, u + .064, d + .061);
  }
  sheet(m.kerb, f, floor, 2.389, portal - .686, portal + .686, rear + .003);
  sheet(m.shade, f, floor, 2.39, portal - .013, portal + .013, rear + .008);
  sheet(m.zinc, f, 2.322, 2.407, portal - .73, portal + .73, rear + .027);
  sheet(m.soffit, f, 2.407, 2.473, portal - .694, portal + .694, rear, .78, .46, .78, .525);
  sheet(m.soffit, f, 2.473, ceiling, left, right, rear, .76, .525, .76, .783);
  sheet(m.opal, f, 2.494, 2.543, left + .016, right - .016, rear + .013);
  overhead(m.soffit, left, right, rear, end, ceiling, .815, .32);
  horizontal(m.granite, left, right, rear, end + .032, floor + .007);

  // One corner planter sits against the wider panel. Keep it well within
  // the shallow vestibule and out of the central path behind the glass.
  if (variation !== 1) {
    const x = portal > 0 ? -1.192 : 1.192;
    const at = (a: number, r: number, y: number) => f(x + r * Math.cos(a), y, .596 + r * Math.sin(a));
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = a + Math.PI / 4;
      m.kerb.quad(at(a,.154,.201), at(a,.213,.664), at(b,.213,.664), at(b,.154,.201));
      m.shade.triangle(at(a,.213,.664), at(0,0,.658), at(b,.213,.664));
      const h = 1.185 + .206 * Math.cos(i * 2.39);
      const spread = i < 4 ? .33 : -.33;
      m.hedge.quad(at(a,.034,.618), at(a-spread,.191,h-.174), at(a,.279,h), at(a+spread,.191,h-.174));
    }
  }

  // A ribbed mat stays flush with the top step. Hide the light source
  // behind a slender lip above it, leaving only the underside visible.
  horizontal(m.shade, -.927, .927, d + .105, d + .819, floor + .008);
  for (let i = 0; i < 10; i++) {
    const z = d + .134 + .069 * i;
    horizontal(m.kerb, -.902, .902, z, z + .029, floor + .011);
  }
  for (const side of [-1,1]) {
    const x = side * .828;
    overhead(m.shade, x - .425, x + .425, 2.009, 2.167, ceiling - .004);
    overhead(m.opal, x - .39, x + .39, 2.027, 2.149, ceiling - .008);
  }
}

function porch(f: Face, half: number, m: Palette) {
  // The supporting slab closes the canopy. Keep only the exposed faces
  // behind the drip edges, including the thin seam across the front.
  const { front, bottom, top, overhang } = huabinCanopy;
  const span = 2 * (half + overhang);
  const w = span / 2 - .042, h = top + .0245;
  m.roof.quad(f(-w,h,front-.035), f(w,h,front-.035), f(w,h,-.008), f(-w,h,-.008));
  box(f, m.zinc, 0, top + .031, front - .015, span + .025, .082, .106);
  sheet(m.zinc, f, bottom + .021, bottom + .042, -span / 2, span / 2, front + .024);
  for (const side of [-1, 1]) {
    box(f, m.zinc, side * (span / 2 - .03), top + .03, front / 2 - .04, .091, .084, front - .064);
    const edge: Face = (u, y, out = 0) => f(side * (span / 2 + out), y, front / 2 - side * u);
    sheet(m.shade, edge, bottom + .001, bottom + .267, -front / 2, front / 2, .012);
    sheet(m.zinc, edge, top - .114, top - .016, -front / 2, front / 2, .019);
  }
  // Recess the joints between narrow underside panels. The small lip
  // catches the existing dark fascia when looking up from the path.
  const pitch = (span - .06) / 12, start = soffitStart;
  const edge = front + .015, under = soffitY;
  box(f, m.shade, 0, bottom - .0075, (edge + start) / 2, span, .022, edge - start);
  for (let j = 0; j < 12; j++) {
    const u = (j - 5.5) * pitch;
    m.soffit.quad(f(u - pitch / 2, under, start), f(u + pitch / 2 - .012, under, start),
      f(u + pitch / 2 - .012, under, front - .031), f(u - pitch / 2, under, front - .031),
      .695, .165, .955, .165);
  }
  // Two narrow abrasive inserts per granite nosing. Register both treads
  // in the terrain even when the detail mesh is outside its draw range.
  for (const { overhang, top, end } of huabinSteps) {
    const w = half + overhang;
    box(f, m.granite, 0, top - .023, end - .085, w * 2 + .014, .052, .205);
    for (const z of [end - .085, end - .041]) {
      const h = top + .006;
      m.shade.quad(f(-w + .04, h, z), f(w - .04, h, z),
        f(w - .04, h, z - .017), f(-w + .04, h, z - .017));
    }
  }
  const lip = huabinSteps[0];
  // Warm return beneath the canopy fades towards the exposed nosing.
  // Leave open joints so the underlying stone separates the slabs.
  for (let j = -4; j < 4; j++) {
    const size = (half + lip.overhang) / 4, a = j * size + .005, b = (j + 1) * size - .005;
    const end = lip.end - .19, h = lip.top + .005;
    const lift = Math.abs(j + .5) > 2 ? .129 : .31;
    m.soffit.quad(f(b,h,end), f(b,h,huabinLobbyDepth), f(a,h,huabinLobbyDepth), f(a,h,end),
      .813, .046, .813, lift);
  }
}

export const huabinEntryDetails: ShanghaiSite[] = [{
  key: 'huabinEntryDetails', ways: [], requires: huabinHouses.map(h => h.way),
  build(lots, material, font) {
    const site = block('Huabin Jiayuan entrance courts', anchor, lots, material);
    const bedsPlot = new Plot(material, font, 0, 0, 'Huabin entrance planting');
    const m = palette(site, bedsPlot);
    const plants = new Plants(bedsPlot);
    for (const { point, angle, half, beds, racks, i, house } of huabinEntries) {
      const [x, z] = point(0, 0);
      const f = localFace(x - anchor[0], z - anchor[1], angle);
      porch(f, half, m);
      vestibule(f, half, m, (house.way + i) % 3);
      for (const { x, z, w, d, height } of beds) {
        box(f, m.kerb, x, .093, z, w - .058, .288, d - .058);
        box(f, m.granite, x, .268, z, w, .071, d);
        box(f, m.hedge, x, .331, z, w - .211, .072, d - .22);
        const count = w > 2.5 ? 3 : 2;
        for (let j = 0; j < 2 * count; j++) {
          const u = x + (j % count - (count - 1) / 2) * (w - .28) / count;
          const v = z + (j < count ? -.395 : .395);
          const h = height - .33 + .057 * Math.sin(3.1 * x + i + j * 5.7);
          plants.bush(...f(u, .32, v), Math.min(.517, w / count * .555), h, j === i % count);
        }
      }
      for (const { x, z, w, d, height } of racks) {
        const a = z - (d - w) / 2, b = z + (d - w) / 2;
        m.zinc.chain([f(x, -.04, a), f(x, height - .133, a), f(x, height - w / 2, a + .115),
          f(x, height - w / 2, b - .115), f(x, height - .133, b), f(x, -.04, b)], w, 6);
        m.zinc.strut(f(x, .325, a), f(x, .325, b), .03, 5);
      }
    }
    for (const item of Object.values(m)) item.flush();
    plants.flush();
    site.g.group.add(...bedsPlot.finish().children);
    return site.group();
  },
}];
