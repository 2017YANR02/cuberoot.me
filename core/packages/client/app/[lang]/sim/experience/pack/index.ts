import * as T from 'three';
import { packContents } from './accessories';
import { ganCase, magnetTray } from './case';
import { batch, block, decal, group, mesh, plastic } from './forms';
import { artwork, baseLabel, printing, type Ink } from './print';

type PackOptions = { closedOnly?: boolean };

function carton(parent: T.Group, w: number, h: number, d: number, material: T.Material, lid: boolean, notch = false) {
  const gauge = .023;
  block(parent, material, w, gauge, d, 0, lid ? h - gauge / 2 : gauge / 2, 0, .004);
  const y = (h + (lid ? -gauge : gauge)) / 2;
  for (const side of [-1, 1]) {
    if (notch && side === 1) {
      const wall = new T.Shape();
      wall.moveTo(-w / 2, gauge);
      wall.lineTo(w / 2, gauge);
      wall.lineTo(w / 2, h);
      wall.lineTo(.108, h);
      wall.absarc(0, h, .108, 0, Math.PI, true);
      wall.lineTo(-w / 2, h);
      wall.closePath();
      mesh(parent, new T.ExtrudeGeometry(wall, { depth: gauge, bevelEnabled: false }), material, 0, 0, d / 2 - gauge);
    } else block(parent, material, w, h - gauge, gauge, 0, y, side * (d - gauge) / 2, .003);
    block(parent, material, gauge, h - gauge, d - gauge * 2, side * (w - gauge) / 2, y, 0, .003);
  }
}

function exterior(lid: T.Group, tray: T.Group, size: T.Vector3, edition: string, limited: boolean, ink: Ink) {
  const { x: w, y: h, z: d } = size;
  const foil = plastic(edition === 'aqualis' ? 0xe8e7e5 : 0x171225, .52);
  const height = limited ? h * .204 : h - .016;
  const bottom = limited ? h - height - .006 : h - .062;
  lid.position.y = h - height;
  carton(lid, w, height, d, foil, true);
  carton(tray, w - .069, bottom, d - .069, foil, false);
  decal(lid, ink(d / w, p => artwork(p, edition, 'top'), 1024, true), w - .005, d - .005, 0, height + .0005, 0);
  const walls = limited ? tray : lid;
  const width = limited ? w - .069 : w;
  const depth = limited ? d - .069 : d;
  const wallHeight = limited ? bottom : height;
  for (const sign of [-1, 1]) {
    const long = sign === 1 ? 'front' : 'back';
    const short = sign === 1 ? 'right' : 'left';
    const a = ink(wallHeight / width, p => artwork(p, edition, long), 640, true);
    decal(walls, a, width - .005, wallHeight - .005, 0, wallHeight / 2, sign * (depth / 2 + .0005), long);
    const b = ink(wallHeight / depth, p => artwork(p, edition, short), 512, true);
    decal(walls, b, depth - .005, wallHeight - .005, sign * (width / 2 + .0005), wallHeight / 2, 0, short);
  }

  // The external sticker is printed at right angles to the display face.
  // Deliberately omit personal serials, scan codes and certification marks.
  const label = ink(w / d, p => baseLabel(p, edition), 768);
  const back = decal(tray, label, d - .18, w - .178, 0, -.0005, 0, 'bottom');
  back.rotateZ(Math.PI / 2);
}

function insertCarton(box: T.Group, flap: T.Group, size: T.Vector3, ink: Ink) {
  const warm = plastic(0xfffefa, .72);
  const width = .745;
  const depth = size.z - .16;
  const h = 1.238;
  box.position.set(size.x / 2 - .456, .035, 0);
  carton(box, width, h, depth, warm, false, true);
  flap.position.set(0, h, -depth / 2);
  block(flap, warm, width - .01, .015, depth, 0, .008, depth / 2, .004);
  block(flap, warm, width - .105, .096, .012, 0, -.047, depth - .038, .005);
  decal(box, ink(1.12, p => p.logo(0, 0, 1000, '#0973bd', true), 192), .277, .313, width / 2 + .0005, .624, 0, 'right');
}

/**
 * All animations operate on the returned pivots in their packed coordinates.
 * +Y is up, +Z is the latch side, and y=0 is the floor of the retail box.
 * A 56 mm cube is 1 unit, or 57 mm on MAX-L. The standard cardboard envelope
 * is 117 x 84 x 79 mm (ZiiCube). Collector cases use photo-derived proportions.
 */
export function createGan16Pack(edition: string, options: PackOptions = {}) {
  const limited = edition === 'amyth' || edition === 'aqualis';
  const long = edition === 'max-l';
  const size = limited ? new T.Vector3(1.793, 2.222, 1.793)
    : new T.Vector3(117, 79, 84).divideScalar(long ? 57 : 56);
  const root = new T.Group();
  root.name = 'GAN16';
  const lid = group(root, 'lid');
  const tray = group(root, 'tray');
  const paint = printing(options.closedOnly);
  exterior(lid, tray, size, edition, limited, paint.ink);

  const caseBase = group(root, 'caseBase', limited ? 0 : -.39, limited ? .668 : .054, limited ? 0 : .059);
  const caseLid = group(caseBase, 'caseLid');
  const cubeSlot = group(caseBase, 'cubeSlot');
  const accessoryBox = group(root, 'accessoryBox');
  const accessoryFlap = group(accessoryBox, 'accessoryFlap');
  const accessories: T.Group[] = [];
  if (!options.closedOnly) {
    if (!limited) insertCarton(accessoryBox, accessoryFlap, size, paint.ink);
    ganCase(caseBase, caseLid, cubeSlot, edition, paint.ink);
    accessories.push(...packContents(root, edition, paint.ink));
  }
  const magnets = options.closedOnly
    ? { rods: group(caseBase, 'rods'), plate: undefined, rodsInsert: undefined }
    : magnetTray(root, caseBase, edition);
  batch(root);

  // Track only pack-owned objects. The caller may attach a separate specimen
  // to the slot or reparent the contents during a close-up.
  const materials = new Set<T.MeshStandardMaterial>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse(piece => {
    if (!(piece instanceof T.Mesh)) return;
    materials.add(piece.material);
    geometries.add(piece.geometry);
  });
  function dispose() {
    paint.dispose();
    for (const g of geometries) g.dispose();
    for (const mat of materials) {
      mat.map?.dispose();
      mat.dispose();
    }
  }
  return { root, size, lid, tray, caseBase, caseLid, cubeSlot, accessories, accessoryBox, accessoryFlap, ...magnets, dispose };
}

export type Gan16Pack = ReturnType<typeof createGan16Pack>;
