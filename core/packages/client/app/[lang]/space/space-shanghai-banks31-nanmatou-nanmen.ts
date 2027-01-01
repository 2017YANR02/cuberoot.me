import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { nanmenWall } from './space-shanghai-banks31-nanmatou-plan';
import { panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The type subset used by the river scene lacks three of the four characters.
// Coordinates below are a simplified inscription drawn on a ten-unit square.
// Strokes taper slightly at the ends, without extruded sidewalls or bevels.
const letters = [
  [[.7,2,9.3,2],[5,.4,5,3.5],[1.37,3.55,1.37,9.6],[1.2,3.55,8.75,3.55],[8.69,3.4,8.69,9.4],
    [8.69,9.4,7.52,9.12],[3.47,3.96,4.06,5.04],[6.69,3.97,6.14,5.02],
    [2.55,5.46,7.45,5.46],[2.42,7.18,7.57,7.18],[5,5.57,5,8.98]],
  [[1.41,.62,2.63,2.08],[1.49,2.86,1.22,9.32],[3.58,1.46,8.71,1.39],[8.73,1.27,8.82,9.24],[8.82,9.24,7.46,8.98]],
  [[.43,.99,1.88,2.14],[.22,3.54,1.69,4.5],[.55,8.93,1.97,6.1],[3.04,1.27,6.87,1.27],
    [3.07,1.02,2.86,6.82],[2.88,6.63,2.26,9.26],[6.75,1.2,6.69,3.37],[2.97,3.29,6.93,3.29],
    [3.58,5.24,6.73,5.24],[3.62,5.18,3.61,8.28],[5.13,3.87,5.09,9.6],[6.67,5.14,6.67,8],
    [7.86,2.18,7.86,7.42],[9.32,.65,9.29,9.42],[9.29,9.42,8.09,9.18]],
  [[1.08,2.38,1.03,9.47],[1.06,2.48,8.98,2.48],[8.94,2.36,8.95,9.37],[8.95,9.37,7.69,9.13],
    [5.15,.46,4.78,3.23],[4.82,3.11,2.6,5.14],[4.97,3.09,7.5,5.03],
    [5.14,5.18,4.66,6.63],[4.69,6.53,2.39,8.29],[4.94,6.23,7.55,8.24]],
];

function arch(f: Face, gilt: Members, trim: Members) {
  const width = 3.39, centre = 2.09;
  // The ring is inset between black beads. Continue both ends down the
  // jambs to allow for the real double doors and the projecting canopy.
  const arc = (t: number, r: number, d: number) => f(r * Math.cos(t), centre + r * Math.sin(t), d);
  for (let j = 0; j < 32; j++) {
    const a = Math.PI * j / 32, b = Math.PI * (j + 1) / 32;
    for (const [r, s, d] of [[width, width + .11, .31], [width - .337, width, .37], [width - .433, width - .337, .32]]) {
      const m = r === width - .337 ? gilt : trim;
      m.quad(arc(a,r,d), arc(a,s,d), arc(b,s,d), arc(b,r,d));
    }
    trim.quad(arc(a,width,.19), arc(a,width,.37), arc(b,width,.37), arc(b,width,.19));
  }
  for (const s of [-1,1]) {
    sheet(trim, f, .17, centre, s * 3.18 - .314, s * 3.18 + .314, .312);
    sheet(gilt, f, .17, centre, s * 3.222 - .169, s * 3.222 + .169, .372);
  }
  for (const [i, rows] of letters.entries()) {
    for (const [x, y, u, v] of rows) {
      const d = Math.hypot(u - x, v - y);
      const size = i === 2 ? .041 : .053;
      const stroke = (a: number, b: number, r: number) =>
        f((i - 1.5) * 1.075 + (a - 5) * .095 + r * (v - y) / d,
          7.081 - (b - 5) * .097 + r * (u - x) / d, .479);
      gilt.quad(stroke(x,y,-size), stroke(u,v,-size * .76), stroke(u,v,size * .76), stroke(x,y,size));
    }
  }
}

const restaurant = 980157906;

export const nanmenSite: ShanghaiSite = {
  key: 'nanmatouNanmen', ways: [restaurant],
  build(lots, material) {
    const k = riverLot('Nanmen Shibo Avenue', lots, material, restaurant, 0, 0x557483, 0xe3e2db, 0x332f30);
    const { m, g, box, slab, wrap, band, face } = k;
    const gilt = new Members(g, k.finish('Illuminated gilt lettering', 0xffc763, .328, .38, .97));
    // Preserve the irregular ground footprint. Set the street door back into
    // the building, and leave the north tip of the riverside greenway clear.
    const ring = nanmenWall;
    const x = (ring[2][0] + ring[3][0]) / 2, depth = ring[2][1];
    const cap: Plan = [[.26,.294],[44.16,.294],[41.85,17.28],[.29,18.08]];
    wrap(m.clear, ring, .18, 4.13, 1, ring, 1.69);
    wrap(m.skin, ring, 4.13, 8.74, 1, ring, 1.69, 1);
    band(m.trim, ring, 4.06, .217, .211);
    slab(m.fascia, cap, 8.51, 9.27);
    band(m.fascia, cap, 9.12, .513, .153);

    // Long horizontal panes looking onto the river, interrupted by metal
    // uprights. A narrow gallery and a low rail run outside the upper hall.
    const back = face(...ring[6], ...ring[7]);
    for (let i = -12; i <= 12; i++)
      panel(g, back, [i % 4 ? .091 : .231, 8.38, .21], [i * 1.69, 4.36, .044], m.trim.material);
    for (const y of [1.19, 5.19, 7.7]) sheet(m.shade, back, y, y + .114, -20.48, 20.48, .128);
    panel(g, back, [39.61,.244,1.16], [0,4.13,.481], m.fascia.material);
    panel(g, back, [39.56,.078,.114], [0,5.36,.943], m.shade.material);
    for (let j = -10; j <= 10; j++)
      panel(g, back, [.066,1.136,.085], [j * 1.962,4.81,.938], m.trim.material);
    for (const [a,b] of [[.57,22.41],[31.2,43.76]]) {
      const count = Math.round((b - a) / 1.68);
      for (let i = 0; i <= count; i++) {
        const u = a + (b - a) * i / count;
        box(i % 4 ? m.trim : m.stone, u, .441, 4.43, i % 4 ? .129 : .496, .421, 8.58);
      }
      for (const y of [1.07,4.11,5.21,7.53]) box(m.trim, (a+b)/2, .31, y, b-a, .194, .145);
    }
    for (const [a,b] of [[ring[5],ring[6]],[ring[7],ring[0]]]) {
      const f = face(...a,...b);
      for (let j = -4; j <= 4; j++)
        panel(g, f, [.437,8.54,.392], [1.86 * j,4.42,.093], m.stone.material);
    }
    // Older photographs read right-to-left. The newer Shanghai Daily image
    // at 450 Shibo Avenue has the inscription running left-to-right.
    const front = face(...ring[2], ...ring[3]);
    for (const side of [-1,1]) {
      box(m.stone, x + side * 4.43, depth / 2, 4.36, .671, 3.62, 8.45);
      box(m.accent, x + side * 4.06, 3.57, 4.34, .173, .489, 8.34);
    }
    for (let i = -13; i <= 13; i++) {
      const t = i * .296;
      const h = Math.abs(t) >= 3.16 ? .221 : 2.08 + Math.sqrt(3.16 ** 2 - t ** 2);
      box(m.accent, x + t, depth - .132, (8.56 + h) / 2, .13, .24, 8.56 - h);
    }
    box(m.accent, x, depth - .34, 7.073, 4.94, .216, 1.666);
    arch(front, gilt, m.accent);
    sheet(m.shade, front, .19, 3.35, -2.267, 2.267, .416);
    sheet(m.clear, front, .22, 3.33, -2.17, 2.17, .43, 0, 0, 4, 1);
    for (let j = -2; j <= 2; j++) box(m.accent, x + j * 1.071, depth - .54, 1.832, .119, .214, 3.29);
    for (const s of [-1,1]) box(gilt, x + s * .163, depth - .808, 1.39, .043, .081, 1.39);
    box(m.accent, x, 2.06, 3.66, 4.92, 2.93, .287);
    box(m.trim, x, 2.06, 3.78, 5.1, 3.01, .115);
    for (let i = -1; i <= 1; i++) box(m.glow, x + i * 1.56, 2.11, 3.502, 1.394, 2.41, .055);

    // Low planted roof and the two pale service covers visible in the aerial.
    slab(m.bed, rect(3.47, 3.56, 40.71, 14.48), 9.252, 9.443);
    for (const u of [10.19, 20.05]) {
      box(m.grille, u, 10.67, 9.966, 6.82, 6.09, 1.206);
      box(m.fascia, u, 10.67, 10.689, 6.98, 6.27, .271);
    }
    for (let j = 0; j < 4; j++) {
      box(m.grille, 6.44 + 9.22 * j, 2.36, 9.81, 6.98, 1.61, 1);
      box(m.shade, 6.44 + 9.22 * j, 2.36, 10.318, 6.69, 1.32, .075);
    }
    gilt.flush();
    return k.group();
  },
};
