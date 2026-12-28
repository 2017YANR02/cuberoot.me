import { eastWall, end, galleryX, halfX, halfZ, pair, pi, rectangle, start, threshold, westWall, type Frame, type Gallery } from './space-shanghai-bund-28-gallery-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Clip the alternating courses to a narrow timber border. Diagonal boards
// meet the straight fireplace hearth and both stone door sills at floor level.
function clip(poly:Plan,axis:0|1,limit:number,sign:number) {
  const result:Plan=[];
  for(const [i,a] of poly.entries()) {
    const b=poly[(i+1)%poly.length],da=sign*a[axis]-limit,db=sign*b[axis]-limit;
    if(da<=0)result.push(a);
    if(da*db<0) {
      const t=da/(da-db);
      result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return result;
}

function parquet(k:Gallery) {
  const {m}=k;
  const f=k.frame();
  f.flat(m.teak,0,-.001,0,halfX*2,halfZ*2);
  const n=5,pitch=.102,q=pitch*Math.SQRT1_2;
  function slat(a:number,b:number,horizontal:boolean) {
    const w=horizontal?n:1,d=horizontal?1:n;
    const cx=(a-b+(w-d)/2)*q,cz=(a+b+(w+d)/2)*q;
    if(Math.abs(cx)>halfX+.21||Math.abs(cz)>halfZ+.21)return;
    if(Math.abs(cx)<1.446&&Math.abs(cz)<1.645)return;
    let points=rectangle(a+w/2,b+d/2,w-.017,d-.017).map(([x,z]):Point=>[(x-z)*q,(x+z)*q]);
    for (const s of pair) {
      points=clip(points,0,halfX-.075,s);
      points=clip(points,1,halfZ-.072,s);
    }
    const verts=points.map(([x,z]):Vec3=>[x,.001,z]);
    const finish=Math.sin(a*5.945+b*4.139)>(horizontal ? .417:-.422)?m.oak:m.parquet;
    for(let i=2;i<verts.length;i++)f.facet(finish,verts[0],verts[i],verts[i-1]);
  }
  for(let v=-56;v<=56;v++)for(let j=-6;j<=6;j++) {
    slat(2*j*n-v,v,true);
    slat(v,2*j*n+n-v,false);
  }
  for(const s of pair) {
    f.flat(m.oak,s*(halfX-.037),.001,0,.074,2*halfZ);
    f.flat(m.parquet,0,.001,s*(halfZ-.0355),2*halfX-.152,.071);
  }
}

function rug(k:Gallery) {
  const {m}=k;
  const f=k.frame();
  const w=3.596,d=3.956;
  f.box(m.indigo,0,.0083,0,w,.014,d);
  f.flat(m.carpet,0,.016,0,w-.223,d-.223,.28);
  for(const s of pair) {
    for(const [t,size] of [[.024,.012],[.063,.048],[.102,.016],[.192,.012]]) {
      const mat=t===.063?m.lilac:m.cloth;
      f.flat(mat,s*(w/2-t),.017,0,size,d-2*t+size);
      f.flat(mat,0,.017,s*(d/2-t),w-2*t-size,size);
    }
  }
  // Tiled field of alternating four-lobed medallions. The shared rug
  // material supplies the much smaller woven flowers between these.
  for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++) {
    const u=.382*i,v=.369*j;
    for(let n=0;n<4;n++) {
      const t=f.at(u,0,v,n*pi/2+((i+j)%2)*pi/4);
      t.quad(m.lilac,[0,.018,.122],[.034,.018,.069],[0,.018,.018],[-.034,.018,.069]);
      t.facet(m.cloth,[-.012,.0184,.073],[0,.0184,.095],[.012,.0184,.073]);
      if((i+j)%2===0) {
        for(const s of pair) {
          t.quad(m.lilac,[s*.073-.009,.018,.115],[s*.073+.005,.018,.125],
            [s*.104+.009,.018,.095],[s*.104-.005,.018,.087]);
        }
        t.quad(m.lilac,[-.054,.0183,.11],[-.049,.0183,.118],[.006,.0183,.158],[-.008,.0183,.136]);
        t.quad(m.lilac,[.054,.0183,.11],[.008,.0183,.136],[-.006,.0183,.158],[.049,.0183,.118]);
      }
    }
  }
}

function border(k:Gallery,f:Frame,span:number) {
  const {m}=k;
  const count=Math.round(span/.194),pitch=span/count;
  for(const s of pair)f.flat(m.black,0,.0023,s*.092,span,.013);
  // A continuous Greek key, with separated horizontal and vertical runs
  // at the same height. The right leg meets the next key at the lower rail.
  const rule=.0234;
  for(let i=0;i<count;i++) {
    const a=-span/2+i*pitch;
    const x=a+.024,mid=a+pitch/2,far=a+pitch-.029;
    for(const [l,r,z] of [[x,far,.0615],[mid,far,.004],[mid,x+pitch,-.0615]]) {
      f.flat(m.black,(l+r)/2,.0024,z,r-l+rule,rule);
    }
    f.flat(m.black,x,.0024,0,rule,.123-rule);
    f.flat(m.black,mid,.0024,-.02875,rule,.0655-rule);
    f.flat(m.black,far,.0024,.03275,rule,.0575-rule);
  }
}

function mosaic(k:Gallery) {
  const {frame,m}=k;
  const f=frame(galleryX,0,0);
  const w=eastWall-westWall,l=threshold-start,mid=(threshold+start)/2;
  f.flat(m.marble,0,0,(end+start)/2,w,end-start,.287);
  for(const s of pair) {
    border(k,f.at(s*.786,0,mid,s*pi/2),l-.397);
    border(k,f.at(0,0,mid+s*(l/2-.099),s>0?pi:0),1.76);
  }
  for(let i=0;i<13;i++)for(let j=0;j<114;j++) {
    const z=start+.274+j*.106+.018*Math.cos(i*2.135+j*7.391);
    const h=Math.sin((i+1)*61.141+j*53.123);
    const x=(i-6)*.103+.019*Math.sin(j*1.682+i*.891);
    const size=h>.311 ? .011:.015;
    f.flat(h>.56?m.teak:h<-.615?m.black:m.ivory,x,.0015,z+h*.016,size,size);
    if((i+j)%4===0)f.flat(m.ivory,x+.031,.0014,z+.038,.022,.022);
  }
}

export function flooring(k:Gallery) {
  parquet(k);
  rug(k);
  mosaic(k);
}
