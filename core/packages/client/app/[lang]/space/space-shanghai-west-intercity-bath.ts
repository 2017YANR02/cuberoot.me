import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { localFace, type Point } from './space-shanghai-block';
import { type IC, pi, signs, twoPi } from './space-shanghai-west-intercity-kit';
import { drape } from './space-shanghai-west-intercity-bedroom';

function bathtub(k:IC) {
  // The tub has a tapered shell, hollow bowl and a rolled edge that rises
  // a few centimetres at its ends. The plug sits on the actual inner floor.
  const {m,drum}=k;
  const x=23.451,z=15.039;
  const section:[number,number,number][]=[
    [.748,.313,.011],[.765,.324,.057],[.818,.359,.186],[.919,.404,.464],
    [.986,.433,.591],[.994,.439,.625],[.985,.433,.643],[.946,.392,.643],
    [.925,.385,.633],[.911,.38,.588],[.839,.345,.372],[.758,.301,.211],
    [.697,.268,.172],[.583,.212,.15],
  ];
  const power=(t:number)=>Math.sign(t)*Math.abs(t)**.857;
  const sample=(i:number,p:number):Vec3=>{
    const [rx,rz,h]=section[p],t=twoPi*i/48,u=power(Math.cos(t)),v=power(Math.sin(t));
    return [x+rx*u,h+.047*u*u*(p<2||p>11?0:Math.sin((p-1)*pi/11)),z+rz*v];
  };
  const xyz:number[]=[],uv:number[]=[],ix:number[]=[];
  for(let p=0;p<section.length;p++)for(let j=0;j<=48;j++){
    const a=p*49+j;
    xyz.push(...sample(j,p));uv.push(j/48,p/(section.length-1));
    if (j<48&&p<section.length-1)ix.push(a,a+49,a+50,a,a+50,a+1);
  }
  const tub=new THREE.BufferGeometry();
  tub.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  tub.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  tub.setIndex(ix);tub.computeVertexNormals();
  k.g.add(tub,m.china.material);
  for(let j=0;j<48;j++)m.china.triangle([x,.15,z],sample(j+1,13),sample(j,13));
  drum(m.steel,23.16,.159,z,.039,.014,.039,12);
  const faucetX=22.311;
  drum(m.steel,faucetX,.032,z,.104,.043,.104,12);
  drum(m.steel,faucetX,.429,z,.029,.787,.029,9);
  m.steel.strut([faucetX,.793,z],[22.743,.793,z],.052,8);
  m.steel.strut([22.725,.793,z],[22.725,.753,z],.042,7);
  m.black.strut([faucetX,.83,z],[22.25,1.01,z-.076],.04,7);
  const hose=Array.from({length:21},(_,i):Vec3=>{
    const t=i/20;
    return [faucetX+.169*Math.sin(1.32*pi*t),.711-.547*Math.sin(t*pi),z-.11-.128*Math.sin(t*pi)];
  });
  m.steel.chain(hose,.015,5);
  drape(k,21.899,15.78,.56,0);
  drape(k,25.024,15.78,.51,pi);
}

function wetRooms(k:IC) {
  const {m,box,drum,ellipse,soft,pane,span}=k;
  // WC and shower flank the vanity. Their dark glass sliders are parked
  // over the fixed side lights. The opening always stays at least 0.72 m.
  for(const [a,b] of [[8.964,10.492],[12.771,14.35]]) {
    span(m.ash,21.5,23.035,0,2.97,a,a+.087);
    span(m.ash,21.5,23.035,0,2.97,b-.083,b);
    const face=localFace(23.024,b, -pi/2);
    pane(m.glass,face,.076,.653,.044,2.54,.004);
    pane(m.glass,face,.136,.682,.044,2.54,.042);
    for (const z of [b-.087,b-.68])box(m.black,23.044,1.266,z,.066,2.529,.049);
    for (let i=0;i<18;i++) box(m.bronze,23.036,1.296,b-.117-i*.031,.019,2.478,.006);
    box(m.black,23,2.534,(a+b)*.5,.101,.068,b-a);
    box(m.ash,23.009,2.767,(a+b)*.5,.184,.405,b-a);
    drum(m.steel,23.132,1.214,b-.546,.017,.571,.017,8);
    for (const y of [.941,1.482])m.steel.strut([23.063,y,b-.544],[23.145,y,b-.544],.023,6);
    box(m.amber,21.779,2.917,(a+b)*.5,.105,.044,b-a-.17);
  }
  // Rain shower, hand shower, alcove with three dispensers and a slotted drain.
  box(m.charcoal,22.27,.029,9.726,1.429,.039,1.348);
  box(m.steel,22.179,.051,9.19,.934,.01,.083);
  for(let j=0;j<16;j++)box(m.shadow,21.774+.054*j,.058,9.191,.026,.004,.061);
  drum(m.steel,22.241,2.63,9.719,.022,.671,.022,8);
  drum(m.steel,22.241,2.302,9.719,.161,.043,.161,24);
  for(let i=0;i<16;i++)drum(m.black,22.241+.122*Math.sin(i*pi/8),2.279,9.719+.122*Math.cos(i*pi/8),.009,.008,.009,5);
  drum(m.steel,21.679,1.528,9.723,.018,.866,.018,8);
  for (const y of [1.107,1.941])m.steel.strut([21.55,y,9.723],[21.706,y,9.723],.032,7);
  m.steel.strut([21.701,1.618,9.711],[21.857,1.944,9.714],.037,8);
  ellipse(m.black,21.839,1.934,9.714,.059,.073,.071);
  m.steel.chain(Array.from({length:23},(_,i):Vec3=>{
    const t=i/22;
    return [21.688+.093*Math.sin(pi*t),1.619-.483*t-.986*Math.sin(pi*t),9.722-.21*t];
  }),.014,5);
  box(m.steel,21.636,1.104,9.713,.164,.096,.513);
  box(m.black,22.051,1.185,10.273,.576,.041,.207);
  for (let i=0;i<3;i++) {
    const x=21.897+i*.154;
    drum(m.bronze,x,1.296,10.25,.049,.177,.046,10);
    drum(m.steel,x,1.414,10.25,.023,.059,.021,8);
    box(m.black,x,1.439,10.21,.034,.028,.099);
  }
  // Wall-hung sanitary ware and a divided flush plate.
  box(m.plaster,21.716,.684,13.587,.347,1.364,1.344);
  ellipse(m.china,22.11,.328,13.546,.393,.199,.23,16);
  soft(m.china,22.175,.484,13.548,.682,.073,.479,.036);
  soft(m.linen,22.171,.535,13.542,.663,.034,.467,.015);
  box(m.steel,21.894,1.01,13.532,.021,.142,.241);
  for(const s of signs)box(m.charcoal,21.91,1.013,13.532+s*.051,.013,.087,.086);
}

function washstand(k:IC) {
  const {m,span,box,drum,soft}=k;
  const top=10.52,end=12.744;
  span(m.charcoal,21.561,22.281,.114,.238,top,end);
  span(m.walnut,21.561,21.77,.238,.666,top,end);
  span(m.marble,21.564,22.281,.67,.864,top,end);
  for(const z of [10.989,12.248]) {
    soft(m.china,21.985,.884,z,.457,.079,.613,.037);
    soft(m.ash,21.984,.926,z,.372,.011,.497,.005);
    drum(m.steel,22.007,.935,z,.024,.009,.024,8);
    drum(m.steel,21.702,1.032,z,.028,.331,.028,8);
    m.steel.strut([21.702,1.175,z],[21.922,1.175,z],.04,8);
    m.steel.strut([21.702,1.191,z],[21.731,1.24,z-.089],.023,6);
    for(const s of signs) {
      box(m.black,21.735,1.033,z+s*.434,.021,.121,.109);
      soft(m.linen,22.037,.309,z+s*.154,.443,.12,.273,.042);
    }
    soft(m.linen,22.039,.433,z,.43,.124,.284,.047);
  }
  box(m.steel,21.626,1.715,11.623,.049,1.539,2.128);
  for(const z of [10.621,12.629])box(m.lamp,21.674,1.717,z,.042,1.465,.03);
  box(m.amber,21.697,.932,11.624,.018,.039,2.173);
  box(m.amber,22.14,.649,11.632,.046,.049,2.154);
  for (let i=0;i<3;i++) {
    const z=11.502+i*.125;
    drum(m.bronze,21.877,.954,z,.045,.184,.045,9);
    drum(m.black,21.877,1.063,z,.023,.045,.023,6);
  }
  // A shallow oval vanity and round freestanding mirror across the bath.
  soft(m.marble,25.037,.785,13.367,.545,.068,1.493,.033);
  for(const s of signs) {
    const z=13.37+s*.614;
    box(m.black,25.018,.377,z,.047,.761,.035);
    box(m.black,25.047,.018,z,.482,.036,.046);
  }
  drum(m.black,25.043,.971,13.377,.087,.289,.014,12);
  m.black.strut([25.01,1.265,13.369],[25.071,1.265,13.369],.431,24);
  const disk=new THREE.CylinderGeometry(.2,.2,.022,22).rotateZ(pi/2);
  k.g.add(disk,m.steel.material,[25.004,1.265,13.37]);
  k.drum(m.taupe,24.366,.238,13.362,.231,.465,.231,20);
}

export function bathroom(k:IC) {
  const {m,box,soft}=k;
  wetRooms(k);
  bathtub(k);
  washstand(k);
  // The wardrobe preserves 0.84 m clearance at the shower jamb.
  box(m.oak,24.584,1.466,9.038,1.338,2.932,.152);
  box(m.walnut,24.59,.221,9.359,1.333,.442,.578);
  soft(m.taupe,24.59,.473,9.357,1.318,.081,.566,.031);
  box(m.shadow,24.586,2.216,9.343,1.332,.069,.594);
  box(m.lamp,24.588,2.176,9.507,1.21,.023,.036);
  m.steel.strut([23.958,2.058,9.358],[25.207,2.058,9.358],.027,8);
  for(let i=0;i<4;i++){
    const x=24.643+i*.107;
    const points:[number,number,number][]=[[x,2.066,9.361],[x,1.96,9.361],[x,1.869,9.549],
      [x,1.863,9.171],[x,1.96,9.363]];
    m.walnut.chain(points,.022,5);
  }
  const outline:Point[]=[[23.58,.514],[23.631,1.467],[23.658,1.497],[23.709,1.493],[23.734,1.466],[23.734,1.396]];
  m.black.chain(outline.map(([x,y])=>[x+.457,y,9.226]),.022,6);
  box(m.ash,24.378,1.144,9.247,.251,1.216,.059,.091);
  for(const s of signs)box(m.black,24.379+s*.099,1.053,9.321,.026,1.043,.033);
}
