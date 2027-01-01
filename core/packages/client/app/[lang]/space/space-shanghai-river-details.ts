import { Box3, Group, Mesh, MeshStandardMaterial, type PerspectiveCamera } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { ShanghaiData } from './space-shanghai';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { LEAF_KEY } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bund26 } from './space-shanghai-bund26';
import { north26Sites } from './space-shanghai-north26';
import { pudongDetailSites } from './space-shanghai-pudong-lujia26';
import { bindExpo26Bridge, expo26Sites } from './space-shanghai-expo26';
import { xuhui26Sites } from './space-shanghai-xuhui26';
import { mediaCentre } from './space-shanghai-xuhui26-mango-box';
import { commitMangoBox } from './space-shanghai-xuhui26-mango-box-host';
import { groundFootprints, mangoOverhead, boxId } from './space-shanghai-xuhui26-mango-box-plan';
import { bindQiantanPark } from './space-shanghai-qiantan-riverfront-public-safe';
import { dongchangPaving } from './space-shanghai-dongchang-paving';
import { attachMagnoliaSouth } from './space-shanghai-magnolia-south';
import { dongjiaduDetails } from './space-shanghai-banks31-dongjiadu';
import { shiliupuDetails } from './space-shanghai-banks31-shiliupu';
import { huabinEntryDetails } from './space-shanghai-huabin-gate-entry';
import { huabinHomeDetails } from './space-shanghai-huabin-homes';
import { huabinGardenDetails } from './space-shanghai-huabin-garden';

export { applyPudong26 } from './space-shanghai-pudong-lujia26';
export { applyExpo26Lighting } from './space-shanghai-expo26-lighting';
export { applyXuhui26Canopy } from './space-shanghai-xuhui26-canopy';
export { applyBund26Glass } from './space-shanghai-bund26';

type Detail = ShanghaiSite & { maxDistance?: number; baseSite?: string; onlyMissingLot?: string };
const reach = (list: Detail[], distance: number) =>
  list.map(site => ({ ...site, maxDistance: site.maxDistance ?? distance }));

// Detail only. The authored skyline, collision plan and stream own the buildings.
// A missing source lot must never detach hardware and leave it over an empty quay.
export const riverDetails = [
  ...reach(huabinHomeDetails.map(site => ({ ...site, baseSite: site.key.replace(/Details$/, '') })), 185),
  ...reach(huabinEntryDetails.map(site => ({ ...site, baseSite: 'huabinSlabs' })), 148),
  ...reach(huabinGardenDetails.map(site => ({ ...site, baseSite: 'huabinGardenLandscape' })), 185),
  ...reach(shiliupuDetails, 270),
  ...reach(dongjiaduDetails, 175),
  ...reach(bund26, 270), ...reach(north26Sites, 370), ...reach(pudongDetailSites, 450),
  ...reach([{ key: 'dongchangPaving', ways: [],
    build: (_lots, material, _font, roads) => dongchangPaving(roads,material) }], 385),
  ...reach(expo26Sites, 420), ...reach(xuhui26Sites, 290),
];

export function addRiverDetails(parent: Group, data: ShanghaiData, material: MaterialFactory, font: Font,
  source: 'bootstrap' | 'blender', bindFinish: (material: MeshStandardMaterial, key: string) => void,
  authored?: ReadonlySet<string>, terrain?: ShanghaiTerrain, preflight?: Mesh[]) {
  bindExpo26Bridge(parent, source);
  const baseSites = new Set<string>();
  parent.traverse(node => {
    const id = node.userData.spacePudongSite ?? node.userData.spaceBundSite;
    if (typeof id === 'string') baseSites.add(id);
  });
  const lots = new Map(data.polygons.filter(p => p.kind === 'building').map(p => [p.id, p]));
  const layers = new Group();
  layers.name = 'Huangpu waterfront details';
  const active: { node: Group; bounds: Box3; range: number }[] = [];
  const keys = new Set<string>();
  const finishes = new Set<MeshStandardMaterial>();
  function bind(node: Group) {
    node.traverse(part => {
      if (!(part instanceof Mesh)) return;
      for (const m of Array.isArray(part.material) ? part.material : [part.material]) {
        if (!(m instanceof MeshStandardMaterial) || finishes.has(m)) continue;
        const key = m.userData.spaceShaderKey;
        if (typeof key !== 'string' || (key !== LEAF_KEY && !key.startsWith('xuhui-'))) continue;
        finishes.add(m);
        bindFinish(m, key);
      }
    });
    return new Box3().setFromObject(node);
  }

  // The public arcade replaces a single surveyed solid. Never let its
  // supporting cores disappear with the short-range curtain wall details.
  if (terrain && lots.has(boxId) && !authored?.has(boxId)) {
    try {
      const { shell, detail } = mediaCentre(lots, material, font);
      const envelope = bind(shell), bounds = bind(detail);
      if (!envelope.isEmpty() && !bounds.isEmpty() &&
          commitMangoBox(parent, lots, source, (p, open) => terrain.openArcade(p, open, groundFootprints, mangoOverhead))) {
        shell.userData.spaceRiverDetail = 'mangoHub';
        detail.userData.spaceRiverDetail = 'mangoArcade';
        layers.add(shell, detail);
        detail.visible = false;
        active.push({ node: detail, bounds, range: 348 });
      } else {
        for (const group of [shell, detail]) group.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
      }
    } catch (error) {
      console.warn('Shanghai Media Centre C retained its survey geometry', error);
    }
  }
  for (const site of riverDetails) {
    if (site.ways.length || keys.has(site.key)) {
      console.error('Invalid additional Shanghai frontage', site.key);
      continue;
    }
    keys.add(site.key);
    if (site.baseSite && (source === 'bootstrap' || /^(?:huabin|dongjiadu|shiliupu)/.test(site.baseSite)) && !baseSites.has(site.baseSite)) continue;
    if (site.onlyMissingLot && (source !== 'bootstrap' || authored?.has(site.onlyMissingLot))) continue;
    if (site.requires?.some(id => !lots.has(typeof id === 'number' ? 'way/' + id : id))) continue;
    try {
      const node = site.build(lots, material, font, data.roads, data.polygons, source);
      node.userData.spaceRiverDetail = site.key;
      const bounds = bind(node);
      if (bounds.isEmpty()) continue;
      if (site.key === 'qiantanRiverfront') bindQiantanPark(parent, node.position.y, terrain);
      layers.add(node);
      node.visible = false;
      active.push({ node, bounds, range: site.maxDistance });
      // Keep only real meshes from attached lots. These three groups are
      // otherwise hidden at startup and enter range mid-flight.
      if (preflight && (site.key === 'auroraFacadeDetail' || site.key === 'ifcFacadeDetail' || site.key === 'shangrilaFacadeDetail')) {
        const key = site.key === 'auroraFacadeDetail' ? 'pudong-glass-structural-v1' :
          site.key === 'ifcFacadeDetail' ? 'pudong-branches-v1' : 'pudong-hotel-stone-v1';
        for (const part of node.children) {
          if (part instanceof Mesh && part.material instanceof MeshStandardMaterial &&
              part.material.userData.spaceShaderKey === key && preflight.length < 4) preflight.push(part);
        }
      }
    } catch (error) {
      // Keep the authored building playable if an optional lot has changed.
      console.error('Unable to attach Shanghai frontage', site.key, error);
    }
  }
  // Resolve the existing 27 instances after Friendship Park compacts the grove.
  if (source === 'blender') {
    try { attachMagnoliaSouth(parent, layers, data.polygons, material, data.roads); }
    catch (error) { console.warn('Shanghai Magnolia planting retained its original survey', error); }
  }
  parent.add(layers);
  return (camera: PerspectiveCamera) => {
    // Keep the same cutoff during motion and stills. Hysteresis avoids flicker at a boundary.
    const scale = Math.min(2.4, Math.max(.74, .46 / Math.tan(camera.getEffectiveFOV() * Math.PI / 360)));
    for (const { node, bounds, range } of active) {
      node.visible = bounds.distanceToPoint(camera.position) < range * scale * (node.visible ? 1.12 : 1);
    }
  };
}
