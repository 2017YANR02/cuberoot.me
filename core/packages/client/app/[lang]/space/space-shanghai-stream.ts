import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SpaceAssetProgress } from './space-blender';
import { forEachWalkMesh, siteKey } from './space-shanghai-walk-mesh';

// These separately streamed buildings share the skyline and waterline of
// the East Marina. Across the river the quay is still over 450 m away.
const eastMarinaFront = new Set(['huishanEsplanade', 'huishanInletCourt', 'huishanLandings', 'huishanCourtPaving', 'huishanBerths', 'huishanCourt',
  'hongkouAmberQuay', 'ruifengEastPodium', 'bundMarinaTwins', 'huishanEast']);
const westBankFront = /^(?:westBund|alibaba|westAvenue|westTunnel|westEdge|westFinish|westGrove|westOil|yanlordWest|oceanWest|mansionWest)/;
const dir = '/assets/space/shanghai-stream/';
const digest = /^[0-9a-f]{64}$/;
const streamVersion = 1 as const;
// Keep manifest values bounded before allocating either side of a gzip
// package. The checked city base is currently 771 MiB decoded and 188 MiB
// compressed, so these limits leave room for a future export while rejecting
// a malformed manifest that could force an unbounded allocation.
const maxCompressedPackage = 512 * 1024 * 1024;
const maxDecodedPackage = 2 * 1024 * 1024 * 1024;
const maxTiles = 8192;
const maxTileMeshes = 65536;
const maxIdLength = 512;
type Model = { sha256: string; bytes: number; decoded: number; format: 'glb.gz' };
type District = { id: string; ids: string[]; site?: string; indoor: boolean };
type Part = Model & District;
export type ProceduralPart = District & { display?: (close:boolean)=>void; build: () => Promise<Map<string,THREE.BufferGeometry>> };
type Layer = { base: Model; tiles: Part[] };
type TextureRecord = { sha256: string; bytes: number; format: 'png'|'jpg'|'webp' };
type Pack = Layer & { version: 1; source: string; textures?: TextureRecord[]; meshoptBase?: Model; increment?: Layer };

function valid(m: unknown): m is Model {
  if (!m || typeof m !== 'object') return false;
  const record = m as Partial<Model>;
  const bytes = record.bytes;
  const decoded = record.decoded;
  return record.format === 'glb.gz' && typeof record.sha256 === 'string' && digest.test(record.sha256) &&
    typeof bytes === 'number' && Number.isSafeInteger(bytes) && bytes > 0 && bytes <= maxCompressedPackage &&
    typeof decoded === 'number' && Number.isSafeInteger(decoded) && decoded >= 28 && decoded <= maxDecodedPackage &&
    decoded <= Math.max(16 * 1024 * 1024, bytes * 64);
}

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxIdLength && !/[\0-\x1f]/.test(value);
}

function validateLayer(layer: unknown, seenTiles: Set<string>, seenMeshes: Set<string>): layer is Layer {
  if (!layer || typeof layer !== 'object') return false;
  const value = layer as Partial<Layer> & { source?: unknown; version?: unknown };
  if (!valid(value.base) || !Array.isArray(value.tiles) || value.tiles.length > maxTiles) return false;
  if (value.source !== undefined && (typeof value.source !== 'string' || !digest.test(value.source))) return false;
  if (value.version !== undefined && value.version !== streamVersion) return false;
  let meshCount = 0;
  for (const tile of value.tiles) {
    if (!tile || typeof tile !== 'object') return false;
    const part = tile as Partial<Part>;
    if (!validId(part.id) || seenTiles.has(part.id) || !Array.isArray(part.ids) ||
        !part.ids.length || part.ids.length > maxTileMeshes || typeof part.indoor !== 'boolean') return false;
    if (part.site !== undefined && !validId(part.site)) return false;
    seenTiles.add(part.id);
    meshCount += part.ids.length;
    if (meshCount > maxTileMeshes * 4) return false;
    const local = new Set<string>();
    for (const id of part.ids) {
      if (!validId(id) || local.has(id) || seenMeshes.has(id)) return false;
      local.add(id);
      seenMeshes.add(id);
    }
  }
  return true;
}

function validatePack(value: unknown): asserts value is Pack {
  if (!value || typeof value !== 'object') throw Error('Invalid Shanghai stream manifest');
  const pack = value as Partial<Pack>;
  if (pack.version !== streamVersion || typeof pack.source !== 'string' || !digest.test(pack.source))
    throw Error('Unsupported Shanghai stream manifest version');
  const seenTiles = new Set<string>(), seenMeshes = new Set<string>();
  const baseLayer: unknown = {base: pack.base, tiles: pack.tiles};
  if (!validateLayer(baseLayer, seenTiles, seenMeshes))
    throw Error('Invalid Shanghai base layer');
  if (!valid(pack.base)) throw Error('Invalid Shanghai base layer');
  if (pack.increment !== undefined && pack.increment !== null && !validateLayer(pack.increment, seenTiles, seenMeshes))
    throw Error('Invalid Shanghai increment layer');
  if (pack.meshoptBase !== undefined && pack.meshoptBase !== null && (!valid(pack.meshoptBase) ||
      pack.meshoptBase.bytes >= pack.base.bytes || pack.meshoptBase.decoded > pack.base.decoded))
    throw Error('Invalid Shanghai compact base');
  if (pack.textures !== undefined && pack.textures !== null && (!Array.isArray(pack.textures) || pack.textures.some(texture => {
    if (!texture || typeof texture !== 'object') return true;
    const record = texture as {sha256?: unknown; bytes?: unknown; format?: unknown};
    const bytes = record.bytes;
    return typeof record.sha256 !== 'string' || !digest.test(record.sha256) ||
      typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes <= 0 || bytes > maxCompressedPackage ||
      !['png','jpg','webp'].includes(String(record.format));
  }))) throw Error('Invalid Shanghai stream textures');
}

async function model(m: Model, signal: AbortSignal, notify?: (progress: SpaceAssetProgress) => void,
  loader = new GLTFLoader()) {
  const response = await fetch(dir + m.sha256 + '.glb.gz', { signal });
  if (!response.ok || !response.body) throw Error('Shanghai package HTTP ' + response.status);
  // Inflate while the bytes arrive. The base city is hundreds of MB when
  // decoded, so write directly to the GLB buffer instead of joining chunks
  // in a second Response. Keep compressed bytes only for the integrity check.
  const data = globalThis.crypto?.subtle ? new Uint8Array(m.bytes) : undefined;
  const bytes = new Uint8Array(m.decoded);
  let loaded = 0, last = -1;
  const progress = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, controller) {
      if (loaded + chunk.byteLength > m.bytes) throw Error('Oversized Shanghai package');
      data?.set(chunk, loaded);
      loaded += chunk.byteLength;
      const percent = Math.floor(loaded * 100 / m.bytes);
      if (percent !== last) notify?.({ phase: 'download', loaded, total: m.bytes });
      last = percent;
      controller.enqueue(chunk);
    },
    flush() {
      if (loaded !== m.bytes) throw Error('Incomplete Shanghai package');
      notify?.({ phase: 'prepare', loaded, total: m.bytes });
    },
  });
  const reader = response.body.pipeThrough(progress).pipeThrough(new DecompressionStream('gzip')).getReader();
  let decoded = 0;
  for (;;) {
    signal.throwIfAborted();
    const { done, value } = await reader.read();
    if (done) break;
    if (decoded + value.byteLength > m.decoded) {
      await reader.cancel();
      throw Error('Oversized Shanghai geometry');
    }
    bytes.set(value, decoded);
    decoded += value.byteLength;
  }
  if (decoded !== m.decoded) throw Error('Wrong Shanghai geometry size');
  signal.throwIfAborted();
  if (data) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    if (Array.from(hash, b => b.toString(16).padStart(2,'0')).join('') !== m.sha256) throw Error('Shanghai package checksum mismatch');
  }
  signal.throwIfAborted();
  return loader.parseAsync(bytes.buffer, dir);
}

// An additive export contains the same city origin and only new sites.
// Validate everything before attaching it. The main city is still usable
// when the optional layer is absent or a cached download is incomplete.
async function withIncrement(scene: THREE.Group, pack: Pack, signal: AbortSignal) {
  const extra = pack.increment;
  if (extra) {
    let addition: THREE.Group | undefined;
    try {
      if (!valid(extra.base) || !Array.isArray(extra.tiles)) throw Error('Invalid increment');
      ({ scene: addition } = await model(extra.base, signal));
      signal.throwIfAborted();
      const city = scene.children.find(o => o.userData.spaceId === 'root');
      const origin = addition.children[0];
      if (!city || !origin || addition.children.length !== 1 || origin.userData.spaceId !== 'root' ||
          !origin.children.length || !closeMatrix(origin.matrix,city.matrix)) throw Error('Wrong city origin');
      const added = new Map<string, THREE.Object3D>();
      for (const site of origin.children) {
        if (!site.userData.spacePudongSite || site.userData.spaceFootprints ||
            site.userData.spaceId !== 'authored/pudong/' + site.userData.spacePudongSite) throw Error('Unexpected site');
        site.traverse(o => {
          const id = o.userData.spaceId;
          if (!id || added.has(id)) throw Error('Duplicate city increment node ' + id);
          added.set(id, o);
        });
      }
      scene.traverse(o => {
        if (added.has(o.userData.spaceId)) throw Error('Site already in city ' + o.userData.spaceId);
      });
      for (const tile of extra.tiles) {
        if (!valid(tile) || !Array.isArray(tile.ids) || !tile.ids.length || !added.has(tile.id)) throw Error('Invalid site tile');
        for (const id of tile.ids) {
          const mesh = added.get(id);
          if (!(mesh instanceof THREE.Mesh) || mesh.parent?.userData.spaceId !== tile.id) throw Error('Unbound site mesh ' + id);
          added.delete(id);
        }
      }
      city.add(...origin.children.slice());
      return { scene, tiles: pack.tiles.concat(extra.tiles) };
    } catch (error) {
      addition?.traverse(node => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
          for (const material of Array.isArray(node.material) ? node.material : [node.material]) material.dispose();
        }
      });
      signal.throwIfAborted();
      console.warn('Skipping optional Shanghai detail', error);
    }
  }
  return { scene, tiles: pack.tiles };
}

function closeMatrix(a: THREE.Matrix4, b: THREE.Matrix4, epsilon = 1e-6) {
  return a.elements.every((value, i) => Math.abs(value - b.elements[i]) <= epsilon);
}

// A saved Blender edit immediately invalidates yesterday's packages. The
// regular full-GLB path remains available to the authoring verifier.
export async function streamedCity(signal: AbortSignal, progress?: (p: SpaceAssetProgress) => void) {
  if (typeof DecompressionStream === 'undefined' || typeof TransformStream === 'undefined') return;
  const options = { cache: 'no-store' as const, signal };
  const response = await fetch(dir + 'index.json', options);
  if (response.status === 404) return;
  if (!response.ok) throw Error('Shanghai stream index HTTP ' + response.status);
  const pack: unknown = await response.json();
  validatePack(pack);
  const original = await fetch('/assets/space/blender-v1/shanghai.json', options);
  if (!original.ok || (await original.json()).sha256 !== pack.source) return;
  signal.throwIfAborted();
  // A v1 manifest always keeps the checked plain base for older clients.
  // Fetch only one base on the successful path. Never retry a cancelled load.
  const compact = pack.meshoptBase;
  if (compact && valid(compact) && compact.bytes < pack.base.bytes &&
      compact.decoded <= pack.base.decoded && typeof WebAssembly !== 'undefined') {
    try {
      const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
      if (MeshoptDecoder.supported) {
        await MeshoptDecoder.ready;
        signal.throwIfAborted();
        const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
        const { scene } = await model(compact, signal, progress, loader);
        return withIncrement(scene, pack, signal);
      }
    } catch (error) {
      signal.throwIfAborted();
      console.warn('Falling back to the original Shanghai base', error);
    }
  }
  const { scene } = await model(pack.base, signal, progress);
  return withIncrement(scene, pack, signal);
}

type Tile = {
  part: Part | ProceduralPart;
  controller?: AbortController;
  bounds: THREE.Box3;
  meshes: Map<string, { mesh: THREE.Mesh; far: THREE.BufferGeometry }>;
  close: boolean;
  distance: number;
  // Monotonic camera-use stamp for resident detail eviction. A tile is
  // touched only when selection changes, so a long frame loop cannot starve
  // the other visible tiles from the LRU order.
  useStamp: number;
  pending?: Promise<void>;
  retryAt: number;
  retryTimer?: ReturnType<typeof setTimeout>;
  releasePlanting?: () => void;
};

const mib = 1024 * 1024;

// The Blender layer and the worker both retain one group per site. Defer
// the foliage modules until that site's full geometry is requested.
function plantingFor(site?: string) {
  if (site === 'bankE02') return import('./space-shanghai-expo26').then(m => m.finishWoodBridge);
  if (site === 'eastBankCanopy') return import('./space-shanghai-canopy-finish').then(m => m.finishCanopy);
  if (site === 'mapQuayside') return import('./space-shanghai-map-garden-finish').then(m => m.finishGarden);
}

// Position, material and application bindings stay on the base object. Only
// swap GPU geometry. This also keeps the clock, reflections and weather live.
export class ShanghaiStream {
  private readonly tiles: Tile[];
  private readonly frustum = new THREE.Frustum();
  private readonly matrix = new THREE.Matrix4();
  private readonly eye = new THREE.Vector3();
  private readonly destination = new THREE.PerspectiveCamera();
  private readonly pinned = new Set<string>();
  private readonly baseWalkSites = new Set<string>();
  private subject?: string;
  private readonly lastView = new THREE.Matrix4();
  private readonly forward = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  private dirty = false;
  private loading = 0;
  // Count decoded detail geometry while it is being fetched and parsed. A
  // request count alone lets the two largest landmark tiles overlap.
  private loadingBytes = 0;
  private readonly maxLoadingBytes: number;
  // Detail geometry replaces a silhouette but the base city remains resident.
  // Keep a separate decoded-byte cap so camera flights cannot accumulate every
  // requested district. These values leave room for the 503 MB (about 480 MiB)
  // decoded base, parser scratch buffers and browser overhead measured in the
  // local audit.
  private readonly maxResidentBytes: number;
  // Keep the walk surfaces pinned until the controller exits the building.
  // During a camera change, defer scenery if the old view plus the arriving
  // collision surfaces already occupy the preload budget.
  private readonly walkPinBudget: number;
  private walkPreparing = false;
  private walkRequest = 0;
  private contextGeneration = 0;
  private suspended = false;
  private closed = false;
  private needsSelection = true;
  private wasFlying = false;
  private flightActive = false;
  private useClock = 0;
  private nightMode = false;

  constructor(parts: (Part | ProceduralPart)[], nodes: Map<string,THREE.Object3D>, private signal: AbortSignal,
    private redraw: () => void, private narrow: boolean, private night: {value:number} = {value:0}) {
    const seen = new Set<string>();
    // The largest current detail tile is about 123 MiB decoded. Keep normal
    // overlap below 192 MiB on desktop and 64 MiB on narrow screens. A single
    // oversized tile is allowed so a landmark cannot starve indefinitely.
    this.maxLoadingBytes = (narrow ? 64 : 192) * mib;
    // Resident detail is capped independently from the in-flight queue. The
    // narrow tier is deliberately conservative because the base GLB already
    // decodes to roughly 503 MB (about 480 MiB) before Three.js creates GPU buffers.
    this.maxResidentBytes = (narrow ? 192 : 384) * mib;
    this.walkPinBudget = (narrow ? 128 : 192) * mib;
    this.tiles = parts.map(part => {
      const meshes: Tile['meshes'] = new Map();
      const bounds = new THREE.Box3();
      for (const id of part.ids) {
        const mesh = nodes.get(id);
        if (!(mesh instanceof THREE.Mesh) || seen.has(id)) throw Error('Unbound Shanghai detail ' + id);
        seen.add(id);
        meshes.set(id, { mesh, far: mesh.geometry });
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const box = mesh.userData.spaceDetailBounds;
        if (Array.isArray(box) && box.length===6 && box.every(Number.isFinite)) {
          mesh.geometry.boundingBox.expandByPoint(new THREE.Vector3().fromArray(box));
          mesh.geometry.boundingBox.expandByPoint(new THREE.Vector3().fromArray(box,3));
        }
        bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      }
      return { part, meshes, bounds, close: false, distance: Infinity, useStamp: 0, retryAt: 0 };
    });
    // The packer leaves some complete sites in the base GLB. There is no
    // close tile to request for them. A name alone, an empty group, or a
    // replaceable silhouette cannot satisfy a walking request.
    const streamed = new Set(parts.map(p => p.site));
    for (const group of nodes.values()) {
      const site = siteKey(group);
      if (!site || streamed.has(site)) continue;
      let valid = true, count = 0;
      forEachWalkMesh(group, mesh => {
        const geometry = mesh.geometry;
        const vertices = geometry.getAttribute('position')?.count ?? 0;
        if (seen.has(mesh.userData.spaceId) || vertices < 3 || (geometry.index?.count ?? vertices) < 3) valid = false;
        count++;
      });
      if (valid && count) this.baseWalkSites.add(site);
      else {
        this.baseWalkSites.delete(site);
        streamed.add(site);
      }
    }
  }

  private geometryBytes(geometry: THREE.BufferGeometry) {
    let bytes = 0;
    for (const attribute of Object.values(geometry.attributes)) {
      const array = attribute.array;
      if (array && Number.isSafeInteger(array.byteLength)) bytes += array.byteLength;
    }
    const index = geometry.index?.array;
    if (index && Number.isSafeInteger(index.byteLength)) bytes += index.byteLength;
    return bytes;
  }

  private tileDecodedBytes(tile: Tile) {
    if ('decoded' in tile.part) return tile.part.decoded;
    // Procedural districts do not carry a manifest size. Their far geometry
    // is the best stable lower bound for the worker-built replacement and is
    // still preferable to allowing an unbounded queue of generated buffers.
    let bytes = 0;
    for (const {far} of tile.meshes.values()) bytes += this.geometryBytes(far);
    return bytes;
  }

  private residentDecodedBytes() {
    let bytes = 0;
    for (const tile of this.tiles) if (tile.close) bytes += this.tileDecodedBytes(tile);
    return bytes;
  }

  private clearRetry(tile: Tile) {
    if (tile.retryTimer !== undefined) {
      clearTimeout(tile.retryTimer);
      tile.retryTimer = undefined;
    }
    tile.retryAt = 0;
  }

  private evict(tile: Tile) {
    if (!tile.close || tile.pending) return false;
    tile.releasePlanting?.();
    tile.releasePlanting = undefined;
    for (const {mesh, far} of tile.meshes.values()) {
      mesh.geometry.dispose();
      mesh.geometry = far;
    }
    if ('build' in tile.part) tile.part.display?.(false);
    tile.close = false;
    this.dirty = true;
    return true;
  }

  private trimResident() {
    if (this.flightActive) return;
    let resident = this.residentDecodedBytes();
    if (resident <= this.maxResidentBytes) return;
    const candidates = this.tiles.filter(tile => tile.close && !tile.pending && !this.wantsWalk(tile));
    // Prefer details outside the current request window, then use the oldest
    // camera touch and finally distance to make ties deterministic.
    candidates.sort((a, b) => {
      const wanted = Number(this.wanted(a)) - Number(this.wanted(b));
      return wanted || a.useStamp - b.useStamp || b.distance - a.distance;
    });
    for (const tile of candidates) {
      if (resident <= this.maxResidentBytes) break;
      if (this.evict(tile)) resident -= this.tileDecodedBytes(tile);
    }
  }

  private load(tile: Tile) {
    if (tile.pending) return tile.pending;
    const decodedBytes = this.tileDecodedBytes(tile);
    const generation = this.contextGeneration;
    this.loading++;
    this.loadingBytes += decodedBytes;
    const controller = tile.controller = new AbortController();
    const abort = () => controller.abort();
    this.signal.addEventListener('abort', abort, {once:true});
    const request = Promise.resolve().then(() => 'build' in tile.part ? tile.part.build() :
      model(tile.part, controller.signal).then(({ scene }) => {
        const incoming = new Map<string,THREE.BufferGeometry>();
        scene.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          for (const m of Array.isArray(node.material) ? node.material : [node.material]) m.dispose();
          incoming.set(node.userData.spaceId, node.geometry);
        });
        return incoming;
      }));
    const planting = plantingFor(tile.part.site)?.catch(error => {
      if (!controller.signal.aborted) console.warn('Keeping original planting', tile.part.site, error);
    });
    tile.pending = request.then(async incoming => {
      let installed = false;
      const previous = new Map<string,THREE.BufferGeometry>();
      try {
        if (generation !== this.contextGeneration || this.suspended) return;
        const finish = planting ? await planting : undefined;
        // The job was already selected in view. A small camera turn or
        // crossing the entry distance should not throw its result away.
        if (generation !== this.contextGeneration || this.suspended || this.closed || this.signal.aborted ||
            controller.signal.aborted || !this.retained(tile)) return;
        if (incoming.size !== tile.meshes.size || Array.from(tile.meshes.keys()).some(k => !incoming.has(k)))
          throw Error('Incomplete building ' + tile.part.id);
        // Validate every replacement before mutating a mesh. A malformed
        // primitive must leave the original far geometry usable.
        for (const [id, { mesh, far }] of tile.meshes) {
          const geometry = incoming.get(id)!;
          if (!geometry.getAttribute('position')) throw Error('Missing position in ' + tile.part.id + '/' + id);
          previous.set(id,mesh.geometry);
          // Facade lighting assigns per-building constants after GLB import.
          for (const key of ['bundBuildingId', 'bundLightTop']) {
            const original = geometry.getAttribute('_'+key.toLowerCase());
            const attr = far.getAttribute(key);
            if (original) geometry.setAttribute(key,original);
            else if (attr) geometry.setAttribute(key,new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(attr.getX(0)),1));
          }
        }
        try {
          for (const [id, { mesh }] of tile.meshes) mesh.geometry = incoming.get(id)!;
        } catch (error) {
          for (const [id, old] of previous) {
            const mesh = tile.meshes.get(id)?.mesh;
            if (mesh && mesh.geometry !== old) {
              mesh.geometry.dispose();
              mesh.geometry = old;
            }
          }
          throw error;
        }
        for (const [id, { far }] of tile.meshes) {
          if (far !== incoming.get(id)) far.dispose();
        }
        installed = tile.close = this.dirty = true;
        tile.useStamp = ++this.useClock;
        if ('build' in tile.part) {
          try { tile.part.display?.(true); }
          catch (error) { console.warn('Shanghai detail display failed', tile.part.id, error); }
        }
        if (finish) {
          const group = tile.meshes.get(tile.part.ids[0])?.mesh.parent;
          if (group && group.userData.spacePudongSite === tile.part.site) {
            try { tile.releasePlanting = finish(group, this.night); }
            catch (error) { console.warn('Keeping original planting', tile.part.site, error); }
          }
        }
      } catch (error) {
        if (!installed) {
          for (const [id, old] of previous) {
            const mesh = tile.meshes.get(id)?.mesh;
            if (mesh && mesh.geometry !== old) {
              mesh.geometry.dispose();
              mesh.geometry = old;
            }
          }
        }
        throw error;
      } finally {
        if (!installed) for (const geometry of incoming.values()) geometry.dispose();
      }
    }).catch(error => {
      if (controller.signal.aborted) return;
      const delay = 15000;
      tile.retryAt = performance.now() + delay;
      tile.retryTimer = setTimeout(() => {
        tile.retryTimer = undefined;
        if (this.closed || this.signal.aborted || tile.pending || tile.close) return;
        tile.retryAt = 0;
        this.needsSelection = true;
        this.pump();
        this.redraw();
      }, delay);
      if (!this.signal.aborted) console.warn('Retaining Shanghai silhouette', tile.part.id, error);
    }).finally(() => {
      this.signal.removeEventListener('abort',abort);
      tile.controller = undefined;
      this.loading--;
      this.loadingBytes = Math.max(0, this.loadingBytes - decodedBytes);
      tile.pending = undefined;
      if (tile.close) this.clearRetry(tile);
      if (!this.closed && !this.signal.aborted && !this.suspended) {
        this.pump();
        this.redraw();
      }
    });
    return tile.pending;
  }

  private wantsWalk(t: Tile) { return !!t.part.site && this.pinned.has(t.part.site); }

  private detailRange(t: Tile) {
    if (t.part.indoor) return 35;
    const key=t.part.site;
    // A wide establishing shot can be half a kilometre from the facade.
    // Keep the subject in detail without raising the range of its neighbours.
    if (key && key === this.subject) return 1150;
    // These two stretches have unobstructed views across the river. Only
    // request the facing bank, in-frustum, below the aerial overview.
    if (key && this.eye.y < 210) {
      const { x, z } = this.eye;
      if (z >= 200 && z <= 1280 && x > 20 && x < 1780 &&
          (eastMarinaFront.has(key) || /^bank(?:[CNTUV]|AB)\d/.test(key)))
        return this.narrow ? 770 : 1130;
      if (z >= 8420 && z <= 10450 && x > -4520 && x < -3120 &&
          (key === 'qiantanSk' || /^bank(?:[GOQRSWXZ]|A[ACHIJ])\d/.test(key)))
        return this.narrow ? 1020 : 1590;
    }
    if (this.subject === 'huishanEast' && key && eastMarinaFront.has(key)) return 760;
    // West Bund establishing views sit several hundred metres above the
    // campus. The normal walk range leaves those facades on their coarse
    // silhouettes, which reads as empty slots or square towers from the
    // river. Keep only the west-bank sites in this wider window so the rest
    // of the city does not become a first-frame preload.
    if (key && westBankFront.test(key) && this.eye.x > -4520 && this.eye.x < -3200 &&
        this.eye.z > 9000 && this.eye.z < 10500 && this.eye.y < 360)
      return this.narrow ? 430 : 620;
    // The three flower banks each hold tens of thousands of individual
    // flowers. Their colour remains in the turf once the petals are smaller
    // than a pixel. The high overview still resolves all three banks.
    if (key==='westBundMeadowBulbs' || key==='westBundMeadowSilver') return this.narrow ? 30 : 43;
    if (key?.startsWith('westBundMeadow')) return this.narrow ? 126 : 154;
    if (key?.startsWith('westBund') && /Road|AirLane|Cars|QuayBeds|Grove/.test(key))
      return this.narrow ? 125 : 165;
    // Night materials add a light-uniform pass per visible batch. Keep the
    // nearby 220 m ring detailed, while leaving the horizon in its compact
    // silhouette. Indoor sites stay pinned by the walk controller above.
    if (this.night.value > 0.01) return this.narrow ? 150 : 220;
    return this.narrow ? 185 : 290;
  }

  private wanted(t: Tile) {
    if (this.wantsWalk(t)) return true;
    const range = this.detailRange(t);
    return t.distance <= range && (t.distance < 50 || this.frustum.intersectsBox(t.bounds));
  }

  private retained(t: Tile, distance = t.distance) {
    const margin = t.part.indoor ? 30 : this.narrow ? 65 : 100;
    return this.wantsWalk(t) || distance <= this.detailRange(t) + margin;
  }

  private pump() {
    if (this.closed || this.suspended || this.signal.aborted) return;
    this.trimResident();
    const now = performance.now();
    const candidates = this.tiles.filter(t => !t.pending && !t.close && t.retryAt <= now && this.wanted(t));
    const priority = (t:Tile) => {
      if (this.wantsWalk(t)) return -1000;
      if (this.subject && t.part.site === this.subject) return -750;
      if (t.part.indoor && t.distance < 1) return -500;
      const facing = t.bounds.getCenter(this.center).sub(this.eye).normalize().dot(this.forward);
      return t.distance + 120*(1-facing);
    };
    candidates.sort((a,b) => priority(a)-priority(b));
    const resident = this.residentDecodedBytes();
    for (const t of candidates) {
      if (this.loading >= ('build' in t.part ? 1 : this.narrow ? 2 : 3)) break;
      const decodedBytes = this.tileDecodedBytes(t);
      if (this.walkPreparing && !this.wantsWalk(t) &&
          resident + this.loadingBytes + decodedBytes > this.walkPinBudget) continue;
      if (decodedBytes && this.loading && this.loadingBytes + decodedBytes > this.maxLoadingBytes) continue;
      // Do not let the next request push resident detail over the cap. A
      // single landmark larger than the cap is admitted when no other detail
      // is resident or loading, otherwise it would be impossible to reach it.
      if (decodedBytes && resident + this.loadingBytes + decodedBytes > this.maxResidentBytes &&
          (resident > 0 || this.loadingBytes > 0)) continue;
      void this.load(t);
    }
  }

  // Never let a simplified tread, pane or chair determine a walkable surface.
  async prepareWalk(sites: Set<string>) {
    const request = ++this.walkRequest;
    this.walkPreparing = true;
    this.pinned.clear();
    for (const key of sites) this.pinned.add(key);
    const required = this.tiles.filter(t => this.wantsWalk(t));
    const found = new Set(required.flatMap(t => t.part.site ? [t.part.site] : []));
    if ([...sites].some(key => !found.has(key) && !this.baseWalkSites.has(key))) {
      this.pinned.clear();
      this.walkPreparing = false;
      this.needsSelection = true;
      return false;
    }
    for (const t of required) this.clearRetry(t);
    try {
      // A second entrance can share most (or all) of the first one's tiles.
      // Only the latest request may finish or release its preload reservation.
      while (request === this.walkRequest && !this.closed && !this.suspended && !this.signal.aborted) {
        if (required.every(t => t.close)) return true;
        if (required.some(t => t.retryAt > performance.now())) return false;
        this.pump();
        const waiting = this.tiles.flatMap(t => t.pending ? [t.pending] : []);
        if (!waiting.length) return false;
        await Promise.race(waiting);
      }
      return false;
    } finally {
      if (this.walkRequest === request) {
        this.walkPreparing = false;
        this.needsSelection = true;
      }
    }
  }

  releaseWalk() {
    this.walkRequest++;
    this.walkPreparing = false;
    this.pinned.clear();
    this.needsSelection = true;
  }

  update(camera: THREE.PerspectiveCamera, flight: {to: THREE.Vector3; target: THREE.Vector3} | null,
    subject?: string) {
    if (subject !== this.subject) {
      this.subject = subject;
      this.needsSelection = true;
    }
    const nightMode = this.night.value > 0.01;
    if (nightMode !== this.nightMode) {
      this.nightMode = nightMode;
      this.needsSelection = true;
    }
    // Select new details at the destination, but retain the visible
    // departure until arrival. The last projection can equal lastView.
    const actualEye = camera.position;
    if (this.wasFlying && !flight) this.needsSelection = true;
    this.wasFlying = !!flight;
    if (flight) {
      this.destination.projectionMatrix.copy(camera.projectionMatrix);
      this.destination.position.copy(flight.to);
      this.destination.lookAt(flight.target);
      camera = this.destination;
    }
    this.flightActive = !!flight;
    camera.updateMatrixWorld();
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if (this.needsSelection || !this.lastView.equals(this.matrix)) {
      this.lastView.copy(this.matrix);
      this.needsSelection = false;
      this.eye.copy(camera.position);
      camera.getWorldDirection(this.forward);
      this.frustum.setFromProjectionMatrix(this.matrix);
      for (const t of this.tiles) {
        t.distance = t.bounds.distanceToPoint(this.eye);
        if (this.wanted(t)) t.useStamp = ++this.useClock;
        if (!t.close && !t.pending) {
          if (t.retryTimer && !this.retained(t)) this.clearRetry(t);
          continue;
        }
        if (this.retained(t)) continue;
        if (t.pending) t.controller?.abort();
        if (t.close && (!flight || !this.retained(t,t.bounds.distanceToPoint(actualEye)))) this.evict(t);
      }
      this.pump();
    }
    const changed = this.dirty;
    this.dirty = false;
    return changed;
  }

  dispose() {
    this.closed = true;
    for (const tile of this.tiles) {
      tile.controller?.abort();
      this.clearRetry(tile);
    }
    for (const tile of this.tiles) if (tile.close) {
      tile.releasePlanting?.();
      for (const {far} of tile.meshes.values()) far.dispose();
    }
    this.tiles.length = 0;
  }
}
