import * as THREE from 'three';
import { scanner } from './instruments';
import { ball, box, mesh, ring, rod, type ShipKit } from './kit';
import { vesselSpecs } from './specs';
import { levels, rounded, run, slab, type StarMaterials } from './star-decks';

const [,gallery,bridge,terrace]=levels;

function weatherDeck(group:THREE.Group,m:StarMaterials) {
  // Only the middle is sheltered. Leave a path on each side of the
  // inclined canopy supports and keep the stair landing at the stern clear.
  for(const side of [-1,1]) {
    const x=5.26*side;
    for(const z of [-9.53,-6.78,-3.17,2.76,6.62,...(side>0?[10.26]:[])]) {
      for(const dz of [-.892,.892]) {
        box(group,m.enamel,[x,terrace+.213,z+dz],[.558,.424,.083]);
        box(group,m.steel,[x+.239*side,terrace+.596,z+dz],[.065,.493,.051],[0,0,-side*.119]);
      }
      for(let i=-2;i<=2;i++)box(group,m.teak,[x+i*.113,terrace+.453,z],[.103,.064,2.241]);
      for(let i=0;i<3;i++) {
        box(group,m.teak,[x+side*(.215+i*.014),terrace+.592+i*.125,z],[.057,.112,2.24],[0,0,-side*.119]);
      }
    }
    for(const z of [-.771,4.862]) {
      rod(group,m.steel,[x,terrace,z],[x,terrace+.714,z],.053,7);
      rod(group,m.steel,[x,terrace,z],[x,terrace+.054,z],.222,10);
      rod(group,m.teak,[x,terrace+.71,z],[x,terrace+.774,z],.417,14);
    }
    for(let i=0;i<6;i++) {
      const z=-11.56+i*4.541;
      box(group,m.frame,[side*6.256,terrace+.32,z],[.121,.411,.21]);
      box(group,m.warm,[side*6.188,terrace+.389,z],[.019,.132,.137]);
    }
    for(const [y,w,z] of [[gallery,6.527,18.474],[bridge,6.556,11.46],[terrace,6.301,-6.065]]) {
      const x=side*w, cy=y+.602;
      box(group,m.steel,[x,cy,z],[.068,.74,.044]);
      ring(group,m.orange,[x-side*.137,cy,z],.291,.073,[0,Math.PI/2,0],18);
      for(const sign of [-1,1]) {
        box(group,m.enamel,[x-side*.137,cy+.294*sign,z],[.154,.143,.083]);
        box(group,m.enamel,[x-side*.137,cy,z+.294*sign],[.154,.083,.143]);
        box(group,m.steel,[x-side*.063,cy-.242,z+.114*sign],[.202,.054,.053]);
      }
    }
  }
}

function canopy(kit:ShipKit,m:StarMaterials) {
  const group=kit.part('star-awning','decks','观景台顶篷','Observation canopy',[0,13.5,1]);
  const n=kit.detail?9:2;
  const roof=rounded(4.774,-4.793,8.23,4.132,n);
  slab(group,m.enamel,roof,13.623,.277);
  slab(group,m.enamel,rounded(4.096,-4.055,7.496,4.032,n),13.916,.293);
  if(kit.detail) {
    run(group,m.blue,[...roof,roof[0]],13.468,.055,.048);
    const lights=rounded(3.897,-3.924,7.359,3.862,6);
    run(group,m.warm,[...lights,lights[0]],13.339,.023,.117);
  }
  for(const side of [-1,1]) {
    // Each slanted pylon is split into two strakes with a slot for daylight.
    const spans=kit.detail?[[-.589,.333],[.56,1.479]]:[[-.589,1.479]];
    for(const [a,b] of spans) {
      const shape=new THREE.Shape();
      shape.moveTo(a,terrace); shape.lineTo(b,terrace);
      shape.lineTo(b+2.215,13.367); shape.lineTo(a+2.215,13.367);
      shape.closePath();
      const geometry=new THREE.ExtrudeGeometry(shape,{depth:.463,bevelEnabled:false});
      mesh(group,m.enamel,geometry.rotateY(-Math.PI/2).translate(side*3.154+.2315,0,0));
      if(kit.detail) {
        const x=side*3.394;
        rod(group,m.steel,[x,terrace,b],[x,13.367,b+2.215],.05,7);
      }
    }
    if(!kit.detail)continue;
    for(let i=0;i<8;i++) {
      const z=-2.399+1.184*i;
      box(group,m.steel,[side*1.386,13.328,z],[2.773,.039,.073]);
      box(group,m.warm,[side*1.386,13.295,z],[1.98,.027,.038]);
    }
  }
}

function navLights(kit:ShipKit,m:StarMaterials) {
  const p=kit.part('star-nav-lights','navigation','航行灯与信号桅','Navigation lights and mast',[0,15.1,-1]);
  const limit=vesselSpecs.star.airDraft;
  const white=kit.lamp(0xfff3ce,1.87);
  const z=4.893;
  rod(p,m.enamel,[0,13.915,z],[0,limit-.117,z],.091,7,.039);
  ball(p,white,[0,limit-.062,z],[.064,.062,.064],7);
  for(const s of [-1,1]) {
    const lantern=kit.lamp(s<0?0xff3436:0x21e683,2.35);
    const x=s*6.558;
    box(p,m.frame,[x,10.674,-8.421],[.369,.098,.734]);
    box(p,m.frame,[x-.144*s,10.843,-8.421],[.058,.282,.718]);
    box(p,m.frame,[x,10.843,-8.092],[.332,.282,.052]);
    rod(p,lantern,[x,10.713,-8.394],[x,10.948,-8.394],.106,8);
    if(!kit.detail)continue;
    rod(p,m.steel,[x,10.946,-8.394],[x,10.978,-8.394],.118,8);
    rod(p,m.steel,[s*.677,13.915,z],[s*.814,14.91,z],.015,5);
    box(p,m.enamel,[s*.482,14.278,z],[.964,.047,.086]);
    rod(p,m.frame,[s*1.462,13.92,-1.57],[s*1.462,14.014,-1.57],.231,10);
    ball(p,m.enamel,[s*1.462,14.148,-1.57],[.264,.244,.264],10);
    rod(p,m.enamel,[s*2.67,13.92,2],[s*2.67,14.146,2],.055,6);
    rod(p,m.steel,[s*2.67,14.146,2.09],[s*2.67,14.146,1.51],.053,9,.142);
  }
  box(p,white,[0,10.494,15.327],[.411,.12,.063]);
  if(!kit.detail)return;
  rod(p,m.enamel,[0,13.915,-.594],[0,14.29,-.594],.207,10);
  box(p,m.frame,[0,14.303,-.594],[.527,.122,.331]);
  scanner(kit,p,[0,14.438,-.594],[2.337,.163,.226],m.enamel,.184);
}

export function terraceEquipment(kit:ShipKit,m:StarMaterials) {
  canopy(kit,m);
  navLights(kit,m);
  if(kit.detail) {
    const p=kit.part('star-outdoor-fittings','equipment','露台座椅与救生圈','Deck seating and lifebuoys',[0,11.8,4]);
    weatherDeck(p,m);
  }
}
