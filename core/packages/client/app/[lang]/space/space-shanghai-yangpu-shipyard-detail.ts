import * as THREE from 'three';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { anchor, way, grade } from './space-shanghai-bund-yangpu-stage-kit';

/**
 * Exterior precision pass for the former Yangpu shipyard edge.
 *
 * `bundYangpuStage` already owns the gantry, workshop, tracks and planting.
 * This module deliberately adds only the low quay maintenance layer that is
 * visible from a pedestrian camera. It is safe to register as a separate
 * sibling site with the same anchor and OSM way.
 */
export const YANGPU_SHIPYARD_DETAIL_REVISION = 'yangpu-shipyard-detail-20261227';

const left = 1869.29;
const right = 1929.42;
const south = 249.06;
const riverEdge = south + .12;
const quayInner = south - .54;

const local = (x: number, y: number, z: number): [number, number, number] => [x - anchor[0], y, z - anchor[1]];

export function yangpuShipyardDetail(lots: Lot, material: MaterialFactory) {
  const site = block('Yangpu Shipyard quay precision', anchor as Point, lots, material);
  const { g, finish, group } = site;

  const m = {
    quay: finish('quay coping concrete', 0x9d9b91, .04, .82, .02),
    steel: finish('maintenance steel', 0x667174, .52, .48, .035),
    edge: finish('rolled edge steel', 0x9aa5a4, .45, .40, .045),
    rubber: finish('black fender rubber', 0x242b2c, .02, .88, .006),
    bronze: finish('mooring ring bronze', 0x866646, .61, .42, .035),
    oxide: finish('oxide service plate', 0x955941, .43, .64, .024),
    drain: finish('drain slot shadow', 0x202728, .08, .90, .004),
    marker: finish('safety marker amber', 0xffbd6f, .04, .38, .62),
    glass: finish('inspection plate glass', 0x8aa2a3, .08, .28, .17),
  };

  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
    g.box([w, h, d], local(x, y, z), mat);
  };
  const cylinder = (x: number, y: number, z: number, radius: number, height: number, mat: THREE.Material, segments = 10) => {
    g.add(new THREE.CylinderGeometry(radius, radius * 1.08, height, segments), mat, local(x, y, z));
  };
  const torus = (x: number, y: number, z: number, radius: number, tube: number, mat: THREE.Material) => {
    // Default torus normal is +Z, so the ring faces the river and remains a
    // readable vertical mooring loop from the apron camera.
    g.add(new THREE.TorusGeometry(radius, tube, 7, 14, Math.PI * 1.75), mat, local(x, y, z));
  };

  // A narrow coping cap makes the old slab read as a continuous quay edge.
  // It stops short of the track return and does not cover the existing rail.
  box((left + right) / 2, grade + .035, riverEdge, right - left - 1.16, .16, .18, m.quay);
  box((left + right) / 2, grade + .126, riverEdge + .012, right - left - 1.26, .025, .21, m.edge);

  // Eight low bollards share one repeated detail but leave the walking lane
  // clear. Each has a rubber fender pad and a bronze vertical mooring loop.
  const bollardXs = [1873.2, 1880.8, 1888.4, 1896.0, 1903.6, 1911.2, 1918.8, 1926.4];
  for (const x of bollardXs) {
    cylinder(x, grade + .24, riverEdge - .025, .19, .34, m.steel, 10);
    cylinder(x, grade + .43, riverEdge - .025, .14, .07, m.bronze, 10);
    torus(x, grade + .62, riverEdge - .14, .14, .028, m.bronze);
    box(x, grade + .32, riverEdge - .16, .28, .64, .10, m.rubber);
  }

  // Short vertical fender blocks and a dark reveal keep the river edge from
  // looking like a single unbroken polygon at close range.
  for (const x of [1876.8, 1884.4, 1892.0, 1899.6, 1907.2, 1914.8, 1922.4]) {
    box(x, grade + .39, riverEdge - .09, .16, .66, .12, m.rubber);
    box(x, grade + .73, riverEdge - .09, .20, .035, .15, m.edge);
  }

  // Six flush drainage slots sit on the inland side of the coping. They are
  // shallow and dark so they remain legible without becoming collision lips.
  for (const x of [1876.2, 1886.2, 1896.2, 1906.2, 1916.2, 1926.2]) {
    box(x, grade + .124, quayInner, .11, .018, .76, m.drain);
    box(x, grade + .136, quayInner, .17, .012, .88, m.edge);
  }

  // Two removable service plates provide a restrained maintenance rhythm on
  // the apron. Their corners and inspection glass are intentionally flush.
  for (const x of [1882.5, 1918.5]) {
    box(x, grade + .14, quayInner - .80, 1.04, .018, .66, m.oxide);
    box(x, grade + .153, quayInner - .80, .58, .009, .25, m.glass);
    for (const dx of [-.42, .42]) for (const dz of [-.23, .23]) {
      cylinder(x + dx, grade + .163, quayInner - .80 + dz, .025, .012, m.steel, 8);
    }
  }

  // A single end marker identifies the service edge at the trestle return.
  // It stays below the gantry and does not create a new sign or facade.
  const markerX = right - .72;
  box(markerX, grade + .54, riverEdge - .02, .10, .92, .10, m.steel);
  box(markerX, grade + .98, riverEdge - .02, .20, .20, .045, m.marker);
  box(markerX, grade + .98, riverEdge - .05, .13, .035, .012, m.oxide);

  const result = group();
  result.userData.spaceYangpuShipyardDetail = YANGPU_SHIPYARD_DETAIL_REVISION;
  result.userData.spaceEstimated = true;
  result.userData.spaceSourceWay = `way/${way}`;
  result.userData.spaceScope = ['quay coping', 'mooring bollards', 'rubber fenders', 'drain slots', 'service plates', 'trestle safety marker'];
  result.userData.spaceNonOverlap = 'Existing bundYangpuStage owns gantry, workshop, tracks and planting. This pass only occupies the south quay maintenance strip.';
  result.userData.spaceWalkClearance = { minimum: 1.65, datum: 'apron top', collision: 'bollards remain at river edge' };
  result.userData.spaceLod = { nearMeters: 38, farMeters: 220, disableAfterMeters: 260 };
  return result;
}
