import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { both, magnoliaBearing } from './space-shanghai-white-magnolia-kit';
import { magnoliaStageGrid } from './space-shanghai-white-magnolia-stage';

// Studio MH's blue metalwork, edge-free glazing and projecting photo point.
// https://www.m-h.studio/en/projects/the-stage
// https://thestageshanghai.com/zh-Hans/experience
// Sections and fittings are estimated from the model's stair and pane spacing.
const { f, deck, chord, bottom, start, stop, nose, lip, half } = magnoliaStageGrid;

function stairGrips(steel: Members, enamel: Members) {
  // The original rails are flush with the solid side and the glass fins.
  // Return each grip into those rails. Leave both landing openings free.
  const run = stop - start, rise = deck - bottom, span = Math.hypot(run, rise);
  const bend = .069, inset = .016, cut = (bend + inset) / span;
  for (const side of both) for (const wall of [.048, 1.79]) {
    const sign = wall < 1 ? 1 : -1;
    const at = (t: number, depth: number, normal = 0) => f(
      side * (chord + wall + sign * depth),
      bottom + rise * t + .92 + normal * run / span,
      side * (start + run * t - normal * rise / span),
    );
    // Sweep the tube through both quarter bends. The section stays normal
    // to the slope, including the point where each return meets its socket.
    const section = (t: number, a: number) => Array.from({ length: 8 }, (_, i) => {
      const r = bend + sign * .022 * Math.cos(i * Math.PI / 4);
      return at(t + r * Math.sin(a) / span, .134 - bend + r * Math.cos(a), .022 * Math.sin(i * Math.PI / 4));
    });
    const rings = both.flatMap(s => Array.from({ length: 4 }, (_, i) =>
      s < 0 ? section(cut, (i - 3) * Math.PI / 6) : section(1 - cut, i * Math.PI / 6)));
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i-1], b = rings[i];
      a.forEach((p, j) => steel.quad(p, a[(j+1)%8], b[(j+1)%8], b[j]));
    }
    for (let i = 0; i <= 8; i++) {
      const end = i === 0 || i === 8;
      const t = i === 0 ? inset / span : i === 8 ? 1 - inset / span : i / 8;
      // Every second glass fin carries a saddle. The matching inner row
      // sits on the cobalt parapet, clear of the nosings below.
      enamel.strut(at(t, .002), at(t, .075), .066, 6);
      if (!end) steel.strut(at(t, .056), at(t, .134), .024, 6);
    }
  }
}

function lookout(enamel: Members, steel: Members, light: Members) {
  // The ten floor panes already sit on six ribs. Carry each rib below
  // the cantilever into the deeper perimeter beam of the circular deck.
  for (let i = 0; i <= 5; i++) {
    const x = half * (i / 2.5 - 1);
    const root = nose - .052, tip = lip - .046;
    const a = (dx: number, dz: number, dy: number) => f(x + dx, deck + dy, dz);
    for (const s of both) {
      const at = (z: number, y: number) => a(.018 * s, z, y);
      const p = at(root, -.153), q = at(root, -.378);
      const r = at(tip, -.209), u = at(tip, -.153);
      if (s > 0) enamel.quad(p, u, r, q);
      else enamel.quad(p, q, r, u);
    }
    steel.strut(a(0, root, -.378), a(0, tip, -.209), .089, 4, .018);
    // Base shoes stop below the line of sight across the river.
    enamel.strut(a(-.061, lip, -.188), a(.061, lip, -.188), .104, 4, .088);
    steel.strut(a(0, lip, -.16), a(0, lip, .134), .074, 4, .075);
    steel.strut(a(-.048, lip, .133), a(.048, lip, .133), .086, 4, .015);
  }
  // Recess the white strip on the inner face of each shoe. Neither the
  // horizon nor the glass walking surface receives a luminous overlay.
  for (let i = 0; i < 5; i++) {
    const x = half * (i / 2.5 - 1);
    const left = x + .049, right = x + 2 * half / 5 - .049;
    const bar = (sheet: Members, z: number, width: number, height: number) =>
      sheet.strut(f(left, deck+.038, z), f(right, deck+.038, z), width, 4, height);
    bar(enamel, lip-.021, .052, .059);
    bar(light, lip-.05, .012, .024);
  }
}

export const magnoliaStage26: ShanghaiSite = {
  key: 'whiteMagnoliaStageTrim26', ways: [], requires: [442978949],
  build(lots, material) {
    const { g, group, finish, outline } = block('The Stage lookout joinery', [-521.54, 236.7], lots, material);
    const angle = magnoliaBearing(outline(442978949));
    const steel = new Members(g, finish('Brushed steel', 0xb7c4cf, .48, .29, .11));
    const enamel = new Members(g, finish('Cobalt brackets', 0x164884, .32, .34, .27));
    const light = new Members(g, finish('Sill diffusers', 0xd7edff, .06, .42, .89));
    stairGrips(steel, enamel);
    lookout(enamel, steel, light);
    for (const batch of [steel, enamel, light]) batch.flush(geo => geo.rotateY(-angle));
    return group();
  },
};
