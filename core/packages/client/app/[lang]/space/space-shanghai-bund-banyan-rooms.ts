import * as THREE from 'three';
import { length, planPoint, type Face, type Plan } from './space-shanghai-block';
import {
  frame, guest, line, radius, ring, seq, signs, type Finish, type Hotel,
} from './space-shanghai-bund-banyan-kit';
import { clubChair, lamp, lowTable, orchid } from './space-shanghai-bund-banyan-furnishings';
import { roundBath, shower, vanity, pool } from './space-shanghai-bund-banyan-baths';

const clear = 3.223;
const retreatDepth = 14.6;
const oasisDepth = 14.72;

// White bedding overhanging the edges, with a tucked band under the
// pillows. The small-scale sateen weave is supplied by the interior finish.
function bedding(k: Hotel,f: Face) {
  const {m,box,soft,detail}=k;
  box(f,0,.105,1.169,1.869,.208,2.024,m.walnut);
  soft(f,0,.269,1.18,2.098,.22,2.164,.085,m.walnut);
  soft(f,0,.463,1.197,2.021,.268,2.166,.099,m.bed);
  const duvet=new THREE.PlaneGeometry(2.49,1.931,23,16).rotateX(-Math.PI/2);
  const p=duvet.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i)+1.532;
    const edge=Math.max(0,Math.abs(x)-.901),fall=Math.max(0,z-2.178);
    const ripple=Math.sin(11.06*z+x*2.39)+.716*Math.cos(9.06*x-z*3.7)+.389*Math.sin(21*x+4*z);
    const y=.678+.016*ripple-.261*(edge/.343)**1.85-.206*(fall/.318)**1.7;
    const u=x-Math.sign(x)*1.489*edge*edge+.021*Math.cos(18.31*z)*edge;
    p.setXYZ(i,u,y,z-1.464*fall*fall+.022*Math.sin(14*x)*fall);
  }
  duvet.computeVertexNormals();
  detail(f,0,0,0,duvet,m.bed);
  soft(f,0,.664,.747,2.176,.111,.399,.051,m.bed,.012);
  soft(f,0,.686,1.945,2.127,.055,.425,.025,m.rug,.006);
  for(const a of signs) {
    soft(f,.489*a,.787,.365,.911,.561,.249,.112,m.bed,-.26,a*.021);
    soft(f,.476*a,.763,.553,.928,.447,.21,.096,m.bed,-.439,a*.018);
    soft(f,.423*a,.839,.733,.422,.397,.173,.081,a===1?m.jade:m.linen,-.369,.103*a);
  }
}

// Dark carved wood against a pale ground, with an offset repeated fret.
// A continuous lined architrave keeps the panels off the reading lights.
function headboard(k: Hotel,f: Face) {
  const {m,wall,box}=k;
  box(f,0,1.593,.047,4.022,3.179,.121,m.walnut);
  wall(f,-1.97,1.97,1.114,3.11,.119,m.maple);
  box(f,0,.669,.137,3.4,1.263,.105,m.linen);
  for(let i=0;i<12;i++) {
    const x=(i-5.5)*.322;
    box(f,x-.155,2.156,.159,.041,1.911,.059,m.walnut);
    for (let j=0;j<4;j++) {
      const h=1.233+j*.463,u=x-.017;
      wall(f,u-.129,u+.131,h,h+.031,.159,m.walnut);
      wall(f,u+.064,u+.106,h+.03,h+.289,.16,m.walnut);
      wall(f,u-.056,u+.066,h+.247,h+.294,.161,m.walnut);
      wall(f,u-.075,u-.043,h+.151,h+.292,.162,m.walnut);
      wall(f,u-.071,u+.008,h+.133,h+.168,.163,m.walnut);
      wall(f,u-.128,u+.067,h+.359,h+.39,.163,m.walnut);
    }
  }
  for(const y of [1.231,3.083]) {
    box(f,0,y,.169,3.971,.06,.082,m.walnut);
    box(f,0,y+.029,.197,3.885,.013,.044,m.brass);
  }
  for(const s of signs) {
    const t=frame(f,1.461*s,.504);
    box(t,0,.275,0,.621,.544,.601,m.walnut);
    box(t,0,.564,0,.669,.055,.636,m.dark);
    box(t,0,.364,.299,.585,.257,.013,m.maple);
    box(t,0,.409,.327,.138,.024,.061,m.brass);
    box(t,0,.819,-.315,.241,.144,.054,m.bronze);
    for (const j of signs) box(t,j*.06,.815,-.28,.057,.061,.021,m.brass);
    lamp(k,frame(t,0,0,0,.594),true);
  }
  bedding(k,f);
}

function doorway(k: Hotel,f: Face,c: number,w: number) {
  const {m,box,wall,light}=k;
  const door=frame(f,c,0),half=.627;
  for (const s of signs) {
    const a=c+half*s,b=w*s;
    box(f,(a+b)/2,clear/2,0,Math.abs(b-a),clear,.133,m.maple);
    box(door,s*half,1.222,0,.07,2.444,.183,m.walnut);
    box(door,s*(half+.027),1.212,-.096,.022,2.414,.015,m.brass);
  }
  box(door,0,2.839,0,1.272,.829,.14,m.maple);
  box(door,0,2.417,0,1.352,.074,.193,m.walnut);
  box(door,0,2.562,-.094,.481,.151,.045,m.bronze);
  wall(door,.174,-.174,2.546,2.581,-.12,m.lamp);
  // Open leaf and hinge rather than a door texture across the entrance.
  const leaf=frame(door,-half,.049,1.507);
  box(leaf,.612,1.193,0,1.201,2.367,.06,m.walnut);
  box(leaf,.612,1.258,0,.969,1.864,.079,m.maple);
  box(leaf,1.067,1.011,-.061,.135,.436,.058,m.bronze);
  box(leaf,1.014,.974,-.131,.193,.026,.081,m.brass);
  light(door(0,2.257,-.584),.297);
}

// A separate full-height room envelope for each window opening.
// The window itself is owned by the hotel facade, not drawn a second time.
function envelope(k: Hotel,f: Face,w: number,frontHalf: number,d0: number,d1: number,
  door: number,mat: Finish) {
  const {m,plate,box,light,drum}=k;
  const corners:Plan=ring(f,[[-w,0],[w,0],[frontHalf,d1],[-frontHalf,d0]]);
  plate(corners,guest-.032,.032,mat);
  plate(corners,guest+clear,.091,m.bed);
  doorway(k,f,door,w);
  for (const s of signs) {
    const a=planPoint(f,w*s),b=planPoint(f,frontHalf*s,s<0?d0:d1),span=length(a,b);
    const side=frame(line(a,b),0,0,0,guest);
    // Small, lit panels preserve the gradients of the reading lights.
    box(side,span/2,clear/2,-s*.009,span,clear,.106,m.linen);
    for (let j=0;j<10;j++) for(let n=0;n<3;n++) {
      const a=span*j/10,b=span*(j+1)/10;
      k.wall(side,s<0?b:a,s<0?a:b,clear*n/3,clear*(n+1)/3,s*.061,m.linen);
    }
    box(side,span/2,.097,s*.076,span,.18,.043,m.walnut);
    box(side,span/2,clear-.118,s*.149,span,.237,.33,m.bed);
    box(side,span/2,clear-.247,s*.179,span-.04,.017,.054,m.lamp);
    for (let i=0;i<5;i++) {
      const x=(i+.5)*span/5;
      drum(side,x,clear-.02,s*.663,.077,.028,m.brass,.077,9);
      drum(side,x,clear-.039,s*.663,.062,.013,m.lamp,.062,9);
      light(side(x,clear-.327,s*.66),.183);
    }
  }
  const left=corners[3],right=corners[2],span=length(left,right);
  const glass=frame(line(left,right),0,0,0,guest);
  box(glass,span/2,clear-.107,-.132,span,.221,.254,m.maple);
  box(glass,span/2,clear-.223,-.103,span-.083,.025,.064,m.lamp);
  box(glass,span/2,.079,-.092,span,.138,.148,m.brass);
  for(const s of signs) {
    // Gathered fabric returns stop short of the bathtub and seating.
    const edge=s<0?0:span;
    for (let i=0;i<6;i++) {
      const x=edge-s*(.111+.041*i);
      const a=-.217-.073*Math.cos(i*2.111);
      k.wall(glass,x+.026,x-.026,.048,3.024,a,i%2===0?m.linen:m.bed);
      k.quad(m.linen,glass(x-.025,.048,a),glass(x-.025,3.024,a),
        glass(x+.038,3.024,-.109),glass(x+.039,.048,-.109));
    }
  }
}

function writingDesk(k: Hotel,f: Face) {
  const {m,box,wall,drum}=k;
  box(f,2.033,.758,1.991,1.972,.08,.737,m.dark);
  for(const s of signs) {
    box(f,2.033+.883*s,.367,1.991,.051,.739,.688,m.brass);
    clubChair(k,frame(f,1.893,1.99+.834*s,s>0?Math.PI:0));
  }
  box(f,2.203,.808,1.981,.403,.023,.311,m.linen);
  box(f,2.177,.829,1.983,.402,.015,.301,m.bed);
  box(f,2.378,.841,1.989,.015,.016,.256,m.brass);
  lamp(k,frame(f,2.693,2.101,0,.801));
  drum(f,1.522,.857,2.039,.044,.116,m.jade,.058,10);
  box(f,1.032,1.292,.319,3.961,2.561,.506,m.walnut);
  for (let i=0;i<5;i++) {
    const x=-.547+i*.787;
    wall(f,x-.382,x+.382,.138,2.46,.58,i===1?m.dark:m.maple);
    box(f,x+.213,.899,.604,.015,.419,.03,m.brass);
  }
  box(f,-1.397,1.271,2.079,1.361,2.526,.577,m.walnut);
  box(f,-2.612,1.267,1.256,.76,2.51,2.337,m.maple);
  for(const s of signs) box(f,-2.24,.96,.881+.078*s,.072,.259,.021,m.brass);
}

// A celadon tea set on the round table by the angled windows.
function tea(k: Hotel,f: Face) {
  const {m,box,drum,turn,beam}=k;
  box(f,0,.013,0,.552,.025,.284,m.walnut);
  box(f,0,.027,0,.534,.007,.262,m.maple);
  const pot=frame(f,-.094,0,0,.03);
  turn(pot,0,0,0,[[.043,0],[.08,.02],[.097,.069],[.086,.123],[.052,.143],
    [.067,.148],[.043,.171],[.006,.176]],m.jade,12);
  drum(pot,0,.187,0,.019,.025,m.brass,.021,8);
  beam(pot,[.074,.059,0],[.149,.13,0],.027,m.jade);
  beam(pot,[.143,.128,0],[.175,.136,0],.021,m.jade);
  for(let i=0;i<6;i++) {
    const at=(t:number):[number,number,number]=>[-.077-.064*Math.sin(t*.524),.084-.047*Math.cos(t*.524),0];
    beam(pot,at(i),at(i+1),.014,m.jade);
  }
  for(const s of signs) {
    const cup=frame(f,.155,s*.064,0,.031);
    turn(cup,0,0,0,[[.023,0],[.026,.021],[.049,.054],[.046,.059],[.041,.046]],m.bed,10);
    drum(cup,0,.046,0,.041,.003,m.bronze,.041,9);
  }
}

function windowSeat(k: Hotel,f: Face) {
  const {m,soft,box}=k;
  box(f,1.16,.198,8.966,3.344,.396,.933,m.maple);
  soft(f,1.16,.453,8.941,3.329,.162,.938,.075,m.linen);
  soft(f,1.16,.724,9.342,3.348,.417,.152,.074,m.linen,.117);
  for (const s of signs) {
    soft(f,1.158+s*1.607,.583,8.967,.144,.421,.989,.066,m.linen);
    soft(f,1.156+s*1.279,.746,9.046,.516,.439,.202,.098,m.jade,.167,.169*s);
    soft(f,1.151+s*.983,.721,9.093,.431,.387,.199,.091,m.bed,.194,.048*s);
  }
  lowTable(k,frame(f,1.885,7.75,0,.014),.492);
  tea(k,frame(f,1.881,7.796,.227,.408));
}

function retreat(k: Hotel) {
  const { west,w,m,box,top }=k;
  const f=frame(west,-1.5*w,retreatDepth,0,guest);
  envelope(k,f,w/2,w/2,radius-retreatDepth-.49,radius-retreatDepth+.49,-1.647,m.walnut);
  writingDesk(k,f);
  top(f,.179,2.731,3.469,8.469,.012,m.rug,11,17);
  headboard(k,frame(f,3.054,5.207,Math.PI/2,.012));
  windowSeat(k,f);
  // The desk, wardrobe and bed sit behind the timber wet-room divider.
  top(f,-3.028,-.373,3.543,9.234,.009,m.marble,12,18);
  const divider=frame(f,-.187,5.191,Math.PI/2,.01);
  box(divider,0,1.469,0,2.821,2.931,.184,m.walnut);
  box(divider,0,1.583,-.116,2.102,1.281,.064,m.bronze);
  box(divider,0,1.583,-.156,1.996,1.168,.037,m.iron);
  box(divider,0,.764,-.198,2.562,.107,.323,m.dark);
  vanity(k,divider,2);
  shower(k,frame(f,-3.089,3.833,0,.014),true);
  roundBath(k,f);
}

function oasis(k: Hotel) {
  const {m,arc,fan,box,top}=k;
  const f=frame(arc(.5),0,oasisDepth,0,guest);
  const width=oasisDepth*Math.tan(fan/2),front=radius*Math.sin(fan/2);
  const depth=radius*Math.cos(fan/2)-oasisDepth;
  envelope(k,f,width,front,depth,depth,-1.394,m.maple);
  // Follow the radial bedroom wall. The bed and reading lamps turn with
  // the wall, unlike the parallel basin and the window-side daybeds.
  const x=width+4.728*Math.tan(fan/2)-.123;
  top(f,-.691,3.214,3.381,7.372,.013,m.rug,13,14);
  headboard(k,frame(f,x,4.787,Math.PI/2-fan/2,.013));
  box(f,1.286,1.49,3.126,3.781,2.978,.157,m.walnut);
  box(f,-.482,1.446,.807,.128,2.894,1.577,m.maple);
  box(f,1.432,2.924,1.546,.148,.592,2.948,m.marble);
  top(f,-.402,2.541,.103,3.093,.014,m.marble,7,8);
  shower(k,frame(f,2.753,3.034,Math.PI,.013),false);
  vanity(k,frame(f,.403,3.023,Math.PI,.014),1);
  const side=frame(f,-width+.329,.127,Math.PI/2+fan/2);
  // The right edge widens as it reaches the window.
  box(side,1.462,1.271,0,2.72,2.531,.457,m.walnut);
  for(let i=0;i<4;i++) {
    box(side,.478+.664*i,1.311,-.239,.623,2.342,.059,m.maple);
  }
  const bench=frame(f,.484,4.759,.077,.014);
  box(bench,0,.134,0,.468,.268,1.41,m.walnut);
  k.soft(bench,0,.328,0,.6,.176,1.528,.074,m.linen);
  box(bench,-.016,.431,.344,.421,.031,.273,m.walnut);
  box(bench,-.016,.451,.344,.399,.014,.255,m.bed);
  box(bench,-.016,.461,.344,.416,.009,.261,m.jade);
  lowTable(k,frame(f,-1.406,5.283),.453);
  clubChair(k,frame(f,-2.911,4.641,-1.077));
  clubChair(k,frame(f,-1.89,6.681,-2.671));
  orchid(k,frame(f,-1.397,5.312,0,.396),.628,m.bed);
  pool(k,f,depth);
}

function corridor(k: Hotel) {
  const {m,arc,west,w,plate,box,light}=k;
  const W=frame(west,0,0,0,guest);
  const start=-2*w-.993;
  const inner=seq(5).map(i=>planPoint(arc(i*.25),0,12.705));
  const cut=oasisDepth/Math.cos(k.fan/2);
  const outer=[planPoint(arc(1),0,cut),planPoint(arc(0),0,cut)];
  const path:Plan=[planPoint(west,start,12.705),...inner,...outer,planPoint(west,0,retreatDepth),
    planPoint(west,start,retreatDepth)];
  plate(path,guest-.034,.034,m.rug);
  plate(path,guest+2.758,.13,m.bed);
  box(W,-w*.5,1.463,retreatDepth,w,2.927,.147,m.walnut);
  box(W,0,1.398,(cut+retreatDepth)/2,.147,2.792,cut-retreatDepth+.075,m.maple);
  box(W,-.084,1.394,retreatDepth-.056,.061,2.791,.044,m.brass);
  for(const y of [.09,2.613]) box(W,-.966*w,y,12.953,1.942*w,.134,.095,m.walnut);
  const lamp=frame(W,-7.119,14.469,Math.PI);
  box(lamp,0,1.654,.083,.118,.917,.175,m.brass);
  box(lamp,0,1.695,.184,.091,.748,.104,m.lamp);
  light(lamp(0,1.742,.36),.34);
  box(W,start,1.478,13.632,.172,2.971,1.96,m.maple);
  box(W,start+.501,1.441,retreatDepth,.992,2.916,.159,m.walnut);
  const end=frame(arc(1),0,13.706,Math.PI/2,guest);
  box(end,.035,1.418,0,2.527,2.901,.127,m.maple);
  for (let i=0;i<14;i++) {
    const x=-w+.213+i*.45;
    box(W,x,1.377,14.492,.022,2.751,.131,m.maple);
  }
  const door=frame(W,-w/2,14.464);
  box(door,0,1.233,0,1.394,2.458,.066,m.bronze);
  box(door,0,1.204,-.047,1.239,2.398,.074,m.maple);
  box(door,.467,1.068,-.118,.114,.412,.041,m.brass);
  for(const s of signs) {
    box(W,-.967*w,2.71,13.62+s*.678,1.937*w,.033,.021,m.lamp);
  }
  for (let i=0;i<=6;i++) {
    const f=i<5?W:frame(arc(.223+(i-5)*.474),0,0,0,guest);
    const x=i<5?-12.108+i*2.679:0;
    k.drum(f,x,2.722,13.632,.114,.046,m.lamp,.114,10);
    light(f(x,2.448,13.632),.314);
  }
}

export function riverRooms(k: Hotel) {
  corridor(k);
  retreat(k);
  oasis(k);
}
