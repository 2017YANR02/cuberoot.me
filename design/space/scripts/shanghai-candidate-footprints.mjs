// Candidate audit only. A default city shell is a reason to review a possible
// overlap, never an authored site, an ownership claim or proof of preview detail.
import assert from 'node:assert/strict';
import {openSync,readSync,closeSync} from 'node:fs';

const xyz=(a,i)=>a.subarray(i*3,i*3+3).join(',');
const identity=n=>!n.matrix&&!n.translation&&!n.rotation&&!n.scale&&n.skin===undefined&&!n.extensions;
const oriented=([a,b,c])=>[[a,b,c],[b,c,a],[c,a,b]].map(t=>t.join(';')).sort()[0];

// The original city closed the bottom and used another roof triangulation.
// Compare exact directed wall faces and the directed perimeter of each cap.
function signature(faces,top,base) {
  const walls=[],roof=[],floor=[];
  for(const face of faces) {
    const height=face.map(p=>Number(p.split(',')[1]));
    if(height.every(y=>y===top))roof.push(face);
    else if(height.every(y=>y===base))floor.push(face);
    else walls.push(oriented(face));
  }
  function boundary(cap,reverse) {
    const edges=new Set();
    for(const face of cap) {
      const [a,b,c]=face.map(p=>p.split(',').map(Number));
      const normal=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
      if(reverse?normal>=0:normal<=0)return null;
      const points=face.map(p=>p.split(',').filter((_,i)=>i!==1).join(','));
      for(let i=0;i<3;i++) {
        const u=points[i],v=points[(i+(reverse?2:1))%3],edge=u+';'+v;
        if(edges.has(edge))return null;
        edges.add(edge);
      }
    }
    return JSON.stringify([...edges].filter(key=>!edges.has(key.split(';').reverse().join(';'))).sort());
  }
  return {walls:JSON.stringify(walls.sort()),roof:boundary(roof,false),floor:boundary(floor,true),
    wallTriangles:walls.length,roofTriangles:roof.length,floorTriangles:floor.length};
}

export function reviewBatchedBuildings(path,json,polygons,ids,Footprints,{stacked=false}={}) {
  const matches=[],targets=new Map();
  // A replacement can own the separate tiers of a tower, each with its own
  // exact base, roof and full wall signature. General audits stay ground-only.
  // Skip ambiguous IDs and holes. Identity needs more than the
  // shader seed, which has only 9,973 possible values and real collisions.
  for(const p of polygons)if(ids.has(p.id))targets.set(p.id,targets.has(p.id)?null:p);
  const wanted=[];
  for(const p of targets.values()) {
    if(!p || p.kind!=='building' || p.holes?.length || (!stacked && p.minHeight!==0) ||
        !Number.isFinite(p.minHeight) || p.minHeight<0 || !(p.height>p.minHeight))continue;
    const model=new Footprints();
    model.add(p);
    const {position,buildingData}=model.geometry().attributes;
    const faces=[];
    for(let i=0;i<position.count;i+=3)faces.push([i,i+1,i+2].map(j=>xyz(position.array,j)));
    const base=buildingData.array[2],seed=buildingData.array[0];
    let top=base;
    for(let i=1;i<position.array.length;i+=3)top=Math.max(top,position.array[i]);
    const expected=signature(faces,top,base);
    if(!expected.roof || expected.roof==='[]' || !expected.roofTriangles || !expected.wallTriangles)continue;
    // The height edit in Blender sums two float32 attributes. Footprints
    // computes the top in JS before storing it. Accept that second exact
    // encoding, never a tolerance or mixed elevations in one building.
    const packedTop=Math.fround(base+buildingData.array[1]);
    wanted.push({p,top,packedTop,base,seed,expected,vertices:new Set(faces.flat()),attr:xyz(buildingData.array,0)});
  }
  if(!wanted.length)return matches;
  const root=json.scenes[json.scene].nodes.map(i=>json.nodes[i]).find(n=>n.extras?.spaceId==='root');
  if(!root || !identity(root) || root.extras.spaceVisible===false)return matches;
  const fd=openSync(path,'r');
  try {
    const header=Buffer.alloc(20);
    assert.equal(readSync(fd,header,0,20,0),20);
    const offset=28+header.readUInt32LE(12);
    function read(key,vector) {
      const a=json.accessors[key],view=json.bufferViews[a.bufferView];
      const Type=vector?Float32Array:({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
      assert(Type && !a.normalized && !a.sparse && view.buffer===0 && !view.extensions);
      assert(vector?a.componentType===5126&&a.type==='VEC3':a.type==='SCALAR');
      const stride=Type.BYTES_PER_ELEMENT*(vector?3:1),size=stride*a.count,skip=a.byteOffset??0;
      assert((view.byteStride??stride)===stride && size>0 && size+skip<=view.byteLength);
      const bytes=Buffer.alloc(size);
      assert.equal(readSync(fd,bytes,0,size,offset+(view.byteOffset??0)+skip),size);
      return new Type(bytes.buffer,bytes.byteOffset,size/Type.BYTES_PER_ELEMENT);
    }
    for(const i of root.children??[]) {
      const node=json.nodes[i];
      if(node.mesh===undefined || !identity(node) || node.extras.spaceVisible===false)continue;
      const primitives=json.meshes[node.mesh].primitives;
      if(primitives.length!==1)continue;
      const {attributes,indices,mode=4,targets}=primitives[0];
      if(attributes._BUILDINGDATA===undefined || indices===undefined || mode!==4 || targets?.length)continue;
      const {min,max}=json.accessors[attributes.POSITION];
      const possible=wanted.filter(({p})=>p.points.every(([x,z])=>Math.fround(x)>=min[0] && Math.fround(x)<=max[0]
          && Math.fround(z)>=min[2] && Math.fround(z)<=max[2]));
      if(!possible.length)continue;
      const data=read(attributes._BUILDINGDATA,true),pos=read(attributes.POSITION,true),idx=read(indices,false);
      assert.equal(data.length,pos.length);
      assert.equal(idx.length%3,0);
      for(const {p,top,packedTop,base,seed,expected,vertices,attr} of possible) {
        const faces=[],triangleRanges=[];
        const tops=new Set();
        for(let j=0;j<idx.length;j+=3) {
          if(data[3*idx[j]]!==seed)continue;
          const indices=[idx[j],idx[j+1],idx[j+2]];
          if(!indices.every(k=>xyz(data,k)===attr))continue;
          const face=indices.map(k=>pos[3*k+1]===packedTop && packedTop!==top ?
            [pos[3*k],top,pos[3*k+2]].join(',') : xyz(pos,k));
          if(!face.every(key=>vertices.has(key)))continue;
          for(const k of indices)if(pos[3*k+1]!==base)tops.add(pos[3*k+1]);
          faces.push(face);
          const last=triangleRanges.at(-1);
          if(last && last.firstTriangle+last.triangleCount===j/3)last.triangleCount++;
          else triangleRanges.push({firstTriangle:j/3,triangleCount:1});
        }
        if(!faces.length || tops.size!==1)continue;
        const actual=signature(faces,top,base);
        if(actual.walls!==expected.walls || actual.roof!==expected.roof || actual.floor!==expected.roof)continue;
        const {wallTriangles,roofTriangles,floorTriangles}=actual;
        matches.push({id:p.id,meshId:node.extras.spaceId,heightSource:p.heightSource,
          wallTriangles,roofTriangles,floorTriangles,triangleRanges});
      }
    }
  } finally { closeSync(fd); }
  return matches;
}
