import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import { at, bays, both, depth, frame, half, pitch, type Hall } from './space-shanghai-bund-communications-hall-kit';

// A round structural pier is dressed in four flat marble slips. The narrow
// dark corners and deep plinth are particularly clear in the restored hall.
function marblePier(k:Hall,x:number,d:number) {
  const {hall:f,m,slab,box,round,sheet}=k;
  function chamfer(r:number):Plan {
    const t=r*.684;
    return [[-r,-t],[-t,-r],[t,-r],[r,-t],[r,t],[t,r],[-t,r],[-r,t]]
      .map(([u,v])=>[x+u,d+v]);
  }
  slab(f,chamfer(.344),-.018,.211,m.black);
  slab(f,chamfer(.318),.19,.062,m.bronze);
  slab(f,chamfer(.299),.247,.052,m.black);
  round(f,x,.274,d,.263,1.374,m.clay,.263,12);
  round(f,x,1.643,d,.261,2.278,m.walnut,.261,12);
  slab(f,chamfer(.284),3.823,.243,m.lime);
  slab(f,chamfer(.321),4.048,.159,m.lime);
  for(let j=0;j<4;j++) {
    const a=frame(f,x,d,j*Math.PI/2);
    box(a,0,.291,-.237,.303,3.55,.085,m.amber);
    for(const sign of both) {
      sheet(a,sign*.139,.32,-.281,.011,3.49,m.gold);
      sheet(a,sign*.157,.297,-.261,.012,3.52,m.bronze);
    }
    for(const y of [1.5,2.684]) sheet(a,0,y,-.282,.293,.006,m.bevel);
    box(a,0,3.788,-.237,.17,.11,.089,m.brass);
    sheet(a,0,3.817,-.284,.068,.052,m.bronze);
  }
}

function haunch(k:Hall,f:Face,x:number,d:number) {
  // Triangular springers on both sides of each pier.
  const {g,m}=k;
  const edge=new THREE.Shape();
  edge.moveTo(-.982,4.294); edge.lineTo(-.982,4.222);
  edge.lineTo(-.247,3.892); edge.lineTo(.247,3.892);
  edge.lineTo(.982,4.222); edge.lineTo(.982,4.294); edge.closePath();
  onFace(g,f,new THREE.ExtrudeGeometry(edge,{depth:.435,bevelEnabled:false}).translate(x,0,-d-.2175),m.lime);
}

export function coffer(k:Hall,f:Face,x:number,d:number,width:number,span:number,base=4.531) {
  const {box,tile,m}=k;
  // Recessed opal is split by an H-shaped bronze glazing bar. Use separate
  // return, perimeter and centre surfaces so the glass has a warm edge.
  const w=width*.63,l=span*.583;
  box(f,x,base-.082,d,width-.28,.094,span-.26,m.bevel);
  box(f,x,base-.112,d,width-.371,.041,span-.326,m.lime);
  box(f,x,base-.146,d,w+.164,.038,l+.141,m.sand);
  tile(f,x,base-.149,d,w+.053,l+.053,m.bronze,true);
  tile(f,x,base-.153,d,w,l,m.warm,true);
  tile(f,x,base-.157,d,w-.116,l-.103,m.opal,true);
  for(const s of both) tile(f,x+s*.328*w,base-.164,d,.025,l,m.bronze,true);
  tile(f,x,base-.165,d,.656*w,.022,m.bronze,true);
}

export function spot(k:Hall,f:Face,x:number,y:number,d:number) {
  const {g,m}=k;
  g.add(new THREE.CircleGeometry(.106,12).rotateX(Math.PI/2),m.bronze,at(f,x,y,d));
  g.add(new THREE.CircleGeometry(.079,12).rotateX(Math.PI/2),m.opal,at(f,x,y-.005,d));
}

export function nave(k:Hall) {
  const {hall:f,m,box}=k;
  for(const x of [-5.145,-2.07,2.07,5.145]) {
    box(f,x,4.206,depth/2,.356,.339,depth,m.lime);
    box(f,x,4.171,depth/2,.291,.039,depth-.02,m.sand);
    box(f,x,4.155,depth/2,.224,.023,depth-.021,m.lime);
    for(let j=0;j<bays;j++) {
      const d=j*pitch;
      marblePier(k,x,d);
      if(Math.abs(x)<3) haunch(k,f,x,d);
      haunch(k,frame(f,x,d,Math.PI/2),0,0);
    }
  }
  for(let j=0;j<2*bays;j++) {
    const d=j*pitch/2;
    box(f,0,j%2?4.314:4.237,d,2*half,j%2?.225:.302,j%2?.158:.317,m.lime);
    box(f,0,j%2?4.301:4.212,d,2*half-.01,.024,j%2?.104:.265,m.sand);
    for(const x of [-3.6075,0,3.6075]) coffer(k,f,x,d+pitch/4,x===0?3.678:2.733,pitch/2);
  }
}

export function foyerCeiling(k:Hall) {
  const {foyer:f,m,box,stairs}=k;
  for(const d of [10.615,12.739,14.863,16.987]) {
    for(const x of [-8.885,-5.39,-1.93,1.54]) coffer(k,f,x,d,3.42,2.09);
    box(f,-3.465,4.273,d-1.039,14.509,.264,.164,m.lime);
  }
  for(const x of [-7.13,-3.66,-.198]) {
    box(f,x,4.226,13.753,.276,.307,8.695,m.lime);
    box(f,x,4.191,13.749,.209,.048,8.643,m.sand);
  }
  for(const d of [1.562,3.794,6.026,8.258]) {
    for(const x of [-8.94,-5.987]) coffer(k,f,x,d,2.936,2.158);
    box(f,-7.465,4.288,d+1.102,6.532,.25,.177,m.lime);
  }
  box(f,-7.46,4.23,4.835,.28,.305,9.179,m.lime);
  // The original stair box ends below the banking-hall ceiling.
  box(f,0,3.259,8.522,7.579,1.291,1.481,m.lime);
  box(f,0,3.198,8.546,7.561,.082,1.512,m.bevel);
  box(f,0,3.141,8.559,7.567,.068,1.541,m.lime);
  for(const x of [-2.451,0,2.451]) spot(k,f,x,3.135,8.816);
  for(const d of [1.952,4.129,6.306]) coffer(k,stairs,0,d,2.924,2.024,6.503);
  for(const x of [-3.63,3.63]) {
    box(stairs,x,6.411,4.11,.567,.098,6.643,m.lime);
    box(stairs,x,6.356,4.113,.438,.064,6.601,m.sand);
    for(const d of [1.804,3.93,6.056]) spot(k,stairs,x,6.351,d);
  }
}
