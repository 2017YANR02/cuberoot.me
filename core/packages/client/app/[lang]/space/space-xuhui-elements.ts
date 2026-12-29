import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { offset } from './space-xuhui-kit';
import { heading, mix, polar3 } from './space-xuhui-survey';

// The shared Plot palette keeps these small exterior details in one batch.
// Attach the West Bund shader once, so rails and oxidised service pieces use
// the same metre-scale grain as the larger authored surfaces.
function bindExteriorShader(p:Plot,role:'steel'|'rust') {
  const material=p.finishMaterial(role);
  if(!material.userData.spaceShaderKey) material.userData.spaceShaderKey=`xuhui-${role}-v1`;
}

// Small exterior assemblies share a local frame. u is along the facade,
// v is positive out into the street and y is always an absolute elevation.
export function facade(p:Plot,cx:number,cz:number,yaw=0) {
  bindExteriorShader(p,'steel');
  bindExteriorShader(p,'rust');
  const at=(u:number,h:number,v:number):Vec3=>{
    const [x,z]=offset(cx,cz,yaw,u,v);
    return [x,h,z];
  };
  const box=(k:string,u:number,y:number,v:number,w:number,h:number,d:number,a=0)=>{
    const [x,,z]=at(u,y,v);
    p.box(k,x,y,z,w,h,d,yaw+a);
  };
  const beam=(k:string,a:Vec3,b:Vec3,w:number,n=4,d=w)=>p.beam(k,at(...a),at(...b),w,n,d);
  const label=(k:string,text:string,u:number,h:number,v:number,w:number,dy:number,depth=.045)=>{
    const [x,,z]=at(u,h,v);
    p.text(k,text,x,h,z,w,dy,yaw,depth);
  };
  const pole=(k:string,u:number,v:number,y0:number,y1:number,w:number,n=8)=>{
    const [x,z]=offset(cx,cz,yaw,u,v);
    p.pole(k,x,z,y0,y1,w,n);
  };
  return {at,box,beam,pole,label};
}
export type Facade=ReturnType<typeof facade>;

// Compact wayfinding boards share the West Bund street-furniture frame. The
// Chinese line is larger, while the English line stays legible at a distance.
// Keep these as geometry-only details so callers can place them in a local
// parcel without adding UI labels or a texture dependency.
export function wayfindingSign(
  p:Plot,x:number,z:number,y:number,yaw:number,zh:string,en:string,
  width=2.86,height=1.04,
) {
  const f=facade(p,x,z,yaw);
  f.box('steel',0,y+height*.5,-.014,width+.16,height+.14,.116);
  f.box('azure',0,y+height*.5,.052,width,height,.032);
  f.label('chalk',zh,0,y+height*.63,.075,width*.86,height*.255,.018);
  f.label('chalk',en,0,y+height*.245,.075,width*.84,height*.155,.014);
  f.pole('steel',-.49,0,y-.01,y+.05,.044,6);
  f.pole('steel',.49,0,y-.01,y+.05,.044,6);
}

export function warningPlacard(
  p:Plot,x:number,z:number,y:number,yaw:number,zh:string,en:string,
  width=2.42,height=.78,
) {
  const f=facade(p,x,z,yaw);
  f.box('steel',0,y+height*.5,-.014,width+.13,height+.12,.106);
  f.box('signal',0,y+height*.5,.051,width,height,.031);
  f.label('chalk',zh,0,y+height*.62,.073,width*.87,height*.23,.017);
  f.label('chalk',en,0,y+height*.22,.073,width*.84,height*.14,.013);
}

export function numberPlate(
  p:Plot,x:number,z:number,y:number,yaw:number,number:string,
  width=.64,height=.49,
) {
  const f=facade(p,x,z,yaw);
  f.box('steel',0,y+height*.5,-.012,width+.1,height+.1,.094);
  f.box('chalk',0,y+height*.5,.047,width,height,.026);
  f.label('ink',number,0,y+height*.265,.066,width*.76,height*.39,.014);
}

export function steps(p:Plot,start:Point,end:Point,bottom:number,top:number,w:number,n:number,rails=true) {
  const {box,beam}=facade(p,...start,heading(start,end));
  const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  const depth=length/n,rise=(top-bottom)/n;
  // Solid risers and separate anti-slip edge inserts. Step bottoms are
  // slightly staggered below grade so coincident side faces never flicker.
  for(let j=0;j<n;j++) {
    const y=bottom+rise*(j+1),h=y-bottom+.19+j*.003;
    box('granite-pavers',(j+.5)*depth,y-h/2,0,depth+.002,h,w);
    box('seam',j*depth+.043,y+.004,0,.023,.008,w-.036);
    if(j%4===0)box('honey',j*depth-.009,y-.062,0,.017,.035,w-.127);
  }
  if(!rails)return;
  const m=Math.ceil(length/1.36);
  for(const s of [-1,1]){
    const v=s*(w/2-.147);
    for(const h of [.14,.48,.87]){
      beam('steel',[0,bottom+rise+h,v],[length,top+rise+h,v],h===.87?.049:.024,6);
      if(h>.8)for(const j of [0,1]){
        const u=length*j,y=(j?top:bottom)+rise+h;
        beam('steel',[u,y,v],[u+(j?.31:-.31),y,v],.049,7);
        beam('steel',[u+(j?.31:-.31),y,v],[u+(j?.31:-.31),y-.12,v],.049,7);
      }
    }
    for(let i=0;i<=m;i++){
      const u=length*i/m,y=mix(bottom,top,i/m);
      beam('steel',[u,y-.099,v],[u,y+.87+rise,v],.052,6);
    }
  }
}

export function slattedSeat(p:Plot,x:number,y:number,z:number,w=2.9,a=0,back=false){
  const {box}=facade(p,x,z,a);
  for(const s of [-1,1]){
    const u=s*(w/2-.28);
    box('liner',u,y+.213,0,.097,.413,.41);
    box('steel',u,y+.044,0,.18,.073,.58);
    if(back)box('liner',u,y+.63,-.247,.07,.49,.066);
  }
  for(let row=0;row<5;row++)box('plank',0,y+.445,-.238+.119*row,w,.074,.109);
  for(const s of [-1,1])box('liner',0,y+.374,s*.224,w-.13,.057,.048);
  if(back)for(let i=0;i<3;i++)box('plank',0,y+.587+i*.118,-.197,w,.107,.064);
}

export function pathLight(p:Plot,x:number,y:number,z:number,h:number,a=0) {
  const {box}=facade(p,x,z,a);
  p.pole('ink',x,z,y,y+.45,.161,8);
  p.taper('liner',[x,y+.33,z],[x,y+h,z],.123,.079,8);
  box('liner',0,y+h,.259,.235,.088,.683);
  box('light',0,y+h-.048,.319,.184,.033,.465);
  box('zinc',0,y+.48,0,.142,.041,.141);
}
export function utilityCover(p:Plot,x:number,y:number,z:number,r=.34) {
  bindExteriorShader(p,'steel');
  bindExteriorShader(p,'rust');
  p.band('ink',x,z,r,y+.011,.029,.037,32);
  p.band('steel',x,z,r-.037,y+.006,.04,.019,32);
  // Galvanised covers collect a pair of rusty arcs and eight barely raised
  // fasteners. Both details remain below the silhouette at walking distance.
  for(const [a,b] of [[-.47,.23],[2.67,3.37]] as const)
    p.band('rust',x,z,r-.059,y+.026,.016,.012,16,a,b);
  for(let i=0;i<8;i++) {
    const t=i*Math.PI/4;
    p.oval('steel',x+Math.cos(t)*(r-.109),y+.027,z+Math.sin(t)*(r-.109),.021,.011,.021,8);
  }
  for(let i=0;i<32;i++)p.tri('liner',[x,y+.01,z],polar3(x,z,r-.069,i*Math.PI/16,y+.01),polar3(x,z,r-.069,(i+1)*Math.PI/16,y+.01));
  for(let i=-2;i<=2;i++)p.box('seam',x,y+.017,z+i*.062,r,.012,.028);
}
