import * as THREE from 'three';

// The GLB river is a triangulated outline with edges up to kilometres long.
// Cut its actual triangles at grid lines, so no added water can cross a quay,
// bridge island or hole. The 6 m margin keeps the 30 m displacement radius
// inside a tile even just before the grid advances by 12 m.
const step=12, half=36;
type Vertex={x:number;y:number;id:number};
type Polygon=Vertex[];

function split(face:Polygon,axis:'x'|'y',line:number):[Polygon,Polygon] {
  const lo:Polygon=[],hi:Polygon=[];
  let a=face[face.length-1];
  for (const b of face) {
    const left=a[axis]-line, right=b[axis]-line;
    if (left*right<0) {
      const f=left/(left-right);
      const v={x:axis==='x'?line:a.x+(b.x-a.x)*f, y:axis==='y'?line:a.y+(b.y-a.y)*f, id:-1};
      lo.push(v);
      hi.push(v);
    }
    if (right<=0) lo.push(b);
    if (right>=0) hi.push(b);
    a=b;
  }
  return [lo,hi];
}

export class RiverGrid {
  private lastX=Infinity;
  private lastY=Infinity;
  private readonly camera=new THREE.Vector3();
  private readonly positions:Float32Array;
  private readonly triangles:Uint32Array;
  private readonly spacing:number;
  private readonly grid:Int32Array;
  private patch?:THREE.BufferGeometry;
  private readonly extra:number[]=[];
  private readonly faces:number[]=[];
  private active=false;

  constructor(private source:THREE.BufferGeometry,narrow:boolean) {
    const pos=source.getAttribute('position');
    this.positions=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++) {
      this.positions[3*i]=pos.getX(i);
      this.positions[3*i+1]=pos.getY(i);
    }
    this.triangles=source.index?new Uint32Array(source.index.array):Uint32Array.from({length:pos.count},(_,i)=>i);
    this.spacing=narrow?.75:.5;
    this.grid=new Int32Array((2*half/this.spacing+1)**2);
  }

  update(mesh:THREE.Mesh,eye:THREE.Vector3) {
    if (eye.y>=46) {mesh.geometry=this.source;return;}
    const point=mesh.worldToLocal(this.camera.copy(eye));
    const x=Math.round(point.x/step)*step, y=Math.round(point.y/step)*step;
    if (x!==this.lastX || y!==this.lastY) {
      this.lastX=x;
      this.lastY=y;
      this.active=this.rebuild(x-half,y-half);
    }
    mesh.geometry=this.active?this.patch!:this.source;
  }

  private rebuild(x:number,y:number) {
    const {positions:p,triangles:t,grid,spacing:h,extra,faces}=this;
    const n=2*half/h, row=n+1, right=x+2*half, top=y+2*half;
    extra.length=0;
    faces.length=0;
    grid.fill(-1);
    const source=(id:number):Vertex=>({x:p[3*id],y:p[3*id+1],id});
    function id(v:Vertex) {
      if (v.id>=0) return v.id;
      const a=(v.x-x)/h,b=(v.y-y)/h;
      const at=Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<=n&&b>=0&&b<=n?b*row+a:-1;
      if (at>=0 && grid[at]>=0) return v.id=grid[at];
      v.id=(p.length+extra.length)/3;
      if (at>=0) grid[at]=v.id;
      extra.push(v.x,v.y,0);
      return v.id;
    }
    function emit(poly:Polygon) {
      if (poly.length<3) return;
      const a=id(poly[0]);
      for(let j=2;j<poly.length;j++) faces.push(a,id(poly[j-1]),id(poly[j]));
    }
    function refine(poly:Polygon,l:number,r:number,b:number,u:number) {
      if (poly.length<3) return;
      if (r-l>1) {
        const m=(r+l)>>1;
        const [left,right]=split(poly,'x',x+m*h);
        refine(left,l,m,b,u);
        refine(right,m,r,b,u);
      } else if (u-b>1) {
        const m=(u+b)>>1;
        const [lower,upper]=split(poly,'y',y+m*h);
        refine(lower,l,r,b,m);
        refine(upper,l,r,m,u);
      } else emit(poly);
    }
    // Broad phase uses numbers only. Uncut triangles keep their original indices.
    let intersected=false;
    for(let i=0;i<t.length;i+=3) {
      const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3;
      if (Math.max(p[a],p[b],p[c])<=x || Math.min(p[a],p[b],p[c])>=right ||
          Math.max(p[a+1],p[b+1],p[c+1])<=y || Math.min(p[a+1],p[b+1],p[c+1])>=top) {
        faces.push(t[i],t[i+1],t[i+2]);
        continue;
      }
      const full=[source(t[i]),source(t[i+1]),source(t[i+2])];
      const [west,e]=split(full,'x',x), [w,east]=split(e,'x',right);
      const [south,northHalf]=split(w,'y',y), [inner,north]=split(northHalf,'y',top);
      if (inner.length<3) {emit(full);continue;}
      intersected=true;
      emit(west);emit(east);emit(south);emit(north);
      refine(inner,0,n,0,n);
    }
    if (!intersected) return false;
    // Reuse both GPU buffers on a moving boat. Update only the new positions.
    if (!this.patch || this.patch.getAttribute('position').count*3<p.length+extra.length ||
        this.patch.index!.count<faces.length) {
      this.patch?.dispose();
      const patch=this.patch=new THREE.BufferGeometry();
      const size=p.length/3+Math.max(grid.length*2,Math.ceil(extra.length*.45));
      const pos=new Float32Array(size*3), normal=new Float32Array(size*3);
      pos.set(p);
      for(let i=2;i<normal.length;i+=3) normal[i]=1;
      patch.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
      patch.setAttribute('normal',new THREE.BufferAttribute(normal,3));
      const count=Math.max(t.length+grid.length*8,Math.ceil(faces.length*1.25));
      patch.setIndex(new THREE.BufferAttribute(new Uint32Array(count),1).setUsage(THREE.DynamicDrawUsage));
      if (!this.source.boundingSphere) this.source.computeBoundingSphere();
      patch.boundingSphere=this.source.boundingSphere!.clone();
      patch.boundingSphere.radius+=.36;
    }
    const pos=this.patch.getAttribute('position') as THREE.BufferAttribute;
    pos.array.set(extra,p.length);
    pos.clearUpdateRanges();
    if (extra.length) pos.addUpdateRange(p.length,extra.length);
    pos.needsUpdate=true;
    const index=this.patch.index!;
    index.array.set(faces);
    index.clearUpdateRanges();
    index.addUpdateRange(0,faces.length);
    index.needsUpdate=true;
    this.patch.setDrawRange(0,faces.length);
    return true;
  }

  dispose(current:THREE.BufferGeometry) {
    // The owning city has already released the geometry attached to the mesh.
    if (current!==this.source) this.source.dispose();
    if (current!==this.patch) this.patch?.dispose();
  }
}
