import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { museumKit, roof, upper, vec, type Axis, type Museum } from './space-shanghai-long-museum-kit';
import type { Vec3 } from './space-state';

// Atelier Deshaus, Long Museum (West Bund), pp. 38–39 and 47, details 14/16.
// https://jzgc.cug.edu.cn/__local/9/14/2E/FDBBB677DBD92B4A6B0B604636C_4891D1AE_4ED073.pdf?e=.pdf
// Continue the wall formwork in museumEnclosure and museumCirculation over
// the exposed soffits. Follow the actual twelve chords of museumVaults so
// a seam cannot disappear into the concrete between two sample points.
function soffit(k: Museum, a: number, b: number, stem: number, side: 1 | -1, tip: number) {
  const entrance = side < 0;
  const reach = entrance ? 4.04 : 4.76;
  const rise = entrance ? 2.27 : 2.78;
  const crown = entrance ? upper - .57 : roof - .65;
  const bottom = entrance ? 3.44 : 9.31;
  const wall = stem + side * .36;
  const count = Math.round((b - a) / 1.214);
  const pitch = (b - a) / count;
  const seam = k.m.dark;
  const section = [[bottom, wall + side * .0024]];
  for (let i = 0; i <= 12; i++) {
    const angle = Math.PI * i / 24;
    const c = Math.cos(angle), s = Math.sin(angle);
    const offset = .0024 / Math.hypot(rise * c, reach * s);
    section.push([crown - rise * (1 - s) - offset * reach * s,
      wall + side * (reach * (1 - c) + offset * rise * c)]);
  }
  section.push([crown - .0024, tip]);
  // Carry the existing estimated 1.21 x 2.44 m board module around the
  // bend by distance along the soffit, including the flat cantilever tip.
  let station = bottom - (entrance ? .05 : 0);
  for (let i = 1; i < section.length; i++) {
    const [y, v] = section[i - 1], [h, w] = section[i];
    const span = Math.hypot(h - y, w - v);
    const p = (u: number, d: number): Vec3 => [u, y + (h - y) * d / span, v + (w - v) * d / span];
    const strip = (u: number, x: number, start: number, end: number) => {
      if (side > 0) seam.quad(p(u, start), p(x, start), p(x, end), p(u, end));
      else seam.quad(p(x, start), p(u, start), p(u, end), p(x, end));
    };
    for (let j = 1; j < count; j++) {
      const u = a + j * pitch;
      strip(u - .004, u + .004, 0, span);
    }
    for (let joint = 2.44 - station % 2.44; joint < span; joint += 2.44) {
      for (let j = 0; j < count; j++) {
        const u = a + j * pitch;
        strip(u + .004, u + pitch - .004, Math.max(0, joint - .004), Math.min(span, joint + .004));
      }
    }
    // Match the paired 48 mm tie marks on the sign wall. Keep each mark
    // on one chord and stop below the crown, as on the gallery walls.
    if (entrance && station < 6.5) {
      for (const row of [3.954, 5.184, 6.394]) {
        if (row < station || row >= station + span) continue;
        const d = Math.max(.024, Math.min(span - .024, row - station));
        for (let j = 0; j < count; j++) for (const offset of [.211, .791]) {
          const u = a + (j + offset) * pitch;
          const rim = (n: number) => p(u + .024 * Math.cos(n * Math.PI / 3), d - .024 * Math.sin(n * Math.PI / 3));
          seam.quad(rim(0), rim(1), rim(2), rim(3));
          seam.quad(rim(0), rim(3), rim(4), rim(5));
        }
      }
    }
    station += span;
  }
}

// Existing roof lights are only 220 mm across. Seat a pair of inclined
// aluminium blades over each bay. The sheet is 3 mm per detail 16. Blade
// count, tilt and frame offsets are estimates. Leave the slots open.
function shades(k: Museum, axis: Axis, a: number, b: number, s: number, seatEnd = b) {
  const { panel, m } = k;
  const bays = Math.floor((b - a) / 2.08);
  const bars = [a + .17];
  for (let i = 1; i < bays; i++) {
    const t = a + (b - a) * i / bays;
    if (t < seatEnd - .21) bars.push(t);
  }
  bars.push(seatEnd - .17);
  const cross = axis === 'u' ? 'v' : 'u';
  // Keep the crossbars 6 mm inside the outer rail faces. Let the rails
  // project 5 mm past both end bars so their cut faces never coincide.
  for (const edge of [-.126, .126])
    panel(m.dark, axis, a + .145, seatEnd - .145, s + edge, .024, roof + .195, roof + .238);
  for (let i = 0; i < bars.length; i++) {
    const t = bars[i];
    panel(m.zinc, cross, s - .132, s + .132, t, .04, roof + .237, roof + .304);
    if (i === bars.length - 1) break;
    const from = t + .019, to = bars[i + 1] - .019;
    for (const center of [-.057, .057]) {
      const p = (x: number, side: number, lift: number) =>
        vec(axis, x, roof + .27 + .026 * side + lift, s + center + side * .048);
      const start = axis === 'u' ? from : to, end = axis === 'u' ? to : from;
      const A = p(start, -1, 0), B = p(start, 1, 0), C = p(end, 1, 0), D = p(end, -1, 0);
      const E = p(start, -1, .003), F = p(start, 1, .003), G = p(end, 1, .003), H = p(end, -1, .003);
      m.zinc.quad(E, F, G, H);
      m.zinc.quad(D, C, B, A);
      m.zinc.quad(A, E, H, D);
      m.zinc.quad(B, C, G, F);
    }
  }
}

export const westLongCraft: ShanghaiSite = {
  key: 'longMuseumVaultDetails', ways: [], requires: ['relation/9653742'],
  build(lots, material, font) {
    const k = museumKit(lots, material, font);
    soffit(k, 18.35, 31.73, 57.8, -1, 49.43);
    soffit(k, .09, 16.13, 49.4, 1, 56.27);
    soffit(k, 40.72, 56.79, 49.4, 1, 56.32);
    // Only the nine glazed seams between planted roofs have sunshades.
    for (const s of [16.24, 32.48]) shades(k, 'v', 16.6, 41.5, s);
    for (const s of [16.24, 32.48, 56.84]) shades(k, 'v', 0, 16.6, s);
    shades(k, 'u', 0, 48.72, 16.6);
    // At u=16.24 the glazed joint meets the drain over a shear wall,
    // then the open terrace. Keep its original mullion pitch up to there.
    shades(k, 'u', 0, 40.6, 41.5, 16.24);
    shades(k, 'u', 16.24, 32.48, 33.2);
    shades(k, 'u', 56.84, 73.1, 33.2);
    const group = k.group();
    group.name = 'Long Museum West Bund | Vault formwork and skylight shades';
    return group;
  },
};
