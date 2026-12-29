// Pre-tile the same OSM surveys as the city. MapLibre can then request just
// the visible area without parsing tens of thousands of buildings on startup.
import { GeoJSONVT } from '@maplibre/geojson-vt';
import { fromGeojsonVt } from '@maplibre/vt-pbf';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';

const projection = new URL('../app/[lang]/space/atlas/coordinates.ts', import.meta.url);
const { geographic, shanghaiOrigin } = createRequire(import.meta.url)('../app/[lang]/space/atlas/coordinates.ts');
// Match the layer visibility thresholds in atlas/offline-map.ts.
const minzoom = 8, avenueZoom = 9, streetZoom = 10, buildingZoom = 12;
const maxzoom = 14;
const extent = 4096;

function buildLayers(core, outer) {
  for (const { origin } of [core, outer]) {
    if (origin?.[0] !== shanghaiOrigin[0] || origin?.[1] !== shanghaiOrigin[1]) throw Error('Atlas origin mismatch');
  }
  const [west, north, east, south] = outer.boundsXZ;
  if (![west, north, east, south].every(Number.isFinite) || west >= east || north >= south)
    throw Error('Invalid Shanghai survey bounds');
  const bounds = [...geographic(west, south), ...geographic(east, north)];
  if (bounds[0] < -180 || bounds[1] < -85.051129 || bounds[2] > 180 || bounds[3] > 85.051129)
    throw Error('Shanghai survey outside Web Mercator');
  const terrain = [], buildings = [];
  const add = (kind, type, coordinates) =>
    (kind === 'building' ? buildings : terrain).push({
      type: 'Feature', properties: { kind }, geometry: { type, coordinates },
    });
  const point = ([x, z]) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid Shanghai survey coordinate');
    return geographic(x, z);
  };
  const ring = (points) => {
    const line = points.map(point);
    if (line[0][0] !== line.at(-1)[0] || line[0][1] !== line.at(-1)[1]) line.push(line[0]);
    return line;
  };
  add('land', 'Polygon', [ring([[west, north], [east, north], [east, south], [west, south]])]);
  // The regional survey excludes the inner city. Join it without changing
  // projection or clipping gaps around Jing'an and the river crossings.
  for (const { points, holes, kind, cover } of [
    ...core.polygons, ...outer.green, ...outer.water, ...outer.buildings,
  ]) {
    if (points.length < 3) continue;
    add(kind ?? cover, 'Polygon', [ring(points), ...(holes ?? []).filter(h => h.length >= 3).map(ring)]);
  }
  for (const { kind, points } of [...core.roads, ...outer.roads]) {
    if (points.length < 2 || ['steps', 'path', 'footway', 'cycleway'].includes(kind)) continue;
    const major = /^(motorway|trunk|primary|secondary)(_link)?$/.test(kind);
    add(major ? 'avenue' : 'street', 'LineString', points.map(point));
  }
  const index = features => new GeoJSONVT({ type: 'FeatureCollection', features },
    { extent, maxZoom: maxzoom, indexMaxZoom: 9, tolerance: 2, buffer: 96 });
  return { bounds, terrain: index(terrain), buildings: index(buildings) };
}

// Match MapLibre TileBounds.contains, including its rounding at exact XYZ
// boundaries. East and south are exclusive. Keep the tiler's edge buffer.
function* tiles([w, s, e, n]) {
  const mx = lon => (180 + lon) / 360;
  const my = lat => (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360;
  for (let z = minzoom; z <= maxzoom; z++) {
    const scale = 2 ** z;
    const x1 = Math.ceil(mx(e) * scale), y1 = Math.ceil(my(s) * scale);
    for (let x = Math.floor(mx(w) * scale); x < x1; x++)
      for (let y = Math.floor(my(n) * scale); y < y1; y++) yield [z, x, y];
  }
}

function layer(index, z, x, y) {
  const features = [];
  for (const feature of index.getTile(z, x, y)?.features ?? []) {
    const kind = feature.tags.kind;
    if ((kind === 'avenue' && z < avenueZoom) || (kind === 'street' && z < streetZoom)) continue;
    // geojson-vt simplifies and winds rings *before* rounding to tile units.
    // Rounding can collapse an entire footprint, a hole or a clipped road.
    const geometry = [];
    for (const line of feature.geometry) {
      const path = line.filter(([u, v], i) => !i || u !== line[i - 1][0] || v !== line[i - 1][1]);
      if (feature.type === 3) {
        let area = 0;
        for (let i = 1; i < path.length; i++)
          area += path[i - 1][0] * path[i][1] - path[i - 1][1] * path[i][0];
        if (!area) {
          if (!geometry.length) break; // Never promote a hole to an exterior.
          continue;
        }
        if ((area > 0) !== (geometry.length === 0)) path.reverse();
      } else if (path.length < 2) continue;
      geometry.push(path);
    }
    if (geometry.length) features.push({ ...feature, geometry });
  }
  return { features };
}

// Cover both the manifest and the actual bytes. A missing entry in a damaged
// index, or a same-length edit to a tile, must not survive an offline build.
async function validCache(folder, cached, generation) {
  if (cached?.generation !== generation || !cached.integrity || !cached.files?.['map.json']) return false;
  const names = Object.keys(cached.files);
  if (names.some(name => name !== 'map.json' && !/^\d+-\d+-\d+\.pbf$/.test(name))) return false;
  const digest = createHash('sha256');
  for (let i = 0; i < names.length; i += 16) {
    const batch = names.slice(i, i + 16);
    const data = await Promise.all(batch.map(name => readFile(join(folder, name)).catch(() => null)));
    for (const [j, bytes] of data.entries()) {
      if (!bytes || bytes.length !== cached.files[batch[j]]) return false;
      digest.update(bytes);
    }
  }
  return digest.update(JSON.stringify(cached.files)).digest('hex') === cached.integrity;
}

async function generate(root, folder, temporary) {
  const inputs = await Promise.all([
    join(root, 'shanghai-v1/huangpu.json'), join(root, 'shanghai-v1/skyline-261218.json.gz'),
    new URL(import.meta.url), projection,
    new URL(import.meta.resolve('@maplibre/geojson-vt')), new URL(import.meta.resolve('@maplibre/vt-pbf')),
  ].map(file => readFile(file)));
  const digest = createHash('sha256');
  for (const input of inputs) digest.update(input);
  const generation = digest.digest('hex');
  const cached = await readFile(join(folder, 'index.json'), 'utf8').then(JSON.parse).catch(() => null);
  if (await validCache(folder, cached, generation)) return cached.files;

  const { bounds, terrain, buildings } = buildLayers(JSON.parse(inputs[0]), JSON.parse(gunzipSync(inputs[1])));
  const files = {};
  const output = createHash('sha256');
  // Never expose a truncated resource to a running map. Publish the manifest
  // last so that interrupted writes are detected on the next startup.
  async function replace(name, bytes) {
    await writeFile(temporary, bytes);
    await rename(temporary, join(folder, name));
  }
  async function emit(name, bytes) {
    output.update(bytes);
    files[name] = Buffer.byteLength(bytes);
    await replace(name, bytes);
  }
  for (const [z, x, y] of tiles(bounds)) {
    const layers = { terrain: layer(terrain, z, x, y) };
    if (z >= buildingZoom) {
      const blocks = layer(buildings, z, x, y);
      if (blocks.features.length) layers.buildings = blocks;
    }
    await emit([z, x, y].join('-') + '.pbf', fromGeojsonVt(layers, { version: 2, extent }));
  }
  const map = { tilejson: '3.0.0', tiles: ['/assets/space/atlas/shanghai/{z}-{x}-{y}.pbf'], bounds, minzoom, maxzoom,
    attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>' };
  await emit('map.json', JSON.stringify(map));
  const integrity = output.update(JSON.stringify(files)).digest('hex');
  await replace('index.json', JSON.stringify({ generation, files, integrity }));
  return files;
}

// A nonempty directory can only be renamed onto an absent or empty lock.
// Publish the PID and unique marker in that same operation. Two waiters
// recovering a crashed writer can only remove that writer's own marker.
async function claim(staging, lock) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      await rename(staging, lock);
      return;
    } catch (error) {
      if (!['EEXIST', 'ENOTEMPTY', 'EPERM'].includes(error.code)) throw error;
    }
    const markers = await readdir(lock).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!markers) continue;
    const [owner] = markers;
    if (!owner) {
      await rmdir(lock).catch(error => {
        if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error;
      });
      continue;
    }
    if (markers.length !== 1 || !/^\d+-[a-f0-9-]{36}$/.test(owner)) throw Error('Invalid chart lock ' + lock);
    try {
      process.kill(Number(owner.split('-')[0]), 0);
    } catch (error) {
      if (error.code === 'ESRCH') {
        await rm(join(lock, owner), { force: true });
        await rm(join(lock, '..', '.' + owner + '.part'), { force: true });
        continue;
      }
      if (error.code !== 'EPERM') throw error;
    }
    await delay(75);
  }
  throw Error('Timed out waiting for ' + lock);
}

export async function prepareShanghaiChart(root) {
  const folder = join(root, 'atlas/shanghai');
  const lock = join(folder, '.writer');
  const token = process.pid + '-' + randomUUID();
  const staging = join(folder, '.' + token);
  const temporary = staging + '.part';
  await mkdir(staging, { recursive: true });
  try {
    await writeFile(join(staging, token), '');
    await claim(staging, lock);
    try {
      // Recheck the inputs and cache after waiting for a parallel launch.
      return await generate(root, folder, temporary);
    } finally {
      await rename(lock, staging);
    }
  } finally {
    await rm(staging, { recursive: true, force: true });
    await rm(temporary, { force: true });
  }
}
