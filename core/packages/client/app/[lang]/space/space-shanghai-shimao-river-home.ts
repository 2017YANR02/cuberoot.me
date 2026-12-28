import type { Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { homeFrame } from './space-shanghai-shimao-river-home-windows';
import { finishes } from './space-shanghai-shimao-river-home-kit';
import { envelope } from './space-shanghai-shimao-river-home-rooms';
import { kitchen } from './space-shanghai-shimao-river-home-kitchen';
import { bathrooms } from './space-shanghai-shimao-river-home-bath';
import { bedrooms } from './space-shanghai-shimao-river-home-beds';
import { living } from './space-shanghai-shimao-river-home-living';

// Shimao Riviera Garden. A furnished interpretation of one standard flat,
// adapted to the stepped glass and casements of the existing tower 8.
// SIADR: https://www.siadr.com/projectdetails/5fad066572f5dd02d6df0c75/
// Architectural Design Data (3rd ed.), volume 2, p.147, plan 1a.
export function shimaoRiverHome(lots: Lot, material: MaterialFactory, _font: Font) {
  const { anchor, floor, angle } = homeFrame;
  const y = 42.7, shaderY = 39.15, x = -4.22, z = 7.78;
  const site = block('Shimao river home', [anchor[0] - x, anchor[1] - z], lots, material);
  site.g.group.position.y += floor - shaderY;
  const k = studio(site);
  finishes(k, site);
  k.place(0, y, 0, 0, () => {
    envelope(k);
    living(k);
    bedrooms(k);
    bathrooms(k);
    kitchen(k);
  });
  // Bake on the 48 mm grid before rotation to limit memory use. The final vertex
  // coordinates sit in the shared interior shader's 39.15 m lighting band.
  const group = site.group();
  bakeInterior(group, k.sources);
  for (const child of group.children) {
    const geometry = (child as Mesh).geometry;
    geometry.rotateY(-angle).translate(x, shaderY - y, z);
  }
  return group;
}
