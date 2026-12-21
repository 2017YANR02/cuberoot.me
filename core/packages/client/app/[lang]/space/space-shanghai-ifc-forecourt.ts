import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShopKit } from './space-shanghai-apple';
import { front, length, localFace, panel, planPoint, scaled, wall, wordmark, type Point, type Plan } from './space-shanghai-block';
import { mallMark } from './space-shanghai-ifc-signs';
import { azimuth, cutLine, plazaOrigin } from './space-shanghai-ifc-court';
import { tree } from './space-shanghai-planting';
import { path } from './space-shanghai-plaza';
import labels from './space-shanghai-inscriptions.json';

function relative([x,z]:Point):Point { return [x-plazaOrigin[0],z-plazaOrigin[1]]; }

export function ifcForecourt(g:CityGeometry,font:Font,roads:ShanghaiRoad[],kit:ShopKit) {
  const {steel,stone,edge,clear,ivory,border,granite,lit,boxwood,frame,leaves,bark}=kit;
  const pad:Plan=[[-264.5,1604.11],[-265.4,1552],[-234.7,1526],[-216,1514],[-193,1521],
    [-155.3,1546.4],[-165.5,1584.1],[-171.4,1592.2],[-181,1598],[-194,1601.62],[-211,1603.51]];
  g.extrude({points:pad.map(relative),holes:[cutLine]},-.168,.192,granite);
  const outer=roads.find(r=>r.id===166128035);
  if(outer)path(g,outer.points.map(relative),2.18,.058,ivory);
  // Two small glazed lifts on the shoulders of the square.
  for(const c of [[-183.88,1537.36],[-212.55,1593.14]] as Plan) {
    const [x,z]=relative(c),face=localFace(x,z,Math.atan2(-z,-x)-Math.PI/2);
    const outline:Plan=[[-1.9,-1.67],[1.9,-1.67],[1.9,1.67],[-1.9,1.67]].map(([u,v])=>planPoint(face,u,v));
    wall(g,outline,.137,3.798,clear);
    panel(g,face,[3.99,.236,3.618],[0,.069,0],border);
    panel(g,face,[4.09,.255,3.62],[0,3.895,0],steel);
    panel(g,face,[3.26,.121,1.411],[0,2.767,2.118],clear);
    panel(g,face,[3.38,.081,2.986],[0,3.753,0],lit);
    panel(g,face,[2.413,3.441,1.809],[0,1.89,-.301],frame);
    for(const u of [-1,1]) {
      for(const v of [-1,1])panel(g,face,[.155,3.861,.155],[u*1.9,1.941,v*1.67],steel);
      panel(g,face,[.854,2.41,.163],[u*.443,1.327,1.715],steel);
      panel(g,face,[.119,2.549,.187],[u*.932,1.399,1.812],edge);
    }
  }
  const axis=localFace(0,0,azimuth-Math.PI/2);
  const sign=localFace(...planPoint(axis,15.87,20.53),azimuth-Math.PI/2-.268);
  const lower:Plan=[[-5.54,-.93],[5.49,-.93],[5.49,.51],[-5.54,.51]].map(([u,d])=>planPoint(sign,u,d));
  const upper:Plan=[[-4.31,-.728],[5.49,-.728],[5.49,.51],[-4.31,.51]].map(([u,d])=>planPoint(sign,u,d));
  panel(g,sign,[13.63,.293,3.18],[0,.224,-.217],stone);
  panel(g,sign,[13.11,.862,2.931],[0,.634,-.223],boxwood);
  wall(g,lower,.71,7.152,kit.dark,upper);
  g.extrude({points:upper},7.13,.092,kit.dark);
  panel(g,sign,[10.05,.065,.12],[.363,1.672,.536],kit.gold);
  mallMark(g,sign,font,4.96,.589,1.792,kit.gold,kit.red);
  wordmark(g,sign,font,labels.ifcText,[0,2.872,.619],7.703,.677,lit,{depth:.067,weight:0});
  const boxes:Plan[]=[
    [[-261.35,1558.6],[-247.95,1542.62],[-238.77,1543.89],[-254.8,1560.74]],
    [[-259.62,1562.4],[-243.14,1559.9],[-232.8,1567.72],[-250.29,1574.45]],
    [[-173.36,1540.93],[-159.57,1548.95],[-166.66,1556.32],[-177.59,1548.21]],
    [[-166.33,1559.62],[-172.48,1584.26],[-176.65,1585.57],[-176.67,1561.28]],
  ];
  for(const raw of boxes){
    const bed=raw.map(relative);
    const root:Point=[0,0];
    for(const p of bed){root[0]+=p[0]/4;root[1]+=p[1]/4;}
    g.extrude({points:bed},-.08,.367,stone);
    g.extrude({points:scaled(bed,.937,root)},.224,.552,boxwood);
    for(const s of [-.332,0,.332]){
      const dx=(bed[1][0]+bed[2][0]-bed[3][0]-bed[0][0])/2,dz=(bed[1][1]+bed[2][1]-bed[3][1]-bed[0][1])/2;
      tree(g,[root[0]+s*dx,.535,root[1]+s*dz],5.1+s,1.76,bark,leaves);
    }
  }
  const drive=roads.find(r=>r.id===166128034)?.points.slice(1,8).map(relative);
  if(drive) {
    const curve=new THREE.CatmullRomCurve3(drive.map(([x,z])=>new THREE.Vector3(x,0,z)));
    const span=curve.getLength();
    for(let d=8;d<span-1;d+=3) {
      const point=curve.getPointAt(d/span),v=curve.getTangentAt(d/span);
      const p:Point=[point.x+3.04*v.z,point.z-3.04*v.x];
      if(length(p,relative([-236.2,1588]))<15.55||length(p,drive[3])<6.05||length(p,relative([-212.55,1593.14]))<3.791)continue;
      const f=localFace(...p,Math.atan2(v.z,v.x)+Math.PI/4);
      panel(g,f,[.25,.659,.25],[0,.293,0],ivory);
      panel(g,f,[.267,.066,.267],[0,.544,0],lit);
    }
  }
  basin(g,kit);
}

// Separate from the former water ring around the glass cylinder. The
// larger pool beside the south tower retains three nested curved rims.
function basin(g:CityGeometry,kit:ShopKit) {
  const {ivory,steel,dark,border,pool,glow}=kit;
  const [x,z]=relative([-236.2,1588]);
  const place=(r:number,h:number,depth:number,n:number,m:THREE.Material)=>
    g.add(new THREE.CylinderGeometry(r,r,depth,n),m,[x,h-depth/2,z]);
  place(15.3,.079,.184,84,ivory);
  for(const [r,h,n] of [[12.45,.694,80],[5.10,.834,40],[2.45,1.004,24]]){
    const p:Plan=Array.from({length:n},(_,i)=>[x+r*Math.cos(i*Math.PI*2/n),z+r*Math.sin(i*Math.PI*2/n)]);
    for(let i=0;i<n;i++){
      const a=p[i],b=p[(i+1)%n],face=front(a,b);
      panel(g,face,[length(a,b)+.014,h-.069,.197],[0,(h+.055)/2,-.093],[border,dark,border,steel][i%4]);
    }
    place(r+.007,h-.049,.107,n,steel);
    place(r-.184,h-.023,.066,n,pool);
    if(n===80)for(let j=0;j<24;j++){
      g.add(new THREE.SphereGeometry(.056,8,5),glow,[x+(r-.36)*Math.cos(j*Math.PI/12),h-.017,z+(r-.36)*Math.sin(j*Math.PI/12)]);
    }
  }
}
