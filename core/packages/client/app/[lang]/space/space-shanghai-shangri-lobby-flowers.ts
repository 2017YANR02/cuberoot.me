import * as THREE from 'three';
import { sides, pi, wave, type Kit } from './space-shanghai-shangri-lobby-kit';
import { hallFloor as F, salonAxis as A, teaFloor as T } from './space-shanghai-shangri-lobby-plan';

function blossom(k: Kit, x: number, y: number, z: number, r: number, mat: THREE.Material, aspect = .98) {
  const geo = new THREE.IcosahedronGeometry(r).scale(1,aspect,.94);
  geo.rotateX(x*2.15).rotateY(y*6.39);
  k.add(mat,geo,x,y,z);
}

// The hotel changes its arrangements regularly. Here a bronze cage carries
// a pink hydrangea crown over blue stocks, leaves and a low bowl of roses.
export function hydrangea(k: Kit,x: number,bottom: number,z: number,r: number,seed: number) {
  const { m, disc, line } = k;
  const colours=[m.petal,m.garnet,m.petal,m.linen,m.aqua,m.petal,m.garnet,m.linen];
  k.place(x,bottom,z,0,()=>{
    disc(m.bronze,0,.044,0,.51*r,.088,18,1.03);
    disc(m.gold,0,.127*r,0,r*.42,.16*r,18,1.84);
    disc(m.leaf,0,.203*r,0,.756*r,.062*r,16);
    for(let i=0; i<7; ++i) {
      const a = i*pi*2/7;
      const u = Math.cos(a)*r, v = Math.sin(a)*r;
      line(m.gold,[u*.22,.155*r,v*.22],[u*.32,1.91*r,v*.32],.028);
      line(m.leaf,[u*.23,.251*r,v*.23],[u*.472,r*(.76+.157*(i%3)),v*.472],.016);
      for(let j=0;j<3;j++) {
        const t = (.488+.128*(i%3)+j*.179);
        blossom(k,u*.42,t*r,v*.42,r*(.158-j*.022),j===2 ? m.aqua : m.olive,1.49);
      }
      const edge = .814+.092*(i%2);
      line(m.leaf,[.584*u,1.808*r,.584*v],[u*edge,r*(1.282+.133*(i%3)),v*edge],.021);
      blossom(k,u*edge,1.481*r,v*edge,.127*r,m.leaf,1.38);
    }
    for (let i=0; i<18; ++i) {
      const a = i*pi/9;
      blossom(k,r*.678*Math.sin(a),(.255+.13*(i%2))*r,.678*r*Math.cos(a),.177*r,colours[(i*3+seed)%8]);
    }
    for (let j=0;j<14;j++) {
      const a=j*2.399963;
      const u=.688*r*Math.cos(a),v=.688*r*Math.sin(a);
      const bottom=(1.079+.284*Math.sin(2.846*j))*r;
      const vine=wave(6,t => [u*(.994+.193*t)+.041*Math.sin(11*t),1.929*r+(bottom-1.929*r)*t,v*(1+.35*t)]);
      const fringe=vine.map(([x,y,z]): [number,number,number]=>[x+.047*Math.sin(a),y,z-.047*Math.cos(a)]);
      k.skin(m.leaf,[vine,fringe]);
      for (let i=1;i<6;i++) {
        const [x,y,z]=vine[i],t=i%2===0?-1:1;
        const leaf: [number,number,number][]=[[x,y+.042,z],[x+t*.054,y,z+.026],[x+t*.126,y-.084,z+.065],[x,y-.047,z]];
        k.triangle(i%2===0?m.olive:m.leaf,leaf,[0,3,1,1,3,2]);
      }
    }
    disc(m.bronze,0,1.812*r,0,.371*r,.084*r,16,1.98);
    disc(m.leaf,0,1.929*r,0,.741*r,.22*r,16);
    // A deterministic spiral distributes irregularly sized flower heads over a dome.
    for(let i=0;i<108;i++) {
      const t = i/108, s = i*2.399963+seed, scale = .81*Math.sqrt(1-t*t);
      const u = r*scale*Math.cos(s), v = r*scale*Math.sin(s);
      blossom(k,u,(1.82+.796*t+.047*Math.sin(s*7))*r,v,r*(.149+.041*Math.cos(19*s)),colours[(i*5+seed+Math.floor(i/7))%8]);
      if (i%4===0) blossom(k,u*1.1,(1.924+.844*t)*r,v*1.1,r*.102,m.petal);
    }
  });
}

export function tableLamp(k: Kit,x: number,y: number,z: number, pedestal = false) {
  const {m,disc}=k;
  const h = pedestal ? .996 : .446;
  disc(m.bronze,x,y+.034,z,.178,.068,10);
  disc(m.gold,x,y+h*.5,z,.056,h,8,.74);
  disc(m.walnut,x,y+h*.513,z,.086,h*.684,8,.75);
  disc(m.glow,x,y+h+.116,z,.229,.312,12,.721);
  disc(m.gold,x,y+h+.279,z,.171,.019,12);
  disc(m.gold,x,y+h-.045,z,.23,.018,12);
}

export function boxwood(k: Kit,x: number,y: number,z: number,r: number) {
  const { m, disc }=k;
  disc(m.jade,x,y+r*.496,z,r*.55,r,10,1.4);
  disc(m.gold,x,y+r,z,r*.789,r*.074,10);
  disc(m.shale,x,y+r*1.048,z,r*.702,r*.061,10);
  for (let i=0; i<19; i++) {
    const a=i*2.399963, h=1.51+(i%7)*.211;
    const u=r*Math.cos(a),v=r*Math.sin(a),d=.79-.087*(i%7);
    k.line(m.leaf,[x+u*.151,y+.958*r,z+v*.151],[x+u*d,y+r*h,z+v*d],.024);
    const p=wave(3,t=>[x+u*(d-.12+.621*t),y+r*(h+.47*Math.sin(pi*t)),z+v*(d-.12+.621*t)]);
    const q=p.map(([xx,yy,zz],j): [number,number,number]=>[xx+v*.29,yy-.126*r,zz-u*.29+.021*j*r]);
    k.skin(i%4===0?m.olive:m.leaf,[p,q]);
  }
}

// Brass sunbursts along each raised planter echo the flared handrails
// either side of the three marble treads in the River Wing photographs.
export function terraceEdge(k: Kit) {
  const { box, m, disc }=k;
  for (const s of sides) {
    const z = A+8.412*s;
    box(m.shell,-1.351,.839,z,.681,1.075,10.37);
    box(m.jade,-1.348,.415,z,.772,.194,10.39);
    box(m.walnut,-1.324,1.388,z,.796,.114,10.421);
    box(m.gold,-1.341,1.446,z,.823,.032,10.39);
    for(let j=0;j<4;j++) {
      const v=A+s*(3.282+3.373*j);
      box(m.jade,-1.35,1.21,v,.834,.906,.793);
      box(m.gold,-1.35,1.642,v,.907,.083,.839);
      disc(m.gold,-1.35,1.77,v,.175,.213,12,.548);
      disc(m.glow,-1.35,1.955,v,.133,.212,16,2.54);
      disc(m.gold,-1.35,2.063,v,.341,.021,16);
    }
    for(let j=0;j<3;j++) {
      const v=A+s*(4.958+3.373*j);
      box(m.leaf,-1.383,1.516,v,.568,.152,2.585);
      for(let i=0;i<13;i++) {
        const x=-1.36+.117*Math.sin(i*4);
        blossom(k,x,1.596+.052*(i%3),v+(i-6)*.18,.138,i%4===1?m.ochre:i%3===1?m.petal:m.linen);
      }
      for (let t=-2;t<=2;t++) {
        const arc=wave(4,u=>[-.996,.5+.818*u,v+1.355*(t/2)*Math.sin(u*1.12)]);
        k.skin(m.gold,[arc,arc.map(([x,y,z])=>[x,y,z+.028])]);
      }
      disc(m.gold,-1.029,.573,v,.083,.164,8,.351);
    }
    box(m.walnut,-.727,F+.295,A+3.418*s,.431,.565,.526);
    box(m.gold,-.72,F+.59,A+3.418*s,.46,.039,.574);
    box(m.glow,-.72,1.291,A+3.418*s,.263,.783,.269);
    k.foot(-1.683,A+3.37*s,.683);
    k.foot(-1.018,A+s*8,.73,6.38);
  }
  box(m.walnut,-5.46,T+.57,A,.814,.531,2.813);
  box(m.gold,-5.46,T+.795,A,.836,.041,2.832);
  box(m.shale,-5.46,T+.868,A,.886,.103,2.937);
  for(const s of sides) {
    box(m.maple,-5.045,T+.584,A+.69*s,.042,.348,1.283);
    box(m.gold,-5.006,T+.593,A+.69*s,.079,.042,.128);
    box(m.walnut,-5.46,T+.144,A+s*1.161,.64,.305,.218);
    box(m.gold,-5.46,T+.035,A+s*1.161,.662,.069,.267);
  }
  k.foot(-5.46,A,.933,1.894,.57);
  hydrangea(k,-5.46,T+.919,A,.732,2);
}
