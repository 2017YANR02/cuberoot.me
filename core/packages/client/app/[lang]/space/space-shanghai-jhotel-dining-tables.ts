import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import { at, bay, net, panel, windowRadius, type Finish } from './space-shanghai-jhotel-dining-plan';

const tau = 2*Math.PI;
const sides = [-1,1] as const;

function top(k: Studio, m: Finish, x: number, y: number, z: number, r: number, n: number, rz = r) {
  k.add(m, new THREE.CircleGeometry(r,n).scale(1,rz/r,1).rotateX(-Math.PI/2), x,y,z);
}

function chair(k: Studio, cloth: Finish, settee = false) {
  const {m} = k;
  const rx = settee ? .854 : .287, rz = settee ? .411 : .276;
  const n = settee ? 22 : 12;
  if (settee) {
    k.disc(m.piano, 0, .086, 0, .713, .17, .277, 1, 16);
    k.disc(cloth, 0, .242, 0, .804, .282, .34, 1, 18);
  } else for (const s of sides) for (const d of sides) {
    k.rod(m.walnut, [s*.216,.006,d*.203], [s*.167,.412,d*.154], .034, .036, false);
  }
  k.disc(cloth, 0, .414, 0, rx*.931, .105, rz*.915, .976, n);
  // Rolled backs swell above the shoulder blade and taper into both arms.
  const edge = (u: number) => {
    const a=(u-.5)*(settee ? 3.824 : 4.212);
    const x=Math.sin(a)*rx, z=Math.cos(a)*rz;
    const crest=(settee ? .733 : .63) + (settee ? .26 : .278)*Math.exp(-.89*a*a);
    return {x,z,crest};
  };
  net(k, cloth, n, 5, (u, _v, _i, j) => {
    const {x,z,crest} = edge(u);
    const y=[settee ? .126 : .361,.493,crest-.047,crest-.011,crest-.051,.454][j];
    const f=[.955,1.023,1.054,1.012,.85,.793][j];
    return [x*f, y, z*f+.041*((y-.45)/.5)];
  });
  net(k, m.walnut, n, 2, (u, _v, _i, j) => {
    const {x,z,crest} = edge(u);
    const y=crest-[.043,.0,.021][j], f=[1.059,1.022,.945][j];
    return [x*f, y, z*f+.041*((crest-.45)/.5)];
  });
  for (const u of [0,1]) {
    const {x,z,crest} = edge(u);
    // Close both arm ends along the contours of the cushion and timber cap.
    const base = settee ? .126 : .361;
    net(k, cloth, 1, 3, (t,_v,_i,j) => {
      const f=(t ? [.955,1.023,1.054,1.012] : [.793,.793,.85,.956])[j];
      const y=(t ? [base,.493,crest-.047,crest-.011] : [base,.454,crest-.051,crest-.024])[j];
      return [x*f,y,z*f+.041*((y-.45)/.5)];
    }, u===1);
    net(k, m.walnut, 1, 1, (t,v) => {
      const f=v ? (t ? 1.022 : .978) : (t ? 1.059 : .945);
      const y=crest-(v ? (t ? 0 : .012) : (t ? .043 : .021));
      return [x*f,y,z*f+.041*((crest-.45)/.5)];
    }, u===1);
  }
}

function armchair(k: Studio) {
  chair(k, k.m.boucle);
  for (const s of sides) {
    const cushion = new THREE.CylinderGeometry(.024,.027,.154,6);
    cushion.rotateX(Math.PI/2).rotateY(s*.15).rotateX(-.142);
    k.add(k.m.boucle,cushion,s*.272,.654,-.05);
  }
}

function glass(k: Studio, x: number, z: number, scale: number) {
  const {m} = k;
  const y = .779;
  k.add(m.silver,new THREE.CylinderGeometry(.006,.036*scale,.006,7,1,true), x,.778,z);
  panel(k,m.silver,x,y+.044*scale,z,.006,.09*scale,.006);
  k.add(m.glass,new THREE.CylinderGeometry(.045*scale,.011*scale,.067*scale,8,1,true), x,y+.115*scale,z);
  k.add(m.glass,new THREE.CylinderGeometry(.033*scale,.045*scale,.06*scale,8,1,true), x,y+.178*scale,z);
  k.add(m.silver, new THREE.RingGeometry(.031*scale,.035*scale,8).rotateX(-Math.PI/2),x,y+.209*scale,z);
}

function cover(k: Studio, formal: boolean) {
  const {m}=k;
  k.add(m.gold,new THREE.CylinderGeometry(.136,.148,.006,14,1,true), 0,.778,0);
  top(k, m.satin, 0, .781, 0, .136, 14);
  k.add(m.satin,new THREE.CylinderGeometry(.112,.067,.022,12,1,true), 0,.792,0);
  top(k, m.silk, 0, .803, 0, .112, 12);
  // Two folds, with a weighted brass napkin ring.
  net(k,m.silk,4,1, (_t,v,i)=>[.035*(i-2)*(1-.35*v),.806+[.005,.031,.016,.035,.001][i],.19*v-.093], true);
  panel(k,m.gold,0,.837,-.011,.122,.011,.021);
  for (const d of sides) panel(k, m.silver, .175*d,.782,.019,.014,.012,.209);
  if (formal) {
    panel(k,m.gold,.21,.783,-.044,.046,.014,.013);
    panel(k,m.walnut,.201,.793,.017,.006,.006,.231);
    panel(k,m.walnut,.219,.793,.017,.006,.006,.231);
    glass(k,.211,-.137,.863);
  }
  glass(k,.12,-.15,1);
}

function flowers(k: Studio, x: number, z: number) {
  const { m } = k;
  k.disc(m.silver,x,.844,z,.044,.146,.044,.73,8);
  for (let i=0; i<4; i++) {
    const [dx, dz]=at(i*137.5, .033*Math.sqrt(i));
    k.ball(i===1 ? m.leaf : m.olive, x+dx,.942+.017*(3-i),z+dz,.049,.046,.048,5);
  }
}

function lamp(k: Studio, x: number, z: number) {
  const { m } = k;
  k.disc(m.gold,x,.785,z,.049,.016,.049,.94,7);
  k.disc(m.gold,x,.901,z,.009,.232,.009,1,5);
  k.disc(m.glow,x,1.052,z,.063,.099,.063,.79,10);
  k.disc(m.wick,x,1.105,z,.048,.013,.048,.71,10);
}

export function diningTable(k: Studio, kind: 'pair'|'salon'|'sofa'|'private', cloth: Finish, formal = false) {
  const { m } = k;
  const sofa = kind==='sofa', round=kind==='private';
  const r = round ? .813 : kind==='pair' ? .476 : .594;
  const stretch=sofa ? 1.24 : 1;
  const flutes = round ? 77 : 63;
  if (sofa) {
    const rug = 1.61;
    top(k, m.grey, 0,.005,0,rug,40,1.373);
    top(k, m.ochre, 0,.009,0,rug-.11,40,1.265);
    top(k, m.rug, 0,.012,0,rug-.164,40,1.22);
    k.place(0,0,-.963,Math.PI,()=>chair(k,cloth,true));
    for (const s of sides) k.place(.434*s,0,.795,-s*.352,()=>armchair(k));
  } else {
    const count = round ? 6 : kind==='pair' ? 2 : 4;
    for (let i=0; i<count; i++) {
      const a = tau*i/count + (count===2 ? Math.PI/2 : Math.PI/4);
      k.place(-(r+.254)*Math.sin(a), 0, (r+.254)*Math.cos(a), a, ()=>chair(k,cloth));
    }
  }
  k.disc(m.bronze,0,.032,0,r*.548,.063,r*.548,.895,12);
  k.disc(m.walnut,0,.395,0,.081,.682,.081,1,8);
  // Cloth is a flared, pleated surface, with individual scallops at the hem.
  net(k,m.silk,flutes,3,(u,_v,_i,j)=>{
    const a=u*tau, fold=Math.sin(a*(round?27:20));
    const d=r+[.046,.029,.006,-.013][j]+fold*[.029,.025,.013,.002][j];
    return [d*stretch*Math.sin(a), [.071+.024*fold,.575,.744,.775][j],d*Math.cos(a)];
  });
  top(k,m.silk,0,.775,0,(r-.009)*stretch,flutes,r-.009);
  if (sofa) {
    for (const x of sides) for (const z of sides) k.place(.271*x,0,.284*z, z>0 ? 0 : Math.PI, ()=>cover(k,formal));
  } else {
    const count=round ? 6 : kind==='pair' ? 2 : 4;
    for (let i=0; i<count; i++) {
      const a=tau*i/count+(count===2 ? Math.PI/2 : Math.PI/4);
      k.place(-(r-.219)*Math.sin(a), 0, (r-.219)*Math.cos(a), a, ()=>cover(k,formal));
    }
  }
  flowers(k,sofa ? -.114 : 0,kind==='pair' ? .021 : 0);
  if (sofa) lamp(k,.113,.011);
  else if (kind==='salon') lamp(k,-.035,-.158);
  else lamp(k,.006,-.213);
}

export function covers(k: Studio) {
  const {m} = k;
  for (const [i,a] of [126.85,139.35,152.15,166.42].entries()) {
    bay(k, a, windowRadius(a)-1.612, () => diningTable(k,'salon', i%2 ? m.grey : m.boucle, i===1));
  }
  for (const [i,a] of [171.33,181.72,188.15,199.2,213.68,219.62].entries()) {
    bay(k, a, windowRadius(a)-1.292, () => diningTable(k,'pair', i%2 ? m.grey : m.boucle, i===3));
  }
  for (const [i,[a,r]] of [[132.925,24.668],[145.56,24.676],[158.34,22.458]].entries()) {
    bay(k,a,r,()=>diningTable(k,'sofa',[m.cabernet,m.aqua,m.ochre][i],true));
  }
}
