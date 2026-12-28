import * as T from 'three';
import { ribbon, type Face, type Plan } from './space-shanghai-block';
import { datum, ellipse, frame, grade, pair, pi, rectangle, series, shop, terrace, world, type Kit } from './space-shanghai-bund-waldorf-kit';
import { column, joinery, panelFrame, seat } from './space-shanghai-bund-waldorf-furniture';
import { lower } from './space-shanghai-bund-waldorf-lobby';
import { edge } from './space-shanghai-bund-waldorf-street';

export const eastEnd=82.74, middle=56.97;
export const arc: Plan=series(21).map(i=>[edge+(eastEnd-edge)*i/20, -11.16+2.18*Math.sin(i*pi/20)]);
export const gallery: Plan=[...arc,[eastEnd,13.129],[edge,13.129]];
const plan=(offset: number)=>ellipse(middle,0,18.434+offset,6.079+offset,64);
const landing=frame(datum,0,grade,0), dining=frame(datum,0,lower,0);

// Cut the stair and dining room as one polygon. Every edge remains
// concealed in a basement wall, so the surrounding ground is untouched.
const well: Plan=[[17.773,-4.613],[32.091,-4.613],[32.091,-11.162],
  [82.642,-11.162],[82.642,12.746],[32.091,12.746],[32.091,4.613],[17.773,4.613]];
export const bundWaldorfOpenings:Plan[]=[well.map(world)];

function glazing(k: Kit) {
  const {m}=k;
  const {box,plate,rod}=shop(k);
  plate(m.marble,gallery,grade,.412,[plan(0)]);
  plate(m.cream,gallery,terrace-.078,.433);
  plate(m.marble,rectangle(edge,eastEnd,-11.31,12.92),lower,.39);
  box(m.ash,57.41,lower+1.8,-11.163,50.68,3.99,.352);
  box(m.stone,57.41,grade+.081,-11.163,50.68,.627,.349);
  const wellGuard: Plan=series(26).map(j=>[edge+(eastEnd-edge)*j/25,-11.154]);
  shop(k).guard(m.clear,m.steel,wellGuard,grade+.387,.811,2);
  box(m.ash,57.41,lower+1.8,12.747,50.68,4,.352);
  box(m.ash,eastEnd-.05,lower+1.78,.769,.208,3.982,24.022);
  box(m.ash,edge+.019,lower+1.72,-7.834,.211,3.79,6.752);
  box(m.ash,edge+.019,lower+1.72,8.612,.211,3.79,8.302);
  const h=(terrace-.226-lower);
  box(m.stone,57.409,lower+h*.5,12.964,50.69,h+.23,.318);
  box(m.cream,57.409,grade+2.287,12.741,50.613,4.832,.188);
  box(m.nero,57.391,grade+.191,12.571,50.619,.383,.194);
  box(m.ash,57.396,terrace-1.144,12.547,50.698,1.514,.26);
  box(m.line,57.391,terrace-1.926,12.472,50.514,.047,.07);
  // Two storeys of light behind the limestone piers. The retaining wall
  // ends at grade, leaving the upper lights on the roof garden's curved edge.
  const top=terrace-.383;
  const span=(y:number)=>arc.map(([x,z])=>datum(x,y,z));
  ribbon(k.g,span(lower),span(top),m.clear);
  for (const [i,[x,z]] of arc.entries()) {
    const stone=i%3===0;
    box(stone?m.trim:m.iron,x,lower+h*.5,z,stone?.498:.094,h,stone?.412:.196);
    if (!i) continue;
    const [a,b]=arc[i-1];
    for (const y of [grade+.068,grade+3.604,lower+.096]) {
      rod(m.iron,[a,y,b],[x,y,z],.085,.073);
    }
    rod(m.trim,[a,grade-.164,b],[x,grade-.164,z],.435,.391);
  }
}

function mouldings(k: Kit) {
  const {m}=k, {plate,rim,guard,drum,add,source}=shop(k,landing);
  const full=plan(.143);
  plate(m.ash,plan(.235),.11,.113,[plan(.034)]);
  guard(m.clear,m.steel,[...full,full[0]],.098,.993);
  for (const d of [0,.237]) rim(m.nero,plan(.746+d),plan(.713+d),.005);
  // Overlapping ovals set between two marble fillets at the ends of the hall.
  const inset=plan(.85);
  for (const [i,[x,z]] of inset.entries()) {
    const [u,v]=inset[(i+1)%inset.length];
    const length=Math.hypot(u-x,v-z), count=Math.ceil(length/.452);
    for (const j of series(count)) {
      const t=(j+.5)/count, theta=-Math.atan2(v-z,u-x);
      const ring=new T.RingGeometry(.901,1,8).scale(length/count*.643,.126,1);
      ring.rotateX(-pi/2).rotateY(theta);
      add(m.bronze,[x+(u-x)*t,.007,z+(v-z)*t],ring);
    }
  }
  plate(m.cream,plan(.583),4.465,.233,[plan(-1.783)]);
  plate(m.cream,plan(-1.682),4.533,.148);
  plate(m.line,plan(-1.676),4.452,.161,[plan(-1.964)]);
  plate(m.bronze,plan(.38),4.268,.066,[plan(.043)]);
  plate(m.iron,plan(.309),4.259,.069,[plan(.099)]);
  for (const [i,[x,z]] of plan(-.817).entries()) if (i%3===1) {
    drum(m.light,x,4.213,z,.144,.053,.118,8);
    source(x,4.044,z);
  }
  for (const d of pair) {
    for (const [x,z] of [[38.893,5.232],[50.475,6.851],[63.465,6.851],[75.047,5.232]]) {
      column(k,dining,x,z*d,terrace-.488-lower,.609,24);
      if (x<40 || x>73) joinery(k,landing).pine(x+(x<40?-1:1)*1.503,0,z*d*.944,1.034);
    }
    for (const i of series(7)) {
      const x=35.731+i*7.025;
      drum(m.light,x,4.65,d*8.033,.086,.082,.101);
    }
  }
}

function teaLounge(k: Kit) {
  const {m}=k, {box,drum,source}=shop(k,landing);
  const {standard,sideTable}=joinery(k,landing);
  for (const [j,x] of [40.91,49.001,57.092,65.183,73.274].entries()) {
    const f=frame(landing,x,0,12.551,pi), wall=shop(k,f);
    wall.box(m.oak,0,1.705,.042,6.242,3.362,.221);
    panelFrame(k,f,0,1.75,.158,6.091,3.26,.072,.101,m.bronze);
    for (const i of series(3)) {
      const a=(i-1)*1.641;
      wall.skin(i===1?m.steel:m.painted,a,1.917,.169,1.532,2.73);
      panelFrame(k,f,a,1.917,.202,1.607,2.788,.053,.087,m.gold);
    }
    wall.box(m.ash,0,.291,.693,4.644,.519,1.091);
    wall.box(m.sand,0,.484,.837,4.571,.188,.986,.064);
    wall.box(j%2?m.sea:m.carpet,0,.878,.411,4.521,.812,.359,.104,-.115);
    for (const q of pair) {
      standard(x+q*2.752,0,11.749,1.567,.27);
      sideTable(x+q,0,10.547,.531,.672,m.nero);
      seat(k,frame(landing,x+q*1.203,0,9.529,q*.328),m.sand,j%2===0);
      drum(m.light,x+q*1.412,4.631,10.491,.102,.137,.079);
      source(x+q*1.412,4.236,10.458);
    }
  }
  box(m.bronze,57.091,.011,8.672,40.414,.014,.044);
}

function piano(k: Kit, f:Face) {
  const {m}=k,{box,plate,rod,drum,add}=shop(k,f);
  const casePlan:Plan=[[-.757,-1.003],[-.75,-1.38],[-.658,-1.599],[-.447,-1.696],[-.146,-1.62],
    [.034,-1.327],[.154,-.945],[.297,-.791],[.531,-.662],[.686,-.598],[.754,-.412],[.754,.44],[-.757,.44]];
  plate(m.enamel,casePlan,.915,.319);
  plate(m.bronze,casePlan,.931,.02);
  // Tilt around the straight spine, keeping the hinge on the case.
  const lid=new T.Shape(casePlan.map(([x,z])=>new T.Vector2(x+.755,-z)));
  const surface=new T.ExtrudeGeometry(lid,{depth:.041,bevelEnabled:false});
  add(m.enamel,[-.755,.94,0],surface.rotateX(-pi/2).rotateZ(.411));
  rod(m.enamel,[.544,.924,.037],[.619,1.526,.081],.035);
  for (const [x,z] of [[-.582,.336],[.583,.336],[-.391,-1.397]]) {
    rod(m.enamel,[x,.051,z],[x,.643,z],.08);
    drum(m.gold,x,.039,z,.058,.079,.055,8);
  }
  for (const i of series(15)) {
    const x=(i-7)*.091;
    rod(m.gold,[x,.946,.116],[.788*x-.139,.948,x<0?-1.284:-.454],.007);
  }
  box(m.enamel,0,.647,.558,1.515,.121,.273);
  for (const i of series(52)) {
    const a=(i-25.5)*.0254;
    box(m.cream,a,.723,.553,.024,.029,.213);
    if (i!==51 && ![1,4].includes(i%7)) box(m.iron,a+.012,.753,.509,.016,.033,.121);
  }
  box(m.enamel,0,.988,.434,.814,.353,.032,0,-.126);
  for (const d of pair) {
    box(m.cream,d*.127,.986,.458,.242,.316,.014,0,-.126);
    for (const sign of pair) box(m.enamel,d*.269,.231,1.091+sign*.135,.042,.461,.04);
  }
  box(m.enamel,0,.48,1.09,.697,.139,.403,.054);
}

function restaurant(k:Kit) {
  const {m}=k, {box,plate,drum,source}=shop(k,dining);
  const {stems,pine}=joinery(k,dining);
  plate(m.carpet,rectangle(39.433,74.821,-4.968,4.968),.016,.019);
  for (const i of series(3)) {
    const x=middle+(i-1)*10.269;
    box(m.nero,x,.396,0,8.42,.873,.85);
    box(m.sand,x,.895,0,8.37,.966,.391,.071);
    for (const d of pair) {
      box(m.oak,x,.245,d*.583,8.297,.396,.912);
      box(m.sand,x,.486,d*.604,8.31,.142,.884,.062);
      box(m.sea,x,.94,d*.249,8.286,.846,.18,.072,-d*.099);
      for (const a of [-1.991,1.991]) {
        const u=x+a;
        drum(m.bronze,u,.387,d*1.615,.067,.748,.129,8);
        box(m.oak,u,.763,d*1.615,1.824,.084,.995);
        for (const sign of pair) {
          const v=u+sign*.438;
          seat(k,frame(dining,v,.016,d*2.577,d>0?pi:0),m.sand);
          for (const q of pair) {
            const z=d*(1.617+q*.287);
            drum(m.cream,v,.817,z,.142,.023,.103,8);
            box(m.gold,v+.217,.817,z,.015,.013,.259);
            box(m.steel,v-.216,.819,z,.018,.013,.257);
          }
        }
        drum(m.bronze,u,.904,d*1.621,.061,.219,.053,8);
        drum(m.light,u,1.041,d*1.621,.119,.177,.161,8);
        source(u,1.175,d*1.621);
      }
    }
    for (const d of pair) {
      const u=x+d*4.583;
      drum(m.nero,u,.528,0,.408,1.048,.321,10);
      stems(u,1.051,0,1.894,10);
    }
  }
  // Buffet display with a continuous underlit marble fascia.
  for (const d of pair) {
    const x=middle+d*10.842;
    box(m.ash,x,.445,9.851,14.716,.912,1.422);
    box(m.light,x,.507,9.126,14.491,.676,.042);
    box(m.nero,x,.944,9.85,14.874,.073,1.574);
    box(m.oak,x,2.368,10.218,14.76,.236,1.324);
    for (const q of pair) box(m.bronze,x+q*6.968,1.204,10.478,.066,2.232,.063);
    for (const j of series(7)) {
      const u=x+(j-3)*1.934;
      drum(m.steel,u,1.039,9.719,.382,.124,.281,10);
      drum(m.gold,u,1.183,9.717,.113,.172,.382,10);
      drum(m.light,u,2.236,9.927,.107,.065);
      source(u,2.012,9.82);
    }
    pine(middle+d*19.01,0,-7.71,1.211);
    pine(middle+d*19.19,0,9.89,1.348);
  }
}

export function ovalHall(k:Kit) {
  glazing(k);
  mouldings(k);
  teaLounge(k);
  restaurant(k);
  piano(k,frame(landing,78.858,0,.038,1.129));
}

