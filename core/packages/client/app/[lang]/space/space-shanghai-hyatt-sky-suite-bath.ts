import { orient, pair, seq } from './space-shanghai-bund-hyatt-kit';
import { roundedPlan, wall, type Face } from './space-shanghai-block';
import { base, pull, quarter, type Suite } from './space-shanghai-hyatt-sky-suite-craft';

function roll(s: Suite, at: Face, w: number,r: number) {
  const {g,m}=s;
  const end=(t:number)=>{
    const r0=r*(.129+.871*t);
    return at(w*.505,r0*Math.sin(16*t),r0*Math.cos(16*t));
  };
  g.beam(at(-w/2,0),at(w/2,0),2*r,m.ivory,2*r,true);
  for(const i of seq(19))g.beam(end(i/19),end((i+1)/19),.008,m.linen,.008,true);
  for(const d of pair){
    const p=(i:number)=>at(d*w*.318,r*.989*Math.sin(i*Math.PI/8),r*.989*Math.cos(i*Math.PI/8));
    for(const i of seq(16))g.beam(p(i),p(i+1),.009,m.linen,.008,true);
  }
}

function marbledBath(s:Suite) {
  const {f,m,g,drum,shape,cap,brass,enamel,box,lamp}=s;
  const deck=orient(f,-3.412,2.011,-.564);
  const upper=shape(deck,[[.015,.892,.879],[.118,.904,.89],[.158,.981,.973],
    [.592,.984,.975],[.622,.995,.991]],m.marble,3.15,48,false);
  const foot=roundedPlan(deck,.596,.581,2.02,48);
  const bowl=roundedPlan(deck,.779,.757,2.06,48);
  const rim=roundedPlan(deck,.794,.772,2.06,48);
  cap(upper.at(-1)!,base+.622,m.marble,[rim]);
  cap(rim,base+.624,enamel,[bowl]);
  cap(foot,base+.132,enamel);
  wall(g,foot.slice().reverse(),base+.132,base+.624,enamel,bowl.slice().reverse());
  drum(deck,0,.142,0,.056,.017,m.pale,.057,18);
  drum(deck,0,.152,0,.039,.005,m.iron,.039,18);
  const tray=orient(deck,.632,-.653,.075,.626);
  box(tray,0,.014,0,.523,.028,.238,m.wood);
  for(const d of pair)box(tray,0,.041,d*.112,.519,.039,.019,brass);
  roll(s,orient(tray,-.084,.001,.01,.098),.243,.068);
  roll(s,orient(tray,.139,.002,-quarter,.098),.174,.068);
  s.vase(deck,-.678,.711,.624,1);
  const tap=orient(deck,-.631,-.589,-.423,.624);
  drum(tap,0,.124,0,.028,.245,m.pale,.021,18);
  drum(tap,0,.021,0,.046,.036,brass,.043,18);
  box(tap,0,.236,.117,.061,.051,.277,m.pale);
  drum(tap,0,.204,.239,.023,.023,m.pale);
  for (const d of pair) {
    drum(tap,d*.117,.039,0,.032,.078,m.pale,.033,16);
    box(tap,d*.141,.079,0,.104,.017,.037,brass);
  }
  const rimlight=orient(deck,.103,.922);
  lamp(rimlight(0,.39,.012),.11);
}

function sink(s: Suite, at: Face) {
  const { m,drum,shape,box,enamel,cap,brass,mirror }=s;
  const rings=shape(at,[[.864,.277,.186],[.937,.337,.214],[1.003,.348,.226]],enamel,3.7,32,false);
  const mouth=roundedPlan(at,.322,.201,3.71,32);
  const bowl=roundedPlan(at,.247,.141,3.098,32);
  cap(rings.at(-1)!,base+1.003,enamel,[mouth]);
  cap(bowl,base+.898,enamel);
  wall(s.g,bowl.slice().reverse(),base+.898,base+1.003,enamel,mouth.slice().reverse());
  drum(at,0,.906,0,.029,.011,m.pale,.029,16);
  drum(at,0,1.012,-.287,.021,.273,m.pale,.022);
  box(at,0,1.152,-.209,.047,.039,.193,m.pale);
  box(at,0,1.199,-.254,.038,.021,.128,brass);
  box(at,0,1.177,-.286,.033,.039,.029,m.pale);
  box(at,0,1.766,-.372,.786,1.322,.046,m.opal);
  box(at,0,1.769,-.341,.752,1.281,.036,brass);
  box(at,0,1.77,-.32,.713,1.247,.016,mirror);
  s.lamp(at(0,1.646,-.122),.186);
}

function amenities(s: Suite, at: Face) {
  const { box,drum,m,brass,ink }=s;
  box(at,0,.015,0,.176,.025,.291,ink);
  for(const d of pair)for(const e of pair) {
    const x=d*.038, z=e*.064;
    drum(at,x,.087,z,.032,.119,d*e>0?m.wood:s.enamel,.033);
    drum(at,x,.089,z,.033,.054,m.ivory,.034);
    drum(at,x,.144,z,.028,.012,brass,.023);
    drum(at,x,.162,z,.022,.029,ink,.022);
  }
}

function washroom(s: Suite) {
  const {f,m,g,box,drum,brass,down,mirror,lamp}=s;
  const vanity=orient(f,-4.981,-.462,-quarter);
  // A continuous stone splashback carries the mirrors beyond the
  // short return at the end of the glass. End it inside the mullion.
  box(vanity,0,1.337,-.042,2.318,2.632,.086,m.marble);
  box(vanity,-1.151,1.337,-.109,.041,2.631,.318,brass);
  box(vanity,0,.142,.327,2.219,.207,.571,m.wood);
  box(vanity,0,.264,.351,2.273,.069,.693,m.oak);
  box(vanity,0,.679,.349,2.251,.229,.619,m.wood);
  box(vanity,0,.827,.351,2.29,.093,.707,m.marble);
  box(vanity,0,.941,.017,2.286,.188,.057,m.marble);
  for(const d of pair){
    const x=d*.549;
    sink(s,orient(vanity,x,.405));
    for(const k of seq(2))s.soft(vanity,x,.357+k*.104,.429,.528,.099,.391,.046,m.ivory);
    pull(s,orient(vanity,x,.669,0,.692),.273,brass);
    const lamp=orient(vanity,d*.961,.153);
    drum(lamp,0,1.804,0,.04,1.217,m.opal,.04,16);
    for(const y of [1.21,2.403]) {
      box(lamp,0,y,-.064,.066,.047,.136,brass);
      drum(lamp,0,y,0,.044,.034,brass,.044,16);
    }
  }
  amenities(s,orient(vanity,0,.408,0,.875));
  const control=orient(vanity,0,.115,0,1.381);
  s.controls(control,1);
  box(vanity,0,2.668,.185,2.391,.142,.419,m.oak);
  box(vanity,0,2.596,.331,2.271,.021,.081,m.opal);
  // Two compartments share a wet wall, with offset thresholds.
  for(const x of [-3.654,-2.221]){
    box(f,x,1.286,-2.902,.061,2.54,1.175,m.clear);
    box(f,x,.055,-2.902,.081,.079,1.179,brass);
    box(f,x,2.536,-2.902,.076,.064,1.177,m.bronze);
  }
  const wet=orient(f,-4.337,-3.461);
  box(wet,0,.026,.565,1.252,.019,1.131,m.marble);
  box(wet,0,.04,.296,.709,.011,.082,m.pale);
  for(const j of seq(16))box(wet,(j-7.5)*.042,.048,.295,.011,.009,.059,m.iron);
  box(wet,0,1.502,.019,.077,1.758,.066,m.pale);
  box(wet,0,2.337,.329,.048,.044,.659,m.pale);
  drum(wet,0,2.283,.604,.187,.063,mirror,.189,24);
  for(const j of seq(3))for (const i of seq(7+3*j)) {
    const t=2*Math.PI*i/(7+3*j),r=.051+.049*j;
    drum(wet,r*Math.cos(t),2.246,.604+r*Math.sin(t),.006,.012,m.iron,.006,6);
  }
  box(wet,0,1.027,.097,.401,.097,.083,m.pale);
  for(const d of pair)box(wet,d*.151,1.03,.154,.048,.078,.063,brass);
  const hose=(i:number)=>{
    const t=i/18;
    return wet(.06+.304*t,.954+.523*t-.623*Math.sin(t*Math.PI),.169+.044*Math.sin(2*t*Math.PI));
  };
  for(const j of seq(18))g.beam(hose(j),hose(j+1),.019,m.pale,.019,true);
  g.beam(hose(18),wet(.399,1.744,.172),.047,m.pale,.047,true);
  box(wet,.401,1.693,.068,.067,.051,.198,m.bronze);
  box(wet,.402,1.739,.178,.067,.109,.037,m.pale);
  box(wet,-.383,1.226,.121,.418,.047,.232,m.marble);
  amenities(s,orient(wet,-.389,.109,quarter,1.251));
  // Shower and WC glazing leaves a full walk-in aperture at each end.
  for(const d of pair){
    const x=-3.654+d*.209;
    box(f,x,1.269,-2.274,.367,2.506,.037,m.clear);
    box(f,x+d*.192,1.261,-2.276,.035,2.485,.044,m.bronze);
    box(f,x,.059,-2.279,.405,.078,.039,brass);
    box(f,x+d*.113,1.014,-2.197,.017,.362,.023,brass);
    for(const y of [.896,1.124])box(f,x+d*.113,y,-2.229,.019,.027,.092,brass);
  }
  box(f,-3.573,2.554,-2.269,2.755,.054,.074,m.bronze);
  const seat=orient(f,-2.834,-3.016);
  s.shape(seat,[[.018,.148,.283],[.213,.179,.261],[.353,.21,.326],[.417,.21,.334]],s.enamel,3.3,24);
  s.shape(seat,[[.421,.212,.336],[.473,.205,.334]],m.ivory,3.45,24);
  s.soft(seat,0,.494,.017,.419,.043,.614,.021,s.enamel);
  s.soft(seat,0,.419,-.324,.411,.217,.136,.047,s.enamel);
  box(seat,0,.939,-.396,.275,.148,.021,brass);
  for(const d of pair)box(seat,d*.058,.939,-.375,.086,.092,.019,m.pale);
  const tissue=orient(seat,.492,.19,quarter);
  box(tissue,0,.816,.023,.221,.18,.034,m.wood);
  box(tissue,0,.734,.133,.207,.023,.126,brass);
  g.beam(tissue(-.078,.657,.144),tissue(.078,.657,.144),.128,m.ivory,.128,true);
  box(tissue,0,.577,.202,.137,.162,.009,m.ivory);
  lamp(vanity(0,.473,.419),.111);
  down(f,-4.011,-.384);
  down(f,-3.417,.866);
  down(f,-3.591,-2.545);
}

export function bath(s:Suite) {
  marbledBath(s);
  washroom(s);
}
