import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type P, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { rock, shrub, tree } from './space-shanghai-yu-flora';
import { fret, theatreCourt } from './space-shanghai-yu-inner-gallery';
import { rockCourt } from './space-shanghai-yu-inner-rocks';

const sides=[-1,1];
const halfPi=Math.PI/2;

function pendant(k:YuKit,f:YFrame,x:number,z:number,y:number,drop:number) {
  k.beam('ebony',f(x,y,z),f(x,y-drop,z),.032);
  const h=y-drop-.246;
  k.lantern(f(x,h,z),.181,.5,'silk');
  for(const s of sides) {
    k.beam('wood',f(x+s*.142,h+.204,z+.078),f(x+s*.142,h-.208,z+.078),.021);
    k.post('red',f(x+s*.142,h-.495,z+.078),.018,.307,5);
  }
}

function lion(k:YuKit,f:YFrame) {
  k.panel('stone',f,[0,.132,0],[.816,.256,.954]);
  k.panel('granite',f,[0,.296,0],[.769,.126,.908]);
  k.panel('stone',f,[0,.434,0],[.684,.164,.795]);
  k.ball('stone',f(0,.853,-.128),[.324,.482,.369],8,5);
  k.ball('granite',f(0,1.304,-.102),[.351,.397,.344],8,5);
  k.ball('stone',f(0,1.294,.153),[.258,.242,.218],8,4);
  k.ball('granite',f(0,1.302,.331),[.126,.073,.073],7,4);
  k.ball('shadow',f(0,1.204,.309),[.152,.046,.062],7,3);
  k.ball('stone',f(.163,.598,.268),[.146,.152,.153],7,4);
  for(const s of sides){
    k.ball('stone',f(s*.263,.639,-.172),[.143,.257,.244],7,4);
    k.beam('stone',f(s*.145,1.072,.083),f(s*.177,.579,.242),.155,6);
    k.ball('stone',f(s*.177,.565,.265),[.122,.092,.131],7,4);
    k.ball('granite',f(s*.122,1.392,.318),[.053,.049,.032],6,3);
    for(let i=0;i<4;i++) {
      const a=i*.558;
      k.ball('stone',f(s*.292*Math.sin(a),1.303+.304*Math.cos(a),.134),[.106,.123,.118],6,3);
    }
  }
}

function innerGate(k:YuKit,f:YFrame) {
  // The axis of 环龙桥 ends here, behind the smaller bay of 静观.
  for(const s of sides){
    k.panel('granite',f,[s*1.035,1.48,0],[.422,2.951,.612]);
    k.panel('tile',f,[s*1.056,1.78,.313],[.311,2.129,.123]);
    k.panel('stone',f,[s*1.036,.385,.021],[.484,.719,.704]);
    k.panel('tileEdge',f,[s*1.037,2.718,0],[.51,.188,.816]);
    lion(k,offset(f,1.359*s,0,.858,-s*.33));
    shrub(k,f(s*2.267,.01,.584),.932,1.233,6758+s);
  }
  k.panel('granite',f,[0,.079,.251],[1.728,.148,1.419]);
  k.panel('tile',f,[0,3.364,0],[2.589,1.198,.601]);
  for(const y of [2.782,3.108,3.81,4.054]) k.panel('tileEdge',f,[0,y,0],[2.841,.089,.821]);
  for(const s of sides) {
    k.panel('tileEdge',f,[s*.897,3.456,.338],[.499,.517,.083]);
    k.lattice(f,[s*.897,3.456,.409],.436,.467,'diamond','tile','granite');
    for(let i=0;i<4;i++){
      const x=(i+.5)*s*.309;
      k.panel('tile',f,[x,3.965,.318],[.134,.291,.368]);
      k.panel('tileEdge',f,[x,4.091,.392],[.268,.101,.543]);
    }
  }
  k.sign(f,rightToLeft(inscriptions.yuInner),[0,3.456,.337],.844,.472,'gold','tile');
  k.panel('tile',f,[0,4.152,0],[2.874,.103,1.038]);
  roof(k,f,3.64,1.852,4.23,.872,{style:'xie',kick:.472,wood:'tile',detail:1});
  for(const s of sides){
    const curl=Array.from({length:11},(_,i)=>{
      const a=-1.59+.577*i, r=.183-.012*i;
      return f(s*(1.349+r*Math.cos(a)),5.272+r*Math.sin(a),0);
    });
    k.line('tileEdge',curl,.076,5);
  }
}

// The lintel has folded shoulders and an open stem. Construct the short
// reveals as well as both faces so the passage can be seen from either side.
function vaseDoor(k:YuKit,f:YFrame,w:number,h:number) {
  const contour:P[]=[[.807,0],[.807,1.817],[.656,2.006],[.683,2.113],[.861,2.116],
    [.945,2.176],[.935,2.266],[.784,2.353],[.442,2.414],[0,2.438]];
  for(const s of sides){
    for(let i=1;i<contour.length;i++) {
      const [u,a]=contour[i-1], [v,b]=contour[i];
      const x=s*u, t=s*v;
      for(const d of [-.119,.119]){
        if(i<7) k.quad('plaster',f(x,a,d),f(t,b,d),f(s*w/2,b,d),f(s*w/2,a,d));
        else k.quad('plaster',f(x,a,d),f(t,b,d),f(t,h,d),f(x,h,d));
      }
      k.quad('lime',f(x,a,-.119),f(x,a,.119),f(t,b,.119),f(t,b,-.119));
    }
    k.panel('plaster',f,[s*(w/2+.935)/2,(h+2.266)/2,0],[w/2-.935,h-2.266,.238]);
  }
}

function studyFurniture(k:YuKit,f:YFrame,wide:boolean) {
  const wood=wide?'ebony':'wood';
  k.panel(wood,f,[0,.831,0],[1.639,.118,.612]);
  for(const s of sides) {
    k.panel(wood,f,[s*.678,.401,0],[.107,.806,.435]);
    k.panel(wood,f,[s*1.127,.461,.085],[.521,.075,.474]);
    k.panel(wood,f,[s*1.127,.708,-.115],[.469,.534,.068]);
    for(const q of sides) k.panel(wood,f,[s*1.127+q*.193,.235,.087],[.069,.466,.381]);
  }
  if(wide) {
    k.post('ebony',f(0,.006,1.528),.749,.102,12,.667);
    k.post('wood',f(0,.097,1.528),.664,.525,12,.535);
    k.post('ebony',f(0,.62,1.528),.761,.099,14);
    k.panel('ebony',f,[0,1.126,-.603],[2.583,2.287,.174]);
    k.lattice(f,[0,1.365,-.487],2.075,1.473,'diamond','wood','ebony');
  } else {
    // Pale, framed ink painting and its two narrow side scrolls.
    for(const x of [-.786,0,.786]){
      const width=x===0 ? .991 : .338;
      k.panel('ebony',f,[x,1.725,-.378],[width,1.555,.057]);
      k.panel('lime',f,[x,1.725,-.34],[width-.063,1.474,.028]);
    }
    for(let i=-2;i<=2;i++) {
      const x=i*.145;
      k.tri(i%2?'granite':'stone',f(x-.157,1.297,-.321+i*.002),
        f(x+.049,1.889+.207*Math.cos(i*2.37),-.321+i*.002),f(x+.157,1.297,-.321+i*.002));
    }
  }
}

function jingguan(k:YuKit,f:YFrame){
  const e=4.594;
  k.panel('granite',f,[0,.203,0],[9.965,.406,5.473]);
  k.panel('paving',f,[0,.434,0],[9.974,.074,5.492]);
  for(let i=0;i<2;i++) {
    const h=.154*(i+1);
    k.panel('stone',f,[0,h/2,3.217-.326*i],[9.626,h,.349]);
  }
  for(const s of sides){
    for(const x of [1.687,3.768,4.799]) {
      k.post('stone',f(s*x,.469,2.476),.168,.178,8,.112);
      k.post('wood',f(s*x,.636,2.476),.111,e-.675,9);
    }
    const g=offset(f,s*3.748,0,-.545,-s*halfPi);
    k.panel('plaster',g,[0,.969,0],[4.072,1.005,.147]);
    k.lattice(g,[0,2.566,0],4.081,2.203,'grid','ebony','glass');
    k.panel('plaster',f,[s*2.714,.98,1.548],[2.056,1.055,.183]);
    k.lattice(f,[s*2.714,2.557,1.553],2.048,2.104,'grid','wood','glass');
    k.lattice(f,[s*1.162,2.536,1.551],.963,2.089,'diamond','wood','paper');
    k.panel('wood',f,[s*1.164,.978,1.533],[.986,1.044,.122]);
    k.panel('wood',f,[s*3.753,3.984,-.514],[.156,.791,4.273]);
    for(const z of [-2.477,.812,1.513]) k.post('wood',f(s*1.657,.449,z),.091,3.942,8);
    k.lattice(f,[s*2.718,2.485,-2.574],1.965,2.372,'grid','wood','paper');
    k.panel('plaster',f,[s*2.765,.846,-2.591],[2.064,.808,.182]);
    k.panel('plaster',f,[s*3.156,4.033,-2.591],[1.256,.789,.182]);
    pendant(k,f,2.649*s,.394,4.473,.862);
  }
  k.panel('plaster',f,[0,2.453,-2.6],[3.45,4.081,.173]);
  k.panel('wood',f,[0,3.997,1.551],[7.591,.825,.182]);
  k.panel('wood',f,[0,4.401,2.483],[9.759,.341,.286]);
  fret(k,f,0,3.853,2.451,9.517,.447);
  k.panel('wood',f,[0,4.461,-.237],[7.798,.213,4.497]);
  k.sign(f,rightToLeft(inscriptions.yuQuiet),[0,3.748,.924],1.731,.628,'ebony','gold');
  k.panel('wood',f,[0,4.142,.816],[3.379,.638,.168]);
  pendant(k,f,0,.059,4.418,1.138);
  studyFurniture(k,offset(f,0,.467,-1.665),true);
  // Northern porch, seen through the brick entrance.
  k.panel('stone',f,[-.173,.074,-4.142],[5.313,.145,2.842]);
  for (const s of sides) {
    k.post('wood',f(-.172+s*2.478,.137,-5.391),.093,3.411,8);
    k.panel('wood',f,[-.171+s*2.461,3.435,-4.059],[.155,.281,3.029]);
  }
  k.panel('wood',f,[-.148,3.453,-5.388],[5.286,.238,.161]);
  k.lattice(f,[-.141,1.637,-5.394],2.665,2.963,'ice','wood',null);
  k.rail(f,[-2.608,-5.344],[2.272,-5.344],.141,.862,'wood','beauty');
  roof(k,offset(f,-.172,0,-3.988),6.273,4.325,3.579,1.289,{style:'xie',detail:0});
  roof(k,f,11.023,6.886,e,1.956,{style:'xie',kick:.848,detail:1});
}

function keyiguan(k:YuKit,f:YFrame){
  const e=3.661;
  k.panel('stone',f,[0,.077,0],[5.952,.153,4.616]);
  k.panel('plaster',f,[0,1.87,-2.243],[5.811,3.601,.144]);
  for(const s of sides){
    const g=offset(f,s*2.855,0,0,-s*halfPi);
    k.panel('plaster',g,[0,.666,0],[4.372,1.027,.152]);
    k.lattice(g,[0,2.142,0],4.398,1.966,'grid','ebony','paper');
    k.panel('wood',g,[0,3.334,0],[4.46,.558,.152]);
    k.panel('plaster',f,[s*2.329,.644,2.144],[1.116,1.014,.172]);
    for(const x of [1.176,2.312]){
      k.lattice(f,[s*x,2.113,2.165],1.057,1.916,'grid','wood','glass');
    }
    k.panel('wood',f,[s*1.176,.665,2.151],[1.053,1.046,.117]);
    for(const x of [1.736,2.84]) k.post('wood',f(s*x,.144,2.146),.079,3.497,8);
    k.panel('wood',f,[s*1.714,1.88,-1.953],[.163,3.564,.166]);
    pendant(k,f,s*1.071,.396,e,.591);
  }
  k.panel('wood',f,[0,3.322,2.137],[5.963,.541,.192]);
  k.panel('wood',f,[0,3.355,-1.837],[4.583,.477,.208]);
  k.sign(f,rightToLeft(inscriptions.yuLook),[0,3.291,-1.694],1.41,.491,'ebony','cedar');
  studyFurniture(k,offset(f,0,.157,-1.744),false);
  roof(k,f,6.961,5.534,e,1.579,{style:'xie',kick:.669,detail:1});
}

function passages(k:YuKit,f:YFrame) {
  // 洞天福地 and 别有天. Floor heights allow entering from either end.
  for(const [x,z,w] of [[15.114,-28.448,8.126],[23.397,-14.035,10.006]]) {
    const g=offset(f,x,0,z,halfPi), east=x>20;
    k.panel('paving',g,[0,.077,0],[w,.154,3.029]);
    k.panel('wood',g,[0,3.071,0],[w,.287,2.865]);
    const back=(a:number,b:number)=>k.panel('plaster',g,[(a+b)/2,1.555,-1.398],[b-a,3.076,.226]);
    if(east) back(-w/2,w/2);
    else { back(-w/2,1.138); back(3.148,w/2); }
    for(let i=-2;i<=2;i++){
      const u=i*(w-.138)/4;
      k.post('wood',g(u,.146,1.375),.09,3.02,7);
      // Leave the transverse turn of path 428196116 clear of roof posts.
      if(east || i!==1) k.panel('wood',g,[u,1.592,-1.278],[.132,2.951,.111]);
      if(i%2) pendant(k,g,u,-.146,3.026,.117);
      if(i<2) {
        const a=u+.092,b=u+(w-.138)/4-.092;
        if(i!==-1) k.rail(g,[a,1.346],[b,1.346],.156,.917,'wood','beauty');
        if(east) {
          k.panel('ebony',g,[(a+b)/2,1.619,-1.247],[1.326,2.093,.084]);
          k.panel('tileEdge',g,[(a+b)/2,1.619,-1.194],[1.203,1.948,.039]);
        }
      }
    }
    if(east) {
      k.sign(g,rightToLeft(inscriptions.yuHeaven),[0,2.866,-1.144],1.671,.416,'black','stone');
      vaseDoor(k,offset(g,-w/2,0,0,-halfPi),2.918,3.061);
    }
    roof(k,g,w+.517,3.802,3.216,1.076,{style:'round',kick:.104,detail:0});
  }
}

function twoTowers(k:YuKit,f:YFrame){
  // 观涛楼 at the head of the western gallery, 延清楼 behind the east wing.
  for (const tall of [true,false]) {
    const g=tall?offset(f,-8.41,0,-16.955,-halfPi):offset(f,11.69,0,-7.184,Math.PI);
    const w=tall?11.124:7.532, d=tall?3.007:2.899;
    const n=tall?4:3;
    k.panel('granite',g,[0,.082,0],[w,.164,d]);
    for(let level=0;level<(tall?3:2);level++) {
      const y=level*2.861, upper=level>0, h=2.869;
      const span=tall&&level===2 ? w*.532 : w;
      const center=tall&&level===2 ? -2.475 : 0;
      const a=offset(g,center,y,0);
      k.panel('plaster',a,[0,1.445,-d/2],[span,h,.177]);
      k.panel('wood',a,[0,2.748,0],[span+.052,.236,d+.057]);
      for(const s of sides) {
        const end=offset(a,s*(span/2-.072),0,0,-s*halfPi);
        k.panel('wood',end,[0,.551,0],[d,1.072,.141]);
        k.lattice(end,[0,1.781,0],d-.176,1.697,'grid','wood','glass');
      }
      const bays=span<w ? 2 : n;
      for(let i=0;i<bays;i++){
        const u=(i-(bays-1)/2)*span/bays;
        if(!upper && i===1){
          for(const s of sides){
            const x=u+s*(span/bays/2-.26);
            k.panel('wood',a,[x,1.398,1.099],[.479,2.543,.173]);
            k.lattice(a,[x,1.914,1.228],.369,.905,'bar','ebony','glass');
          }
          k.panel('wood',a,[u,2.519,1.106],[span/bays,.269,.179]);
        } else {
          k.panel('wood',a,[u,.638,1.099],[span/bays,1.286,.187]);
          k.lattice(a,[u,1.874,1.112],span/bays-.071,1.591,'grid','wood',i%2?'glass':'paper');
        }
        k.post('wood',a(u-span/bays/2,0,1.377),.099,h,7);
        if(!upper) pendant(k,a,u,1.369,h,.23);
      }
      k.post('wood',a(span/2,0,1.377),.101,h,7);
      if(upper) {
        k.panel('ebony',a,[0,.092,1.356],[span,.208,.812]);
        fret(k,a,0,.294,1.676,span-.173,.632);
      }
      if(tall && level===1) {
        roof(k,offset(a,2.98,0,0),5.751,3.865,h,.889,{style:'gable',kick:.119,detail:0});
      }
      if(level===(tall?2:1)){
        roof(k,a,span+1.171,d+1.315,h,1.503,{style:'xie',kick:.663,detail:tall?1:0});
      }
    }
  }
}

export function inner(k:YuKit): void {
  // The footprints turn 11.46 degrees west of north. The origin is p65.
  // Local x increases from 观涛楼 to 别有天; the stage faces negative z.
  const f=frame(-1035.75,2813.15,-.2);
  const wall=(a:P,b:P,h=3.345)=>{
    const p=f(a[0],0,a[1]),q=f(b[0],0,b[1]);
    k.wall([p[0],p[2]],[q[0],q[2]],0,h);
  };
  wall([-7.063,-38.491],[-2.226,-38.491]);
  wall([.165,-38.491],[13.677,-38.491]);
  wall([16.401,-38.491],[26.443,-38.491]);
  vaseDoor(k,offset(f,15.039,0,-38.491,Math.PI),2.736,3.373);
  innerGate(k,offset(f,-1.034,0,-38.491,Math.PI));
  jingguan(k,offset(f,-.809,0,-30.319));
  keyiguan(k,offset(f,17.052,0,-20.659));
  passages(k,f);
  twoTowers(k,f);
  rockCourt(k,f);
  theatreCourt(k,f);
  // The enclosed north-east corner carries bamboo and broken limestone.
  tree(k,f(20.84,.022,-32.337),8.304,6.52,'camphor',8103);
  tree(k,f(24.823,.024,-28.837),4.919,2.232,'bamboo',8104);
  for(let i=0;i<8;i++) {
    rock(k,f(19.251+.764*i,.305,-31.965+.814*Math.cos(i*1.82)),[.792,.447,.675],8511+i,0);
  }
}
