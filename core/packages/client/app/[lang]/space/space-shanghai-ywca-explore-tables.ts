import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, east, type Bakery } from './space-shanghai-ywca-explore-kit';

export function plant(k: Bakery, at: Vec3, scale: number, seed: number) {
  const { m, shaft, disk, quad, rod } = k;
  const [x,y,v]=at;
  shaft(m.walnut,[x,y+.132*scale,v],.152*scale,.264*scale,.115*scale,10);
  shaft(m.ox,[x,y+.245*scale,v],.166*scale,.045*scale,.161*scale,10);
  disk(m.night,[x,y+.268*scale,v],.142*scale);
  for (let i=0; i<11; i++) {
    const phi=i*2.399+seed, r=scale*(.147+.22*(i%5)/4);
    const h=scale*(.545+.289*Math.cos(i*2.346)-r*.181);
    const offset=k.frame(x,v,phi);
    const leaf=(t:number,side=0)=>offset(
      r*(.121+.897*t*t),y+.257*scale+h*(1.625*t-.774*t*t)-scale*(.075*t**5+.019*Math.abs(side)),
      side*.074*scale*Math.sin(Math.PI*t));
    rod(m.leaf,[x,y+.255*scale,v],leaf(.427),.013*scale);
    for (const s of both) {
      quad(m.leaf,leaf(.384),leaf(.415,.289*s),leaf(.666,s),leaf(.666));
      quad(m.leaf,leaf(.666),leaf(.666,s),leaf(.854,.754*s),leaf(.854));
      quad(m.leaf,leaf(.854),leaf(.854,.754*s),leaf(.963,.31*s),leaf(1));
    }
  }
}

export function clampLamp(k: Bakery, at: Vec3, angle: number) {
  const {m, frame, box, shaft, rod, disk}=k;
  const [x,h,v]=at, f=frame(x,v,angle);
  box(m.black,f(0,h),[.092,.105,.08],angle);
  box(m.steel,f(0,h+.053,.039),[.11,.021,.134],angle);
  rod(m.black,f(0,h+.031),f(.034,h+.369,.074),.022,true);
  rod(m.black,f(.034,h+.369,.074),f(.034,h+.475,-.245),.024,true);
  shaft(m.brass,f(.034,h+.365,.074),.031,.046);
  shaft(m.black,f(.034,h+.441,-.246),.037,.086);
  shaft(m.black,f(.034,h+.357,-.246),.052,.097,.113,12);
  disk(m.enamel,f(.034,h+.307,-.246),.104,12,true);
  disk(m.bulb,f(.034,h+.304,-.246),.069,12,true);
}

// The upholstered back is a single cloth surface depressed at the
// buttons. Short alternate rows form the diamonds in the PU upholstery.
function booth(k: Bakery, x:number, v:number, w:number, turn:number, exposed=false) {
  const {m, frame, box, put, cushion}=k;
  const f=frame(x,v,turn);
  box(m.night,f(0,.111),[w-.112,.222,.485],turn);
  box(m.walnut,f(0,.273),[w-.039,.207,.548],turn);
  cushion(m.leather,f(0,.396,-.006),[w,.143,.603],.044,turn);
  cushion(m.leather,f(0,.708,.218),[w-.009,.676,.173],.045,turn,-.092);
  const n=Math.round((w-.123)/.209);
  const panel=new THREE.PlaneGeometry(w-.082,.531,n*4,12);
  const p=panel.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const col=i%(4*n+1), row=Math.floor(i/(4*n+1));
    const u=Math.sin(Math.PI*(col+1+.5*row)*.25), d=Math.sin(Math.PI*(row-2)*.25);
    const tuck=.029*Math.sqrt((u*u+d*d)*.5);
    p.setZ(i,tuck);
  }
  panel.computeVertexNormals();
  put(panel.rotateX(-.092),m.leather,f(0,.738,.129),turn);
  for (let row=0;row<3;row++) for (let j=row%2;j<n;j++) {
    const u=(j+.5-n/2-.5*(row%2))*(w-.082)/n;
    const y=.738+(row-1)*.177;
    put(new THREE.CircleGeometry(.012,6),m.walnut,f(u,y,.126+.092*(y-.738)),turn);
  }
  box(m.walnut,f(0,.671,.318),[w-.028,.666,.045],turn);
  box(m.walnut,f(0,.976,.333),[w+.012,.074,.084],turn);
  // Only the aisle-facing ends of the freestanding seats have a dressed
  // reverse. Leave the back-to-back pairs as simple timber carcasses.
  if (exposed) {
    const pitch=(w-.139)/5;
    for(let j=-2;j<=2;j++) {
      cushion(m.leather,f(j*pitch,.675,.351),[pitch-.004,.501,.046],.019,turn);
    }
    for(const s of both) {
      box(m.walnut,f(s*(w/2-.042),.672,.353),[.052,.545,.044],turn);
      box(m.walnut,f(0,.668+s*.268,.348),[w-.102,.036,.051],turn);
      k.rod(m.ox,f(-2.47*pitch,.674+s*.22,.374),f(2.47*pitch,.674+s*.22,.374),.008);
    }
  }
}

function chair(k: Bakery, x: number, v: number, turn: number) {
  const {m, box, shaft, frame, put}=k;
  const f=frame(x,v,turn);
  const bent = (path: Vec3[], r: number, cuts: number) => {
    const spline = new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    put(new THREE.TubeGeometry(spline,cuts,r,5,false),m.black,[x,0,v],turn);
  };
  shaft(m.black,[x,.429,v],.218,.051,.212,14);
  shaft(m.walnut,[x,.462,v],.201,.022,.206,14);
  for (const s of both) {
    const leg = new THREE.CylinderGeometry(.018,.013,.429,6).rotateZ(.141*s).rotateX(.096);
    put(leg,m.black,f(.151*s,.215,-.135),turn);
    box(m.black,f(.133*s,.338,.003),[.028,.025,.253],turn);
  }
  bent([[-.196,.002,-.241],[-.145,.431,-.144],[-.194,.641,-.147],[-.197,.791,-.148],
    [-.121,.838,-.199],[0,.844,-.217],[.121,.838,-.199],[.197,.791,-.148],
    [.194,.641,-.147],[.145,.431,-.144],[.196,.002,-.241]],.018,17);
  bent([[-.128,.455,-.152],[-.101,.678,-.191],[0,.732,-.213],[.101,.678,-.191],[.128,.455,-.152]],.013,9);
}

function setting(k: Bakery, at: Vec3, turn: number, menu = false) {
  const {m, box, frame, shaft, disk, put, lettering}=k;
  const [x,y,v]=at, f=frame(x,v,turn);
  box(m.linen,f(0,y+.003),[.417,.005,.269],turn);
  if (menu) lettering(m.night,f(-.073,y+.006,.047),"LET'S EAT",.181,.039,turn,-east);
  for (const s of both) {
    box(m.steel,f(.179*s,y+.008),[.011,.006,.152],turn);
    box(m.steel,f(.179*s,y+.009,.066),[.017,.009,.047],turn);
  }
  const u=menu?.077:-.027;
  shaft(m.enamel,f(u,y+.016,-.009),.084,.016,.066,12);
  shaft(m.enamel,f(u,y+.057,-.009),.048,.068,.034,12);
  disk(m.walnut,f(u,y+.092,-.009),.04,12);
  put(new THREE.TorusGeometry(.025,.006,4,9),m.enamel,f(u+.044,y+.061,-.009),turn);
}

function cafeTable(k: Bakery, x:number, v:number, width:number, depth:number, turn:number, dark=false) {
  const {m, shaft, frame, box, cushion}=k;
  const f=frame(x,v,turn);
  for (const u of width>1?[.41,-.41]:[0]) {
    shaft(m.black,f(u,.022),.209,.043,.235,12);
    shaft(m.black,f(u,.365),.034,.658,.051,9);
    box(m.black,f(u,.693),[.368,.03,.262],turn);
  }
  box(m.ply,f(0,.72),[width,.046,depth],turn);
  cushion(dark?m.night:m.ply,f(0,.745),[width+.015,.023,depth+.009],.009,turn);
}

function centralBooths(k: Bakery) {
  for (const [i,v] of [8.056,10.557,13.058].entries()) {
    const x=1.014;
    for (const s of both) booth(k,x,v+s*.832,1.776,s>0?0:Math.PI,i===0&&s<0||i===2&&s>0);
    cafeTable(k,x,v,1.418,.749,0,true);
    clampLamp(k,[x+.716,.995,v+.832+.313],0);
    clampLamp(k,[x-.716,.995,v-.832-.313],Math.PI);
    if (i===1) {
      setting(k,[x-.327,.758,v-.171],0,true);
      setting(k,[x+.327,.758,v+.171],Math.PI);
    }
    if (i===2) plant(k,[x+.442,.758,v],.332,3);
  }
}

export function dining(k: Bakery) {
  const {m, box, shaft}=k;
  centralBooths(k);
  // Five positions facing Yuanmingyuan Road and the two south windows.
  for (const [i,v] of [2.931,8.09,11.249].entries()) {
    const x=i===0?16.29:15.975;
    booth(k,x,v,i===0?2.813:2.054,-east);
    for (const s of both) {
      const u=v+s*(i===0?.738:.495);
      cafeTable(k,x-.708,u,.687,.665,-east);
      chair(k,x-1.356,u-.016*s,east+.086*s);
      if (i!==2&&s===1) setting(k,[x-.803,.758,u],east,i===1);
    }
  }
  booth(k,6.746,.813,2.422,Math.PI);
  for (const s of both) {
    cafeTable(k,6.746+s*.642,1.521,.687,.665,0);
    chair(k,6.746+s*.642,2.205,.081*s);
  }
  // An open aisle links both doors. The central bay on the south side
  // stays clear of furniture, preserving its existing closed double doors.
  const x=10.957,v=8.414;
  for (const s of both) {
    for(const t of both) box(m.black,[x+s*1.348,.351,v+t*.384],[.047,.704,.056]);
    box(m.black,[x+s*1.348,.101,v],[.051,.044,.802]);
    box(m.black,[x,.672,v+s*.389],[2.877,.083,.058]);
    for (let i=-1;i<=1;i++) {
      const u=x+i*.927;
      chair(k,u,v+s*.893,s===1?.036*i:Math.PI+.065*i);
      if (s*i!==0) setting(k,[u,.762,v+s*.314],s===1?Math.PI:0,s===1&&i===-1);
    }
  }
  box(m.ply,[x,.727,v],[3.041,.064,1.059]);
  for (const s of both) {
    shaft(m.enamel,[x+s*.932,.831,v],.054,.142,.045,10);
    for (let j=-1;j<=1;j++) box(m.steel,[x+s*.932+j*.019,.953,v],[.012,.152,.011]);
  }
  plant(k,[x,.76,v],.479,1.75);
  for (const [cx,cv] of [[6.95,7.931],[11.009,3.113]]) {
    shaft(m.black,[cx,.022,cv],.29,.044,.319,12);
    shaft(m.black,[cx,.374,cv],.045,.688,.056,10);
    shaft(m.ply,[cx,.741,cv],.533,.056,.528,24);
    for (const a of [-.193,1.941,4.069]) chair(k,cx+.824*Math.sin(a),cv+.824*Math.cos(a),-a);
  }
  for (const [n,[px,pv,h]] of [[4.923,1.062,1.553],[9.177,.778,1.72],[15.648,.867,1.909],
    [16.243,5.007,1.442],[15.739,6.56,1.075],[3.238,14.494,1.678],[-3.287,14.573,1.83]].entries()) {
    plant(k,[px,0,pv],h,n*.387);
  }
}
