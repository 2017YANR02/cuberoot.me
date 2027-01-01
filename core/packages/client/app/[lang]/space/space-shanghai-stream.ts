import * as THREE from 'three';
import { prepareT5Pairs } from './space-shanghai-t5-prefilter';
import { replaceSurveyShells, type ShanghaiReplacement } from './space-shanghai-replacements';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SpaceAssetProgress } from './space-blender';
import { cityMapPath, citySourcePath, cityStreamPath as dir } from './space-shanghai-policy';
import { boundSurvey, verifiedSurvey } from './space-shanghai-survey';
import { withShanghaiTextures, type ShanghaiBasis } from './space-shanghai-textures';
import { ShanghaiBuffer, releaseShanghaiBuffer, trackShanghaiGeometry } from './space-shanghai-buffer';
import type { ShanghaiSightlines } from './space-shanghai-sightlines';
import type { ShanghaiFlightMeshes } from './space-shanghai-flight-meshes';
import limits from './space-shanghai-budgets.json';
import { forEachWalkMesh, siteKey } from './space-shanghai-walk-mesh';

// These separately streamed buildings share the skyline and waterline of
// the East Marina. Across the river the quay is still over 450 m away.
const eastMarinaFront = new Set(['huishanEsplanade', 'huishanInletCourt', 'huishanLandings', 'huishanCourtPaving', 'huishanBerths', 'huishanCourt',
  'hongkouAmberQuay', 'ruifengEastPodium', 'bundMarinaTwins', 'huishanEast']);
const westBankFront = /^(?:westBund|alibaba|westAvenue|westTunnel|westEdge|westFinish|westGrove|westOil|yanlordWest|oceanWest|mansionWest)/;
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
type Part = Model & District & { full: number; far: number };
export type ProceduralPart = District & { display?: (close:boolean)=>void; build: () => Promise<Map<string,THREE.BufferGeometry>> };
type Layer = { base: Model; meshoptBase?: Model; tiles: Part[]; replacements?: ShanghaiReplacement[] };
type TextureRecord = { sha256: string; bytes: number; format: 'png'|'jpg'|'webp' };
type TileBudget = { id:string; triangles:number; far:number; decoded:number; bytes:number; textures:number };
type Pack = Layer & {
  version: 1; source: string; textures?: TextureRecord[]; increment?: Layer;
  basis?: ShanghaiBasis;
  budgets?: {version:1; source:string; profiles:typeof limits; tiles:TileBudget[]};
  lineage?: {version:1; collisionSha256?:string; collisionBytes?:number; revision:string; sourceSha256:string; manifestSha256:string; blendSha256:string};
};

export function shanghaiProfile(narrow: boolean) {
  return narrow ? 'mobile' : typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 ? 'touch' : 'desktop';
}

// Explicit limits from the audited export can tighten, never relax, the
// built-in ceilings. The geometry-only replacements inherit the base maps.
function checkBudgets(pack: Pack) {
  const b = pack.budgets, link = pack.lineage;
  if (link && (link.version !== 1 || link.sourceSha256 !== pack.source ||
      ![link.revision, link.manifestSha256, link.blendSha256].every(v => typeof v === 'string' && digest.test(v))))
    throw Error('Unbound Shanghai version');
  if (!b) return;
  const rows = pack.tiles.concat(pack.increment?.tiles ?? []);
  if (b.version !== 1 || b.source !== pack.source || !Array.isArray(b.tiles) || b.tiles.length !== rows.length)
    throw Error('Invalid Shanghai district budgets');
  const budgets = new Map(b.tiles.map(item => [item.id,item]));
  const positive = (n:number) => Number.isSafeInteger(n) && n > 0;
  const textureBytes = (pack.textures ?? []).reduce((sum,t) => sum+t.bytes,0);
  const first = (pack.meshoptBase ?? pack.base).bytes + ((pack.increment?.meshoptBase ?? pack.increment?.base)?.bytes ?? 0) + textureBytes;
  for (const id of ['desktop','touch','mobile'] as const) {
    const p = b.profiles?.[id];
    if (!p || (Object.keys(limits[id]) as (keyof typeof p)[]).some(k => !positive(p[k])) ||
        textureBytes > Math.min(limits[id].textureBytes,p.textureBytes) || first > Math.min(limits[id].baseBytes,p.baseBytes))
      throw Error('Invalid Shanghai profile ' + id);
  }
  for (const row of rows) {
    const item = budgets.get(row.id);
    if (!item || ![item.triangles, item.far, item.decoded, item.bytes, row.full, row.far].every(positive) ||
        item.textures !== 0 || row.full > item.triangles || row.far > item.far || row.far > row.full ||
        row.bytes > item.bytes || row.decoded > Math.min(item.decoded,limits.mobile.loadingBytes))
      throw Error('Shanghai detail exceeds budget ' + row.id);
  }
}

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
  const compact=value.meshoptBase;
  if (compact != null && (!valid(compact) || compact.bytes >= value.base.bytes ||
      compact.decoded > value.base.decoded)) return false;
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
  const baseLayer: unknown = {base: pack.base, meshoptBase: pack.meshoptBase, tiles: pack.tiles};
  if (!validateLayer(baseLayer, seenTiles, seenMeshes))
    throw Error('Invalid Shanghai base layer');
  if (!valid(pack.base)) throw Error('Invalid Shanghai base layer');
  if (pack.increment !== undefined && pack.increment !== null && !validateLayer(pack.increment, seenTiles, seenMeshes))
    throw Error('Invalid Shanghai increment layer');
  if (pack.textures !== undefined && pack.textures !== null && (!Array.isArray(pack.textures) || pack.textures.some(texture => {
    if (!texture || typeof texture !== 'object') return true;
    const record = texture as {sha256?: unknown; bytes?: unknown; format?: unknown};
    const bytes = record.bytes;
    return typeof record.sha256 !== 'string' || !digest.test(record.sha256) ||
      typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes <= 0 || bytes > maxCompressedPackage ||
      !['png','jpg','webp'].includes(String(record.format));
  }))) throw Error('Invalid Shanghai stream textures');
  checkBudgets(value as Pack);
}

type ModelOptions = {
  notify?: (progress: SpaceAssetProgress) => void;
  loader?: GLTFLoader;
  pack?: Pack;
  renderer?: THREE.WebGLRenderer;
  cache?: DetailCache;
};
// Even a 503 can have an explicit cache lifetime. Retrying a failed digest
// must replace that entry, without re-fetching the base or healthy neighbours.
const failedTransfers = new Set<string>();
const failedTransferKey='cuberoot.space.shanghai.failed.v1';
const failedTransferLimit=128;
// Only failed content hashes survive a reload in this tab. A disabled or full
// session store must not prevent retries or affect other saved game state.
try {
  const saved=typeof window==='undefined' ? null : sessionStorage.getItem(failedTransferKey);
  if (saved && saved.length<=failedTransferLimit*65) {
    for (const key of saved.split('\n')) if (digest.test(key)) failedTransfers.add(key);
  }
} catch { /* Fall back to this page's Set. */ }
function syncFailedTransfers() {
  try {
    if (failedTransfers.size) sessionStorage.setItem(failedTransferKey,[...failedTransfers].join('\n'));
    else sessionStorage.removeItem(failedTransferKey);
  } catch { /* Private storage can be disabled. */ }
}
function rememberFailedTransfer(key:string) {
  if (failedTransfers.has(key)) return;
  if (failedTransfers.size >= failedTransferLimit) failedTransfers.delete(failedTransfers.values().next().value!);
  failedTransfers.add(key);
  syncFailedTransfers();
}
function forgetFailedTransfer(key:string) {
  if (failedTransfers.delete(key)) syncFailedTransfers();
}
async function model(m: Model, signal: AbortSignal, {notify,loader=new GLTFLoader(),pack,renderer,cache}:ModelOptions={}) {
  const prior = cache?.get(m.sha256);
  const response = prior ? new Response(prior) : await fetch(dir + m.sha256 + '.glb.gz', {
    signal, cache: failedTransfers.has(m.sha256) ? 'reload' : 'force-cache',
  });
  if (!response.ok || !response.body) {
    if (!signal.aborted && !prior) rememberFailedTransfer(m.sha256);
    throw Error('Shanghai package HTTP ' + response.status);
  }
  // Inflate while the bytes arrive. The base city is hundreds of MB when
  // decoded, so write directly to the GLB buffer instead of joining chunks
  // in a second Response. Keep compressed bytes only for the integrity check.
  const bytes = new ShanghaiBuffer(m.decoded);
  const data = !prior && globalThis.crypto?.subtle ? new Uint8Array(m.bytes) : undefined;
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
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let received = false;
  try {
    reader = response.body.pipeThrough(progress, {signal}).pipeThrough(new DecompressionStream('gzip')).getReader();
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      bytes.write(value);
      // ShanghaiBuffer.write copies synchronously. Retire private inflate
      // chunks immediately so a burst of detail loads does not keep a
      // second decoded copy alive until the next major collection.
      if (value.byteOffset === 0 && value.byteLength === value.buffer.byteLength)
        releaseShanghaiBuffer(value.buffer);
    }
    signal.throwIfAborted();
    if (data) {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      if (!cache) releaseShanghaiBuffer(data.buffer);
      if (Array.from(hash, b => b.toString(16).padStart(2,'0')).join('') !== m.sha256) throw Error('Shanghai package checksum mismatch');
    }
    signal.throwIfAborted();
    received = true;
    if (!prior) forgetFailedTransfer(m.sha256);
    const parse = () => bytes.parse(loader, dir);
    const parsed=await (pack ? withShanghaiTextures(loader, renderer, signal, pack, parse) : parse());
    if (pack) {
      const buffers=new Set<ArrayBuffer>();
      parsed.scene.traverse(o=>{if (o instanceof THREE.Mesh) trackShanghaiGeometry(buffers,o.geometry);});
      if (signal.aborted) {
        buffers.forEach(releaseShanghaiBuffer);
        signal.throwIfAborted();
      }
      signal.addEventListener('abort',()=>buffers.forEach(releaseShanghaiBuffer),{once:true});
    }
    // The caller owns a complete parse until the tile passes mesh validation.
    // A cache hit is borrowed and must never be released by this request.
    return {scene:parsed.scene, bytes, compressed:cache ? data : undefined, key:m.sha256};
  } catch (error) {
    if (!received && !prior && !signal.aborted) rememberFailedTransfer(m.sha256);
    // A rejected transport can take time to finish cancelling. The GLB and
    // checksum copy are private to this request and can be dropped now.
    void reader?.cancel().catch(()=>{});
    bytes.discard();
    if (data) releaseShanghaiBuffer(data.buffer);
    throw error;
  }
}

// The HTTP cache can be disabled by a development server. Keep only
// checksum-verified compressed bytes, never another copy of the city base.
class DetailCache {
  private rows = new Map<string,Uint8Array<ArrayBuffer>>();
  private size = 0;
  constructor(private cap:number) {}
  get(key:string) {
    const data = this.rows.get(key);
    if (data) {
      this.rows.delete(key);
      this.rows.set(key,data);
    }
    return data;
  }
  add(key:string, data:Uint8Array<ArrayBuffer>) {
    if (data.byteLength > this.cap || this.rows.has(key)) return false;
    this.size += data.byteLength;
    for (const [id,value] of this.rows) {
      if (this.size <= this.cap) break;
      this.size -= value.byteLength;
      this.rows.delete(id);
      releaseShanghaiBuffer(value.buffer);
    }
    this.rows.set(key,data);
    return true;
  }
  clear() { this.rows.forEach(value=>releaseShanghaiBuffer(value.buffer)); this.rows.clear(); this.size = 0; }
}

// An additive export contains the same city origin and only new sites.
// Validate everything before attaching it. The main city is still usable
// when the optional layer is absent or a cached download is incomplete.
type ReadyPack = NonNullable<Awaited<ReturnType<typeof shanghaiMetadata>>>;

// Both the city and the optional riverfront retain a checked plain version.
// Prefer one transfer per layer and only retry this layer on decoder failure.
async function preferredBase(layer: Layer, pack: ReadyPack, signal: AbortSignal, options: ModelOptions = {}) {
  const compact = layer.meshoptBase;
  if (compact && pack.decoder) {
    try {
      const decoder = await pack.decoder;
      signal.throwIfAborted();
      if (decoder) {
        const loader = new GLTFLoader().setMeshoptDecoder(decoder);
        return await model(compact, signal, {...options,loader});
      }
    } catch (error) {
      signal.throwIfAborted();
      console.warn('Falling back to the original Shanghai layer', error);
    }
  }
  signal.throwIfAborted();
  const fallbackBudget = Math.min(limits.desktop.loadingBytes, maxCompressedPackage);
  if (pack.budgets && layer.base.bytes > fallbackBudget) return;
  return model(layer.base, signal, options);
}

async function withIncrement(scene: THREE.Group, pack: ReadyPack, signal: AbortSignal) {
  const version = {source: pack.source, revision:pack.lineage?.revision ?? pack.source, profiles:pack.budgets?.profiles};
  const extra = pack.increment;
  if (extra) {
    let addition: THREE.Group | undefined;
    try {
      if (!valid(extra.base) || !Array.isArray(extra.tiles)) throw Error('Invalid increment');
      const loaded = await preferredBase(extra, pack, signal);
      if (!loaded) throw Error('Increment exceeds recovery budget');
      addition = loaded.scene;
      signal.throwIfAborted();
      const city = scene.children.find(o => o.userData.spaceId === 'root');
      const origin = addition.children[0];
      if (!city || !origin || addition.children.length !== 1 || origin.userData.spaceId !== 'root' ||
          !origin.children.length || !closeMatrix(origin.matrix,city.matrix)) throw Error('Wrong city origin');
      const added = new Map<string, THREE.Object3D>();
      const claims = new Set<string>();
      const section = origin.userData.spaceSurveyBase === pack.source;
      if (section !== !!extra.replacements) throw Error('Wrong Shanghai survey base');
      for (const site of origin.children) {
        const {spacePudongSite,spaceBundSite,spaceId,spaceFootprints}=site.userData;
        const key=spacePudongSite ?? spaceBundSite;
        const districts=section && spaceBundSite ? ['bund','xuhui'] : ['pudong'];
        if (!key || !districts.some(d=>spaceId==='authored/'+d+'/'+key) ||
            (!section && (!spacePudongSite || spaceFootprints))) throw Error('Unexpected site');
        for (const id of (spaceFootprints || '').split(',').filter(Boolean)) {
          if (claims.has(id)) throw Error('Duplicate city lot '+id);
          claims.add(id);
        }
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
      if (extra.replacements) replaceSurveyShells(city,extra.replacements,claims);
      city.add(...origin.children.slice());
      return { scene, tiles: pack.tiles.concat(extra.tiles), ...version };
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
  return { scene, tiles: pack.tiles, ...version };
}

function closeMatrix(a: THREE.Matrix4, b: THREE.Matrix4, epsilon = 1e-6) {
  return a.elements.every((value, i) => Math.abs(value - b.elements[i]) <= epsilon);
}

// A saved Blender edit immediately invalidates yesterday's packages. The
// regular full-GLB path remains available to the authoring verifier.
export async function shanghaiMetadata(signal: AbortSignal) {
  if (typeof DecompressionStream === 'undefined' || typeof TransformStream === 'undefined') return;
  signal.throwIfAborted();
  // Decoder setup is independent of the map. Keep geometry behind the binding check.
  const decoder = typeof WebAssembly === 'undefined' ? undefined :
    import('three/addons/libs/meshopt_decoder.module.js').then(async ({ MeshoptDecoder }) => {
      if (!MeshoptDecoder.supported) return;
      await MeshoptDecoder.ready;
      return MeshoptDecoder;
    }).catch(() => undefined);
  const options = { cache: 'no-store' as const, signal };
  const [response, original] = await Promise.all([
    fetch(dir + 'index.json', options),
    fetch(citySourcePath, options),
  ]);
  if (response.status === 404) return;
  if (!response.ok) throw Error('Shanghai stream index HTTP ' + response.status);
  const pack: unknown = await response.json();
  validatePack(pack);
  // A deployment without the audited release can still open its bundled city.
  if (process.env.NODE_ENV === 'production' && (!pack.lineage || !pack.budgets || !globalThis.crypto?.subtle)) return;
  if (!original.ok || (await original.json()).sha256 !== pack.source) return;
  signal.throwIfAborted();
  return {...pack, decoder};
}

export async function streamedCity(signal: AbortSignal, progress?: (p: SpaceAssetProgress) => void,
  renderer?: THREE.WebGLRenderer, metadata?: Awaited<ReturnType<typeof shanghaiMetadata>>) {
  const pack = metadata ?? await shanghaiMetadata(signal);
  if (!pack || !boundSurvey(pack.lineage)) return;
  signal.throwIfAborted();
  if (!metadata) {
    const response = await fetch(cityMapPath, {signal, cache:'no-cache'});
    if (!(await verifiedSurvey(response, signal, pack.lineage)).matched) return;
  }
  signal.throwIfAborted();
  const base = await preferredBase(pack, pack, signal, {notify:progress,pack,renderer});
  if (base) return withIncrement(base.scene, pack, signal);
}

type Tile = {
  part: Part | ProceduralPart;
  controller?: AbortController;
  bounds: THREE.Box3;
  meshes: Map<string, { mesh: THREE.Mesh; far: THREE.BufferGeometry }>;
  close: boolean;
  occluded: boolean;
  distance: number;
  // Monotonic camera-use stamp for resident detail eviction. A tile is
  // touched only when selection changes, so a long frame loop cannot starve
  // the other visible tiles from the LRU order.
  useStamp: number;
  pending?: Promise<void>;
  heldAt?: THREE.Vector3;
  retryAt: number;
  retryTimer?: ReturnType<typeof setTimeout>;
  releasePlanting?: () => void;
};

const mib = 1024 * 1024;

// The Blender layer and the worker both retain one group per site. Defer
// the foliage modules until that site's full geometry is requested.
function plantingFor(site?: string) {
  if (site === 'bankAH03') return import('./space-shanghai-nijiabang-finish').then(m => m.finishNijiabang);
  if (site === 'bankE02') return import('./space-shanghai-expo26').then(m => m.finishWoodBridge);
  if (site === 'eastBankCanopy') return import('./space-shanghai-canopy-finish').then(m => m.finishCanopy);
  if (site === 'mapQuayside') return import('./space-shanghai-map-garden-finish').then(m => m.finishGarden);
}

// The separate Zhapu cornice strips are at most 0.136 m wide. The distant
// proxy can join two courses into a bright triangle. Reject only wide,
// tall joins, never a long, narrow lamp following the grade of the bridge.
function trimZhapuLensProxy(g: THREE.BufferGeometry) {
  const index = g.index, position = g.getAttribute('position');
  if (!index || !position || g.groups.length || g.drawRange.start || g.drawRange.count !== Infinity) return;
  const face = new THREE.Triangle();
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
    face.setFromAttributeAndIndices(position, a, b, c);
    const { a: p, b: q, c: r } = face;
    const height = Math.max(p.y, q.y, r.y) - Math.min(p.y, q.y, r.y);
    const longest = Math.max(p.distanceTo(q), q.distanceTo(r), r.distanceTo(p));
    if (height > .5 && 2 * face.getArea() > .32 * longest) continue;
    kept.push(a, b, c);
  }
  // Index accessors can be shared by other meshes in the city buffer.
  if (kept.length < index.count) g.setIndex(kept);
}

// Position, material and application bindings stay on the base object. Only
// swap GPU geometry. This also keeps the clock, reflections and weather live.
export class ShanghaiStream {
  private readonly cache: DetailCache;
  private readonly tiles: Tile[];
  private readonly frustum = new THREE.Frustum();
  private readonly matrix = new THREE.Matrix4();
  private readonly eye = new THREE.Vector3();
  private readonly destination = new THREE.PerspectiveCamera();
  private readonly pinned = new Set<string>();
  private readonly baseWalkSites = new Set<string>();
  private subject?: string;
  private crystalCrownRange = 0;
  private readonly lastView = new THREE.Matrix4();
  private readonly forward = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  // A new facade changes the main view immediately. Its shadow only needs
  // repainting if either LOD intersects the light's last shadow volume.
  private readonly shadowChanges = new Set<THREE.Box3>();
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
  private drone?: ShanghaiFlightMeshes;
  private droneEye?: THREE.Vector3;
  private useClock = 0;
  private nightMode = false;
  private readonly failed=new Set<Tile>();
  geometryRevision=0;

  constructor(parts: (Part | ProceduralPart)[], nodes: Map<string,THREE.Object3D>, private signal: AbortSignal,
    private redraw: () => void, private narrow: boolean, private night: {value:number} = {value:0},
    profiles = limits, private sightlines?: ShanghaiSightlines) {
    const seen = new Set<string>();
    const id = shanghaiProfile(narrow);
    const profile = profiles[id], local = limits[id];
    this.maxLoadingBytes = Math.min(profile.loadingBytes,local.loadingBytes);
    this.maxResidentBytes = Math.min(profile.residentBytes,local.residentBytes);
    this.walkPinBudget = Math.min(profile.pinBytes,local.pinBytes);
    this.cache = new DetailCache((id === 'desktop' ? 72 : id === 'touch' ? 48 : 32) * mib);
    this.tiles = parts.map(part => {
      const meshes: Tile['meshes'] = new Map();
      const bounds = new THREE.Box3();
      for (const id of part.ids) {
        const mesh = nodes.get(id);
        if (!(mesh instanceof THREE.Mesh) || seen.has(id)) throw Error('Unbound Shanghai detail ' + id);
        seen.add(id);
        if (part.site === 'bundZhapuBridge' && 'far' in part && Array.isArray(mesh.userData.spaceDetailBounds) &&
            /\/Zhapu Road Bridge cove lens [1-8]$/.test(id)) trimZhapuLensProxy(mesh.geometry);
        meshes.set(id, { mesh, far: mesh.geometry });
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const box = mesh.userData.spaceDetailBounds;
        if (Array.isArray(box) && box.length===6 && box.every(Number.isFinite)) {
          mesh.geometry.boundingBox.expandByPoint(new THREE.Vector3().fromArray(box));
          mesh.geometry.boundingBox.expandByPoint(new THREE.Vector3().fromArray(box,3));
        }
        bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      }
      return { part, meshes, bounds, close: false, occluded:false, distance: Infinity, useStamp: 0, retryAt: 0 };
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
    this.failed.delete(tile);
    if (tile.retryTimer !== undefined) {
      clearTimeout(tile.retryTimer);
      tile.retryTimer = undefined;
    }
    tile.retryAt = 0;
  }

  // Close GLBs own their decoded arrays. A tile can contain many meshes
  // sharing one BIN, so detach only after the entire tile has gone away.
  // Procedural builds may retain borrowed views and are never detached here.
  private retireDetail(tile: Tile) {
    const owned = 'build' in tile.part ? undefined : new Set<ArrayBuffer>();
    for (const {mesh, far} of tile.meshes.values()) {
      if (mesh.geometry === far) continue;
      if (owned) trackShanghaiGeometry(owned, mesh.geometry);
      mesh.geometry.dispose();
      mesh.geometry = far;
    }
    owned?.forEach(releaseShanghaiBuffer);
  }

  // Keep rendering and colliding with the same LOD when the next one
  // would trap the drone. Discard the decoded candidate as usual. Retry
  // after half a metre of movement or immediately when leaving flight.
  private held(tile:Tile) {
    return !!(tile.heldAt && this.droneEye && tile.heldAt.distanceToSquared(this.droneEye)<.25);
  }

  private canSwap(tile:Tile,incoming?:Map<string,THREE.BufferGeometry>) {
    if (this.drone && this.droneEye && !this.walkPreparing && !this.wantsWalk(tile)) {
      if (this.held(tile)) return false;
      if (!this.drone.canSwap(this.droneEye,tile.bounds,tile.meshes,incoming)) {
        tile.heldAt=this.droneEye.clone();
        return false;
      }
    }
    tile.heldAt=undefined;
    return true;
  }

  private evict(tile: Tile) {
    if (!tile.close || tile.pending || !this.canSwap(tile)) return false;
    tile.releasePlanting?.();
    tile.releasePlanting = undefined;
    this.retireDetail(tile);
    if ('build' in tile.part) tile.part.display?.(false);
    tile.close = false;
    this.geometryRevision++;
    this.shadowChanges.add(tile.bounds);
    return true;
  }

  private trimResident(reserve=0, urgent?:Tile) {
    if (this.flightActive && !this.walkPreparing) return;
    const available=this.maxResidentBytes-reserve;
    let resident = this.residentDecodedBytes();
    if (resident <= available) return;
    const candidates = this.tiles.filter(tile => tile.close && !tile.pending && !this.wantsWalk(tile) &&
      (!urgent || this.wantsWalk(urgent) || !this.wanted(tile) ||
        (this.priority(tile)>this.priority(urgent)+45 && tile.distance>50)));
    // Prefer details outside the current request window, then use the oldest
    // camera touch and finally distance to make ties deterministic.
    candidates.sort((a, b) => {
      const wanted = Number(this.wanted(a)) - Number(this.wanted(b));
      return wanted || a.useStamp - b.useStamp || b.distance - a.distance;
    });
    for (const tile of candidates) {
      if (resident <= available) break;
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
    const request = Promise.resolve().then(async () => {
      controller.signal.throwIfAborted();
      if ('build' in tile.part) return {incoming:await tile.part.build()};
      const detail = await model(tile.part, controller.signal, {cache:this.cache});
      return {incoming:new Map<string,THREE.BufferGeometry>(), detail};
    });
    const planting = plantingFor(tile.part.site)?.catch(error => {
      if (!controller.signal.aborted) console.warn('Keeping original planting', tile.part.site, error);
    });
    tile.pending = request.then(async ({incoming, detail}) => {
      let installed = false, deferred = false;
      let cancelPlanting: (() => void) | undefined;
      const previous = new Map<string,THREE.BufferGeometry>();
      try {
        if (detail) {
          let duplicate = false;
          detail.scene.traverse(node => {
            if (!(node instanceof THREE.Mesh)) return;
            for (const m of Array.isArray(node.material) ? node.material : [node.material]) m.dispose();
            if (incoming.has(node.userData.spaceId)) duplicate = true;
            incoming.set(node.userData.spaceId, node.geometry);
          });
          if (duplicate) throw Error('Duplicate Shanghai replacement mesh');
        }
        if (generation !== this.contextGeneration || this.suspended || controller.signal.aborted) return;
        // A late optional module must not keep an abandoned parse alive.
        const finish = planting && await Promise.race([planting, new Promise<undefined>(resolve => {
          cancelPlanting = () => resolve(undefined);
          controller.signal.addEventListener('abort', cancelPlanting, {once:true});
        })]);
        // The job was already selected in view. A small camera turn or
        // crossing the entry distance should not throw its result away.
        if (generation !== this.contextGeneration || this.suspended || this.closed || this.signal.aborted ||
            controller.signal.aborted || !this.retained(tile)) return;
        if (incoming.size !== tile.meshes.size || Array.from(tile.meshes.keys()).some(k => !incoming.has(k)))
          throw Error('Incomplete building ' + tile.part.id);
        // Validate every replacement before mutating a mesh. A malformed
        // primitive must leave the original far geometry usable.
        let triangles=0, bytes=0;
        for (const [id, { mesh, far }] of tile.meshes) {
          const geometry = incoming.get(id)!;
          if (!geometry.getAttribute('position')) throw Error('Missing position in ' + tile.part.id + '/' + id);
          triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;
          bytes+=this.geometryBytes(geometry);
          previous.set(id,mesh.geometry);
          // Facade lighting assigns per-building constants after GLB import.
          for (const key of ['bundBuildingId', 'bundLightTop']) {
            const original = geometry.getAttribute('_'+key.toLowerCase());
            const attr = far.getAttribute(key);
            if (original) geometry.setAttribute(key,original);
            else if (attr) geometry.setAttribute(key,new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(attr.getX(0)),1));
          }
        }
        if ('full' in tile.part && (!Number.isInteger(triangles) || triangles>tile.part.full || bytes>tile.part.decoded))
          throw Error('Unexpected Shanghai mesh size '+tile.part.id);
        if (!this.canSwap(tile,incoming)) {
          deferred=true; // the verified compressed bytes remain eligible for the bounded LRU
          return;
        }
        if (tile.part.site==='bankE10') prepareT5Pairs(tile.meshes,incoming);
        for (const [id, { mesh }] of tile.meshes) mesh.geometry = incoming.get(id)!;
        for (const [id, { far }] of tile.meshes) {
          if (far !== incoming.get(id)) far.dispose();
        }
        if (controller.signal.aborted) return;
        installed = tile.close = true;
        this.shadowChanges.add(tile.bounds);
        this.geometryRevision++;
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
      } finally {
        if (cancelPlanting) controller.signal.removeEventListener('abort', cancelPlanting);
        if (!installed) {
          // Restore all bindings before releasing any shared BIN. A malformed
          // tile can contain meshes that never made it into the ID map.
          for (const [id, old] of previous) {
            const mesh = tile.meshes.get(id)?.mesh;
            if (mesh && mesh.geometry === incoming.get(id) && mesh.geometry !== old) mesh.geometry = old;
          }
          const rejected = new Set(incoming.values());
          detail?.scene.traverse(o => { if (o instanceof THREE.Mesh) rejected.add(o.geometry); });
          // Only detach the BIN allocated for this request. Procedural builds
          // and attributes supplied by a different model can be borrowed.
          for (const geometry of rejected) geometry.dispose();
          detail?.bytes.discard();
        }
        if (detail?.compressed && ((!installed && !deferred) || this.closed || this.signal.aborted ||
            !this.cache.add(detail.key, detail.compressed))) {
          releaseShanghaiBuffer(detail.compressed.buffer);
        }
      }
    }).catch(error => {
      if (controller.signal.aborted) return;
      const delay = 15000;
      this.failed.add(tile);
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
    // The three flower banks each hold tens of thousands of individual
    // flowers. Their colour remains in the turf once the petals are smaller
    // than a pixel. The high overview still resolves all three banks.
    if (key==='westBundMeadowBulbs' || key==='westBundMeadowSilver') return this.narrow ? 30 : 43;
    if (key?.startsWith('westBundMeadow')) return this.narrow ? 126 : 154;
    if (key?.startsWith('westBund') && /Road|AirLane|Cars|QuayBeds|Grove/.test(key))
      return this.narrow ? 125 : 165;
    // Restrict flowers and street furniture before extending the facade
    // range. The original campus towers have stable ids but no site field.
    if (this.eye.x > -4520 && this.eye.x < -3200 && this.eye.z > 9000 && this.eye.z < 10500 &&
        this.eye.y < 360 && ((key && westBankFront.test(key)) || t.part.id.startsWith('authored/alibaba-xuhui-')))
      return this.narrow ? 430 : 620;
    // Night materials add a light-uniform pass per visible batch. Keep the
    // nearby 220 m ring detailed, while leaving the horizon in its compact
    // silhouette. Indoor sites stay pinned by the walk controller above.
    const range = this.night.value > 0.01 ? (this.narrow ? 150 : 220) : (this.narrow ? 185 : 290);
    return key === 'bankE12' ? Math.max(range, this.crystalCrownRange) : range;
  }

  private wanted(t: Tile) {
    if (this.wantsWalk(t)) return true;
    const range = this.detailRange(t);
    return !t.occluded && t.distance <= range && (t.distance < 50 || this.frustum.intersectsBox(t.bounds));
  }

  private retained(t: Tile, distance = t.distance) {
    const margin = t.part.indoor ? 30 : this.narrow ? 65 : 100;
    return this.wantsWalk(t) || distance <= this.detailRange(t) + margin;
  }

  // Query the actual eye, not the last streaming selection. Bounds already
  // include the full-detail envelope, even while a tile is still loading.
  orbitClearance(eye:THREE.Vector3, surveyed = 0) {
    if (!this.sightlines || !this.tiles.length) return 0;
    // A checked camera sphere also covers the air above a low roof whose
    // plan contains the eye. New detail tiles still restrict that sphere.
    let clear=Math.max(surveyed,this.sightlines.planClearance(eye,32));
    for (const {bounds} of this.tiles) {
      if (clear<=8) break;
      if (bounds.max.y+clear>=eye.y) clear=Math.min(clear,bounds.distanceToPoint(eye));
    }
    return clear;
  }

  get detailErrors() {
    let count=0;
    for (const t of this.failed) if (!t.close && this.wanted(t)) count++;
    return count;
  }

  retryDetails() {
    if (this.closed || this.suspended || this.signal.aborted) return;
    for (const t of this.failed) if (!t.pending) this.clearRetry(t);
    this.needsSelection=true;
    this.pump();
    this.redraw();
  }

  private priority(t:Tile) {
    if (this.wantsWalk(t)) return -1000;
    if (this.subject && t.part.site===this.subject) return -750;
    if (t.part.indoor && t.distance<1) return -500;
    const facing=t.bounds.getCenter(this.center).sub(this.eye).normalize().dot(this.forward);
    // Keep the 50 m reserve around the player, but don't let unseen detail
    // behind the camera displace a visible doorway or the next street.
    const behind=t.distance<50 && !this.frustum.intersectsBox(t.bounds);
    return t.distance+120*(1-facing)+(behind?180:0);
  }

  private pump() {
    if (this.closed || this.suspended || this.signal.aborted) return;
    this.trimResident();
    const now = performance.now();
    const candidates = this.tiles.filter(t => !t.pending && !t.close && t.retryAt <= now &&
      this.wanted(t) && (!this.held(t) || this.wantsWalk(t)));
    candidates.sort((a,b) => this.priority(a)-this.priority(b));
    let resident = this.residentDecodedBytes();
    for (const t of candidates) {
      if (this.loading >= ('build' in t.part ? 1 : this.narrow ? 2 : 3)) break;
      const decodedBytes = this.tileDecodedBytes(t);
      if (this.walkPreparing && !this.wantsWalk(t) &&
          resident + this.loadingBytes + decodedBytes > this.walkPinBudget) continue;
      if (decodedBytes && this.loading && this.loadingBytes + decodedBytes > this.maxLoadingBytes) continue;
      if (resident+this.loadingBytes+decodedBytes>this.maxResidentBytes && decodedBytes<=this.maxResidentBytes) {
        this.trimResident(this.loadingBytes+decodedBytes,t);
        resident=this.residentDecodedBytes();
      }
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
    subject?: string, shadowVolume?: THREE.Frustum, drone?: ShanghaiFlightMeshes) {
    if (drone!==this.drone) this.needsSelection=true;
    this.drone=drone;
    this.droneEye=drone ? camera.position : undefined;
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
      // T2's ~5 m crowns share one detail tile. Restore the original cards
      // above ~3.5% of frame height, using the nearest tile distance.
      // Ease in below 36 degrees of vertical FOV, keeping the normal
      // rings and the existing load/retention gap on both device profiles.
      const focal = camera.projectionMatrix.elements[5];
      this.crystalCrownRange = Math.min(620, 2.5 * focal / 0.035) * THREE.MathUtils.smoothstep(focal, 3.1, 4);
      camera.getWorldDirection(this.forward);
      this.frustum.setFromProjectionMatrix(this.matrix);
      this.sightlines?.prepare(this.eye);
      for (const t of this.tiles) {
        t.distance = t.bounds.distanceToPoint(this.eye);
        t.occluded=!!this.sightlines && t.distance>85 && t.distance<=this.detailRange(t) &&
          !(this.subject && this.subject===t.part.site) && !this.wantsWalk(t) &&
          this.frustum.intersectsBox(t.bounds) && this.sightlines.occluded(t.bounds);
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
    if (!this.shadowChanges.size) return false;
    let redrawShadow = !shadowVolume;
    if (shadowVolume) for (const bounds of this.shadowChanges) {
      if (shadowVolume.intersectsBox(bounds)) { redrawShadow = true; break; }
    }
    this.shadowChanges.clear();
    return redrawShadow;
  }

  dispose() {
    this.closed = true;
    this.shadowChanges.clear();
    this.cache.clear();
    this.failed.clear();
    for (const tile of this.tiles) {
      tile.controller?.abort();
      this.clearRetry(tile);
    }
    for (const tile of this.tiles) if (tile.close) {
      tile.releasePlanting?.();
      this.retireDetail(tile);
      for (const {far} of tile.meshes.values()) far.dispose();
    }
    this.tiles.length = 0;
  }
}
