import type { Face } from './space-shanghai-block';
import { lantern, moved } from './space-shanghai-pearl-museum-old-town';
import { cross, face, pane, sides, turned, upper as y, type Hall } from './space-shanghai-pearl-museum-kit';

// The gallery suggests the old commercial street with staggered bays. A
// clock projects over the narrow end rather than flattening onto a sign.
export function clock({m}: Hall, f:Face, x:number, h:number, d:number, r:number) {
  const p=(a:number,t:number,z:number)=>f(x+Math.sin(a)*r*t,h+Math.cos(a)*r*t,d+z*r);
  for (let i=0;i<24;i++) {
    const a=i*Math.PI/12, b=(i+1)*Math.PI/12;
    m.brass.quad(p(a,1,-.485),p(a,1,.137),p(b,1,.137),p(b,1,-.485));
    m.iron.quad(p(a,1,.137),p(a,.842,.137),p(b,.842,.137),p(b,1,.137));
    m.milk.triangle(p(a,0,.119),p(b,.855,.119),p(a,.855,.119));
    if(!(i%2)) m.wood.strut(p(a,.614,.163),p(a,.794,.163),r*.052);
  }
  m.ink.strut(p(0,0,.196),p(-Math.PI/3,.483,.196),r*.081);
  m.ink.strut(p(0,0,.195),p(.941,.723,.195),r*.048);
}

// Canvas over the shop windows. Give the drape a scalloped bottom edge
// and a separate underside so it reads while standing beside the display.
function awning(k:Hall, f:Face, w:number, green:boolean) {
  const {m}=k;
  const n=2*Math.round(w/.71)+1;
  for (let j=0;j<n;j++) {
    const cloth=j%2?m.lime:green?m.jade:m.lake;
    const a=-w/2+j*w/n, b=a+w/n;
    const top=(x:number,t:number,z=0)=>f(x,y+2.943-.421*t+z,.109+t*1.208);
    cloth.quad(top(a,0),top(a,1),top(b,1),top(b,0));
    cloth.quad(top(a,0,-.028),top(b,0,-.028),top(b,1,-.028),top(a,1,-.028));
    for(let i=0;i<4;i++){
      const p=(v:number,up:boolean)=>top(a+(b-a)*v/4,1,up?0:-.12-.096*Math.sin(Math.PI*v/4));
      cloth.quad(p(i,false),p(i+1,false),p(i+1,true),p(i,true));
    }
  }
  for(const s of sides) {
    const x=(w/2-.142)*s;
    m.iron.strut(f(x,y+2.017,.121),f(x,y+2.484,1.293),.044);
    m.iron.strut(f(x,y+2.484,1.293),f(x,y+2.914,.103),.042);
  }
  m.brass.strut(f(-w/2,y+2.471,1.237),f(w/2,y+2.471,1.237),.062,6);
}

function arcade(k:Hall) {
  const {m,box}=k;
  const f=face(192.53,22.588,true);
  box(f,m.lime,0,y+1.662,-.927,7.271,3.33,.269);
  box(f,m.flags,0,y+.08,.166,7.347,.163,2.241);
  box(f,m.pine,0,y+.407,-.288,7.143,.522,.979);
  for (const [w,h,d] of [[7.297,2.812,.288],[7.398,3.057,.419],[7.497,3.181,.553]]) {
    box(f,m.stone,0,y+h,.062,w,.139,d+.413);
  }
  for (let i=-1;i<=1;i++) {
    const q=moved(f,i*2.29);
    box(q,m.wood,0,y+1.733,-.712,2.277,2.261,.243);
    box(q,m.milk,0,y+1.937,-.578,2.041,1.692,.081);
    for(const s of sides) {
      box(q,m.steel,s*1.064,y+1.537,.146,.071,2.02,.091);
      box(q,m.brass,0,y+1.53+s*.843,.135,2.194,.056,.091);
      box(q,m.brass,0,y+2.691+s*.172,.093,2.171,.063,.13);
      box(q,m.wood,s*1.031,y+1.62,-.164,.069,1.876,.745);
      box(q,m.lime,s*.436,y+2.714,-.061,.835,.246,.117);
    }
    for(let j=-1;j<=1;j++)box(q,m.brass,j*.446,y+2.709,.103,.037,.337,.042);
    if(i===0) {
      for(const s of sides) {
        box(q,m.wood,.518*s,y+1.396,.081,1.036,2.466,.166);
        box(q,m.ink,.518*s,y+.489,.173,.852,.505,.028);
        box(q,m.silk,.518*s,y+1.631,.169,.821,1.57,.038);
        for (let j=-1;j<=1;j++)pane(m.milk,q,.518*s,y+1.636+j*.491,.19,.766,.441);
        box(q,m.brass,.111*s,y+1.308,.232,.044,.387,.101);
      }
    } else {
      box(q,m.wood,0,y+.451,.229,2.045,.237,.115);
      box(q,m.iron,0,y+.688,-.164,2.129,.088,.74);
      box(q,m.iron,0,y+1.524,-.171,2.084,.042,.718);
      box(q,m.light,0,y+2.323,-.161,1.916,.035,.208);
      // A row of hard-sided luggage and felt hats, with no copied branding.
      for(let j=0;j<3;j++){
        const x=(j-1)*.62;
        const bag=j===1?m.lake:m.wood;
        const h=.339+.131*((i+j+1)%3)/2;
        box(q,bag,x,y+.738+h/2,-.231,.561,h,.343);
        for (const s of sides)box(q,m.brass,x+s*.171,y+.736+h/2,-.044,.036,h+.008,.037);
        m.brass.chain([q(x-.073,y+.736+h,-.232),q(x-.073,y+.811+h,-.232),
          q(x+.073,y+.811+h,-.232),q(x+.073,y+.736+h,-.232)],.026);
        turned(m.pine,q,x,-.179,[[.111,y+1.548],[.063,y+1.593],[.04,y+1.724]],7);
        const felt=(i+j)%2?m.iron:m.silk;
        turned(felt,q,x,-.179,[[0,y+1.713],[.239,y+1.713],[.243,y+1.733],
          [.143,y+1.74],[.124,y+1.908],[0,y+1.924]],10);
        turned(m.lake,q,x,-.179,[[.146,y+1.758],[.139,y+1.803]],10);
      }
      pane(m.glass,q,0,y+1.526,.149,2.07,1.614);
    }
  }
  for(let j=0;j<4;j++) {
    const x=(j-1.5)*2.29;
    box(f,m.stone,x,y+1.455,.178,.191,2.664,.528);
    box(f,m.lime,x,y+.308,.197,.333,.362,.634);
    box(f,m.lime,x,y+2.693,.197,.337,.242,.671);
  }
  awning(k,f,7.235,true);
}

function shops(k:Hall) {
  const {m,box,sign}=k;
  for (const [t,outside] of [[193.65,0],[211.013,1],[214.882,0]]){
    const f=outside?face(t,22.286,true):face(t,15.723);
    const style=t<200?m.jade:outside?m.wood:m.silk;
    const w=outside?6.319:5.107;
    box(f,t<200?m.red:m.lime,0,y+1.679,-.463,w,3.367,.439);
    box(f,m.blue,0,y+.193,.084,w+.034,.385,1.021);
    for (const s of sides){
      const x=w*s*.226;
      box(f,style,x,y+1.486,-.124,w*.433,2.221,.296);
      for(let i=0;i<3;i++){
        const u=x+(i-1)*w*.134;
        pane(m.milk,f,u,y+2.198,.025,w*.119,.359);
        pane(i%2?m.ink:m.wood,f,u,y+.734,.029,w*.113,.519);
        pane(outside?m.lime:m.silk,f,u,y+1.527,.028,w*.115,.819);
        for(const d of sides)box(f,m.pine,u,y+1.517+d*.171,.054,w*.124,.038,.078);
      }
      box(f,m.stone,x,y+1.047,.086,w*.473,.125,.314);
      box(f,m.stone,w*.46*s,y+1.391,.11,.182,2.76,.46);
      box(f,m.lime,w*.46*s,y+2.661,.139,.305,.153,.512);
    }
    box(f,style,0,y+2.852,.041,w-.147,.612,.377);
    box(f,m.lime,0,y+3.179,.108,w+.239,.141,.672);
    box(f,m.ink,0,y+2.54,.097,w+.055,.058,.623);
    box(f,m.light,0,y+2.505,.321,w-.037,.024,.069);
    if(outside) {
      awning(k,f,6.18,false);
    }else if(t<200) {
      box(f,m.brass,0,y+2.867,.251,3.911,.517,.131);
      box(f,m.jade,0,y+2.867,.328,3.839,.451,.058);
      sign(f,m.milk,'NANKING ROAD',0,y+2.874,.362,3.15,.251);
    }else {
      for (let i=-3;i<=3;i++){
        const x=i*.568;
        box(f,m.brass,x,y+2.849,.243,.283,.283,.089);
        box(f,m.silk,x,y+2.849,.287,.187,.187,.029);
      }
    }
  }
  const blade=cross(201.692,16.784);
  box(blade,m.iron,.388,y+2.789,-.023,1.633,.066,.099);
  m.iron.strut(blade(.16,y+2.751,-.03),blade(1.207,y+2.158,-.03),.048);
  clock(k,blade,-.151,y+2.088,.057,.731);
  // Period streetlight with an enamel road marker facing the gallery arch.
  const post=cross(189.331,20.469);
  turned(m.iron,post,0,0,[[.206,y],[.206,y+.106],[.121,y+.17],[.109,y+.625],
    [.051,y+.76],[.051,y+2.289],[.201,y+2.441]],10);
  turned(m.milk,post,0,0,[[.164,y+2.411],[.237,y+2.542],[.246,y+2.711],[.183,y+2.858]],10);
  turned(m.iron,post,0,0,[[.291,y+2.834],[.201,y+2.966],[.034,y+3.077],[0,y+3.121]],10);
  for(const s of sides)m.iron.strut(post(s*.179,y+2.404,0),post(s*.221,y+2.862,0),.028);
  box(post,m.lime,0,y+2.027,.109,1.237,.474,.116);
  box(post,m.jade,0,y+2.027,.173,1.172,.421,.027);
  sign(post,m.lime,'南京路',0,y+2.052,.191,.889,.241);
}

// A shikumen terrace is set back from the kerb. Use masonry and the
// characteristic paired timber gates instead of a flat image on the wall.
function lilong(k:Hall) {
  const {m,box,sign}=k,f=face(235.17,15.851);
  box(f,m.blue,0,y+1.68,-.463,5.767,3.364,.564);
  box(f,m.stone,0,y+.166,.127,5.834,.327,.747);
  box(f,m.tile,0,y+3.259,.054,5.914,.157,.711);
  box(f,m.iron,0,y+.247,.548,2.817,.157,.437);
  for (const s of sides) {
    const u=s*2.074;
    box(f,m.red,u,y+1.796,-.131,1.6,2.847,.157);
    box(f,m.wood,u,y+1.751,-.036,1.127,1.493,.115);
    for(const a of sides){
      for(let j=0;j<3;j++)pane(m.milk,f,u+a*.261,y+1.752+(j-1)*.448,.031,.442,.397);
      box(f,m.jade,u+a*.533,y+1.751,.116,.369,1.511,.098);
      for(let j=0;j<10;j++) box(f,m.iron,u+a*.529,y+1.159+j*.134,.17,.315,.062,.029);
      box(f,m.stone,u,y+1.751+a*.814,.102,1.541,.123,.453);
    }
    box(f,m.stone,s*1.027,y+1.518,.126,.252,2.367,.594);
    box(f,m.iron,s*.455,y+1.426,-.023,.894,2.243,.238);
    box(f,m.ink,s*.453,y+1.428,.095,.806,2.154,.085);
    for (const a of sides) box(f,m.wood,s*.452,y+1.431+a*.983,.152,.711,.076,.045);
    const ring=(j:number)=>f(s*.164+.092*Math.sin(j*Math.PI/6),y+1.368+.104*Math.cos(j*Math.PI/6),.191);
    box(f,m.brass,s*.164,y+1.461,.169,.137,.137,.062);
    for(let i=0;i<12;i++) m.brass.strut(ring(i),ring(i+1),.019);
    box(f,m.lime,s*1.025,y+.467,.125,.368,.269,.667);
    box(f,m.lime,s*1.025,y+2.443,.142,.331,.148,.736);
    m.stone.strut(f(s*1.367,y+2.731,.214),f(0,y+3.239,.214),.104,4,.592);
    m.lime.strut(f(s*1.395,y+2.795,.238),f(0,y+3.304,.238),.072,4,.712);
    for(let i=0;i<7;i++) box(f,m.red,s*1.181,y+.599+i*.287,-.003,.147,.221,.427);
  }
  box(f,m.stone,0,y+2.609,.115,2.606,.173,.726);
  box(f,m.lime,0,y+2.716,.105,2.817,.078,.817);
  m.lime.triangle(f(-1.221,y+2.739,.183),f(1.221,y+2.739,.183),f(0,y+3.224,.183));
  box(f,m.ink,0,y+2.887,.228,.727,.239,.123);
  sign(f,m.brass,'里弄',0,y+2.894,.292,.396,.149);
  const q=face(221.957,22.268,true);
  // The old hot-water seller's brick range faces the entrance to the lane.
  box(q,m.blue,0,y+1.661,-.708,1.927,3.322,.337);
  box(q,m.red,0,y+.586,.314,1.791,1.173,1.316);
  box(q,m.iron,0,y+1.202,.326,1.881,.089,1.431);
  box(q,m.wood,0,y+2.994,.251,1.957,.116,1.669);
  turned(m.iron,q,.444,-.321,[[.24,y+1.214],[.22,y+1.728],[.157,y+1.869],[.157,y+3.321]],10);
  for(const s of sides) {
    box(q,m.blue,.429*s,y+.571,.978,.656,.682,.127);
    box(q,m.ink,.429*s,y+.571,1.053,.533,.543,.047);
    for(let j=-1;j<=1;j++) box(q,m.paper,.429*s+.098*j,y+.387,1.078,.054,.031,.022);
    turned(m.steel,q,s*.42,.533,[[.215,y+1.232],[.281,y+1.329],[.275,y+1.601],
      [.192,y+1.657],[.184,y+1.716],[0,y+1.727]],10);
    m.iron.chain([q(s*.421-.279,y+1.566,.528),q(s*.421-.184,y+1.898,.528),
      q(s*.421+.184,y+1.898,.528),q(s*.421+.279,y+1.566,.528)],.033);
    m.steel.strut(q(s*.427,y+1.428,.747),q(s*.427,y+1.664,.978),.083,8);
  }
}

function theatre(k:Hall) {
  const {m,box,sign}=k,f=face(235.144,22.206,true);
  box(f,m.wood,0,y+.241,-.121,7.405,.481,2.114);
  box(f,m.pine,0,y+.505,-.121,7.459,.056,2.138);
  box(f,m.lake,0,y+1.934,-1.177,7.405,2.818,.208);
  for(const s of sides) {
    box(f,m.wood,3.623*s,y+1.823,-.098,.176,3.191,2.228);
    for(const x of [2.039,3.497]) {
      const u=x*s;
      turned(m.lake,f,u,.696,[[.143,y+.514],[.118,y+2.747],[.171,y+2.833]],10);
      turned(m.brass,f,u,.696,[[.149,y+.533],[.149,y+.691],[.127,y+.734]],10);
      turned(m.brass,f,u,.696,[[.153,y+2.546],[.184,y+2.612],[.179,y+2.732]],10);
      for (let j=0;j<3;j++)box(f,m.pine,u,y+2.773+j*.085,.677,.246+j*.216,.084,.321+j*.145);
    }
    for(let j=0;j<4;j++) {
      const u=s*(2.251+.329*j);
      box(f,m.milk,u,y+1.768,-1.05,.264,1.915,.079);
      box(f,m.wood,u,y+1.169,-.978,.248,.713,.113);
    }
    for(let j=0;j<4;j++)box(f,m.pine,s*2.731,y+1.636+.318*j,-.956,1.453,.045,.094);
    lantern(k,f,s*2.729,1.003,y+2.843,1.168);
    lantern(k,f,s*1.55,1.006,y+2.866,.753);
    // A small tea setting for the audience on each side of the proscenium.
    const x=2.017*s;
    turned(m.wood,f,x,1.594,[[.315,y],[.291,y+.094],[.121,y+.165],
      [.083,y+.578],[.321,y+.704],[.516,y+.728],[.516,y+.792],[0,y+.792]],12);
    for (const v of sides) {
      turned(m.pine,f,x+.824*v,1.594,[[.158,y],[.117,y+.336],[.217,y+.369],[.217,y+.443],[0,y+.443]],9);
      turned(m.enamel,f,x+.24*v,1.712,[[.064,y+.793],[.073,y+.874],[0,y+.874]],8);
      turned(m.silk,f,x+.24*v,1.712,[[.057,y+.873],[0,y+.877]],8);
    }
    turned(m.jade,f,x,1.526,[[.096,y+.789],[.136,y+.847],[.119,y+.932],[.072,y+.958],
      [.078,y+.988],[0,y+1.006]],9);
    m.jade.strut(f(x-.087,y+.842,1.526),f(x-.219,y+.983,1.526),.047,7);
    // Paired wooden chairs; no imitation of the wax figures or costumes.
    const u=1.144*s;
    box(f,m.wood,u,y+.953,-.158,.536,.079,.46);
    box(f,m.lake,u,y+1.411,-.369,.467,.464,.062);
    for(const j of sides) {
      box(f,m.wood,u+j*.241,y+1.131,-.371,.057,1.196,.059);
      box(f,m.wood,u+j*.241,y+.755,.033,.057,.471,.059);
      box(f,m.brass,u+j*.235,y+1.202,-.121,.057,.056,.54);
    }
  }
  for(let j=-4;j<=4;j++)box(f,m.ink,j*.77,y+.239,.946,.67,.287,.057);
  box(f,m.wood,0,y+2.985,.787,7.526,.237,.691);
  box(f,m.jade,0,y+3.164,.781,7.737,.121,.793);
  box(f,m.brass,0,y+3.269,.789,7.891,.086,.901);
  box(f,m.brass,0,y+2.934,1.162,1.592,.51,.079);
  box(f,m.ink,0,y+2.936,1.226,1.53,.462,.079);
  sign(f,m.brass,'茶楼',0,y+2.935,1.271,.718,.298);
  // Folded silk backdrop and scalloped gold-edged swags.
  for(let j=0;j<28;j++) {
    const pleat=(i:number,h:number)=>f((i-14)*.138,y+h,-.921+.094*(i%2));
    const cloth=j%2?m.silk:m.jade;
    cloth.quad(pleat(j,.508),pleat(j+1,.508),pleat(j+1,2.981),pleat(j,2.981));
    const drop=(i:number,h?:number)=>f((i-14)*.131,y+(h??2.741-.283*Math.abs(Math.sin(i*Math.PI/14))),.615);
    m.lake.quad(drop(j),drop(j+1),drop(j+1,2.967),drop(j,2.967));
    m.brass.strut(drop(j),drop(j+1),.032);
  }
  box(f,m.wood,0,y+1.014,-.112,1.182,.953,.569);
  box(f,m.pine,0,y+1.528,-.113,1.337,.081,.721);
  box(f,m.lake,0,y+1.187,.231,1.291,.671,.082);
  box(f,m.brass,0,y+.863,.242,1.323,.066,.109);
}

export function street(k:Hall) {
  arcade(k);
  shops(k);
  lilong(k);
  theatre(k);
}
