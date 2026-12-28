import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { floor, levels, lightwell, towerZ, plan, north, west, east, pair, seq, type Yard } from './space-shanghai-bund-yesong-kit';
import { planter } from './space-shanghai-bund-yesong-court';

// Movable furniture, the small steamer and the compass inlay are interpretive.
// They keep the cross aisle through the exposed arches completely clear.
function compass(yard:Yard) {
  const {m,quad,tri}=yard;
  const p=(r:number,t:number,dy=0):Vec3=>[-.531+r*Math.cos(t),floor+.004+dy,lightwell-r*Math.sin(t)];
  for (const i of seq(48)) {
    const a=i*Math.PI/24, b=(i+1)*Math.PI/24;
    quad(m.ebony,p(1.203,a),p(1.366,a),p(1.366,b),p(1.203,b));
    quad(m.brass,p(1.372,a),p(1.408,a),p(1.408,b),p(1.372,b));
    const tick=i%6===0?1.212:1.303;
    quad(m.brass,p(tick,a,.003),p(1.361,a,.003),p(1.361,a+.018,.003),p(tick,a+.018,.003));
  }
  for (const j of seq(8)) {
    const t=j*Math.PI/4, r=j%2 ? .741 : 1.181,tip=p(r,t),centre=p(0,0);
    tri(m.ebony,centre,p(.297,t-.3927),tip);
    tri(m.brass,centre,tip,p(.297,t+.3927));
  }
}

function steamer(yard:Yard) {
  const {m,g,box,quad,drum,panel,ball,tri}=yard;
  const f=west(1.991,lightwell);
  box(f,0,.349,0,2.708,.146,.859,m.ebony);
  box(f,0,.704,0,2.579,.608,.754,m.timber);
  box(f,0,.713,.389,.832,.243,.026,m.brass,'relief');
  box(f,0,.713,.405,.786,.207,.013,m.navy,'relief');
  for (const i of seq(3)) panel(f,0,.663+i*.049,.416,i===2 ? .355 : .574,.009,m.brass);
  box(f,0,1.021,0,2.769,.086,.929,m.ebony);
  for (const s of pair) {
    box(f,0,.912,s*.384,2.537,.027,.026,m.brass);
    box(f,0,.486,s*.384,2.537,.021,.022,m.brass);
    box(f,0,1.08,s*.447,2.772,.046,.033,m.brass);
    panel(f,0,1.654,s*.439,s*2.728,1.132,m.clear);
    for (const v of pair) box(f,s*1.356,1.651,v*.438,.023,1.132,.023,m.brass);
    box(f,s*.639,1.116,0,.066,.146,.191,m.brass);
    quad(m.clear,f(1.356*s,1.09,.44),f(1.356*s,1.09,-.44),f(1.356*s,2.222,-.44),f(1.356*s,2.222,.44));
  }
  quad(m.clear,f(-1.357,2.222,.44),f(1.357,2.222,.44),f(1.357,2.222,-.44),f(-1.357,2.222,-.44));
  const stations=[[-1.172,.042],[-1.106,.142],[-.778,.195],[-.417,.212],
    [.474,.212],[.873,.158],[1.112,.083],[1.252,.008]];
  for (const i of seq(stations.length-1)) {
    const cross=(k:number,s:number,h:number,w:number)=>{
      const [u,v]=stations[k];
      return f(u*(h<1.26 ? .869 : 1),h+.066*(u/1.26)**4,v*s*w);
    };
    for (const s of pair) {
      const a=s===1?i:i+1,b=s===1?i+1:i;
      quad(m.lacquer,cross(a,s,1.158,.27),cross(b,s,1.158,.27),cross(b,s,1.266,.938),cross(a,s,1.266,.938));
      quad(m.navy,cross(a,s,1.266,.938),cross(b,s,1.266,.938),cross(b,s,1.396,1),cross(a,s,1.396,1));
      quad(m.soffit,cross(a,s,1.396,1),cross(b,s,1.396,1),cross(b,s,1.423,1),cross(a,s,1.423,1));
    }
    quad(m.timber,cross(i,1,1.423,1),cross(i+1,1,1.423,1),cross(i+1,-1,1.423,1),cross(i,-1,1.423,1));
    quad(m.lacquer,cross(i,-1,1.158,.27),cross(i+1,-1,1.158,.27),cross(i+1,1,1.158,.27),cross(i,1,1.158,.27));
    if (i===0 || i===stations.length-2) {
      const k=i===0?0:i+1,s=i===0?-1:1;
      quad(m.lacquer,cross(k,s,1.158,.27),cross(k,-s,1.158,.27),cross(k,-s,1.266,.938),cross(k,s,1.266,.938));
      quad(m.navy,cross(k,s,1.266,.938),cross(k,-s,1.266,.938),cross(k,-s,1.423,1),cross(k,s,1.423,1));
    }
    for (const sign of pair) {
      const p=(k:number,y:number)=>cross(k,sign,y,.997);
      g.beam(p(i,1.488),p(i+1,1.488),.006,m.brass);
      g.beam(p(i,1.417),p(i,1.491),.008,m.soffit);
      if (i===stations.length-2) g.beam(p(i+1,1.417),p(i+1,1.491),.008,m.soffit);
    }
  }
  box(f,-.119,1.474,0,.662,.114,.349,m.soffit);
  box(f,-.123,1.541,0,.726,.038,.381,m.timber);
  box(f,.098,1.619,0,.207,.146,.273,m.soffit);
  box(f,.107,1.655,0,.216,.048,.286,m.iron);
  box(f,.095,1.701,0,.25,.028,.313,m.soffit);
  drum(f,-.208,1.698,0,.064,.291,m.brass,.061,9);
  drum(f,-.208,1.841,0,.066,.082,m.iron,.066,9);
  for (const s of pair) {
    for (const k of seq(15)) {
      const u=(k-7)*.112, index=stations.findIndex(([x])=>x>u), [a,b]=stations[index-1], [c,d]=stations[index];
      const beam=(b+(d-b)*(u-a)/(c-a))*.984+.004;
      const p=(r:number,t:number)=>f(u+r*Math.cos(t)*s,1.359+.066*(u/1.26)**4+r*Math.sin(t),beam*s);
      for (const j of seq(7)) tri(m.brass,p(0,0),p(.017,j*2*Math.PI/7),p(.017,(j+1)*2*Math.PI/7));
    }
    for (const k of seq(6)) panel(f,k*.093-.38,1.483,.178*s,.047*s,.038,m.navy);
    box(f,s*.679,1.464,0,.391,.068,.296,m.drain);
    ball(f,-.223,1.577,.169*s,.177,.066,.049,m.stone);
    const u=s*.657;
    g.beam(f(u,1.445),f(u,2.032),.018,m.brass);
    g.beam(f(u,1.889,-.166),f(u,1.889,.166),.015,m.iron);
    for (const v of pair) {
      g.beam(f(u,1.995),f(s*1.074,1.454,v*.053),.007,m.iron);
      g.beam(f(u,1.912),f(s*.355,1.454,v*.139),.007,m.iron);
    }
    tri(m.lacquer,f(u,2.01),f(u-.138,1.97,.026),f(u,1.963));
  }
  g.beam(f(-.657,2.014),f(.657,2.014),.006,m.drain);
}

function ceilingLight(yard: Yard,x:number,ceiling:number,z:number,big=false) {
  const {m,g,drum,ball}=yard;
  const drop=big ? .945 : .395;
  drum(plan,x,ceiling-.062,z,big ? .221 : .148,.129,m.brass,big ? .339 : .207,8);
  drum(plan,x,ceiling-drop/2,z,.021,drop,m.iron,.022,7);
  if (!big) {
    drum(plan,x,ceiling-drop,z,.188,.069,m.brass,.157,10);
    ball(plan,x,ceiling-drop-.044,z,.168,.203,.168,m.opal);
    return;
  }
  const y=ceiling-drop;
  drum(plan,x,y,z,.115,.214,m.brass,.056,10);
  ball(plan,x,y-.146,z,.214,.199,.214,m.opal);
  for (const i of seq(8)) {
    const a=i*Math.PI/4;
    const p=(r:number,dy:number):Vec3=>[x+r*Math.cos(a),y+dy,z+r*Math.sin(a)];
    g.beam(p(.069,0),p(.338,-.187),.035,m.brass);
    g.beam(p(.338,-.187),p(.554,-.079),.032,m.brass);
    g.beam(p(.549,-.097),p(.549,.103),.027,m.brass);
    if (!(i%2)) g.beam(p(.053,.578),p(.395,-.139),.019,m.drain);
    drum(plan,...p(.549,.052),.082,.047,m.brass,.102,7);
    ball(plan,...p(.549,.136),.088,.14,.088,m.opal);
  }
}

function settee(yard:Yard,f:Face,y:number) {
  const {m,box}=yard;
  box(f,0,y+.294,0,1.827,.171,.621,m.timber);
  box(f,0,y+.611,-.283,1.846,.655,.092,m.timber);
  for (const s of pair) {
    box(f,.447*s,y+.418,.037,.863,.147,.569,m.navy);
    box(f,.447*s,y+.693,-.199,.863,.396,.117,m.navy);
    box(f,s*.889,y+.625,0,.089,.095,.661,m.timber);
    for (const v of pair) {
      box(f,s*.864,y+.317,v*.249,.086,.615,.075,m.timber);
      box(f,s*.864,y+.063,v*.249,.093,.086,.083,m.brass);
    }
  }
}

function reception(yard:Yard) {
  const {m,box,drum,ball}=yard;
  const f=localFace(-11.224,-7.236,0);
  box(f,0,.394,0,2.406,.209,.763,m.ebony);
  box(f,0,.807,0,2.314,.717,.716,m.timber);
  box(f,0,1.193,0,2.503,.101,.829,m.ebony);
  box(f,0,1.131,.371,2.321,.034,.044,m.brass);
  for (const i of seq(23)) box(f,-1.086+i*.099,.796,.367,.034,.568,.035,m.drain,'relief');
  drum(f,-.817,1.273,.05,.177,.074,m.brass,.11,11);
  drum(f,-.817,1.471,.05,.021,.371,m.brass,.021,7);
  ball(f,-.817,1.663,.051,.242,.142,.147,m.jade);
  box(f,-.817,1.626,.067,.328,.035,.142,m.opal);
  drum(f,.924,1.267,.224,.1,.046,m.drain,.105,12);
  ball(f,.924,1.329,.224,.083,.069,.083,m.brass);
  drum(f,.924,1.397,.224,.018,.025,m.brass);
  for (const i of seq(3)) box(f,.205+.019*i,1.268+i*.042,.076,.357,.041,.242,[m.navy,m.soffit,m.lacquer][i]);
}

function trim(yard:Yard,y:number,high:number) {
  const {m,box,top}=yard;
  for (const s of pair) {
    for (const i of [0,1]) {
      const r=3.619+i*.103, ink=i===0?m.ebony:m.brass, w=i===0 ? .082 : .029;
      top(plan,r*s,y+.007,lightwell,w,2*r,ink);
      top(plan,0,y+.007,lightwell+r*s,2*r-w,w,ink);
      top(plan,-10.201,y+.007,towerZ+s*(1.263+i*.122),12.731,w,ink);
    }
    box(plan,s*4.583,high-.057,lightwell,2.412,.112,.091,m.stone);
    box(plan,0,high-.057,s*4.579+lightwell,.086,.113,2.483,m.stone);
    for (const side of pair) ceilingLight(yard,s*4.444,high,lightwell+side*4.471);
    ceilingLight(yard,-11.602,high,s*5.72+4.053);
  }
  for (const x of [-13.716,-9.498,-5.933]) {
    const f=west(x,towerZ);
    box(f,0,high-.137,0,5.361,.273,.186,m.stone);
    box(f,0,high-.261,0,5.419,.055,.222,m.timber);
    for (const s of pair) {
      box(f,s*2.577,(high+y)/2,0,.214,high-y,.245,m.pale);
      box(f,s*2.577,high-.313,0,.285,.152,.279,m.stone);
      box(f,s*2.577,y+.15,0,.259,.292,.271,m.ebony);
    }
  }
}

export function hall(yard:Yard) {
  compass(yard);
  steamer(yard);
  reception(yard);
  const {m,box}=yard;
  for (const i of [0,1]) {
    const y=levels[i], high=levels[i+1]-.228;
    trim(yard,y,high);
    ceilingLight(yard,-15.429,high,towerZ,true);
    ceilingLight(yard,-7.636,high,towerZ);
    ceilingLight(yard,-11.358,high,towerZ);
    ceilingLight(yard,-11.825,high,15.687);
    settee(yard,north(-3.003,-15.302),y);
    for (const z of [1.467,5.526]) settee(yard,west(-9.827,z),y);
    settee(yard,west(5.367,lightwell-1.941),y);
    settee(yard,east(-5.378,lightwell+3.721),y);
    for (const x of [-5.152,5.152]) planter(yard,x,y,lightwell-5.139);
    planter(yard,-13.235,y,14.07);
    planter(yard,-12.836,y,-12.418);
  }
  for (let i=2;i<levels.length;i++) {
    const h=(levels[i+1]??20.907)-.228;
    for (const s of pair) for (const v of pair)
      box(plan,s*4.423,h-.032,lightwell+v*4.395,.482,.063,.491,m.opal);
  }
}
