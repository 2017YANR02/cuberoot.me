import { between, block, front, length, lettering, localFace, panel, planPoint, scaled, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 光大安石中心二号楼. The project schedule lists 23 built floors (marketed
// as 27), 99.6 m, and a two-storey 10.3 m hall. The plaza corner fans out
// towards the crown. The lower cut and setback depths are photo estimates.
// https://caomeiheqiezi.com/uploads/allimg/210115/205H14553-3.jpg
// https://caomeiheqiezi.com/uploads/allimg/210115/205H16330-5.jpg
// https://www.sohu.com/a/341348971_305094
export const bankT08: ShanghaiSite = {
  key: 'bankT08',
  ways: [1267812603],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('EBA Center T2', [1166, -656], lots, material);
    const upper = outline(1267812603);
    if (upper.length !== 9 || Math.abs(length(upper[0], upper[1]) - 39.92) > .16)
      throw Error('Check the Jingzhou Road T2 plan against the T1 gallery');
    const lower = upper.slice();
    lower[4] = between(upper[3], upper[4], 1.49);
    lower[5] = between(upper[6], upper[5], 1.34);
    const hall = 10.3, pitch = 4.1, roof = hall + 20 * pitch, crown = 99.6;
    const glass = curtain(finish('office ribbons', 0x49687f, .42, .24, .032), 'laminate');
    const crystal = curtain(finish('plaza fold', 0x6d889c, .36, .23, .055), 'laminate');
    const lobby = curtain(finish('arcade glass', 0x31475a, .31, .25), 'entrance');
    const shade = finish('recessed spandrels', 0x2b4055, .46, .4);
    const steel = finish('silver fins', 0x91a6b6, .54, .31, .168);
    const stone = finish('terrace decks', 0x8999a4, .23, .59);
    const letters = finish('plaza lettering', 0xeee9df, .4, .33, 1.1);
    const light = finish('warm lit rooms and soffits', 0xf8cf96, .2, .4, .62);
    const occupied = new Members(g, light);
    const foliage = finish('roof beds', 0x657654, .05, .86);
    const panes = new Members(g, glass), bevel = new Members(g, crystal);
    const foyer = new Members(g, lobby), dark = new Members(g, shade), silver = new Members(g, steel);
    const wide = new Members(g, stone);

    g.extrude({ points: scaled(lower, 1.011) }, -.46, .59, stone);
    g.extrude({ points: scaled(lower, 1.007) }, hall - .39, .41, shade);
    g.extrude({ points: scaled(upper, 1.007) }, roof - .14, .41, stone);
    function panesOn(f: Face, bottom: number, top: number, l: number, r: number, d: number, u: number) {
      foyer.quad(f(r, bottom, d), f(r, top, d), f(l, top, d), f(l, bottom, d),
        u, 0, u + Math.round((r - l) / 1.68), 1);
    }

    // At the plaza the chamfer broadens as the two adjacent walls narrow.
    // Each horizontal band terminates exactly at its two moving corners.
    for (let i = 0; i < upper.length; i++) {
      const j = (i + 1) % upper.length;
      const face = front(lower[i], lower[j]);
      const span = length(lower[i], lower[j]), end = length(upper[i], upper[j]);
      const bays = Math.round((span + end) / 3.02);
      // Two diagonal creases frame the bright west facet. Their slopes
      // continue through sill, glass, and spandrel without a flat overlay.
      const fold = i === 5 ? 4 : i === 3 ? bays - 3 : 0;
      const wall = (y: number) => {
        const t = (y - hall) / (roof - hall);
        const a = between(lower[i], upper[i], t), b = between(lower[j], upper[j], t);
        const f = front(a, b), w = length(a, b);
        const split = fold / bays;
        const corner = i === 5 ? .416 * span * (1 - t) + .054 * end * t
          : .618 * span * (1 - t) + .934 * end * t;
        return (u: number, d = 0) => {
          const weight = fold ? Math.min(u / split, (1 - u) / (1 - split)) : 0;
          const shift = weight * (corner - split * w);
          return f(w * (.5 - u) - shift, y, d - weight * 1.45 * (1 - t));
        };
      };
      const ribbon = (m: Members, y: number, h: number, k: number) => {
        const a = wall(y), b = wall(y + h);
        const windows = m === panes || m === bevel;
        const cuts = [0, bays];
        if (fold) cuts.push(fold);
        // Separate occupied suites retain a few lit windows when the
        // baked scene is viewed without the runtime curtain material.
        const seed = (k * 41 + i * 61 + i * k * 11) % 79;
        const lit = windows && seed % 6 < 4 && bays >= 7;
        const first = 1 + seed % Math.max(1, bays - 4), last = first + 1 + seed % 3;
        if (lit) cuts.push(first, last);
        cuts.sort((p, q) => p - q);
        for (let n = 1; n < cuts.length; n++) {
          const x = cuts[n - 1], z = cuts[n];
          if (x === z) continue;
          const l = x / bays, r = z / bays;
          const coat = lit && x >= first && z <= last ? (seed % 5 ? silver : occupied) : m;
          coat.quad(a(l), b(l), b(r), a(r), 37 * i + x, k, 37 * i + z, k + 1);
        }
      };
      for (let k = 0; k < 20; k++) {
        const y = hall + pitch * k;
        ribbon(dark, y, .33, k);
        ribbon(silver, y + .33, .084, k);
        ribbon(i === 4 ? bevel : panes, y + .414, 3.132, k);
        ribbon(wide, y + 3.546, .119, k);
        ribbon(dark, y + 3.665, pitch - 3.665, k);
      }
      const base = wall(hall), top = wall(roof);
      for (let k = 0; k < bays; k++) {
        const t = k / bays, edge = k === 0 || k === fold, d = edge ? .235 : k % 3 ? .092 : .145;
        const w = (edge ? .098 : .053) / end;
        const l = k === 0 ? 0 : t - w, r = k === 0 ? w * 2.3 : t + w;
        dark.quad(base(l, -.014), top(l, -.014), top(l, d), base(l, d));
        dark.quad(base(r, d), top(r, d), top(r, -.014), base(r, -.014));
        const cap = edge || k % 3 === 1 ? silver : dark;
        cap.quad(base(l, d), top(l, d), top(r, d), base(r, d));
      }

      // Full-height glass foyer behind silver piers.
      const slots = Math.max(2, Math.round(span / 2.1));
      panesOn(face, .1, hall - .35, -span / 2, span / 2, 0, i * 42);
      for (let k = 0; k < slots; k++) {
        const x = span * (.5 - k / slots);
        const pier = k % 4 === 0;
        panel(g, face, [pier ? .32 : .089, 9.88, pier ? .44 : .157], [x, 5.01, pier ? .144 : .048], pier ? steel : shade);
      }
      for (const y of [3.68, 6.76, 9.84]) panel(g, face, [span - .482, .086, .178], [0, y, .034], steel);
      if (i === 4 || i === 3 || i === 8) {
        const w = i === 4 ? 6.8 : 10;
        panel(g, face, [w, .34, 3.6], [0, 4.27, 1.7], steel);
        panel(g, face, [w - .16, .095, 3.2], [0, 4.09, 1.79], shade);
        for (const x of [-1, 0, 1]) {
          panel(g, face, [2.1, 3.3, .19], [x * 2.12, 1.77, .175], shade);
          panesOn(face, .23, 3.19, x * 2.12 - .96, x * 2.12 + .96, .275, 211 + x);
          panel(g, face, [.06, 3.13, .086], [x * 2.12, 1.7, .285], steel);
          panel(g, face, [1.43, .084, .21], [x * 2.12, 4.02, 2.83], light);
          for (const side of [-1, 1]) panel(g, face, [.038, .86, .089], [x * 2.12 + .144 * side, 1.38, .307], steel);
        }
      }
    }

    // The two cut-back wings have lower parapets than the office core.
    const high: Plan = [between(upper[0], upper[1], .182), ...upper.slice(1, 7)];
    g.extrude({ points: scaled(high, .998) }, roof + .17, crown - roof - .17, shade);
    high.forEach((a, i) => {
      const b = high[(i + 1) % high.length], w = length(a, b), f = front(a, b);
      const count = Math.max(2, Math.round(w / 1.52));
      panel(g, f, [w - .34, 5.2, .19], [0, roof + 2.94, -.012], stone);
      for (let k = 0; k < count; k++) {
        const x = w * ((k + .5) / count - .5);
        panel(g, f, [w / count - .441, 4.85, .09], [x, roof + 2.9, .108], i === 4 ? steel : shade);
      }
      for (const y of [roof + .57, roof + 5.41, crown - .19])
        panel(g, f, [w - .632, .105, .272], [0, y, .051], steel);
      if (i !== 4)
        panes.quad(f(w / 2 - .19, roof + .574, .16), f(w / 2 - .19, roof + 3.99, .16),
          f(.19 - w / 2, roof + 3.99, .16), f(.19 - w / 2, roof + .574, .16),
          37 * i, 20, 37 * i + count, 21);
    });
    const logo = front(upper[4], upper[5]);
    lettering(g, logo, font, '光大安石中心', [0, 96.32, .094], 19.95, 2.55, letters, .16);
    const axis = localFace(1112.2 - 1166, -557.9 + 656, Math.atan2(-22.1, 29.8));
    for (const edge of [7, 8, 0]) {
      const a = upper[edge], b = edge ? upper[(edge + 1) % upper.length] : high[0];
      const f = front(a, b), w = length(a, b);
      wide.quad(f(w / 2, roof + .16), f(w / 2, roof + 1.29), f(-w / 2, roof + 1.29), f(-w / 2, roof + .16));
      silver.strut(f(w / 2 - .065, roof + 1.28), f(.065 - w / 2, roof + 1.28), .097);
      const n = Math.round(w / 1.71);
      for (let j = 0; j < n; j++)
        dark.strut(f(w * (.5 - j / n), roof + .156), f(w * (.5 - j / n), roof + 1.32), .074);
    }
    for (const z of [-53, -43.5, -34]) {
      panel(g, axis, [1.46, .47, 7.37], [123.12, roof + .447, z], stone);
      panel(g, axis, [1.27, .44, 7.17], [123.12, roof + .851, z], foliage);
    }
    for (const x of [94, 103, 112]) {
      panel(g, axis, [7.6, 1.78, 5.55], [x, crown + .645, -45.1], stone);
      for (let l = 0; l < 4; l++)
        panel(g, axis, [6.32, .108, .22], [x, crown + .29 + l * .304, -42.3], shade);
      for (let l = 0; l < 9; l++)
        panel(g, axis, [6.92, .139, .324], [x, crown + 1.56, -47.24 + .54 * l], shade);
    }

    // East half of K. The open joint at u=60 matches T1's 5.2–10.3 m gallery.
    // B continues south along Jingzhou Road, with a planted setback roof.
    // https://caomeiheqiezi.com/uploads/allimg/210115/205H145I-1.jpg
    function deck(lo: number, hi: number, m: Members) {
      const ring: Plan = [[60, -28], [124, -28], [124, 6.42], [106.2, 6.42], [106.2, -17], [60, -17]];
      for (let i = 1; i < ring.length; i++) {
        const [u, v] = ring[i - 1], [x, z] = ring[i];
        m.quad(axis(u, lo, v), axis(u, hi, v), axis(x, hi, z), axis(x, lo, z));
      }
      for (const [x, z, w, d] of [[60, -28, 64, 11], [106.2, -17, 17.8, 23.42]]) {
        m.quad(axis(x, hi, z), axis(x, hi, z + d), axis(x + w, hi, z + d), axis(x + w, hi, z));
        m.quad(axis(x, lo, z), axis(x + w, lo, z), axis(x + w, lo, z + d), axis(x, lo, z + d));
      }
    }
    deck(5.2, 5.66, dark);
    deck(9.887, 10.3, silver);
    panel(g, axis, [17.76, 5.79, 23.37], [115.1, 2.435, -5.29], shade);
    panel(g, axis, [17.95, .566, 23.61], [115.1, -.171, -5.29], stone);
    const bFront = front(planPoint(axis, 124, 6.42), planPoint(axis, 106.2, 6.42));
    const bWest = front(planPoint(axis, 106.2, 6.42), planPoint(axis, 106.2, -17));
    const bEast = front(planPoint(axis, 124, -28), planPoint(axis, 124, 6.42));
    function arcade(f: Face, w: number, low: boolean, start: number) {
      const bottom = low ? .07 : 5.51;
      const n = Math.round(w / 1.69);
      if (low) panesOn(f, .068, 5.24, -w / 2, w / 2, .029, start);
      panesOn(f, 5.66, 9.887, -w / 2, w / 2, 0, start + 42);
      for (let k = 0; k <= n; k++) {
        const x = (w - .594) * (k / n - .5);
        panel(g, f, [.105, 10.09 - bottom, .208], [x, (bottom + 10.09) / 2, .084], k % 3 ? shade : steel);
      }
      for (const y of low ? [3.52, 5.31, 8.9] : [8.9]) panel(g, f, [w - .445, .156, .173], [0, y, .084], steel);
    }
    arcade(bFront, 17.8, true, 152);
    arcade(bWest, 23.42, true, 230);
    arcade(bEast, 34.42, false, 326);
    // The east elevation runs from south to north in face coordinates.
    // B occupies the southern 23.42 m, then the open gallery begins.
    panesOn(bEast, .068, 5.24, -17.21, 6.21, .029, 362);
    for (let k = 0; k < 14; k++)
      panel(g, bEast, [.092, 5.32, .185], [-17.11 + 1.7 * k, 2.6, .06], k % 4 ? shade : steel);
    arcade(front(planPoint(axis, 106.2, -17), planPoint(axis, 60, -17)), 46.2, false, 418);
    arcade(front(planPoint(axis, 60, -28), planPoint(axis, 124, -28)), 64, false, 510);
    for (const x of [64, 73, 82, 91, 100, 109, 118]) {
      for (const z of [-25.9, -19.1]) {
        silver.strut(axis(x, -.434, z), axis(x, 5.306, z), .716, 10);
        panel(g, axis, [.928, .741, .926], [x, -.0865, z], shade);
        panel(g, axis, [.916, .481, .918], [x, 5.1285, z], stone);
      }
    }
    for (const x of [110.33, 119.84])
      for (const z of [-10.89, .73]) {
        panel(g, axis, [7.73, .483, 10.17], [x, 10.408, z], stone);
        panel(g, axis, [7.13, .209, 9.53], [x, 10.683, z], foliage);
      }

    for (const m of [panes, bevel, foyer, dark, silver, wide, occupied]) m.flush();
    return group();
  },
};
