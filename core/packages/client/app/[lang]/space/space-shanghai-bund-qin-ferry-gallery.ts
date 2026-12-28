import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { back, pair, rect, terrace as base, third, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { print } from './space-shanghai-bund-qin-ferry-signs';
import type { Vec3 } from './space-state';

function wheel(k:FerryKit) {
  const {m,g,bar,box,disk}=k;
  const x=-2.552,z=-4.203;
  const tilt=.488,c=Math.cos(tilt),s=Math.sin(tilt);
  const p=(u:number,v:number,d:number):Vec3=>[x+u,base+1.146+c*v+s*d,z-s*v+c*d];
  box(m.iron,x,base+.053,z,.741,.106,.58);
  bar(m.teak,[x,base+.086,z],p(0,0,-.137),.27,.302,7);
  for(const dx of pair)bar(m.teak,[x+.096*dx,base+.302,z],p(dx*.225,-.311,-.132),.113,.151,6);
  for(const [r,t,d] of [[.513,.044,0],[.466,.016,.025],[.516,.012,.04],[.112,.022,.04]]){
    const geo=new THREE.TorusGeometry(r,t,6,32);
    g.add(geo.rotateX(-tilt),t>.023?m.teak:m.oak,p(0,0,d));
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const at=(r:number)=>p(r*Math.sin(a),r*Math.cos(a),0);
    bar(m.teak,at(.066),at(.72),.052,.053,7);
    bar(m.teak,at(.593),at(.695),.091,.092,8);
    bar(m.oak,at(.587),at(.61),.095,.095,8);
    bar(m.teak,at(.235),at(.382),.071,.071,6);
    g.add(new THREE.SphereGeometry(.049,8,5),m.teak,at(.708));
  }
  bar(m.teak,p(0,0,-.23),p(0,0,.087),.217,.217,12);
  g.add(new THREE.CircleGeometry(.108,16).rotateX(-tilt),m.oak,p(0,0,.09));
  g.add(new THREE.CircleGeometry(.049,10).rotateX(-tilt),m.teak,p(0,0,.091));
  // A route diagram in the footprint of the photographed interactive screen.
  box(m.black,x,base+1.524,-6.985,3.411,2.986,.172);
  box(m.navy,x,base+1.537,-6.889,3.219,2.823,.028);
  const bank=(u:number)=>-.138*Math.cos(2.681*u)-.097*u;
  for(let i=0;i<22;i++){
    const a=-1.6+3.2*i/22,b=-1.6+3.2*(i+1)/22;
    k.batch(m.sky).quad([x+a,base+1.184+bank(a),-6.868],[x+b,base+1.184+bank(b),-6.868],
      [x+b,base+1.895+bank(b),-6.868],[x+a,base+1.895+bank(a),-6.868]);
  }
  for(let j=0;j<8;j++) box(m.lamp,x-.349+.055*j,base+1.799-.093*j,-6.839,.02,.046,.016);
  for(const t of pair){
    const a=[x-.166+t*.226,base+1.478-t*.402,-6.827] as Vec3;
    g.add(new THREE.CircleGeometry(.072,12),m.amber,a);
    g.add(new THREE.CircleGeometry(.042,10),m.warm,[a[0],a[1],a[2]+.006]);
  }
  print(k,back,m.lamp,'QINHUANGDAO',x-.386,base+2.264,-6.847,1.733,.127);
  print(k,back,m.lamp,'QICHANGZHAN',x+.542,base+.684,-6.846,1.53,.126);
  box(m.red,x+2.15,base+1.24,-7.106,.391,.581,.237);
  box(m.trim,x+2.15,base+1.24,-6.97,.179,.06,.055);
  box(m.trim,x+2.15,base+1.24,-6.98,.06,.179,.055);
  for(const d of pair){
    disk(m.dark,x+d*1.984,base+.23,-6.281,.178,.454,.236);
    k.plant(x+d*1.984,base+.465,-6.281,.271);
  }
}

function books(k:FerryKit,f:Face,u:number,y:number,v:number,n:number,key:number) {
  const {m,plate}=k;
  const shades=[m.navy,m.red,m.wall,m.sky,m.teal,m.amber,m.iron,m.teak];
  const pitch=.277/n;
  for(let j=0;j<n;j++){
    const id=key+j*3;
    const width=pitch*.89,h=.212+(id%5)*.018;
    const p=u+(j-(n-1)/2)*pitch;
    plate(shades[(id*3)%8],f,p,y+h*.5,v,width,h,.161);
    const stripe=id%4===1?m.amber:m.trim;
    k.batch(stripe).quad(f(p-width*.34,y+.39*h,v+.082),f(p+width*.34,y+.39*h,v+.082),
      f(p+width*.34,y+.826*h,v+.082),f(p-width*.34,y+.826*h,v+.082));
  }
}

function curvedStack(k:FerryKit) {
  const {m,bar,batch,plate}=k;
  const x=3.344,z=1.916,h=base+2.437;
  const count=26,start=-3.014,step=2*Math.PI/count;
  const pos=(a:number,r:number,y:number):Vec3=>[x+Math.sin(a)*r,y,z+Math.cos(a)*r];
  for(let i=0;i<count;i++){
    const a=start+i*step,b=a+step;
    const f=localFace(x,z,-a);
    plate(m.oak,f,0,base+1.205,1.456,.024,2.413,.347);
    // The shelf partitions curl into the ceiling like the timbers of a hull.
    for(let j=0;j<5;j++){
      const p=j*Math.PI/10,q=(j+1)*Math.PI/10;
      const end=(d:number,r:number)=>pos(a,2.306-r*Math.cos(d),h+r*Math.sin(d));
      batch(m.oak).quad(end(p,.661),end(p,.856),end(q,.856),end(q,.661));
      batch(m.oak).quad(end(q,.65),end(q,.847),end(p,.847),end(p,.65));
      bar(m.oak,end(q,.665),end(p,.665),.018);
    }
    batch(m.wall).quad(pos(a,1.284,base),pos(b,1.284,base),pos(b,1.284,h),pos(a,1.284,h));
    const bay=localFace(x,z,-(a+b)/2);
    for(let row=0;row<=6;row++){
      const y=base+.038+row*.393;
      plate(m.oak,bay,0,y,1.451,.352,.029,.364);
      if(row===6||((i*13+row*7)%6)>3)continue;
      books(k,bay,0,y+.015,1.493,2+(i*3+row*5)%4,3*i+7*row);
    }
  }
  k.disk(m.oak,x,base+2.422,z,1.638,.079,1.638,26);
  k.disk(m.wall,x,base+1.25,z,1.27,2.491,1.268,26);
  for(const a of [-.61,.495,1.51]) {
    const [u,y,v]=pos(a,1.449,base+2.49);
    k.plant(u,y-.027,v,.119);
  }
}

function cabinet(k:FerryKit,f:Face) {
  const {m,plate}=k;
  plate(m.wall,f,0,base+1.365,0,4.887,2.72,.083);
  for(let j=0;j<=10;j++)plate(m.oak,f,(j-5)*.482,base+1.67,.201,.023,2.125,.286);
  for(let j=0;j<=4;j++){
    const h=base+.83+j*.433;
    plate(m.oak,f,0,h,.189,4.862,.027,.323);
    if(j===4)continue;
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.482;
      if((i+j)%3===0)books(k,f,x,h+.013,.23,4,j*8+i*5);
      if((i+j)%3===1) {
        plate((i+2*j)%2?m.teal:m.navy,f,x,h+.149,.22,.221,.277,.027);
        plate(m.wall,f,x,h+.177,.241,.182,.173,.013);
        plate(m.amber,f,x,h+.089,.245,.133,.022,.015);
      }
    }
  }
  plate(m.oak,f,0,base+.803,.325,4.965,.066,.721);
  for(let i=-3;i<=3;i++){
    const x=i*.641;
    plate(m.oak,f,x,base+.398,.555,.492,.071,.475);
    for(const s of pair)plate(m.oak,f,x+s*.222,base+.18,.551,.038,.372,.478);
  }
}

export function visitorGallery(k:FerryKit) {
  const {m,box,slab,bar}=k;
  slab(m.tile,rect(-7.389,7.389,-7.315,4.166),base+.018,.027);
  slab(m.tile,rect(-5.131,5.131,4.166,6.359),base+.018,.031);
  // Recessed squares are left clear below the soffit for the local lights.
  const height=third-.41;
  for(let i=-13;i<=13;i++){
    const z=5.917-Math.max(0,Math.abs(i)-9)*.382;
    box(m.oak,i*.515,height,(z-7.082)*.5,.022,.313,z+7.082);
  }
  for(let i=-12;i<=12;i++){
    const reduction=Math.max(0,i-8)*.919;
    box(m.oak,0,height-.014,i*.526-.391,13.897-reduction,.295,.024);
  }
  for(let i=-3;i<=3;i++)for(let j=-3;j<=2;j++) {
    const x=.2575+2.06*i,z=.398+2.104*j;
    if(j===2&&Math.abs(i)===3)continue;
    box(m.wall,x,third-.376,z,.337,.276,.334);
    box(m.warm,x,third-.543,z,.294,.058,.281);
  }
  for(const s of pair) {
    const x=s*1.02,z=-.37;
    box(m.oak,x,base+1.661,z,.514,3.295,.623);
    for(let i=-1;i<=1;i++){
      box(m.wall,x+i*.158,base+1.66,z+.32,.127,2.447,.016);
      box(m.wall,x+i*.158,base+1.66,z-.32,.127,2.447,.016);
    }
    for(let i=0;i<13;i++)box(m.oak,x,base+.565+i*.201,z,.532,.017,.681);
    box(m.oak,x,base+.471,z,1.384,.062,1.472);
    for(const d of pair){
      box(m.oak,x+d*.578,base+.222,z,.064,.446,1.343);
      box(m.oak,x+d*.403,base+.082,z,.462,.033,1.422);
      box(m.oak,x+d*.338,base+.243,z,.042,.357,1.472);
      box(m.oak,x,base+.083,z+d*.556,1.347,.035,.338);
    }
  }
  curvedStack(k);
  wheel(k);
  cabinet(k,localFace(-6.968,.324,-Math.PI/2));
  k.plant(5.93,base+.018,-4.165,.498);
  k.plant(-4.621,base+.018,5.374,.339);
  const desk=localFace(-3.621,2.896,0);
  for(const s of pair)box(m.teak,-3.621+s*1.253,base+.507,2.897,.107,1.018,.641);
  box(m.oak,-3.621,base+1.026,2.896,2.773,.081,.818);
  box(m.oak,-3.621,base+.543,3.175,2.428,.962,.097);
  print(k,desk,m.navy,'INFORMATION',0,base+.632,.337,1.967,.137);
  box(m.steel,-3.289,base+1.203,2.896,.086,.324,.077);
  box(m.dark,-3.289,base+1.426,2.896,.589,.378,.067);
  bar(m.dark,[-3.289,base+1.081,2.786],[-3.289,base+1.081,3.013],.196,.022);
  k.plant(-4.619,base+1.073,2.881,.142);
}
