import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { axis, ceiling, halfArch, halfWidth, north, pair, pi, type Frame, type Hall } from './space-shanghai-bund-28-hall-kit';
import { beamBottom, lampX } from './space-shanghai-bund-28-hall-lights';

function rosette(k: Hall, f: Frame, r: number) {
  const {m}=k;
  f.coin(m.shade,0,0,.008,r,.019,12);
  f.coin(m.relief,0,0,.017,r*.868,.018,12);
  const petals: Plan=[];
  for (let j=0;j<16;j++) {
    const angle=j*pi/8, radius=r*(j%2?.414:.768);
    petals.push([radius*Math.cos(angle),radius*Math.sin(angle)]);
  }
  f.relief(m.plaster,petals,.022,.019);
  f.coin(m.relief,0,0,.045,r*.239,.019,8);
}

function pier(k: Hall, x: number, z: number, free: boolean) {
  const {m}=k;
  const p=k.frame(x,0,z);
  p.box(m.black,0,.115,0,.784,.223,.784);
  p.box(m.black,0,.684,0,.692,.992,.692);
  p.box(m.black,0,1.196,0,.771,.065,.771);
  p.box(m.relief,0,1.252,0,.641,.055,.641);
  for (const [low,top,y,h] of [[.782,.706,.239,.06],[.704,.793,1.135,.069],[.78,.718,1.236,.023]]) {
    p.add(m.black,new THREE.CylinderGeometry(top/Math.SQRT2,low/Math.SQRT2,h,4,1,true).rotateY(pi/4),0,y,0);
  }
  p.box(m.plaster,0,2.66,0,.601,2.803,.601);
  p.box(m.relief,0,4.029,0,.623,.071,.623);
  p.box(m.plaster,0,4.181,0,.67,.253,.67);
  p.box(m.relief,0,4.315,0,.733,.058,.733);
  p.box(m.relief,0,4.356,0,.768,.048,.768);
  const faces=free ? [0,pi/2,pi,-pi/2] : [z>0?pi:0,Math.sign(x)*pi/2];
  for (const theta of faces) {
    const a=p.at(0,0,0,theta);
    a.rim(m.shade,0,2.646,.304,.452,2.493,.012,.013);
    a.rim(m.relief,0,2.646,.312,.478,2.522,.019,.021);
    const cap=a.at(0,4.173,.334);
    rosette(k,cap,.097);
    for (const s of pair) for (let i=0;i<4;i++) {
      cap.box(m.relief,s*(.147+i*.044),0,.012,.023,.182,.029);
    }
  }
}

// Four stepped returns around each recessed ceiling panel. Cross beams
// and the smaller box coffer edges are separate in the restoration photos.
function coffer(k: Hall, f: Frame, w: number, depth: number) {
  const {m}=k;
  for (const [inset, t, h, dy] of [[.049,.098,-.047,.114],[.115,.043,-.068,.047],[.152,.031,-.031,.061],
    [.258,.027,-.017,.038],[.285,.015,-.012,.024]]) {
    const mat=inset===.115?m.plaster:m.relief;
    for (const s of pair) {
      f.box(mat,0,h,s*(depth/2-inset),w-2*inset+t,dy,t);
      f.box(mat,s*(w/2-inset),h,0,t,dy,depth-2*inset-t);
    }
  }
}

function coffers(k: Hall) {
  const {frame,m}=k;
  const f=frame();
  f.flat(m.plaster,0,ceiling,0,halfWidth*2,8.73,.58,true);
  const xs=[-halfWidth,-axis,-lampX,lampX,axis,halfWidth];
  const zs=[north,-2.13,0,2.13,-north];
  for (const x of xs) {
    const primary=Math.abs(x)===axis;
    const width=primary?.591:.332;
    f.box(m.plaster,x,4.557,0,width,2*(4.557-beamBottom),8.708);
    f.box(m.relief,x,4.376,0,width+.064,.063,8.693);
    for (const s of pair) f.box(m.relief,x+s*(width/2+.014),4.49,0,.036,.064,8.703);
  }
  for (const z of zs) {
    const main=Math.abs(z)!==2.13;
    const beam=main?.316:.147;
    const bottom=main?4.359:4.551;
    f.box(m.plaster,0,(ceiling+bottom)/2,z,halfWidth*2,ceiling-bottom,beam);
    if (main) f.box(m.relief,0,bottom-.011,z,halfWidth*2,.045,beam+.075);
  }
  for (let i=1;i<xs.length;i++) for (let j=1;j<zs.length;j++) {
    const a=xs[i-1], b=xs[i], u=zs[j-1],v=zs[j];
    coffer(k,frame((a+b)/2,ceiling,(u+v)/2),b-a-.39,v-u-.208);
  }
  for (const side of pair) {
    const edge=frame(side*(halfWidth-.008),0,0,side*pi/2);
    edge.box(m.relief,0,4.129,.032,8.676,.061,.079);
    edge.box(m.plaster,0,4.236,.057,8.676,.089,.141);
    edge.box(m.relief,0,4.31,.096,8.676,.07,.211);
    for (let i=-16;i<=16;i++) edge.box(m.relief,i*.252,4.189,.077,.135,.094,.129);
  }
}

// A segmental arch, not a half circle. The underside of the plaster and
// both beads follow the same radius. A carved branch runs up each jamb.
function stairArch(k: Hall) {
  const {frame,m}=k;
  const f=frame(0,0,north);
  const h=.874, r=(halfArch**2+h*h)/(2*h), centre=3.803-r;
  const y=(x: number)=>centre+Math.sqrt(r*r-x*x);
  const xs=Array.from({length:33},(_,i)=>(i/16-1)*halfArch);
  const curve: Plan=xs.map(x=>[x,y(x)]);
  f.relief(m.plaster,[...curve,[halfArch,4.633],[-halfArch,4.633]],-.194,.333);
  const band=(d: number,t: number,low: number,top: number,shadow=false)=>{
    const base: Plan=curve.map(([x,h])=>[x,h+low]);
    const crown: Plan=curve.map(([x,h])=>[x,h+top]);
    f.relief(shadow?m.shade:m.relief,[...base,...crown.reverse()],d,t);
  };
  band(.131,.044,.013,.047);
  band(.129,.051,.063,.088,true);
  band(.143,.063,.086,.115);
  band(.134,.023,.124,.286);
  band(.146,.041,.274,.314);
  f.relief(m.relief,[[-.146,3.782],[.146,3.782],[.19,4.119],[-.19,4.119]],.143,.118);
  f.rim(m.plaster,0,3.963,.269,.258,.225,.018,.027);

  // Mirror the hand of the leaves at the keystone. Each folded leaf has a
  // narrow spine and a pointed return, silhouetted against the plain band.
  function leaves(path: (u: number,v: number)=>[number,number], count: number, length: number) {
    const interval=length/count;
    for (let j=0;j<count;j++) {
      const a=j*interval;
      for (const side of pair) {
        const ribs: Plan=[[0,0],[.29,.032],[.48,.052],[.43,.068],[.77,.071],[1,.056],[.81,.011],[.456,.006]];
        const loop: Plan=ribs.map(([u,v])=>path(a+u*interval,v*side));
        f.relief(m.plaster,loop,.151,.041);
        const [u,v]=path(a+.25*interval,.009*side), [p,q]=path(a+.816*interval,.042*side);
        f.bar(m.relief,[u,v,.196],[p,q,.196],.011);
      }
    }
  }
  for (const s of pair) {
    const u=s*(halfArch+.105);
    f.box(m.plaster,u,2.071,.015,.21,1.756,.334);
    f.box(m.relief,u,2.097,.159,.206,1.781,.065);
    f.box(m.relief,u,1.249,.192,.237,.064,.091);
    f.box(m.relief,u,2.98,.168,.247,.218,.075);
    leaves((a,b)=>[u+b,1.286+a],7,1.582);
    leaves((a,b)=>[s*(halfArch-a),y(halfArch-a)+.197+b],12,halfArch-.166);
    f.box(m.walls,s*(halfArch+halfWidth)/2,2.204,-.138,halfWidth-halfArch,4.412,.278);
    f.box(m.black,s*(halfArch+halfWidth)/2,.123,.016,halfWidth-halfArch,.246,.063);
  }
  f.box(m.plaster,0,4.177,.156,5.969,.226,.087);
  f.box(m.relief,0,4.282,.185,6.019,.047,.081);
  f.box(m.relief,0,4.072,.18,6.01,.043,.073);
  for (let i=-6;i<=6;i++) rosette(k,f.at(i*.446,4.172,.192),.089);
  for (let j=-6;j<6;j++) for (let i=-2;i<=2;i++) {
    f.box(m.relief,(j+.5)*.446+i*.042,4.179,.21,.022,.163,.039);
  }
}

export function plasterwork(k: Hall) {
  coffers(k);
  stairArch(k);
  for (const s of pair) {
    pier(k,s*axis,3.966,false);
    pier(k,s*axis,0,true);
    pier(k,s*axis,-4.039,false);
  }
}
