import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, lettering, localFace, panel, ribbon, sides, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { Plot } from './space-xuhui-plot';
import { Plants } from './space-xuhui-botany';
import { heritageFinish } from './space-bund-heritage-finish';
import { promenadeFinish } from './space-bund-promenade-finish';
import { bundPlazaY } from './space-bund-promenade-grade';
import { chenSquareFinish, statueLights } from './space-bund-chen-square-finish';
import { chenBronze, plinthHeight } from './space-bund-chen-square-bronze';
import { printSign } from './space-bund-chen-square-inscriptions';
import { squareSteps } from './space-bund-chen-square-steps';
import { visitorEntrance } from './space-bund-chen-square-entry';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

// OSM N476071294, 121.4859637 E 31.2410283 N, projected by build-shanghai-space.
// All heights in this group are measured from the foot of the promenade.
export const squareOrigin: Point = [-1250.12, 1377.21];
const stoneHeight = 3.5, turf = .068;
type Finish = ReturnType<typeof block>['finish'];
function materials(finish: Finish) {
  return {
    bronze: chenSquareFinish(finish('hammered bronze',0x56575a,.563,.492,.012),'bronze'),
    oxide: chenSquareFinish(finish('bronze recesses',0x444443,.516,.531,.014),'bronze'),
    red: chenSquareFinish(finish('red granite',0x783e37,.119,.303,.024),'granite'),
    vein: finish('stone bedding',0xa69183,.056,.68,.22),
    letters: finish('memorial inlay',0xecd1b7,.177,.445,.312),
    inscription: finish('incised dedication',0x3f3933,.239,.53,.086),
    turf: chenSquareFinish(finish('memorial lawn',0x779248,.017,.937,.011),'grass'),
    earth: finish('leaf mould',0x5f4935,.017,.932,.046),
    paving: chenSquareFinish(finish('step nosings',0xcac7be,.031,.705,.031),'stone'),
    retaining: heritageFinish(finish('retaining blocks',0x979287,.026,.808,.073),'ashlar'),
    wall: chenSquareFinish(finish('cut grey granite',0x9a968c,.055,.752,.044),'stone'),
    crossing: promenadeFinish(finish('landing bands',0x85827d,.042,.70,.039),'walk'),
    landing: promenadeFinish(finish('landing flags',0xc0bdb5,.045,.77,.048),'walk'),
    joint: finish('stone joints',0x595652,.02,.876,.061),
    steel: finish('stainless grips',0xb8bdc0,.691,.314,.095),
    enamel: finish('graphite rails',0x303436,.422,.382,.095),
    wire: finish('tension rods',0x838a8e,.584,.344,.09),
    rubber: finish('base isolators',0x3c3d3e,.097,.826,.035),
    lamp: finish('ground lights',0xffe2af,.058,.298,1.84),
    frame: finish('anodised surrounds',0x68655e,.299,.453,.154),
    sign: finish('enamel blue',0x16409b,.174,.399,.61),
    shell: finish('cream tile',0xc0b27e,.116,.486,.335),
    white: finish('backlit letters',0xf6f3e4,.139,.355,.987),
    display: heritageFinish(finish('display glazing',0x455564,.398,.288,.292),'display'),
    glass: finish('blue grey glass',0x344552,.412,.275,.112),
    shade: finish('portal reveals',0x212225,.136,.681,.036),
    gold: finish('warm brass',0xe8bb68,.436,.372,.653),
  };
}
export type SquarePalette = ReturnType<typeof materials>;

function dedication(g: CityGeometry, m: SquarePalette, font: Font) {
  const stoneTop = turf + stoneHeight;
  g.box([2.063,plinthHeight,1.967], [0,stoneTop+plinthHeight/2,0],m.oxide);
  g.box([2.129,.032,2.04], [0,stoneTop+.014,0],m.bronze);
  // Red polished granite plates have a single vertical joint on each side
  // and two horizontal joints. The third course buries the bronze foot.
  g.box([2.222,stoneHeight,2.219],[0,turf+stoneHeight/2,0],m.vein);
  const courses=[-.007,.662,2.101,stoneHeight], half=1.141;
  for (let i=0;i<4;i++) {
    const f=localFace(0,0,i*Math.PI/2);
    for(let j=0;j<3;j++) {
      const y0=courses[j]+.005,y1=courses[j+1]-.005;
      for(const s of [-1,1]) {
        const end=i%2 ? 1.115 : half;
        panel(g,f,[end-.0055,y1-y0,.047],[s*(end+.0055)/2,turf+(y0+y1)/2,half-.0235],m.red);
      }
    }
    if (i===0) {
      lettering(g,f,font,labels.bundChenYi,[0,turf+2.455,half-.005],1.342,.365,m.letters,.016);
      printSign(g,f,font,labels.bundChenYiYears,[0,turf+1.715,half+.008],1.318,.173,m.letters);
    }
    if (i===2) {
      for(const [name,y,w] of [[labels.bundChenYiCommittee,2.352,1.765],
        [labels.bundGovernment,1.913,1.12],[labels.bundChenYiSculptor,.915,.368]] as const) {
        printSign(g,f,font,name,[0,turf+y,half+.008],w,.105,m.letters);
      }
    }
  }
  // Square was rebuilt without the former fountain. The small, raked
  // biographical marker to the west was added in 2012. Its two text blocks
  // are too small to transcribe from site photographs, so model linework.
  const tablet=localFace(-3.826,2.135,.04);
  const pts:Point[]=[[-.35,.041],[-.35,1.027],[.027,1.027],[.423,.212],[.423,.041]];
  const slab=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z,y])=>new THREE.Vector2(-z,y))),
    {depth:2.42,bevelEnabled:false});
  slab.translate(0,0,-1.21).rotateY(Math.PI/2).rotateY(-.04);
  g.add(slab,m.red,tablet(0,0));
  const line=(u:number,y:number):Vec3=>tablet(u,y,.425-(y-.212)*.396/.815);
  for(const s of [-1,1]) {
    for(let i=0;i<7;i++){
      const y=.864-i*.081;
      let x=s*.548-.462+(i===0?.096:0);
      const end=s*.548+.481-(i===6?.236:0);
      for(let j=0;x<end;j++) {
        const w=Math.min(end-x,.016+.029*(.5+.5*Math.sin(j*2.79+i*4.255+s)));
        const h=.012+.01*(1+Math.cos(i+3.49*j));
        ribbon(g,[line(x,y),line(x+w,y)],[line(x,y-h),line(x+w,y-h)],m.inscription);
        x+=w+.018;
      }
    }
  }
  panel(g,tablet,[2.113,.185,.123],[0,.105,1.217],m.red);
  for(const x of [-.592,.584]) {
    panel(g,tablet,[.506,.047,.078],[x,.19,1.212],m.steel);
    panel(g,tablet,[.46,.029,.057],[x,.212,1.212],m.lamp);
  }
  chenBronze(g,m.bronze,m.oxide,stoneTop);
}

function gardens(g: CityGeometry, m: SquarePalette, material: MaterialFactory, font: Font) {
  const [ox,oz]=squareOrigin;
  const lawn=(outline:Plan) => {
    const points=outline.map(([x,z]):Point=>[x-ox,z-oz]);
    g.extrude({points},-.025,turf+.025,m.turf);
    sides(points,([ax,az],[bx,bz],i,length)=>{
      const n=Math.ceil(length/2.17), a=Math.atan2(bz-az,bx-ax);
      const f=localFace(ax,az,a);
      for(let j=0;j<n;j++) panel(g,f,[length/n-.009,.103,.151],[(j+.5)*length/n,.032,-.053],i%2?m.paving:m.wall);
    });
  };
  // N and S planting islands correspond to inner rings 160033741 and
  // 160033740 of OSM R2142077. The lawn extends in front of the statue.
  lawn([[-1253.69,1333.4],[-1239.77,1335.34],[-1241.75,1349.5],[-1255.67,1347.57]]);
  lawn([[-1255.41,1358.68],[-1241.7,1359.47],[-1242.64,1375.69],
    [-1242.91,1381.25],[-1256.63,1380.88],[-1256.34,1374.91]]);
  const grove = new Plot(material,font,ox,oz,'Chen Yi Square');
  chenSquareFinish(grove.paint('bark-ridge',0x514936,.012,.93,.024),'bark');
  const plants = new Plants(grove);
  for(const [x,z,h,r] of [
    [-1251.58,1336.62,9.82,3.41],[-1244.73,1338.14,10.52,4.16],
    [-1252.1,1343.75,11.71,4.14],[-1244.77,1345.68,11.08,3.95],
    [-1252.54,1361.41,11.31,3.62],[-1245.11,1362.59,11.82,4.1],
    [-1252.56,1367.16,12.96,4.18],[-1245.12,1368.01,12.67,4.22],
    [-1254.31,1372.33,11.04,3.87],[-1244.58,1373.11,10.81,3.52],
  ]) {
    const p:Vec3=[x-ox,turf-.019,z-oz];
    plants.tree('camphor',x,turf,z,h,r,false,z>1366);
    g.add(new THREE.CylinderGeometry(.771,.795,.048,16),m.earth,p);
    // A shallow scatter of leathery camphor leaves remains near the roots.
    for(let j=0;j<39;j++) {
      const a=j*2.39996+x*.143, d=.344+grove.random()*.746;
      const f=localFace(p[0]+d*Math.cos(a),p[2]+d*Math.sin(a),a+.23*j);
      const y=turf+.011+grove.random()*.007, w=.027+.046*grove.random();
      ribbon(g,[f(-w,y,-.003),f(0,y+.008,-w*.339),f(.8*w,y+.013,-.003)],
        [f(-w,y,.003),f(0,y+.006,w*.358),f(.8*w,y+.013,.003)],j%3?m.earth:m.inscription);
    }
  }
  plants.flush();
  for(const [x,z] of statueLights){
    g.add(new THREE.CylinderGeometry(.136,.15,.053,20),m.enamel,[x,turf+.017,z]);
    g.add(new THREE.CylinderGeometry(.111,.124,.027,20),m.steel,[x,turf+.044,z]);
    g.add(new THREE.CylinderGeometry(.092,.092,.014,20),m.lamp,[x,turf+.057,z]);
    for(let i=0;i<3;i++)g.box([.171,.013,.009],[x,turf+.068,z+(i-1)*.041],m.enamel);
  }
  return grove.finish().children.slice();
}

export function chenSquare(lots: Lot, material: MaterialFactory, font: Font) {
  const { g,finish,group }=block('Chen Yi Square',squareOrigin,lots,material);
  g.group.position.y=bundPlazaY;
  const m=materials(finish);
  dedication(g,m,font);
  const camphors = gardens(g,m,material,font);
  squareSteps(g,m,squareOrigin);
  visitorEntrance(g,m,squareOrigin,font);
  return group().add(...camphors);
}
