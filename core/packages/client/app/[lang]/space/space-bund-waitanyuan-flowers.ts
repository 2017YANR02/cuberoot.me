import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Vector3 } from 'three';
import type { Vec3 } from './space-state';
import type { Face, Plan } from './space-shanghai-block';
import { pair, type Estate, type Mat } from './space-bund-waitanyuan-kit';

// Cupped blossoms and narrow blades share a single batch for each colour.
// All sample positions are deterministic, including on re-export in Blender.
export function flowers(h:Estate) {
  const {g,m,plane,place,lathe,box,rod,ellipsoid,slab}=h;
  const origin=plane(0,0);
  const triangles=new Map<Mat,number[]>();
  let seed=1873;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function triangle(mat:Mat,a:Vec3,b:Vec3,c:Vec3) {
    if(!triangles.has(mat))triangles.set(mat,[]);
    triangles.get(mat)!.push(...a,...b,...c);
  }
  function tuft(x:number,y:number,z:number,w:number,height:number,count:number) {
    for(let k=0;k<count;k++) {
      const t=k*2.4+rand(), a=Math.sin(t), b=Math.cos(t);
      const r=(.611+.66*rand())*w;
      const top=height*(.764+.341*rand());
      const half=.087*w;
      const mat=k%3===1?m.hedge:m.young;
      const root=place(x,y,z);
      const left=place(x+.418*r*a-half*b,y+top*.72,z+.418*r*b+half*a);
      const right=place(x+.418*r*a+half*b,y+top*.72,z+.418*r*b-half*a);
      const tip=place(x+r*a,y+top,z+r*b);
      triangle(mat,root,left,right);triangle(mat,left,tip,right);
    }
  }
  // A ring of alternating tips gives each flower a fluted outline. Its
  // centre and crest sit at different heights to catch low morning light.
  function head(x:number,y:number,z:number,r:number,mat:Mat,n:number) {
    const t=rand()*6.28, center=place(x,y-.154*r,z);
    const foot=place(x,y-1.46*r,z);
    triangle(m.hedge,foot,place(x-.146*r,y,z),place(x+.146*r,y,z));
    let a=place(x+r*Math.cos(t),y+.442*r,z+r*Math.sin(t));
    for(let k=1;k<=n;k++) {
      const u=t+k*2*Math.PI/n, len=r*(k%2?.692:1);
      const b=place(x+len*Math.cos(u),y+(k%2?.14:.442)*r,z+len*Math.sin(u));
      triangle(mat,center,b,a);
      a=b;
    }
  }
  function cluster(x:number,y:number,z:number,r:number,mat:Mat,count:number) {
    for(let i=0;i<count;i++){
      const radius=r*Math.sqrt((i+.38)/count),a=i*2.4+x;
      const top=y+.221*(r-radius)+(.127*rand()-.119)*r;
      head(x+Math.cos(a)*radius,top,z+Math.sin(a)*radius,r*(.328+.144*rand()),mat,8);
    }
  }
  function bank(p:Plan,len:number,depth:number) {
    const curve=new CatmullRomCurve3(p.map(([x,z])=>new Vector3(x,0,z)));
    for(let i=0;i<=len;i++) {
      const t=i/len, tangent=curve.getTangentAt(t);
      const c=curve.getPointAt(t), swell=.5+.5*Math.sin(i*.273);
      const width=depth*(.63+.32*swell);
      for(const s of pair) {
        const u=(.14+.264*rand())*width*s;
        const x=c.x-u*tangent.z,z=c.z+u*tangent.x;
        const radius=(.382+.092*rand())*width,top=(.281+rand()*.33)*(.72+swell*.456);
        const foliage=i%7<4?m.young:m.hedge;
        ellipsoid(origin,x,top*.381,z,radius,top*.624,radius,foliage,x<22&&z>74?1:0);
        if((i+(s+1)*2)%5===2)tuft(x,top*.566,z,radius*.83,.588+rand()*.33,17);
        else {
          const shade=[m.bloom,m.lilac,m.sash,m.sunflower,m.lilac,m.bloom][Math.floor(((s+1)*3+i)/4)%6];
          cluster(x,top,z,radius*.72,shade,7);
        }
      }
    }
  }
  function seat(f:Face,w:number) {
    const line:Plan=[[-w/2,.158],[w/2,.158]];
    for(let j=0;j<=27;j++) {
      const t=Math.PI*2*j/27;
      line.push([w*(.5-j/27),.665+.093*Math.sin(t)+.087*Math.cos(2*t)]);
    }
    slab(f,line,-.387,.293,m.carved);
    box(f,0,.113,-.049,w-.19,.12,.526,m.lamp);
    box(f,0,.052,-.049,w-.087,.063,.574,m.granite);
  }
  function standard(x:number,z:number) {
    const f=plane(x,z);
    lathe(f,0,0,0,[[.167,.015],[.158,.162],[.114,.227],[.117,.773],[.073,.898],
      [.049,3.557],[.092,3.591],[.094,3.78]],m.gate,9);
    lathe(f,0,3.976,0,[[.312,-.071],[.358,.016],[.351,.042],[.047,.074]],m.gate,12);
    ellipsoid(f,0,3.882,0,.213,.066,.214,m.lamp);
    for(let k=0;k<4;k++) {
      const a=Math.cos(k*Math.PI*.5),b=Math.sin(k*Math.PI*.5);
      rod(f,[.064*a,3.611,.064*b],[.294*a,3.937,.294*b],.032,m.gate);
    }
  }
  // Planting and serpentine illuminated benches of the public garden on
  // the south bank of Suzhou Creek, separated from the consular estate.
  bank([[.43,86],[4,78.55],[8,76.82],[12.18,73.7],[18,72.74],[25,68],[30,69.63],
    [34.7,64.32],[41,62.1],[47.7,64.4],[55.91,58.3],[60,58.73],[66,53.17],[76,46.3],[84.1,41.8]],101,2.257);
  bank([[6.32,93.23],[11.7,89],[14.5,88.1],[18,83.74],[26.9,81.42]],23,1.716);
  bank([[39.21,81.61],[42,79.09],[48,80.37],[55.17,77.19]],18,2.01);
  for(const [x,z,a,w] of [[6.11,89.93,-.759,4.68],[21.64,78.91,-.309,4.31],
    [40.52,76.29,-.148,5.113],[58,71.98,-.83,4.42],[69.06,61.89,-.86,4.54]])seat(plane(x,z,a),w);
  for(const [x,z] of [[-2.26,86.72],[16.93,79.75],[33,76.51],[51.23,75.03],
    [62.04,66.01],[78.81,51.39],[-50.42,56.83],[-58.28,57.98],[-44.56,17.41],
    [-32.77,-11.49],[-32,-29.43],[-20.19,-57.42],[42.18,20.5],[50.16,18.95]])standard(x,z);
  // Lower planting under both wings, with finer flowers at eye level in
  // the four lead troughs along the east terrace rail.
  for(const s of pair) {
    for(let i=0;i<20;i++) {
      const x=-.69+s*(13.624+i*.358);
      cluster(x,.473,-2.667,.234,i%5?m.bloom:m.sash,7);
      tuft(x,.208,-2.465,.264,.328,5);
    }
    for(let k=0;k<2;k++)for(let i=0;i<11;i++) {
      const x=-.69+s*(3.053+k*3.36)+.239*(i-5);
      cluster(x,2.117+.035*Math.cos(i*2.18),.039,.134,i%4?m.bloom:m.sash,9);
      tuft(x,1.949,-.032,.124,.147,5);
    }
  }
  for(const [mat,positions] of triangles) {
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
    geo.computeVertexNormals();
    if(mat!==m.sash)mat.side=DoubleSide;
    g.add(geo,mat);
  }
}
