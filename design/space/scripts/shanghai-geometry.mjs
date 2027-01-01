// Shanghai exporter contract: indexed triangles in independent, tightly packed
// accessors. Keep animation, materials, transforms and semantic attributes on
// the base scene. Detail GLBs only replace geometry on existing objects.
import assert from 'node:assert/strict';
import interiors from '../../../core/packages/client/app/[lang]/space/space-shanghai-interiors.json' with { type: 'json' };

export function readGLB(file, compact = false) {
  assert.equal(file.toString('ascii',0,4), 'glTF');
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  const end = 20 + file.readUInt32LE(12);
  const json = JSON.parse(file.toString('utf8',20,end));
  assert.equal(file.readUInt32LE(end+4), 0x004e4942);
  assert.equal(json.buffers.length, compact ? 2 : 1);
  const bin = file.subarray(end+8);
  assert.equal(bin.length,file.readUInt32LE(end));
  return {json,bin};
}

const padded = n => Math.ceil(n/4)*4;
export function encode(json, blocks, fallback) {
  // A compressed view addresses an empty fallback buffer. Only its
  // extension addresses the real bytes in the GLB binary chunk.
  const target=i=>(fallback && json.bufferViews[i].extensions?.EXT_meshopt_compression) || json.bufferViews[i];
  let length=0;
  for (const [i,block] of blocks.entries()) {
    Object.assign(target(i), {byteOffset:length,byteLength:block.length});
    length+=padded(block.length);
  }
  json.buffers=[{byteLength:length}];
  if(fallback)json.buffers.push(fallback);
  const data=Buffer.from(JSON.stringify(json));
  const header=padded(data.length);
  const result=Buffer.alloc(28+header+length);
  [0x46546c67,2,result.length,header,0x4e4f534a].forEach((v,i)=>result.writeUInt32LE(v,i*4));
  data.copy(result,20);
  result.fill(32,20+data.length,20+header);
  result.writeUInt32LE(length,20+header);
  result.writeUInt32LE(0x004e4942,24+header);
  for (const [i,block] of blocks.entries()) block.copy(result,28+header+target(i).byteOffset);
  return result;
}

function ranges(array) {
  const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  for(let j=0;j<array.length;j+=3) for(let d=0;d<3;d++) {
    const value=array[j+d];
    if (value<min[d]) min[d]=value;
    if (value>max[d]) max[d]=value;
  }
  return {min,max};
}

// Weld positions only for the far silhouette. Keep the original UV and
// normal at each retained corner so hard edges do not become smooth.
function simplify(pos, indices, grid) {
  const cells=new Map(), first=new Uint32Array(pos.length/3);
  for(let i=0;i<first.length;i++) {
    const x=Math.round(pos[3*i]/grid), y=Math.round(pos[3*i+1]/grid), z=Math.round(pos[3*i+2]/grid);
    const key=x+65536*(y+65536*z);
    assert(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<32768);
    if (!cells.has(key)) cells.set(key,i);
    first[i]=cells.get(key);
  }
  const retained=[], vertices=[], remap=new Uint32Array(first.length);
  for(let i=0;i<indices.length;i+=3) {
    const a=first[indices[i]], b=first[indices[i+1]], c=first[indices[i+2]];
    if(a===b||b===c||a===c) continue;
    for(let j=0;j<3;j++) {
      const old=indices[i+j];
      if (!remap[old]) remap[old]=vertices.push(old);
      retained.push(remap[old]-1);
    }
  }
  if (!retained.length) {
    // Some batches consist only of small fixtures. Retain one *real* face
    // to preserve the mesh identity and material through glTF import.
    for(const i of indices.subarray(0,3)){ first[i]=i; vertices.push(i); }
    retained.push(0,1,2);
  }
  if (retained.length>indices.length*.84) return;
  return {vertices,retained,first};
}

// On a layered facade, snapping one slab to the glass behind it can
// destroy the whole floor rhythm. Keep the original corners of broad
// surfaces and remove narrow trim below a pixel at a kilometre instead.
function distantFacade(pos,indices,housing,surveyed) {
  // Rows of individual apartments split a storey into several hundred
  // small quads. Drop the narrow reveals before dropping whole panes.
  // Dense batches of repeated facade panels dominate the riverfront
  // bootstrap. At kilometre range, discard subpixel reveals on those
  // batches only. The close-up tile retains the original Blender mesh.
  const dense = surveyed && indices.length >= 900 * 3;
  const areaLimit = housing ? 4 : dense ? 2.25 : 1.44;
  const widthLimit = (housing ? .55 : dense ? .41 : .32) ** 2;
  const retained=[], vertices=[], remap=new Uint32Array(pos.length/3);
  let best=-1, biggest=0;
  for(let i=0;i<indices.length;i+=3) {
    const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2];
    const x=pos[b]-pos[a], y=pos[b+1]-pos[a+1], z=pos[b+2]-pos[a+2];
    const u=pos[c]-pos[a], v=pos[c+1]-pos[a+1], w=pos[c+2]-pos[a+2];
    const area2=(y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2;
    const edge2=Math.max(x*x+y*y+z*z,u*u+v*v+w*w,(u-x)**2+(v-y)**2+(w-z)**2);
    if (area2>best) { best=area2; biggest=i; }
    if (area2<areaLimit || area2<edge2*widthLimit) continue;
    for(let j=i;j<i+3;j++) {
      const old=indices[j];
      if (!remap[old]) remap[old]=vertices.push(old);
      retained.push(remap[old]-1);
    }
  }
  if (retained.length>=indices.length*.84) return;
  if (!retained.length) {
    vertices.push(...indices.subarray(biggest,biggest+3));
    retained.push(0,1,2);
  }
  return {retained,vertices};
}

// A leaf or a flower spray is a separate pair of triangles. Welding its
// corners to a neighbour stretches the atlas onto the ground or across a
// gap in the tree. Keep whole, unmodified sprays in the distant mesh.
const thinning = new Map([
  ['xuhui-tree-v1',4], ['xuhui-shrub-v1',9], ['xuhui-reed-v1',21], ['xuhui-flower-v1',37],
  ['pudong-branches-v1',4],
]);
function sparsePlanting(pos,indices,stride) {
  if (indices.length%6) return; // preserve edited, non-paired meshes in full
  const retained=[],vertices=[],remap=new Uint32Array(pos.length/3);
  for (let i=0;i<indices.length;i+=6*stride) {
    for (let j=i;j<i+6;j++) {
      const old=indices[j];
      if (!remap[old]) remap[old]=vertices.push(old);
      retained.push(remap[old]-1);
    }
  }
  return {retained,vertices};
}

export function splitCity({json,bin}, emit) {
  const {nodes,meshes,accessors,bufferViews}=json;
  // The surveyed riverfront layer uses narrow, separate facade grids.
  // Welding them moves roof edges and stretches UVs across open bays.
  const surveyed = nodes.some(node => node.extras?.spaceSurveyBase);
  assert.equal(nodes.filter(n=>n.mesh!==undefined).length,meshes.length);
  assert.equal(new Set(nodes.map(n=>n.extras.spaceId)).size,nodes.length);
  const blocks=bufferViews.map(v=>bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength));
  const refs=new Set(), modified=new Set(), groups=new Map();
  const uses=new Map();
  const parents=new Map(nodes.flatMap(o=>(o.children??[]).map(k=>[k,o])));
  for(const [i,n] of nodes.entries()) {
    if(n.mesh===undefined) continue;
    const primitives=meshes[n.mesh].primitives;
    assert(primitives.length);
    for (const primitive of primitives) {
      assert.equal(primitive.mode??4,4);
      for(const id of [primitive.indices,...Object.values(primitive.attributes)]) {
        if(refs.has(id)) modified.add(id);
        refs.add(id);
        uses.set(id,(uses.get(id)??0)+1);
      }
    }
    // GLTFLoader expands a multi-material node into a group. No single
    // geometry can replace it. Keep all of its primitives in the base and
    // protect any shared accessors from edits to other meshes.
    if (primitives.length!==1) continue;
    const p=primitives[0];
    if(n.extensions || p.extensions || p.targets || !p.attributes || n.children?.length) continue;
    const layout=Object.keys(p.attributes).sort().join();
    if(layout!=='NORMAL,POSITION' && layout!=='NORMAL,POSITION,TEXCOORD_0' &&
       layout!=='NORMAL,POSITION,TEXCOORD_0,_BUNDBUILDINGID,_BUNDLIGHTTOP') continue;
    if(accessors[p.indices].count<384) continue;
    const shader=json.materials[p.material]?.extras?.spaceShaderKey??'';
    if(/mirror|vanity|spa-v1|traffic|horizon|skyline|water/.test(shader)) continue;
    const parent=parents.get(i);
    if(!parent) continue;
    const id=parent.extras.spaceId;
    if(!/^authored\/(bund\/|pudong\/|xuhui\/|alibaba-)|^root\/(132|147)\//.test(id) ||
       id==='authored/pudong/skyline'||id==='root/132/1'||/^(swfc-|.*Customs.*hand)/i.test(n.extras.spaceId)) continue;
    // Forecourt trunks are narrow, connected supports. A facade reduction
    // drops all but one face, leaving the sparse crowns floating until the
    // tile arrives. Keep the scaffold once in the base at both distances.
    if (n.extras.spaceName?.endsWith(' Forecourt bark')) continue;
    if(!groups.has(id))groups.set(id,{
      site:parent.extras.spaceBundSite??parent.extras.spacePudongSite,
      bund:!!parent.extras.spaceBundSite, entries:[],
    });
    groups.get(id).entries.push({n,p});
  }
  const shared=new Set(), used=new Set();
  for (const a of accessors) {
    if(used.has(a.bufferView)) shared.add(a.bufferView);
    used.add(a.bufferView);
  }
  const tiles=[];
  for(const [id,{site,bund,entries}] of groups) {
    const detail={asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[]};
    const chunks=[];
    const ids=[];
    let full=0, far=0;
    const facade = surveyed || /^bank[A-Z]+\d+$/.test(site);
    const housing = surveyed && (
      /^huabin(Slabs|Towers|North|Yingtai(Middle|East)?|HuaqinFront)$/.test(site)
      || /^tangqiao(Jiahua|Guoxin(North|Middle|South))$/.test(site)
    );
    const indoor=Object.hasOwn(interiors, site ?? id.split('/').at(-1));
    for(const {n,p} of entries) {
      const attr={...p.attributes,indices:p.indices};
      if(Object.values(p.attributes).some(k=>modified.has(k)) ||
         Object.values(attr).some(k=>shared.has(accessors[k].bufferView)))continue;
      const data={};
      for(const [semantic,index] of Object.entries(attr)) {
        const a=accessors[index], v=bufferViews[a.bufferView], b=blocks[a.bufferView];
        assert(!v.byteStride&&!a.byteOffset&&!a.sparse&&!a.normalized&&v.buffer===0);
        const type=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array})[a.componentType];
        const width=({SCALAR:1,VEC2:2,VEC3:3})[a.type];
        assert(type && width && b.length===a.count*width*type.BYTES_PER_ELEMENT);
        data[semantic]=new type(b.buffer,b.byteOffset,a.count*width);
      }
      // A site name pins the walking geometry on either bank. Its presence
      // must not accidentally select the denser heritage grid across Pudong.
      const grid=indoor?2.25:bund?1.04:1.85;
      // Never remove the small fan panels at the two ends of either
      // conservatory. Removing individual panes opens a hole in the shell.
      if(site==='huabinBotanicShells' &&
          json.materials[p.material]?.extras?.spaceShaderKey==='pudong-glass-structural-v1')continue;
      const stride=thinning.get(json.materials[p.material]?.extras?.spaceShaderKey);
      const coarse=stride?sparsePlanting(data.POSITION,data.indices,stride)
        :facade?distantFacade(data.POSITION,data.indices,housing,surveyed)
        :simplify(data.POSITION,data.indices,grid);
      if (!coarse) continue;
      const {retained,vertices,first}=coarse;
      // Blender can intern identical index arrays across unrelated meshes.
      // Keep their common full-resolution bytes for every remaining reader.
      // Only split off the proxy we are about to rewrite. The last owner
      // reuses the original view when no unsimplified mesh still refers to it.
      const source=p.indices;
      if (uses.get(source)>1) {
        const a=accessors[source];
        const bufferView=bufferViews.push({...bufferViews[a.bufferView]})-1;
        blocks.push(blocks[a.bufferView]);
        p.indices=attr.indices=accessors.push({...a,bufferView})-1;
        uses.set(source,uses.get(source)-1);
      }
      const primitive={attributes:{}};
      for(const [semantic,index] of Object.entries(attr)) {
        const a=accessors[index], v=bufferViews[a.bufferView], field=data[semantic];
        const k=chunks.length;
        chunks.push(blocks[a.bufferView]);
        detail.bufferViews.push({...v});
        detail.accessors.push({...a,bufferView:k});
        let replacement;
        if(semantic==='indices') {
          primitive.indices=k;
          replacement=new field.constructor(retained);
          if(a.min)a.min=[0];
          if(a.max)a.max=[vertices.length-1];
          a.count=retained.length;
        } else {
          primitive.attributes[semantic]=k;
          const width=({SCALAR:1,VEC2:2,VEC3:3})[a.type];
          assert.equal(field.length/width,data.POSITION.length/3);
          replacement=new field.constructor(vertices.length*width);
          for(let i=0;i<vertices.length;i++) {
            const j=first&&semantic==='POSITION'?first[vertices[i]]:vertices[i];
            for(let l=0;l<width;l++)replacement[i*width+l]=field[j*width+l];
          }
          if(semantic==='POSITION') {
            // A whole interior may collapse to one triangle at distance.
            // Selection still needs its true extent, in local coordinates.
            // Keep glTF accessor bounds accurate for the *coarse* geometry.
            const original=a.min&&a.max?a:ranges(field);
            n.extras.spaceDetailBounds=[...original.min,...original.max];
            Object.assign(a,ranges(replacement));
          }
          else { delete a.min; delete a.max; }
          a.count=vertices.length;
        }
        blocks[a.bufferView]=Buffer.from(replacement.buffer);
      }
      const spaceId=n.extras.spaceId;
      ids.push(spaceId);
      full+=data.indices.length/3;
      far+=retained.length/3;
      detail.scenes[0].nodes.push(detail.nodes.length);
      detail.nodes.push({extras:{spaceId},mesh:detail.meshes.length});
      detail.meshes.push({primitives:[primitive]});
    }
    if(ids.length)tiles.push({id,site,indoor,ids,full,far,...emit(encode(detail,chunks))});
  }
  return {base:emit(encode(json,blocks)),tiles};
}
