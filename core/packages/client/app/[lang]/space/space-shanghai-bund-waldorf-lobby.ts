import * as T from 'three';
import { type Plan } from './space-shanghai-block';
import { axis, datum, frame, grade, pair, pi, rectangle, series, shop, terrace, type Kit } from './space-shanghai-bund-waldorf-kit';
import { chandelier, column, joinery, panelFrame, tableCluster } from './space-shanghai-bund-waldorf-furniture';
import { edge } from './space-shanghai-bund-waldorf-street';

export const lower=grade-3.84;
const hall=frame(datum,0,grade,0);
const opening=rectangle(18.22,30.47,-4.26,4.26);

export function stairs(k: Kit, start:number, end:number, lo:number, hi:number,
  rows:number, width:number, rails=true, external=false) {
  const {m}=k,{box,rod}=shop(k);
  const travel=(end-start)/rows, rise=(hi-lo)/rows;
  for (const j of series(rows)) {
    const x=start+travel*(j+.5),y=lo+rise*(j+1);
    box(external?m.pavers:m.marble,x,y-.155,0,Math.abs(travel)+.001,.31,width);
    box(external?m.trim:m.bronze,x-travel*.456,y-.024,0,Math.abs(travel)*.09,.046,width-.032);
    if (rails && j%3===0) for (const d of pair) {
      const v=d*(width*.5-.146);
      box(m.bronze,x,y+.417,v,.041,.956,.047);
      box(m.gold,x,y+.104,v,.07,.122,.07);
    }
  }
  if (rails) for (const d of pair) {
    const v=d*(width*.5-.146);
    rod(m.bronze,[start,lo+1.036,v],[end,hi+1.036,v],.063,.063,true);
    rod(m.gold,[start,lo+.595,v],[end,hi+.595,v],.028);
  }
}

function base(k: Kit) {
  const {m}=k,{plate,box}=shop(k);
  const land: Plan=[[1.74,-19.03],[24.91,-19.03],[24.91,-11.22],[edge,-11.22],[edge,17.192],[1.74,17.192]];
  plate(m.marble,land,grade,.449,[opening]);
  plate(m.cream,[[1.739,-19.04],[25,-19.04],[25,-11.2],[edge-.117,-11.2],[edge-.117,17.169],[1.739,17.169]],
    terrace,.462,[rectangle(1.95,5.859,axis-7.575,axis+7.575),rectangle(18.187,30.528,-4.283,4.283)]);
  box(m.cream,9.326,9.932,axis,15.18,.23,35.991);
  box(m.cream,23.907,9.944,1.136,15.987,.222,29.261);
  for (const d of pair) {
    box(m.cream,18.318,2.355,12.991*d,26.82,5.043,.253);
    box(m.ash,10.737,2.399,axis+d*3.304,9.98,4.425,.194);
    box(m.bronze,10.734,.346,axis+d*3.172,9.976,.247,.106);
    box(m.cream,3.838,4.927,axis+d*7.714,4.439,9.804,.221);
    box(m.cream,25.272,8.544,d*10.696,13.472,6.341,.152);
  }
  // Double-height passage back to the terrace doors on the upper level.
  box(m.marble,5.956,6.744,axis,.173,5.836,15.76);
  box(m.cream,11.737,4.507,axis,11.933,.739,6.662);
  for (const d of pair) {
    box(m.ash,5.964,2.142,axis+d*4.899,.234,4.446,5.907);
    box(m.nero,5.812,3.661,axis+d*2.077,.201,7.28,.221);
    box(m.nero,5.808,6.624,axis+d*1.12,.215,4.764,.127);
    box(m.cream,6.283,2.332,axis+d*2.004,.782,4.374,.126);
  }
  box(m.cream,6.117,3.868,axis,.719,.803,4.091);
  box(m.nero,5.851,3.518,axis,.183,.147,4.271);
  box(m.nero,5.836,7.384,axis,.181,.153,4.349);
  box(m.steel,5.813,5.422,axis,.112,3.574,3.979);
}

function vestibule(k: Kit) {
  const {m}=k;
  const {box,drum,source}=shop(k,hall);
  const east=frame(hall,5.773,0,axis,pi/2);
  for (const d of pair) {
    column(k,hall,2.434,axis+d*5.268,8.763,.528,18);
    joinery(k,hall).pine(5.159,0,axis+d*2.741,1.044);
    const pos=axis+d*1.856;
    // The leaf is shown parked at 90 degrees beside the opening. A
    // through-route stays clear at the centre of the glazed drum.
    for (const i of series(7)) box(m.iron,5.829+i*.228,1.456,pos,.034,2.932,.038);
    for (const h of [.096,.682,2.589,2.902]) box(m.iron,6.517,h,pos,1.474,.054,.057);
    for (const i of series(3)) {
      const x=6.041+i*.46;
      shop(k,hall).add(m.bronze,[x,2.187,pos],new T.TorusGeometry(.173,.017,4,10).scale(1,1.768,1));
    }
    const edge=shop(k,east);
    edge.box(m.iron,d*1.914,1.574,0,.093,3.142,.154);
    edge.box(m.steel,d*1.67,1.13,.124,.044,.63,.09);
    for (const x of [3.193,4.687]) {
      box(m.bronze,x,.008,axis+d*3.526,.022,.014,7.041);
      drum(m.light,x,8.791,axis+d*4.313,.079,.076);
    }
  }
  const mat=shop(k,hall);
  mat.box(m.enamel,4.347,.007,axis,1.378,.014,3.216);
  mat.box(m.gold,4.423,.017,axis,.017,.004,2.948);
  mat.box(m.cream,3.88,8.921,axis,4.413,.237,15.458);
  for (const d of pair) box(m.line,3.853,8.772,axis+d*6.832,3.608,.048,.042);
  chandelier(k,frame(hall,4.028,0,axis),3.951,8.813,.977);
  source(4.013,3.816,axis);

  // Lift doors in warm brushed brass, with dark polished marble surrounds.
  for (const d of pair) {
    const lift=frame(hall,11.359,0,axis+d*3.162,d<0?0:pi);
    const p=shop(k,lift);
    for (const sign of pair) {
      const x=sign*1.678;
      panelFrame(k,lift,x,1.372,.042,2.306,2.787,.124,.116,m.marble);
      for (const q of pair) {
        p.box(m.bronze,x+q*.472,1.349,.052,.921,2.573,.04);
        p.box(m.gold,x+q*.073,1.359,.079,.015,2.477,.024);
        p.box(m.light,x+q*1.123,1.883,.129,.076,.782,.051);
      }
      p.box(m.iron,x,2.439,.09,.126,.119,.025);
      p.box(m.line,x,2.434,.116,.044,.056,.016);
    }
    p.box(m.nero,0,1.206,.077,.279,.478,.067);
    p.box(m.steel,0,1.229,.123,.136,.202,.02);
    p.box(m.gold,0,2.19,.122,.371,.49,.034);
    for (const i of series(4)) {
      const x=7.925+i*2.628;
      drum(m.light,x,3.903,axis+d*2.046,.069,.058);
    }
    box(m.bronze,11.526,.009,axis+d*2.898,10.127,.017,.032);
  }
  for (const i of series(3)) {
    const x=8.115+i*3.108;
    drum(m.bronze,x,3.868,axis,.382,.059,.41,16);
    mat.oval(m.light,x,3.829,axis,.347,.17,.344,12);
    source(x,3.489,axis);
  }
}

function stairHall(k: Kit) {
  const {m}=k,{box,plate}=shop(k);
  const {guard}=shop(k);
  const deep=rectangle(17.751,edge,-4.808,4.808);
  plate(m.marble,deep,lower,.322);
  for (const d of pair) {
    box(m.ash,24.932,(lower+grade)/2,d*4.611,14.814,4.034,.285);
    box(m.cream,24.438,lower+3.29,d*4.441,13.644,.438,.206);
    box(m.line,24.438,lower+3.313,d*4.318,13.638,.051,.047);
    box(m.cream,23.997,terrace-.384,d*4.333,12.671,.514,.239);
    box(m.line,23.997,terrace-.453,d*4.178,12.675,.065,.071);
    column(k,hall,18.512,d*5.288,4.726,.627,18);
    column(k,hall,29.263,d*5.288,4.726,.627,18);
    column(k,frame(datum,0,terrace,0),18.512,d*5.288,4.44,.548,12);
    column(k,frame(datum,0,terrace,0),29.263,d*5.288,4.44,.548,12);
    for (const y of [grade,terrace]) {
      const line:Plan=series(10).map(i=>[18.093+i*1.391,d*4.375]);
      guard(m.clear,m.steel,line,y,1.079,2);
      box(m.ash,24.352,y+.042,d*4.378,12.638,.087,.142);
      box(m.bronze,24.352,y+.013,d*4.536,12.687,.025,.054);
    }
    for (const x of [18.114,30.575]) joinery(k,hall).pine(x,0,d*4.736,.78);
  }
  box(m.ash,17.771,(lower+grade)/2,0,.234,3.897,9.233);
  for (const x of [18.094,30.586]) {
    const p: Plan=series(7).map(i=>[x,(i-3)*1.4583]);
    guard(m.clear,m.steel,p,terrace);
    if (x>20) guard(m.clear,m.steel,p,grade);
    else for (const d of pair) guard(m.clear,m.steel,[[x,d*2.727],[x,d*4.375]],grade);
  }
  const mid=(grade+lower)/2;
  stairs(k,18.22,22.442,grade,mid,12,5.456);
  box(m.marble,23.329,mid-.127,0,1.78,.254,5.461);
  stairs(k,24.219,28.441,mid,lower,12,5.456);
  for (const d of pair) {
    guard(m.clear,m.bronze,[[22.441,d*2.58],[24.22,d*2.58]],mid,1.037);
    for (let i=0;i<2;i++) {
      const x=18.22+i*5.999, y=grade-i*1.92;
      box(m.cream,x+2.114,y-1.106,d*2.788,4.756,.344,.269,0,0,-.426);
      if (i===0) box(m.ash,x+2.114,y-2.271,d*3.527,4.217,1.072,1.502);
    }
  }
  chandelier(k,frame(datum,24.129,0,0),1.784,9.815,1.646,true);
}

function desk(k: Kit) {
  const {m}=k;
  const f=frame(hall,22.623,0,12.688,pi);
  const {box,skin,drum,rod,plate,oval,source}=shop(k,f);
  const {standard,sideTable,stems}=joinery(k,f);
  // Six silk panels and two parchment lamps in a recessed walnut alcove.
  box(m.oak,0,1.704,.056,8.268,3.414,.254);
  panelFrame(k,f,0,1.908,.242,8.87,4.123,.351,.408,m.nero);
  panelFrame(k,f,0,1.77,.473,8.186,3.881,.051,.072,m.bronze);
  for (const x of [-3.62,-2.827,2.827,3.62]) {
    for (const y of [.603,1.729,2.838]) panelFrame(k,f,x,y,.182,.712,1.062,.031,.057,m.bronze);
  }
  for (const i of series(6)) {
    const u=(i-2.5)*.722;
    panelFrame(k,f,u,2.071,.227,.671,2.216,.041,.056,m.gold);
    skin(m.painted,u,2.073,.211,.618,2.168);
    const d=i%2===0 ? 1:-1;
    rod(m.spring,[u-.19*d,1.102,.241],[u+.087*d,2.632,.245],.027);
    oval(i%2 ? m.cream:m.spring,u+.067*d,2.556,.259,.158,.213,.019);
  }
  for (const x of [-3,-1.5,0,1.5,3]) {
    drum(m.light,x,3.622,.548,.067,.035,.083,8);
    source(x,3.393,.793);
  }
  box(m.oak,0,.583,1.722,5.694,1.074,.816,.13);
  box(m.nero,0,.082,1.725,5.77,.164,.854,.056);
  box(m.nero,0,1.11,1.714,5.92,.103,.946,.046);
  box(m.gold,0,1.057,1.722,5.837,.017,.91);
  for (const [x,w] of [[0,2.71],[-2.07,1.219],[2.07,1.219]]) {
    panelFrame(k,f,x,.587,2.139,w,.748,.023,.037,m.bronze);
  }
  for (const d of pair) {
    standard(2.428*d,1.163,1.727,.76,.219);
    const x=d*1.4;
    box(m.iron,x,1.183,1.548,.336,.036,.24);
    box(m.iron,x,1.283,1.614,.382,.204,.027,0,.341);
    box(m.gold,x,1.238,2.002,.214,.092,.045);
    for (const z of [3.176,4.774]) {
      drum(m.steel,d*2.624,.022,z,.153,.047,.159);
      drum(m.steel,d*2.624,.454,z,.023,.874,.031);
      oval(m.gold,d*2.624,.92,z,.061,.066,.057);
    }
    for (const q of pair) rod(m.enamel,[d*2.624,.815,3.97+q*.806],[d*2.624,.561,3.97],.046);
  }
  plate(m.carpet,rectangle(-2.35,2.35,2.72,6.29),.018,.022);
  for (const d of pair) {
    box(m.sand,0,.02,4.49+d*1.544,4.34,.005,.063);
    box(m.sand,d*2.133,.02,4.49,.062,.005,3.073);
  }
  for (const q of [-1,1]) for (const x of series(17)) {
    box(m.sand,(x-8)*.214,.021,4.49+q*1.12,.044,.006,.437);
  }
  sideTable(0,.019,4.584,1.041,.796);
  stems(0,.816,4.584,1.871,12);
  for (const d of pair) {
    stems(d*.397,.816,4.647,1.139);
    stems(d*.213,.816,4.981,.804,5);
  }
  for (const d of pair) {
    box(m.cream,d*4.423,4.438,4.994,.59,.553,10.582);
    box(m.line,d*4.157,4.172,4.994,.034,.046,10.198);
    box(m.cream,0,4.438,4.994+d*4.345,8.218,.553,.403);
    box(m.line,0,4.172,4.994+d*4.152,8.203,.043,.027);
  }
}

function lounge(k: Kit) {
  const {m}=k, {box}=shop(k,hall);
  const niche=frame(hall,21.384,0,-10.745);
  const n=shop(k,niche), {standard,sideTable,stems}=joinery(k,niche);
  n.box(m.cream,0,2.024,-.177,13.542,4.875,.268);
  n.box(m.oak,0,1.761,.024,7.652,3.862,.236);
  panelFrame(k,niche,0,1.748,.141,7.963,3.988,.227,.271,m.nero);
  for (const d of pair) for (let j=0;j<3;j++) {
    const x=d*(1.103+.956*j);
    for (const y of [1.314,2.483]) {
      panelFrame(k,niche,x,y,.194,.892,1.092,.046,.072,m.bronze);
      n.skin(m.painted,x,y,.175,.82,.991);
    }
  }
  n.skin(m.steel,0,1.778,.189,1.194,2.129);
  box(m.carpet,21.287,.009,-8.213,9.288,.018,4.469);
  for (const d of pair) {
    tableCluster(k,frame(niche,d*2.449,.016,1.966,d*.174),.893);
    standard(d*3.657,.022,.542,1.72,.241);
  }
  sideTable(0,.017,1.14,.693,.715);
  stems(0,.738,1.142,1.347);
  const {drum}=shop(k,hall);
  for (const x of series(5)) for (const d of pair) drum(m.light,16.315+x*3.229,4.704,7.364*d,.066,.051);
}

export function publicRooms(k: Kit) {
  base(k);
  vestibule(k);
  stairHall(k);
  desk(k);
  lounge(k);
}

