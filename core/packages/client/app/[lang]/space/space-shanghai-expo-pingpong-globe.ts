import * as THREE from 'three';
import { localFace, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ground, lift, line, tau, type Museum } from './space-shanghai-expo-pingpong-kit';
import { nameplate, sign } from './space-shanghai-expo-pingpong-type';

const x0=-4.45,z0=35.71;
const mount:Face=localFace(x0,z0,-.164);
const circle=(t:number, r:number, h:number):Vec3=>mount(r*Math.sin(t),h,r*Math.cos(t));

function basin(s:Museum) {
  const {m,g,beam,cylinder}=s;
  const outline=(x:number,z:number)=>roundedPlan(localFace(-4.04,35.91,-.039),x,z,2.44,48);
  g.extrude({points:outline(7.28,4.27)},ground-.015,.242,m.slate);
  g.extrude({points:outline(7.27,4.26),holes:[outline(6.994,3.98)]},ground+.226,.055,m.steel);
  const water=new THREE.Shape(outline(6.991,3.976).map(([x,z])=>new THREE.Vector2(x,-z)));
  g.add(new THREE.ShapeGeometry(water).rotateX(-Math.PI/2),m.pool,[0,ground+.236,0]);
  cylinder(m.dark,mount(0,.788),1.256,.718,36);
  cylinder(m.slate,mount(0,1.153),1.261,.039,36);
  cylinder(m.steel,mount(0,1.322),.53,.317,16,.392);
  for(let i=0;i<21;i++) {
    const a=tau*(i+.23)/21;
    const foot=mount(5.81*Math.sin(a),ground+.238,3.02*Math.cos(a));
    cylinder(m.chrome,lift(foot,.038),.091,.079,8,.035);
    cylinder(m.ice,lift(foot,.073),.051,.014,8);
    const rise=.397+.545*(1+Math.sin(a*3))+.264*Math.sin(i*7);
    const tip:Vec3=[foot[0]-.067*Math.sin(a),foot[1]+rise,foot[2]-.087*Math.cos(a)];
    beam(m.clear,foot,tip,.041,.039);
    beam(m.mint,lift(foot,.017),[tip[0]-.011,tip[1]-.023,tip[2]+.005],.013);
  }
}

function lattice(s:Museum) {
  const {m,tube,orb}=s;
  const ball=(u:number,v:number):Vec3=>{
    const a=Math.cos(v)*1.54;
    return mount(-.567+Math.sin(u)*a,5.244+1.54*Math.sin(v),Math.cos(u)*a);
  };
  for(let i=0;i<17;i++) {
    const longitude=tau*i/17;
    tube(m.gold,line(15,t=>ball(longitude,(t-.5)*Math.PI)),.0227,15,4);
  }
  for(let i=-3;i<=3;i++) {
    const latitude=i*.381;
    tube(m.gold,line(24,t=>ball(tau*t,latitude)).slice(0,-1),.023,24,4,true);
  }
  for(const y of [3.70,6.784])orb(m.gold,mount(-.567,y),.139,.057,.139,10);
  orb(m.chrome,mount(-.567,3.454),.312,.29,.312,15);
}

// The mirror-polished stem is a continuous twisted strip. It opens into two
// separate arms and folded rectangular handles at the sides of the sphere.
function ribbon(s:Museum) {
  const {m,strip,quad,beam}=s;
  const helix=(shift:number,d:number)=>line(76,t=>{
    const a=t*2.72*tau-.61;
    return circle(a,.438+t*.492+.075*Math.cos(2*a)+d+.058*shift,1.135+1.965*t+(.25+.135*t)*shift);
  });
  const lo=helix(0,0), hi=helix(1,0), back=helix(1,-.122);
  strip(m.chrome,lo,hi);
  strip(m.steel,hi,back);
  strip(m.slate,back,helix(0,-.122));
  strip(m.steel,helix(0,-.122),lo);
  const start=[-.09,.76,1.84];
  for(let k=0;k<3;k++) {
    const vane=(a:number)=>line(18,t=>{
      const u=start[k]+k*.43+t*1.93;
      return circle(u,.74+.58*t,2.012+.86*t+.312*Math.sin(5.44*t)+a*(.051+.343*t));
    });
    strip(k===0?m.steel:m.chrome,vane(0),vane(1));
  }
  for(const side of [-1,1]) {
    const control:Vec3[]=[
      [.21,2.68,side*.07],[-.61,2.96,side*.24],[-.86,3.22,side*.44],
      [.81,3.44,side*.744],[1.82,4.15,side*.967],[2.02,5.071,side*.734],[1.777,5.666,side*.447],
    ];
    const curve=new THREE.CatmullRomCurve3(control.map(v=>new THREE.Vector3(...v)));
    const trace=(shift:number,depth:number)=>line(26,t=>{
      const p=curve.getPoint(t), q=curve.getTangent(t);
      const width=(.25+.13*Math.sin(t*tau*1.65)+.125*t)*shift;
      return mount(p.x-q.y*width,p.y+q.x*width,p.z+depth+side*.258*width);
    });
    const outer=trace(1,0), inner=trace(-1,0);
    strip(m.chrome,outer,inner);
    strip(m.steel,inner,trace(-1,-.067));
    strip(m.steel,trace(1,-.067),outer);
    strip(m.chrome,trace(-1,-.067),trace(1,-.067));
    const h=(x:number,y:number):Vec3=>mount(1.722+x*.929-.31*y,5.64+y*.92+x*.294,side*(.453+.198*y));
    for(const d of [-.166,.166])beam(m.chrome,h(d,-.076),h(d,1.47),.108,.128);
    beam(m.chrome,h(-.23,1.474),h(.23,1.474),.107,.128);
    quad(m.steel,h(-.203,.007),h(.203,.007),inner.at(-1)!,outer.at(-1)!);
  }
}

function plaque(s:Museum) {
  const {m,g,quad,strip}=s;
  // Curled return on the right of the sloping steel address blade.
  const f:Face=(x,y,d=0)=>[1.67+x,ground+y+.014,40.74-.312*y-.042*x+d];
  const width=3.57;
  const wall:Plan=[[-width/2,.03],[width/2,.03],[width/2,1.248],[-width/2,1.248]];
  const base=wall.map(([x,y])=>f(x,y,-.224)), front=wall.map(([x,y])=>f(x,y));
  quad(m.slate,front[0],front[1],front[2],front[3]);
  quad(m.steel,base[0],base[1],base[2],base[3]);
  strip(m.steel,[...front,front[0]],[...base,base[0]]);
  const fold=(d:number)=>line(12,t=>f(width/2+.352*Math.sin(Math.PI*t)+d,1.249-1.215*t,-.797*Math.sin(Math.PI*t)));
  strip(m.chrome,fold(-.026),fold(.118));
  nameplate(s,f,.758,.014,2.817,m.white);
  sign(s,f,'局门路796号',[0,.226,.012],1.01,.13,m.steel);
  g.box([3.631,.069,.482],[1.68,ground+.034,40.549],m.slate);
}

export function museumGlobe(s:Museum) {
  basin(s);
  lattice(s);
  ribbon(s);
  plaque(s);
}
