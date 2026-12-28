// Compact 2.5D survey for the flight fitter. Only read POSITION and indices of
// meshes in flight districts. Neither normals, textures nor the full BIN chunk
// need to be loaded. A cell holds the highest touching triangle, rounded up.
import assert from 'node:assert/strict';
import { openSync, readSync, closeSync, fstatSync } from 'node:fs';

const cell = 2;
const margin = 3; // Chebyshev dilation, 6 m in each horizontal direction.
const overlaps = (a,b) => a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom;

function charts(presets) {
  const regions = [];
  for (const { camera:[x,,z], target:[tx,,tz] } of presets) {
    const r = Math.ceil(Math.max(265, Math.hypot(tx-x,tz-z)) + 24);
    // Anchor every grid on the same world lattice. Surveying one district
    // must give the same result as a full run after new districts are added.
    const down = v => Math.floor(v/cell)*cell, up = v => Math.ceil(v/cell)*cell;
    const rect = { left:down(tx-r), right:up(tx+r), top:down(tz-r), bottom:up(tz+r) };
    for (let i=0; i<regions.length;) {
      const region = regions[i];
      if (!overlaps(rect,region)) { i++; continue; }
      regions.splice(i,1);
      rect.left = Math.min(rect.left,region.left); rect.top = Math.min(rect.top,region.top);
      rect.right = Math.max(rect.right,region.right); rect.bottom = Math.max(rect.bottom,region.bottom);
      i=0;
    }
    regions.push(rect);
  }
  let cells = 0;
  return regions.map(rect => {
    const {left,top} = rect;
    const width = Math.ceil((rect.right-left)/cell) + 1, depth = Math.ceil((rect.bottom-top)/cell) + 1;
    const n = width * depth;
    cells += n;
    assert(cells < 18000000, 'Check district extents before increasing the survey size');
    const roof = new Uint16Array(n), owner = new Uint16Array(n);
    const safe = new Uint16Array(n);
    function offset(x,z) {
      if (x<left || z<top || x>rect.right || z>rect.bottom) throw Error('Outside survey '+x+','+z);
      return Math.floor((x-left)/cell) + Math.floor((z-top)/cell)*width;
    }
    return { ...rect, width, depth, roof, owner, safe, offset };
  });
}

// Project a triangle to XZ. For each row of cells, clip the three edges to
// that row before filling its interval, including vertical faces and points.
function raster(chart, p, indices, group) {
  const {left, top, width, depth, roof, owner} = chart;
  for (let i=0; i<indices.length; i+=3) {
    const a=indices[i]*3, b=indices[i+1]*3, c=indices[i+2]*3;
    const h=Math.ceil(10*Math.max(p[a+1],p[b+1],p[c+1]));
    if (h<1) continue;
    const ax=(p[a]-left)/cell, bx=(p[b]-left)/cell, cx=(p[c]-left)/cell;
    const az=(p[a+2]-top)/cell, bz=(p[b+2]-top)/cell, cz=(p[c+2]-top)/cell;
    const x0=Math.floor(Math.min(ax,bx,cx)), x1=Math.floor(Math.max(ax,bx,cx));
    const z0=Math.floor(Math.min(az,bz,cz)), z1=Math.floor(Math.max(az,bz,cz));
    if (x1<0 || x0>=width || z1<0 || z0>=depth) continue;
    for (let z=Math.max(z0,0); z<=Math.min(z1,depth-1); z++) {
      let lo=x0, hi=x1;
      if (x1-x0>1 && z1>z0) {
        lo=Infinity; hi=-Infinity;
        for (let k=0;k<3;k++) {
          const x=k===0?ax:k===1?bx:cx, y=k===0?az:k===1?bz:cz;
          const x2=k===0?bx:k===1?cx:ax, y2=k===0?bz:k===1?cz:az;
          if (Math.min(y,y2)>z+1 || Math.max(y,y2)<z) continue;
          if (y===y2) { lo=Math.min(lo,x,x2); hi=Math.max(hi,x,x2); continue; }
          const u=Math.max(0,Math.min(1,(z-y)/(y2-y)));
          const v=Math.max(0,Math.min(1,(z+1-y)/(y2-y)));
          const s=x+u*(x2-x), t=x+v*(x2-x);
          lo=Math.min(lo,s,t); hi=Math.max(hi,s,t);
        }
        lo=Math.floor(lo); hi=Math.floor(hi);
      }
      const end=z*width+Math.min(width-1,hi);
      for (let j=z*width+Math.max(0,lo);j<=end;j++) {
        if (h>roof[j]) { roof[j]=h; owner[j]=group; }
      }
    }
  }
}

function dilate({width,depth,roof,safe}) {
  const temp = new Uint16Array(roof.length);
  for(let i=margin;i<roof.length-margin;i++) {
    let h=roof[i];
    for(let k=1;k<=margin;k++) h=Math.max(h,roof[i-k],roof[i+k]);
    temp[i]=h;
  }
  for(let i=width*margin;i<width*(depth-margin);i++) {
    let h=temp[i];
    for(let k=1;k<=margin;k++) h=Math.max(h,temp[i-k*width],temp[i+k*width]);
    safe[i]=h;
  }
}

export function scanCity(file, presets, THREE) {
  const regions=charts(presets);
  const fd=openSync(file,'r');
  let bytes=0, faces=0, primitives=0;
  const read=(buffer,offset,length=buffer.length)=>{
    assert.equal(readSync(fd,buffer,0,length,offset),length);
    bytes+=length; return buffer;
  };
  try {
    const header=read(Buffer.alloc(20),0);
    assert.equal(header.toString('ascii',0,4),'glTF');
    assert.equal(header.readUInt32LE(8),fstatSync(fd).size);
    const size=header.readUInt32LE(12), bin=28+size;
    const json=JSON.parse(read(Buffer.alloc(size),20).toString('utf8'));
    const {nodes,meshes,bufferViews,accessors}=json;
    const positions=Buffer.allocUnsafe(32*1024*1024);
    const indices=Buffer.allocUnsafe(16*1024*1024);
    function block(index,buffer) {
      const a=accessors[index], v=bufferViews[a.bufferView];
      assert(!v.byteStride && !a.sparse && !a.byteOffset && !a.normalized && v.buffer===0);
      assert(v.byteLength<=buffer.length,'Oversized geometry accessor');
      const Typed=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array})[a.componentType];
      assert(Typed && v.byteLength===a.count*(a.type==='SCALAR'?1:3)*Typed.BYTES_PER_ELEMENT);
      read(buffer,bin+(v.byteOffset??0),v.byteLength);
      return new Typed(buffer.buffer,buffer.byteOffset,v.byteLength/Typed.BYTES_PER_ELEMENT);
    }
    const groups=new Map(), bounds=new Map(), names=['ground'];
    function visit(id,parent,site) {
      const o=nodes[id];
      if(o.extras?.spaceVisible===false) return;
      const key=o.extras?.spaceBundSite ?? o.extras?.spacePudongSite ?? o.extras?.spaceId;
      if(o.children && key) site=key;
      const matrix=new THREE.Matrix4();
      if(o.matrix) matrix.fromArray(o.matrix);
      else matrix.compose(new THREE.Vector3(...(o.translation??[0,0,0])),
        new THREE.Quaternion(...(o.rotation??[0,0,0,1])),new THREE.Vector3(...(o.scale??[1,1,1])));
      matrix.premultiply(parent);
      for(const child of o.children??[]) visit(child,matrix,site);
      if(o.mesh===undefined) return;
      const group=site==='root'||!site ? key??o.name : site;
      for(const p of meshes[o.mesh].primitives) {
        assert((p.mode??4)===4 && !p.targets && !p.extensions);
        const a=accessors[p.attributes.POSITION];
        const box=new THREE.Box3(new THREE.Vector3(...a.min),new THREE.Vector3(...a.max)).applyMatrix4(matrix);
        if(!bounds.has(group)) bounds.set(group,new THREE.Box3());
        bounds.get(group).union(box);
        if (box.max.y<0) continue;
        const affected=regions.filter(r=>overlaps(r,{left:box.min.x,top:box.min.z,right:box.max.x,bottom:box.max.z}));
        if(!affected.length) continue;
        if (!groups.has(group)) groups.set(group,names.push(group)-1);
        const position=block(p.attributes.POSITION,positions);
        const index=block(p.indices,indices);
        const e=matrix.elements;
        for(let j=0;j<position.length;j+=3) {
          const x=position[j], y=position[j+1], z=position[j+2];
          position[j]=e[0]*x+e[4]*y+e[8]*z+e[12];
          position[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];
          position[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        }
        for(const region of affected) raster(region,position,index,groups.get(group));
        faces+=index.length/3; primitives++;
      }
    }
    for (const id of json.scenes[json.scene??0].nodes) visit(id,new THREE.Matrix4());
    for (const region of regions) dilate(region);
    const near = ([x,,z])=>regions.find(r=>x>=r.left&&x<=r.right&&z>=r.top&&z<=r.bottom);
    return {near,bounds,names,cell,margin,summary:{bytes,faces,primitives,cells:regions.reduce((n,r)=>n+r.roof.length,0)}};
  } finally {
    closeSync(fd);
  }
}
