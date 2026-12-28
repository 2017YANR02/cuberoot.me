import * as THREE from 'three';
import { bundAdditions, pudongAdditions, xuhuiAdditions } from '../../../core/packages/client/app/[lang]/space/space-shanghai-riverfront-additions';
import { bundLandmarks, pudongLandmarks } from '../../../core/packages/client/app/[lang]/space/space-shanghai-riverfront';
import { footprints, laterBundSites, riverfrontRevision, verifyParts } from './verify-north-bund';

type Roots = Map<string, THREE.Object3D>;
type Metadata = THREE.Object3D['userData'];

const hongkou = 'hongkou-river-20261226';
const mandarin = 'mandarin-pudong-20261226';
const earlier = 'lujiazui-20261219';

// The first 13 exports predate the per-root counters. New authoring writes
// each count next to its site, so later batches need no hand-maintained list.
const initialBatch: Record<string, [meshes: number, triangles: number]> = {
  whiteMagnolia: [28, 99877], wShanghai: [28, 112343], magnoliaMall: [24, 95823],
  bundBfcNorth: [21, 64082], bundBfc: [27, 94978], bundIndigo: [28, 96836],
  bundStRegis: [28, 98426], fenghua22: [28, 99815], fosunArt: [25, 99435],
  powerArt: [26, 98951], bellagioBund: [28, 99685], regentPudong: [28, 98758],
  qiantanWaldorf: [28, 99329],
};

// These eight were authored directly in Blender. Multi-material parts load
// as a Group of primitives, all sharing one authored spaceId on the parent.
const towers: Record<string, [footprint: string, height: number, parts: Record<string, number>]> = {
  sdic: ['way/499430059', 188, { 'curtain-wall': 3322, lobby: 786, 'river-trusses': 752 }],
  pujiang: ['way/442978951', 180, { 'folded-glass': 5972, lobby: 1098, 'three-crown-belts': 1114 }],
  'raffles-west': ['relation/19215204', 263, { core: 648, lantern: 3296, lobby: 930, 'office-bays': 16700 }],
  'raffles-east': ['way/730914401', 263, { core: 618, lantern: 3382, lobby: 952, 'office-bays': 17946 }],
  'river-158': ['way/656626158', 130, { 'bronze-bays': 11044, lobby: 850 }],
  ruifeng: ['way/307911305', 99.6, { arc: 2888, commercial: 2152, lobby: 1796 }],
  'river-148': ['way/1322937148', 56, { lobby: 980, terraces: 5404 }],
  'river-157': ['way/656626157', 54, { lobby: 1246, terraces: 7460 }],
};

function verifyHongkou(roots: Roots, scene: Metadata) {
  const ids = [...roots.keys()].filter(id => id.startsWith('authored/hongkou/'));
  if (!ids.length && scene.spaceHongkouRiverRevision === undefined && scene.spaceHongkouObjectCount === undefined) return null;
  let objects = 0, triangles = 0;
  for (const [key, [osm, height, parts]] of Object.entries(towers)) {
    const id = 'authored/hongkou/' + key;
    const root = roots.get(id);
    if (!root || root.parent !== roots.get('root') || root.userData.spaceFootprints !== osm || root.userData.spaceVisible !== true ||
        root.userData.spaceHeightMetres !== height || root.userData.spaceHeightEstimated !== key.startsWith('river-') ||
        root.children.length !== Object.keys(parts).length || Math.abs(root.position.y + .65) > .001)
      throw new Error('Hongkou footprint, ground level or assembly lost: ' + key);
    // Measure the highest exported surface independently of spaceHeightMetres.
    const roof = new THREE.Box3().setFromObject(root).max.y - root.getWorldPosition(new THREE.Vector3()).y;
    if (!Number.isFinite(roof) || Math.abs(roof - height) > .001) throw new Error(`Hongkou roof changed: ${key} ${roof}`);
    objects++;
    for (const [name, faces] of Object.entries(parts)) {
      const partId = id + '/' + name, part = roots.get(partId);
      if (!part || part.parent !== root || part.userData.spaceVisible !== true) throw new Error('Hongkou part lost: ' + partId);
      let count = 0;
      part.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        const { geometry, material } = o;
        if (!geometry.index?.count || !geometry.getAttribute('position')?.count ||
            geometry.getAttribute('normal')?.count !== geometry.getAttribute('position').count ||
            !(material instanceof THREE.MeshStandardMaterial) || !material.userData.spaceMaterialId?.startsWith(hongkou + '/') ||
            material.userData.spaceShaderKey !== 'shanghai-illumination-uniform-v1' || !Number.isFinite(material.userData.spaceIllumination))
          throw new Error('Hongkou surface or light binding lost: ' + partId);
        count += geometry.index.count / 3;
      });
      if (count !== faces) throw new Error(`Hongkou part changed: ${partId} ${count}`);
      triangles += count;
      objects++;
    }
  }
  if (scene.spaceHongkouRiverRevision !== hongkou || objects !== scene.spaceHongkouObjectCount || ids.length !== objects)
    throw new Error('Hongkou scene revision or tower inventory changed');
  return { revision: hongkou, sites: Object.keys(towers).length, objects, triangles };
}

// Exterior cuts keep the old IDs. Garden additions share their original
// parent, whereas the three interiors have new roots and their own revision.
const hotel: Record<string, [meshes: number, triangles: number, additions: number, shaders: string[]]> = {
  mandarin: [19, 109855, 0, ['pudong-glass-entrance-v1', 'pudong-glass-guestbay-v1', 'pudong-outline-light-v1']],
  mandarinGarden: [41, 96986, 19, ['pudong-planting-v1', 'pudong-finish-promenade-v1', 'pudong-branches-v1']],
  mandarinEntry: [25, 87766, 25, ['bund-regent-jade-v1', 'pudong-glass-structural-v1']],
  mandarinLobby: [28, 98829, 28, ['bund-chartered-hall-mosaic-v1', 'bund-regent-crystal-v1']],
  mandarinSuite: [28, 96424, 28, ['bund-regent-bed-v1', 'bund-regent-linen-v1', 'bund-regent-calacatta-v1']],
};

function verifyMandarin(roots: Roots, scene: Metadata) {
  const sites = [...roots.values()].filter(o => o.userData.spaceMandarinRevision !== undefined ||
    o.userData.spaceMandarinFaces !== undefined || o.userData.spaceFacadeRig === mandarin);
  const rooms = pudongLandmarks.filter(site => Object.hasOwn(hotel, site.key));
  if (scene.spaceMandarinRevision === undefined && !sites.length &&
      !rooms.some(site => roots.has('authored/pudong/' + site.key))) return null;
  if (scene.spaceMandarinRevision !== mandarin || sites.length !== Object.keys(hotel).length)
    throw new Error('Mandarin Oriental scene revision or room inventory lost');
  let triangles = 0, meshes = 0;
  for (const [key, [count, faces, additions, shaders]] of Object.entries(hotel)) {
    const id = 'authored/pudong/' + key, root = roots.get(id);
    const original = additions < count;
    const extent = key === 'mandarin' ? 'relation/12898502,way/965030432' : '';
    if (!root || root.parent !== roots.get('root') || root.userData.spacePudongSite !== key ||
        root.userData.spaceFootprints !== extent || root.userData.spaceMandarinFaces !== faces ||
        root.userData.spaceLujiazuiRevision !== (original ? earlier : undefined) ||
        root.userData.spaceMandarinRevision !== (original ? undefined : mandarin))
      throw new Error('Mandarin Oriental root or revision lost: ' + key);
    const prefix = mandarin + '/' + id;
    const parts = verifyParts(root, [earlier + '/' + id, prefix], shaders);
    if (parts.meshes !== count || parts.triangles !== faces ||
        root.children.filter(o => o.userData.spaceId.startsWith(prefix + '/')).length !== additions)
      throw new Error('Mandarin Oriental geometry changed: ' + key);
    if (key === 'mandarin') {
      const lights = root.userData.facadeLighting?.lamps;
      if (root.userData.spaceFacadeRig !== mandarin || lights?.length !== 6 ||
          [1510, 1460, 1360, 1440, 680, 640].some((value, i) => lights[i]?.intensity !== value))
        throw new Error('Mandarin Oriental facade lighting lost');
    } else if (root.userData.spaceFacadeRig || root.userData.facadeLighting) {
      throw new Error('Mandarin Oriental lighting attached to ' + key);
    }
    meshes += count;
    triangles += faces;
  }
  return { revision: mandarin, sites: sites.length, meshes, triangles };
}

// Independent batches can be published between exports. Only a completely
// absent site is pending. A wrong district, revision or orphaned part fails.
export function verifyRiverfront(roots: Roots, scene: Metadata) {
  const north = verifyHongkou(roots, scene);
  const hotelGroup = verifyMandarin(roots, scene);
  const pending: string[] = [];
  if (!north) pending.push(...Object.keys(towers));
  if (!hotelGroup) pending.push(...Object.keys(hotel));
  const added: Record<string, ReturnType<typeof verifyParts>> = {};
  const catalog = [
    ['bund', [...laterBundSites, ...bundLandmarks, ...bundAdditions]],
    ['xuhui', xuhuiAdditions],
    ['pudong', [...pudongLandmarks, ...pudongAdditions].filter(site => !Object.hasOwn(hotel, site.key))],
  ] as const;
  const names = new Set(catalog.flatMap(([, sites]) => sites.map(site => site.key)));
  const outstanding = new Set<string>();
  for (const [id, object] of roots) {
    const data = object.userData;
    if (data.spaceNorthBundRevision === riverfrontRevision || data.spaceLujiazuiRevision === riverfrontRevision ||
        names.has(data.spaceBundSite) || names.has(data.spacePudongSite) || id.startsWith(riverfrontRevision + '/')) outstanding.add(id);
  }
  const claimed = new Set<string>();
  for (const [district, sites] of catalog) for (const { key, ways } of sites) {
    if (!names.delete(key)) throw new Error('Repeated riverfront catalog entry: ' + key);
    const id = 'authored/' + district + '/' + key;
    const root = roots.get(id);
    if (!root) {
      pending.push(key);
      continue;
    }
    const d = root.userData;
    const bund = district !== 'pudong';
    if (root.parent !== roots.get('root') || d.spaceFootprints !== footprints(ways) ||
        d.spaceBundSite !== (bund ? key : undefined) || d.spacePudongSite !== (bund ? undefined : key) ||
        d.spaceNorthBundRevision !== (bund ? riverfrontRevision : undefined) ||
        d.spaceLujiazuiRevision !== (bund ? undefined : riverfrontRevision))
      throw new Error('Riverfront root, district, footprint or revision lost: ' + id);
    for (const way of ways) {
      const osm = footprints([way]);
      if (claimed.has(osm)) throw new Error('Repeated riverfront footprint: ' + osm);
      claimed.add(osm);
    }
    const parts = verifyParts(root, [riverfrontRevision + '/' + id]);
    const meshes = d.spaceRiverfrontMeshes === undefined ? initialBatch[key]?.[0] : d.spaceRiverfrontMeshes;
    const triangles = d.spaceRiverfrontTriangles === undefined ? initialBatch[key]?.[1] : d.spaceRiverfrontTriangles;
    if (parts.meshes !== meshes || parts.triangles !== triangles)
      throw new Error(`Riverfront geometry changed: ${key} ${parts.meshes}/${parts.triangles}`);
    added[key] = parts;
    outstanding.delete(id);
    for (const part of root.children) outstanding.delete(part.userData.spaceId);
  }
  if (outstanding.size) throw new Error('Unknown or detached riverfront object: ' + outstanding.values().next().value);
  return { revision: riverfrontRevision, hongkou: north, mandarin: hotelGroup, added, pending };
}
