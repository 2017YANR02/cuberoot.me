// Exact, optional transport for the existing base. No quantization, filters,
// triangle rotations, vertex remapping, or changes to the detail pipeline.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readGLB,encode} from './shanghai-geometry.mjs';

const ext='EXT_meshopt_compression';
const segment=(bin,{byteOffset=0,byteLength})=>bin.subarray(byteOffset,byteOffset+byteLength);
const gzipBytes=data=>gzipSync(data,{level:6}).length;

function singleAccessors(json) {
  const result=new Map();
  for(const a of json.accessors)result.set(a.bufferView,result.has(a.bufferView)?null:a);
  return result;
}

export function compactBase(input,encoder) {
  const {json,bin}=readGLB(input);
  assert(!json.extensionsUsed?.includes(ext));
  const accessors=singleAccessors(json);
  let fallbackLength=0;
  const blocks=json.bufferViews.map((view,i)=>{
    const bytes=segment(bin,view);
    const a=accessors.get(i);
    if(!a||a.byteOffset||a.sparse||view.extensions||view.byteStride||view.buffer!==0) return bytes;
    const indices=view.target===34963 && a.type==='SCALAR' && [5123,5125].includes(a.componentType);
    const attributes=view.target===34962 && a.componentType===5126 && ['SCALAR','VEC2','VEC3','VEC4'].includes(a.type);
    if(!indices&&!attributes || bytes.length < (indices?512:8192)) return bytes;
    const mode=indices?'INDICES':'ATTRIBUTES',byteStride=bytes.length/a.count;
    assert(indices?[2,4].includes(byteStride):[4,8,12,16].includes(byteStride));
    const coded=encoder.encodeGltfBuffer(bytes,a.count,byteStride,mode);
    // Some flat normals and repeated UVs gzip much better unmodified.
    if(!indices && (coded.byteLength>=bytes.length || gzipBytes(coded)+128>=gzipBytes(bytes))) return bytes;
    view.extensions={[ext]:{buffer:0,count:a.count,byteStride,mode}};
    view.buffer=1;
    view.byteOffset=fallbackLength;
    fallbackLength+=Math.ceil(bytes.length/4)*4;
    return Buffer.from(coded.buffer,coded.byteOffset,coded.byteLength);
  });
  if(!fallbackLength)return;
  json.extensionsUsed=[...json.extensionsUsed??[],ext];
  json.extensionsRequired=[...json.extensionsRequired??[],ext];
  return encode(json,blocks,{byteLength:fallbackLength,extensions:{[ext]:{fallback:true}}});
}

// Verify the actual compressed GLB with the browser decoder. Compare every
// byte of every view, including the base silhouettes and instanced attributes.
// Only the transport layout and its required extension may differ.
export function verifyCompact(input,output,decoder) {
  const {json:src,bin}=readGLB(input);
  const {json:dst,bin:packed}=readGLB(output,true);
  assert.equal(dst.bufferViews.length,src.bufferViews.length);
  assert.equal(dst.buffers[0].byteLength,packed.length);
  const accessors=singleAccessors(src);
  let fallback=0,offset=0;
  for(const [i,view] of dst.bufferViews.entries()){
    const original=src.bufferViews[i];
    const bytes=segment(bin,original);
    const codec=view.extensions?.[ext];
    const block=codec??view;
    assert.equal(block.byteOffset,offset);
    assert.equal(block.buffer,0);
    assert(block.byteLength>0 && offset+block.byteLength<=packed.length);
    offset+=Math.ceil(block.byteLength/4)*4;
    let raw=segment(packed,block);
    if(codec){
      assert.equal(view.buffer,1);
      assert.equal(view.byteOffset,fallback);
      const accessor=accessors.get(i);
      assert(accessor && !accessor.byteOffset && !accessor.sparse && !original.byteStride);
      assert.equal(codec.count,accessor.count);
      assert.equal(codec.count*codec.byteStride,bytes.length);
      assert(view.target===34963?[2,4].includes(codec.byteStride):[4,8,12,16].includes(codec.byteStride));
      assert.equal(codec.mode,view.target===34963?'INDICES':'ATTRIBUTES');
      assert.equal(codec.filter,undefined);
      const decoded=Buffer.allocUnsafe(bytes.length);
      decoder.decodeGltfBuffer(decoded,codec.count,codec.byteStride,raw,codec.mode);
      raw=decoded;
      fallback+=Math.ceil(bytes.length/4)*4;
      delete view.extensions[ext];
      if(!Object.keys(view.extensions).length)delete view.extensions;
      view.buffer=0;
    }
    assert(raw.equals(bytes),'Changed Shanghai view '+i);
    if(original.byteOffset===undefined)delete view.byteOffset;
    else view.byteOffset=original.byteOffset;
  }
  assert.equal(offset,packed.length);
  assert.deepEqual(dst.buffers.pop(),{byteLength:fallback,extensions:{[ext]:{fallback:true}}});
  dst.buffers[0].byteLength=src.buffers[0].byteLength;
  for(const key of ['extensionsUsed','extensionsRequired']) {
    assert.equal(dst[key].pop(),ext);
    if(!src[key])delete dst[key];
  }
  assert.deepEqual(dst,src);
}
