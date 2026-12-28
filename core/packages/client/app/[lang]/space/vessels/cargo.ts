import type * as THREE from 'three';
import { deck as deckY, fittings, sides, type Fittings } from './antonis-fittings';
import { bays, deckUnder, pitch, Plating, type Bay } from './cargo-geometry';
import { buildHatch } from './cargo-hatches';
import { buildHolds } from './cargo-holds';
import { buildServices } from './cargo-services';
import { halfBeam, offsets, section } from './hull-lines';
import { box, mesh, type ShipKit, type XYZ } from './kit';

// The shell builder owns both end decks. Share its exact transverse
// stations to avoid slivers of daylight at the curved bow shoulder.
function sideDeck(p:THREE.Group, paints:Fittings) {
  const rows = offsets('antonis', paints.kit.detail);
  const plating = new Plating();
  const marks = new Plating();
  for (const side of sides) {
    for (const b of bays) {
      const fore = b.z - pitch / 2, aft = b.z + pitch / 2;
      const samples = [section('antonis', fore), ...rows.filter(r => r[0] > fore && r[0] < aft), section('antonis', aft)];
      plating.loft(samples.map(row => {
        const z = row[0], x = side * b.halfWidth;
        const lower = side * halfBeam('antonis', row, deckUnder) * .994;
        const shape:XYZ[] = [
          [x, deckUnder, z], [lower, deckUnder, z], [side * row[1], deckY, z], [x, deckY, z],
        ];
        return side > 0 ? shape : shape.reverse();
      }));
    }
    if (!paints.kit.detail) continue;
    const edge = rows.filter(r => r[0] >= -90 && r[0] <= 71);
    const stripe = ([z, w]: readonly number[]):XYZ[] => {
      const x = side * (w - .42);
      return [[x + .0525, deckY + .008, z], [x - .0525, deckY + .008, z]];
    };
    for (let i = 1; i < edge.length; i++) marks.band(stripe(edge[i - 1]), stripe(edge[i]), false);
  }
  mesh(p, paints.deckPaint, plating.geometry());
  if (paints.kit.detail) mesh(p, paints.edge, marks.geometry());
}

function crossDeck(p:THREE.Group, a:Fittings, b:Bay) {
  const { halfWidth:w, halfLength:l, z } = b;
  const panel = (x0:number, x1:number, z0:number, z1:number) =>
    box(p, a.deckPaint, [(x0 + x1) / 2, (deckUnder + deckY) / 2, z + (z0 + z1) / 2],
      [x1 - x0, deckY - deckUnder, z1 - z0]);
  panel(-w, w, -pitch / 2, -l);
  if (!a.kit.detail) {
    panel(-w, w, l, pitch / 2);
    return;
  }
  // The aft cross-deck manhole lines up with the ladder inside each hold.
  const dz = 10.72, h = .41, x = -5;
  panel(-w, w, l, dz - h);
  panel(-w, x - h, dz - h, dz + h);
  panel(x + h, w, dz - h, dz + h);
  panel(-w, w, dz + h, pitch / 2);
  for (const side of sides) {
    box(p, a.rim, [x + side * .465, deckY + .21, z + dz], [.11, .42, 1.04]);
    box(p, a.rim, [x, deckY + .21, z + dz + side * .465], [.82, .42, .11]);
  }
  box(p, a.grey, [x, deckY + .47, z + dz], [1.13, .1, 1.13]);
  box(p, a.iron, [x, deckY + .57, z + dz], [.39, .12, .075]);
}

export function buildCargo(kit:ShipKit) {
  const deck = kit.part('cargo-deck', 'decks', '货舱甲板与舷侧通道', 'Cargo deck and side passages', [0, 4, 0]);
  const a = fittings(kit);
  sideDeck(deck, a);
  if (kit.detail && !kit.ride) buildHolds(kit);
  for (const b of bays) {
    crossDeck(deck, a, b);
    buildHatch(kit, b);
  }
  if (kit.detail) buildServices(deck, a);
}
