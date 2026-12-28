import * as T from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import { datum, ellipse, frame, grade, joint, pair, pi, rectangle, seam, series, shop, terrace, type Kit } from './space-shanghai-bund-waldorf-kit';
import { joinery, panelFrame } from './space-shanghai-bund-waldorf-furniture';
import { stairs } from './space-shanghai-bund-waldorf-lobby';
import { arc, eastEnd, gallery, middle } from './space-shanghai-bund-waldorf-oval';

const landing=89.87, raised=terrace+2.56, road=91.794;
const garden=frame(datum,0,terrace,0);

function connection(k:Kit) {
  const {m}=k, {box,plate,drum,source}=shop(k);
  // Keep the entire rear opening on the plane of the Club. The lower
  // staircase and the treads in the garden above share a bearing wall.
  stairs(k,eastEnd,landing,grade,seam,19,6.206);
  plate(m.marble,rectangle(landing,joint,-3.253,3.253),seam,.345);
  for (const d of pair) {
    const z=3.203*d;
    box(m.ash,87.332,3.72,z,9.212,7.938,.273);
    box(m.cream,96.772,3.646,z,9.696,7.813,.207);
    const span=d<0?7.989:9.867;
    box(m.ash,eastEnd+.114,2.481,d*(3.148+span*.5),.236,5.379,span);
    for (let j=0;j<2;j++) {
      const x=85.213+4.66*j;
      box(m.bronze,x,3.229+j*1.51,z-d*.145,.227,.928,.079);
      box(m.light,x,3.236+j*1.51,z-d*.224,.144,.816,.152);
    }
    const f=frame(datum,94.611,seam,3.082*d,d<0?0:pi);
    const pane=shop(k,f);
    for (const j of series(3)) {
      const x=2.664*(j-1);
      pane.box(m.oak,x,1.964,-.009,2.137,3.987,.097);
      pane.skin(m.painted,x,1.97,.06,1.712,2.78);
      panelFrame(k,f,x,1.97,.095,1.839,2.876,.068,.078,m.bronze);
    }
    // Bronze-edged dado and an uplight at the landing.
    box(m.bronze,95.067,seam+.242,d*2.982,9.689,.123,.081);
    box(m.line,94.771,6.925,d*2.746,7.082,.056,.038);
    joinery(k,datum).pine(91.412,seam,d*2.249,1.105);
    drum(m.light,94.311,7.498,d*1.527,.121,.113);
    source(94.311,7.309,d*1.53);
  }
  const run=88.616-eastEnd;
  box(m.cream,eastEnd+run*.5,(terrace+raised)/2-.354,0,Math.hypot(2.56,run)+.035,.317,6.453,0,0,Math.atan2(2.56,run));
  box(m.cream,93.631,7.602,0,10.108,.155,6.436);
  box(m.cream,(98.47+joint)*.5,7.202,0,joint-98.47,.365,6.47);
  box(m.cream,98.584,7.314,0,.329,.693,6.33);
  // A marble return, cut away in the middle to expose the door in the
  // adjoining model. No second leaf and no sill at the shared threshold.
  for (const d of pair) {
    box(m.ash,joint-.173,5.188,d*2.114,.344,3.712,2.158);
    box(m.bronze,joint-.359,5.113,d*1.077,.055,3.282,.067);
  }
  box(m.ash,joint-.169,7.031,0,.335,.655,2.186);
}

function annex(k:Kit) {
  const {m}=k, {box,plate}=shop(k);
  const roof=grade+22.4;
  const outline=k.plan(178410324);
  const west=localFace(road,0,pi/2);
  const w=shop(k,west);
  // The two courts in the photograph both meet this stone range.
  plate(m.grill,outline,roof,.192);
  plate(m.grill,outline,raised,.254);
  for (const d of pair) {
    const width=d<0?9.949:6.59;
    w.box(m.stone,d*(width/2+3.241),raised*.5-.121,-.124,width,raised+.241,.272);
    box(m.stone,95.139,roof/2-.155,d<0?-13.11:9.672,6.736,roof+.31,.251);
    box(m.stone,98.344,3.764,d*(width/2+3.243),.242,8.433,width);
  }
  box(m.stone,98.362,(roof+raised)*.5,-1.686,.254,roof-raised,22.795);
  const half=.438;
  const aperture=3.469;
  const outer=aperture+half;
  w.box(m.stone,0,(raised+roof)/2,-.148,half*2,roof-raised,.317);
  for (const d of pair) {
    const width=(d<0?13.2:9.812)-outer;
    const u=d*(half+aperture/2);
    w.box(m.stone,d*(outer+width/2),(raised+roof)/2,-.154,width,roof-raised,.323);
    for (const [j,[lo,hi]] of [[raised,11.364],[12.278,14.835],[15.679,18.245],[19.111,21.096]].entries()) {
      const next=[12.278,15.679,19.111,roof][j];
      w.box(m.stone,u,(next+hi)/2,-.149,aperture,next-hi,.317);
      w.skin(m.sash,u,(lo+hi)*.5,-.203,aperture,hi-lo,j+10*d,4+j);
      for (const a of [-.929,.907]) w.box(m.iron,u+a,(lo+hi)*.5,-.176,.075,hi-lo,.089);
      w.box(m.iron,u,hi-.553,-.169,aperture,.073,.094);
      if (!j) {
        for (const s of pair) {
          w.box(m.iron,u+s*.759,raised+1.069,-.128,.061,2.156,.127);
          w.box(m.steel,u+s*.169,raised+1.173,-.101,.039,.859,.139);
        }
        w.box(m.iron,u,raised+2.178,-.098,3.451,.084,.111);
      }
    }
    w.box(m.iron,d*3.128,roof-.291,.026,1.651,.214,.055);
  }
  w.box(m.iron,0,roof-.287,.031,4.002,.206,.051);
  for (const x of [-11.544,8.396]) w.box(m.grill,x,roof-.291,.03,2.321,.212,.06);
  box(m.grill,95.046,roof+.352,-6.512,3.437,.71,4.64);
  box(m.trim,95.047,roof+.75,-6.512,3.514,.102,4.79);
  for (const z of [-7.492,-5.463]) {
    const {drum}=shop(k);
    drum(m.grill,95.091,roof+.972,z,.821,.352,.846,10);
    drum(m.iron,95.088,roof+1.153,z,.697,.021,.695,10);
  }
}

function lamp(k: Kit,x:number,y:number,z:number) {
  const {m}=k,{box,drum,source}=shop(k,frame(datum,x,y,z));
  box(m.iron,0,.271,0,.579,.547,.574);
  box(m.bronze,0,.536,0,.647,.084,.645);
  box(m.light,0,.898,0,.48,.634,.484);
  for (const d of pair) {
    for (const q of pair) box(m.iron,d*.248,.911,q*.252,.056,.689,.056);
    for (const t of [.658,1.122]) {
      box(m.iron,d*.258,t,0,.04,.034,.481);
      box(m.iron,0,t,d*.259,.488,.034,.04);
    }
  }
  box(m.iron,0,1.236,0,.622,.091,.616);
  drum(m.iron,0,1.332,0,.084,.113,.406,4);
  source(0,1.021,0);
}

function waterGarden(k:Kit) {
  const {m}=k, {box,oval,rod,plate,rim,guard}=shop(k,garden);
  const bowl=ellipse(middle,0,10.728,3.754,52);
  plate(m.pavers,gallery,0,.081,[bowl]);
  plate(m.iron,bowl,-.043,.077);
  plate(m.water,ellipse(middle,0,10.679,3.719,52),-.012,.034);
  rim(m.steel,ellipse(middle,0,10.994,4.007,52),bowl,.003);
  rim(m.grill,ellipse(middle,0,19.55,7.754,64),ellipse(middle,0,19.128,7.402,64),.004);
  const rails: Plan=arc.map(([x,z])=>[x,z+.193]);
  guard(m.clear,m.steel,rails,0,1.111,2);
  for (let i=1;i<rails.length;i++) {
    const [a,b]=rails[i-1],[x,z]=rails[i];
    rod(m.stone,[a,.093,b],[x,.093,z],.188,.245);
  }
  // Tiny low bubbling outlets along the long axis of the reflecting pool.
  // Each stream has a flared foot, a crown and a separate drop.
  for (const i of series(11)) {
    const x=middle+(i-5)*1.796, h=.216+.038*(i%3);
    const {add,drum}=shop(k,garden);
    drum(m.iron,x,-.008,0,.107,.043,.087,9);
    drum(m.crystal,x,.046,0,.037,.092,.078,7);
    oval(m.clear,x,h*.593,.005,.057,h*.561,.055,7);
    add(m.crystal,[x+.012,h+.043,0],new T.OctahedronGeometry(1).scale(.022,.036,.029));
    for (const n of [.107,.195]) {
      const ripple=new T.RingGeometry(n-.013,n,10).rotateX(-pi/2);
      add(m.steel,[x,-.006,0],ripple);
    }
  }
  for (const d of pair) box(m.steel,middle+d*13.882,.008,0,5.988,.014,.036);
  box(m.stone,57.426,.432,12.918,50.679,.905,.417);
  box(m.stone,57.411,.232,9.996,50.617,.566,.312);
  box(m.evergreen,57.412,.305,11.409,50.622,.604,2.721);
  for (const i of series(23)) {
    const x=33.412+i*2.187, h=1.32+.414*Math.sin(i*1.416)+.851*Math.abs(i-11)/11;
    oval(m.evergreen,x,h*.614,11.431,1.53,h*.674,1.313,7);
    oval(i%3?m.spring:m.evergreen,x+.283,.817,10.331,1.079,.626+.127*(i%4),.854,6);
  }
  for (const x of [36.782,48.577,67.728,79.339]) lamp(k,x,terrace,9.197);
  // South-side round stone edging with three shallow concentric steps.
  const {drum}=shop(k,garden);
  for (const j of series(3)) drum(m.trim,61.733,.073+j*.147,9.22,2.438-j*.286,.151,2.438-j*.286,22);
  drum(m.iron,61.732,.448,9.221,1.461,.062,1.461,20);
  drum(m.water,61.733,.476,9.22,1.36,.052,1.352,20);
  const side:Plan=series(15).map(i=>[61.732+1.792*Math.cos(i*pi/14),9.22-1.792*Math.sin(i*pi/14)]);
  guard(m.clear,m.steel,side,.427,.64,3);

  stairs(k,eastEnd,88.616,terrace,raised,16,8.956,true,true);
  const stairTop=shop(k);
  stairTop.plate(m.pavers,rectangle(88.616,road,-4.533,4.533),raised,.273);
  for (const d of pair) {
    const range=d<0 ? 6.61 : 8.573;
    const end=d*(4.478+range/2);
    box(m.stone,87.262,-2.467,end,9.047,5.632,range);
    const run=88.616-eastEnd;
    const cheek=new T.BoxGeometry(run,1,.296);
    const p=cheek.attributes.position;
    for (let j=0;j<p.count;j++) {
      p.setY(j,p.getY(j)>0 ? .334+(raised-terrace)*(.5+p.getX(j)/run) : -.132);
    }
    cheek.computeVertexNormals();
    shop(k,garden).add(m.stone,[eastEnd+run/2,0,d*4.61],cheek);
    rod(m.trim,[eastEnd,.334,d*4.611],[88.616,2.894,d*4.611],.121,.346);
    box(m.stone,90.196,1.372,d*4.61,3.171,3.02,.296);
    box(m.trim,90.199,2.895,d*4.614,3.182,.123,.349);
    for (const j of series(4)) {
      const h=.82+(j%3)*.639;
      oval(m.evergreen,83.976+j*2.131,h*.848,d*8.286,1.947,h,2.948,9);
      oval(m.spring,83.755+j*2.206,.898,d*6.117,1.214,.963,1.145,7);
    }
    lamp(k,82.22,terrace,d*4.683);
    joinery(k,datum).pine(90.837,raised,d*3.683,.927);
  }
}

export function gardenCourt(k:Kit) {
  connection(k);
  annex(k);
  waterGarden(k);
}

