import * as THREE from 'three';
import { front, onFace, panel, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { CivicWorks } from './space-shanghai-civic';

// The mark on both vents is a negative drawing of the museum plan and a
// staggered monogram. Coordinates follow the front photograph, in units of
// 1/1000 of the plan width. Leave narrow bridges of stone between cuts.
const galleries: Plan[] = [
  [[355,0],[529,96],[522,114],[344,19]],
  [[335,39],[514,137],[301,541],[119,438],[127,423],[245,483],[426,143],[313,81]],
  [[298,107],[379,150],[245,413],[165,364]],
  [[54,443],[138,488],[129,504],[45,458]],
  [[542,40],[930,40],[930,105],[749,105],[749,72],[542,72]],
  [[630,136],[713,183],[690,227],[606,181]],
  [[521,234],[716,338],[701,367],[745,389],[729,418],[494,291]],
  [[512,374],[607,427],[521,592],[422,541]],
  [[451,342],[468,351],[386,516],[366,503]],
  [[639,445],[657,453],[579,612],[561,604]],
  [[743,163],[867,163],[867,465],[743,465]],
  [[929,153],[948,153],[948,315],[929,315]],
  [[928,346],[947,346],[947,421],[928,421]],
  [[927,443],[946,443],[946,501],[927,501]],
  [[751,529],[941,529],[941,582],[751,582]],
  [[0,573],[215,573],[215,611],[0,611]],
  [[223,630],[419,630],[419,667],[223,667]],
  [[33,726],[102,726],[102,743],[33,743]],
  [[142,711],[301,711],[301,764],[142,764]],
  [[175,786],[283,786],[283,804],[175,804]],
  [[462,683],[694,683],[694,703],[462,703]],
  [[516,729],[616,729],[616,783],[516,783]],
  [[526,821],[724,821],[724,767],[944,767],[944,709],[723,709],
    [723,654],[944,654],[944,633],[967,633],[967,844],[526,844]],
];
// The A is punched as four separate shapes. Its material and the letter
// counters are stone. Form the P counter with its own small stone insert.
const monogram: Plan[] = [
  [[0,359],[52,359],[96,428],[141,359],[190,359],[190,529],[141,529],[141,433],
    [96,498],[49,433],[49,529],[0,529]],
  [[194,184],[266,184],[194,357]],
  [[308,184],[378,184],[378,357]],
  [[285,244],[303,289],[267,289]],
  [[250,317],[319,317],[331,346],[238,346]],
  [[383,359],[456,359],[480,365],[499,381],[511,406],[512,426],[506,447],
    [492,466],[468,478],[432,478],[432,529],[383,529]],
];
const counter: Plan = [[432,401],[450,401],[461,406],[466,416],[465,426],[458,435],[432,435]];
type Mode = 'gallery' | 'river' | 'east' | 'banner';

// A watertight screen with true reveals casts a different shadow as the
// viewer moves. The lamp box sits behind the perforations, 23 cm back.
export function mapStone(g: CityGeometry, f: Face, w: number, bottom: number, top: number,
  stone: THREE.Material, light: THREE.Material, mode: Mode) {
  const h=top-bottom, y=(bottom+top)/2;
  const plate=new THREE.Shape();
  plate.moveTo(-w/2,-h/2);plate.lineTo(w/2,-h/2);
  plate.lineTo(w/2,h/2);plate.lineTo(-w/2,h/2);plate.closePath();
  const square=Math.min(w,h), sign=mode==='banner';
  const gallerySize=mode==='river'?square*.444:mode==='gallery'?square*.836:Math.min(w*.94,h*.777);
  const glyphSize=mode==='river'?square*.835:mode==='east'?Math.min(.592*h,.987*w):Math.min(w*1.54,h*1.36);
  const letterOrigin=mode==='river'?[w*.518,h*.029]:mode==='east'?[w*.071,h*.641]:[w*.105,h*.201];
  const galleryOrigin=mode==='river'?[w*.076,h*.499]:mode==='gallery'?[.5*w-.486*gallerySize,.5*h-.422*gallerySize]:[w*.046,h*.092];
  function path(row: Plan, size: number, [x,z]: number[]) {
    return row.map(([u,v])=>new THREE.Vector2(x+size*u*.001-w*.5,h*.5-z-size*v*.001));
  }
  const add=(points: Plan, size: number, origin: number[])=>{
    const line=path(points,size,origin);
    plate.holes.push(new THREE.Path(line));
  };
  if (!sign) for (const a of galleries) add(a,gallerySize,galleryOrigin);
  if (mode!=='gallery') for(const a of monogram) add(a,glyphSize,letterOrigin);
  const draw=(s: THREE.Shape) => {
    const geo=new THREE.ExtrudeGeometry(s,{depth:sign?.059:.19,bevelEnabled:false});
    geo.translate(0,y,sign?-.054:-.181);
    onFace(g,f,geo,stone);
  };
  draw(plate);
  if(mode!=='gallery') draw(new THREE.Shape(path(counter,glyphSize,letterOrigin)));
  panel(g,f,[w-.057,h-.063,.154],[0,y,sign?-.137:-.311],light);
}

export function westTower({g,surface,finish}: CivicWorks) {
  const ring: Plan=[[-40.159,-24.689],[-22.75,-5.539],[-42.691,12.589],[-60.1,-6.561]];
  const stone=surface('matte-white-stone');
  const core=finish('silhouette',0x292826,.079,.735,.028);
  const hot=mapLamp(finish('cutout lamp box',0x202121,.14,.64,.001));
  g.extrude({points:ring},48,.264,core);
  g.extrude({points:ring},56.806,.194,stone);
  sides(ring,(a,b,i,w)=>{
    const f=front(a,b);
    const middle=i%2===0? .063*w : -.063*w;
    const offset = (u:number):Face => (a,y,d=0)=>f(u+a,y,d);
    // West shaft: a pair of tiles separated by a stepped vertical joint.
    for(const s of [-1,1]){
      const width=.5*w-s*middle;
      const face=offset(middle+s*.5*width);
      mapStone(g,face,width,48.131,56.888,stone,hot,s===1?'east':'river');
    }
    panel(g,f,[.119,8.676,.231],[middle,52.51,-.056],stone);
    for(let j=0;j<8;j++) {
      const x=(j-3.5)*w/8;
      panel(g,f,[.049,8.681,.073],[x,52.5,-.04],core);
    }
  });
  const fan=surface('dark-vent-louvre');
  for(const [x,z] of [[-43.38,-13.28],[-35.67,-5.06],[-51.54,-6.18],[-43.38,2.16]] as Point[]) {
    const size=3.061;
    g.add(new THREE.CylinderGeometry(size,size,.252,32),fan,[x,57.126,z]);
    g.add(new THREE.CylinderGeometry(.476,.476,.324,16),stone,[x,57.19,z]);
    for(let i=0;i<8;i++){
      const t=i*Math.PI/8,r=Math.cos(t)*size,s=Math.sin(t)*size;
      g.beam([x-r,57.294,z-s],[x+r,57.294,z+s],.061,stone);
    }
  }
}

export const MAP_LAMP='pudong-map-lamp-v1';
export function mapLamp(m: THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=MAP_LAMP;
  m.customProgramCacheKey=()=>MAP_LAMP;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=cityNight*vec3(1.78,.693,.227);
    `);
  };
  return m;
}
