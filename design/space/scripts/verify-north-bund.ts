import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { bundHeritageSites } from '../../../core/packages/client/app/[lang]/space/space-bund-heritage-sites';
import openings from './riverfront_openings.json';

const district = 'north-bund-20261224';
const heritageRevision = 'bund-heritage-20261226';
export const riverfrontRevision = 'riverfront-20261226';

// A new surface starts at zero. Only a full replacement of a non-empty
// door pane reuses its old mesh instead of creating an opening part.
function createsMesh([before, removed, added]: (string | number)[]) {
  return Number(added) > 0 && (before === 0 || before !== removed);
}

// Frozen inventory of the first heritage export. The third value is the
// retained root/147/8 index. No. 6 (4) and No. 33 (20) kept their earlier work.
const heritage: Record<string, [meshes: number, triangles: number, index?: number]> = {
  asiaBuilding: [29, 109326, 0], shanghaiClub: [29, 109888, 1], threeBund: [29, 109376, 2],
  nissinBund: [29, 109518, 3], greatNorthern: [28, 109468, 5], merchantsBund: [29, 109896, 6],
  communicationsBank: [29, 96520, 7], bundService: [29, 106986, 8], russoBank: [29, 109082, 9],
  taiwanBank: [29, 109601, 10], newsBuilding: [27, 109715, 11], charteredBuilding: [28, 100528, 12],
  palaceHotel: [29, 108478, 13], bankChina: [29, 108066, 14], yokohamaBank: [29, 109315, 15],
  yangtzeInsurance: [29, 105294, 16], jardineHouse: [29, 109436, 17], glenLine: [29, 107473, 18],
  indochineBank: [28, 109630, 19],
  commercialDetail: [28, 85886], hsbcDetails: [27, 109800], customsDetail: [29, 100882],
  charteredHall: [23, 109708], sassoonDetails: [29, 109611], peaceAtrium: [27, 105466],
  peaceArcade: [26, 106891], peaceJazz: [27, 109911], peninsulaBund: [29, 108445],
  yifengBund: [26, 106582], ampireBund: [29, 107913], rockMuseum: [29, 94916],
  hamiBund: [29, 103980], ywcaBund: [29, 108769], yuanmingApartments: [28, 109697],
  councilBund: [29, 105072], lanxinBund: [29, 79730], zhenguangBund: [29, 108169],
  rockLane: [26, 105515], signalTower: [25, 109095], bundSidewalk: [17, 74558],
  bundAvenueLights: [13, 99524], bundTrees: [24, 108584], bundStreetware: [24, 109516],
  bundStreetSigns: [24, 107095], bundRoadway: [14, 36570], nanjingPromenade: [24, 90288],
  chenSquare: [29, 101282], bundFinance: [27, 106890], bundFlowerwall: [29, 85442],
  bundFlowerwallSouth: [29, 109700], bundPromenade: [27, 83668], bundRiverStairs: [24, 73606],
  esplanadeLights: [18, 103743], esplanadeSeats: [18, 104942], huangpuPark: [29, 109329],
};
export const laterBundSites = bundHeritageSites.filter(site => !Object.hasOwn(heritage, site.key));

export function footprints(ways: (number | string)[]) {
  return ways.map(way => typeof way === 'number' ? 'way/' + way : way).join(',');
}

// These batches use one material per authored mesh. The material and mesh
// identities survive Blender name truncation and the glTF loader's renaming.
export function verifyParts(root: THREE.Object3D, prefixes: string[], requiredShaders: string[] = []) {
  const shaders = new Set<string>(), ids = new Set<string>();
  let triangles = 0;
  if (!root.children.length || root.userData.spaceVisible !== true) throw new Error('Empty or hidden building: ' + root.userData.spaceId);
  for (const part of root.children) {
    const { spaceId, spaceName, spaceVisible } = part.userData;
    // Loading the whole city attaches live mirrors to the exported backing
    // meshes before verification. Keep rejecting nested model geometry.
    const nestedModel = part.children.some(child => !(child instanceof Reflector) ||
      child.userData.spaceRuntime !== 'interior-reflection' || child.userData.spaceId || child.children.length);
    if (!(part instanceof THREE.Mesh) || !spaceName || !prefixes.some(prefix => spaceId === prefix + '/' + spaceName)
        || ids.has(spaceId) || spaceVisible !== true || nestedModel) throw new Error('Unexpected building part: ' + spaceId);
    ids.add(spaceId);
    const { geometry, material } = part;
    const count = geometry.getAttribute('position')?.count;
    const indices = geometry.index?.count;
    if (!count || !indices || indices % 3 || geometry.getAttribute('normal')?.count !== count || geometry.getAttribute('uv')?.count !== count)
      throw new Error('Building geometry, normals or UV lost: ' + spaceId);
    if (!(material instanceof THREE.MeshStandardMaterial) || material.userData.spaceMaterialId !== spaceId || !material.userData.spaceShaderKey)
      throw new Error('Building material binding lost: ' + spaceId);
    triangles += indices / 3;
    shaders.add(material.userData.spaceShaderKey);
  }
  for (const key of requiredShaders) if (!shaders.has(key)) throw new Error(`Missing ${key} at ${root.userData.spaceId}`);
  return { meshes: ids.size, triangles };
}

function verifyHeritage(roots: Map<string, THREE.Object3D>, scene: THREE.Object3D['userData']) {
  const catalog = new Map(bundHeritageSites.map(site => [site.key, site]));
  const replaced: string[] = [];
  let meshes = 0, triangles = 0;
  if (catalog.size !== bundHeritageSites.length) throw new Error('Repeated Bund heritage catalog entry');
  for (const [key, [count, faces, index]] of Object.entries(heritage)) {
    const site = catalog.get(key);
    const id = index === undefined ? 'authored/bund/' + key : 'root/147/8/' + index;
    const root = roots.get(id);
    if (!site || !root || root.userData.spaceBundSite !== key || root.userData.spaceNorthBundRevision !== district
        || root.userData.spaceBundHeritageRevision !== heritageRevision || root.userData.spaceFootprints !== footprints(site.ways)
        || root.parent !== roots.get(index === undefined ? 'root' : 'root/147/8'))
      throw new Error('Bund heritage site, revision or footprint lost: ' + key);
    if (index !== undefined) {
      if (root.userData.facadeLighting?.lamps?.length !== 6) throw new Error('Bund frontage lamps lost: ' + key);
      replaced.push(id);
    }
    const parts = verifyParts(root, [heritageRevision + '/' + key]);
    const changes = Object.entries(openings)
      .filter(([id]) => id.split('@')[0] === key)
      .flatMap(([, rows]) => Object.values(rows) as (string | number)[][]);
    const expectedMeshes = count + changes.filter(createsMesh).length;
    const expectedFaces = faces + changes.reduce((sum, row) => sum + Number(row[2]) - Number(row[1]), 0);
    if ((changes.length && (root.userData.spaceRiverfrontOpenings !== riverfrontRevision
          || root.userData.spaceOpenedTriangles !== expectedFaces))
        || parts.meshes !== expectedMeshes || parts.triangles !== expectedFaces)
      throw new Error(`Bund heritage inventory changed: ${key} ${parts.meshes}/${parts.triangles}`);
    meshes += parts.meshes;
    triangles += parts.triangles;
  }
  const exported = [...roots.keys()].filter(id => id.startsWith(heritageRevision + '/'));
  if (meshes !== exported.length || meshes !== scene.spaceBundHeritageMeshes || triangles !== scene.spaceBundHeritageTriangles ||
      roots.get('root/147/4')?.userData.spacePeacePassagesRevision !== 'peace-passages-20261226')
    throw new Error('Bund heritage scene totals or Peace Hotel passages lost');
  return { revision: heritageRevision, sites: Object.keys(heritage).length, replaced, meshes, triangles,
    surfaceRays: verifyHeritageFronts(roots.get('root/147/8/0')!, roots.get('root/147/8/1')!,
      roots.get('authored/bund/bund01Upper')) };
}

// The new façades are baked in map orientation. Reconstruct the two street
// planes from their mapped footprint edges, independently of mesh bounds.
function verifyHeritageFronts(asia: THREE.Object3D, club: THREE.Object3D, upper?: THREE.Object3D) {
  let rays = 0;
  function frontage(root: THREE.Object3D, ax: number, az: number, bx: number, bz: number, chamfer = 0) {
    const along = new THREE.Vector3(ax - bx, 0, az - bz).normalize();
    const normal = new THREE.Vector3(-along.z, 0, along.x);
    const centre = new THREE.Vector3((ax + bx) / 2, 0, (az + bz) / 2).addScaledVector(along, chamfer / 2);
    return (x: number, y: number, part: string, expected: number, out = 6, down = false, gallery = false) => {
      const origin = centre.clone().setY(root.position.y + y).addScaledVector(along, x).addScaledVector(normal, out);
      const direction = down ? new THREE.Vector3(0, -1, 0) : normal.clone().negate();
      const hit = new THREE.Raycaster(origin, direction, 0, 60)
        .intersectObjects(gallery && upper ? [root, upper] : [root], true)[0];
      const id = gallery
        ? riverfrontRevision + '/authored/bund/bund01Upper/Jiushi Art Museum level three Restored window glass'
        : heritageRevision + '/' + root.userData.spaceBundSite + '/' + root.userData.spaceName + ' ' + part;
      const value = (down ? y : out) - hit?.distance;
      if (hit?.object.userData.spaceId !== id || !Number.isFinite(value) || Math.abs(value - expected) > .01)
        throw new Error(`${id} at ${x}, ${y}: expected ${expected}, hit ${hit?.object.userData.spaceId} at ${value}`);
      rays++;
    };
  }
  for (const [index, probe] of [
    frontage(asia, -1161.6, 1972.6, -1150, 2011.3, 2.58),
    frontage(asia, -1150, 2011.3, -1188, 2022.7, -2.58),
  ].entries()) {
    for (const [level, deck] of [8.771, 12.568, 16.372, 20.36, 23.742].entries()) {
      for (const bay of [-5.24, 0, 5.24]) for (const side of [-1, 1]) {
        const x = bay + side * .968;
        const lit = (level === 1 && bay > 0) || (level === 3 && index === 1 && bay === 0);
        const glass = level === 0 && index === 0 ? 'museum windows' : lit ? 'occupied rooms' : 'steel windows';
        // Probe both the projecting portico and the glass behind it.
        const sheltered = level === 0 && bay === 0;
        if (sheltered) probe(x, deck + 1.21, 'pink granite', -.423);
        // The new third-floor gallery owns the replacement panes. The
        // central door leaves are open, revealing glazing across the room.
        const restored = level === 0 && asia.userData.spaceRiverfrontOpenings === riverfrontRevision;
        const throughDoor = restored && sheltered && side > 0;
        const depth = throughDoor ? (index === 0 ? -12.428 : -9.758) : -3.76;
        probe(x, deck + 1.21, glass, depth, sheltered ? -1.81 : 6, false, restored);
      }
    }
    probe(.57, 20.65, 'dressed stone', 20.358, -1.614, true);
    probe(.57, 24, 'parapet render', 23.705, -1.614, true);
  }
  const probe = frontage(club, -1173.5, 1935.7, -1163, 1971.1);
  for (const side of [-1, 1]) {
    probe(side * 4.133, 6.046, 'lit sashes', -.41);
    probe(side * 5.1, 7.5, 'canopy glass', 3.527 + 1.075 * (1 - 2.4 / 3.298), 2.4, true);
    // The open central portal must give a direct sightline into the club.
    if (club.userData.spaceRiverfrontOpenings === riverfrontRevision) probe(side * .38, 2, 'oxblood runner', -4.995);
    else probe(side * .38, 2, 'clear lights', -2.48);
  }
  for (let i = 0; i < 6; i++) probe((i - 2.5) * 4.12, 12.2, 'rose granite', -.0975);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 4.12;
    probe(x + .2, 10, 'clear lights', -2.507);
    probe(x + 1.36, 12.2, 'rusticated stone', -2.245);
    for (const j of [-1, 0, 1]) {
      const dark = (i === 1 && j === -1) || (i === 4 && j === 0);
      probe(x + j * 1.096 + .21, 15.27, (i * 3 + j) % 4 === 0 ? 'blue grey sash glass' : 'lit sashes', -2.418);
      probe(x + j * 1.083 + .09, 21.32, dark ? 'blue grey sash glass' : 'lit sashes', -.505);
      probe(x + j * 1.083 + .325, 21.43, 'carved limestone', -.266);
    }
  }
  probe(.31, 35, 'roof tiles', 26.9783, -7, true);
  probe(.31, 35, 'roof tiles', 24.2358, -15, true);
  probe(.31, 35, 'leadwork', 22.634, -35, true);
  return rays;
}

// A present district revision is an assembly contract. Older independent
// Shanghai snapshots still pass through the original per-frontage checks.
export function verifyNorthBund(roots: Map<string, THREE.Object3D>, scene: THREE.Object3D['userData']) {
  const sites = [...roots.values()].filter(o => o.userData.spaceNorthBundRevision && o.userData.spaceNorthBundRevision !== riverfrontRevision);
  const hasHeritage = scene.spaceBundHeritageMeshes !== undefined || scene.spaceBundHeritageTriangles !== undefined ||
    [...roots.values()].some(o => o.userData.spaceBundHeritageRevision || o.userData.spacePeacePassagesRevision ||
      o.userData.spaceId.startsWith(heritageRevision + '/'));
  if (!sites.length && !hasHeritage) return null;
  const revision = district;
  const materials: Record<string, string[]> = {
    regent: ['regent-clear','regent-stone'],
    regentInteriors: ['regent-bed','regent-calacatta','regent-crystal','regent-floral'],
    broadway: ['broadway-ivory'], panorama: ['panorama-foyer','panorama-lantern'],
    consulate: ['consulate-cupola','consulate-iron'], astor: ['astor-ashlar','astor-cloth'],
    suzhouQuay: ['creek-granite','creek-road'], waibaiduDetails: ['creek-oak','creek-road'],
    heroes: ['heroes-pylon','heroes-gilt','heroes-circle'],
    waitanyuan: ['waitanyuan-arch','waitanyuan-brick','waitanyuan-pane','waitanyuan-tile','waitanyuan-blind'],
  };
  const detail = 'bund-riverside-20261224';
  const riverside = hasHeritage || sites.some(o=>o.userData.spaceRiversideDetail || o.userData.spaceBundSite==='creekMouth');
  const detailed = new Set(['regent','regentInteriors','broadway','suzhouQuay','astor','heroes',
    'waibaiduDetails','redHall','receptionHall','creekMouth','unionChurch']);
  if (riverside) {
    materials.regentInteriors.push('regent-panorama','regent-peony','regent-persian');
    materials.broadway.push('broadway-food','broadway-linen','broadway-rattan');
    materials.astor.push('astor-vault','astor-fan','astor-case','astor-prism','astor-parquet');
    materials.suzhouQuay.push('creek-esplanade','creek-grass');
    materials.waibaiduDetails.push('creek-edge','creek-steel','creek-marker');
    materials.redHall=['red-hall-ashlar','red-hall-brick','red-hall-copper','red-hall-sash'];
    materials.receptionHall=['reception-brick','reception-stone','reception-roof','reception-ink','regent-clear'];
    materials.unionChurch=['union-brick','union-stone','union-glass','union-slate'];
    materials.creekMouth=['creek-esplanade','creek-granite','creek-grass'];
  }
  const parts: Record<string, number> = {};
  for (const [key, roles] of Object.entries(materials)) {
    const root = roots.get(key==='waitanyuan' ? 'root/147/8/20' : 'authored/bund/'+key);
    if (root?.userData.spaceBundSite!==key || root?.userData.spaceNorthBundRevision!==revision)
      throw new Error('North Bund site or revision lost: '+key);
    if (root.userData.spaceRiversideDetail !== (riverside && detailed.has(key) ? detail : undefined))
      throw new Error('Riverside revision mismatch: '+key);
    const shaders = new Set<string>();
    const meshes=root.children.filter(o=>o instanceof THREE.Mesh);
    // The original faces retain the district revision. New door and
    // window reveals carry the identity of their approved source surface.
    const edits = Object.entries(openings).find(([site]) => site === key)?.[1];
    const remaining = new Map<string, number>();
    if (root.userData.spaceRiverfrontOpenings === riverfrontRevision && edits) {
      for (const [surface, row] of Object.entries(edits)) {
        if (createsMesh(row)) remaining.set(surface, Number(row[2]));
      }
    }
    for (const o of meshes) {
      const { spaceId, spaceOpeningSource } = o.userData;
      const added = remaining.has(spaceOpeningSource)
        && spaceId === 'riverfront-openings-20261226/'+root.userData.spaceId+'/Opening | '+spaceOpeningSource
        && o.geometry.index?.count === remaining.get(spaceOpeningSource)! * 3;
      if (added) remaining.delete(spaceOpeningSource);
      if ((!added && !spaceId?.startsWith(revision+'/'+root.userData.spaceId+'/')) || !o.geometry.getAttribute('uv') || !o.geometry.getAttribute('normal'))
        throw new Error('North Bund mesh lost its identity, UV or normal: '+o.name);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) shaders.add(m.userData.spaceShaderKey);
    }
    if (remaining.size) throw new Error('Missing North Bund opening at '+key);
    for (const role of roles) if (!shaders.has('bund-'+role+'-v1')) throw new Error('North Bund material lost: '+role);
    if (key==='creekMouth' && meshes.filter(o=>o.name.startsWith('Creek mouth flood ')).length!==3)
      throw new Error('Suzhou Creek floodgate assembly lost');
    if (key==='receptionHall' && !shaders.has('pudong-glass-bund-reception-v1'))
      throw new Error('Grand Halls reflected skyline lost');
    if (key==='waitanyuan' && (root.userData.spaceFacadeDetail.galleryBays!==5 ||
        !root.userData.spaceFacadeDetail.modeledJoinery || root.userData.groundOpeningWidth>=root.userData.groundBayPitch))
      throw new Error('Former British Consulate gallery or joinery lost');
    parts[key]=meshes.length;
  }
  const rebuilt = hasHeritage ? verifyHeritage(roots, scene) : null;
  if (sites.length !== Object.keys(parts).length + (rebuilt?.sites ?? 0)) throw new Error('Repeated or unknown North Bund site');
  return {revision,parts,heritage: rebuilt,...(riverside ? {detail} : {})};
}
