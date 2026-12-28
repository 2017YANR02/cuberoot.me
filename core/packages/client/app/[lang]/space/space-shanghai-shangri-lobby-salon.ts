import * as THREE from 'three';
import { pi, sides, wave, type Kit } from './space-shanghai-shangri-lobby-kit';
import { hallFloor as F, salonAxis as A, teaFloor as T } from './space-shanghai-shangri-lobby-plan';
import { boxwood, tableLamp, terraceEdge } from './space-shanghai-shangri-lobby-flowers';

const signed = (t: number) => Math.sign(t) * Math.pow(Math.abs(t),.63);

// Upholstered tub chairs have low flared arms, a curved rim, a separate
// cushion and splayed feet. The local +Z axis looks toward the tea table.
export function wingChair(k:Kit, x:number, y:number, z:number, angle:number,
  cloth:THREE.Material, accent?:THREE.Material, width=1) {
  const {m,skin,line,triangle}=k;
  k.foot(x,z,.71*width,.709,.614);
  k.place(x,y,z,angle,()=>{
    const back = (r:number,h:number,side:number) => wave(11,t=>{
      const a = (2*t-1)*2.135;
      return [r*width*Math.sin(a),h-side*(1-Math.cos(a*.953)),.017-r*Math.cos(a)];
    });
    const hem=back(.371,.183,0), shoulder=back(.471,1.008,.305), piping=back(.423,1.031,.302);
    const inner=back(.351,.997,.287),base=back(.303,.372,0);
    skin(cloth,[hem,shoulder,piping,inner,base,hem]);
    for (const i of [0,11]) {
      const p=[hem[i],shoulder[i],piping[i],inner[i],base[i]];
      triangle(cloth, i ? p : p.reverse(),[0,1,4,1,2,3,1,3,4]);
    }
    const velour=(r:number,h:number)=>wave(10,t => {
      const a=t*2*pi;
      return [signed(Math.sin(a))*r*width,h,.041-signed(Math.cos(a))*r*1.005];
    });
    const edge=velour(.363,.438), face=velour(.311,.485);
    skin(cloth,[velour(.32,.236),edge,face]);
    const cap: number[] = [];
    for (let i=0;i<10;++i) cap.push(i+1,i,11);
    triangle(cloth,[...face,[0,.502,.035]],cap);
    for (const a of sides) for (const b of sides) {
      line(m.walnut,[a*.302*width,.004,b*.301],[a*.245*width,.287,b*.23],.051);
    }
    if (accent) k.add(accent,new THREE.SphereGeometry(.232,7,4).scale(1.02,.923,.451)
      .rotateX(-.21).rotateZ(.137),.031,.666,-.219);
  });
}

function cup(k:Kit,x:number,y:number,z:number,full:boolean) {
  const { m, disc }=k;
  disc(m.satin,x,y+.009,z,.079,.018,9,.991);
  if (!full) {
    disc(m.satin,x,y+.056,z,.038,.077,8,1.357);
    disc(m.walnut,x,y+.096,z,.037,.003,7);
    return;
  }
  k.turn(m.satin,x,y+.018,z,[[.032,0],[.033,.018],[.047,.049],[.048,.081],[.043,.081],[.042,.047]],1,12);
  disc(m.gold,x,y+.095,z,.049,.004,12);
  disc(m.walnut,x,y+.098,z,.043,.003,12);
  k.tube(m.gold,[[x+.042,y+.087,z],[x+.072,y+.079,z],[x+.066,y+.049,z],[x+.042,y+.043,z]],.005,5);
}

function highTea(k: Kit,x:number,y:number,z:number) {
  const {m,disc,box}=k;
  k.place(x,y,z,0,()=>{
    disc(m.gold,0,.018,0,.054,.036,10,.55);
    disc(m.gold,0,.294,0,.009,.573,8);
    for (let i=0; i<3; ++i) {
      const h=.045+.217*i,r=.178-.025*i;
      disc(m.gold,0,h,0,r,.017,12);
      disc(m.satin,0,h+.008,0,r*.95,.008,12);
      for (let j=0;j<4;j++) {
        const a=pi*j/2+.43*i,b=.641*r*Math.cos(a),d=.641*r*Math.sin(a);
        const mat=[m.ochre,m.petal,m.olive,m.maple][j];
        // Sandwiches, filled macarons, then strawberry tartlets.
        if (i===0) {
          k.place(b,h+.011,d,a,()=>{
            box(m.linen,0,.011,0,.075,.022,.086);
            box(j%2 ? m.olive : m.cabernet,0,.028,0,.077,.013,.088);
            box(m.linen,0,.045,0,.075,.022,.086);
            box(m.ochre,0,.059,0,.075,.008,.086);
          });
        } else if (i===1) {
          k.turn(mat,b,h,d,[[.02,.011],[.033,.018],[.036,.028],[.036,.035],
            [.033,.042],[.036,.049],[.034,.058],[.024,.066],[.008,.071]],1,8);
          disc(m.satin,b,h+.042,d,.036,.009,8);
          disc(mat,b,h+.07,d,.009,.003,8);
        } else {
          disc(m.maple,b,h+.026,d,.031,.03,8,1.31);
          disc(j%2 ? m.walnut : m.satin,b,h+.048,d,.039,.016,8,.85);
          for (const s of sides) k.add(m.garnet,new THREE.IcosahedronGeometry(.022)
            .scale(.834,1.17,.965),b+s*.015,h+.074,d+.006*s);
          k.add(m.leaf,new THREE.OctahedronGeometry(.02).scale(1.23,.23,.63)
            .rotateZ(.68),b+.011,h+.091,d);
        }
      }
    }
    k.ring(m.gold,0,.622,0,.051,.006,.051,true,10);
  });
  const u=x-.299,v=z-.133;
  k.turn(m.satin,u,y,v,[[.047,0],[.046,.014],[.082,.052],[.095,.095],
    [.082,.144],[.055,.172],[.054,.182],[.017,.191]],1,16);
  disc(m.gold,u,y+.174,v,.057,.005,12);
  k.tube(m.satin,[[u-.078,y+.108,v],[u-.117,y+.192,v],[u-.143,y+.194,v]],.018,5);
  k.tube(m.gold,[[u+.052,y+.148,v],[u+.127,y+.136,v],[u+.11,y+.061,v],[u+.072,y+.053,v]],.01,5);
  disc(m.gold,u,y+.193,v,.029,.033,8,.38);
  for (const s of sides) {
    cup(k,x+s*.147,y,z+.25,true);
    box(m.silver,x+s*.166,y+.003,z+.346,.103,.006,.009);
    k.add(m.silver,new THREE.SphereGeometry(.016,7,4).scale(1.39,.414,.897),
      x+s*.099,y+.006,z+.346);
  }
}

function set(k:Kit,x:number,z:number,number:number,heading:number,kind:number,rich=false) {
  const {m,disc,box}=k;
  const shades=[m.linen,m.grey,m.cabernet,m.olive,m.linen];
  const angles=number===4 ? [0,.5,1,1.5] : number===3 ? [0,.62,1.314] : [0,1.02];
  angles.forEach((f,j)=>{
    const a=f*pi+heading,dx=Math.cos(a),dz=Math.sin(a),fabric=shades[(kind+j)%shades.length];
    wingChair(k,x+dx*1.134,T,z+dz*1.134,a+pi/2,fabric,
      (j+kind)%2===0 ? m.cabernet : j===1 ? m.ochre : undefined);
  });
  const r=rich?.486:.415;
  k.foot(x,z,.69,.69,.62);
  disc(m.bronze,x,T+.031,z,.247,.062,10,.884);
  disc(m.walnut,x,T+.311,z,.076,.526,8,.716);
  disc(m.gold,x,T+.551,z,r,.036,14);
  disc(m.shale,x,T+.587,z,r*.984,.052,14);
  if (rich) highTea(k,x,T+.613,z);
  else {
    cup(k,x+.189,T+.613,z+.107,false);
    box(m.satin,x-.104,T+.62,z-.089,.196,.014,.162);
    box(m.walnut,x-.104,T+.636,z-.071,.197,.018,.172);
    box(m.gold,x-.071,T+.651,z-.084,.079,.008,.035);
    if (kind%2===0) {
      disc(m.olive,x-.079,T+.676,z+.193,.039,.127,7,.62);
      k.line(m.leaf,[x-.079,T+.72,z+.193],[x-.024,T+.905,z+.185],.008);
      k.add(m.garnet,new THREE.IcosahedronGeometry(.051),x-.024,T+.901,z+.185);
    }
  }
}

export function salon(k: Kit) {
  const {box,m}=k;
  terraceEdge(k);
  for(const s of sides) {
    set(k,-5.47,A+s*5.82,4,s*.335,s+1);
    set(k,-5.23,A+s*10.67,3,s*.812,2-s);
    set(k,-10.18,A+s*10.093,4,.295,3+s);
    set(k,-10.323,A+s*5.34,3,s*.49,3-s,s>0);
    set(k,-15.593,A+s*4.046,3,s*.108,1-s,s<0);
    set(k,-9.124,A+s*1.823,3,s*.484,4+s);
    wingChair(k,-5.89,T,A+s*2.103,pi/2+s*.702,m.linen,m.cabernet);
    wingChair(k,-3.271,T,A+s*2.489,pi/2+s*1.03,m.grey,m.ochre);
    for(const [x,v] of [[-12.583,8.549],[-3.419,9.081],[-7.702,6.849],[-13.281,3.971]]) {
      const z=A+s*v;
      tableLamp(k,x,T,z,true);
      k.foot(x,z,.359);
    }
    boxwood(k,-4.02,T,A+s*12.401,.514);
    // Waiting bays sit on the lower level, separated from the tea room
    // by the original change in floor height.
    const z=A+s*6.98;
    box(m.river,2.535,F+.017,z,5.413,.033,4.973);
    k.border(m.linen,2.535,F+.034,z,5.166,4.72,.031,.009);
    for(const q of sides) {
      wingChair(k,2.519,F+.034,z+q*1.371,q>0?pi:0,m.linen,m.cabernet,1.396);
      wingChair(k,4.081,F+.034,z+q*.794,pi/2+q*.441,m.grey,m.ochre);
    }
    wingChair(k,1.041,F+.034,z,-pi/2,m.linen,m.cabernet,1.597);
    box(m.gold,2.533,F+.284,z,.961,.503,.723);
    box(m.walnut,2.533,F+.308,z,.967,.402,.731);
    box(m.shell,2.533,F+.582,z,1.266,.091,.976);
    cup(k,2.197,F+.629,z+.17,false);
    cup(k,2.854,F+.629,z-.18,false);
    tableLamp(k,1.025,F+.033,z-1.522,true);
    tableLamp(k,1.025,F+.033,z+1.522,true);
  }
}
