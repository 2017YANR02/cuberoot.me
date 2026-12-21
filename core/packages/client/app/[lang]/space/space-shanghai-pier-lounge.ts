import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { avenueTree } from './space-shanghai-avenue';
import {
  between,front,lettering,localFace,onFace,panel,planPoint,scaled,wall,type Plan,type Point,
} from './space-shanghai-block';
import { facet,type CivicWorks } from './space-shanghai-civic';
import labels from './space-shanghai-inscriptions.json';

// U points north along the wharf, V towards the bicycle path. The lobby
// is recessed into the bank. The boat landing is a further 510 mm below.
export const pavilion=localFace(0,0,Math.atan2(-.686,.7276));
const floor=2.31, ceiling=5.33;
const uv=(u:number,v:number):Point=>planPoint(pavilion,u,v);
export function rectangle(left:number,right:number,front:number,rear:number):Plan {
  return [uv(left,front),uv(right,front),uv(right,rear),uv(left,rear)];
}
const eye=uv(6.74,6.217);
const patio=Array.from({length:3},(_,j)=>{
  const a=(170.71+120*j)*Math.PI/180;
  return uv(6.74+Math.cos(a)*5.4/Math.sqrt(3),6.217+Math.sin(a)*5.4/Math.sqrt(3));
});
const circle=(u:number,v:number,r:number,steps=52):Plan=>Array.from({length:steps},(_,j)=>
  uv(u+r*Math.cos(j*2*Math.PI/steps),v+r*Math.sin(j*2*Math.PI/steps)));

export const PIER_TERRAZZO='pudong-terrazzo-v1';
export function whiteTerrazzo(m:THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=PIER_TERRAZZO;
  m.customProgramCacheKey=()=>PIER_TERRAZZO;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    const vars='varying vec3 loungeP, loungeN;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      loungeP=vec3(dot(position.xz,vec2(.7276,-.686)),position.y,dot(position.xz,vec2(.686,.7276)));
      loungeN=normal;
    `);
    shader.fragmentShader=vars+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 floorPoint=loungeP.xz-vec2(13.463,7.5);
      float radius=length(floorPoint);
      float porch=length(loungeP.xz-vec2(6.74,6.217));
      float sky=exp(-.105*radius*radius)*(.723+.277*smoothstep(1.65,2.41,radius));
      float well=exp(-.044*pow(porch-2.861,2.));
      vec3 flakes=fract(floor(loungeP*171.)*vec3(.4533,.3239,.639));
      flakes+=dot(flakes,flakes.zyx+39.1);
      float sparkle=fract((flakes.x+flakes.z)*flakes.y);
      float crisp=1.-smoothstep(.002,.058,length(fwidth(loungeP)));
      float radiusOfCut=fract(porch*1.508+.5);
      float fw=max(fwidth(porch)*1.508,.001);
      float cut=clamp(.5+(.005-abs(radiusOfCut-.5))/fw,0.,1.)*min(1.,.02/fw);
      float deck=1.-smoothstep(2.34,2.39,loungeP.y);
      diffuseColor.rgb*=(1.+.196*crisp*(sparkle-.5)-.15*deck*cut);
      diffuseColor.rgb*=.867+.14*min(1.,sky+well);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float wash=.088+.317*sky+.376*well+.098*abs(loungeN.y);
      float downlight=exp(-1.177*length(loungeP.xz-vec2(2.724,7.914)));
      totalEmissiveRadiance+=vec3(.988,.971,.843)*(wash+.891*downlight)*cityNight;
    `);
  };
  return m;
}

// All three triangular blades have a single toe. The upper plate is
// thicker than the toe and folds back below the three short bearings.
function canopy({g,surface,finish}:CivicWorks,white:THREE.Material) {
  const soffit=finish('luminous soffit',0xf4f4ed,.193,.368,.734);
  const steel=surface('warm-white-metal'), seam=surface('brushed-metal'),light=surface('warm-white');
  const edge=rectangle(0,18,3,12);
  const crown=scaled(patio,1.037,eye),soil=scaled(patio,.89,eye);
  const dome=circle(13.46,7.5,3.692,80);
  g.extrude({points:edge,holes:[patio,dome]},ceiling,.058,soffit);
  for(let j=0;j<3;j++) {
    const next=(j+2)%3;
    const a=patio[j],b=patio[next],toe=between(eye,a,.906);
    const step=between(a,b,.028);
    const side=front(a,b);
    const foot=front(toe,between(toe,b,.1));
    const width=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const half=width/2;
    const wedge=(s:number):Vec3[]=>[
      foot(Math.hypot(toe[0]-b[0],toe[1]-b[1])*.05,floor,s*.028),
      side(half,ceiling-.142,s*.098),side(-half,ceiling-.142,s*.098),
    ];
    const outer=wedge(1),inner=wedge(-1);
    facet(g,white,outer);facet(g,white,inner);
    for(let i=0;i<3;i++){
      const k=(i+1)%3;
      facet(g,white,[inner[i],outer[i],outer[k],inner[k]]);
    }
    const p=between(step,a,.528);
    g.box([.161,.168,.168],[p[0],ceiling-.078,p[1]],steel);
    const lip=(u:number)=>side(u,ceiling-.047,.038);
    facet(g,steel,[outer[1],outer[2],lip(-half),lip(half)]);
  }
  g.extrude({points:soil},floor-.032,.116,surface('low-sedum'));
  // The thin steel box has three fall lines meeting the tree opening.
  const eave=edge.map(([x,z]):Vec3=>[x,ceiling+.057,z]);
  const rim=crown.map(([x,z],i):Vec3=>[x,ceiling+[.356,.417,.39][i],z]);
  const top=(...points:Vec3[])=>facet(g,steel,points);
  top(eave[0],eave[1],rim[1]);top(eave[0],rim[1],rim[0]);
  top(eave[1],eave[2],rim[2]);top(eave[1],rim[2],rim[1]);
  top(eave[2],eave[3],rim[2]);top(eave[3],rim[0],rim[2]);top(eave[3],eave[0],rim[0]);
  wall(g,patio,ceiling+.055,rim.map(p=>p[1]),steel,crown);
  for(const u of [.47,9,17.53])for(const v of [3.468,11.532]){
    g.beam(pavilion(u,floor,v),pavilion(u,ceiling,v),.047,seam,.047,true);
  }

  // Nine concentric 12 mm steel steps lift the centre by 108 mm.
  for(let j=0;j<9;j++){
    const r=3.692-j*.394,datum=ceiling+.012*(j+1);
    const points=circle(13.46,7.5,r,80),holes=j===8?[]:[circle(13.46,7.5,r-.394,80)];
    g.extrude({points,holes},datum,.014,soffit);
    wall(g,points.slice().reverse(),datum-.012,datum,seam);
  }
  const trim=finish('recessed pin spots',0x5f6461,.312,.38,.063);
  let seed=108;
  const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<98;i++){
    const u=.218+17.554*random(),v=3.213+8.557*random();
    const r=Math.hypot(u-13.46,v-7.5);
    if(Math.hypot(u-6.74,v-6.217)<3.131)continue;
    const h=ceiling+.012*THREE.MathUtils.clamp(Math.ceil((3.692-r)/.394),0,9);
    g.add(new THREE.CylinderGeometry(.033,.033,.019,7),trim,pavilion(u,h-.003,v));
    g.add(new THREE.CircleGeometry(.023,7).rotateX(Math.PI/2),light,pavilion(u,h-.016,v));
  }
}

function island({g,surface}:CivicWorks,white:THREE.Material) {
  const metal=surface('satin-stainless');
  const u=13.46,v=7.5;
  function arc(radius:number,start:number,end:number,steps=52) {
    return Array.from({length:steps+1},(_,j)=>{
      const a=start+(end-start)*j/steps;
      return uv(u+radius*Math.cos(a),v+radius*Math.sin(a));
    });
  }
  const ring=(r:number,inner:number,from:number,to:number,h:number,w:number,mat=white)=>{
    g.extrude({points:arc(r,from,to).concat(arc(inner,from,to).reverse())},floor+h,w,mat);
  };
  const from=.24,to=2*Math.PI-.584;
  ring(1.608,1.437,from,to,0,.111,metal);
  ring(1.673,1.579,from,to,.103,.995);
  ring(1.589,.964,from,to,.816,.089);
  ring(1.637,1.067,from,1.116,.905,.191);
  ring(1.625,1.032,5.184,to,.906,.187);
  const bowl=pavilion(13.442,floor+.907,6.226);
  g.add(new THREE.CylinderGeometry(.158,.147,.022,24),surface('charcoal'),bowl);
  g.add(new THREE.TorusGeometry(.164,.009,5,24).rotateX(Math.PI/2),metal,bowl);
  const tap=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,-.22),new THREE.Vector3(0,.23,-.22),
    new THREE.Vector3(0,.289,-.138),new THREE.Vector3(0,.25,-.054),new THREE.Vector3(0,.19,-.044)]);
  onFace(g,pavilion,new THREE.TubeGeometry(tap,14,.011,6,false).translate(13.442,floor+.902,6.226),metal);
  for(const a of [1.197,2.615,4.374,5.57]) {
    const f=localFace(...uv(u+1.317*Math.cos(a),v+1.317*Math.sin(a)),a+Math.atan2(-.686,.7276));
    panel(g,f,[.561,.764,.044],[0,floor+.465,0],white);
  }
}

export function lounge(site:CivicWorks) {
  const {g,surface,font,finish}=site;
  const white=whiteTerrazzo(finish('white terrazzo',0xf2f1ea,.104,.537,.001));
  const ink=finish('slender sign',0x424945,.557,.294,.289);
  const glass=surface('glass-clear'),trim=surface('brushed-metal');
  g.extrude({points:rectangle(0,18,3,12),holes:[scaled(patio,.884,eye)]},floor-.388,.388,white);
  canopy(site,white);
  island(site,white);
  const room=rectangle(9,17.563,3.404,11.596);
  room.forEach((p,i)=>{
    const q=room[(i+1)%4],f=front(p,q);
    const w=Math.hypot(q[0]-p[0],q[1]-p[1]);
    const entry=i===3,n=entry?4:5;
    const joint=(u:number)=>panel(g,f,[.014,ceiling-floor,.018],[u,(floor+ceiling)*.5,.002],trim);
    wall(g,[p,q],floor+.009,ceiling-.017,glass,undefined,false);
    for(let j=0;j<=n;j++)joint(w*(j/n-.5));
    panel(g,f,[w,.041,.064],[0,ceiling-.023,0],trim);
    if(entry){
      for(const u of [-.163,.163]){
        panel(g,f,[.031,1.007,.038],[u,floor+1.311,.098],trim);
        for(const y of [.898,1.74])panel(g,f,[.037,.042,.104],[u,floor+y,.05],trim);
      }
    } else {
      panel(g,f,[w+.089,.264,.336],[0,floor-.179,.208],trim);
      const h=i===0?.359:i===1?.56:.614;
      panel(g,f,[w+1.074,h+.177,.147],[0,floor+h/2-.092,.742],white);
      for(let j=0;j<5;j++){
        panel(g,f,[w,.024,.032],[0,floor-.018,.134+j*.081],trim);
      }
    }
    if(i===2)lettering(g,f,font,labels.pearlPier,[1.563,4.77,.047],3.882,.371,ink,.035);
  });
  // The trees are retained on either side of the canopy. Their branch
  // forks start above the folded box, leaving the steel opening unobstructed.
  for(const [u,v,h,r,angle]of [[6.74,6.217,3.921,3.266,-.318],[6.51,1.691,3.814,3.572,.744]]){
    avenueTree(g,[...pavilion(u,floor,v),h,r*1.45,r,.86*r,angle,1],surface('bark'),surface('privet-leaves'));
  }
}
