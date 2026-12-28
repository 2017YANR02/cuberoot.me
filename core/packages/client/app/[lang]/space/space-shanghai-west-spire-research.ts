import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { flowerPosy, fronds, pot } from './space-shanghai-west-spire-garden';
import { bench, chair, display, longTable, workFloor } from './space-shanghai-west-spire-office';
import { ends, fillet, research as y, type Cmg } from './space-shanghai-west-spire-kit';

// The published reception view shows a coved timber ceiling, continuous
// capsule pendant, white desk with planted kick and an off-centre wordmark.
function welcome(k:Cmg) {
  const {m,box,slab,sign}=k;
  box(m.walnut,0,y+1.593,-5.341,10.74,3.012,.169);
  box(m.stone,0,y+.565,-5.464,10.77,1.116,.208);
  box(m.lamp,0,y+1.155,-5.451,10.692,.055,.061);
  const ring=fillet(0,-7.637,10.71,4.69,.691,5);
  slab(m.walnut,ring,y+3.048,.155);
  for (const x of [-3.63,-1.3,1.3,3.63]) {
    box(m.lamp,x,y+2.867,-5.79,.693,.056,.056);
    box(m.vent,x,y+2.879,-9.416,1.036,.033,.206);
  }
  const pendant=fillet(0,-7.676,5.627,1.078,.527,12).map(([x,z]):Vec3=>[x,y+2.536,z]);
  m.lamp.chain(pendant,.046,6,true);
  for (const s of ends) m.steel.strut([s*2.148,y+2.536,-7.14],[s*2.148,y+2.929,-7.14],.015);
  slab(m.leaf,fillet(0,-7.68,5.85,.841,.384),y+.215,.221);
  slab(m.ivory,fillet(0,-7.68,6.109,1.003,.459,7),y+1.018,.824);
  slab(m.ivory,fillet(0,-7.906,6.04,.585,.276,6),y+1.154,.175);
  for(let i=0;i<39;i++) {
    const x=-2.59+i*.136;
    box(m.stone,x,y+.034,-8.132+.014*Math.sin(i),.125,.064,.123,.11*Math.cos(i));
  }
  pot(k,4.344,y,-6.363,1.287);
  pot(k,-4.353,y,-6.467,1.064);
  for(const u of [-2.184,.291,2.223]) flowerPosy(k,u,y+1.156,-7.974,.841);
  box(m.ink,1.343,y+1.133,-7.478,.569,.283,.04);
  const wall=localFace(0,-5.447,Math.PI);
  const {piece}=k.plane(0,-5.447,Math.PI);
  piece(m.gold,2.008,y+2.053,.022,.895,.568,.065);
  sign(m.ivory,wall,'ctr',[2.008,y+2.063,.064],.598,.327,.022);
  sign(m.ink,wall,'KANTAR WORLDPANEL',[-2.112,y+1.784,.025],2.361,.198);
}

function meeting(k:Cmg) {
  const {m,box,sheet,drum}=k;
  const x=16.82;
  for (const [a,b] of [[-16.267,-12.04],[-10.48,-5.099]]) {
    sheet(m.clear,[x,a],[x,b],y,y+3.011);
    for (const z of [a,b]) box(m.ink,x,y+1.511,z,.092,3.019,.068);
    for (const h of [.056,1.058,2.982]) box(h>1&&h<2?m.alu:m.ink,x,y+h,(a+b)/2,.08,.061,b-a);
  }
  box(m.ink,x,y+2.518,-11.26,.077,.096,1.591);
  sheet(m.clear,[x,-12.048],[x,-10.472],y+2.522,y+3.075);
  // A second doorway leads to the shared pantry. The buffer to the
  // end column is wide enough for the glass leaf to stand open.
  box(m.ivory,23.294,y+1.532,-5.099,8.547,3.077,.167);
  box(m.ivory,17.046,y+1.532,-5.099,.459,3.077,.167);
  for(const u of [17.298,18.996]) box(m.ink,u,y+1.247,-5.099,.069,2.517,.179);
  box(m.ivory,18.15,y+2.784,-5.099,1.757,.594,.164);
  box(m.ink,18.139,y+2.501,-5.099,1.736,.08,.172);
  sheet(m.clear,[17.296,-5.064],[17.302,-3.482],y+.081,y+2.454);
  box(m.steel,17.302,y+1.222,-3.48,.069,2.423,.07);
  box(m.steel,17.386,y+1.036,-3.667,.036,.633,.052);
  display(k,22.178,y+1.531,-5.238,Math.PI,2.394);
  longTable(k,21.962,y,-10.671,4.851,1.678,m.ivory);
  for (const side of ends) {
    for (let i=-2;i<=2;i++) {
      const u=21.962+i*.898;
      chair(k,u,y,-10.671+side*1.27,side>0?0:Math.PI,m.ink);
      if (i%2) {
        box(m.rug,u,y+.761,-10.671+side*.562,.28,.017,.198,.09*side);
        drum(m.ivory,u+.252,y+.824,-10.671+side*.438,.049,.145,8);
      }
    }
    for (const x of [20.782,23.144]) {
      m.ink.strut([x,y+3.114,-10.671+.44*side],[x,y+2.386,-10.671+.44*side],.013);
    }
    box(m.edge,21.967,y+2.398,-10.671+.44*side,3.572,.076,.103);
    box(m.lamp,21.967,y+2.349,-10.671+.44*side,3.531,.032,.071);
  }
  pot(k,26.221,y,-6.063,.953);
}

function riverBar(k:Cmg) {
  const {m,box,drum}=k;
  longTable(k,23.39,y,2.35,1.346,7.636,m.walnut,1.069);
  box(m.ivory,23.39,y+1.177,2.35,.484,.222,6.862);
  for(let i=0;i<11;i++) fronds(k,23.39,y+1.283,-.691+i*.607,.347+.082*Math.sin(i),10);
  for(const s of ends) {
    for (let j=0;j<6;j++) {
      const z= - .678 + j*1.183;
      chair(k,23.39+s*1.053,y,z,-s*Math.PI/2,m.ivory,true);
    }
    box(m.ink,23.39+s*.395,y+2.518,2.35,.062,.077,6.733);
    box(m.lamp,23.39+s*.395,y+2.469,2.35,.045,.021,6.711);
    for (const t of ends) m.steel.strut([23.39+s*.395,y+2.477,2.35+t*2.653],[23.39+s*.395,y+3.103,2.35+t*2.653],.015);
  }
  // Pantry appliances with a lighted shelf and a stainless-steel tap.
  box(m.walnut,17.216,y+.479,1.146,.639,.941,8.389);
  box(m.ivory,17.29,y+.965,1.146,.837,.093,8.618);
  for (let j=0;j<9;j++) box(m.ink,17.539,y+.46,-2.433+j*.896,.012,.872,.019);
  box(m.walnut,17.119,y+2.412,1.146,.588,.921,8.389);
  box(m.lamp,17.22,y+1.933,1.146,.426,.043,8.284);
  for (const z of [-1.434,2.071]) {
    box(m.ink,17.317,y+1.292,z,.573,.563,.436);
    box(m.steel,17.612,y+1.363,z,.063,.371,.389);
    box(m.cool,17.648,y+1.434,z,.016,.101,.226);
    drum(m.ivory,17.576,y+1.082,z,.073,.147,9);
  }
  box(m.steel,17.323,y+1.012,3.748,.391,.041,.661);
  m.steel.chain([[17.12,y+1.034,3.716],[17.12,y+1.396,3.716],[17.337,y+1.396,3.716],[17.337,y+1.307,3.716]],.035,6);
  bench(k,22.124,y,15.611,.019,5,m.ivory);
  bench(k,19.304,y,13.851,Math.PI/2,3,m.navy);
  bench(k,23.752,y,11.803,Math.PI,2,m.rug);
  drum(m.ink,22.288,y+.22,13.671,.195,.43);
  drum(m.walnut,22.288,y+.466,13.671,.83,.085,22);
  flowerPosy(k,22.288,y+.518,13.664,1.063);
  pot(k,26.476,y,12.927,1.25);
}

function workstations(k:Cmg) {
  const {m,box,slab}=k;
  // One visible work bay with divided desks and desk lamps. The
  // remaining office floor is screened behind the corridor wall.
  for (const x of [-11.197, .206,11.609]) {
    longTable(k,x,y,13.241,5.735,1.518,m.ivory);
    box(m.rug,x,y+.919,13.241,5.663,.391,.039);
    for (const side of ends) {
      for (let j=-1;j<=1;j++) {
        const u=x+j*1.82;
        chair(k,u,y,13.241+side*1.024,side>0?0:Math.PI,m.rug);
        box(m.ink,u,y+.963,13.241+side*.282,.08,.403,.099);
        box(m.ink,u,y+1.203,13.241+side*.312,.681,.414,.053);
        box(m.navy,u,y+1.203,13.241+side*.345,.644,.371,.019);
        box(m.ink,u,y+.767,13.241+side*.602,.437,.027,.189);
      }
    }
  }
  pot(k,-15.916,y,17.213,1.462);
  display(k,4.679,y+1.603,7.821,0,2.73);
  box(m.ivory,-19.291,y+1.537,1.291,.166,3.076,28.917);
  box(m.walnut,-19.193,y+1.531,2.219,.055,3.054,11.441);
  for (const z of [-6.748,-.94,4.869]) {
    box(m.edge,-19.148,y+1.471,z,.068,2.942,.113);
    pot(k,-18.742,y,z+.841,.798);
  }
  for (const x of [-23.841,-21.366]) {
    for(let j=0;j<4;j++) {
      const z=-9.951+j*6.983;
      box(m.ivory,x,y+.742,z,1.44,.093,4.62);
      box(m.rug,x,y+.356,z,.889,.711,3.29);
    }
  }
  slab(m.grey,fillet(0,-9.87,11.82,8.716,.498),y+.014,.026);
}

export function researchOffice(k:Cmg) {
  workFloor(k,false);
  welcome(k);
  meeting(k);
  riverBar(k);
  workstations(k);
}
