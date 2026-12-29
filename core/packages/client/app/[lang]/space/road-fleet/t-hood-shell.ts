import * as THREE from 'three';
import { bead, finish, samples, skin } from '../cybercab/shell-surface';
import type { RoadKit, XYZ } from './kit';

// 6R Series brochure JD1448, pp. 7, 8, 12 and 45. The bonnet, the radiator
// screen and the lamp carriers meet along the same rolled front edge.
const nose=-2.026, cowl=-.35;
const run=(z:number)=>THREE.MathUtils.clamp((z-nose)/(cowl-nose),0,1);
const width=(z:number)=>.433+.105*(1-(1-run(z))**2.45);
const shoulder=(z:number)=>1.635+.178*(1-(1-run(z))**2.05);
const waist=(z:number)=>.939+.493*(1-Math.exp(-((Math.max(z-nose,0)/.46)**1.5)));
const lerp=THREE.MathUtils.lerp;
const smooth=(n:number)=>THREE.MathUtils.smoothstep(n,0,1);
const arch=(u:number)=>.126*(1-u*u);
const lip: [number,number][]=[[0,0],[.008,.013],[.022,.021],[.053,.021],[.065,.011],[.068,0]];

// u spans the grille from left to right, v runs down from the lamp brow.
export function front(u:number,v:number,relief=0):XYZ {
  return [u*(width(nose)-.016*v),lerp(shoulder(nose),waist(nose),v),
    nose-arch(u)+.114*v-relief];
}

function top(u:number,z:number):XYZ {
  const roll=Math.sqrt(1-(1-Math.min(1,(z-nose)/.056))**2);
  const rise=.24*roll+.76*(1-Math.exp(-(z-nose)/.355));
  const crown=.117*(1-.14*u*u-.86*u**12);
  const swage=.015*Math.exp(-(((Math.abs(u)-.702)/.081)**2));
  return [width(z)*u,shoulder(z)+(crown+swage)*rise,
    z-(arch(u)+.039*(1-u**8))*(1-smooth((z-nose)/.66))];
}

// The two windows and the vertical panel joint lean forward together.
function cheek(s:number,z:number,v:number,d=0):XYZ {
  const offset=.114*(1-smooth((z-nose)/.47))-.071*smooth((z+1.888)/.4)*(1-smooth((z+1.02)/.5));
  const inset=.016+.042*smooth((z-nose)/.655);
  return [s*(width(z)-inset*v+d),lerp(shoulder(z),waist(z),v),z+v*offset];
}

function skirt(s:number,z:number,v:number,d=0):XYZ {
  const [x,y,t]=cheek(s,z,1);
  // Scallop the lower returns around the axle casting, saddle tanks and
  // the right-side exhaust flex coupling. The waist remains continuous.
  const axle=.252*smooth((z+1.723)/.126)*(1-smooth((z+1.307)/.242));
  const tank=.391*smooth((z+.54)/.134);
  const pipe=s>0?.528*smooth((z+.753)/.124)*(1-smooth((z+.44)/.095)):0;
  const base=.759+.026*smooth((z+1.95)/.6)+axle+Math.max(tank,pipe);
  const tuck=.011+.03*smooth((z+1.99)/.63);
  return [x+s*(d-v*tuck),lerp(y-.006,base,v),lerp(t,z+.106*(1-smooth((z-nose)/.7)),v)];
}

function welt(s:number,z:number,drop:number,d:number):XYZ {
  return skirt(s,z,drop/(waist(z)-.006-skirt(s,z,1)[1]),d);
}

function perforatedSteel(enamel?:THREE.MeshStandardMaterial) {
  // A tile of punched sheet. Mipmaps keep it quiet from the driving camera.
  const data=new Uint8Array(32*32*4);
  for(let j=0;j<32;j++) for(let i=0;i<32;i++) {
    const x=(i+(j<16?0:8))%16-7.5, y=j%16-7.5;
    const r=Math.hypot(x,y);
    const shade=enamel?(r<4?66:r<5?196+y*6:235):(r<6?13:r<7?49+y*3:45);
    data.set([shade,shade+3,shade+5,255],4*(j*32+i));
  }
  const map=new THREE.DataTexture(data,32,32);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(enamel?13:35,enamel?25:29);
  map.anisotropy=4;
  map.colorSpace=THREE.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const steel=new THREE.MeshStandardMaterial({map,metalness:.28,roughness:.52,side:THREE.DoubleSide});
  // The constructor copies colors. Share the live paint color on the upper screens.
  if(enamel) steel.color=enamel.color;
  return steel;
}

function upperScreens(k:RoadKit,group:THREE.Group) {
  const screen=perforatedSteel(k.paint);
  const us=samples(0,1,k.ride?7:16),vs=samples(0,1,k.ride?9:24);
  for(const s of [-1,1]) {
    const point=(u:number,v:number):XYZ=>{
      const edge=.64-.053*(2*v-1)**8;
      const [x,y,z]=top(s*lerp(.034,edge,u),lerp(-1.901,-1.348,v));
      return [x,y+.004,z];
    };
    skin(group,screen,vs.map(v=>us.map(u=>point(u,v))),[0,1,0]);
    // Pressed returns to either side of the narrow central spine.
    for(const i of [0,1]) {
      bead(group,k.paint,vs.map(v=>point(i,v)),.004,5);
      bead(group,k.paint,us.map(u=>point(u,i)),.004,5);
    }
  }
}

function crown(k:RoadKit,bonnet:THREE.Group) {
  const zRows=[nose,-2.024,-2.016,-1.998,-1.97,-1.922,-1.866,...samples(-1.83,cowl,k.ride?8:30)];
  const cross=samples(-1,1,k.ride?20:60);
  skin(bonnet,k.paint,zRows.map(z=>cross.map(u=>top(u,z))),[0,1,0]);
  upperScreens(k,bonnet);
  skin(bonnet,k.black,[0,.015].map(d=>cross.map(u=>{
    const [x,y,z]=top(u,nose);
    return [x,y-d,z+d*.18] as XYZ;
  })),[0,0,-1]);
  skin(bonnet,k.black,[cross.map(u=>top(u,nose)),cross.map(u=>front(u,.015))],[0,-1,0]);
  // The firewall and the seal stay with the scuttle. The crown has an open
  // back with a small return, so no bulkhead can swing through the engine.
  const fixed=k.part('bonnet');
  const panel=[cross.map(u=>top(u,cowl)),cross.map(u=>cheek(u,cowl,0)),
    cross.map(u=>cheek(u,cowl,1)),cross.map(u=>skirt(u,cowl,.328))];
  const back=panel.map(row=>row.map(([x,y])=>[x,Math.min(1.905,y-.016),-.264] as XYZ));
  skin(fixed,k.black,back,[0,0,1]);
  if(!k.ride) skin(fixed,k.rubber,back,[0,0,-1]);
  for(const s of [-1,1]) {
    const edge=panel.slice(1).map(row=>row[s<0?0:cross.length-1]);
    skin(fixed,k.rubber,[-.264,cowl+.004].map(t=>edge.map(([x,y])=>[x,y,t] as XYZ)),[s,0,0]);
  }
  skin(fixed,k.rubber,[0,.55,1].map(v=>cross.map(u=>{
    const [x,y]=top(u,cowl);
    const notch=.015*(1-smooth((Math.abs(Math.abs(x)-.257)-.024)/.044));
    return [x,Math.min(1.905,y-.016)-.002*v,lerp(-.264,cowl+.011+notch,v)] as XYZ;
  })),[0,1,0]);
  bead(bonnet,k.rubber,cross.map(u=>top(u,cowl)),.009);
  if(k.ride) return;
  // The inside and the folded return are visible when the hood is lifted out.
  const lining=finish(0x233527,.21,.66);
  const inside=(u:number,z:number):XYZ=>{
    const [x,y,t]=top(u,z);
    return [x*.98,y-.016,t+.004];
  };
  skin(bonnet,lining,zRows.map(z=>cross.map(u=>inside(u,z))),[0,-1,0]);
  skin(bonnet,k.paint,[cross.map(u=>top(u,cowl)),cross.map(u=>inside(u,cowl))],[0,0,1]);
  for(const z of [-1.82,-1.16,-.37])
    bead(bonnet,lining,samples(-.94,.94,32).map(u=>inside(u,z)),.012,8);
  for(const s of [-1,1]) {
    skin(bonnet,k.paint,zRows.map(z=>[top(s,z),inside(s,z)]),[s,0,0]);
    bead(bonnet,k.black,samples(-1.91,cowl,28).map(z=>cheek(s,z,.012,.002)),.004);
  }
}

// Plain model lettering follows the curvature of the panel on both sides.
// One small atlas serves both sides. No artwork or external font is needed.
function lettering(bonnet:THREE.Group,grille:THREE.Group) {
  if(typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  ctx.font='900 72px Arial, sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#112717';ctx.fillText('JOHN DEERE',256,64,466);
  ctx.fillStyle='#ffda30';ctx.font='italic 900 118px Arial, sans-serif';
  ctx.fillText('6R',128,196);ctx.fillText('185',384,196);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const ink=new THREE.MeshStandardMaterial({map,alphaTest:.35,roughness:.44});
  function decal(group:THREE.Group,point:(u:number,v:number)=>XYZ,x0:number,x1:number,y0:number) {
    const geom=new THREE.PlaneGeometry(1,1,8,2);
    const {position,uv}=geom.attributes;
    for(let i=0;i<position.count;i++) {
      const u=uv.getX(i),v=uv.getY(i);
      position.setXYZ(i,...point(u,v));
      uv.setXY(i,lerp(x0,x1,u),y0+.5*v);
    }
    geom.computeVertexNormals();
    group.add(new THREE.Mesh(geom,ink));
  }
  decal(grille,(u,v)=>front(.25*(.5-u),.439+.091*(.5-v),.039),0,.5,0);
  for(const s of [-1,1]) {
    const stamp=(z:number,w:number,h:number,dy:number,x0:number,x1:number,y0:number)=>{
      decal(bonnet,(u,v)=>{
        const a=z-s*w*(u-.5);
        return cheek(s,a,(dy+h*(1-v))/(shoulder(a)-waist(a)),.01);
      },x0,x1,y0);
    };
    stamp(-.517,.318,.079,.037,0,1,.5);
    stamp(-1.429,.096,.065,.092,0,.5,0);
    stamp(-.855,.112,.065,.188,.5,1,0);
  }
}

function sidePanels(k:RoadKit,s:number,mesh:THREE.Material,bonnet:THREE.Group,grille:THREE.Group) {
  const out:XYZ=[s,0,0];
  const wall=(a:number,b:number,v0:number,v1:number,n:number)=>{
    skin(bonnet,k.paint,[v0,v1].map(v=>samples(a,b,n).map(z=>cheek(s,z,v))),out);
    if(!k.ride) skin(bonnet,k.paint,[v0,v1].map(v=>samples(a,b,n).map(z=>cheek(s,z,v,-.012))),[-s,0,0]);
  };
  const sideScreen=samples(nose,-1.545,k.ride?7:19);
  skin(grille,mesh,[0,1].map(v=>sideScreen.map(z=>cheek(s,z,v))),out);
  bead(grille,k.black,samples(.098,1,4).map(t=>cheek(s,-1.545,t)),.006);
  skin(bonnet,k.paint,[0,1].map(v=>sideScreen.map(z=>cheek(s,z,v*.109,.002*v))),out);
  bead(bonnet,k.paint,sideScreen.map(z=>cheek(s,z,0)),.0045);
  if(!k.ride) {
    skin(grille,k.black,[0,1].map(v=>sideScreen.map(z=>cheek(s,z,v,-.009))),out);
    for(const z of [-1.843,-1.678])
      bead(grille,k.black,[cheek(s,z,0,-.013),cheek(s,z,.982,-.013)],.008);
  }
  wall(-1.545,-1.274,0,1,4);
  wall(-.968,cowl,0,1,8);
  wall(-1.274,-.968,0,.192,4);
  wall(-1.274,-.968,.906,1,4);
  wall(-1.135,-1.107,.192,.906,1);
  // Recesses have real reveals and an inclined vane behind the painted rib.
  for(const a of [-1.274,-1.107]) {
    const b=a+.139;
    const p=(u:number,v:number,d:number)=>cheek(s,lerp(a,b,u),lerp(.192,.906,v),d);
    skin(bonnet,mesh,[0,1].map(v=>[p(0,v,-.032),p(1,v,-.032)]),out);
    for(const u of [0,1]) {
      skin(bonnet,k.paint,[0,1].map(v=>[p(u,v,0),p(u,v,-.032)]),[0,0,1-2*u]);
      skin(bonnet,k.black,[0,1].map(v=>[p(v,u,0),p(v,u,-.032)]),[0,2*u-1,0]);
    }
    for(const t of samples(.09,.91,k.ride?4:11)) {
      skin(bonnet,k.black,[0,1].map(u=>[p(u,t,-.012),p(u,t+.045,-.031)]),out);
    }
  }

  const band=[-1.888,-1.801,-1.627,-1.51,-1.372,-1.229,-1.094,-.971,-.89,-.781,-.712,-.686,-.61,-.592,-.496,-.415,-.361];
  const line=(z:number,y:number,d:number)=>cheek(s,z,y/(shoulder(z)-waist(z)),d);
  for(const trim of [true,false]) {
    const pad=trim?.009:0;
    skin(bonnet,trim?k.black:k.accent,[0,1].map(v=>band.map(z=>{
      const taper=smooth((z+1.888)/.83),step=smooth((z+.716)/.13);
      return line(z,lerp(.025-pad,.031+.034*taper+.06*step+pad,v),trim?.004:.007);
    })),out);
  }

  const fixed=k.part('bonnet');
  if(!k.ride) {
    skin(bonnet,k.paint,[0,-.012].map(d=>[cheek(s,-1.545,0,d),cheek(s,-1.545,1,d)]),[0,0,-1]);
    skin(bonnet,k.paint,[0,-.012].map(d=>[cheek(s,cowl,1,d),cheek(s,cowl,0,d)]),[0,0,1]);
    skin(bonnet,k.paint,[0,-.012].map(d=>samples(-1.545,cowl,22).map(z=>cheek(s,z,1,d))),[0,-1,0]);
  }
  // A rising crease runs from the lower lip of the grille to the cab.
  const stations=[...samples(nose,cowl,k.ride?17:42),-1.633,-1.565,-1.215,-1.135,-.63,-.443,-.407].sort((a,b)=>a-b);
  skin(fixed,k.paint,lip.map(([drop,d])=>stations.map(z=>welt(s,z,drop,d))),out);
  skin(fixed,k.paint,[0,.87,1].map(v=>stations.map(z=>skirt(s,z,v))),out);
  skin(fixed,k.black,[0,-.04].map(d=>stations.map(z=>skirt(s,z,1,d))),[0,-1,0]);
  if(!k.ride) {
    skin(fixed,k.paint,[0,1].map(v=>stations.map(z=>skirt(s,z,v,-.012))),[-s,0,0]);
    skin(fixed,k.paint,[0,-.012].map(d=>stations.map(z=>skirt(s,z,0,d))),[0,1,0]);
    bead(fixed,k.black,samples(.13,1,10).map(v=>skirt(s,-1.51,v,.002)),.003);
    skin(fixed,k.paint,[0,-.012].map(d=>[skirt(s,cowl,1,d),skirt(s,cowl,0,d)]),[0,0,1]);
  }
  // Lower intake, split by a narrow painted crosspiece.
  for(const [a,b] of [[.135,.56],[.604,.867]]) {
    const slot=(u:number,v:number,d:number)=>skirt(s,-1.119+.093*u-.038*v,v,d);
    skin(fixed,k.black,[a,b].map(v=>[slot(0,v,.004),slot(1,v,.004)]),out);
    for(const u of [0,1]) bead(fixed,k.paint,[slot(u,a,.006),slot(u,b,.006)],.006);
  }
}

export function buildShell(k:RoadKit,bonnet:THREE.Group,grille:THREE.Group) {
  const mesh=perforatedSteel(), fixed=k.part('bonnet');
  crown(k,bonnet);
  for(const s of [-1,1]) sidePanels(k,s,mesh,bonnet,grille);
  lettering(bonnet,grille);
  const across=samples(-1,1,k.ride?16:48);
  skin(grille,mesh,[0,1].map(v=>across.map(u=>front(u,v))),[0,0,-1]);
  for(const i of [-5,-4,-3,-2,-1,0,1,2,3,4,5]) {
    const profile=k.ride?[-1,0,1]:[-1,-.72,.72,1];
    skin(grille,k.black,profile.map(u=>[0,1].map(v=>front(.175*i+.022*u,v,.002+.02*(1-u**6)))),[0,0,-1]);
  }
  skin(fixed,k.paint,[...lip,[.158,0],[.173,0]].map(([drop,d])=>across.map(u=>{
    const [x,y,z]=welt(1,nose,drop,d);
    return [x*u,y,z-arch(u)-d*(1-u**8)] as XYZ;
  })),[0,0,-1]);
  if(!k.ride) {
    const rear=(u:number,drop:number):XYZ=>{
      const [x,y,z]=welt(1,nose,drop,0);
      return [x*u,y,z-arch(u)+.013];
    };
    skin(fixed,k.paint,[0,.173].map(drop=>across.map(u=>rear(u,drop))),[0,0,1]);
    for(const drop of [0,.173]) {
      skin(fixed,k.paint,[0,.013].map(offset=>across.map(u=>{
        const [x,y,z]=rear(u,drop);
        return [x,y,z-offset] as XYZ;
      })),[0,drop?-1:1,0]);
    }
    skin(grille,k.black,[0,1].map(v=>across.map(u=>front(u,v,-.009))),[0,0,1]);
    for(const v of [0,.53,.985])
      bead(grille,k.black,across.map(u=>front(u,v,-.013)),.012,8);
  }
}
