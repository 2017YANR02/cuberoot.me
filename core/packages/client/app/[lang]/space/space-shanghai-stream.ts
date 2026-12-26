import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SpaceAssetProgress } from './space-blender';

const dir = '/assets/space/shanghai-stream/';
const digest = /^[0-9a-f]{64}$/;
type Model = { sha256: string; bytes: number; decoded: number; format: 'glb.gz' };
type District = { id: string; ids: string[]; site?: string; indoor: boolean };
type Part = Model & District;
export type ProceduralPart = District & { display?: (close:boolean)=>void; build: () => Promise<Map<string,THREE.BufferGeometry>> };
type Pack = { version: 1; source: string; base: Model; tiles: Part[] };

function valid(m: Model) {
  return m?.format === 'glb.gz' && digest.test(m.sha256) &&
    Number.isSafeInteger(m.bytes) && m.bytes > 0 && Number.isSafeInteger(m.decoded) && m.decoded > 0;
}

async function model(m: Model, signal: AbortSignal, notify?: (progress: SpaceAssetProgress) => void) {
  const response = await fetch(dir + m.sha256 + '.glb.gz', { signal });
  if (!response.ok || !response.body) throw Error('Shanghai package HTTP ' + response.status);
  const data = new Uint8Array(m.bytes);
  let loaded = 0, last = -1;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    data.set(value, loaded);
    loaded += value.length;
    const percent = Math.floor(loaded * 100 / data.length);
    if (percent !== last) notify?.({ phase: 'download', loaded, total: m.bytes });
    last = percent;
  }
  if (loaded !== m.bytes) throw Error('Incomplete Shanghai package');
  notify?.({ phase: 'prepare', loaded, total: m.bytes });
  if (globalThis.crypto?.subtle) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    if (Array.from(hash, b => b.toString(16).padStart(2,'0')).join('') !== m.sha256) throw Error('Shanghai package checksum mismatch');
  }
  signal.throwIfAborted();
  const bytes = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if (bytes.byteLength !== m.decoded) throw Error('Wrong Shanghai geometry size');
  signal.throwIfAborted();
  return new GLTFLoader().parseAsync(bytes, dir);
}

// A saved Blender edit immediately invalidates yesterday's packages. The
// regular full-GLB path remains available to the authoring verifier.
export async function streamedCity(signal: AbortSignal, progress?: (p: SpaceAssetProgress) => void) {
  if (typeof DecompressionStream === 'undefined') return;
  const options = { cache: 'no-store' as const, signal };
  const response = await fetch(dir + 'index.json', options);
  if (response.status === 404) return;
  if (!response.ok) throw Error('Shanghai stream index HTTP ' + response.status);
  const pack: Pack = await response.json();
  if (pack.version !== 1 || !digest.test(pack.source) || !valid(pack.base) || !Array.isArray(pack.tiles) ||
    !pack.tiles.every(t => valid(t) && t.id && t.ids?.length)) throw Error('Invalid Shanghai stream manifest');
  const original = await fetch('/assets/space/blender-v1/shanghai.json', options);
  if (!original.ok || (await original.json()).sha256 !== pack.source) return;
  const { scene } = await model(pack.base, signal, progress);
  return { scene, tiles: pack.tiles };
}

type Tile = {
  part: Part | ProceduralPart;
  controller?: AbortController;
  bounds: THREE.Box3;
  meshes: Map<string, { mesh: THREE.Mesh; far: THREE.BufferGeometry }>;
  close: boolean;
  distance: number;
  pending?: Promise<void>;
  retryAt: number;
};

// Position, material and application bindings stay on the base object. Only
// swap GPU geometry. This also keeps the clock, reflections and weather live.
export class ShanghaiStream {
  private readonly tiles: Tile[];
  private readonly frustum = new THREE.Frustum();
  private readonly matrix = new THREE.Matrix4();
  private readonly eye = new THREE.Vector3();
  private readonly destination = new THREE.PerspectiveCamera();
  private readonly pinned = new Set<string>();
  private readonly lastView = new THREE.Matrix4();
  private readonly forward = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  private dirty = false;
  private loading = 0;
  private closed = false;
  private needsSelection = true;

  constructor(parts: (Part | ProceduralPart)[], nodes: Map<string,THREE.Object3D>, private signal: AbortSignal,
    private redraw: () => void, private narrow: boolean) {
    const seen = new Set<string>();
    this.tiles = parts.map(part => {
      const meshes: Tile['meshes'] = new Map();
      const bounds = new THREE.Box3();
      for (const id of part.ids) {
        const mesh = nodes.get(id);
        if (!(mesh instanceof THREE.Mesh) || seen.has(id)) throw Error('Unbound Shanghai detail ' + id);
        seen.add(id);
        meshes.set(id, { mesh, far: mesh.geometry });
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      }
      return { part, meshes, bounds, close: false, distance: Infinity, retryAt: 0 };
    });
  }

  private load(tile: Tile) {
    if (tile.pending) return tile.pending;
    this.loading++;
    const controller = tile.controller = new AbortController();
    const abort = () => controller.abort();
    this.signal.addEventListener('abort', abort, {once:true});
    const request = 'build' in tile.part ? tile.part.build() : model(tile.part, controller.signal).then(({ scene }) => {
      const incoming = new Map<string,THREE.BufferGeometry>();
      scene.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        for (const m of Array.isArray(node.material) ? node.material : [node.material]) m.dispose();
        incoming.set(node.userData.spaceId, node.geometry);
      });
      return incoming;
    });
    tile.pending = request.then(incoming => {
      let installed = false;
      try {
        if (this.closed || this.signal.aborted || controller.signal.aborted || !this.wanted(tile)) return;
        if (incoming.size !== tile.meshes.size || Array.from(tile.meshes.keys()).some(k => !incoming.has(k)))
          throw Error('Incomplete building ' + tile.part.id);
        for (const [id, { mesh, far }] of tile.meshes) {
          const geometry = incoming.get(id)!;
          // Facade lighting assigns per-building constants after GLB import.
          for (const key of ['bundBuildingId', 'bundLightTop']) {
            const original = geometry.getAttribute('_'+key.toLowerCase());
            const attr = far.getAttribute(key);
            if (original) geometry.setAttribute(key,original);
            else if (attr) geometry.setAttribute(key,new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(attr.getX(0)),1));
          }
          mesh.geometry = geometry;
          far.dispose(); // release GPU buffers, retain CPU arrays for the return journey
        }
        if ('build' in tile.part) tile.part.display?.(true);
        installed = tile.close = this.dirty = true;
      } finally {
        if (!installed) for (const geometry of incoming.values()) geometry.dispose();
      }
    }).catch(error => {
      if (controller.signal.aborted) return;
      tile.retryAt = performance.now() + 15000;
      if (!this.signal.aborted) console.warn('Retaining Shanghai silhouette', tile.part.id, error);
    }).finally(() => {
      this.signal.removeEventListener('abort',abort);
      tile.controller = undefined;
      this.loading--;
      tile.pending = undefined;
      if (!this.closed && !this.signal.aborted) {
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
    // The three flower banks each hold tens of thousands of individual
    // flowers. Their colour remains in the turf once the petals are smaller
    // than a pixel. The high overview still resolves all three banks.
    if (key==='westBundMeadowBulbs' || key==='westBundMeadowSilver') return this.narrow ? 30 : 43;
    if (key?.startsWith('westBundMeadow')) return this.narrow ? 126 : 154;
    if (key?.startsWith('westBund') && /Road|AirLane|Cars|QuayBeds|Grove/.test(key))
      return this.narrow ? 125 : 165;
    return this.narrow ? 185 : 290;
  }

  private wanted(t: Tile) {
    if (this.wantsWalk(t)) return true;
    const range = this.detailRange(t);
    return t.distance <= range && (t.distance < 50 || this.frustum.intersectsBox(t.bounds));
  }

  private pump() {
    const now = performance.now();
    const candidates = this.tiles.filter(t => !t.pending && !t.close && t.retryAt <= now && this.wanted(t));
    const priority = (t:Tile) => {
      if (this.wantsWalk(t)) return -1000;
      if (t.part.indoor && t.distance < 1) return -500;
      const facing = t.bounds.getCenter(this.center).sub(this.eye).normalize().dot(this.forward);
      return t.distance + 120*(1-facing);
    };
    candidates.sort((a,b) => priority(a)-priority(b));
    for (const t of candidates) {
      if (this.loading >= ('build' in t.part ? 1 : this.narrow ? 2 : 3)) break;
      void this.load(t);
    }
  }

  // Never let a simplified tread, pane or chair determine a walkable surface.
  async prepareWalk(sites: Set<string>) {
    this.pinned.clear();
    for (const key of sites) this.pinned.add(key);
    const required = this.tiles.filter(t => this.wantsWalk(t));
    for (const t of required) t.retryAt = 0;
    while (!this.closed && !this.signal.aborted && required.every(t => this.wantsWalk(t))) {
      if (required.every(t => t.close)) return true;
      if (required.some(t => t.retryAt > performance.now())) return false;
      this.pump();
      const waiting = this.tiles.flatMap(t => t.pending ? [t.pending] : []);
      if (!waiting.length) return false;
      await Promise.race(waiting);
    }
    return false;
  }

  releaseWalk() { this.pinned.clear(); this.needsSelection = true; }

  update(camera: THREE.PerspectiveCamera, flight: {to: THREE.Vector3; target: THREE.Vector3} | null) {
    if (flight) {
      this.destination.projectionMatrix.copy(camera.projectionMatrix);
      this.destination.position.copy(flight.to);
      this.destination.lookAt(flight.target);
      camera = this.destination;
    }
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
        if ((!t.close&&!t.pending) || this.wantsWalk(t)) continue;
        const retention=this.detailRange(t)+(t.part.indoor?30:this.narrow?65:100);
        if (t.pending && t.distance>retention) t.controller?.abort();
        if (t.close && t.distance>retention) {
          for (const { mesh, far } of t.meshes.values()) {
            mesh.geometry.dispose();
            mesh.geometry = far;
          }
          if ('build' in t.part) t.part.display?.(false);
          t.close = false;
          this.dirty = true;
        }
      }
      this.pump();
    }
    const changed = this.dirty;
    this.dirty = false;
    return changed;
  }

  dispose() {
    this.closed = true;
    for (const tile of this.tiles) tile.controller?.abort();
    for (const tile of this.tiles) if (tile.close)
      for (const {far} of tile.meshes.values()) far.dispose();
    this.tiles.length = 0;
  }
}
