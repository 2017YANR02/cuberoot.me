import { block, front, length, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 济阳二村, 耀华路550弄. The survey for the neighbouring No.35 shows
// stair 92 west of 91 immediately north of the school, both in one slab.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// https://www.pudong.gov.cn/zwgk/xqjy-jyjzdgz/2025/105/340083.html
// The south face is just beyond the red school in the aerial photograph.
// https://i.ifeng.com/c/8WMU9AtDG52
// https://news.xinmin.cn/2022/09/24/32236750.html
// Match the survey's common height label (17.990). The section at No.35
// supplies an estimate for the 2.8 m storeys and ridge above the slab.
const way = 862247239;
const floors = 6, pitch = 2.8, first = .46, eaves = first + 16.77, ridge = first + 19.47;
type Site = ReturnType<typeof block>;

function palette({ g, finish }: Site) {
  return {
    plaster: new Members(g, exteriorFinish(finish('Cream render', 0xe4dfd0, .04, .86, .024), 'dash')),
    red: new Members(g, exteriorFinish(finish('Ochre base', 0xa65945, .04, .82, .016), 'dash')),
    clay: new Members(g, exteriorFinish(finish('Pantiles', 0x963d2d, .02, .79, .009), 'tile')),
    frame: new Members(g, finish('Silver frames', 0xc7c7bd, .32, .46, .028)),
    dark: new Members(g, finish('Reveals and ironwork', 0x3f4144, .26, .57, .019)),
    window: new Members(g, curtain(finish('Casements', 0x526374, .26, .22, .002), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('Outer sash', 0x8094a3, .18, .21, .002))),
    warm: new Members(g, finish('Lamplight', 0xffd59c, .02, .59, .59)),
    cool: new Members(g, finish('Kitchen light', 0xcfdee9, .04, .47, .31)),
  };
}
type Palette = ReturnType<typeof palette>;

const sheet = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number) =>
  m.quad(f(x - w/2, y, z), f(x + w/2, y, z), f(x + w/2, y + h, z), f(x - w/2, y + h, z));

// One UV cell per pane and storey. Openings have a deep dark reveal, a
// partially drawn shade inside selected panes and a separate outer sash.
function casement(m: Palette, f: Face, x: number, y: number, z: number, w: number, h: number,
  panes: number, floor: number, id: number) {
  const l = x - w / 2, r = x + w / 2, t = y + h;
  const s = id * 5;
  sheet(m.dark, f, x, y - .07, z, w + .15, h + .14);
  // Fold the sides and head back to the glazing. Thin flat mullions alone
  // leave open strips of sky when the projecting rooms are seen obliquely.
  const front = z + .087;
  m.frame.quad(f(l, y, z), f(l, t, z), f(l, t, front), f(l, y, front));
  m.frame.quad(f(r, y, front), f(r, t, front), f(r, t, z), f(r, y, z));
  m.dark.quad(f(l, t, z), f(r, t, z), f(r, t, front), f(l, t, front));
  m.window.quad(f(r, y, z + .024), f(r, t, z + .024), f(l, t, z + .024), f(l, y, z + .024),
    s + panes, floor, s, floor + 1);
  const seed = Math.sin(id * 35.684 + floor * 371.32) * 2315.71;
  const hash = Math.floor((seed - Math.floor(seed)) * 101);
  if (hash < 43) {
    const width = w / panes;
    const count = Math.min(panes, 1 + hash % (panes > 3 ? 3 : 2));
    const start = Math.floor(hash / 3) % (panes - count + 1);
    const shade = hash < 24 ? m.warm : hash < 34 ? m.cool : m.frame;
    for (let j = 0; j < count; j++) {
      const u = l + (start + j + .5) * width;
      const dh = h * (.48 + .098 * (hash % 5) + .046 * (j % 2));
      sheet(shade, f, u, t - dh, z + .039, width - .083, dh);
      if (count > 1 && j === 0) sheet(m.dark, f, u - width * .27, t - dh, z + .051, .07, dh);
    }
  }
  sheet(m.clear, f, x, y, z + .067, w, h);
  for (let i = 0; i <= panes; i++) {
    const a = l + w * i / panes;
    sheet(m.frame, f, a, y - .022, z + .085, i === 0 || i === panes ? .082 : .05, h + .052);
  }
  sheet(m.frame, f, x, t - .025, z + .086, w + .1, .069);
  sheet(m.frame, f, x, t - .37, z + .086, w, .042);
  m.frame.strut(f(l - .108, y - .025, z + .072), f(r + .108, y - .025, z + .072), .122, 4, .084);
}

function condenser(m: Palette, site: Site, f: Face, x: number, y: number) {
  panel(site.g, f, [.74, .56, .34], [x, y, .23], m.frame.material);
  const centre = f(x - .074, y, .412);
  const rim = (i: number) => f(x - .074 + .213 * Math.cos(i * Math.PI / 5), y + .213 * Math.sin(i * Math.PI / 5), .411);
  for (let i = 0; i < 10; i++) m.dark.triangle(centre, rim(i), rim(i + 1));
  for (let i = -1; i <= 1; i++) sheet(m.frame, f, x - .074, y + i * .094, .42, .37, .018);
  for (const side of [-1, 1]) {
    const u = x + side * .24;
    m.dark.strut(f(u, y - .29), f(u, y - .29, .41), .036);
  }
}

// South sunrooms project to the south edge of the surveyed rectangle.
// The two homes in each stair pair face each other across the drying racks.
function sunrooms(site: Site, m: Palette, f: Face) {
  for (const [j, x] of [-8.28, 8.28].entries()) {
    for (const sign of [-1, 1]) {
      const unit = j * 2 + (sign + 1) / 2;
      const bay = x + sign * 5.48, room = x + sign * 1.88, width = 4.39;
      for (let k = 0; k < floors; k++) {
        const y = first + k * pitch, band = k < 2 ? m.red : m.plaster;
        const w = width - .33, low = .82 + .055 * ((k * 7 + unit) % 3);
        const deep = (k + unit * 2) % 7 === 4;
        panel(site.g, f, [width + .11, .185, 1.68], [bay, y + .017, .81], m.plaster.material);
        panel(site.g, f, [width, low - .06, 1.57], [bay, y + low / 2, .776], band.material);
        panel(site.g, f, [width, .25, 1.59], [bay, y + 2.58, .772], band.material);
        casement(m, f, bay, y + low, deep ? .32 : 1.504, w, 2.46 - low,
          (k + unit) % 3 === 0 ? 5 : 4, k, unit + 2);
        for (const side of [-1, 1]) {
          const edge = bay + side * width / 2;
          panel(site.g, f, [.164, 1.69, .155], [edge - side * .085, y + 1.64, 1.488], band.material);
          const end: Face = (u, h, d = 0) => f(edge + side * d, h, .77 - side * u);
          casement(m, end, 0, y + low, -.033, 1.25, 2.446 - low, 2, k, 20 + unit);
        }
        if (deep) {
          for (let n = -6; n <= 6; n++) {
            const u = bay + n * .295;
            sheet(m.dark, f, u, y + low, 1.564, .034, .43);
          }
          m.dark.strut(f(bay - w/2, y + low + .41, 1.56), f(bay + w/2, y + low + .41, 1.56), .064);
        }
        casement(m, f, room, y + .91, .017, 2.04, 1.5, 3, k, unit + 12);
        if ((k + unit * 4) % 5 !== 0) condenser(m, site, f, room + sign * .85, y + .49);
        if (k && (k + unit) % 4 !== 3) {
          for (const s of [-1, 1]) {
            const u = bay + 1.47 * s;
            m.dark.strut(f(u, y + 2.51, 1.55), f(u, y + 2.06, 2.47), .042);
          }
          for (const z of [2.03, 2.39]) {
            const h = y + 2.51 - (z - 1.55) * .45 / .92;
            m.frame.strut(f(bay - 1.75, h, z), f(bay + 1.75, h, z), .046);
          }
        }
      }
    }
  }
}

function stairSide(site: Site, m: Palette, f: Face) {
  // Looking from the north, the eastern entry (91) is on the left.
  for (const [i, x] of [-8.34, 8.34].entries()) {
    panel(site.g, f, [3.17, eaves - .31, .66], [x, (eaves + .29) / 2, .267], m.red.material);
    for (let k = 0; k < floors; k++) {
      const y = first + k * pitch;
      if (k > 0) casement(m, f, x, y + .025, .621, 1.55, 1.45, 3, k, i + 32);
      for (const sign of [-1, 1]) {
        const id = 38 + 4 * i + sign;
        casement(m, f, x + sign * 3.08, y + 1.23, .032, 1.26, 1.175, 2, k, id);
        const u = x + sign * 6.29;
        casement(m, f, u, y + .91, .031, 1.95, 1.48, 3, k, id + 12);
        if ((k * 3 + i + sign) % 4 === 0) condenser(m, site, f, u - sign, y + .51);
        if (k === 0) {
          for (let j = -4; j <= 4; j++) sheet(m.dark, f, u + j * .209, y + .87, .19, .022, 1.56);
          for (const h of [1.17, 1.99]) sheet(m.dark, f, u, y + h, .193, 2.04, .031);
        }
      }
    }
    // Inner double door, sidelights, concrete hood and low entrance steps.
    sheet(m.dark, f, x, .4, .63, 2.26, 2.54);
    for (const off of [-.455, .455]) {
      sheet(m.frame, f, x + off, .5, .656, .87, 2.31);
      sheet(m.dark, f, x + off, .64, .702, .72, .6);
      sheet(i ? m.cool : m.warm, f, x + off, 1.39, .704, .71, 1.24);
      sheet(m.clear, f, x + off, 1.39, .72, .7, 1.22);
      sheet(m.dark, f, x + off * .26, 1.28, .74, .057, .63);
    }
    panel(site.g, f, [3.54, .18, 1.91], [x, 3.007, 1.39], m.plaster.material);
    panel(site.g, f, [3.61, .084, 1.97], [x, 3.134, 1.39], m.dark.material);
    panel(site.g, f, [.94, .053, .26], [x, 2.901, 1.36], m.warm.material);
    for (const sign of [-1, 1]) {
      m.frame.strut(f(x + sign * 1.48, 3.77, .571), f(x + sign * 1.48, 3.13, 2.19), .054);
    }
    for (let n = 0; n < 3; n++) {
      panel(site.g, f, [2.83, .147, .63], [x, .443 - n * .14, .83 + n * .6], m.frame.material);
    }
  }
}

function pipe(m: Palette, f: Face, x: number, gutter: number) {
  const d = .125;
  m.frame.chain([f(x, eaves - .12, gutter), f(x, eaves - .35, gutter - .19),
    f(x, eaves - .48, d), f(x, .73, d), f(x, .34, d + .33)], .116, 6);
  for (let i = 0; i < floors; i++) {
    const y = first + pitch * i + .37;
    m.dark.strut(f(x, y, d), f(x, y + .061, d), .147, 6);
  }
}

function flank(m: Palette, f: Face, sign: number, half: number, depth: number) {
  const side: Face = (u, y, d = 0) => f(sign * (half + d), y, -depth / 2 - sign * u);
  // The broad, pale end facing Jiyang Park remains mostly unbroken.
  for (const x of [-1, 1]) {
    pipe(m, side, x * (depth/2 - .58), .41);
    sheet(m.plaster, side, x * (depth/2 - .19), .32, .014, .24, eaves - .53);
  }
  for (let i = 0; i < floors; i++) {
    const y = first + pitch * i;
    sheet(m.frame, side, 0, y - .034, .019, depth, .04);
    if (sign > 0) casement(m, side, depth/2 - 2.14, y + 1.01, .026, 1.25, 1.29, 2, i, 57);
  }
}

// The dormers rise out of the slope at the stair centres. Extend each
// sloping side into the roof until its ridge intersects the pantiles.
function dormer(m: Palette, face: Face, centre: number, w: number, h: number, rise: number, run: number) {
  const f: Face = (u, y, d = 0) => face(centre + u, eaves + y, d + .052);
  const half = w / 2, peak = h + rise;
  sheet(m.plaster, f, 0, -.075, 0, w, h + .075);
  m.plaster.triangle(f(-half, h), f(half, h), f(0, peak));
  for (const sign of [-1, 1]) {
    const a = f(sign * half, -.02), b = f(sign * half, h), c = f(sign * half, h, -run);
    const p = f(sign * (half + .086), h, .147), q = f(sign * (half + .086), h, -run);
    const r = f(0, peak + .106, -run), s = f(0, peak + .106, .147);
    if (sign === 1) {
      m.plaster.triangle(a, c, b);
      m.clay.quad(p, q, r, s);
    } else {
      m.plaster.triangle(a, b, c);
      m.clay.quad(s, r, q, p);
    }
    m.plaster.strut(p, s, .135);
  }
  sheet(m.frame, f, 0, .164, .017, w * .56, h * .747);
  sheet(m.dark, f, 0, .248, .031, w * .49, h * .572);
  for (let n = 0; n < 4; n++) {
    sheet(m.frame, f, 0, .294 + n * .134 * h, .046, w * .5, .051);
  }
}

function roof(site: Site, m: Palette, f: Face, half: number, depth: number) {
  const a = half + .41, b = (depth + 1.91 + .97) / 2, hip = a - 2.56;
  const centre = 1.91 - b;
  const p: Face = (u, y, d = 0) => f(u, y, d + centre);
  panel(site.g, p, [2 * a, .278, 2 * b], [0, eaves - .142, 0], m.plaster.material);
  const sw = p(-a, eaves, b), se = p(a, eaves, b), ne = p(a, eaves, -b), nw = p(-a, eaves, -b);
  const west = p(-hip, ridge), east = p(hip, ridge);
  m.clay.quad(sw, se, east, west);
  m.clay.quad(ne, nw, west, east);
  m.clay.triangle(nw, sw, west);
  m.clay.triangle(se, ne, east);
  m.clay.chain([nw, west, sw], .168, 6);
  m.clay.chain([se, east, ne], .168, 6);
  m.clay.strut(west, east, .219, 8);
  m.dark.chain([sw, se, ne, nw], .097, 4, true);
  // A thin raised nose on each course also reads on exports without the
  // pantile shader. The hip lines trim every row at both ends.
  for (let j = 1; j < 22; j++) {
    const t = j / 22, y = eaves + t * (ridge - eaves);
    const w = a + (hip - a) * t, z = b * (1 - t);
    const corners = [[-w, z], [w, z], [w, -z], [-w, -z]];
    for (let k = 0; k < 4; k++) {
      const [x0, z0] = corners[k], [x1, z1] = corners[(k + 1) % 4];
      m.clay.quad(p(x0, y - .007, z0), p(x1, y - .007, z1), p(x1, y + .029, z1), p(x0, y + .029, z0));
    }
  }
  for (const sign of [-1, 1]) {
    const end: Face = (u, y, d = 0) => p(sign * u, y, sign * (b + d));
    // The two smaller gables over the south sunrooms read as a pair in
    // the aerial. The larger roof returns above the stairs face the lane.
    for (const x of [-8.34, 8.34]) {
      if (sign > 0) dormer(m, end, x, 2.25, .91, .69, 5.4);
      else dormer(m, end, x, 2.69, 1.16, .74, 6.17);
    }
    m.frame.strut(end(-a, eaves - .092, .052), end(a, eaves - .092, .052), .147, 6);
  }
}

export const bankY05: ShanghaiSite = {
  key: 'bankY05', ways: [way],
  build(lots, material) {
    const site = block('Jiyang No.2 park south pair', [-2208, 9159], lots, material);
    const m = palette(site), plan = site.outline(way);
    const edge = front(plan[2], plan[3]), half = length(plan[2], plan[3]) / 2;
    const depth = (length(plan[0], plan[3]) + length(plan[1], plan[2])) / 2 - 2.31;
    const south: Face = (u, y, d = 0) => edge(u, y, d - 1.64);
    const north: Face = (u, y, d = 0) => south(-u, y, -depth - d);
    site.g.extrude({ points: plan }, -.51, .83, m.frame.material);
    const band = first + pitch * 2;
    panel(site.g, south, [2 * half, band - .279, depth], [0, (band + .279) / 2, -depth / 2], m.red.material);
    panel(site.g, south, [2 * half, eaves - band, depth], [0, (band + eaves) / 2, -depth / 2], m.plaster.material);
    sunrooms(site, m, south);
    stairSide(site, m, north);
    for (const sign of [-1, 1]) {
      flank(m, south, sign, half, depth);
      pipe(m, north, sign * (half - .43), .97);
      pipe(m, south, sign * 8.28, 1.91);
    }
    roof(site, m, south, half, depth);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
