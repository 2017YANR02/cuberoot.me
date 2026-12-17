import * as T from 'three';
import type { BoxSpec, KitPart, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { prepareBrand } from './brand';
import { batch, group } from './forms';
import { accessoryCarton, cradle, storageCase } from './partCases';
import type { PartModel } from './partGeometry';
import { printed } from './partPaper';
import { cable, keepsake, power } from './partPower';
import { fabric, stickers } from './partSoft';
import { care, spare, tool } from './partTools';

export type PartInstance = {
  root: T.Group;
  open?: (progress: number) => void;
  dispose: () => void;
};

export async function prepareParts(choice: RetailChoice, _spec: BoxSpec) {
  await prepareBrand(choice);
}

function build(model: PartModel) {
  const { part } = model;
  switch (part.kind) {
    case 'case': return storageCase(model);
    case 'box': return accessoryCarton(model);
    case 'stand': case 'base': case 'tray': case 'holder': return cradle(model);
    case 'bag': case 'cloth': return fabric(model);
    case 'card': case 'poster': case 'guide': case 'manual': return printed(model);
    case 'stickers': return stickers(model);
    case 'driver': case 'opener': case 'key': case 'tool': case 'wrench': return tool(model);
    case 'ring': case 'pin':
      if (part.print === 'keychain' || part.print === 'badge') return keepsake(model);
      return spare(model);
    case 'rod': case 'magnet': case 'cap': case 'nut': case 'spacer': case 'foot':
    case 'screw': case 'washer': case 'spring': return spare(model);
    case 'charger': return part.hinge ? storageCase(model) : power(model);
    case 'adapter': case 'battery': return power(model);
    case 'cable': return cable(model);
    case 'strap': return keepsake(model);
    case 'lube': case 'brush': return care(model);
  }
}

function free(root: T.Group) {
  const mats = new Set<T.MeshStandardMaterial>();
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    obj.geometry.dispose();
    mats.add(obj.material);
  });
  for (const m of mats) {
    m.map?.dispose();
    m.dispose();
  }
}

// Clone the nodes of repeated, static items (especially rods), sharing their
// buffers only for the lifetime of this box. Animated pivots stay independent.
type SharedPart = { model: T.Group; users: number };
const repeated = new WeakMap<BoxSpec, Map<string, SharedPart>>();

function clonePart(cache: Map<string, SharedPart>, key: string, entry: SharedPart): PartInstance {
  const root = entry.model.clone();
  entry.users++;
  let live = true;
  return { root, dispose() {
    if (!live) return;
    live = false;
    if (!--entry.users) {
      cache.delete(key);
      free(entry.model);
    }
  } };
}

/** Unit = one assembled puzzle. Cube cases enclose [-.5,.5] on every axis.
 * GAN BALL uses the Megaminx's diameter. The open WeiPo cradle has no lid.
 * Other parts use the centre of the closed bounds. Printing faces up (+Y)
 * with the bottom of the artwork toward the viewer (+Z). */
export function createPart(part: KitPart, choice: RetailChoice, spec: BoxSpec): PartInstance {
  const cache = repeated.get(spec) ?? new Map<string, SharedPart>();
  const key = (part.count ?? 1) > 1 ? JSON.stringify([choice.product.id, choice.edition.id, part]) : '';
  const existing = key && cache.get(key);
  if (existing) return clonePart(cache, key, existing);
  const root = new T.Group();
  root.name = part.kind;
  const g = group(root, 'body');
  const pose = build({ g, part, choice, spec });
  const open = pose ? (p: number) => pose(T.MathUtils.clamp(p, 0, 1)) : undefined;
  open?.(0);
  // Merge one clear casting at a time, without merging either side of a hinge
  // or the print layers. This saves separate draws for each lug and tooth.
  batch(g, true);
  g.traverse(o => {
    if (o instanceof T.Mesh && o.material.transparent) o.castShadow = false;
  });
  if (part.kind !== 'case' && !(part.kind === 'charger' && part.hinge)) {
    new T.Box3().setFromObject(g, true).getCenter(g.position).negate();
  }
  if (key && !open) {
    const entry = { model: root, users: 0 };
    cache.set(key, entry);
    repeated.set(spec, cache);
    return clonePart(cache, key, entry);
  }
  let live = true;
  return { root, open, dispose() {
    if (!live) return;
    live = false;
    free(root);
  } };
}
