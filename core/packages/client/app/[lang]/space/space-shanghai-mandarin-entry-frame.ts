import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, front, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { architecturalGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { plantMaterial } from './space-shanghai-planting';
import { bedding } from './space-shanghai-garden';
import { regentFinish } from './space-bund-regent-interiors-finish';
import hotels from './space-shanghai-north-hotels.json';

// Keep both thresholds on the hotel wing in the original northSites plan.
// The same OSM relation also describes the apartments and the marina club.
const hotel = hotels.mandarin;
const footprint = (id: string) => hotel.parts.find(p => p.id === id)!.base as Plan;
export const lobby = footprint('hotel-lobby');
export const soffit = footprint('hotel-soffit');
export const canopy = footprint('drop-off-canopy');
export const spur = footprint('hotel-lobby-spur');
export const posts = hotel.trim.find(t => t.id === 'porte-cochere-posts')!.lines;
export const threshold = .28;
export const north = localFace(...lobby[18],
  Math.atan2(lobby[16][1] - lobby[20][1], lobby[16][0] - lobby[20][0]));
const spurWall = front(spur[8], spur[0]);
// The door is midway between two existing canopy columns, off the wall centreline.
export const south: Face = (u, y, v = 0) => spurWall(u + 1.95, y, v);
export const signFace = front([-14, -33.9], [5.1, -45.9]);

export function project(f: Face, [x, z]: Point): Point {
  const [x0, , z0] = f(0, 0), [x1, , z1] = f(1, 0);
  return [(x-x0)*(x1-x0)+(z-z0)*(z1-z0), (z-z0)*(x1-x0)-(x-x0)*(z1-z0)];
}

export function arrivalSite(lots: Lot, material: MaterialFactory) {
  const site = block('Mandarin Pudong arrival', hotel.anchor as Point, lots, material);
  const { g, finish } = site;
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    granite: batch(exteriorFinish(finish('honed granite', 0xaaa9a5, .09, .52, .095), 'terrace')),
    paving: batch(exteriorFinish(finish('grey setts', 0x777776, .08, .58, .069), 'terrace')),
    ash: batch(exteriorFinish(finish('clouded setts', 0x8a8b89, .08, .55, .063), 'tarmac')),
    basalt: batch(exteriorFinish(finish('flamed basalt', 0x646365, .06, .61, .063), 'tarmac')),
    kerb: batch(finish('kerbstone', 0xbfbab0, .05, .61, .057)),
    jade: batch(regentFinish(finish('verde stone', 0x627a71, .14, .27, .49), 'jade')),
    copper: batch(finish('patinated copper', 0x825045, .45, .32, .235)),
    bronze: batch(finish('dark bronze', 0x433329, .48, .34, .052)),
    brass: batch(finish('satin brass', 0xd2aa6d, .65, .25, .095)),
    nickel: batch(finish('satin nickel', 0xbfc4c3, .58, .28, .089)),
    steel: batch(finish('graphite steel', 0x505b62, .49, .36, .062)),
    ink: batch(finish('blackened metal', 0x28272b, .29, .43, .031)),
    coffer: batch(exteriorFinish(finish('vault lining', 0xb6afa3, .22, .44, .16), 'aluminium')),
    glass: batch(architecturalGlass(finish('door glass', 0x80a1aa, .35, .17, .008))),
    laminate: batch(architecturalGlass(finish('canopy glass', 0x789d9c, .32, .19, .021))),
    mat: batch(finish('ribbed mat', 0x423b3c, .03, .85, .044)),
    lamp: batch(finish('opal diffuser', 0xffdcaa, .08, .28, 2.15)),
    marking: batch(finish('porcelain white', 0xe4e3db, .08, .54, .082)),
    yellow: batch(finish('traffic yellow', 0xe2ae42, .1, .58, .06)),
    wall: batch(regentFinish(finish('polished umber', 0x8b796f, .13, .26, .65), 'soot')),
    wet: batch(finish('water sheen', 0x918883, .23, .13, .24)),
    bark: batch(finish('pine bark', 0x5b4938, .018, .83, .042)),
    pine: batch(bedding(finish('pine pads', 0x405735, .015, .85, .073))),
    needles: batch(plantMaterial(finish('pine needles', 0x536745, .01, .78, .127))),
    foliage: batch(plantMaterial(finish('bamboo', 0x839357, .01, .82, .064))),
  };
  function box(f: Face, batch: Members, at: Vec3, size: Vec3) {
    if (batch === m.jade || batch === m.wall) {
      // The shared Regent stone shader receives ambient and local lighting
      // in its UVs. Leave the second channel dark on unlit faces.
      const geo = new THREE.BoxGeometry(...size).translate(...at);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i,.98,0);
      onFace(g,f,geo,batch.material);
    } else panel(g, f, size, at, batch.material);
  }
  function disc(batch: Members, at: Vec3, r: number, h: number, sides = 12) {
    g.add(new THREE.CylinderGeometry(r, r, h, sides), batch.material, at);
  }
  function finishGroup() {
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  }
  return { g, m, box, disc, finishGroup };
}
export type Arrival = ReturnType<typeof arrivalSite>;
