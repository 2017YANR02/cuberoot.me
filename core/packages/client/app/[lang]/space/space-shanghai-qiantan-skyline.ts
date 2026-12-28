import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan, Point } from './space-shanghai-block';
import { belt, block, front, length, localFace, type Face } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { outlineLight } from './space-shanghai-outline-light';

/**
 * Low-cost context skyline for the edge of Qiantan. The primary six Qiantan
 * sites keep their measured geometry. These five background towers establish
 * the riverfront silhouette, with repeated bays that remain legible in a
 * drone view and a simple podium that reads at street level.
 *
 * Anchor is derived from the surveyed Origin New Bund T2 footprint so the
 * module follows the existing city coordinate frame. It is intended to be
 * registered with `requires: [1375762972]` and merged only after review.
 */
export function qiantanSkyline(lots: Lot, material: MaterialFactory, _font: Font) {
  const polygon = lots.get('way/1375762972');
  if (!polygon) throw new Error('Qiantan skyline requires way/1375762972');
  const pts = polygon.points.slice(0, -1);
  const anchor: Point = [
    pts.reduce((sum: number, p: [number, number]) => sum + p[0], 0) / pts.length,
    pts.reduce((sum: number, p: [number, number]) => sum + p[1], 0) / pts.length,
  ];
  const site = block('Qiantan Riverfront Skyline Context', anchor, lots, material);
  const { g, finish } = site;
  const glass = curtain(finish('Context low iron glass', 0x315164, .47, .23, 0), 'laminate');
  const glassLight = curtain(finish('Context blue glass', 0x496d7c, .38, .25, 0), 'crease');
  const mullion = exteriorFinish(finish('Context anodised fins', 0x8f9997, .68, .28, .035), 'aluminium');
  const darkFrame = finish('Context graphite frames', 0x252f36, .68, .29, .015);
  const podium = exteriorFinish(finish('Context limestone podium', 0xb3afa4, .09, .72, .028), 'ashlar');
  const roof = finish('Context roof metal', 0x39454b, .56, .34, .012);
  const planting = exteriorFinish(finish('Context roof planting', 0x52684e, .03, .89, .01), 'terrace');
  const strip = outlineLight(finish('Context night crown', 0xffd89d, .05, .39, .85));

  const rotatePoint = (x: number, z: number, c: number, s: number, u: number, v: number): Point => [
    x + u * c - v * s,
    z + u * s + v * c,
  ];
  const rectangle = (x: number, z: number, w: number, d: number, angle: number): Plan => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [
      rotatePoint(x, z, c, s, -w / 2, -d / 2),
      rotatePoint(x, z, c, s, w / 2, -d / 2),
      rotatePoint(x, z, c, s, w / 2, d / 2),
      rotatePoint(x, z, c, s, -w / 2, d / 2),
    ];
  };
  const plate = (ring: Plan, y: number, h: number, m: THREE.Material) => g.extrude({ points: ring }, y, h, m);
  const panel = (f: Face, m: THREE.Material, size: [number, number, number], at: [number, number, number]) => {
    const geo = new THREE.BoxGeometry(...size).translate(...at);
    const position = geo.getAttribute('position');
    for (let i = 0; i < position.count; i++) position.setXYZ(i, ...f(position.getX(i), position.getY(i), position.getZ(i)));
    geo.computeVertexNormals();
    g.add(geo, m);
  };
  const beam = (f: Face, m: THREE.Material, u: number, y: number, out: number, w: number, h: number, d: number) => {
    panel(f, m, [w, h, d], [u, y, out]);
  };

  type TowerStyle = 'silver' | 'blue' | 'rose';
  const tower = (name: string, x: number, z: number, w: number, d: number, h: number, angle: number, style: TowerStyle) => {
    const ring = rectangle(x, z, w, d, angle);
    const floor = 3.9;
    const base = 8.4;
    const faceRings = [glass, style === 'blue' ? glassLight : glass, glass, style === 'rose' ? glassLight : glass];
    // A solid podium gives a believable street wall without adding room
    // interiors to the background cluster.
    const lower = rectangle(x, z, w * 1.34, d * 1.28, angle);
    plate(lower, 0, base, podium);
    belt(g, lower, base - .09, .14, .12, mullion);
    plate(ring, base, h - base, faceRings[0]);
    for (let y = base + floor; y < h - 1.1; y += floor) belt(g, ring, y, .06, .08, mullion);
    // Facade piers are deliberately sparse. They retain the narrow bay rhythm
    // at close range while keeping the city stream under the draw-call budget.
    const faces = ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length];
      return { f: front(p, q), w: length(p, q) };
    });
    faces.forEach(({ f, w: span }, side) => {
      const bays = Math.max(4, Math.round(span / 2.2));
      for (let i = 1; i < bays; i++) {
        const u = -span / 2 + span * i / bays;
        beam(f, mullion, u, (base + h) / 2, .025, .065, h - base - .24, .12);
      }
      if (side % 2 === 0) {
        for (let y = base + floor * .74; y < h - .9; y += floor) {
          beam(f, darkFrame, 0, y, .04, span - .18, .045, .12);
        }
      }
    });
    // Roof crown and one planted maintenance deck prevent a generic flat cap.
    const crown = rectangle(x, z, w * .82, d * .82, angle);
    plate(crown, h - .42, .42, roof);
    const deckRing = rectangle(x, z, w * .56, d * .56, angle);
    plate(deckRing, h + .03, .11, planting);
    belt(g, crown, h - .06, .05, .08, strip);
    if (style === 'silver') {
      const mast = localFace(x, z, angle);
      beam(mast, mullion, 0, h + 1.1, 0, .09, 2.2, .09);
    } else if (style === 'rose') {
      const canopy = rectangle(x, z, w * .42, d * .42, angle);
      plate(canopy, h + .15, .09, glassLight);
    }
    return { name, floors: Math.round((h - base) / floor), estimatedTriangles: 12 * Math.round((h - base) / floor) + 96 };
  };

  // World offsets are metres from the Origin New Bund T2 datum. They stay on
  // the outer edge of the existing cluster so they do not replace measured
  // footprints owned by the primary Qiantan modules.
  const manifest = [
    tower('qiantanSkylineEast', 420, 120, 38, 30, 176, -.11, 'silver'),
    tower('qiantanSkylineNorth', 180, 485, 30, 26, 122, .12, 'blue'),
    tower('qiantanSkylineSouth', 128, -420, 34, 29, 146, .08, 'rose'),
    tower('qiantanSkylineWest', -430, 64, 31, 27, 138, -.18, 'blue'),
    tower('qiantanSkylineNorthwest', -310, 438, 26, 25, 101, .17, 'silver'),
  ];
  const result = site.group();
  result.userData.spaceQiantanLod = {
    nearMeters: 90,
    midMeters: 260,
    farMeters: 620,
    module: 'qiantanSkylineContext',
    source: 'world offsets from way/1375762972 centroid',
    towers: manifest,
  };
  result.userData.spaceQiantanCoordinate = { anchor, datum: 'way/1375762972' };
  return result;
}
