// One-time authoring input for refine_lujiazui.py. Only the new parts cross
// this boundary. Never capture or regenerate the existing city from the web.
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const client = fileURLToPath(new URL('../../../core/packages/client/', import.meta.url));
const require = createRequire(resolve(client, 'package.json'));
const { buildSync } = require('esbuild');
const { outputFiles } = buildSync({
  stdin: {
    resolveDir: client,
    contents: `
      export { skylinePart } from './app/[lang]/space/space-shanghai-horizon';
      export { shanghaiShape } from './app/[lang]/space/space-shanghai-geometry';
      export { Box3, MeshStandardMaterial, ShapeGeometry, DoubleSide } from 'three';
      export { FontLoader } from 'three/addons/loaders/FontLoader.js';
      export { createShanghaiQuays } from './app/[lang]/space/space-shanghai-streets';
      export { createShanghaiRoads } from './app/[lang]/space/space-shanghai-bridges';
      export { cityGround } from './app/[lang]/space/space-shanghai-ground';
      export { parkSeeds } from './app/[lang]/space/space-shanghai-planting';
      export { waitanyuan } from './app/[lang]/space/space-bund-waitanyuan';
      export { lujiazuiSites } from './app/[lang]/space/space-shanghai-lujiazui';
      export { riverfrontParcels } from './app/[lang]/space/space-shanghai-banks31';
      export { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
      export { jinMao } from './app/[lang]/space/space-shanghai-jinmao';
      export { financialCenter } from './app/[lang]/space/space-shanghai-swfc';
      export { shanghaiTower } from './app/[lang]/space/space-shanghai-tower';
      export { tomsonGrounds } from './app/[lang]/space/space-shanghai-tomson-garden';
      export { TOMSON, tomsonTower } from './app/[lang]/space/space-shanghai-tomson';
      export { createOrientalPearl } from './app/[lang]/space/space-shanghai-pearl';
    `,
  },
  bundle: true, write: false, format: 'cjs', platform: 'node', minifyWhitespace: true,
});
// Compile the local authoring bundle directly. A data URL of the growing
// skyline made the loader retain several copies of the entire district.
const authored = { exports: {} };
compileFunction(outputFiles[0].text, ['module', 'exports', 'require'],
  { filename: 'lujiazui-authoring-bundle.cjs' })(authored, authored.exports, require);
outputFiles.length = 0;
const lib = authored.exports;

function material(color, metalness = 0, roughness = .8, illumination = 0) {
  const m = new lib.MeshStandardMaterial({ color, metalness, roughness });
  m.userData.spaceIllumination = illumination;
  m.customProgramCacheKey = () => 'shanghai-illumination-uniform-v1';
  return m;
}

function binary(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString('base64');
}

function part(mesh) {
  if (!mesh.isMesh || !mesh.name || mesh.matrixAutoUpdate === false) throw Error('Expected a named mesh');
  mesh.updateMatrix();
  const geometry = lib.mergeVertices(mesh.geometry.clone().applyMatrix4(mesh.matrix), 1e-5);
  const { position, normal, uv } = geometry.attributes;
  // Blender rejects duplicate polygons even when adjacent rails are
  // authored separately. Check after welding, before serialising the city.
  const indices = geometry.index.array;
  const faces = new Set();
  for (let i = 0; i < indices.length; i += 3) {
    const [a,b,c] = [indices[i], indices[i+1], indices[i+2]].sort((x,y) => x-y);
    const key = a+','+b+','+c;
    if (a===b || b===c || faces.has(key)) {
      throw Error(mesh.name+' has a collapsed or repeated triangle at '+i/3);
    }
    faces.add(key);
  }
  const m = mesh.material;
  if (!uv || !normal || uv.count !== position.count || normal.count !== position.count) throw Error(mesh.name);
  return {
    name: mesh.name, doubleSided: m.side === lib.DoubleSide, color: m.color.toArray(), metal: m.metalness, rough: m.roughness,
    castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, renderOrder: mesh.renderOrder,
    opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite,
    illumination: m.userData.spaceIllumination, shader: m.userData.spaceShaderKey ?? m.customProgramCacheKey(),
    position: binary(position.array), normal: binary(normal.array), uv: binary(uv.array),
    indices: binary(Uint32Array.from(geometry.index.array)),
  };
}

function authoredSite(group, key, ids = []) {
  if (group.rotation.toArray().slice(0, 3).some(Boolean) || group.scale.toArray().some(s => s !== 1)) {
    throw Error('Expected local metre geometry: ' + key);
  }
  return { name: group.name, key, ids, anchor: group.position.toArray(), parts: group.children.map(part) };
}

const requested = process.argv.slice(2).flatMap(key =>
  key === '--riverfront' ? lib.riverfrontParcels.map(s => s.key) : [key]);
const readAsset = file => JSON.parse(readFileSync(resolve(client, 'public/assets/space/shanghai-v1', file), 'utf8'));
if (!requested.length) {
  process.stdout.write(JSON.stringify([authoredSite(lib.createOrientalPearl(material), 'pearl')]));
} else {
  const font = new lib.FontLoader().parse(readAsset('sign-font.json'));
  const { polygons, roads } = readAsset('huangpu.json');
  const sites = lib.lujiazuiSites(polygons, roads);
  // Catch stale source lots before replacing an editable Blender component.
  // The stream also revalidates the exported faces against the same base.
  if (process.argv.includes('--riverfront')) {
    const { riverfrontRanges } = await import('./shanghai-stream-manifest.mjs');
    const keys = new Set(requested);
    const selected = sites.filter(site => keys.has(site.key));
    if (selected.length !== keys.size || requested.length !== keys.size) throw Error('Check riverfront site keys');
    // The incremental Blender layer can retire buildings only. Changing a
    // road, park or cutout also needs the matching city-wide ground mesh.
    for (const site of selected) {
      const changes = ['walks', 'openings', 'greens', 'replanted'].filter(field => site[field].length);
      if (changes.length) throw Error(`${site.key} needs a full city export for ${changes.join(', ')}`);
    }
    riverfrontRanges(resolve(client, '../../..'), resolve(client, 'public/assets/space/blender-v1'),
      polygons, selected.flatMap(site => site.ids));
  }
  const cuts = sites.flatMap(site => site.openings);
  let groundAdded = false;
  let regional;
  function createGroup(key) {
    if (key === 'pearl') return authoredSite(lib.createOrientalPearl(material), key);
    if (['skyline','yangpu','xupu'].includes(key)) {
      regional ??= JSON.parse(gunzipSync(readFileSync(resolve(client, 'public/assets/space/shanghai-v1/skyline-261218.json.gz'))));
      return authoredSite(lib.skylinePart(key, regional, material), key);
    }
    if (key === 'jinmao') {
      const group = lib.jinMao(material, false);
      group.children.forEach(mesh => mesh.rotateY(.12));
      return { ...authoredSite(group, key), replace: 'root/132/0' };
    }
    if (key === 'swfc') {
      // The original parent already carries the building's -0.58 rad yaw.
      // Preserve its authored skywalk fixtures in that frame.
      const group = lib.financialCenter(material, false);
      group.rotation.y = 0;
      group.children.forEach(mesh => mesh.rotateY(85.04 * Math.PI / 180));
      return { ...authoredSite(group, key), replace: 'root/132/1' };
    }
    if (key === 'shanghaiTower') {
      return { ...authoredSite(lib.shanghaiTower(material), key), replace: 'root/132/2' };
    }
    if (key === 'tomsonGarden') {
      return { ...authoredSite(lib.tomsonGrounds(polygons, material, roads), key), replace: 'root/147/7' };
    }
    const tower = lib.TOMSON.findIndex(t => t.key === key);
    if (tower >= 0) {
      const group = lib.tomsonTower(lib.TOMSON[tower], material);
      return { ...authoredSite(group, key), replace: 'root/147/' + tower };
    }
    if (key === 'waitanyuan') {
      const ids = ['way/160152535','way/160152533'];
      const lots = new Map(polygons.filter(p=>ids.includes(p.id)).map(p=>[p.id,p]));
      if (lots.size !== ids.length) throw Error('Former consulate footprint changed');
      const group = lib.waitanyuan(lots,material);
      // The existing parent carries this yaw. Children stay in local coordinates.
      if (Math.abs(group.rotation.y + Math.atan2(18.8,7.6)) > .0001) throw Error('Check original Bund 33 transform');
      group.rotation.y = 0;
      const {frontage,groundBayPitch,groundOpeningWidth,facadeLighting,reconstruction} = group.userData;
      return { ...authoredSite(group, key, ids), district:'bund', replace:'root/147/8/20',
        facade:{frontage,groundBayPitch,groundOpeningWidth,facadeLighting,reconstruction} };
    }
    const site = sites.find(s => s.key === key);
    if (!site) throw Error('Missing Lujiazui site: ' + key);
    const created = site.create(material, font);
    if (process.argv.includes('--riverfront')) {
      // A transposed northing can put a flower bed kilometres above the
      // camera and corrupt far culling. Test the world-space bounds before
      // serialising the site. This layer contains local blocks and paths,
      // not the city-wide terrain, water or skyline meshes.
      const bounds = new lib.Box3().setFromObject(created, true);
      const { min, max } = bounds;
      if (bounds.isEmpty() || ![...min, ...max].every(Number.isFinite) ||
          min.y < -100 || max.y > 700 || max.x - min.x > 1500 || max.z - min.z > 1500) {
        throw Error(`Check riverfront XYZ (metres) for ${key}: [${min.toArray()}] to [${max.toArray()}]`);
      }
    }
    const data = { ...authoredSite(created, key, site.ids), district: site.district };
    if (created.userData.facadeLighting) {
      const { bundNumber, frontage, facadeLighting } = created.userData;
      data.facade = { bundNumber, frontage, facadeLighting };
    }
    if (key === 'suzhouQuay' || key === 'bundShiliupu') {
      const creek = key === 'suzhouQuay';
      const barriers = lib.createShanghaiQuays(polygons, material, creek ? 'retired-channel' : 'retired-shiliupu');
      const segments = creek ? 2 : 49;
      if (barriers.userData.segments !== segments || barriers.children.length !== 2 ||
          barriers.children.some(mesh => mesh.geometry.attributes.position.count !== segments * 36)) {
        throw Error('Review the original quay wall and light channel at ' + key);
      }
      data.channel = barriers.children.map(mesh => ({ position: binary(mesh.geometry.attributes.position.array) }));
    }
    if (site.replanted.length) {
      data.canopies = lib.parkSeeds(polygons, 2800).filter(p => site.replanted.includes(p.id)).map(p => p.position);
    }
    if (site.greens.length) {
      const pieces = polygons.filter(p => p.kind === 'green' && site.greens.includes(p.id));
      if (pieces.length !== site.greens.length) throw Error('Missing landscape for ' + key);
      data.lawns = pieces.map(p => {
        const mesh = new lib.ShapeGeometry(lib.shanghaiShape(p)).rotateX(-Math.PI / 2).translate(0, -.75, 0);
        return { position: binary(mesh.toNonIndexed().attributes.position.array) };
      });
    }
    if (site.walks.length) {
      const old = lib.createShanghaiRoads(roads, material, new Set(site.walks), true);
      const paving = old.children.find(o => o.material.customProgramCacheKey().endsWith('-bund-street-true-false'));
      const drive = old.children.find(o => o.material.customProgramCacheKey().endsWith('-bund-street-false-true'));
      if (!paving && !drive) throw Error('Missing original surfaces for ' + key);
      if (paving) data.walks = { position: binary(paving.geometry.attributes.position.array) };
      if (drive) data.drive = { position: binary(drive.geometry.attributes.position.array) };
      data.walksAndDrives = site.walks;
    }
    if (site.openings.length && !groundAdded) {
      groundAdded = true;
      const ground = lib.cityGround(cuts);
      data.ground = { courts: cuts.length, position: binary(ground.attributes.position.array), uv: binary(ground.attributes.uv.array),
        indices: binary(Uint32Array.from(ground.index.array)) };
    }
    return data;
  }
  // The complete waterfront exceeds V8's maximum string length. Keep
  // Blender's JSON array contract while releasing each site as it drains.
  process.stdout.write('[');
  for (const [i, key] of requested.entries()) {
    const row = JSON.stringify(createGroup(key));
    if (!process.stdout.write((i ? ',\n' : '') + row)) await once(process.stdout, 'drain');
  }
  process.stdout.write(']');
}
