import { edge, gates, glazedEdges, tier, type Deck } from './space-shanghai-jin-mao-deck-kit';

// Match both outlines of the outward-sloping last tier. The original
// flanges, fins, pier lights and stainless crown remain in the old mesh.
export function curtain(k: Deck) {
  const { m, members, rod } = k;
  const transoms: (() => void)[] = [];
  for (let i = 0; i < tier.base.length; i++) {
    const { at, cells } = edge(i);
    const atHeight = (u: number, y: number, depth = 0) => edge(i, y).at(u, y, depth);
    const band = (mat: typeof m.pane, left: number, right: number, lo: number, hi: number, inset: number) => {
      if (right - left < .001) return;
      members(mat).quad(atHeight(left, lo, inset), atHeight(left, hi, inset),
        atHeight(right, hi, inset), atHeight(right, lo, inset), left, lo, right, hi);
    };
    const inward = (mat: typeof m.pane, top: number, inset: number) => {
      members(mat).quad(at(cells, 0, inset), atHeight(cells, top, inset),
        atHeight(0, top, inset), at(0, 0, inset), cells, 0, 0, top);
    };
    if (!glazedEdges.includes(i % 14)) {
      inward(i % 14 === 2 ? m.steel : m.slate, 4.22, .017);
      continue;
    }
    const gate = gates.find(g => g.edge === i);
    const runs = gate
      ? [[0, gate.cell], [gate.cell + 1, cells]].filter(([a, b]) => b > a)
      : [[0, cells]];
    // The plenum hides services behind the top part of the glazing.
    band(m.shadow, 0, cells, 4.15, 6.4, .061);
    for (const [l, r] of runs) {
      band(m.pane, l, r, 0, 6.4, 0);
      band(m.slate, l, r, 0, .225, -.009);
      const a = at(l, 0, .19), b = at(r, 0, .19);
      members(m.steel).quad(b, at(r, .224, .19), at(l, .224, .19), a);
      rod(m.slate, at(l, .217, .11), at(r, .217, .11), .224, 4, .047);
      rod(m.chrome, at(l, .238, .195), at(r, .238, .195), .056, 4, .016);
    }
    if (gate) transoms.push(() => band(m.pane, gate.cell, gate.cell + 1, 3.26, 6.4, 0));
    for (const h of [3.37, 4.11]) {
      rod(m.steel, atHeight(0, h, .027), atHeight(cells, h, .027), .098, 4, .069);
    }
    // Narrow room-side mullions align with each pair of outer fins. No
    // horizontal bar crosses the two full-height boarding openings.
    for (let j = 0; j <= cells; j++) {
      const w = j === 0 || j === cells ? .113 : .069;
      rod(m.slate, at(j, 0, .041), atHeight(j, 4.18, .041), w, 4, w);
      rod(m.chrome, at(j, .21, .092), atHeight(j, 4.156, .092), .03, 4, .044);
    }
  }
  // On the six-metre preview grid, the sill must win over a nearby
  // transom to keep the adjoining diagonal panes at floor level.
  for (const add of transoms) add();
}

export function innerSills(k: Deck) {
  const { m, members, rod } = k;
  for (let i = 0; i < tier.base.length; i++) {
    if (!glazedEdges.includes(i % 14)) continue;
    const { at, cells } = edge(i);
    const gate = gates.find(s => s.edge === i);
    const left = gate?.cell === 0 ? 1.13 : .122;
    const right = gate && gate.cell > 0 ? gate.cell - .13 : cells - .122;
    const panels = Math.max(2, Math.ceil((right - left) * .55));
    const post = (n: number) => left + (right - left) * n / panels;
    rod(m.shadow, at(left, .169, .34), at(right, .169, .34), .119, 4, .27);
    rod(m.chrome, at(left, 1.055, .36), at(right, 1.055, .36), .067, 8);
    for (let j = 0; j <= panels; j++) {
      const x = post(j);
      rod(m.steel, at(x, .188, .34), at(x, 1.068, .34), .059, 6);
      if (!j) continue;
      const a = post(j - 1) + .027, b = x - .027;
      members(m.pane).quad(at(a, .284, .34), at(a, .991, .34),
        at(b, .991, .34), at(b, .284, .34));
      rod(m.green, at(a, .99, .34), at(b, .99, .34), .017, 4, .012);
    }
  }
}
