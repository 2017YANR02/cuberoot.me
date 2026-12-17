import * as T from 'three';
import type { Gan16Pack } from './pack';
import { createFoldout } from './foldout';

export interface DetailPose {
  open: number;
  flip: number;
  page: number;
}

/** Inspect separate pivots without moving the originals out of their animation
 * hierarchy. The copies share all meshes, materials and textures with the kit. */
export function createInspection(pack: Gan16Pack) {
  const group = new T.Group();
  const limited = pack.size.y > 2;
  const { lid, tray, caseBase, accessoryBox, rods, rodsInsert, plate } = pack;
  const parts = [lid, tray, caseBase, accessoryBox, rods, rodsInsert, plate, ...pack.accessories];
  const stickers = pack.accessories.find(item => item.name === 'stickers');
  const rodsToShow: T.Group[] = [];
  rods.traverse(obj => {
    if (obj instanceof T.Group && obj.name.startsWith('rod-')) rodsToShow.push(obj);
  });
  let manual: ReturnType<typeof createFoldout> | undefined;
  let current = '';
  const bounds = new T.Box3();
  const size = new T.Vector3();
  const box = new T.Box3();

  function pick(id: string) {
    if (current === id) return;
    group.clear();
    current = id;
    if (id === 'manual') {
      manual ??= createFoldout(limited);
      group.add(manual.sheet);
    } else if (id === 'spares') {
      const sorted = [...rodsToShow].sort((a, b) => Number(a.name.slice(4)) - Number(b.name.slice(4)));
      for (const [i, rod] of sorted.entries()) {
        const loose = rod.clone();
        loose.position.set((i % 8 - 3.5) * .142, .045, i < 8 ? .24 : -.24);
        loose.rotation.set(Math.PI / 2, 0, 0);
        group.add(loose);
      }
    } else if (stickers && (id === 'stickers' || id === 'film')) {
      for (const i of [5, 3, 1, 0, 4, 2]) {
        const piece = stickers.getObjectByName((id === 'film' ? 'theme-' : 'basic-') + i);
        if (piece) group.add(piece.clone());
      }
    } else {
      const selected = parts.find(item => item?.name === id);
      if (!selected) return;
      const piece = selected.clone();
      piece.position.set(0, 0, 0);
      piece.rotation.set(0, 0, 0);
      piece.visible = true;
      if (id === 'rods') piece.getObjectByName('rodsInsert')?.removeFromParent();
      if (id === 'lid' && !limited) piece.rotation.x = Math.PI / 2;
      if (id === 'plate') piece.rotation.x = Math.PI;
      group.add(piece);
    }
  }

  function show(id: string, { open, flip, page }: DetailPose, aim: T.Vector3) {
    pick(id);
    let yaw = -25, pitch = 32, padding = 1.74;
    let fit = group;
    switch (id) {
      case 'caseBase':
        group.getObjectByName('caseLid')!.rotation.x = -2.11 * open;
        pitch = 35;
        padding = 1.69;
        break;
      case 'accessoryBox':
        group.getObjectByName('accessoryFlap')!.rotation.x = -1.78 * open;
        // The blue mark is on the wide right wall. Lift the view with
        // the flap so the opening and folded tab stay in sight.
        yaw = 72 - 28 * open;
        pitch = 18 + 24 * open;
        padding = 1.66 + .18 * open;
        break;
      case 'stickers': case 'film':
        for (const [i, child] of group.children.entries()) {
          child.position.set((i % 3 - 1) * 1.026 * open, .006 * (6 - i),
            (Math.floor(i / 3) - .5) * 1.026 * open);
        }
        yaw = 0;
        pitch = 70 + open * 19;
        padding = 1.34;
        break;
      case 'manual': {
        manual!.fold(open, flip);
        if (page >= 0) {
          const physicalIndex = flip > .5 ? (page + 5) % 10 : page;
          const leaf = manual!.sheet.children[physicalIndex];
          for (const child of manual!.sheet.children) child.visible = child === leaf;
          fit = leaf as T.Group;
        }
        yaw = 0;
        pitch = 89.91;
        padding = page >= 0 ? 1.12 : 1.27;
        break;
      }
      case 'card':
        yaw = 0;
        pitch = 79 * (1 - 2 * open);
        padding = 1.44;
        break;
      case 'poster': case 'bag':
      case 'spares':
        yaw = 0;
        pitch = id === 'spares' ? 60 : 79;
        padding = 1.44;
        break;
      case 'rods':
        pitch = rodsInsert ? 59 : 73;
        yaw = rodsInsert ? -24 : 0;
        padding = 1.62;
        break;
      case 'tray':
        // The factory label is printed along the short edge of the box.
        yaw = -25 - 65 * open;
        pitch = 54 - 142 * open;
        break;
      case 'tool':
        yaw = -25 * (1 - open);
        pitch = 54 - 130 * open;
        break;
      case 'rodsInsert':
        pitch = 44 * (1 - 2 * open);
        break;
      case 'toolLid': case 'plate':
        pitch = 54;
        break;
      case 'key':
        pitch = 31;
        yaw = 19;
        break;
      case 'lid':
        pitch = limited ? 47 : 15;
        padding = 1.58;
        break;
    }

    group.updateMatrixWorld();
    bounds.makeEmpty();
    fit.traverseVisible(node => {
      if (!(node instanceof T.Mesh)) return;
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      bounds.union(box.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld));
    });
    if (bounds.isEmpty()) throw new Error('Missing GAN16 kit piece: ' + id);
    bounds.getCenter(aim);
    bounds.getSize(size);
    const span = Math.max(size.x, size.y, size.z);
    const flat = id === 'card' || (yaw === 0 && pitch > 68);
    const width = span * padding;
    const height = (flat ? Math.max(.45 * span, size.z + size.y * .48) : span) * padding;
    return { yaw, pitch, width, height };
  }
  function dispose() {
    group.clear();
    manual?.dispose();
  }
  return { group, show, dispose };
}
