import * as THREE from 'three';
import { ribbon, type Face } from './space-shanghai-block';
import { at, pair, pi, room, tools, type Finish, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';
import { bathroom } from './space-shanghai-qiantan-shangrila-bath';

export const roomFloor=room.h+.064;
const bed=2.946;
const entry=3.134;

function hall(k: ShangriLa, f: Face) {
  const {m}=k, {box,rod,drum}=tools(k,f);
  box(m.stone,[2.225,-.112,4.142],[4.45,.215,8.26]);
  box(m.floor,[2.225,-.004,2.377],[4.29,.017,4.657]);
  box(m.stone,[3.41,-.007,6.486],[1.934,.014,3.545]);
  box(m.walnut,[3.41,.008,4.724],[1.98,.017,.049]);
  // Three separate ceiling levels keep the perimeter lights recessed.
  box(m.ivory,[2.225,3.124,4.13],[4.47,.419,8.271]);
  box(m.ivory,[2.225,2.881,6.491],[4.44,.411,3.553]);
  box(m.ivory,[2.225,2.862,.242],[4.448,.358,.446]);
  box(m.ivory,[2.225,2.941,.087],[4.45,.826,.186]);
  for (const sign of pair) {
    const x=2.225+sign*2.219;
    box(m.ivory,[x,1.505,4.153],[.151,3.21,8.251]);
    box(m.dark,[x-sign*.084,.064,4.16],[.029,.128,8.04]);
    box(m.ivory,[x-sign*.226,2.777,2.548],[.44,.204,4.353]);
    box(m.light,[x-sign*.441,2.868,2.548],[.018,.047,4.352]);
    box(m.dark,[x-sign*.45,2.853,2.548],[.039,.029,4.35]);
  }
  for (const z of [.486,4.61]) {
    box(m.ivory,[2.225,2.761,z],[3.561,.168,.195]);
    box(m.light,[2.225,2.857,z],[3.552,.034,.146]);
    box(m.dark,[2.225,2.847,z+(z>1?-.091:.091)],[3.56,.02,.035]);
  }
  for(const z of [1.14,2.935,4.114,5.38,7.42]) {
    const y=z<4.2?2.914:2.672;
    drum(m.metal,[3.143,y-.009,z],.07,.03,.067,12);
    drum(m.light,[3.143,y-.029,z],.056,.01,.053,12);
  }
  // A complete cross-corridor and two neighbouring locked doors place the
  // open room in a real circulation space rather than directly at the lift.
  const a=-3.34, b=7.79;
  box(m.floor,[(a+b)/2,-.035,9.229],[b-a,.07,1.94]);
  box(m.fabric,[(a+b)*.5,1.348,10.144],[b-a,2.789,.122]);
  box(m.ivory,[(a+b)*.5,2.591,9.261],[b-a,.154,1.856]);
  for (const s of pair) {
    const x=entry+s*.58,y=1.152;
    const end=s===-1?a:b;
    box(m.fabric,[(x+end)*.5,1.37,8.244],[Math.abs(end-x),2.745,.146]);
    box(m.walnut,[x,y,8.248],[.069,2.3,.22]);
    box(m.walnut,[end-s*.044,1.315,9.224],[.092,2.674,1.817]);
    const neighbour=2.225+s*4.431;
    box(m.walnut,[neighbour,1.13,8.353],[1.067,2.265,.084]);
    box(m.champagne,[neighbour-.392,1.071,8.415],[.061,.307,.034]);
    rod(m.metal,[neighbour-.366,1.04,8.467],[neighbour-.214,1.04,8.467],.026);
  }
  for (const z of [8.57,9.872]) {
    box(m.line,[2.225,2.492,z],[11.121,.03,.042]);
    box(m.walnut,[2.225,.008,z],[11.104,.016,.051]);
  }
  for (let j=0;j<6;j++) {
    const x=-2.79+2.024*j;
    box(m.oak,[x,1.274,10.058],[.082,2.49,.05]);
    if (j!==0) {
      drum(m.champagne,[x,1.768,10.002],.099,.321,.086,10,.6);
      drum(m.light,[x,1.766,9.993],.105,.246,.105,10,.76);
    }
  }
  box(m.ivory,[entry,2.538,8.245],[1.16,.471,.15]);
  box(m.walnut,[entry,2.292,8.235],[1.222,.071,.231]);
  box(m.champagne,[entry,.005,8.23],[1.072,.014,.179]);
  box(m.walnut,[entry+.523,1.14,7.68],[.069,2.251,1.093]);
  box(m.champagne,[entry+.472,1.074,7.277],[.041,.226,.054]);
  rod(m.metal,[entry+.425,1.053,7.28],[entry+.425,1.053,7.443],.023,true);
  rod(m.metal,[entry+.425,1.053,7.28],[entry+.484,1.053,7.28],.023,true);
  // Return grille and luggage wardrobe, set back from the open door.
  box(m.oak,[4.046,1.34,6.318],[.636,2.68,1.578]);
  for(const d of [-.39,.39]) {
    box(m.walnut,[3.717,1.284,6.318+d],[.055,2.533,.746]);
    for(let j=0;j<8;j++)box(m.dark,[3.681,2.235,6.318+d+.086*(j-3.5)],[.02,.5,.041]);
  }
  for(const d of [-.061,.061])box(m.champagne,[3.65,1.178,6.318+d],[.041,.513,.019]);
  box(m.dark,[4.025,.271,5.141],[.65,.49,.758]);
  box(m.walnut,[4.025,.538,5.141],[.674,.052,.784]);
  for(let i=0;i<5;i++)box(m.champagne,[4.025,.571,4.84+.15*i],[.59,.018,.032]);
  box(m.saddle,[4.025,.847,5.141],[.451,.536,.653],.056);
  for (const z of [4.935,5.347]) box(m.dark,[4.025,.85,z],[.458,.538,.042],.01);
  for (const z of [5.05,5.232]) rod(m.champagne,[4.02,1.102,z],[4.02,1.171,z],.019);
  rod(m.dark,[4.02,1.171,5.05],[4.02,1.171,5.232],.027,true);
}

function linen(k: ShangriLa, f: Face) {
  const {m}=k,{box,solid,drum,rod}=tools(k,f);
  box(m.dark,[1.211,.147,bed],[1.976,.265,1.83],.047);
  box(m.sage,[1.209,.298,bed],[2.114,.224,1.963],.062);
  box(m.cotton,[1.23,.495,bed],[2.143,.279,1.99],.104);
  // One continuous turned-down duvet. Sparse pleats follow the two long
  // edges and rounded foot, with a distinct lower return over the valance.
  const a=new THREE.PlaneGeometry(1,1,23,26),ps=a.getAttribute('position');
  for(let i=0;i<ps.count;i++){
    const u=ps.getX(i)+.5,v=2*ps.getY(i);
    const end=Math.max(0,(u-.87)/.13),side=Math.max(0,(Math.abs(v)-.82)/.18);
    const pleat=.013*Math.sin(u*28+v*.93)+.009*Math.cos(v*12+u*2.4);
    const x=.661+1.746*(u+.089*Math.sin(u*pi)-.023*end)+end*pleat;
    const z=v*(1.059+.176*(1-v*v))+.009*Math.sin(u*17)*side;
    const y=.71+.025*Math.cos(v*pi)+pleat-.418*(1-(1-end**1.24)*(1-side**1.47));
    ps.setXYZ(i,x,y,z);
  }
  const indices=a.index!;
  for(let j=0;j<indices.count;j+=3) {
    const x=indices.getX(j);indices.setX(j,indices.getX(j+2));indices.setX(j+2,x);
  }
  a.computeVertexNormals();
  solid(m.cotton,[0,0,bed],a);
  box(m.cotton,[.905,.735,bed],[.493,.089,2.069],.039);
  const pillow=(x:number,y:number,z:number,r:number,w:number,mat:Finish)=>{
    const geo=new THREE.SphereGeometry(1,16,10);
    const p=geo.getAttribute('position'),shape=(v:number)=>Math.sign(v)*Math.abs(v)**.51;
    for(let i=0;i<p.count;i++) {
      const u=shape(p.getX(i)),v=shape(p.getY(i)),s=shape(p.getZ(i));
      p.setXYZ(i,.176*u*(1+.059*Math.cos(s*11)),.277*v*(1+.061*Math.cos(s*16))-.04*(1-s*s),w*s);
    }
    geo.computeVertexNormals();
    solid(mat,[x,y,z],geo.rotateZ(r));
  };
  // A sage padded headboard and the soft flock of ivory inlays match
  // the public river-room photograph, with split brass reading lamps.
  box(m.dark,[.101,1.383,bed],[.079,2.612,2.279]);
  box(m.sage,[.186,1.473,bed],[.147,2.388,2.209],.042);
  box(m.sage,[.257,.683,bed],[.123,.794,2.182],.042);
  for(let i=0;i<51;i++) {
    const t=(i+.3)/51,z=bed+.935*Math.cos(i*2.39),y=1.3+.82*t+.18*Math.sin(z*3.14);
    const s=.017+.009*Math.cos(i*1.69);
    for(const d of pair){
      const geo=new THREE.OctahedronGeometry(1).scale(.0041,.01,s).rotateX(d*.37);
      solid(i%7===0?m.champagne:m.ivory,[.265,y,z+s*.76*d],geo);
    }
  }
  for(const s of pair) {
    pillow(.456,.946,bed+s*.476,.13,.462,m.cotton);
    pillow(.694,.88,bed+s*.463,.27,.436,m.cotton);
    const z=bed+1.36*s;
    box(m.dark,[.409,.299,z],[.597,.452,.491],.019);
    box(m.walnut,[.409,.544,z],[.618,.041,.52]);
    box(m.walnut,[.713,.352,z],[.026,.196,.452]);
    box(m.champagne,[.74,.398,z],[.032,.024,.185]);
    // 30 degree slanted control panel with a narrow charging ledge.
    const gui=tools(k,at(f,.241,.598,z,pi/2));
    gui.box(m.metal,[0,0,0],[.349,.051,.149],.008,0,-pi/6);
    for(let j=0;j<5;j++)gui.box(j===3?m.light:m.chrome,[(j-2)*.064,.027,-.011],[.034,.006,.018],0,0,-pi/6);
    drum(m.dark,[.545,.578,z],.088,.015,.093,14);
    const lens=bed+s*1.085;
    rod(m.dark,[.25,1.171,lens],[.49,1.265,lens],.027,true);
    rod(m.champagne,[.49,1.265,lens],[.594,1.183,lens],.05,true);
    drum(m.light,[.595,1.174,lens],.021,.029,.023,8);
    rod(m.champagne,[.467,2.616,z],[.467,1.46,z],.016,true);
    drum(m.champagne,[.467,1.479,z],.063,.086,.066,10);
    drum(m.light,[.467,1.363,z],.137,.207,.198,16);
  }
}

function windowSeat(k: ShangriLa, f: Face) {
  const {g,m}=k,{box,solid,rod,drum,orb}=tools(k,f);
  for(const s of pair) {
    const edge=2.225+s*2.118;
    // Face both sides of the pleated curtain for street and room views.
    const b=Array.from({length:25},(_,i)=>[edge-s*i*.015, .257+.083*Math.cos(i*pi*.5)] as const);
    const hem=(h:number,offset:number)=>b.map(([x,z])=>f(x,h,z+offset));
    ribbon(g,hem(.04,0),hem(2.68,0),m.fabric);
    ribbon(g,hem(2.68,.007),hem(.04,.007),m.fabric);
    box(m.dark,[edge-s*.157,2.663,.263],[.448,.042,.177]);
  }
  box(m.fabric,[1.311,.248,.701],[1.861,.34,.831],.077);
  box(m.walnut,[1.311,.083,.701],[1.721,.124,.717],.019);
  for(const x of [.863,1.758]) box(m.fabric,[x,.467,.702],[.885,.178,.806],.08);
  box(m.fabric,[.555,.702,.664],[.281,.562,.779],.096);
  box(m.sage,[.791,.739,.644],[.209,.422,.481],.084,.149);
  box(m.ivory,[3.583,.77,.989],[1.261,.055,.609],.021);
  for (const u of [-.53,.53]) {
    for(const z of [.755,1.238]) rod(m.metal,[3.583+u,.019,z],[3.583+u,.751,z],.027);
    rod(m.metal,[3.583+u,.051,.755],[3.583+u,.051,1.238],.029);
  }
  const seat=tools(k,at(f,3.705,0,1.689,-.282));
  seat.box(m.saddle,[0,.453,0],[.586,.126,.548],.06);
  seat.box(m.fabric,[0,.733,.214],[.574,.483,.112],.048);
  for(const s of pair) {
    seat.box(m.saddle,[s*.277,.647,.036],[.064,.331,.434],.029);
    seat.box(m.walnut,[s*.277,.799,.036],[.071,.06,.464],.022);
  }
  seat.drum(m.metal,[0,.241,0],.048,.326,.056,12);
  for(let i=0;i<5;i++){
    const a=2*i*pi/5, u=.318*Math.cos(a),v=.318*Math.sin(a);
    seat.rod(m.metal,[0,.126,0],[u,.06,v],.029);
    seat.orb(m.metal,[u,.039,v],[.04,.042,.04],6);
  }
  box(m.champagne,[4.341,1.549,1.049],[.048,.243,.074]);
  rod(m.champagne,[4.321,1.554,1.049],[4.321,1.853,1.049],.019,true);
  rod(m.champagne,[4.321,1.853,1.049],[3.758,1.853,1.049],.019,true);
  rod(m.champagne,[3.758,1.853,1.049],[3.758,1.677,1.049],.019,true);
  drum(m.light,[3.758,1.611,1.049],.059,.176,.119,14);
  drum(m.light,[3.758,1.768,1.049],.084,.108,.047,14);
  drum(m.champagne,[3.758,1.705,1.049],.071,.025,.067,12);
  // A red tea service and a small cut flower at the writing desk.
  box(m.dark,[3.493,.813,.938],[.483,.022,.239],.007);
  for (const u of [3.49,3.583]) {
    drum(m.terracotta,[u,.863,.963],.036,.074,.033,12);
    drum(m.dark,[u,.901,.963],.031,.002,.031,12);
  }
  drum(m.terracotta,[3.363,.883,.956],.065,.117,.075,16);
  drum(m.terracotta,[3.363,.947,.956],.058,.016,.069,16);
  orb(m.terracotta,[3.363,.966,.956],[.014,.014,.014],8);
  solid(m.dark,[3.363,.968,.956],new THREE.TorusGeometry(.067,.005,4,14,pi));
  drum(m.sage,[3.953,.9,.884],.059,.198,.076,12);
  for(let j=0;j<5;j++) {
    const u=3.953+.064*Math.cos(j*2.4), v=.884+.085*Math.sin(j*2.4), h=1.204-.036*j;
    rod(m.plant,[3.953,.985,.884],[u,h,v],.006);
    orb(j%2?m.ivory:m.plant,[u,h,v],[.04,.058,.038],7);
  }
}

function minibar(k: ShangriLa, f: Face) {
  const {m}=k,{box,drum,rod}=tools(k,f);
  box(m.walnut,[4.167,.335,3.661],[.411,.652,1.865]);
  for (const d of [-.443,.443]) {
    box(m.oak,[3.958,.338,3.661+d],[.035,.554,.851]);
    box(m.champagne,[3.921,.463,3.661+d],[.037,.03,.278]);
  }
  box(m.marble,[4.151,.688,3.661],[.451,.055,1.886]);
  box(m.dark,[4.33,1.578,3.189],[.086,.78,1.362],.024);
  box(m.mirror,[4.277,1.578,3.189],[.026,.747,1.327]);
  box(m.dark,[4.107,.741,4.178],[.305,.032,.501]);
  for (const z of [4.014,4.146]) {
    drum(m.ivory,[4.054,.81,z],.043,.102,.047,12);
    drum(m.dark,[4.054,.862,z],.037,.002,.037,12);
  }
  box(m.metal,[4.233,.962,4.326],[.196,.491,.21],.057);
  rod(m.chrome,[4.186,1.145,4.326],[4.042,1.145,4.326],.029,true);
  drum(m.chrome,[4.042,1.125,4.326],.016,.052,.018,10);
}

export function guestInterior(k: ShangriLa) {
  const f=at(k.f,room.x,roomFloor,room.z);
  hall(k,f);
  linen(k,f);
  windowSeat(k,f);
  minibar(k,f);
  bathroom(k,f);
}
