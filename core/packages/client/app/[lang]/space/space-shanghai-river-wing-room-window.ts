import * as THREE from 'three';
import { localFace, onFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { shanghaiShape, type CityGeometry } from './space-shanghai-geometry';

// River Wing south-west end, third light of the six-window group. The old
// room shader reads (serial, row) in the UVs. The bronze sheet behind those
// lights is the west face of the core. Both surfaces must have an opening.
const serial = 2, row = 17;
const station = (serial - 2.5) * 26.25 / 6;
const midY = 17.96 + (row + .5) * 3.36;
export const riverWingRoomBay = {
  serial, row, station, midY, width: 26.25 / 6 * .572, height: 1.78,
  floor: midY - 1.52, glass: -(25.73 + .32 - .189), back: -24.83,
} as const;

// In the furnished room +X is right as viewed from the door. Positive Z
// points away from the river. Only the source wing determines the rotation.
export function roomFrame(site: Face) {
  const { glass, floor } = riverWingRoomBay;
  const [x, z] = planPoint(site, glass, station);
  const [u, v] = planPoint(site, glass, station - 1);
  return { x, z, floor, angle: Math.atan2(v - z, u - x) };
}

export function riverWingRoomBacking(g: CityGeometry, site: Face, points: Plan, m: THREE.Material) {
  const { back, width, height } = riverWingRoomBay;
  const { angle } = roomFrame(site);
  const a = planPoint(site, back);
  const side = localFace(a[0], a[1], angle + Math.PI);
  const [nx, , nz] = localFace(0, 0, angle + Math.PI)(0, 0, 1);
  const core = new THREE.ExtrudeGeometry(shanghaiShape({ points }), { depth: 73.35, bevelEnabled: false });
  core.rotateX(-Math.PI / 2);
  const p = core.attributes.position;
  const outer = (i: number) => Math.abs((p.getX(i) - a[0]) * nx + (p.getZ(i) - a[1]) * nz) < .0001;
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if (!(outer(i) && outer(i + 1) && outer(i + 2))) keep.push(i, i + 1, i + 2);
  }
  if (p.count - keep.length !== 6) throw new Error('River Wing backing face no longer matches its room');
  core.setIndex(keep);
  g.add(core, m, [0, 17.68, 0]);

  // Same four corners, one aperture, no T-junctions in the new border.
  const rect = (x: number, y: number, w: number, h: number) => [
    new THREE.Vector2(x - w/2, y - h/2), new THREE.Vector2(x - w/2, y + h/2),
    new THREE.Vector2(x + w/2, y + h/2), new THREE.Vector2(x + w/2, y - h/2),
  ];
  const shape = new THREE.Shape(rect(0, 17.68 + 73.35 / 2, 35.06, 73.35));
  shape.holes.push(new THREE.Path(rect(station, midY, width, height).reverse()));
  onFace(g, side, new THREE.ShapeGeometry(shape), m);
}
