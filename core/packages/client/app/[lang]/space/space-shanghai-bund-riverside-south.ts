import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { walkway } from './space-shanghai-bund-riverside-south-deck';
import { eyePavilions } from './space-shanghai-bund-riverside-south-eye';
import { fuxingStation } from './space-shanghai-bund-riverside-south-ferry';
import { hotelGarden, roofGarden, southGarden, terracePlants } from './space-shanghai-bund-riverside-south-garden';
import { terminal } from './space-shanghai-bund-riverside-south-hall';
import { makeQuay } from './space-shanghai-bund-riverside-south-kit';
import { height, river } from './space-shanghai-bund-riverside-south-survey';

// Small, irregular edge fixtures give the river reflection pass discrete
// anchors. They stay below the handrail and leave the five ferry openings
// clear, while the marker list remains available to a water compositor.
function riverNightEdge(q: ReturnType<typeof makeQuay>) {
  const stations = [39, 77, 121, 168, 216, 264, 313, 363, 408, 449, 488, 531, 563, 579];
  const markers: { position: [number, number]; y: number; strength: number }[] = [];
  stations.forEach((u, i) => {
    const z = river(u) + .32;
    const y = height(u) + .018;
    const cap = .42 + (i % 3) * .08;
    q.box(q.m.iron, u, y + .58, z, .074, 1.16, .074);
    q.box(q.m.warm, u, y + 1.18, z, .16 + (i % 2) * .025, .18, .092);
    q.m.amber.strut([u - cap, y + .026, z - .043], [u + cap, y + .026, z - .043], .024, 4, .045);
    q.light.lamp([u, y, z], 4.1 + (i % 4) * .35, .34 + (i % 3) * .07);
    markers.push({ position: [u, z], y, strength: .54 + (i % 4) * .08 });
  });
  q.g.group.userData.spaceRiverReflectionMarkers = {
    revision: 'shiliupu-south-edge-lights-20261227-v1',
    frame: 'quay-local-before-endGroup-transform',
    markers,
  };
}

// The upper promenade is also the roof of Pier 3 and the ferry station.
// Keeping both levels here preserves all eight connections to the separate
// tourist pontoons without duplicating the street or the hotel podium.
export function bundRiversideSouth(lots:Lot, material:MaterialFactory, font:Font) {
  const q=makeQuay(lots,material,font);
  walkway(q);
  hotelGarden(q);
  terracePlants(q);
  roofGarden(q);
  terminal(q);
  eyePavilions(q);
  fuxingStation(q);
  southGarden(q);
  riverNightEdge(q);
  return q.endGroup();
}
