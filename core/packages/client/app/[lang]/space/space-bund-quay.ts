import { eastBank, esplanade } from './space-bund-esplanade';
import { huangpuRoad } from './space-bund-huangpu-road';
import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, offsetPoint, onFace, panel, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import { riverFinish } from './space-bund-river-finish';
import { QuayLight } from './space-bund-quay-light';
import { quayPlanting } from './space-bund-quay-planting';
import { bankGardens } from './space-bund-quay-gardens';
import type { Vec3 } from './space-state';

const anchor: Point = [-1190,860];
const world = (x:number,y:number,z:number):Vec3 => [x-anchor[0],y,z-anchor[1]];
const xy = (x:number,z:number):Point => [x-anchor[0],z-anchor[1]];
const pair=[-1,1];
const seq=(length:number)=>Array.from({length},(_,i)=>i);
type Mat=THREE.Material;

// OSM shoreline vertices in city metres. End the old granite walls at the
// river junction and step down to the two independent bridge abutments.
const creek:Plan=[[-1340.6,837.1],[-1323.7,840.2],[-1309.9,841.1],[-1296.8,839.9],
  [-1285.4,835.8],[-1268.4,843.7],[-1269.6,847.1],[-1239.1,858],[-1242.8,866.6],
  [-1191.3,884.1],[-1182.1,883.2],[-1179.7,884],[-1167.2,888.1]];
const river:Plan=[[-1167.2,888.1],[-1154.8,893.2],[-1144.4,894.1],[-1125.6,891],[-1098,887.4],
  [-1057.5,896.6],[-1047.9,898.1]];
const combined = [...creek,...river.slice(1),...eastBank.slice(1)];
const hotelApron = .314;

export function suzhouQuay(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('Suzhou Creek',anchor,lots,material);
  const {g,finish,group}=site;
  g.group.position.y=0;
  const stone=riverFinish(finish('grey stone',0x8c8882,.01,.866,.036),'granite');
  const blockwork=riverFinish(finish('stone blocks',0xa5a29a,.048,.823,.057),'granite');
  const cement=riverFinish(finish('floodwall trim',0xc8c3b5,.042,.825,.092),'granite');
  const light=new QuayLight();
  const paving=riverFinish(finish('walkway',0xc4bbb0,.02,.814,.047),'esplanade');
  const basalt=riverFinish(finish('granite borders',0x66645e,.013,.826,.091),'granite');
  const road=riverFinish(finish('tarmac',0x505255,.011,.92,.073),'road');
  const grass=riverFinish(finish('lawn',0x6b833c,.024,.93,.084),'grass');
  const bed=riverFinish(finish('box hedges',0x50723a,.036,.92,.027),'grass');
  const bush=riverFinish(finish('evergreen',0x3a5a29,.019,.84,.013),'grass');
  const stem=finish('bark',0x604431,.035,.823,.028);
  const branch=plantMaterial(finish('street trees',0x556931,.014,.834,.001));
  const twig=finish('weathered timber',0x8d6244,.058,.75,.109);
  const bronze=finish('patinated fixtures',0x675539,.54,.54,.072);
  const metal=finish('ironwork',0x3e454b,.461,.514,.066);
  const white=finish('porcelain',0xf7e5cc,.061,.57,.291);
  const cap=finish('steel cap',0xaba89c,.53,.456,.139);
  const rope=finish('steel wires',0x999487,.471,.581,.112);
  const dark=finish('open drain',0x2d3134,.185,.74,.033);
  const orange=finish('lifebuoy',0xe65d24,.056,.75,.157);
  const lamp=finish('garden lamps',0xffdfa1,.039,.37,2.14);
  const led=finish('rail lighting',0xffcb75,.046,.52,1.218);
  const m={stone,blockwork,cement,paving,basalt,road,grass,bed,bush,stem,branch,twig,bronze,metal,white,cap,rope,dark,orange,lamp,led};
  const cylinder=(v:Vec3,r:number,h:number,m:Mat,r2=r,n=10) => g.add(new THREE.CylinderGeometry(r2,r,h,n),m,v);
  const box=(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,m:Mat)=>panel(g,f,[w,h,d],[u,y,v],m);

  function parkLamp(p:Vec3,height=3.847) {
    light.lamp(p,6.76,.316);
    light.shade(p,.651,.651);
    const at=(h:number):Vec3=>[p[0],p[1]+h,p[2]];
    cylinder(at(.086),.216,.172,basalt);
    cylinder(at(.19),.194,.062,metal,.156);
    cylinder(at(height/2),.097,height,metal,.057,12);
    cylinder(at(.46),.141,.53,metal,.118);
    cylinder(at(.724),.148,.067,bronze);
    cylinder(at(height-.224),.084,.445,metal,.174,12);
    cylinder(at(height+.114),.167,.343,lamp,.222,16);
    for (const k of seq(4)) {
      const a=k*Math.PI/2;
      g.beam([p[0]+.166*Math.cos(a),p[1]+height-.04,p[2]+.166*Math.sin(a)],
        [p[0]+.225*Math.cos(a),p[1]+height+.318,p[2]+.225*Math.sin(a)],.019,metal);
    }
    cylinder(at(height+.297),.286,.053,bronze,.28,16);
    cylinder(at(height+.398),.304,.157,metal,.066,16);
    cylinder(at(height+.511),.057,.085,bronze,.031);
  }

  function bench(f:Face,u:number,h:number,v:number) {
    const p=f(u,h,v),q=f(u+1,h,v),angle=Math.atan2(q[2]-p[2],q[0]-p[0]);
    light.shade(p,2.013,.993,angle,.63);
    for(const s of pair)light.shade(f(u+s*.947,h,v),.516,.769,angle,.79);
    for(const s of pair) {
      box(f,u+s*.947,h+.076,v,.244,.132,.61,basalt);
      box(f,u+s*.947,h+.25,v,.115,.351,.453,metal);
      box(f,u+s*.947,h+.417,v,.145,.068,.642,bronze);
      g.beam(f(u+s*.947,h+.38,v-.231),f(u+s*.947,h+.942,v-.353),.072,metal);
      box(f,u+s*.947,h+.661,v-.059,.071,.055,.446,metal);
      box(f,u+s*.947,h+.555,v+.164,.061,.221,.072,metal);
    }
    for(const k of seq(6))box(f,u,h+.468,v-.246+.098*k,2.401,.061,.08,twig);
    for(const k of seq(4))box(f,u,h+.584+k*.104,v-.216-k*.024,2.39,.081,.056,twig);
  }

  function lifebuoy(f:Face,u:number,h:number,v:number) {
    box(f,u,h+.496,v,.077,.884,.068,metal);
    box(f,u,h+.96,v,.56,.048,.082,cap);
    onFace(g,f,new THREE.TorusGeometry(.326,.072,8,32).translate(u,h+.617,v-.106),orange);
    onFace(g,f,new THREE.TorusGeometry(.431,.012,5,32).translate(u,h+.617,v-.102),rope);
    for (const k of seq(4)) {
      const a=k*Math.PI/2;
      onFace(g,f,new THREE.TorusGeometry(.326,.075,8,5,.329).rotateZ(a-.16).translate(u,h+.617,v-.106),white);
      box(f,u+.389*Math.cos(a),h+.617+.389*Math.sin(a),v-.106,k%2?.018:.104,k%2?.104:.018,.018,white);
    }
  }

  // Keep an even-width walkway at turns. At a sharp corner, bisect the
  // angle before expanding the footprint so there is no slit into the water.
  function offset(pts:Plan,i:number,d:number,y:number):Vec3 {
    const [x,z]=offsetPoint(pts,i,d);
    return world(x,y,z);
  }
  function strip(pts:Plan,outer:number,h:number,inner:number,h1:number,m:Mat) {
    ribbon(g,pts.map((_,i)=>offset(pts,i,inner,h1)),pts.map((_,i)=>offset(pts,i,outer,h)),m);
  }
  function gardenPromenade(pts:Plan,w:number,height:number) {
    strip(pts,.043,height,-w,height,paving);
    strip(pts,-.618,height+.018,-.794,height+.018,basalt);
    strip(pts,-w+.342,height+.017,-w+.61,height+.017,blockwork);
    strip(pts,-w,height,-w,-.754,stone);
    // Inward steps connect the raised promenade to both hotel terraces.
    const steps=5;
    for(const i of seq(steps)) {
      const d=-w-.373*i,y=height-.157*(i+1);
      strip(pts,d,y+.157,d,y,cement);
      strip(pts,d,y,d-.373,y,paving);
    }
    strip(pts,-w-1.865,height-.785,-w-1.865,-.78,stone);
    for(const j of [0,pts.length-1]) {
      const a=offset(pts,j,0,height),b=offset(pts,j,-w,height);
      const edge=j?[a,b]:[b,a];
      ribbon(g,edge,edge.map(([x,,z])=>[x,-.686,z]),stone);
    }
  }
  gardenPromenade(combined.slice(0,6),3.586,.301);
  gardenPromenade(combined.slice(8,11),3.20,.43);
  gardenPromenade(combined.slice(10,creek.length+river.length-1),6.783,hotelApron);

  // The angled rails, lifebuoys, drains and bright stone bands are set
  // back from the mapped edge. Retain the pre-existing Huangpu parapet
  // behind the new skin and leave the mouth of the creek open.
  for (let i=1;i<combined.length;i++) {
    const a=combined[i-1],b=combined[i],len=length(a,b);
    const f=localFace(...xy((b[0]+a[0])/2,(b[1]+a[1])/2),Math.atan2(b[1]-a[1],b[0]-a[0]));
    const enclosed=i===9 || i===10, bridge=i===7;
    const cove=i===6||i===8;
    const width=len+.092;
    const top=bridge?.371:enclosed?.65:1.061;
    const v=i>=creek.length?.469:.291;
    box(f,0,(top-1.221)/2,v-.49,width,top+1.221,.98,stone);
    box(f,0,-.232,v+.032,width,.283,.091,basalt);
    box(f,0,top-.12,v+.054,width,.172,.259,cement);
    box(f,0,top+.027,v-.208,width,.115,.81,blockwork);
    box(f,0,top-.238,v+.085,width-.08,.053,.088,led);
    if(bridge||cove)continue;
    const bays=Math.max(1, Math.round(len/8.247)),step=len/bays;
    for(const j of seq(bays)) {
      const u=-len/2+j*step;
      box(f,u,(top-.826)/2,v+.097,.379,top+.826,.218,cement);
      box(f,u,top-.148,v+.154,.533,.21,.248,cement);
      for(const k of seq(6)) {
        const dx=u+step*(k+.5)/6;
        onFace(g,f,new THREE.CylinderGeometry(.04,.04,.046,9).rotateX(Math.PI/2)
          .translate(dx,top-.873,v+.013),dark);
      }
      if(enclosed) {
        box(f,u+step/2,top+.113,v-.201,step,.131,.628,cement);
        continue;
      }
      const lampAt=(i===3||i===5||i===12||i===14||i===16||i===18) && j===0;
      if(lampAt) {
        box(f,u,top+.323,-.386,.90,.582,.714,cement);
        parkLamp(f(u,top+.531,-.417),2.791);
      } else {
        box(f,u,top+.229,-.106,.388,.471,.51,cement);
      }
      // Five thin wires and an inclined post leave the sightline open.
      const height=.722, tilt=.278;
      for (const k of seq(4)) {
        const x=u+.137+(step-.274)*k/3;
        g.beam(f(x,top+.068,-.347),f(x,top+height,-.347+tilt),.074,metal);
      }
      for (const k of seq(6)) {
        const h=(k+1)*.109;
        box(f,u+step/2,top+h,-.347+tilt*h/height,step,k===5?.084:.018,k===5?.092:.02,k===5?bronze:rope);
      }
      if ((i===3||i===13||i===17) && j===0) lifebuoy(f,u+1.07,hotelApron,-.767);
    }
    if(i===4 || i===13 || i===16 || i===17)bench(f,-len*.13,i===4?.301:hotelApron,i===4?-2.82:-5.908);
    if(i===11)lifebuoy(f,0,hotelApron,-.793);
  }
  esplanade(g,font,m,light,xy,bench);
  bankGardens(g, font, m, parkLamp, bench, world, xy);
  quayPlanting(g, m, {
    jade:finish('fountain grasses',0x4c652e,.016,.871,.066),
    reed:finish('reed blades',0x84913c,.017,.814,.099),
    tip:finish('lime shoots',0xadba51,.014,.836,.101),
    rose:finish('carmine petals',0xc04550,.008,.735,.199),
    ivory:finish('ivory racemes',0xf7d9a9,.02,.78,.189),
    soil:finish('mulch',0x42352b,.011,.926,.039),
  },xy,light);
  huangpuRoad(g, font, m, world, xy, parkLamp, bench, finish('signal',0x19db9e,.057,.34,1.16));
  const result=group();
  light.bake(result,paving);
  return result;
}

export type QuayPalette = Record<'stone'|'blockwork'|'cement'|'paving'|'basalt'|'road'|'grass'|'bed'|'bush'|
  'stem'|'branch'|'twig'|'bronze'|'metal'|'white'|'cap'|'rope'|'dark'|'orange'|'lamp'|'led',Mat>;
