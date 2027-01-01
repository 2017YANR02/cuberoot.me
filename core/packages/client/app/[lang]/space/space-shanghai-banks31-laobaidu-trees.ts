import { avenueTree, type Crown } from './space-shanghai-avenue';
import type { block } from './space-shanghai-block';
import { CityGeometry } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';

// This exact suffix keeps the narrow supports when the city pack
// reduces the surrounding facade. Each crown can still be thinned.
export function courtyardTrees(site: ReturnType<typeof block>, name: string, tint: number, light: number,
  stemScale = 1) {
  const bark = site.finish('Forecourt bark', stemScale < 1 ? 0x73624f : 0x4e4239, .012, .904, .019);
  const leaves = plantMaterial(site.finish(name, tint, .011, .936, light));
  // Young transplanted trees have narrow trunks even when the crown is tall.
  // Scale only the radii before each branch rotates into its final direction.
  const stems = stemScale === 1 ? site.g : new class extends CityGeometry {
    override add(...args: Parameters<CityGeometry['add']>) {
      const [geometry, material] = args;
      if (material === bark && geometry.type === 'CylinderGeometry') geometry.scale(stemScale, 1, stemScale);
      site.g.add(...args);
    }
  }();
  return (crown: Crown) => avenueTree(stems, crown, bark, leaves);
}
