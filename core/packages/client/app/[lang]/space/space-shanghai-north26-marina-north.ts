import { localFace, type Face } from './space-shanghai-block';
import { box, east, northSite, rear, skin, top, west, type Site, type Wing } from './space-shanghai-bund-marina-north-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';

// Huishan B15, 18 Gongping Road. bundMarinaNorth has no building way.
// northSite shares the original quay datum, heading and roof elevations.
// EE&K and Tim Griffith, B15 facade and promenade
// https://www.archdaily.com/577372/huishan-north-bund-ee-and-k
// Hollow clay cladding and the returns on the atrium side, fig. 4a
// https://www.ijaemr.com/uploads/pdf/archivepdf/2020/IJAEMR_385.pdf#page=6
function frame({ m }: Site, w: Wing) {
  const W = w.right - w.left, first = w === east ? 1 : 0;
  const low = w.levels[first] - 1.31, high = top(w);
  const f: Face = (x, y, d = 0) => [w.left + x, y, w.face + w.rake * (y - low) / (high - low) + d];
  // The original eight longitudinal strips and twin light channels are
  // retained. Estimate the cross joints from the existing bay and storey.
  const width = 1.16;
  for (const [a, b] of [[low, low + 1.17], [high - 1.24, high]]) {
    for (let i = 1; i < 21; i++) {
      const u = W * i / 21;
      skin(m.red, f, u - .015, u + .015, a + .143, b - .143, .018);
    }
  }
  for (const side of [1, -1]) {
    const x = side === 1 ? 0 : W, a = side === 1 ? 0 : W - width;
    const turn: Face = (v, y, d = 0) => f(x - side * d, y, side * v);
    for (let j = first; j < w.levels.length - 1; j++) {
      const y = w.levels[j], next = w.levels[j + 1];
      for (const h of [y - .6, (y + next) / 2 - .6]) {
        skin(m.red, f, a + .143, a + width - .143, h - .017, h + .017, .018);
        skin(m.red, turn, side === 1 ? -.296 : 0, side === 1 ? 0 : .296, h - .017, h + .017, .014);
      }
    }
  }
}

function westBearings({ m }: Site) {
  // northShippingFrame already seats every east vane. The shorter
  // return has one free blade per floor, between the same hollow fins.
  const { levels, left, right, sash, face } = west;
  const z = sash + (face - sash - .364) / 2;
  for (const x of [left + .58, right - .58]) {
    for (let j = 0; j < levels.length - 1; j++) {
      for (const [y, dir] of [[levels[j] + .021, 1], [levels[j + 1] - 1.185, -1]]) {
        const span = (a: number, b: number): [number, number] =>
          dir > 0 ? [y + a, y + b] : [y - b, y - a];
        box(m.charcoal, x - .468, x + .468, ...span(-.008, .034), z - .129, z + .129);
        box(m.silver, x - .439, x + .439, ...span(.028, .081), z - .108, z + .108);
        for (const lip of [z - .052, z + .052]) {
          box(m.silver, x - .385, x + .385, ...span(.078, .162), lip - .017, lip + .017);
        }
      }
    }
  }
}

function garden({ m }: Site, w: Wing) {
  const { left, right, sash } = w, y = top(w), edge = w.face + w.rake;
  // Fold the exposed coping around the two returns. Stay below the
  // glass parapet and in front of the head, clear of the amber inlay.
  box(m.silver, left - .036, right + .036, y + .021, y + .105, edge + .015, edge + .081);
  for (const x of [left, right])
    box(m.silver, x - .036, x + .036, y + .021, y + .105, sash + .031, edge + .014);

  // The straps sit over the original trellis columns. Both the 4.32 m
  // garden span and the narrower eastern return retain an open top.
  const h = y + 3.17;
  for (const z of [sash - 2.19, sash - 6.51]) {
    for (let i = 0; i <= 4; i++) {
      const x = left + 4.1 + (right - left - 8.2) * i / 4;
      box(m.silver, x - .183, x + .183, h - .209, h - .085, z - .137, z + .137);
    }
  }
  if (w === east) {
    for (const x of [right - 3.458, right - .65]) {
      for (let j = 0; j <= 6; j++) {
        const z = -24 + (sash + 26.06) * (j + .066) / 6.132;
        box(m.silver, x - .126, x + .126, h - .179, h - .052, z - .173, z + .173);
      }
    }
  }
}

// Shanghai Green Building Council, p. 33, photo 2. The warm window
// heads are broken by office partitions. Occupancy and depth estimated.
// https://www.shgbc.org/Attach/Attaches/201509/201509091116148574.pdf#page=19
function windowHeads(light: Members, spill: Members, w: Wing) {
  const { left, right, levels, sash } = w;
  const f = localFace(left, sash, 0), pitch = (right - left) / 21;
  const seed = w === east ? 33 : 5;
  for (let j = w === east ? 1 : 0; j < levels.length - 1; j++) {
    const head = levels[j + 1] - 1.22;
    for (let i = 1; i < 20; i++) {
      const office = (5 * Math.floor(i / 3) + 3 * j + seed) % 7;
      if (office > 4) continue;
      if (w === east && j === levels.length - 2 && i >= 3 && i <= 7) continue;
      const sashBay = (i + seed) % 3 === 1;
      if (sashBay && (i * 7 + j * 3 + seed) % 11 === 1) continue;
      // Future bakes include the lower east lights of northShippingFrame
      // up to 2.96 m above the floor. Leave a clear break above them.
      const depth = w === east ? .47 - office * .031 : .52 + office * .079;
      const gap = sashBay ? .173 : .072, a = i * pitch + gap, b = (i + 1) * pitch - gap;
      skin(light, f, a, b, head - depth, head, -.074);
      // The east wing's last five lights are past all the existing lamps.
      // Let the reflection travel farther down these and the west glass.
      if (w === west || i >= 15) {
        skin(spill, f, a, b, head - 1.82 - .174 * office, head - depth, -.074);
      }
    }
  }
}

// The east return in the architect's night panorama has nine groups of
// three bays. Its bright and dark runs repeat every third storey.
// https://www.perkinseastman.com/wp-content/uploads/2022/02/PE-Red-Book.pdf#page=29
function eastClay(light: Members, spill: Members) {
  const { right, sash, levels, face, rake } = east;
  const f = localFace(right, sash, -Math.PI / 2), span = sash - rear, pitch = span / 9;
  const pattern = ['101100011', '100111110', '111101110'];
  const bottom = levels[1] - 1.31;
  const tipAt = (y: number) => face + rake * (y - bottom) / (top(east) - bottom) - .325;
  const tiles: Face = (x, y) => f(x, y, .098);
  for (let row = 1; row < levels.length; row++) {
    const y = levels[row], lit = pattern[(row - 1) % pattern.length];
    const cap = row === levels.length - 1;
    const lo = y - 1.105, hi = cap ? y - .049 : y + .018, joint = y - .326;
    const course = (wall: Face, a: number, b: number, i: number) => {
      const on = !cap && lit[i] === '1';
      skin(spill, wall, a, b, lo, on ? joint : hi, 0);
      if (on) skin(light, wall, a, b, joint, hi, 0);
    };
    // Follow the rake to the inside of the existing picture frame.
    spill.quad(f(0, lo, .024), f(0, hi, .024),
      f(sash - tipAt(hi), hi, .024), f(sash - tipAt(lo), lo, .024));
    for (let i = 0; i < lit.length; i++)
      course(tiles, i * pitch + (i === 0 ? .162 : .082), (i + 1) * pitch - (i === 8 ? .162 : .082), i);

    // The clay is screened by deep aluminium fins at oblique angles.
    // Return the reflected colour along each cheek, keeping the outside
    // silver edge exposed. All lighting stops below the first glass rail.
    for (let j = 0; j <= 27; j++) {
      const heavy = j % 3 === 0, radius = heavy ? .077 : .04;
      const u = Math.max(radius, Math.min(span - radius, j * pitch / 3));
      const tip = heavy ? .429 : .243;
      if (j > 0) course((z, h) => f(u - radius - .021, h, z), .082, tip, Math.floor((j - 1) / 3));
      if (j < 27) course((z, h) => f(u + radius + .021, h, -z), -tip, -.082, Math.floor(j / 3));
    }
  }
}

export const marinaNorth26: ShanghaiSite = {
  key: 'huishanFifteenClayReturns26',
  ways: [],
  build(lots, material, font) {
    const site = northSite(lots, material, font), { g, m } = site;
    const name = 'PIL Building clay returns';
    g.group.name = name;
    m.red.material.name = name + ' recessed joints';
    m.charcoal.material.name = name + ' vane seats';
    m.silver.material.name = name + ' aluminium fittings';
    const light = new Members(g, outlineLight(material(0xffcb79, .014, .65, 1.52)));
    light.material.name = name + ' office soffit wash';
    light.material.opacity = .395;
    m.glow.material.name = name + ' reflected light';
    m.glow.material.opacity = .132;
    const amber = new Members(g, outlineLight(material(0xff9b18, .029, .45, 1.88)));
    amber.material.name = name + ' grazed terracotta';
    amber.material.opacity = .414;
    westBearings(site);
    eastClay(amber, m.glow);
    amber.flush();
    for (const wing of [west, east]) {
      frame(site, wing);
      garden(site, wing);
      windowHeads(light, m.glow, wing);
    }
    light.flush();
    return site.complete();
  },
};
