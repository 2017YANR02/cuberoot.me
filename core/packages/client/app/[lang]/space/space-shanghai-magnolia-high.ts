import type * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ribbon, scaled, wall, type Lot } from './space-shanghai-block';
import { atHeight, bays, loop, plate } from './space-shanghai-white-magnolia-kit';
import { both, datum, skyKit, soffit, ul, type Sky } from './space-shanghai-magnolia-high-kit';
import { transferHall } from './space-shanghai-magnolia-high-transfer';
import { coffeeCounter } from './space-shanghai-magnolia-high-counter';
import { windowSeats } from './space-shanghai-magnolia-high-cafe';

// These two transparent tiers occupy the exact opening left by the office
// envelope. Reuse its 128 mullion stations, including the rolled corners.
function windows({ g, m }: Sky) {
  const plan = (y: number, s = 1) => scaled(plate(datum + y), s);
  const edge = (y: number, s: number) => loop(plan(y, s).map(p => atHeight(p, y)));
  g.extrude({ points: plan(0) }, -.248, .248, m.floor);
  g.extrude({ points: plan(soffit, .999) }, soffit, .336, m.ceiling);
  for (const low of [0, ul]) {
    const head = low + 3.543, top = low + ul;
    const sill = low + .134;
    wall(g, plan(sill), sill, head, m.glass, plan(head));
    // Inner and outer aluminium skins with a separate soffit and stool.
    for (const [a, b, w] of [[low, sill, .992], [head, top, .986]]) {
      wall(g, plan(a), a, b, m.frame, plan(b));
      wall(g, plan(a, w).reverse(), a, b, m.silver, plan(b, w).reverse());
      if (a === head) ribbon(g, edge(a,w), edge(a,1), m.frame);
      if (b === sill) ribbon(g, edge(b,1), edge(b,w), m.silver);
      if (b === ul) ribbon(g, edge(b,.992), edge(b,w), m.silver);
    }
    // Shallow steel rail just behind each pane. The glass remains a
    // physical barrier at eye height even where the view is uninterrupted.
    const rail = low + 1.023;
    ribbon(g, edge(rail + .034,.992), edge(rail,.992), m.silver);
    ribbon(g, edge(rail + .034,.994), edge(rail + .034,.992), m.silver);
    const posts = plan(rail);
    for (let i=0;i<bays;i+=2) {
      const [x,z] = posts[i];
      g.beam([x*.992,rail+.014,z*.992], [x*.999,rail+.014,z*.999], .024, m.silver);
    }
  }
  const bottom = plan(.016, .9975), top = plan(soffit, .9975);
  for (let i = 0; i < bays; i++) {
    g.beam(atHeight(bottom[i], .016), atHeight(top[i], soffit), .086, m.frame, .153);
  }
}

function columns({ g, m, rod }: Sky) {
  // Keep the columns vertically continuous with the office floor above.
  // The pair beside the bar has folded casings in place of silver.
  for (const s of both) for (const u of [-18.38, -10.96, -3.65, 3.65, 10.96, 18.38]) {
    const d = s * (21.83 + .0038 * u * u);
    for (const [x,z] of [[u,d], [d,u]]) {
      const pleated = x > 17 && z > 17;
      if (pleated) {
        const ring = Array.from({length: 80}, (_, i): [number, number] => {
          const a = i * Math.PI / 40, r = i % 2 ? .744 : .675;
          return [x + r * Math.cos(a), z + r * Math.sin(a)];
        });
        wall(g, ring, .04, soffit + .008, m.plaster);
      } else {
        rod(x, z, .032, soffit + .01, .693, m.column, 28, .693, true);
      }
      const r = pleated ? .75 : .698;
      for (const y of [-.006, 2.664, 5.329, soffit - .075]) {
        const h = y < 1 ? .063 : y > 7 ? .074 : .017;
        rod(x, z, y, y + h, r, y < 1 ? m.frame : m.silver, 28, r, true);
      }
    }
  }
}

export function whiteMagnoliaHigh(lots: Lot, material: MaterialFactory, font: Font) {
  const k = skyKit(lots, material, font);
  windows(k);
  columns(k);
  transferHall(k);
  coffeeCounter(k);
  windowSeats(k);
  const group = k.group();
  for (const mesh of group.children as THREE.Mesh[]) {
    mesh.geometry.rotateY(-k.angle).translate(0, datum, 0);
  }
  return group;
}
