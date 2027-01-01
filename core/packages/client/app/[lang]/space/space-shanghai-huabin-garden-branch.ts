import { ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  approachSign, baiseAngle, baisePoint, baisePoles, baiseSignals, branchLights, branchPoint, branchTrees,
} from './space-shanghai-huabin-garden-junction-plan';
import { flagsY } from './space-shanghai-huabin-garden-sidewalks';
import { crossingSignals } from './space-shanghai-huabin-street-axis';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';

// The trees on Baise Branch Road have pale, straight trunks and a long
// clear stem. Keep the narrow tree grates flush with the pedestrian route.
function planes(p:Plot,plants:Plants) {
  p.surface('plane-bark','bark',0x9a947b,.012,.89,.019);
  for(const {pt:[x,z],yaw,height:h,radius:r} of branchTrees) {
    const on=(u:number,d:number,y:number):Vec3=>{
      const [a,b]=offset(x,z,yaw,u,d);
      return [a,flagsY+y,b];
    };
    p.quad('soil',on(-.55,-.299,.004),on(-.55,.299,.004),on(.55,.299,.004),on(.55,-.299,.004));
    for(let i=-4;i<=4;i++) {
      const u=.117*i;
      p.quad('dark',on(u-.027,-.289,.009),on(u-.027,.289,.009),on(u+.027,.289,.009),on(u+.027,-.289,.009));
    }
    for(const d of [-.282,.282]) p.strip('dark',[offset(x,z,yaw,-.54,d),offset(x,z,yaw,.54,d)],flagsY+.013,.028);
    const start=on(0,0,2.1),fork=on(.05,0,3.13);
    p.taper('plane-bark',on(0,0,-.037),start,.268,.218,7);
    p.taper('plane-bark',start,fork,.219,.246,7);
    const phase=p.random()*Math.PI*2;
    for(let j=0;j<6;j++) {
      const a=phase+2.39996*j,dx=Math.cos(a),dz=Math.sin(a);
      const centre=j===5;
      const tip=on(dx*r*(centre?.1:.644),dz*r*(centre?.1:.644),h*(.647+.042*j));
      const elbow=on(dx*r*.253,dz*r*.253,3.95+.178*j);
      p.taper('plane-bark',fork,elbow,.146,.109,5);
      p.taper('plane-bark',elbow,tip,.114,.038,4);
      for(let k=0;k<4;k++) plants.spray(leaf.plane,'tree',tip[0],tip[1]-.217*r,tip[2],
        r*(1.1+.362*p.random()),h*(.216+.12*p.random()),a+1.54*k,r*(.437+.381*p.random()),
        (p.random()-.5)*.386,[dx*.65,centre?1:.57,dz*.65]);
    }
  }
}

// The blue cross-street blade is read looking south. Its mast stands
// behind the east kerb, between two trees, and the sign clears the road.
function sign(p:Plot,font:Font) {
  p.paint('road-blue',0x235385,.083,.67,.057);
  const {pt:[x,z],yaw}=approachSign;
  const a=yaw+Math.PI/2;
  const at=(u:number,h:number,d=0):Vec3=>{
    const [i,j]=offset(x,z,a,3.39+u,d);
    return [i,h,j];
  };
  p.beam('steel',[x,flagsY,z],at(-3.39,4.6),.172,7);
  p.beam('steel',at(-3.39,4.53),at(-2.715,4.899),.117,6);
  p.beam('steel',at(-2.715,4.899),at(1.61,4.899),.117,6);
  p.box('road-blue',...at(0,4.882,.083),3.41,.756,.081,a);
  p.box('white',...at(0,4.882,.126),3.303,.671,.016,a);
  p.box('road-blue',...at(0,4.882,.145),3.264,.63,.018,a);
  function label(text:string,u:number,h:number,width:number,height:number) {
    const glyph=new ShapeGeometry(font.generateShapes(text,1),1);
    glyph.computeBoundingBox();
    const {min,max}=glyph.boundingBox!;
    glyph.center().scale(width/(max.x-min.x),height/(max.y-min.y),1).rotateY(-a);
    p.g.add(glyph,p.finishMaterial('white'),p.point(...at(u,h,.16)));
    glyph.dispose();
  }
  label('上中路',0,4.97,1.13,.243);
  label('Shangzhong Rd',0,4.73,1.437,.112);
  for(const dy of [-.266,.266]) p.box('white',...at(0,4.88+dy,.162),1.84,.023,.012,a);
  for(const side of [-1,1]) {
    label(side<0?'483':'479',1.398*side,5.063,.349,.1);
    label(side<0?'东':'西',1.398*side,4.88,.12,.119);
    label(side<0?'E':'W',1.398*side,4.698,.099,.091);
    for(const h of [-1,1]) p.beam('white',at(.924*side,4.88+h*.27,.162),at(1.157*side,4.88,.162),.048,4);
  }
}

// November 2024 view from across Baise Road. The traffic signal lenses
// use the same unpowered glass as the crossing farther down Longwu.
function baiseCorner(p:Plot) {
  crossingSignals(p,baiseSignals);
  const [[x,z],[u,v]]=baisePoles;
  const at=(y:number,d:number):Vec3=>{
    const [a,b]=offset(x,z,baiseAngle,0,d);
    return [a,y,b];
  };
  p.beam('steel',at(-.63,0),at(3.02,0),.138,8);
  p.box('charcoal',...at(2.163,.128),.369,.829,.199,baiseAngle);
  for(const [i,lens] of ['lens-red','lens-green'].entries()) {
    const y=2.354-.389*i;
    const rim=(i:number):Vec3=>{
      const a=i*Math.PI/6;
      const [px,pz]=offset(x,z,baiseAngle,.122*Math.cos(a),.234);
      return [px,y+.122*Math.sin(a),pz];
    };
    for(let j=0;j<12;j++) p.tri(lens,at(y,.234),rim(j),rim(j+1));
    p.box('charcoal',...at(y+.146,.286),.295,.031,.126,baiseAngle);
  }
  // Only the fork symbol is clear on the blue approach plate.
  const yaw=baiseAngle+Math.PI/2;
  const blade=(d:number,y:number,f=0):Vec3=>{
    const [a,b]=baisePoint(-33.46-f,d);
    return [a,y,b];
  };
  p.beam('steel',[u,flagsY-.08,v],[u,5.873,v],.168,8);
  p.beam('steel',[u,5.873,v],blade(2.5,5.647),.153,7);
  p.beam('steel',blade(2.5,5.647),blade(.24,5.647),.153,7);
  p.box('road-blue',...blade(1.54,5.587,.128),2.42,1.139,.092,yaw);
  for(const d of [.424,2.656]) p.box('white',...blade(d,5.587,.18),.026,1.018,.011,yaw);
  for(const y of [5.091,6.082]) p.box('white',...blade(1.54,y,.18),2.218,.028,.011,yaw);
  p.beam('white',blade(1.54,5.198,.192),blade(1.54,5.62,.192),.068,4);
  for(const d of [-1,1]) {
    const tip=blade(1.54+d*.53,5.93,.192);
    p.beam('white',blade(1.54,5.59,.192),tip,.068,4);
    p.beam('white',blade(1.54+d*.26,5.929,.192),tip,.059,4);
    p.beam('white',blade(1.54+d*.49,5.718,.192),tip,.059,4);
  }
}

export function branchFurniture(p:Plot,plants:Plants,font:Font) {
  planes(p,plants);
  sign(p,font);
  baiseCorner(p);
  for(const {pt:[x,z],yaw} of branchLights) {
    const end=(w:number,y:number):Vec3=>{
      const [i,j]=offset(x,z,yaw,0,-w);
      return [i,y,j];
    };
    p.beam('steel',[x,flagsY,z],end(0,6.78),.157,7);
    p.beam('steel',end(0,6.29),end(1.21,6.957),.087,6);
    p.beam('steel',end(1.21,6.957),end(1.93,7.012),.078,6);
    p.box('steel',...end(2.06,7.022),.346,.135,.839,yaw);
    p.box('lamp',...end(2.06,6.949),.266,.037,.633,yaw);
  }
  const {pt,yaw}=branchPoint(12156.2,1.47);
  const arrow=(u:number,d:number)=>offset(...pt,yaw,u,d);
  p.strip('white',[arrow(-2.17,0),arrow(.73,0),arrow(.73,.639)],-.604,.171);
  p.slab('white',[arrow(.73,1.026),arrow(1.186,.526),arrow(.272,.526)],-.619,-.601);
  p.strip('white',[arrow(20.91,1.211),arrow(20.91,-1.41)],-.604,.261);
}
