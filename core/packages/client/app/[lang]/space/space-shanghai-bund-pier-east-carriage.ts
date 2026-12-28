import { CylinderGeometry } from 'three';
import type { Vec3 } from './space-state';
import { boarding as y, pair, type Pier } from './space-shanghai-bund-pier-east-kit';
import { endPivot } from './space-shanghai-bund-pier-east-tubes';

const carriage = 35.11;
const base = .198;

function bogie(k:Pier,side:number) {
  const {g,m,map,box,rod,disk} = k;
  const {face:f,angle} = map.main;
  const u=carriage,z=side*1.943;
  // Matching caster pairs under each leg, with a low axle and a steel
  // centre channel. The fork and rim rotate with the bridge in plan.
  const wheel=(x:number,r:number,h:number,dz:number,mat:typeof m.black,n=20)=>{
    const part=new CylinderGeometry(r,r,h,n).rotateX(Math.PI/2).rotateY(-angle);
    g.add(part,mat,f(x,base+.403,z+dz));
  };
  for(const s of pair){
    const x=u+s*1.021;
    for(const t of pair){
      wheel(x,.419,.187,t*.137,m.black);
      wheel(x,.276,.058,t*.239,m.alloy,18);
      wheel(x,.182,.041,t*.272,m.frame,18);
      wheel(x,.095,.078,t*.302,m.chrome,8);
    }
    box(f,[.807,.119,.575],[x,base+.905,z],m.steel);
    for(const t of pair){
      rod(f(x,base+.403,z+t*.287),f(x+.109*s,base+.894,z+t*.287),.093,m.alloy,4,.137);
      box(f,[.24,.063,.089],[x+.105*s,base+.838,z+t*.339],m.gold);
    }
    rod(f(x,base+.963,z),f(u+s*.206,base+1.932,z),.216,m.alloy,4,.265);
  }
  box(f,[3.179,.306,.537],[u,base+1.04,z],m.steel);
  for(const t of pair) {
    box(f,[3.004,.086,.07],[u,base+1.148,z+t*.283],m.white);
    for(const s of pair){
      const x=u+1.081*s;
      box(f,[.616,.154,.034],[x,base+.998,z+t*.277],m.gold);
      const stripe=(dx:number,dy:number)=>f(x+t*(dx+.41*dy),base+.998+dy,z+t*.298);
      for(let j=-1;j<=1;j++) {
        const a=.158*j;
        k.stock(m.black).quad(stripe(a-.042,-.076),stripe(a+.042,-.076),
          stripe(a+.042,.076),stripe(a-.042,.076));
      }
    }
    rod(f(u+t*1.418,base+1.1,z+.015),f(u+t*1.418,base+1.1,z+.327*side),.091,m.chrome,8);
  }
  const H=11.982, top=14.329;
  box(f,[.428,H-1.181,.424],[u,(H+1.181)/2,z],m.white);
  box(f,[.202,H-2.303,.113],[u,(H+2.303)/2,z+side*.212],m.steel);
  disk(f(u,H+.054,z),.308,.193,m.steel);
  disk(f(u,(H+top)/2,z),.111,top-H,m.chrome);
  disk(f(u,top+.027,z),.137,.097,m.steel);
  for(const h of [2.14,3.992,5.158,8.295,11.648]) {
    box(f,[.553,.166,.535],[u,h,z],m.alloy);
    for (const t of pair) rod(f(u+.159*t,h,z+side*.225),f(u+.159*t,h,z+side*.313),.071,m.chrome,6);
  }
  box(f,[.884,2.948,.295],[u,6.94,z-side*.265],m.steel);
  box(f,[.615,3.257,.159],[u,6.924,z-side*.471],m.alloy);
  box(f,[1.093,.364,.617],[u,y-.197,z-side*.27],m.white);
  box(f,[.901,.186,.496],[u,y+2.544,z-side*.332],m.steel);
  // Split hydraulic ram. Ribbed rubber boot protects the exposed screw.
  const x=u+.379;
  disk(f(x,7.062,z),.122,7.584,m.chrome);
  disk(f(x,4.336,z),.173,2.833,m.steel);
  disk(f(x,9.199,z),.166,3.541,m.boot);
  for(let i=0;i<25;i++) disk(f(x,7.536+i*.138,z),.196,.06,m.frame,10);
  rod(f(u,10.966,z),f(x+.133,10.966,z),.266,m.alloy);
  rod(f(u,3.121,z),f(x+.183,3.121,z),.237,m.steel);
  box(f,[.163,3.004,.697],[u-.264,2.933,z],m.alloy);
  for(let i=0;i<12;i++)
    rod(f(u-.365,2.038+i*.127,z-.241),f(u-.365,2.038+i*.127,z+.241),.04,m.frame);
}

function gantry(k:Pier) {
  const {m,map,stock,box,rod,disk} = k;
  const f=map.main.face;
  const u=carriage;
  for(const s of pair){
    bogie(k,s);
    const a=f(u-3.891,y-.347,s*.768),b=f(u-.471,y-.355,s*1.716);
    const chain:Vec3[]=[];
    for(let i=0;i<=18;i++){
      const t=i/18, sag=4*t*(1-t);
      chain.push([a[0]*(1-t)+b[0]*t,y-.347-sag*1.391,a[2]*(1-t)+b[2]*t]);
    }
    stock(m.black).chain(chain,.085,6);
    box(f,[.478,.364,.422],[u-.517,11.743,1.922*s],m.steel);
    rod(f(u,11.697,s*1.095),f(u,11.081,s*1.908),.093,m.steel);
  }
  box(f,[.42,.36,4.382],[u,11.82,0],m.alloy);
  box(f,[.483,.074,4.191],[u,11.627,0],m.steel);
  box(f,[.447,.183,3.475],[u,11.84,.007],m.white);
  rod(f(u,y-.448,-1.969),f(u,y-.448,1.969),.629,m.steel,4,.239);
  for(const s of pair) {
    disk(f(u-.316,12.095,s*1.766),.117,.149,m.frame,12);
    disk(f(u-.316,12.211,s*1.766),.088,.139,m.gold,12,.079);
  }
}

function condenser(k:Pier,x:number,s:number) {
  const {m,map,stock,box,rod}=k;
  const f=map.main.face,z=s*1.668;
  box(f,[1.079,1.736,.501],[x,y+1.47,z],m.white);
  for(const b of pair){
    rod(f(x+b*.434,y+.547,s*1.279),f(x+b*.434,y+.547,s*1.983),.11,m.steel);
    rod(f(x+b*.435,y+.156,s*1.313),f(x+b*.435,y+.536,s*1.873),.054,m.steel);
    for(const c of pair) {
      rod(f(x+b*.477,y+1.476+c*.685,z),f(x+b*.477,y+1.476+c*.685,s*1.962),.051,m.steel,8);
    }
    const h=y+1.463+b*.422;
    const at=(a:number,r:number,t:number)=>f(x+r*Math.cos(a),h+r*Math.sin(a),s*t);
    rod(f(x,h,s*1.925),f(x,h,s*1.957),.74,m.frame,24);
    for(let i=0;i<24;i++){
      const a=Math.PI*i/12,d=Math.PI/12;
      stock(m.black).triangle(f(x,h,s*1.954),at(a,.349,1.956),at(a+d*s,.349,1.956));
      rod(at(a,.364,1.967),at(a+d,.364,1.967),.036,m.steel,4);
      if(i%4===0){
        const p=at(a,.043,1.965),q=at(a,.314,1.968),r=at(a+s*.458,.294,1.969);
        stock(m.steel).triangle(p,q,r);
      }
    }
    for(let i=-5;i<=5;i++) {
      const w=Math.sqrt(.351**2-(i*.063)**2);
      rod(f(x-w,h+i*.063,s*1.984),f(x+w,h+i*.063,s*1.984),.014,m.chrome);
    }
  }
  for(let i=0;i<8;i++)rod(f(x-.551,y+.798+.181*i,s*1.51),f(x-.551,y+.798+.181*i,s*1.817),.056,m.steel);
  stock(m.black).chain([f(x+.365,y+2.322,z),f(x+.365,y+2.651,z),f(x+.29,y+2.749,z),
    f(x+.105,y+2.821,s*1.513),f(x+.085,y+2.821,s*1.176)],.061,6);
}

function net(k:Pier,x:number) {
  const {m,map,stock,rod}=k;
  const f=map.main.face;
  const point=(i:number,j:number):Vec3=>{
    const a=i/7-1,t=j/8,b=4*t*(1-t);
    const drop=(1.022+.344*Math.cos(a*Math.PI*1.86))*(1-.793*a*a);
    return f(x-.145-.596*t-.441*b,y-.26-drop*b-.19*t,a*(1.402-.221*b));
  };
  for(let j=0;j<=8;j++) {
    const path = Array.from({length:15},(_,i)=>point(i,j));
    stock(m.boot).chain(path,j%4?.014:.021,4);
    if(j<8)for(let i=0;i<15;i++)rod(point(i,j),point(i,j+1),i%7?.014:.023,m.black);
  }
  for(const s of pair) {
    rod(f(x-.18,y-.226,s*1.36),f(x-1.294,y-.527,s*1.137),.053,m.steel,6);
    for(let j=0;j<4;j++) {
      const u=x-.162-j*.26;
      rod(f(u,y-.313,s*1.103),f(u,y-.54,s*1.103),.035,m.chrome);
    }
  }
}

// Pleated hood at the end of the retracted bridge. The folded rubber
// ceiling projects beyond the floor lip. The closed barrier has depth
// and a sill to keep the unberthed end distinct from the open hall doors.
function hood(k:Pier) {
  const {m,map,box,stock,rod}=k;
  const {span,face:f}=map.main;
  const start=endPivot(span)+1.068;
  const folds=24;
  const mouth=span-.087;
  const at=(i:number,s:number,top:boolean,lining=false):Vec3=>{
    const t=i/folds, pleat=lining?-.103:i%2?.062:0;
    const u=start+(mouth-start-(top?-.203:.09))*t;
    const z=1.369+.224*t+pleat;
    const h=(top?y+2.798+.493*t+pleat:y-.13+.122*t);
    return f(u,h,z*s);
  };
  for(let i=0;i<folds;i++){
    const outside=i%2?m.steel:m.boot;
    for(const s of pair){
      const a=at(i,s,false),b=at(i+1,s,false),c=at(i+1,s,true),d=at(i,s,true);
      if(s===1) stock(outside).quad(a,b,c,d);
      else stock(outside).quad(a,d,c,b);
      const e=at(i,s,false,true),p=at(i+1,s,false,true),q=at(i+1,s,true,true),r=at(i,s,true,true);
      if(s===1) stock(m.boot).quad(e,r,q,p);
      else stock(m.boot).quad(e,p,q,r);
      if(i%2) {
        rod(a,d,.023,m.alloy);
        rod(a,at(i+1,s,false),.097,m.chrome,8);
      }
    }
    stock(outside).quad(at(i,-1,true),at(i,1,true),at(i+1,1,true),at(i+1,-1,true));
    stock(m.boot).quad(at(i,-1,true,true),at(i+1,-1,true,true),at(i+1,1,true,true),at(i,1,true,true));
  }
  for(const s of pair) {
    const z=s*1.191;
    rod(at(folds,s,false),at(folds,s,true),.16,m.black);
    rod(f(mouth-.493,y+.048,z),f(mouth-.493,y+1.247,z),.078,m.gold,8);
    rod(f(mouth-.493,y+1.193,z),f(mouth-1.223,y+1.193,z),.065,m.gold,8);
    rod(f(mouth-1.223,y-.039,z),f(mouth-1.223,y+1.205,z),.069,m.gold,8);
    box(f,[.131,.056,.131],[mouth-1.223,y+.03,z],m.steel);
    box(f,[.075,.094,.075],[mouth-1.223,y+1.17,z],m.gold);
    rod(f(mouth-1.224,y+1.153,z),f(start,y+1.018,s*1.068),.054,m.chrome,8);
    box(f,[.189,.084,.057],[mouth-.723,y+2.693,s*1.226],m.warm);
    box(f,[.155,.892,.347],[mouth-.829,y+2.281,1.307*s],m.frame);
    box(f,[.074,.757,.137],[mouth-.717,y+2.283,z],m.alloy);
    for(let i=0;i<6;i++)rod(f(mouth-.671,y+2.028+i*.109,z-.059),f(mouth-.671,y+2.028+i*.109,z+.059),.027,m.frame);
  }
  rod(at(folds,-1,true),at(folds,1,true),.183,m.black);
  box(f,[.28,.317,3.274],[mouth-.206,y-.138,0],m.steel);
  box(f,[.27,.107,3.204],[mouth-.201,y+.021,0],m.black);
  box(f,[.066,.819,2.353],[mouth-.541,y+.679,0],m.ink);
  for(let i=0;i<3;i++)rod(f(mouth-.494,y+.313+i*.426,-1.199),f(mouth-.494,y+.313+i*.426,1.199),.071,m.gold,8);
  for(let i=-4;i<=4;i++)box(f,[.019,.097,.147],[mouth-.584,y+.679,.254*i],m.gold);
  box(f,[.503,.21,1.277],[mouth-1.15,y+2.951,0],m.frame);
  box(f,[.465,.081,1.233],[mouth-1.15,y+2.831,0],m.light);
  net(k,mouth);
}

export function carriageDetails(k:Pier) {
  gantry(k);
  condenser(k,38.281,-1);
  hood(k);
}
