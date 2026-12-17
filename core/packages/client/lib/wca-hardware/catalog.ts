import { products as layers } from './wca-layers';
import { products as three } from './wca-three';
import { products as shapes } from './wca-shapes';
import { historyId } from './events';
import { threeKits } from './kits/three';
import { layerKits } from './kits/layers';
import { largeKits } from './kits/large';
import { shapeKits } from './kits/shapes';
import type { Product, Edition } from './wca-types';

// The showroom itself and the compact puzzle selector do not import this
// catalog until a physical puzzle is requested.
const kits = { ...threeKits, ...layerKits, ...largeKits, ...shapeKits };
export const products: readonly Product[] = [...three, ...layers, ...shapes].map(product =>
  kits[product.id] ? { ...product, kit: kits[product.id] } : product);
export const flagships = products.filter(p => p.role === 'flagship');
// Classic, stock hardware with a documented surface can also be explored
// from the timeline. Keep it separate from the current flagship selection.
export const factoryLines = products.filter(p =>
  p.role !== 'announced' && p.editions?.length && (p.role === 'flagship' || p.role === 'alternative'
    || p.editions.every(e => e.surface ?? p.surface)));
export const stockVersions = new Map<string, { product: Product; edition: Edition }>();
for (const product of factoryLines) {
  for (const edition of product.editions ?? []) stockVersions.set(historyId(product, edition), { product, edition });
}
