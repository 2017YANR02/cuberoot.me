import { printSign } from './space-bund-chen-square-inscriptions';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, unionpayCentre, unionpayLine, unionpayWings } from './space-shanghai-banks31-nanmatou-plan';
import { panel, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Western edge of OSM landuse way/1436704294 and its curved return along
// Guozhan Road. The seven local building outlines stop short of this block.
// No building polygons here, so no fallback mesh may be removed.
const campus = {
  anchor: [-357, 6639] as Point,
  perimeter: [...unionpayLine, [-384.7, 6555.9],
    [-378.7, 6553.1], [-371.8, 6552.8], [-364.9, 6554.9], [-356.1, 6562], [-332, 6584.7],
    [-321.6, 6596.6], [-310.8, 6611.5], [-301.5, 6626.7], [-294.3, 6640.7], [-285.9, 6659.7],
    [-278.3, 6681.3], [-273.2, 6700.7], [-268.1, 6726]] as Plan,
};

// sbp's Chinese completion study specifies 150 m and five-storey wings.
// Current photos show 22 narrow bays (two divisions per 4.2 m frame bay),
// with a finer glazed crown and the lower frame carried by four round piers.
export const unionpaySite: ShanghaiSite = {
  key: 'nanmatouUnionpay', ways: [],
  build(lots, material, font) {
    const k = riverLot('UnionPay Expo headquarters', lots, material, campus, 0, 0x7e96aa, 0xd5dbdf, 0x16568d);
    const { m, g, frame, face, slab, wrap, box, band, door } = k;
    const open = new Members(g, architecturalGlass(k.finish('Lantern glazing', 0xb7d1df, .36, .16, .006)));
    const badge = k.finish('Red sign', 0xc54845, .183, .379, .314);
    const [x,z,r] = unionpayCentre;
    const square = (cx: number, cz: number, a: number) => rect(cx - a, cz - a, cx + a, cz + a);
    const tower = square(x, z, r);
    const H = 150, base = 22.41, top = 123.14;
    const floor = (top - base) / 23;
    // Low entrance slab, sheltered passage and the four 2.8 m supports.
    slab(m.stone, [[-1.71, 9.84], [159.1, 9.84], [163.6, 14.71], [163.6, 61.65],
      [145.13, 62.18], [141.29, 88.04], [73.6, 88.04], [-1.71, 65.95]], plinthBottom, .165);
    const foyer = square(x, z, r - 2.56);
    wrap(open, foyer, .16, base, 4, foyer, 1.91);
    const core = rect(x - 11.31, z - 10.15, x + 11.31, z + 10.15);
    wrap(m.clear, core, .16, base, 4);
    for (const i of [-1,1]) for (const j of [-1,1]) {
      const u = x + i * 18.03, v = z + j * 18.03;
      m.fascia.strut(frame(u, .158, v), frame(u, base, v), 2.8, 16);
      m.trim.strut(frame(u, .16, v), frame(u, .636, v), 2.96, 16);
      for (const dir of [-1,1]) {
        m.fascia.strut(frame(u, 18.97, v), frame(u + dir * 4.31, base, v), 1.17);
        m.fascia.strut(frame(u, 18.97, v), frame(u, base, v + dir * 4.31), 1.17);
      }
    }
    for (let i = -9; i <= 9; i++) {
      for (const sign of [-1,1]) {
        const v = z + sign * (r - 2.52), a = x + 2.08 * i;
        m.trim.strut(frame(a, .16, v), frame(a, base, v), .098);
        const u = x + sign * (r - 2.52), b = z + 2.08 * i;
        m.trim.strut(frame(u, .16, b), frame(u, base, b), .098);
      }
    }
    door(face(x - 6, z - r + 2.56, x + 6, z - r + 2.56), 8.34, 6.45);
    door(face(x + 6, z + r - 2.56, x - 6, z + r - 2.56), 8.34, 5.53);
    slab(m.fascia, tower, base - 1.33, base + .37);
    band(m.glow, tower, base - 1.303, .094, .087);
    wrap(m.skin, tower, base, top, 23, tower, 2.1, 4);
    // Smooth silver piers and darker ventilation slots at two refuge bands.
    const edges = tower.map(([u, v], i) => face(u, v, ...tower[(i + 1) % 4]));
    for (const f of edges) {
      for (let j = -11; j <= 11; j++) {
        const u = j * 2.1;
        panel(g, f, [j % 2 ? .608 : .76, top - base + .33, .513],
          [u, (base + top) / 2 - .11, .249], m.fascia.material);
        sheet(m.trim, f, base + .2, top, u + .167, u + .268, .524);
      }
      for (let j = 1; j <= 23; j++) {
        const y = base + j * floor;
        const refuge = j === 13 || j === 23;
        sheet(refuge ? m.grille : m.trim, f, y - (refuge ? 2.27 : 1.38),
          y - .159, -r, r, .035);
        sheet(m.shade, f, y - .24, y + .041, -r, r, .071);
      }
    }
    // The upper six floors are glass on all sides. Recessing the inner wall
    // lets the thinner outer mullions and the return beams read in silhouette.
    const inner = square(x, z, r - 1.84);
    wrap(m.skin, inner, top, H - 2.14, 6, inner, 2.1, 27);
    wrap(open, tower, top, H, 6, tower, 2.1, 27);
    for (const f of edges) {
      for (let j = -11; j <= 11; j++)
        panel(g, f, [.129, H - top, .237], [j * 2.1, (top + H) / 2, .094], m.trim.material);
      for (let j = 0; j <= 12; j++) {
        const y = top + (H - top) * j / 12;
        panel(g, f, [2 * r, j % 2 ? .13 : .273, j % 2 ? .17 : 1.875],
          [0, y - .114, j % 2 ? .107 : -.823], j % 2 ? m.trim.material : m.fascia.material);
      }
    }
    const roof = square(x, z, r - .18);
    slab(m.grille, roof, H - 2.31, H - 2.05);
    const well = square(x, z, 13.57);
    slab(m.clear, well, H - 2.04, H - 1.58);
    for (let j = -6; j <= 6; j++) {
      box(m.trim, x + j * 2.1, z, H - 1.536, .158, 27.41, .149);
      box(m.trim, x, z + j * 2.1, H - 1.561, 27.41, .157, .135);
    }
    for (const i of [-1,1]) for (const j of [-1,1]) box(m.grille,
      x + 16.61 * i, z + 12.04 * j, H - 1.31, 4.21, 10.54, 1.53);
    band(m.trim, tower, H - .25, .25, .189);
    for (const f of [edges[0], edges[2]]) {
      const u = 16.71;
      for (let i = 0; i < 3; i++) {
        const a = u - 2.86 + 1.95 * i, b = a + 1.91;
        const ink = new Members(g, i === 0 ? badge : i === 1 ? m.accent.material : m.clear.material);
        ink.quad(f(a, 144.4, .433), f(b, 144.4, .433), f(b + .85, 147.88, .433), f(a + .85, 147.88, .433));
        ink.flush();
      }
      printSign(g, f, font, 'UnionPay', [u + .441, 146.3, .487], 5.33, 1.07, m.glow.material, .17);
    }
    // Five-storey podiums on opposite sides, drawn with matching offset grids
    // but separate courtyards. Each overhead link contains levels 3 and 4.
    for (const [u, v, a] of unionpayWings) {
      const outline = square(u,v,a), lobby = square(u,v,a - 1.42);
      wrap(m.clear, lobby, .16, 8.72, 2);
      slab(m.fascia, outline, 8.54, 9.07);
      wrap(m.skin, outline, 9.02, 23.74, 3, outline, 1.96, 2);
      outline.forEach(([i, j], n) => {
        const f = face(i, j, ...outline[(n + 1) % 4]);
        for (let col = -9; col <= 9; col++) {
          const q = col * a / 9;
          panel(g, f, [.51, 14.79, .43], [q, 16.37, .209], m.fascia.material);
          if (col % 3 === 0) panel(g, f, [.39, 8.53, .452], [q, 4.36, -.213], m.trim.material);
        }
        for (const y of [13.81, 18.63]) sheet(m.trim, f, y - .749, y + .328, -a, a, .055);
      });
      slab(m.stone, outline, 23.43, 23.86);
      band(m.fascia, outline, 23.36, .64, .492);
      for (const side of [-1,1]) {
        box(m.bed, u, v + side * (a - 3.11), 24.01, 2 * a - 3.3, 3.77, .341);
        box(m.bed, u + side * (a - 3.12), v, 24.014, 3.77, 2 * a - 10, .346);
      }
      plant(k, u, v, 23.84, 23.33, 17.91);
      door(face(u - 6, v - a + 1.42, u + 6, v - a + 1.42), 6.87, 3.63);
      const left = u < x ? u + a - .1 : x + r - 2.61;
      const right = u < x ? x - r + 2.61 : u - a + .1;
      const link = rect(left, 38.81, right, 49.92);
      slab(m.fascia, link, 9.45, 10.03);
      wrap(m.clear, link, 10.02, 18.47, 2, link, 1.53, 2);
      slab(m.fascia, link, 18.43, 19.26);
      band(m.shade, link, 14.21, .209, .074);
      for (const edge of [38.75, 49.98]) for (let j = left + .69; j < right; j += 1.54)
        box(m.trim, j, edge, 14.16, .095, .152, 8.56);
    }
    open.flush();
    return k.group();
  },
};
