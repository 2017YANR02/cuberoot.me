import * as THREE from 'three';
import { spanDeck } from './space-shanghai-walkway';
import { front, pair, pontoon, rect, street, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { print } from './space-shanghai-bund-qin-ferry-signs';
import type { Vec3 } from './space-state';

const apron=15.364, floatEdge=39.642, south=49.009;

export function lifeRing(k:FerryKit,x:number,y:number,z:number,heading=0) {
  const {m,g}=k;
  for(let j=0;j<8;j++) {
    const a=Math.floor(j/2)*Math.PI/2;
    const geometry=new THREE.TorusGeometry(.311,.064,5,j%2?5:2,j%2?Math.PI/2-.302:.302);
    geometry.rotateZ(a+(j%2?.302:0)).rotateY(heading);
    g.add(geometry,j%2?m.red:m.trim,[x,y,z]);
  }
}

function bridge(k:FerryKit,x:number,r:number) {
  const {g,m,guard,bar,batch}=k;
  const at=(t:number,d:number,h=0):Vec3=>[x+d,street+(pontoon-street)*t+h,apron+(floatEdge-apron)*t];
  spanDeck(g,m.zinc,[at(0,r),at(1,r)],[at(0,-r),at(1,-r)],.317);
  for(const s of pair) {
    const edge=s*(r-.104);
    guard([at(0,edge),at(1,edge)],m.steel,1.021,2.051,m.zinc,3);
    bar(m.iron,at(0,s*r,-.207),at(1,s*r,-.207),.183,.47);
    bar(m.amber,at(0,s*(r-.248),.008),at(1,s*(r-.248),.008),.092,.009);
    bar(m.sky,at(0,edge,2.476),at(1,edge,2.476),.125,.173);
    for(let j=0;j<=8;j++){
      const t=j/8;
      bar(m.zinc,at(t,edge,.006),at(t,edge,2.474),.126);
      bar(m.iron,at(t,edge,1.951),at(t,edge*.745,2.63),.054);
      if(j<8){
        bar(m.iron,at(t,edge,.117),at((j+.5)/8,edge,.915),.083);
        bar(m.iron,at((j+.5)/8,edge,.915),at(t+.125,edge,.117),.083);
      }
      if(j%2===1)bar(m.lamp,at(t-.034,edge*.628,2.698),at(t+.034,edge*.628,2.698),.068,.047);
    }
  }
  const hoop=(t:number,h:number):Vec3[]=>Array.from({length:11},(_,i)=>{
    const p=(i-5)/5;
    return at(t,p*r,2.497+.568*(1-p*p)+h);
  });
  spanDeck(g,x===0?m.trim:m.sky,hoop(0,0),hoop(1,0),.046);
  for(let i=0;i<=8;i++)batch(m.steel).chain(hoop(i/8,-.079),.051);
  for(let j=-2;j<=2;j++) {
    const p=j*.338,h=2.497+.568*(1-p*p);
    bar(m.iron,at(0,p*r,h-.094),at(1,p*r,h-.094),.042,.051);
  }
  for(let j=1;j<20;j++)bar(m.iron,at(j/20,-r+.293,.006),at(j/20,r-.293,.006),.024,.008);
}

function moorings(k:FerryKit) {
  const {m,disk,guard,box,bar}=k;
  for(const s of pair){
    const x=s*10.152;
    guard([[x,pontoon,floatEdge+.224],[x,pontoon,south-.254],[s*7.674,pontoon,south-.254]],m.steel);
    guard([[x,pontoon,floatEdge+.224],[s*8.092,pontoon,floatEdge+.224]],m.steel);
    for(const z of [40.345,47.966]) {
      const a=x+s*.72;
      disk(m.iron,a,1.156,z,.3,3.963,.29,12);
      disk(m.trim,a,3.183,z,.317,.125,.301);
      disk(m.red,a,2.927,z,.302,.124);
      disk(m.warm,a,3.351,z,.101,.197,.105,8);
      for(const y of [.461,.859])box(m.black,x+s*.49,y,z,1.053,.211,.868);
    }
    for(const z of [42.232,43.095]) {
      const a=x-s*.638;
      disk(m.dark,a,pontoon+.241,z,.104,.429,.101);
      disk(m.iron,a,pontoon+.479,z,.177,.057);
      disk(m.black,a,pontoon+.051,z,.225,.102);
    }
    for(let j=0;j<6;j++){
      const z=40.166+j*1.56;
      box(m.black,x+s*.353,.594,z,.217,.696,.57);
      box(m.amber,x+s*.343,.966,z,.195,.069,.567);
    }
    const a=s*2.09;
    lifeRing(k,a,pontoon+.622,48.602);
    for(const t of pair)bar(m.steel,[a+.173*t,pontoon+.317,48.666],[a+.173*t,pontoon+.464,48.871],.037);
  }
  guard([[-3.831,pontoon,south-.18],[3.831,pontoon,south-.18]],m.steel,1.022,1.889);
  box(m.steel,0,pontoon+.246,48.643,1.503,.489,.414);
  disk(m.iron,0,pontoon+.927,48.643,.057,1.486,.072,8);
  disk(m.led,0,pontoon+1.537,48.643,.127,.262,.183);
  disk(m.dark,0,pontoon+1.696,48.643,.199,.054,.206);
  disk(m.steel,0,pontoon+1.748,48.643,.207,.077,.047);
}

export function riverLanding(k:FerryKit) {
  const {m,box,slab,guard,bar}=k;
  slab(m.tile,rect(-8.24,10.001,7.745,apron),street,.431);
  for(const x of [-2.736,2.736])guard([[x,street,7.756],[x,street,apron-.023]],m.zinc,.999,1.524);
  for(const s of pair)guard([[s*8.112,street,7.879],[s*8.112,street,apron-.054]],m.steel);
  for(const x of [-5.45,5.45])bridge(k,x,2.522);
  bridge(k,0,2.647);
  // The raw city water polygon follows the straight outer quay edge. Leave
  // the land-side trusses above the existing base and place the hull offshore.
  slab(m.iron,rect(-10.277,10.277,floatEdge+.08,south-.035),pontoon-.099,1.273);
  slab(m.brick,rect(-10.412,10.412,floatEdge,south),pontoon,.165);
  for(const u of [-9.946,-4.019,4.019,9.946]){
    for(const v of [40.01,48.102]){
      box(m.steel,u,pontoon+1.552,v,.171,3.129,.182);
      box(m.iron,u,pontoon+.32,v,.228,.641,.244);
      bar(m.iron,[u,pontoon+2.419,v],[u,pontoon+3.052,v+(v>44?-1:1)*.818],.088);
    }
    box(m.iron,u,4.096,44.234,.188,.194,8.936);
  }
  const roofY=pontoon+3.217;
  const span=(x:number):Vec3[]=>[[x,roofY,44.137-4.398],[x,roofY+.438,44.137],[x,roofY,44.137+4.398]];
  spanDeck(k.g,m.zinc,span(10.483),span(-10.483),.132);
  for(const s of pair){
    box(m.iron,0,roofY-.076,44.137+s*4.32,20.992,.22,.119);
    box(m.lamp,0,roofY-.114,44.137+s*4.241,20.944,.039,.054);
  }
  for(let i=-6;i<=6;i++) {
    const x=i*1.698;
    k.batch(m.steel).chain([[x,roofY+.024,39.766],[x,roofY+.45,44.137],[x,roofY+.024,48.51]],.059);
  }
  for(const x of [-5.593,5.593]){
    const v=40.036;
    box(m.navy,x,3.643,v,2.575,.589,.095);
    print(k,front,m.trim,'其昌栈',-x,3.754,-v+.062,1.022,.23);
    print(k,front,m.trim,'QICHANGZHAN',-x,3.482,-v+.063,1.615,.117);
    for(const d of pair)box(m.zinc,x+d*.993,4.1,v,.031,.419,.03);
    box(m.amber,x,pontoon+.007,48.376,3.34,.013,.078);
    // Two small hinged tongues bridge the fender gap at the stationary ferry.
    box(m.steel,x,pontoon-.013,49.203,3.18,.086,.68);
    for(let j=0;j<8;j++)box(m.iron,x+(j-3.5)*.383,pontoon+.035,49.203,.024,.01,.659);
  }
  moorings(k);
}
