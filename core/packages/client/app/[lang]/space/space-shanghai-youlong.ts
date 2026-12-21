import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { localFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { member, spanDeck } from './space-shanghai-walkway';
import { avenueTree } from './space-shanghai-avenue';
import { shrub } from './space-shanghai-furnishing';

const plan=localFace(-18.5,-19,44.879*Math.PI/180);
// View from the spiral. X of this elevation starts at the river corner.
const side:Face=(u,y,d=0)=>plan(33.446-.00155*u+d,y,-u);
const windows=[[2.06,1.359],[5.81,1.417],[8.452,1.214],[11.778,1.391],[13.797,1.349],[17.462,1.417]];

function roofs(site:CivicWorks) {
  const {g,surface}=site;
  const tile=surface('red-clay-tile'),ridge=surface('ridge-tile'),white=surface('teak-trim');
  const brick=surface('weathered-red-brick'),trim=surface('aged-bronze');
  const box=(u:number,d:number,w:number,h:number):Plan=>[[u-w,d-h],[u+w,d-h],[u+w,d+h],[u-w,d+h]];
  // A high hipped roof over the river bay, meeting a shallower pitch
  // towards Fucheng Road. The hip arrises terminate at a short ridge.
  const hip=(f:Face,outer:Plan,inner:Plan,low:number,high:number,depth:number)=>{
    const point=(p:Point,y:number)=>f(p[0],y,p[1]);
    for(let i=0;i<4;i++) {
      const k=(i+1)%4;
      const a=point(outer[i],low),b=point(outer[k],low),c=point(inner[i],high),d=point(inner[k],high);
      spanDeck(g,tile,[a,b],[c,d],depth);
      member(g,ridge,a,c,depth*.821,depth*.821,true);
      member(g,white,a,b,depth*1.197,depth*.971);
      if(Math.hypot(c[0]-d[0],c[2]-d[2])>1&&i<2)member(g,ridge,c,d,depth*.869);
    }
    const top=inner.map(([x,z])=>planPoint(f,x,z));
    g.extrude({points:top},high-depth,depth+.013,ridge);
  };
  hip(plan,box(28.989,-13.928,4.986,5.949),box(28.989,-13.177,.051,3.521),10.405,12.415,.136);
  hip(plan,box(28.989,-5.043,5.021,5.583),box(28.989,-5.112,.064,.638),10.392,14.724,.164);
  for(const [u,z] of [[33.5,-.174],[33.487,-19.047],[24.507,-19.089],[24.53,-.157]]){
    const p=plan(u,.912,z),q=plan(u,10.106,z);
    member(g,trim,p,q,.122,.122,true);
    member(g,white,q,plan(u+.46*Math.sign(u-29),10.341,z),.148);
  }
  // Twin clay pots and a stepped corbel at the chimney head.
  for (const [w,h,b,y] of [[1.01,3.574,1.047,14.807],[1.175,.124,1.238,16.491],
    [1.316,.469,1.372,16.761],[1.376,.136,1.424,17.051]]) {
    panel(g,plan,[w,h,b],[29.578,y,-5.537],brick);
  }
  for(const v of [-5.841,-5.259]) {
    const p=plan(29.589,17.291,v);
    g.add(new THREE.CylinderGeometry(.091,.102,.411,14),trim,p);
    g.add(new THREE.CylinderGeometry(.127,.117,.112,15),surface('terracotta'),[p[0],17.512,p[2]]);
  }
  // The photographed attic window has three pairs of panes under
  // a short hipped bonnet, above a much deeper unbroken rain gutter.
  for(const sign of [-1,1]) {
    const dormer:Face=(u,y,d=0)=>plan(28.986+sign*(3.897+d),y,-5.602-u*sign);
    panel(g,dormer,[2.789,1.437,1.907],[0,11.458,-.952],white);
    for(let j=-1;j<=1;j++){
      panel(g,dormer,[.794,1.141,.111],[.88*j,11.527,.053],surface('cool-heritage-glass'));
      panel(g,dormer,[.048,1.141,.055],[.88*j,11.527,.12],white);
      for(const y of [11.282,11.786])panel(g,dormer,[.794,.043,.065],[.88*j,y,.125],white);
    }
    panel(g,dormer,[3.084,.165,.48],[0,10.893,.041],white);
    hip(dormer,box(0,-1.175,1.619,1.596),box(0,-1.413,.128,.345),12.176,12.88,.109);
  }
}

function upperLights({g,surface}:CivicWorks) {
  const sash=surface('teak-trim'), stone=surface('buff-stone'),shadow=surface('aged-bronze');
  const base=6.731, height=1.562;
  for(const [u,w] of windows) {
    panel(g,side,[w+.073,height+.158,.158],[u,base+.5*height,.074],shadow);
    panel(g,side,[w-.155,height-.075,.133],[u,base+.5*height,.107],surface('cool-heritage-glass'));
    for(const s of [-1,1]) {
      panel(g,side,[.127,height+.218,.182],[u+s*(w/2+.021),base+.5*height,.119],stone);
      panel(g,side,[.071,height,.064],[u+s*(w/2-.067),base+.5*height,.193],sash);
      panel(g,side,[w+.278,.157,.302],[u,base+height*.5+s*(height/2+.035),.134],stone);
      panel(g,side,[.177,.279,.296],[u+.529*s*w,base+height-.054,.143],stone);
    }
    panel(g,side,[.067,height,.092],[u,base+height/2,.189],sash);
    panel(g,side,[w-.132,.046,.096],[u,base+height*.563,.193],sash);
    panel(g,side,[.223,.179,.204],[u,base+height+.142,.14],stone);
  }
}

// Leaves follow runners trained along the eaves. Keep the windows clear
// and let each strand taper; the photographs show exposed aggregate between.
function ivy({g,surface}:CivicWorks) {
  const grades=['shaded-ivy','maple-ivy','spring-ivy'];
  const clusters=grades.map(()=>({xyz:[] as number[],uv:[] as number[]}));
  let seed=17843;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const exposed=(u:number,y:number)=>y>8.638 || !windows.some(([p,w])=>Math.abs(p-u)<w*.51+.092);
  for(let j=0;j<72;j++) {
    const x=2.451+16.42*random(),y=10.18-random()*.44;
    const span=.47+random()*(x<6?.7:x<13?3.949:2.725);
    let prev=side(x,y,.142);
    for(let i=0;i<=span*11;i++) {
      const t=i/11;
      const u=x-t*.691+.182*Math.sin(4*t+j),h=y-t+.153*Math.cos(t*4.32+j);
      const at=side(u,h,.148);
      if(!exposed(u,h))break;
      if(i>0)member(g,surface('shaded-ivy'),prev,at,.024);
      prev=at;
      for(let n=0;n<6;n++){
        const a=u+.416*(random()-.5),b=h+.294*(random()-.5);
        if(!exposed(a,b))continue;
        const out=.164+random()*.112;
        const id=Math.min(2,Math.floor(3.41*random()));
        const {xyz,uv}=clusters[id];
        const size=.047+random()*.108;
        const bend=.93*(random()-.5);
        const row=(i:number,q:number):Vec3=>side(a+size*(i+bend*q),b+size*(q-i*bend),out+.068*Math.abs(i));
        const left=row(-.56,.176),right=row(.56,.176),tip=row(-.039,-.943),stem=row(.144,.623);
        xyz.push(...stem,...left,...tip,...stem,...tip,...right);
        uv.push(.5,1,0,.5,.5,0,.5,1,.5,0,1,.5);
      }
    }
  }
  clusters.forEach(({xyz,uv},i)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,surface(grades[i]));
  });
}

export function gardenHouse(site:CivicWorks) {
  roofs(site); upperLights(site); ivy(site); gardenAnnex(site);
  const {g,surface}=site;
  for(const [u,d,h,r] of [[36.443,-.722,8.781,2.14],[36.337,-7.066,6.36,1.441],[35.526,-19.961,7.516,2.129],
    [29.013,-23.381,8.651,3.233],[22.117,-23.11,6.538,2.119]]) {
    const [x,y,z]=plan(u,.021,d);
    avenueTree(g,[x,y,z,2.572,h,r,r*.813,d,2],surface('bark'),surface('maple-leaves'));
  }
  for(let i=0;i<29;i++){
    const z=-.558-.719*i;
    shrub(site,planPoint(plan,34.689+.23*Math.sin(i*4.478),z),.469,.81+.19*Math.sin(i*4.327),'boxwood');
  }
}

// The adjacent X0-3 service building was already modelled at one storey.
// Extend only its two canopy ends to the retained outline in the 2026 plan.
function gardenAnnex({g,surface}:CivicWorks) {
  const outline:Plan=[[-32.17,-66.22],[-12.44,-47.65],[-8.7,-51.62],[1.59,-41.92],
    [8.6,-49.37],[-12.98,-69.69],[-19.06,-63.24],[-27.49,-71.18]];
  g.extrude({points:outline},4.799,.468,surface('bronze-coping'));
  const paving=outline.map(([u,v]):Point=>[-12+(u+12)*1.006,-54+(v+54)*1.021]);
  g.extrude({points:paving},-.251,.973,surface('pale-pavers'));
  for(const i of [0,1,2,3,4,5,6,7]) {
    const [x,z]=outline[i];
    member(g,surface('dark-steel-rail'),[x,.707,z],[x,4.866,z],.187);
  }
}
