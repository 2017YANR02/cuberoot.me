import type { Face } from './space-shanghai-block';
import { deck, elevation, floor, pane, second, twins, type Twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// B13 peninsula, Gongping Road 18 No. 7. The parent bundMarinaTwins has
// no building way. Use its No. 6 SE corner and rotation via twins(), not
// the footprint of the marina water or the adjacent shipping centre.
// CPI 2024 annual report, final page: south surround, grille and returns.
// https://www.chinapandi.com/uploads/attachments/article/6073/中国船东互保协会年报2024.pdf#page=31
// B13 section and operable windows: https://www.sohu.com/a/418773242_717958
const lower = floor(3) - .32 + .226;
const hinge = lower + 4 * 4.4;
const south = elevation([15.68, -12.27], [30.51, -12.27]);

function surround({ m }: Twins) {
  const { face: f, span: w } = south;
  const base = lower - .151, head = floor(8) + 2.158;
  // Return both bevels into the end posts of the projecting silver bank.
  // Estimated section. The dark face is proud of the existing 388 mm cap.
  const ring = (s: number, d: number) => [
    f(s, base + s, d), f(w - s, base + s, d),
    f(w - s, head - s, d), f(s, head - s, d),
  ];
  const rows = [ring(-.044, .111), ring(-.044, .424), ring(.004, .477),
    ring(.128, .477), ring(.154, .451), ring(.154, .101)];
  const sections = [m.dark, m.silver, m.zinc, m.silver, m.dark];
  sections.forEach((batch, i) => {
    const a = rows[i], b = rows[i + 1];
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      batch.quad(a[j], a[k], b[k], b[j]);
    }
  });

  // The top strip is glass above a shallow slot. Its blades stop against
  // the alternating wide and narrow jambs instead of crossing the caps.
  const y = lower + 5 * 4.4;
  const lights = 2 * Math.round(w / 2.19);
  const inset = (i: number) => i === 0 || i === lights ? .154 : i % 2 ? .027 : .039;
  for (let i = 0; i < lights; i++) {
    const a = i * w / lights + inset(i), b = (i + 1) * w / lights - inset(i + 1);
    pane(m.dark, f, a, b, y + .393, y + .762, .051);
    for (const h of [.518, .685]) {
      m.silver.quad(f(a, y + h - .071, .213), f(b, y + h - .071, .213),
        f(b, y + h, .051), f(a, y + h, .051));
    }
  }
}

// The two raked stiles and the projecting sill already exist in seven().
// Continue the curtain's UVs from the fixed pane into its inset top light.
// The host UV origin is on the right jamb, with positive U pointing left.
function casements({ m }: Twins, edge: number, { face, span }: ReturnType<typeof elevation>,
  start: number, count: number) {
  const bays = Math.round(span / 2.19), pitch = span / bays;
  for (let row = 0; row < count; row++) {
    const y = start + row * 4.4, sill = y + 1.62, head = y + 4.31;
    const leaf: Face = (u, h, out = 0) => face(u, h, .168 - .102 * (h - sill) / (head - sill) + out);
    for (let j = edge % 2; j < bays; j += 2) {
      const x = (j + .263) * pitch;
      const left = x - .218 * pitch + .025, right = x + .218 * pitch - .025;
      const l = left + .021, r = right - .021, b = sill + .027, t = head - .046;
      pane(m.office, leaf, l, r, b, t, -.008, 2 * (r - l) / pitch, (t - b) / 4.4,
        edge * 23 + 2 * (span - r) / pitch, (b - deck - 1.6) / 4.4);
      for (const [a, z, da, dz] of [[left, l, .013, -.008], [r, right, -.008, .013]])
        m.dark.quad(leaf(a, b, da), leaf(z, b, dz), leaf(z, t, dz), leaf(a, t, da));
      // Aluminium head, recessed seal and a small upper weathering.
      const a = left - .049, z = right + .049;
      m.dark.quad(leaf(left, t, -.008), leaf(right, t, -.008),
        face(right, head - .019, .098), face(left, head - .019, .098));
      pane(m.zinc, face, a, z, head - .019, head + .032, .098);
      m.silver.quad(face(a, head + .032, .098), face(z, head + .032, .098),
        face(z, head + .047), face(a, head + .047));
    }
  }
}

// The annual report shows the reddish mezzanine catching the warm light
// above the colonnade. Fold only the exposed toes of the four clay blades.
// Estimate their reflected light well below that of the illuminated corners.
function mezzanine({ m }: Twins, rim: Members) {
  const pitch = 1.028 / 4, rise = .056, seat = .308 - .091 * rise / (pitch - .035);
  for (const { face: f, span } of [
    elevation([13.5, -16.99], [31.45, -16.99]),
    elevation([31.45, -16.99], [31.45, -39.2]),
    elevation([32.44, -39.2], [32.44, -59]),
  ]) {
    const count = Math.round(span / 2.19) * 2;
    for (let j = 0; j < count; j++) {
      // Clear the deep major posts and the intermediate clamps.
      const l = span * j / count + (j % 2 ? .021 : .061);
      const r = span * (j + 1) / count - (j % 2 ? .061 : .021);
      for (let i = 0; i < 4; i++) {
        const y = second + .13 + i * pitch;
        const a = f(l, y - .02, .334), b = f(r, y - .02, .334);
        m.zinc.quad(f(l, y, .247), f(r, y, .247), b, a);
        rim.quad(a, b, f(r, y + rise, seat), f(l, y + rise, seat));
      }
    }
  }
}

export const marinaTwins26: ShanghaiSite = {
  key: 'huishanSevenRiverFrame26',
  ways: [],
  build(lots, material, font) {
    const k = twins(lots, material, font);
    const name = 'Huishan B13B river frame and casements';
    const { g, m } = k;
    for (const { material: mat } of [m.silver, m.zinc, m.dark, m.office])
      mat.name = mat.name.replace(g.group.name, name);
    g.group.name = name;
    surround(k);
    casements(k, 12, south, lower, 5);
    const east = (x: number, from: number, to: number) => elevation([x, from], [x, to]);
    casements(k, 5, east(37.04, -38.21, -60.62), lower, 5);
    casements(k, 7, east(32.78, -26.44, -38.21), lower, 4);
    casements(k, 7, east(32.78, -19.65, -38.21), hinge, 1);
    // huishanSevenVentLights owns all four lower storeys of edge 9.
    casements(k, 9, east(33.55, -12.9, -19.65), hinge, 1);
    const rim = new Members(g, material(0xc97948, .267, .423, .43));
    rim.material.name = name + ' grazed clay edges';
    mezzanine(k, rim);
    rim.flush();
    return k.finishBlock();
  },
};
