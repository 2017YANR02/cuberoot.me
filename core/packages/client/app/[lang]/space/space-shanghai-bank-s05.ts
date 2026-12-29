import { DoubleSide } from 'three';
import { between, block, front, length, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 耀华璟耀 11-3, northeast slab. Planning number 3# appears on the
// published plan. The NYU residences further south use street numbers.
// https://m.thepaper.cn/newsDetail_forward_20726287 (plan and aerial)
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// https://notice.10jqka.com.cn/api/pdf/cea23689be182348.pdf#page=70
// 32 floors. The as-built gable slots, recessed loggias and equipment
// screens follow the photographs. The dimensions below are estimates.
const way = 1269024712, levels = 32, lobby = 5.35, pitch = 3;
const roof = lobby + (levels - 1) * pitch;
type Site = ReturnType<typeof block>;

function palette({ g, finish }: Site) {
  const light = (role: string, color: number, glow: number) => {
    const m = finish(role, color, .04, .53, glow);
    m.side = DoubleSide;
    return new Members(g, m);
  };
  return {
    wall: new Members(g, exteriorFinish(finish('Warm precast', 0xccc6b9, .06, .72, .021), 'cladding')),
    band: new Members(g, finish('Ivory sill edges', 0xddd7ca, .08, .61, .038)),
    room: new Members(g, curtain(finish('Apartment glazing', 0x40566a, .32, .22, .003), 'apartment')),
    rail: new Members(g, architecturalGlass(finish('Balustrades', 0x77909b, .19, .18, .002))),
    ink: new Members(g, finish('Window frames', 0x272a30, .24, .43, .017)),
    gray: new Members(g, finish('Service stacks', 0x42474d, .18, .49, .027)),
    zinc: new Members(g, finish('Pewter grille', 0x80868a, .47, .41, .038)),
    deck: new Members(g, finish('Roof membrane', 0x799486, .035, .83, .009)),
    warm: light('Tungsten curtains', 0xffd59c, .56),
    cool: light('Cool shades', 0xcfdee9, .33),
  };
}
type Palette = ReturnType<typeof palette>;

const sheet = (m: Members, f: Face, a: number, b: number, lo: number, hi: number, d: number) =>
  m.quad(f(a, lo, d), f(b, lo, d), f(b, hi, d), f(a, hi, d));

// Return the open back of a projecting horizontal band into the window
// recess. Both reveals are visible from the low West Bund camera.
function sill(m: Palette, f: Face, a: number, b: number, y: number, h: number,
  back: number, nose: number, face = m.band) {
  const low = y - h * .48, high = low + h;
  sheet(face, f, a, b, low, high, nose);
  m.wall.quad(f(a, high, nose), f(b, high, nose), f(b, high, back), f(a, high, back));
  m.gray.quad(f(b, low, nose), f(a, low, nose), f(a, low, back), f(b, low, back));
}

// A UV cell is one lite on one floor. The apartment shader groups five
// lites into a home. Keep offsets distinct across adjoining elevations.
function stack(m: Palette, f: Face, left: number, right: number, d: number, panes: number, seed: number) {
  const s = seed * 5;
  m.room.quad(f(right, lobby, d), f(right, roof, d), f(left, roof, d), f(left, lobby, d),
    s + panes, 0, s, levels - 1);
  const w = (right - left) / panes;
  for (let j = 0; j <= panes; j++) {
    const x = left + j * w;
    m.ink.strut(f(x, lobby, d + .044), f(x, roof, d + .044), j && j < panes ? .074 : .131);
  }
  // A partially drawn blind sits between the internal daylight plane and
  // the outer pane. Neighbouring stacks have independent occupied floors.
  for (let k = 0; k < levels - 1; k++) {
    const phase = Math.sin(k * 37.91 + seed * 71.84) * 4531.211;
    const hash = Math.floor((phase - Math.floor(phase)) * 61);
    if (hash > 15) continue;
    const x = left + (hash % (panes - 1)) * w;
    const top = lobby + (k + 1) * pitch - .58;
    const blind = hash < 8 ? m.warm : hash < 12 ? m.cool : m.zinc;
    sheet(blind, f, x + .08, x + w - .08, top - .94 - hash % 4 * .23, top, d + .026);
    if (hash % 4 === 0) sheet(blind, f, x + w + .08, x + 2 * w - .08, top - 1.32, top, d + .027);
  }
  sheet(m.rail, f, left, right, lobby, roof, d + .09);
}

function southWall(site: Site, m: Palette, f: Face, half: number) {
  const west = -half + 5.55, start = west + 1.04, end = half - 1.19;
  const unit = (end - start) / 4, inset = 1.98;
  // Independent dark window column on the western edge of the main frame.
  stack(m, f, -half + .36, west - .22, -.44, 5, 1);
  for (const [a, b] of [[west, start], [end, half]]) {
    panel(site.g, f, [b - a, roof + .76, 1.67], [(a + b) / 2, (roof + 1.1) / 2, -.55], m.wall.material);
  }
  for (let j = 0; j < 4; j++) {
    const a = start + j * unit + inset, b = start + (j + 1) * unit - inset;
    stack(m, f, a, b, -.18, 6, j * 3 + 4);
    for (const x of [a, b]) {
      const p = f(x, lobby, -.23), q = f(x, lobby, -1.34);
      const r = f(x, roof, -1.34), s = f(x, roof, -.23);
      if (x === a) m.gray.quad(s, r, q, p);
      else m.gray.quad(p, q, r, s);
    }
    for (let k = 0; k < levels - 1; k++) {
      const y = lobby + k * pitch;
      m.ink.strut(f(a, y + 1.055, -.107), f(b, y + 1.055, -.107), .068);
    }
  }
  // Three full and two half loggias. A recessed condenser bay interrupts
  // the glass between adjacent doors.
  for (let j = 0; j <= 4; j++) {
    const x = start + unit * j, a = j ? x - inset : x, b = j < 4 ? x + inset : x;
    const middle = j > 0 && j < 4;
    stack(m, f, a, b, -1.31, middle ? 4 : 2, j + 19);
    if (middle) sheet(m.ink, f, x - .46, x + .46, lobby, roof, -1.11);
    for (let k = 0; k < levels - 1; k++) {
      const y = lobby + k * pitch;
      sheet(m.rail, f, a, b, y + .35, y + 1.17, .032);
      m.ink.strut(f(a, y + 1.16, .061), f(b, y + 1.16, .061), .072);
      if (middle) {
        // Small fan coils are behind the handrail and clear of the doors.
        const centre = f(x, y + 1.46, -.77);
        panel(site.g, f, [.74, .65, .35], [x, y + 1.46, -.96], m.zinc.material);
        const rim = (n: number) => f(x + .249 * Math.cos(n * Math.PI / 4), y + 1.46 + .249 * Math.sin(n * Math.PI / 4), -.773);
        for (let n = 0; n < 8; n++) m.gray.triangle(centre, rim(n), rim(n + 1));
        m.ink.strut(f(x, y + .49, .055), f(x, y + 1.18, .055), .065);
      }
    }
  }
  for (let k = 0; k < levels; k++) {
    const y = lobby + k * pitch;
    sill(m, f, start, end, y, k === levels - 1 ? 1.54 : 1.02, -1.39, .24);
    sill(m, f, -half, west, y, .72, -.55, .08, m.gray);
  }
}

// Estimate the obscured ground floor below the service windows with a
// continuous base and a recessed, louvred clerestory.
function serviceBay(m: Palette, f: Face, a: number, b: number, d: number) {
  sheet(m.wall, f, a, b, .22, lobby, d);
  sheet(m.gray, f, a + .21, b - .21, .57, 3.16, d + .03);
  sheet(m.ink, f, a + .21, b - .21, 3.19, 4.54, d + .03);
  for (let j = 0; j < 7; j++) {
    const y = 3.25 + j * .19;
    sheet(m.zinc, f, a + .21, b - .21, y, y + .083, d + .07);
  }
  const x = (a + b) / 2;
  m.ink.strut(f(x, .57, d + .052), f(x, 3.18, d + .052), .048);
}

// Seen along the elevated road, the broad solid spine has a thin slot,
// a darker ventilation reveal, then a second stack behind a pale surround.
function eastGable(site: Site, m: Palette, f: Face, width: number) {
  const cut = 5.65;
  const opening = width - 5.12;
  const pier = (a: number, b: number, depth: number, batch: Members) => {
    panel(site.g, f, [b - a, roof + .67, depth], [(a + b) / 2, roof / 2 + .44, -.5 * depth], batch.material);
  };
  pier(0, cut - .26, .51, m.wall);
  pier(cut + .19, opening - 3.08, .42, m.wall);
  pier(opening - 3.08, opening - .45, .24, m.gray);
  pier(opening - .45, opening, .52, m.wall);
  pier(width - .38, width, .49, m.wall);
  sheet(m.ink, f, cut - .26, cut + .19, .33, roof, -.084);
  serviceBay(m, f, opening, width - .38, -.19);
  for (let i = 0; i < 5; i++) {
    const x = opening - 2.91 + i * .51;
    m.ink.strut(f(x, lobby, .032), f(x, roof, .032), .11);
  }
  stack(m, f, opening, width - .38, -.21, 4, 32);
  for (let k = 0; k < levels; k++) {
    const y = lobby + k * pitch;
    sill(m, f, opening, width - .38, y, k === levels - 1 ? 1.12 : .64, -.31, .022, m.gray);
    if (k === levels - 1) continue;
    sheet(m.gray, f, cut - .26, cut + .19, y - .22, y + .31, -.059);
    if ((k * 17 + 8) % 23 < 4) {
      sheet(m.cool, f, cut - .17, cut + .11, y + .48, y + 1.82, -.047);
    }
    m.ink.strut(f(opening, y + 1.12, -.092), f(width - .38, y + 1.12, -.092), .08);
    sheet(m.rail, f, opening, width - .38, y + .29, y + 1.08, -.031);
    if (k % 3 === 2) sheet(m.zinc, f, 0, cut - .26, y, y + .032, .01);
  }
}

function westGable(site: Site, m: Palette, ring: Plan) {
  // The taller notch on this parcel makes the western utility windows
  // sit on a second plane, two metres back from the stone gable.
  const f = front(ring[9], ring[0]), h = length(ring[9], ring[0]) / 2;
  const rear = front(ring[1], ring[2]), r = length(ring[1], ring[2]) / 2;
  for (const [a, b] of [[-h, -h + 2.47], [-h + 2.94, h]]) {
    panel(site.g, f, [b - a, roof + .83, .44], [(a + b) / 2, roof / 2 + .46, -.2], m.wall.material);
  }
  sheet(m.ink, f, -h + 2.47, -h + 2.94, .34, roof, -.037);
  const notch = front(ring[0], ring[1]);
  const edge = length(ring[0], ring[1]) / 2;
  sheet(m.gray, notch, -edge, edge, .25, roof + .97, .045);
  serviceBay(m, rear, -r + .36, r - .51, .073);
  stack(m, rear, -r + .36, r - .51, .073, 5, 36);
  for (const x of [-r + .14, r - .22]) {
    panel(site.g, rear, [.48, roof + .65, .44], [x, roof / 2 + .5, .07], m.wall.material);
  }
  for (let i = 0; i < levels; i++) {
    const y = lobby + pitch * i;
    sheet(i % 7 === 3 ? m.warm : m.gray, f, -h + 2.49, -h + 2.91, y - .49, y + .29, -.019);
    sill(m, rear, -r + .33, r - .43, y, .71, .02, .29, m.gray);
    if (i < levels - 1) {
      m.ink.strut(rear(-r + .36, y + 1.08, .21), rear(r - .52, y + 1.08, .21), .083);
      sheet(m.rail, rear, -r + .36, r - .52, y + .21, y + 1.12, .23);
    }
  }
}

function northWall(site: Site, m: Palette, ring: Plan) {
  // The cut between the two cores follows the original way. North-facing
  // openings are narrower than the large south-facing living rooms.
  for (const [side, count] of [[2, 3], [4, 3], [6, 3]]) {
    const a = ring[side], b = ring[side + 1], f = front(a, b);
    const span = length(a, b), w = span / count;
    const recessed = side === 4;
    const gap = recessed ? .51 : 1.38;
    sheet(m.wall, f, -span / 2, span / 2, .23, lobby, .029);
    for (let i = 0; i <= count; i++) {
      const x = -span / 2 + w * i;
      const a = x - (i ? gap / 2 : 0), b = x + (i < count ? gap / 2 : 0);
      if (i < count) {
        serviceBay(m, f, b, x + w - gap / 2, .058);
        stack(m, f, b, x + w - gap / 2, .051, recessed ? 3 : 4, side * 6 + i + 30);
      }
      panel(site.g, f, [b - a, roof - lobby + .56, .37], [(a + b) / 2, (roof + lobby) / 2, .092],
        recessed ? m.gray.material : m.wall.material);
    }
    for (let k = 0; k < levels; k++) {
      sill(m, f, -span / 2, span / 2, lobby + pitch * k, recessed ? .76 : 1.12, .012, .33,
        recessed ? m.gray : m.wall);
    }
  }
  for (const i of [3, 5]) {
    const a = ring[i], b = ring[i + 1], h = length(a, b) / 2, f = front(a, b);
    sheet(m.wall, f, -h, h, .16, roof + .94, .015);
    sheet(m.gray, f, -.49, .49, lobby, roof, .036);
    for (let k = 0; k < levels - 1; k++) {
      const y = lobby + k * pitch;
      sheet(k % 9 === 4 ? m.warm : m.ink, f, -.34, .34, y + .86, y + 2.34, .058);
    }
  }
}

function roofScreen(site: Site, m: Palette, f: Face, ring: Plan) {
  const { g } = site;
  g.extrude({ points: ring }, roof - .13, .22, m.deck.material);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    panel(g, front(a, b), [length(a, b), 1.03, .26], [0, roof + .48, -.12], m.wall.material);
  }
  // Asymmetric hoist enclosures, service deck and the open dark perimeter
  // visible from the neighbouring higher buildings and elevated road.
  for (const [x, w, h] of [[-14, 8.6, 2.83], [14.9, 7.1, 2.47]]) {
    panel(g, f, [w, h, 5.38], [x, roof + h / 2 + .06, -10.69], m.wall.material);
    panel(g, f, [w + .27, .22, 5.72], [x, roof + h + .13, -10.69], m.zinc.material);
    for (let j = -3; j <= 3; j++) {
      sheet(m.gray, f, x - w * .41, x + w * .41, roof + 1.56 + j * .134, roof + 1.635 + j * .134, -7.97);
    }
  }
  for (const [x, z, w, d] of [[-14, -10.4, 12.1, 7.65], [16.1, -10.3, 13.39, 9.53]]) {
    const corners = [[x - w/2, z + d/2], [x + w/2, z + d/2], [x + w/2, z - d/2], [x - w/2, z - d/2]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
      for (let k = 0; k < 4; k++) {
        const u = ax + (bx - ax) * k / 4, v = az + (bz - az) * k / 4;
        m.ink.strut(f(u, roof + .09, v), f(u, roof + 3.25, v), k ? .087 : .18);
      }
      for (let j = 0; j <= 10; j++) {
        const y = roof + 1.17 + .21 * j;
        m.gray.strut(f(ax, y, az), f(bx, y, bz), j === 10 ? .2 : .07);
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = -5.8 + k * 3.39;
    panel(g, f, [2.43, 1.07, 1.74], [x, roof + .62, -7.36], m.zinc.material);
    panel(g, f, [2.02, .09, 1.32], [x, roof + 1.18, -7.36], m.gray.material);
  }
}

function forecourt(site: Site, m: Palette, f: Face, half: number) {
  const box = (batch: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
    panel(site.g, f, [w, h, d], [x, y, z], batch.material);
  sheet(m.rail, f, -half, half, .32, lobby - .21, -.22);
  for (let i = -6; i <= 6; i++) {
    const x = i * 3.64;
    box(m.gray, x, 2.74, -.17, .19, 4.99, .22);
    if (i % 2 === 0) box(m.wall, x, 2.57, .63, .72, 4.69, 1.41);
    if (i !== 6) {
      const fixture = Math.abs(i) % 3 === 2 ? m.cool : m.warm;
      box(fixture, x + 1.82, 4.46, -.81, 2.64, .13, .23);
      box(i % 2 ? m.gray : m.zinc, x + 1.82, 1.83, -1.29, 3.51, 2.94, .13);
      box(fixture, x + 1.82, 3.78, -1.12, 3.51, .45, .12);
      box(m.ink, x + 1.82, 3.36, -.15, 3.61, .104, .14);
    }
  }
  box(m.band, 0, 4.95, 1.26, 46.1, .48, 3.31);
  box(m.gray, 3.64, 3.78, 2.22, 6.78, .33, 5.3);
  box(m.warm, 3.64, 3.61, 4.25, 6.02, .078, .16);
  for (const x of [1.18, 6.1]) box(m.zinc, x, 2.03, 3.72, .21, 3.38, .21);
  for (const x of [1.78, 3.64, 5.5]) box(m.zinc, x, 1.82, .01, .091, 3.09, .12);
  for (const x of [3.46, 3.82]) box(m.band, x, 1.68, .13, .043, 1.06, .079);
  box(m.zinc, 3.64, .56, .22, 3.8, .064, .65);
  for (let i = 0; i < 3; i++) box(m.wall, 3.64, .42 - i * .105, 1.66 + i * .4, 6.85, .23, 4.33);
}

export const bankS05: ShanghaiSite = {
  key: 'bankS05', ways: [way],
  build(lots, material) {
    const site = block('Jingyao northeast apartments', [-2417, 9158], lots, material);
    const m = palette(site), footprint = site.outline(way);
    const south = front(footprint[8], footprint[10]);
    const half = length(footprint[8], footprint[10]) / 2;
    // Preserve the surveyed forecourt and the service notch at the northwest
    // corner. The upper floors occupy the narrower slab seen from above.
    const f: Face = (u, y, z = 0) => south(u, y, z - 9.2);
    const ring = [...footprint.slice(0, 8), planPoint(f, half), planPoint(f, -half)];
    // Set the opaque backing inside both ends so it cannot occlude the
    // narrow reflective windows or the vertical service recess.
    const core = [between(ring[0], ring[1], .35), ...ring.slice(1, 7),
      between(ring[7], ring[6], .05), planPoint(f, half - .69, -1.43), planPoint(f, -half + .68, -1.43)];
    site.g.extrude({ points: footprint }, -.51, .86, m.wall.material);
    site.g.extrude({ points: core }, .21, roof - .21, m.ink.material);
    southWall(site, m, f, half);
    northWall(site, m, ring);
    eastGable(site, m, (u, y, d = 0) => f(half + d, y, -u), 16);
    westGable(site, m, ring);
    roofScreen(site, m, f, ring);
    forecourt(site, m, f, half);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
