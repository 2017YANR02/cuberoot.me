import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Lester Institute, 505 East Changzhi Road. ECADI's restoration record
// identifies the scientific motifs and the surviving bronze door panels.
// https://diis.org.cn/Cn/Data/View/492
// Arcplus 2023 ESG report, pp. 78–79, restored garden elevation at dusk.
// https://static.cninfo.com.cn/finalpage/2024-03-30/1219466040.PDF#page=39
// Use the same garden chord, drum radius and sill datums as bankB06.
// Relief depth, lantern profile and arrangement of the tools are estimates.
const pair = [-1, 1] as const;
type Relief = { stone: Members; steel: Members; brass: Members; glass: Members };

// Triangular bead set into a backing surface. A bisected joint carries the
// arris continuously through a bend without uncapped ends on the relief.
function bead(m: Members, f: Face, path: Plan, width: number, back: number, face: number, closed = false) {
  const n = path.length;
  const sides = path.map(([x, y], j) => {
    const [u, v] = path[(j + 1) % n], len = Math.hypot(u - x, v - y);
    return [(y - v) / len, (u - x) / len];
  });
  const rows = path.map(([x, y], j) => {
    const a = sides[!closed && j === 0 ? 0 : (j + n - 1) % n];
    const b = sides[!closed && j === n - 1 ? n - 2 : j];
    const r = width / (2 * Math.max(.21, 1 + a[0] * b[0] + a[1] * b[1]));
    const u = (a[0] + b[0]) * r, v = (a[1] + b[1]) * r;
    return [f(x - u, y - v, back), f(x, y, face), f(x + u, y + v, back)];
  });
  for (let j = closed ? 0 : 1; j < n; j++) {
    const a = rows[(j + n - 1) % n], b = rows[j];
    m.quad(a[0], b[0], b[1], a[1]);
    m.quad(a[1], b[1], b[2], a[2]);
  }
  if (!closed) {
    const a = rows[0], b = rows[n - 1];
    m.triangle(a[0], a[1], a[2]);
    m.triangle(b[2], b[1], b[0]);
  }
}

function strip(m: Members, f: Face, x: number, lo: number, hi: number, width: number,
  back: number, face: number, bevel: number, lampY?: number) {
  const ring = (d: number, b: number) => {
    const w = width / 2 - b;
    return [f(x + w, lo + b, d), f(x + w, hi - b, d), f(x - w, hi - b, d), f(x - w, lo + b, d)];
  };
  const a = ring(back, 0), b = ring(face, bevel);
  if (lampY === undefined) m.quad(b[0], b[1], b[2], b[3]);
  else {
    const w = width / 2 - bevel;
    m.quad(b[0], b[1], b[2], b[3], 256 + w, 256 + lo + bevel - lampY, 256 - w, 256 + hi - bevel - lampY);
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.quad(a[i], a[j], b[j], b[i]);
  }
}

// Eight shield plaques remain on the original arcade. Add the uplight
// return just above the shelf, below each of the existing bronze beads.
function shields({ stone, brass, glass }: Relief, garden: Face, pitch: number) {
  for (let j = -3.5; j <= 3.5; j++) {
    const f: Face = (u, y, d) => garden(j * pitch * .966 + u, y, d);
    strip(stone, f, 0, 4.657, 5.35, .418, .165, .179, .011, 4.66);
    strip(brass, f, 0, 4.625, 4.664, .281, .154, .264, .005);
    const top: Face = (u, v, h = 0) => f(u, h, -v);
    bead(glass, top, [[-.102, -.226], [.102, -.226]], .046, 4.656, 4.668);
  }
}

// The central pair has four distinct openwork panels. The recessed outer
// pairs continue the border and cross rail behind their own archways.
function portico({ brass, glass }: Relief, f: Face, pitch: number) {
  for (let i = -1; i <= 1; i++) for (const s of pair) {
    const x = i * pitch + s * .361;
    const leaf: Face = (u, y, d) => f(x + u, y, d);
    const w = .241, lo = 1.003, hi = 2.348;
    // Stand clear of the pull next to the meeting stile.
    bead(brass, leaf, [[-w, lo], [w, lo], [w, hi], [-w, hi]], .024, .17, .211, true);
    strip(brass, leaf, 0, 1.644, 1.708, .491, .168, .212, .008);
    for (const y of [1.325, 2.026]) {
      const pane: Face = (u, v, d) => leaf(u, y + v, d);
      glass.quad(pane(.24, -.323, .1865), pane(.24, .323, .1865), pane(-.24, .323, .1865), pane(-.24, -.323, .1865), 1, 0, 0, 1);
      const draw = (path: Plan, closed = false, width = .018) =>
        bead(brass, pane, path, width, .181, .2075, closed);
      draw([[-.218, -.281], [.218, -.281], [.218, .281], [-.218, .281]], true, .012);
      if (i) {
        // The flanking leaves are foreshortened in the portico view.
        // Keep the grid at a coarser scale than the central four panels.
        for (const side of pair) {
          const u = side * .121;
          draw([[u, -.28], [u, .28]], false, .014);
        }
        draw([[-.218, 0], [0, -.167], [.218, 0], [0, .167]], true);
        continue;
      }
      if (s < 0 && y > 2) {
        // Equal-arm balance and two suspended pans.
        draw([[0, -.28], [0, .277]]);
        draw([[-.211, .154], [0, .183], [.211, .154]]);
        draw([[-.128, -.28], [-.069, -.213], [.069, -.213], [.128, -.28]]);
        for (const sign of pair) {
          const cx = sign * .127;
          draw([[cx - .085, -.063], [cx, .168], [cx + .085, -.063]], true, .012);
          draw([[cx - .085, -.063], [cx, -.126], [cx + .085, -.063]]);
        }
      } else if (s < 0) {
        // Bound book, paired leaves and spine.
        for (const sign of pair) {
          draw([[0, -.2], [sign * .083, -.16], [sign * .207, -.17], [sign * .207, .195],
            [sign * .083, .202], [0, .151]]);
          for (const v of [-.111, -.014, .083]) {
            draw([[sign * .04, v], [sign * .096, v + .025], [sign * .17, v + .02]], false, .011);
          }
        }
        draw([[0, -.28], [0, .151]]);
      } else if (y > 2) {
        // Graduated beaker and pouring lip.
        draw([[-.214, .222], [-.153, .147], [-.151, -.174], [-.108, -.226],
          [.108, -.226], [.151, -.174], [.151, .222]], true);
        draw([[-.15, -.059], [.15, -.059]]);
        for (let k = 0; k < 4; k++) draw([[.15, -.152 + .094 * k], [.082, -.152 + .094 * k]], false, .013);
      } else {
        // Test tubes held by the common rack.
        for (const u of [-.132, 0, .132]) {
          draw([[u - .043, .174], [u - .043, -.171], [u, -.223], [u + .043, -.171], [u + .043, .174]]);
          draw([[u - .062, .174], [u + .062, .174]]);
        }
        draw([[-.216, .064], [.216, .064]]);
        draw([[-.216, -.117], [.216, -.117]]);
      }
    }
  }
}

// The two angled elevations retain a V on each division. The broader
// meeting bars at 68.4% of the height are already in the original mesh.
function casements({ steel, stone }: Relief, f: Face, angleBay: boolean) {
  for (let column = -1; column <= 1; column++) {
    const x = .736 * column;
    for (const [y, h] of [[7.618, 2.36], [12.019, 2.327], [16.152, 2.057]]) {
      const datum = (t: number) => y + (t - .5) * h;
      let last = datum(0);
      for (const t of [.228, .456, .684, .842, 1]) {
        const hi = datum(t);
        if (t !== .684 && t !== 1) {
          bead(steel, f, [[x - .333, hi], [x + .333, hi]], .026, .009, .04);
        }
        if (angleBay) {
          bead(steel, f, [[x - .299, hi], [x, last + .024], [x + .299, hi]], .019, .009, .036);
        }
        last = hi;
      }
    }
    for (const [lo, hi] of [[8.834, 10.783], [13.222, 15.048], [17.218, 18.884]]) {
      strip(stone, f, x, lo, hi, .695, -.006, .031, .047);
      strip(stone, f, x, lo + .312 * (hi - lo), hi - .35 * (hi - lo), .146, .023, .069, .021);
    }
  }
}

function tracery({ steel, stone }: Relief, f: Face, angleBay: boolean) {
  for (let k = -1; k <= 1; k++) {
    const x = .741 * k, shoulder = 20.299 - .296 * Math.abs(k);
    const p: Plan = [[x - .342, 19.039], [x - .34, shoulder], [x - .242, shoulder + .299],
      [x, shoulder + .515], [x + .242, shoulder + .299], [x + .34, shoulder], [x + .342, 19.039]];
    bead(stone, f, p, .078, -.005, .086);
    // Finish the baked centre mullion (head at 20.1225) at the transom.
    bead(steel, f, [[x, 20.11], [x, 20.271]], .042, .031, .056);
    let last = 19.042;
    for (const y of [19.464, 19.894, 20.271]) {
      const w = y > shoulder ? .251 : .338;
      bead(steel, f, [[x - w, y], [x + w, y]], .036, .032, .068);
      if (angleBay) bead(steel, f, [[x - w, y], [x, last + .025], [x + w, y]], .025, .033, .054);
      last = y;
    }
  }
  // Two small lozenges between the tips and the existing stone hood.
  for (const side of pair) {
    const at = side * .477;
    bead(stone, f, [[at, 20.471], [at + .214, 20.614], [at, 20.757], [at - .214, 20.614]], .085, -.004, .083, true);
  }
}

// Flat local coordinates on the sixteen original lights of the dome.
// Leave every fourth lit pane exposed. The remaining bays are blind metal
// in the base mesh, where the sunset elevation shows backlit glazing.
function drum({ steel, glass }: Relief, f: Face, blind: boolean) {
  const lo = 22.492, shoulder = 25.193, tip = 25.549;
  if (blind) {
    glazing(glass, f, .132, lo, shoulder, tip, .021);
  }
  bead(steel, f, [[-.132, lo], [-.132, shoulder], [0, tip], [.132, shoulder], [.132, lo]], .032, -.003, .047, true);
  for (let j = 1; j <= 7; j++) {
    const h = lo + j * (shoulder - lo) / 8;
    bead(steel, f, [[-.132, h], [.132, h]], .024, .002, .041);
  }
}

// A continuous height coordinate prevents the glass shader from starting
// a second lintel highlight in the little triangle at the cusp.
function glazing(m: Members, f: Face, w: number, lo: number, shoulder: number, tip: number, depth: number) {
  const h = (shoulder - lo) / (tip - lo);
  const a = f(w, shoulder, depth), b = f(-w, shoulder, depth);
  m.quad(f(w, lo, depth), a, b, f(-w, lo, depth), 1, 0, 0, h);
  m.triangle(a, f(0, tip, depth), b, 1, h, .5, 1, 0, h);
}

// Cap the apices already pulled out to 1.052 r in the baked 64-step
// lathe. A narrow flat and two returns give a crisp edge in raking light.
const ribProfile = [[4.137, 22.444], [4.137, 25.282], [4.027, 26.172], [3.811, 26.908],
  [3.459, 27.617], [2.97, 28.168], [2.339, 28.559], [1.487, 28.837]];
function rib({ stone }: Relief, f: Face) {
  const rows = ribProfile.map(([r, y]) => [
    f(.044 * r, y, 1.017 * r), f(.034 * r, y, 1.058 * r),
    f(-.034 * r, y, 1.058 * r), f(-.044 * r, y, 1.017 * r),
  ]);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    for (let j = 0; j < 3; j++) {
      stone.quad(a[j], b[j], b[j + 1], a[j + 1], 0, a[j][1], 1, b[j][1]);
    }
  }
}

// The small round lantern is seated on the 24-sided bronze crown. Sixteen
// facets align with the dome lights. The steel lid returns to a closed top.
function lantern({ stone, steel, glass }: Relief, ring: (a: number, radius: number) => Face) {
  const tangent = Math.tan(Math.PI / 16);
  for (let i = 0; i < 16; i++) {
    const f = ring((i + .5) * Math.PI / 8, 0);
    const right = (r: number, y: number) => f(tangent * r, y, r);
    const left = (r: number, y: number) => f(-tangent * r, y, r);
    const section = (m: Members, r0: number, y0: number, r1: number, y1: number) =>
      m.quad(right(r0, y0), right(r1, y1), left(r1, y1), left(r0, y0));
    section(stone, 1.55, 28.771, 1.621, 28.791);
    section(stone, 1.621, 28.791, 1.578, 28.997);
    section(stone, 1.578, 28.997, 1.502, 29.029);
    section(stone, 1.502, 29.029, 1.502, 29.54);
    section(stone, 1.502, 29.54, 1.417, 29.68);
    section(stone, 1.417, 29.68, 1.247, 29.699);
    section(steel, 1.247, 29.699, 1.247, 29.758);
    steel.triangle(left(1.247, 29.758), right(1.247, 29.758), f(0, 29.818));
    const w = .119;
    glazing(glass, f, w, 29.02, 29.333, 29.462, 1.51);
    bead(stone, f, [[-w, 29.004], [-w, 29.333], [0, 29.462], [w, 29.333], [w, 29.004]], .079, 1.498, 1.574);
  }
}

export const lester26: ShanghaiSite = {
  key: 'lesterArcadeReliefs', ways: [], requires: [1317964106],
  build(lots, material) {
    const { g, group, outline, finish } = block('Lester Institute reliefs', [-558.2, 92.15], lots, material);
    const p = outline(1317964106), garden = front(p[11], p[12]);
    const ring = (a: number, radius: number): Face => {
      const c = Math.cos(a), s = Math.sin(a);
      return (u, y, d = 0) => garden(u * c - (radius + d) * s, y, -6.55 + u * s + (radius + d) * c);
    };
    const m: Relief = {
      stone: new Members(g, heritageFinish(finish('stone reveals', 0xd5c5b1, .034, .8, .242), 'granite')),
      steel: new Members(g, heritageFinish(finish('sash bars', 0x2b403b, .42, .4, .029), 'bronze')),
      brass: new Members(g, heritageFinish(finish('bronze screens', 0x9e7343, .58, .36, .135), 'bronze')),
      glass: new Members(g, heritageFinish(finish('amber lights', 0xce8b3c, .168, .32, .735), 'display')),
    };
    // The 14–16 mm gap to the original glass and blind inserts can
    // quantise away at the far zoom. Keep the brass and glass together.
    for (const material of [m.glass.material, m.brass.material]) {
      material.polygonOffset = true;
      material.polygonOffsetUnits = -1;
    }
    const pitch = length(p[11], p[12]) / 7;
    portico(m, (u, y, d = 0) => garden(u, y, d - 4.07), pitch);
    shields(m, garden, pitch);
    for (let i = 0; i < 8; i++) {
      const f = ring(i * Math.PI / 4, 5.08), diagonal = i === 1 || i === 7;
      if (diagonal || i === 0) casements(m, f, diagonal);
      tracery(m, f, diagonal);
    }
    for (let j = 0; j < 16; j++) {
      rib(m, ring(j * Math.PI / 8, 0));
      drum(m, ring((j + .5) * Math.PI / 8, 4.137), j % 4 !== 0);
    }
    lantern(m, ring);
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
