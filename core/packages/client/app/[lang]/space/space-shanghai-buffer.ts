import { BufferAttribute, Vector3, type BufferGeometry, type InterleavedBufferAttribute, type Matrix4 } from 'three';

// Both distant facades and river reflections bake world coordinates at startup.
// Keep the caller's precision (Float64 for the river's area test) and write
// straight into its buffer. Only tightly packed affine GLB positions qualify.
export function writeWorldPositions(position: BufferAttribute | InterleavedBufferAttribute, matrix: Matrix4,
  target: Float32Array | Float64Array, offset = 0) {
  const e = matrix.elements;
  if (!(position instanceof BufferAttribute) || position.itemSize !== 3 || position.normalized ||
      !(position.array instanceof Float32Array) || e[3] !== 0 || e[7] !== 0 || e[11] !== 0 || e[15] !== 1) {
    const v = new Vector3();
    for (let i = 0; i < position.count; i++)
      v.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(target, offset + i * 3);
    return;
  }
  const p = position.array;
  const tx = e[12], ty = e[13], tz = e[14];
  if (e[0] === 1 && e[5] === 1 && e[10] === 1 && e[1] === 0 && e[2] === 0 &&
      e[4] === 0 && e[6] === 0 && e[8] === 0 && e[9] === 0) {
    for (let i = 0; i < p.length; i += 3) {
      target[offset++] = p[i] + tx;
      target[offset++] = p[i + 1] + ty;
      target[offset++] = p[i + 2] + tz;
    }
    return;
  }
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    target[offset++] = e[0] * x + e[4] * y + e[8] * z + tx;
    target[offset++] = e[1] * x + e[5] * y + e[9] * z + ty;
    target[offset++] = e[2] * x + e[6] * y + e[10] * z + tz;
  }
}

// Three.dispose() relinquishes GL resources but the JS backing stores can
// survive a reload until the browser collects the previous document. Only
// detach arrays created for this instance, after their last CPU consumer.
export function releaseShanghaiBuffer(buffer:ArrayBufferLike) {
  if (!(buffer instanceof ArrayBuffer) || !buffer.byteLength) return;
  const value=buffer as ArrayBuffer & {transfer?:(length:number)=>ArrayBuffer};
  if (!value.transfer) return;
  try { value.transfer(0); } catch { /* Engine-owned buffers stay GC-managed. */ }
}

// Render-only batches are rebuilt together with the renderer on context loss.
// They have fixed bounding volumes and change LOD through drawRange only.
// Never apply this to the source geometry used for raycasts, photographs or
// streamed LOD swaps, nor to subarrays shared with other draws.
export function releaseProxyAfterUpload(g: BufferGeometry) {
  if (!g.boundingSphere) throw Error('A render-only batch needs precomputed bounds');
  for (const attribute of [g.index, ...Object.values(g.attributes)]) {
    if (!(attribute instanceof BufferAttribute)) continue;
    const array = attribute.array;
    if (array.byteLength < 8192 || array.buffer.byteLength !== array.byteLength) continue;
    attribute.onUpload(() => releaseShanghaiBuffer(array.buffer));
  }
}

export function trackShanghaiGeometry(buffers:Set<ArrayBuffer>,g:BufferGeometry) {
  const collect=(a:ArrayBufferLike)=>{
    if (a instanceof ArrayBuffer && a.byteLength>=8192) buffers.add(a);
  };
  if (g.index) collect(g.index.array.buffer);
  for (const attribute of Object.values(g.attributes)) collect(attribute.array.buffer);
}
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const components:Record<number,Float32ArrayConstructor | Uint16ArrayConstructor | Uint32ArrayConstructor | Int16ArrayConstructor | Int8ArrayConstructor | Uint8ArrayConstructor> = {
  5120:Int8Array, 5121:Uint8Array, 5122:Int16Array, 5123:Uint16Array, 5125:Uint32Array, 5126:Float32Array,
};
const sizes:Record<string,number> = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 };

// The base alone contains >600 MB of binary data. GLTFLoader's standard
// binary path slices a second BIN chunk and slices that again per attribute.
// Split at the stream boundary instead. Meshopt, interleaved/sparse accessors,
// node transforms, texture decoding and animation still go through GLTFLoader.
export class ShanghaiBuffer {
  private preamble = new Uint8Array(20);
  private binary?:Uint8Array<ArrayBuffer>;
  private offset = 0;
  // Small details arrive by the hundred. Share their single BIN just like
  // the base. The streamer retains each tile until all of its meshes retire.
  constructor(private readonly length:number) {
    if (length <= 28) throw Error('Missing Shanghai geometry');
  }

  // Only the request can discard an incomplete or rejected GLB. Once it is
  // installed, individual accessors may still share this BIN across meshes.
  discard() {
    releaseShanghaiBuffer(this.preamble.buffer);
    if (this.binary) releaseShanghaiBuffer(this.binary.buffer);
    this.preamble = new Uint8Array();
    this.binary = undefined;
  }

  write(chunk:Uint8Array) {
    if (this.offset+chunk.byteLength>this.length) throw Error('Oversized Shanghai geometry');
    for (let start=0;start<chunk.length;) {
      const offset=this.offset;
      const meta=offset<this.preamble.length;
      const dest=meta?this.preamble:this.binary!;
      const i=meta?offset:offset-this.preamble.length;
      const size=Math.min(dest.length-i,chunk.length-start);
      dest.set(chunk.subarray(start,start+size),i);
      start+=size;
      this.offset+=size;
      if (!meta || this.offset!==this.preamble.length) continue;
      const header=new DataView(this.preamble.buffer);
      if (this.offset===20) {
        const end=header.getUint32(12,true)+28;
        if (header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2 ||
            header.getUint32(8,true)!==this.length || header.getUint32(16,true)!==0x4e4f534a ||
            end%4 || end>=this.length || end>64*1024*1024) throw Error('Invalid Shanghai GLB header');
        const full=new Uint8Array(end);
        full.set(this.preamble);
        this.preamble=full;
      } else {
        const size=this.length-this.offset;
        if (header.getUint32(this.offset-4,true)!==0x004e4942 || header.getUint32(this.offset-8,true)!==size)
          throw Error('Invalid Shanghai BIN chunk');
        this.binary=new Uint8Array(size);
      }
    }
  }

  async parse(loader:GLTFLoader, dir:string) {
    if (this.offset!==this.length) throw Error('Wrong Shanghai geometry size');
    const binary=this.binary;
    if (!binary) throw Error('Missing Shanghai BIN chunk');
    const json=new TextDecoder().decode(this.preamble.subarray(20,-8));
    releaseShanghaiBuffer(this.preamble.buffer);
    this.preamble=new Uint8Array();
    const install:Parameters<GLTFLoader['register']>[0]=parser=>{
      const doc=parser.json;
      if (!doc.buffers?.length || doc.buffers[0].uri || Math.abs(doc.buffers[0].byteLength-binary.length)>3)
        throw Error('Unbound Shanghai binary buffer');
      const original=parser.loadAccessor.bind(parser);
      parser.loadBuffer=async i=>{
        if (i!==0) throw Error('Unexpected external Shanghai geometry');
        return binary.buffer;
      };
      parser.loadAccessor=i=>{
        const accessor=doc.accessors[i], view=doc.bufferViews?.[accessor?.bufferView];
        const type=components[accessor?.componentType], size=sizes[accessor?.type];
        if (!view || view.buffer!==0 || view.extensions || view.byteStride || !type || !size || accessor.sparse)
          return original(i);
        const count=accessor.count*size, start=accessor.byteOffset??0;
        const offset=(view.byteOffset??0)+start;
        if (!Number.isSafeInteger(count) || count<0 || !Number.isSafeInteger(offset) || offset<0 || start<0 ||
            offset%type.BYTES_PER_ELEMENT || start+count*type.BYTES_PER_ELEMENT>view.byteLength ||
            offset+count*type.BYTES_PER_ELEMENT>binary.length) throw Error('Invalid Shanghai attribute range');
        return Promise.resolve(new BufferAttribute(new type(binary.buffer,offset,count),size,accessor.normalized===true));
      };
      return {name:'ShanghaiSharedGeometry'};
    };
    loader.register(install);
    // Three r183 creates its parser synchronously inside parseAsync.
    try { return loader.parseAsync(json,dir); }
    finally { loader.unregister(install); }
  }
}
