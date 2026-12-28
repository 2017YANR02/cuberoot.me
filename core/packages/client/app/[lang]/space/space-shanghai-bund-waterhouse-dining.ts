import {
  across, at, east, front, grade, pair, pi, second,
  type Face, type Hotel,
} from './space-shanghai-bund-waterhouse-kit';
import { readingLamp } from './space-shanghai-bund-waterhouse-lobby';

// A bent plywood shell with a black upholstered back. The tapered splays
// fit under the communal tables without a solid block beneath every chair.
export function sideChair(k:Hotel,f:Face,y:number,green=false) {
  const {m,box,beam}=k, cover=green?m.moss:m.iron;
  for(const s of pair) for(const t of pair)
    beam(m.walnut,[.194*s,y,.213*t],[.134*s,y+.442,.136*t],.035,4,f);
  box(cover,0,y+.441,0,.424,.044,.405,f);
  const lip=(i:number,h:number)=>f(i*.232,h+y,.117-.176*Math.abs(i));
  const path=[-1,-.807,-.474,0,.474,.807,1];
  for(let j=1;j<path.length;j++){
    const edge=(x:number,v=0)=>f(x*.254,y+.887-.138*x*x,-.226+.162*x*x+v);
    const seat=(x:number,v=0)=>f(x*.216,y+.454,-.19+.116*x*x+v);
    const a=path[j-1],b=path[j];
    cover.quad(seat(a),seat(b),edge(b),edge(a));
    cover.quad(edge(a,-.027),edge(b,-.027),seat(b,-.027),seat(a,-.027));
    cover.quad(edge(a),edge(b),edge(b,-.027),edge(a,-.027));
    cover.quad(f(a*.213,y+.46,.189),f(b*.213,y+.46,.189),lip(b,.475),lip(a,.475));
  }
}

function sharedTables(k:Hotel) {
  const {m,box,drum,beam,pane}=k;
  for(const [j,x] of [5.982,8.722,11.427,14.211].entries()) {
    const f=across(x,-3.679);
    box(m.walnut,0,.938,0,.941,.121,3.589,f);
    for(let i=0;i<3;i++) box(i===1?m.walnut:m.timber,.321*(i-1),1.018,0,.318,.062,3.724,f);
    for(const s of pair) {
      for(const q of pair) {
        beam(m.iron,[s*.386,grade,q*1.414],[s*.309,.96,q*1.433],.062,4,f);
      }
      beam(m.iron,[-.37,.522,s*1.425],[.37,.522,s*1.425],.05,4,f);
      for(let i=0;i<4;i++) {
        const z=-1.311+.87*i, x=.298*s;
        const chair=at(f,s*(.846+.028*Math.sin(j*7+i)),z,s*(pi/2+.085*Math.cos(j*4+i*2)));
        sideChair(k,chair,grade);
        // Stoneware, a rolled napkin, and a smoked tumbler. One economical
        // ring per glass preserves a fully open transparent cup.
        drum(m.milk,x,1.058,z,.126,.018,f,.134,9);
        box(m.linen,x,1.082,z,.167,.025,.087,f);
        box(m.nickel,x,1.057,z+s*.164,.171,.01,.014,f);
        box(m.nickel,x,1.058,z-s*.167,.178,.01,.013,f);
        drum(m.clear,s*.176,1.128,z+s*.241,.043,.152,f,.049,7,true);
        drum(m.soot,s*.176,1.056,z+s*.241,.044,.013,f,.044,7,true);
      }
    }
    box(m.seam,0,1.098,-.092,.106,.089,.362,f);
    for(const s of pair) drum(m.milk,0,1.165,-.095+s*.076,.029,.048,f,.023,7);
    if(j!==3) {
      // Original recessed linear lights cross the walnut ceiling.
      const u=x+.535;
      box(m.iron,u,3.51,-3.659,.291,.068,4.871);
      for(let i=0;i<7;i++) {
        const z=-5.85+i*.746;
        drum(m.lamp,u,3.469,z,.082,.022,front,.082,9);
      }
    }
  }
  // The gap in the soffit corresponds to the cut in the upper slab.
  box(m.walnut,7.396,3.601,-3.622,14.812,.13,6.641);
  box(m.walnut,15.58,3.589,-2.274,1.533,.116,3.944);
  box(m.walnut,15.58,3.589,-6.11,1.534,.116,1.654);
  box(m.walnut,16.927,3.603,-3.622,1.171,.117,6.613);
  for(let j=0;j<16;j++) pane(m.seam,front,4.682+j*.608,4.696+j*.608,3.539,3.665,-.29);
  for(const z of [-5.246,-4.284]) box(m.iron,15.54,3.754,z,1.479,.37,.063);
  for(const x of [14.841,16.235]) box(m.iron,x,3.753,-4.77,.057,.381,.993);
  // Private room and pale hinged partition to the open dining area.
  const side=across(4.033,0,-pi/2);
  k.wall(side,.34,6.917,grade,3.62,.083,m.plaster,[[.454,1.652,grade,2.812],[3.841,5.902,grade+.31,2.991,m.clear,2]]);
  box(m.walnut,2.097,1.012,-3.31,.958,.089,2.742);
  for(const s of pair) {
    for(const q of pair) box(m.iron,2.096+s*.393,.613,-3.31+q*1.257,.046,.751,.052);
    for(const z of [-4.174,-3.347,-2.462]) sideChair(k,across(2.089+s*.824,z,s*pi/2),grade,true);
  }
  box(m.lime,2.1,1.977,-5.663,3.688,3.48,.178);
  box(m.walnut,1.967,1.783,-5.526,2.402,1.586,.112);
  box(m.bronze,1.966,1.783,-5.453,2.252,1.438,.043);
  box(m.lime,1.966,1.781,-5.411,2.171,1.361,.055);
  for(const s of pair) {
    beam(m.iron,[2.099,3.544,-3.308+s*.611],[2.099,2.384,-3.308+s*.611],.013);
    drum(m.shade,2.099,2.342,-3.308+s*.611,.148,.181,front,.068,10);
  }
}

function bar(k:Hotel) {
  const {m,box,drum}=k;
  const f=across(19.536,-3.686,pi/2);
  box(m.walnut,0,.751,0,4.767,1.017,.57,f);
  box(m.soot,0,1.308,.026,4.893,.112,.762,f);
  box(m.bronze,0,.971,.296,4.733,.04,.024,f);
  for(const x of [-2.171,-1.088,0,1.088,2.171])
    box(m.seam,x,.786,.286,.055,.888,.039,f);
  box(m.iron,-.322,1.901,-2.011,3.436,3.315,.302,f);
  for(let j=0;j<4;j++) {
    const y=1.147+j*.544;
    box(m.timber,-.304,y,-1.796,3.442,.051,.496,f);
    box(m.lamp,-.299,y-.037,-1.621,3.269,.017,.094,f);
    for(let i=0;i<9;i++) {
      const x=-1.73+i*.352, h=.141+.081*((i+j)%3);
      const a=i%3===1?m.moss:i%3===2?m.seam:m.bronze;
      drum(a,x,y+.026+h*.5,-1.736,.047,h,f,.049,6,true);
      drum(a,x,y+.068+h,-1.735,.046,.093,f,.018,6,true);
      if((i+j)%3!==1) box(m.linen,x,y+.126,-1.685,.068,.095,.007,f);
    }
  }
  for(const x of [-1.728,-.863,0,.855,1.701]){
    drum(m.iron,x,.259,.816,.191,.045,f,.197,9);
    drum(m.bronze,x,.598,.816,.031,.675,f,.029,7,true);
    drum(m.moss,x,.944,.816,.188,.091,f,.197,10);
    box(m.bronze,x,.527,.51,.03,.041,.479,f);
  }
  box(m.bronze,0,.523,.711,4.081,.032,.041,f);
  for(const x of [-1.646,.772]) readingLamp(k,19.547,1.366,x-3.686,.133);
  box(m.walnut,1.051,1.392,.045,.59,.054,.316,f);
  for(let j=0;j<4;j++) drum(m.milk,.851+.121*j,1.466,.052,.042,.089,f,.052,9,true);
}

function lounge(k:Hotel) {
  const {m,box,drum,beam}=k;
  // Waima Road lounge and writing counter, directly beside the river glazing.
  box(m.walnut,6.244,1.143,-.612,5.641,.088,.56,east);
  for(let i=0;i<4;i++) {
    const x=4.092+i*1.413;
    box(m.iron,x,.691,-.592,.056,.902,.276,east);
    sideChair(k,at(east,x,-1.433,.168*Math.cos(i)),grade,true);
    const p=east(x-.307,1.187,-.555);
    readingLamp(k,p[0],p[1],p[2],.126);
  }
  for(const [j,z] of [-2.961,-11.24].entries()) {
    const x=j?34.294:35.761;
    drum(m.iron,x,.278,z,.41,.058,front,.39,14);
    drum(m.bronze,x,.493,z,.061,.384,front,.054,10);
    drum(m.walnut,x,.696,z,.548,.054,front,.54,18);
    drum(m.bronze,x,.746,z,.186,.04,front,.199,10);
    drum(m.milk,x-.041,.836,z,.072,.174,front,.038,9,true);
    for(let i=0;i<3;i++){
      const a=pi*.66666*i+j*.54;
      const f=across(x+.983*Math.sin(a),z+.983*Math.cos(a),-a+pi);
      k.soft(m.moss,0,.642,0,.8,.219,.727,.083,f);
      k.soft(m.moss,0,.927,-.316,.822,.552,.132,.062,f,-.149);
      for(const s of pair) {
        box(m.walnut,s*.388,.778,0,.056,.061,.646,f);
        for (const q of pair) beam(m.walnut,[s*.372,grade,q*.292],[s*.351,.779,q*.261],.042,4,f);
      }
    }
  }
  for(const x of [33.132,36.97]){
    box(m.soot,x,1.824,-8.274,.374,3.168,.382);
    box(m.iron,x,1.873,-8.268,.428,.095,.456);
  }
  for(const z of [-2.117,-7.121,-11.213]){
    box(m.iron,34.983,3.322,z,4.821,.095,.122);
    for(let i=0;i<4;i++) drum(m.lamp,33.369+i*1.063,3.255,z,.062,.057,front,.066,8);
  }
  // Head-height access to the stair stays open along the east side of the court.
  box(m.plaster,34.238,1.801,-14.287,5.466,second-grade-.23,.192);
  box(m.walnut,33.068,1.469,-14.12,1.152,2.457,.136);
  box(m.bronze,33.433,1.335,-14.028,.168,.031,.044);
  box(m.iron,31.458,1.836,-14.12,.167,3.165,.368);
  box(m.lime,31.139,1.839,-12.836,.151,3.19,2.577);
}
export function restaurant(k:Hotel) {
  sharedTables(k); bar(k); lounge(k);
  // Seat at the entrance looks across the open desk to the dining room.
  const f=across(30.077,-3.871,pi/2);
  for(const s of pair) {
    for(const t of pair) k.box(k.m.walnut,.514*s,.594,.313*t,.057,.709,.064,f);
    k.box(k.m.timber,.52*s,.954,0,.073,.057,.754,f);
  }
  k.box(k.m.walnut,0,.635,0,1.036,.078,.764,f);
  k.soft(k.m.moss,0,.736,0,.931,.153,.635,.049,f);
  for(let i=0;i<12;i++) k.box(k.m.walnut,-.47+i*.085,1.009,-.327,.048,.665,.042,f);
  k.drum(k.m.milk,30.056,.284,-2.875,.278,.062,front,.271,11);
  k.drum(k.m.milk,30.056,.939,-2.875,.045,1.288,front,.04,9);
  k.drum(k.m.shade,30.056,1.707,-2.875,.32,.399,front,.235,14,true);
}
