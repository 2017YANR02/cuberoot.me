import type * as THREE from 'three';
import { bar, deck as y, type Fittings, rail, sides } from './antonis-fittings';
import { bays, Plating } from './cargo-geometry';
import { hullX } from './hull-lines';
import { box, mesh, ring, rod, type XYZ } from './kit';

// Paired mooring bitts are set inboard of the roller fairleads. Break
// the guard rails at each lead rather than routing the line through them.
const leads = [-59, -23, 19, 55];
const cargoEdge = (z:number) => hullX('antonis', z);

function fairlead(p:THREE.Group, a:Fittings, side:number, z:number) {
  const x = side * (cargoEdge(z) - .36);
  box(p, a.iron, [x, y + .11, z], [.68, .22, 1.58]);
  box(p, a.iron, [x, y + .89, z], [.52, .14, 1.47]);
  for (const d of sides) {
    const v = z + d * .53;
    rod(p, a.grey, [x, y + .22, v], [x, y + .82, v], .18, 8);
    rod(p, a.iron, [x, y + .91, v], [x, y + 1, v], .11, 6);
  }
  rod(p, a.grey, [x, y + .32, z - .42], [x, y + .32, z + .42], .115, 8);
  const at = x - side * 1.65;
  box(p, a.iron, [at, y + .13, z], [1.06, .26, 2.1]);
  for (const d of sides) {
    const v = z + d * .55;
    rod(p, a.iron, [at, y + .24, v], [at, y + .89, v], .245, 9);
    rod(p, a.edge, [at, y + .89, v], [at, y + .965, v], .30, 9);
  }
}

function lifesaving(p:THREE.Group, a:Fittings, side:number, z:number) {
  const x = side * (cargoEdge(z) - .29);
  const h = y + .70;
  ring(p, a.orange, [x, h, z], .318, .073, [0, Math.PI / 2, 0], 16);
  for (const d of sides) {
    box(p, a.white, [x, h + d * .316, z], [.148, .15, .104]);
    box(p, a.white, [x, h, z + d * .316], [.148, .104, .15]);
  }
  box(p, a.rim, [x + side * .088, h, z], [.045, .99, .062]);
  box(p, a.white, [x + side * .09, h + .58, z], [.064, .19, .35]);
}

function handrails(p:THREE.Group, a:Fittings, side:number) {
  const point = (z:number):XYZ => [side * (cargoEdge(z) - .16), y, z];
  // Follow the short curved shoulder without duplicating its stanchions.
  for (let z = -90; z < -78; z += 1.5) {
    const x = point(z)[0];
    box(p, a.white, [x, y + .52, z], [.056, 1.04, .056]);
    for (const h of [.44, 1.04]) {
      bar(p, a.white, [x, y + h, z], [point(z + 1.5)[0], y + h, z + 1.5], h > 1 ? .058 : .035);
    }
  }
  let from = -78;
  for (const z of leads) {
    rail(p, a.white, point(from), point(z - .82));
    fairlead(p, a, side, z);
    from = z + .82;
  }
  rail(p, a.white, point(from), point(71));
  for (const z of [-70.8, -6.1, 43.5]) lifesaving(p, a, side, z);
}

function passage(p:THREE.Group, a:Fittings, side:number) {
  // A crew member cannot walk under a transverse ramp. Follow the outer
  // ends of the ramps and pass between each fairlead and its pair of bitts.
  const line = new Plating(), paint = new Plating();
  const path = Array.from({ length:9 }, (_, i) => [-90 + 1.5 * i, .69]);
  for (const z of leads) {
    path.push([z - 2, .69], [z - .98, 1.09], [z + .98, 1.09], [z + 2, .69]);
  }
  path.push([71, .69]);
  const band = ([z, inset]:number[], local:number, half:number, height:number):XYZ[] => {
    const x = side * (cargoEdge(z) - inset + local);
    return [[x + half, y + height, z], [x - half, y + height, z]];
  };
  for (let i = 1; i < path.length; i++) {
    const u = path[i - 1], v = path[i];
    paint.band(band(u, 0, .27, .005), band(v, 0, .27, .005), false);
    line.band(band(u, -.27, .027, .009), band(v, -.27, .027, .009), false);
  }
  mesh(p, a.kit.paint(0x4b695d, .79, .08), paint.geometry());
  mesh(p, a.edge, line.geometry());
}

function piping(p:THREE.Group, a:Fittings, side:number) {
  const water = side * 8.58;
  const air = side * 8.9;
  rod(p, a.rim, [water, y + .42, -90], [water, y + .42, 71], .105, 8);
  rod(p, a.grey, [air, y + .39, -90], [air, y + .39, 71], .073, 7);
  for (const b of bays) {
    for (const dz of [-8.2, -4.1, 0, 4.1, 8.2]) {
      const z = b.z + dz;
      box(p, a.deckPaint, [side * 8.74, y + .16, z], [.68, .32, .17]);
    }
    rod(p, a.grey, [water, y + .42, b.z - .1], [water, y + .42, b.z + .1], .164, 8);
    if (b.number % 2 === 0) {
      const z = b.z + 10.47;
      rod(p, a.rim, [water, y + .42, z], [water, y + 1.11, z], .084, 7);
      rod(p, a.rim, [water, y + .88, z], [water + side * .41, y + .88, z], .093, 7);
      box(p, a.iron, [water, y + 1.13, z], [.04, .12, .04]);
      ring(p, a.rim, [water, y + 1.19, z], .155, .021, [Math.PI / 2, 0, 0], 10);
      box(p, a.rim, [water, y + 1.19, z], [.316, .038, .033]);
      box(p, a.rim, [side * 9.73, y + .63, z], [.58, 1.26, .45]);
      box(p, a.white, [side * 9.73, y + .8, z + .23], [.35, .23, .022]);
    }
  }
}

function lamps(p:THREE.Group, a:Fittings, side:number, z:number) {
  const x = side * 10.37;
  box(p, a.rim, [x, y + .14, z], [.48, .28, .47]);
  rod(p, a.grey, [x, y + .28, z], [x, y + 3.17, z], .072, 6);
  box(p, a.grey, [x, y + 3.18, z], [.093, .095, 1.3]);
  for (const d of sides) {
    const v = z + d * .55;
    bar(p, a.grey, [x, y + 2.66, z], [x, y + 3.16, v], .043);
    box(p, a.iron, [x, y + 3.31, v], [.5, .31, .22], [d * .51, 0, 0]);
    box(p, a.warm, [x, y + 3.245, v + d * .11], [.42, .24, .061], [d * .51, 0, 0]);
  }
}

export function buildServices(p:THREE.Group, a:Fittings) {
  for (const side of sides) {
    handrails(p, a, side);
    passage(p, a, side);
    piping(p, a, side);
  }
  for (const b of bays) {
    const z = b.z + 10.47;
    // Offset each cowl and service box from the wheel paths, including at
    // full opening. A short mushroom head shelters the vent from spray.
    rod(p, a.grey, [5.14, y, z], [5.14, y + 1.29, z], .26, 8);
    rod(p, a.black, [5.14, y + 1.29, z], [5.14, y + 1.52, z], .29, 8);
    rod(p, a.white, [5.14, y + 1.52, z], [5.14, y + 1.65, z], .42, 9, .32);
    lamps(p, a, b.number % 2 ? 1 : -1, z);
  }
}
