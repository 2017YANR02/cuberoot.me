import type * as THREE from 'three';
import type { ShipKit, XYZ } from './kit';
import { plate } from './hull-plate';
import {
  chine, deckTop, halfBeam, hullZ, offsets, type HullKind, type Section,
} from './hull-lines';
import { bilgeKeels, bottomStructure, finishSide } from './hull-fittings';
import { starOpenDecks } from './hull-star';

export { hullX } from './hull-lines';

function heights(kind: HullKind, s: Section, detail: boolean) {
  const top = deckTop(kind), base = s[5], water = chine(s);
  const boot = Math.max(water + .009, kind === 'star' ? .113 : 2.6);
  const trim = Math.min(top - .01, boot + (kind === 'star' ? .057 : .19));
  const bottom = detail ? [0, .09, .19, .3, .42, .55, .68, .79, .9, 1] : [0, .35, .69, 1];
  const lower = bottom.map(t => base + (water - base) * t * t);
  lower.push(boot);
  const upper = detail ? [0, .15, .3, .45, .6, .75, .9, 1] : [0, .5, 1];
  return [lower, [boot, trim], upper.map(t => trim + (top - trim) * t)];
}

function shell(kit: ShipKit, kind: HullKind, lines: Section[]) {
  const star = kind === 'star';
  const interior = kit.detail && !kit.ride;
  const antifouling = kit.paint(star ? 0x343940 : 0x963b2e, .72, .18);
  const boot = kit.paint(star ? 0x1a2732 : 0x532d2b, .57, .22);
  const enamel = star ? kit.paint(0xe0e8ec, .29, .2) : kit.paint(0x233749, .51, .23);
  const primer = kit.paint(star ? 0x88969d : 0x88766a, .75, .21);
  const sections = lines.map(s => heights(kind, s, kit.detail));
  const keel = kit.part('shell-keel', 'hull', '平板龙骨与船底板', 'Keel and bottom plating',
    [0, star ? -3 : -10, 0]);
  const floor = lines.map(([z, , , , x, y]): XYZ[] => {
    const a = hullZ(kind, z, y);
    return [[-x, y, a], [0, y, a], [x, y, a]];
  });
  plate(keel, antifouling, floor);
  if (interior) plate(keel, primer, floor, true);

  for (const side of [-1, 1]) {
    const port = side < 0;
    const group = kit.part(port ? 'shell-port' : 'shell-starboard', 'hull',
      port ? '左舷外板' : '右舷外板', port ? 'Port shell' : 'Starboard shell',
      [side * (star ? 6 : 17), 0, 0]);
    for (const [k, paint] of [antifouling, boot, enamel].entries()) {
      const rows = lines.map((s, i) => sections[i][k].map((y): XYZ =>
        [side * halfBeam(kind, s, y), y, hullZ(kind, s[0], y)]));
      plate(group, paint, rows, port);
      // The interior primer faces into the hold when a side is removed.
      // Opposite windings, both FrontSide, keep the two faces independent.
      if (interior) plate(group, primer, rows, !port);
      for (const end of [0, rows.length - 1]) {
        const edge = rows[end];
        const cap = [edge.map(([, y, z]): XYZ => [0, y, z]), edge];
        const flip = port !== (end > 0);
        plate(group, paint, cap, flip);
        if (interior) plate(group, primer, cap, !flip);
      }
    }
    finishSide(kit, group, kind, side, lines);
  }
  if (interior) bottomStructure(kit, kind);
  if (!star && kit.detail) bilgeKeels(kit);
}

// Exactly share the deck rim with the shell, including the last curved
// transom stations. The shoulders at -90 and 71 abut the cargo deck.
function deck(
  kit: ShipKit, kind: HullKind, group: THREE.Group, rows: Section[],
) {
  const star = kind === 'star', y = deckTop(kind);
  const top = kit.paint(star ? 0xb88555 : 0x7b453b, star ? .67 : .73, star ? .03 : .18);
  const surface = rows.map(([z, x]): XYZ[] => [[-x, y, z], [0, y, z], [x, y, z]]);
  plate(group, top, surface, true);
  if (!kit.detail) return;
  if (!kit.ride) {
    const coating = kit.paint(star ? 0xd7dee0 : 0x634337, .55, .24);
    const floor = rows.map((s, i): XYZ[] => {
      const h = Math.max(s[5] + .012, y - (star ? .14 : .23));
      const x = halfBeam(kind, s, h) * .986;
      const z = s[0] + (i === 0 ? .013 : i === rows.length - 1 ? -.013 : 0);
      return [[-x, h, z], [0, h, z], [x, h, z]];
    });
    plate(group, coating, floor);
    for (const i of [0, 2]) {
      plate(group, coating, surface.map((row, j) => [floor[j][i], row[i]]), i === 0);
      const end = i ? rows.length - 1 : 0;
      plate(group, coating, [floor[end], surface[end]], i === 0);
    }
  }
  const stripe = kit.paint(star ? 0x634233 : 0xe6bc67, .58, .12);
  for (const side of [-1, 1]) {
    const marked = rows.filter(r => r[1] > .7);
    const inset = star ? .22 : .42, radius = star ? .022 : .0525;
    plate(group, stripe, marked.map(([z, w]): XYZ[] => [
      [side * (w - inset - radius), y + .008, z],
      [side * (w - inset + radius), y + .008, z],
    ]), side > 0);
  }
}

export function buildHull(kit: ShipKit, kind: HullKind) {
  const lines = offsets(kind, kit.detail);
  shell(kit, kind, lines);
  if (kind === 'star') {
    const main = kit.part('shell-main-deck', 'decks', '主甲板', 'Main deck', [0, 1.4, 0]);
    deck(kit, kind, main, lines);
    starOpenDecks(kit, lines, main);
  } else {
    const fore = kit.part('shell-fore-deck', 'decks', '艏部甲板', 'Foredeck', [0, 3, -9]);
    const aft = kit.part('shell-aft-deck', 'decks', '艉部甲板', 'Afterdeck', [0, 3, 9]);
    deck(kit, kind, fore, lines.filter(r => r[0] <= -90));
    deck(kit, kind, aft, lines.filter(r => r[0] >= 71));
  }
}
