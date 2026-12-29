import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { rock, shrub, tree } from './space-shanghai-yu-flora';

const pi = Math.PI;
const both = [-1, 1];

// Modelled sections in the wall's elevation. The last two entries are radii
// across the stroke and through the wall. The ends are solid even on a free tip.
type Cut = [number, number, number, number, number];
// Cubic interpolation keeps the tangents continuous on bent wire, brow and
// horns. The radii stay linear so a very fine tip cannot invert on a bend.
function swept(path:Cut[],steps:number):Cut[] {
  const result:Cut[]=[];
  for(let i=1;i<path.length;i++){
    const a=path[Math.max(0,i-2)],b=path[i-1],c=path[i],d=path[Math.min(i+1,path.length-1)];
    for(let j=0;j<steps;j++){
      const t=j/steps;
      const p=(n:number)=>b[n]+(c[n]-b[n])*t*t*(3-2*t)
        +.5*t*(1-t)*((1-t)*(c[n]-a[n])-t*(d[n]-b[n]));
      result.push([p(0),p(1),p(2),b[3]+t*(c[3]-b[3]),b[4]+t*(c[4]-b[4])]);
    }
  }
  result.push(path[path.length-1]);
  return result;
}

function carve(k: YuKit, f: YFrame, m: Finish, path: Cut[], n = 6) {
  let previous: V[] = [];
  for (let j = 0; j < path.length; j++) {
    const [x,y,z,r,d] = path[j], a = path[Math.max(j-1,0)], b = path[Math.min(j+1,path.length-1)];
    const t = Math.atan2(b[1]-a[1], b[0]-a[0]);
    const ring = Array.from({ length: n }, (_,i) => {
      const p = 2*pi*i/n, u = r*Math.cos(p);
      return f(x-u*Math.sin(t), y+u*Math.cos(t), z+d*Math.sin(p));
    });
    for (let i = 0; i < n; i++) {
      const l = (i+1)%n;
      if (j) k.quad(m,previous[i],previous[l],ring[l],ring[i]);
      if (i && l && !j) k.tri(m,ring[0],ring[l],ring[i]);
      if (i && l && j === path.length-1) k.tri(m,ring[0],ring[i],ring[l]);
    }
    previous = ring;
  }
}

// The two views of the clay head show open sky between the jaws. Its teeth,
// cheek fins and the little toad below the chin are visible from both lanes.
function dragon(k: YuKit, wall: YFrame, x0: number, y0: number, scale: number, dir: number, main: boolean) {
  const f: YFrame = (x,y,z) => wall(x0+x*scale*dir,y0+y*scale,z*scale);
  const bead = (m:Finish,x:number,y:number,z:number,r:number,d=r) =>
    k.ball(m,f(x,y,z),[d*scale,r*scale,r*scale],main?8:6,4);
  const stroke = (m:Finish,p:Cut[],n=main?7:5) => carve(k,f,m,main?swept(p,2):p,n);
  const line = (m:Finish,p:V[],w:number) => k.line(m,p.map(v=>f(...v)),w*scale);
  stroke('tile',[[.06,1.92,0,.26,.23],[.44,1.57,0,.64,.31],[1.2,1.19,0,.68,.28],[1.83,.81,0,.51,.24],[2.54,.44,0,.19,.2]]);
  stroke('tile',[[-.98,2.35,0,.06,.13],[-.84,2.43,0,.15,.25],[-.51,2.32,0,.13,.26],
    [-.03,2.08,0,.22,.32],[.31,2.07,0,.32,.3],[.62,2.07,0,.19,.25]],10);
  stroke('tile',[[-.326,2.231,0,.073,.193],[-.142,2.289,0,.169,.288],[.122,2.28,0,.204,.321],
    [.403,2.189,0,.182,.29],[.682,2.047,0,.123,.215]],9);
  stroke('tile',[[-.99,1.72,0,.06,.16],[-.83,1.74,0,.13,.23],[-.41,1.73,0,.12,.28],
    [.07,1.72,0,.16,.28],[.38,1.8,0,.21,.34],[.48,2.04,0,.12,.29]],9);
  // A dark arch behind the corner of the mouth, leaving the front clear.
  stroke('black',[[-.19,1.81,0,.092,.23],[-.11,1.91,0,.14,.27],[.03,2,0,.16,.28]]);
  bead('tileEdge',-.77,2.49,0,.12,.21);
  for (const s of both) {
    const side: YFrame = (x,y,z) => f(x,y,z*s);
    const relief = (m:Finish,p:Cut[],n=main?6:4) => carve(k,side,m,p,n);
    const curl = (m:Finish,p:Cut[],resolution=2) => relief(m,swept(p,main?resolution:1));
    bead('black',-.78,2.545,s*.155,.061,.1);
    bead('black',-.033,2.34,s*.237,.174);
    bead('marble',-.063,2.357,s*.355,.094);
    bead('black',-.098,2.346,s*.43,.021);
    // Rolled brow, forked swept-back horn and top lip.
    curl('tileEdge',[[-.245,2.33,.226,.025,.038],[-.16,2.489,.252,.049,.062],[.006,2.521,.288,.077,.076],
      [.253,2.448,.286,.123,.087],[.556,2.471,.338,.093,.061],[.876,2.516,.354,.057,.051],
      [1.234,2.618,.415,.039,.042],[1.582,2.781,.483,.009,.01]],3);
    curl('tile',[[.214,2.366,.281,.121,.089],[.553,2.391,.331,.091,.076],
      [.781,2.515,.377,.063,.053],[.874,2.682,.434,.008,.012]]);
    curl('tileLight',[[.844,2.493,.351,.05,.052],[1.098,2.566,.405,.047,.05],[1.16,2.694,.426,.009,.01]]);
    curl('tile',[[-.201,2.316,.29,.041,.036],[-.128,2.173,.314,.047,.046],[.119,2.177,.304,.061,.04],
      [.276,2.291,.261,.035,.054],[.558,2.229,.292,.017,.016]]);
    curl('tileEdge',[[-.97,2.33,.14,.04,.039],[-.83,2.37,.24,.046,.05],[-.42,2.21,.259,.05,.044],
      [-.075,2.03,.28,.045,.05],[.125,1.97,.31,.058,.042]]);
    curl('tileEdge',[[-.95,1.746,.174,.037,.034],[-.745,1.808,.23,.048,.052],[-.314,1.768,.259,.047,.05],[.094,1.744,.287,.033,.032]]);
    curl('tile',[[-.947,2.452,.021,.066,.104],[-.828,2.567,.092,.078,.084],[-.665,2.506,.14,.054,.064],
      [-.57,2.4,.163,.02,.025]]);
    // Long wire whiskers rise clear of the teeth.
    curl('tile',[[-.87,2.443,.104,.025,.025],[-1.107,2.566+s*.132,.116,.024,.023],
      [-1.404,2.601+s*.238,.127,.021,.02],[-1.866,2.434+s*.39,.152,.018,.018],
      [-2.361,2.193+s*.437,.203,.014,.016],[-2.65,2.046+s*.506,.237,.012,.013],
      [-2.813,2.069+s*.494,.268,.007,.008]],4);
    for (let i = 0; i < 8; i++) {
      const x = -.875 + .096*i;
      const y = 2.317-(x+.875)*.464, fang = i===0 || i===7;
      for (const q of both) {
        const h = q===1 ? y : 1.815-.025*(x+.875);
        const deep = fang && (q===1 || !i);
        relief('plaster',[[x,h+q*.018,.183,.055,.06],[x+.008,h-q*.045,.19,.047,.053],
          [x+.023,h-q*(deep?.146:.077),.191,deep?.004:.043,deep?.009:.04]],main?6:4);
      }
    }
    curl('tileEdge',[[.018,2.07,.285,.036,.054],[.237,1.95,.31,.045,.051],[.3,1.78,.31,.04,.04],
      [.17,1.64,.32,.054,.04],[-.18,1.61,.27,.019,.035]]);
    // Individually pointed strands radiate from the jaw hinge, not a flat fan.
    for (let i=0;i<8;i++) {
      const a = .338-i*.181, u = Math.cos(a), v = Math.sin(a), len = .926+.224*Math.sin(i*.653)+.118*Math.cos(i*3);
      const tip = .23+len*u;
      curl(i%3===2?'tileEdge':'tile',[[.22+.1*u,1.87+.15*v,.235,.05,.079],
        [.22+.42*u,1.83+.4*v,.295,.124,.075],[.22+.638*len*u,1.806+.595*len*v,.32,.088,.061],
        [tip,1.905+len*v+.03*Math.sin(i*2),.315,.013,.014]]);
      if(main) line('tileLight',[[.25+.33*u,1.844+.33*v,.365*s],[.22+.638*len*u,1.822+.595*len*v,.379*s],
        [tip,1.905+len*v+.03*Math.sin(i*2),.321*s]],.016);
    }
    for (let i=0;i<5;i++) {
      const x=-.88+.185*i, bend=.048*i;
      curl('tile',[[x,1.665,.14,.091,.068],[x+bend*.2-.064,1.491,.18,.079,.062],
        [x-.074+bend*.774,1.251+i*.04,.204,.041,.029],[x-.043+bend,1.124+i*.063,.177,.009,.014]]);
    }
  }

  // Overlapping cloud bosses cover the transition into the tiled spine.
  // The relief is shallower than the eye and stands proud of the plaster.
  for(const s of both) {
    const g:YFrame=(x,y,z)=>f(x,y,z*s);
    // Broad lobes alternate with small return scrolls and an S-shaped tail.
    // Their individual depths keep the upper row over the sloping shoulder.
    const clouds:V[]=[
      [-.178,.167,.191],[.194,.14,.234],[.541,.157,.141],[.925,.211,.227],
      [1.303,.159,.163],[1.678,.183,.227],[2.035,.148,.173],[2.225,.339,.143],
      [-.181,.45,.137],[.064,.521,.196],[.424,.426,.187],[.718,.576,.194],
      [1.181,.517,.153],[1.475,.612,.212],[1.818,.489,.166],[2.04,.642,.153],
      [-.076,.807,.191],[.242,.74,.151],[.53,.881,.196],[.84,1.012,.137],
      [1.143,.929,.244],[1.579,.971,.224],[1.881,.809,.131],[1.418,1.272,.145],
    ];
    for(const [i,[x,y,r]] of clouds.entries()) {
      if(!main && i>13) break;
      const z=.156+.021*Math.cos(i*4.72)+Math.min(.109,.103*y);
      carve(k,g,'tile',[[x-r,y-.021,z,.099,.075],[x-r*.2,y,z+.018,r,.117],
        [x+r*.57,y+.02,z+.013,.749*r,.103],[x+r,y+.023,z,.075,.054]],7);
      if (main) {
        const p:V[]=[], start=i*.73, sign=i%3===1?-1:1;
        for (let j=-2;j<=14;j++) {
          const a=sign*(j<0?-.264*j:9.86*j/14)+start;
          const t=r*(1-j/17);
          p.push(g(x+t*Math.cos(a)+(j<0?.046*j:0),y+t*.814*Math.sin(a),z+.093+j*.0034));
        }
        k.line('tileEdge',p,(.019+.069*r)*scale);
        k.ball('tileEdge',g(x,y,z+.136),[.038,r*.26,.046],6,3);
      }
    }
    if (main) {
      carve(k,g,'tileEdge',swept([[1.404,.124,.247,.054,.091],[1.35,.38,.351,.081,.091],[1.19,.527,.39,.079,.082],
        [1.138,.734,.458,.119,.091],[.957,.824,.445,.118,.112],[.851,.81,.41,.053,.071]],2));
      for (let j=0;j<3;j++) {
        const h=.647+j*.153;
        carve(k,g,'tileEdge',swept([[.967,.795,.46,.084,.058],[.781,h,.504,.071,.065],[.716,h-.053,.522,.038,.036]],2),6);
        carve(k,g,'stone',[[.724,h-.051,.518,.037,.031],[.689,h-.109,.475,.006,.009]],5);
      }
    }
  }
  if (main) {
    stroke('tile',[[-.95,.88,0,.051,.07],[-.746,.948,0,.168,.152],[-.565,.805,0,.206,.18],[-.33,.72,0,.069,.11]]);
    for(const s of both) {
      bead('tileEdge',-.781,1.047,.079*s,.071);
      bead('black',-.811,1.069,.105*s,.042);
      line('tileEdge',[[-.68,.902,.15*s],[-.8,.71,.184*s],[-.89,.67,.18*s]],.057);
      line('tileEdge',[[-.56,.817,.14*s],[-.529,.682,.15*s],[-.395,.672,.146*s]],.084);
    }
  }
}

// Shared section for the crest, rounded over the top of the wall. The scallops
// are staggered independent of the wave pitch, as on rows of overlapping tiles.
function spine(k:YuKit,f:YFrame,length:number,cycles:number,base:number,amp:number,large:boolean) {
  const n=cycles*16, pitch=length/n;
  const top=(x:number)=>{
    const t=x/length;
    return base+amp*(1-.186*t)*Math.cos(2*pi*cycles*t+.358*Math.sin(2*pi*t))+.09*Math.sin(t*9.15);
  };
  const p=(i:number,h:number,z:number)=>f(i*pitch,top(i*pitch)+h,z);
  const bands:[number,number,Finish][]=[
    [-.47,-.16,'tile'],[0,-.2,'tile'],[.11,-.157,'tileEdge'],[.167,0,'tileEdge'],
    [.11,.157,'tile'],[0,.2,'tile'],[-.47,.16,'tile'],
  ];
  for(let i=0;i<n;i++) {
    for(const s of both) {
      k.quad('plaster',f(i*pitch,0,.153*s),p(i,-.405,.153*s),p(i+1,-.405,.153*s),f((i+1)*pitch,0,.153*s));
      for(let j=0;j<3;j++) {
        if(i===n-1 && j%2) continue;
        const x=i+.5*(j%2), y=-.13-j*.133;
        const a=p(x,y+.108,s*.204), b=p(x+.208,y+.041,s*.221);
        const c=p(x+.533,y+.008,s*.226), d=p(x+.831,y+.043,s*.217), e=p(x+1,y+.108,s*.204);
        k.quad('tile',a,b,c,e);
        k.tri('tile',c,d,e);
        const low=(u:number,h:number)=>p(x+u,y+h-.017,s*.187);
        k.quad('tileEdge',a,b,low(.208,.041),low(0,.108));
        k.quad('tileEdge',b,c,low(.533,.008),low(.208,.041));
        k.quad('tileEdge',c,d,low(.831,.043),low(.533,.008));
        k.quad('tileEdge',d,e,low(1,.108),low(.831,.043));
      }
      if(i%16===0 && i) {
        const x=i*pitch, y=top(x)-.246;
        k.ball('marble',f(x,y,s*.227),[.04,.155,.149],7,4);
        if(large) {
          for(let j=0;j<5;j++){
            const t=2*pi*j/5;
            k.beam('granite',f(x,y,s*.269),f(x+.109*Math.cos(t),y+.103*Math.sin(t),s*.254),.022);
          }
        }
      }
    }
    for(let j=1;j<bands.length;j++) {
      const [a,u,m]=bands[j-1],[b,v]=bands[j];
      k.quad(m,p(i,a,u),p(i,b,v),p(i+1,b,v),p(i+1,a,u));
    }
    for (const s of both) {
      k.beam('tileLight',p(i,.148,.041*s),p(i,.073,.188*s),.056,5);
      k.beam('tileEdge',p(i,.08,.177*s),p(i,-.02,.209*s),.081,6);
    }
  }
  for(const j of [0,n]){
    k.quad('plaster',f(j*pitch,0,-.154),p(j,-.452,-.154),p(j,-.452,.154),f(j*pitch,0,.154));
    for(let i=1;i<bands.length;i++){
      const [a,u]=bands[i-1], [b,v]=bands[i];
      k.tri('tile',p(j,-.448,0),p(j,a,u),p(j,b,v));
    }
  }
  k.panel('granite',f,[length/2,.12,0],[length,.24,.366]);
}

function lion(k:YuKit,f:YFrame,x:number,z:number,s:number) {
  const stone=(y:number,h:number,w:number,m:Finish)=>k.panel(m,f,[x,y,z],[w,h,w]);
  stone(.075,.15,.58,'granite');
  stone(.278,.27,.46,'stone');
  stone(.462,.102,.54,'granite');
  const lump=(u:number,y:number,d:number,w:number,h:number,m:Finish='stone') =>
    k.ball(m,f(x+u,y,z+d),[w,h,w],7,4);
  lump(0,.736,-.024,.182,.26);
  lump(0,.971,.067,.199,.19,'granite');
  lump(0,.94,.2,.132,.093);
  lump(-s*.14,.62,.17,.091,.095,'granite');
  for(const t of both){
    lump(t*.125,.686,.138,.071,.139);
    lump(t*.068,1.012,.217,.044,.033,'black');
    lump(t*.136,1.087,.124,.066,.067);
  }
}

// The narrow lane runs between the west gable of Dianchun Hall and this
// double-sided wall. The footpath crosses the return through a circular door.
function walls(k:YuKit) {
  const w=frame(-1065.08,2658.17,-1.731);
  const neck=offset(w,0,2.84,0);
  k.panel('plaster',w,[.98,1.5,0],[2.72,3,.306]);
  k.panel('granite',w,[.98,.12,0],[2.72,.24,.36]);
  spine(k,offset(w,2.34,0,0),9.13,4,3.58,.444,true);
  // Deep cloud relief rises from the plain wall to the back of the head.
  const profile:P[]=[[-.38,1.36],[.26,1.94],[.82,1.97],[1.38,1.781],[1.841,1.498],[2.345,1.229]];
  for(let i=1;i<profile.length;i++) {
    const [x,y]=profile[i-1], [u,v]=profile[i];
    for(const s of both) k.quad('tile',neck(x,.073,.174*s),neck(u,.073,.174*s),neck(u,v,.174*s),neck(x,y,.174*s));
    k.quad('tileEdge',neck(x,y,-.176),neck(x,y,.176),neck(u,v,.176),neck(u,v,-.176));
    for(const t of [.2,.7]) k.beam('tileLight',neck(x+(u-x)*t,y+(v-y)*t,-.206),neck(x+(u-x)*t,y+(v-y)*t,.206),.096,6);
  }
  k.quad('tile',neck(-.38,.073,-.174),neck(-.38,.073,.174),neck(-.38,1.36,.174),neck(-.38,1.36,-.174));
  dragon(k,w,0,2.84,.972,1,true);

  const gate=offset(w,-2.015,0,0);
  const arc=(a:number,z:number,r=1.32)=>gate(r*Math.cos(a),1.072+r*Math.sin(a),z);
  const start=-Math.asin(1.072/1.32);
  for(let i=0;i<30;i++) {
    const a=start+(pi-2*start)*i/30, b=start+(pi-2*start)*(i+1)/30;
    const outer=(t:number,z:number)=>gate(t<0?1.651:t>pi?-1.651:1.651*Math.cos(t),t<0||t>pi?1.072+1.072*Math.sin(t)/Math.sin(-start):3.195,z);
    for(const s of both) {
      const z=s*.155;
      k.quad('plaster',arc(a,z),outer(a,z),outer(b,z),arc(b,z));
      k.beam('granite',arc(a,s*.17,1.37),arc(b,s*.17,1.37),.12,6);
    }
    k.quad('stone',arc(a,-.155),arc(a,.155),arc(b,.155),arc(b,-.155));
    if (a<0 || b>pi) k.quad('plaster',outer(a,-.155),outer(a,.155),outer(b,.155),outer(b,-.155));
  }
  k.panel('tile',gate,[0,3.185,0],[3.342,.145,.49]);
  k.panel('tileEdge',gate,[0,3.291,0],[3.284,.112,.31]);
  for(let i=0;i<19;i++) k.beam('tileEdge',gate((i-9)*.174,3.28,-.26),gate((i-9)*.174,3.28,.26),.12,7);
  // Rockery and espalier-like podocarpus leave the through way clear.
  for(const x of [.2,2.53]){
    rock(k,w(x,.185,.393),[.352,.288,.491],231+x,0);
    clippedPine(k,offset(w,x,0,.472),x>1?2.748:2.163,false);
  }
  tree(k,[-1069.142,0,2654.219],9.914,6.627,'camphor',515);
  tree(k,[-1069.694,0,2649.456],6.872,3.385,'bamboo',524);
  shrub(k,w(3.459,0,.533),.621,1.12,974);

  const pair=frame(-1059.21,2687.85,-1.8);
  k.panel('plaster',pair,[0,2.83,0],[2.5,.942,.366]);
  k.panel('tile',pair,[0,3.32,0],[2.64,.145,.56]);
  k.panel('tileEdge',pair,[0,3.436,0],[2.48,.142,.33]);
  for(let i=-7;i<=7;i++) k.beam('tileEdge',pair(i*.166,3.364,-.311),pair(i*.166,3.364,.311),.108,6);
  for(const s of both){
    k.panel('plaster',pair,[1.527*s,1.648,0],[1.073,3.296,.358]);
    k.panel('granite',pair,[1.07*s,1.18,0],[.118,2.358,.386]);
    k.panel('black',pair,[0,2.86,.189*s],[1.26,.271,.038]);
    k.panel('tile',pair,[1.771*s,3.548,0],[.621,.59,.336]);
    const part:YFrame=(x,y,z)=>pair((2.056+x)*s,y,z);
    spine(k,part,3.33,1,3.45,.375,false);
    dragon(k,pair,1.416*s,2.873,.563,s,false);
    lion(k,pair,s*1.62,.497,s);
  }
  k.panel('tile',pair,[0,3.562,0],[.769,.145,.342]);
  k.ball('tile',pair(0,3.915,0),[.204,.203,.192],10,6);
  for (let i=0;i<9;i++){
    const a=pi*(i/8-.5),u=Math.sin(a),v=Math.cos(a);
    carve(k,pair,'tileEdge',[[.16*u,3.915+.16*v,0,.054,.055],[.301*u,3.915+.301*v,.011,.046,.038],
      [.463*u+.024,3.937+.485*v,0,.008,.009]],5);
  }
}


function clippedPine(k:YuKit,f:YFrame,h:number,pot:boolean) {
  if(pot) {
    k.post('tile',f(0,0,0),.325,.354,9,.398);
    k.post('granite',f(0,.342,0),.425,.049,9);
    k.post('moss',f(0,.38,0),.37,.024,9);
  }
  const wood:Finish='bark';
  const root=pot?.4:0;
  const g:YFrame=(x,y,z)=>f(x,root+(h-root)*y,z);
  carve(k,g,wood,swept([[0,0,0,.083,.101],[.116,.175,.034,.091,.061],[-.094,.39,.05,.065,.061],
    [.02,.63,0,.038,.054],[-.074,.92,.016,.033,.035],[.03,1,0,.015,.022]],3));
  for(let i=0;i<5;i++) {
    const s=i%2===0?1:-1, u=i===4?.01:s*(.363-.052*i),y=.442+.127*i+.027*Math.sin(3.71*i);
    const z=.083*Math.cos(i*7.7);
    k.line(wood,[g(-.02,y-.116,0),g(u*.68,y-.103,z),g(u,y,z)],.048,5);
    shrub(k,g(u,y-.042,z),pot?.266:.417,(pot?.739:1.016)-.041*i,132+h*23.2+i);
  }
}

function base(k:YuKit,f:YFrame,w:number,d:number,h:number) {
  k.panel('granite',f,[0,(h-.12)/2,0],[w-.098,h-.12,d-.098]);
  k.panel('stone',f,[0,h-.064,0],[w,.128,d]);
}

function steps(k:YuKit,f:YFrame,x:number,z:number,w:number,h:number) {
  const n=Math.ceil(h/.16);
  for(let i=1;i<n;i++){
    const y=h*(1-i/n);
    k.panel('stone',f,[x,y/2,z+(i-.5)*.328],[w,y,.328]);
  }
}

function column(k:YuKit,f:YFrame,x:number,z:number,bottom:number,top:number,r:number,m:Finish) {
  k.post('granite',f(x,bottom,z),r*1.37,.149,8,r*1.24);
  k.post(m,f(x,bottom+.14,z),r,top-bottom-.14,9);
}

// Stepped fret returns. Each run joins the beam above and the two end posts.
function fret(k:YuKit,f:YFrame,x:number,y:number,z:number,w:number,h:number,m:Finish) {
  const a=x-w/2,b=x+w/2,n=Math.max(2,Math.round(w/.387)),d=w/n;
  k.panel(m,f,[x,y-h/2,z],[w,.051,.072]);
  for(let i=0;i<n;i++){
    const u=a+i*d;
    k.line(m,[f(u,y,z),f(u,y-h*.718,z),f(u+.71*d,y-h*.718,z),
      f(u+.71*d,y-.28*h,z),f(u+.33*d,y-.28*h,z),f(u+.33*d,y,z)],.034);
  }
  for(const s of both){
    const u=s>0?a:b;
    k.line(m,[f(u,y-1.43*h,z),f(u+s*d*.56,y-1.43*h,z),f(u+s*d*.56,y-h,z),
      f(u+s*1.24*d,y-h,z),f(u+s*1.24*d,y-.51*h,z)],.051);
  }
}

function palaceLamp(k:YuKit,f:YFrame,x:number,y:number,z:number,ceiling:number) {
  const at=(t:number,h:number)=>f(x+.219*Math.cos(t*pi/3),y+h,z+.219*Math.sin(t*pi/3));
  k.beam('ebony',f(x,y+.43,z),f(x,ceiling,z),.046);
  k.post('paper',f(x,y-.29,z),.215,.58,6);
  for(const s of both) k.post('ebony',f(x,y+s*.318-.051,z),.27,.103,6,s>0?.17:.25);
  for(let i=0;i<6;i++){
    k.beam('ebony',at(i,-.31),at(i,.31),.033);
    k.beam('gold',at(i,-.344),at(i,-.468),.018);
    k.beam('red',at(i,-.468),at(i,-.752),.039,5);
    k.beam('ebony',at(i,.339),f(x,y+.49,z),.031);
  }
}

// Scroll, carved console and pendant lanterns on the recess behind the entry.
// The inscription is read right to left, as it is in both surviving halls.
function shrineBay(k:YuKit,f:YFrame,hexu:boolean) {
  k.panel('lime',f,[0,2.16,0],[4.16,4.32,.128]);
  for(const s of both){
    k.panel('ebony',f,[s*2.045,2.15,.061],[.159,4.325,.185]);
    k.panel('ebony',f,[s*.946,1.855,.083],[.248,1.946,.057]);
    k.panel('plaster',f,[s*.946,1.855,.116],[.201,1.878,.013]);
  }
  k.panel('ebony',f,[0,3.419,.165],[4.24,.582,.224]);
  k.sign(f,hexu?'堂煦和':rightToLeft(inscriptions.yuSpring),[0,3.446,.312],2.34,.697,'black',hexu?'plaster':'gold');
  k.panel('ebony',f,[0,1.94,.093],[1.302,2.101,.067]);
  k.panel('marble',f,[0,1.94,.134],[1.21,2.031,.02]);
  // Ink landscape in relief, with just the dominant mound and foliage masses.
  for(let i=0;i<4;i++){
    const x=-.366+i*.214, y=1.88+.46*Math.sin(i*4.6);
    k.line('granite',[f(x-.156,1.186,.149),f(x+.091,y-.127,.15),f(x-.044,y+.151,.15)],.029);
    for(let j=0;j<3;j++) k.ball(j===2?'moss':'rockDark',f(x+.068*(j-1),y+.193+j*.081,.15),[.16,.117,.021],6,3);
  }
  k.panel('ebony',f,[0,.952,.401],[3.54,.116,.466]);
  for(const s of both){
    k.panel('ebony',f,[1.52*s,.463,.39],[.126,.926,.36]);
    k.post('blue',f(1.289*s,1.011,.414),.06,.19,8,.126);
    k.post('marble',f(1.289*s,1.201,.414),.127,.194,8,.072);
    k.post('blue',f(1.289*s,1.395,.414),.074,.046,8,.093);
    for(const z of [1.578,3.829]) palaceLamp(k,f,1.467*s,3.269,z,4.425);
  }
}

function dianchun(k:YuKit) {
  // p50, way 428179914. The projecting water room is a separate bay.
  const f=frame(-1050.55,2659.35,-.145);
  const bays=[-8.87,-5.74,-2.396,1.807,5.26,8.87];
  base(k,f,18.886,10.211,.45);
  steps(k,f,-.295,5.105,3.57,.45);
  for(const s of both){
    lion(k,f,-.295+s*2.041,5.437,s);
    clippedPine(k,offset(f,-.295+s*3.344,0,5.606),2.203+s*.117,true);
    for(const z of [4.565,-4.565]) {
      const g=offset(f,s*8.84,0,z>0?3.772:-3.772,-s*pi/2);
      k.panel('plaster',g,[0,1.085,0],[1.503,1.27,.158]);
      k.panel('plaster',g,[0,4.05,0],[1.503,1.321,.158]);
      k.lattice(g,[0,2.556,0],1.469,1.685,'ice','ebony',null);
    }
    const side=offset(f,s*7.207,0,0,-s*pi/2);
    k.panel('wood',side,[0,.862,0],[6.172,.827,.135]);
    k.lattice(side,[0,2.66,0],6.174,2.806,'grid','ebony','paper');
    k.panel('ebony',side,[0,4.316,0],[6.173,.662,.169]);
    k.panel('ebony',f,[s*8.86,4.394,0],[.223,.586,9.497]);
    steps(k,offset(f,9.443*s,0,0,-s*pi/2),0,0,2.182,.45);
    for (const z of [-3.086,0,3.086]) column(k,f,8.866*s,z,.45,4.731,.137,'wood');
    // The outermost bays close against the inner posts, leaving a side aisle.
    for(const v of both){
      k.panel('plaster',f,[s*8.052,2.539,v*3.087],[1.777,4.178,.153]);
      column(k,f,s*7.207,3.087*v,.45,4.739,.137,'wood');
    }
  }

  for(const s of both){
    const z=4.542*s;
    k.panel('ebony',f,[0,4.421,z],[18.502,.549,.25]);
    k.panel('wood',f,[0,4.075,z],[18.496,.184,.29]);
    k.panel('ebony',f,[0,4.353,s*3.036],[15.083,.733,.246]);
    for(const x of bays) {
      column(k,f,x,z,.45,4.682,.137,'wood');
      k.panel('ebony',f,[x,4.292,z+s*.236],[.218,.143,.637]);
      k.panel('wood',f,[x,4.418,z+s*.293],[.546,.134,.612]);
      k.panel('ebony',f,[x,4.532,z+s*.3],[.835,.114,.815]);
      if(Math.abs(x)<7) column(k,f,x,s*3.065,.45,4.724,.137,'ebony');
    }
    for(let i=0;i<5;i++){
      const l=bays[i],r=bays[i+1],x=(l+r)/2;
      const left=Math.max(l,-7.21),right=Math.min(r,7.21);
      fret(k,f,x,3.99,z,r-l,.363,'wood');
      if(i!==2){
        k.lattice(f,[x,.961,z],r-l-.129,1.042,'grid','wood',null);
        k.panel('wood',f,[(left+right)/2,.963,s*3.068],[right-left,1.026,.12]);
        k.lattice(f,[(left+right)/2,2.746,s*3.068],right-left,2.577,'diamond','ebony',null);
      }
    }
  }
  for(const x of bays.slice(1,-1)){
    k.panel('ebony',f,[x,4.481,0],[.242,.392,9.586]);
    k.panel('gold',f,[x+.118,4.433,0],[.023,.037,6.19]);
  }
  shrineBay(k,offset(f,-.295,.45,-1.765),false);
  // Low glass case set just inside the opening, clear of the outer corridor.
  k.panel('ebony',f,[-.295,.768,1.626],[2.31,.636,.672]);
  k.panel('glass',f,[-.295,1.168,1.626],[2.339,.17,.713]);
  for(const s of both) k.panel('wood',f,[-.295,1.269,1.626+s*.347],[2.395,.054,.057]);
  roof(k,f,20.13,11.57,4.77,2.66,{style:'xie',kick:1.095,wood:'ebony',detail:2});
  // Two pairs of parallel ribs run up the shallow front and rear slopes.
  for(const s of both) for(const t of both) for(const x of [3.598,7.126]) {
    const p:V[]=[];
    for(const u of [0,.08,.21,.4,.62,.82,1]) {
      const y=4.808+2.376*u*(.43+.57*u)+(x<4?.019:.18)*(1-u)**4;
      p.push(f(x*s,y,(5.777*(1-u)-.153*(1-u)**6)*t));
    }
    k.line('tileEdge',p,.166,6);
    k.line('tileLight',[p[0],f(s*x,(x<4?5.02:5.164),t*5.783),f(s*x,(x<4?5.19:5.334),t*5.822)],.094,5);
  }

  const bay=offset(f,.515,0,-6.612,pi);
  for (const s of both) {
    k.panel('granite',bay,[s*1.056,.017,1.355],[.197,1.03,.197]);
    k.panel('wine',bay,[s*1.183,.931,-.419],[.152,.981,3.954]);
    const side=offset(bay,s*1.186,0,-.419,-s*pi/2);
    k.lattice(side,[0,2.524,0],3.911,2.287,'grid','wine','paper');
    k.rail(f,[.515+s*1.36,-5.082],[s*6.88,-5.082],.45,.621,'stone','stone');
  }
  k.panel('stone',bay,[0,.357,.065],[2.685,.203,3.349]);
  k.panel('wine',bay,[0,.937,1.419],[2.45,.992,.137]);
  k.lattice(bay,[0,2.566,1.421],2.458,2.264,'grid','wine','paper');
  roof(k,bay,3.205,4.577,3.689,1.457,{style:'xie',kick:.765,detail:1,wood:'wine'});
}


// A small fired-clay equestrian group, visible in outline above the eaves.
function rider(k:YuKit,f:YFrame,dir:number) {
  const g:YFrame=(x,y,z)=>f(dir*x,y,z);
  carve(k,g,'tile',[[.245,.285,0,.102,.093],[.066,.335,0,.134,.105],[-.181,.324,0,.103,.077],
    [-.266,.522,0,.071,.06],[-.393,.446,0,.031,.056]]);
  for(const s of both) {
    k.line('tileEdge',[g(.19*s,.29,.035),g(.22*s,.16,.02),g(.306*s,-.048,.041)],.066,5);
    k.line('tile',[g(.163*s,.347,-.042),g(.266*s,.164,-.039),g(.186*s,.006,-.047)],.059,5);
  }
  k.line('tile',[g(.231,.348,0),g(.409,.303,0),g(.49,.169,-.016)],.077);
  k.post('tileEdge',g(.036,.368,0),.115,.261,7,.095);
  k.ball('tile',g(.03,.704,0),[.079,.096,.076],7,4);
  k.post('tileEdge',g(.03,.766,0),.116,.074,7,.016);
  k.line('tile',[g(.046,.545,0),g(-.094,.566,.108),g(-.235,.635,.102)],.066,5);
  k.beam('tileLight',g(-.669,.878,.122),g(.325,.332,.119),.019);
}

// A cross plan has eight upturned ends and four recessed valleys. All slopes
// share one ridge and one rim so the horses sit on a continuous tiled roof.
function theatreRoof(k:YuKit,f:YFrame) {
  const points:V[]=[];
  for(const s of [1,-1]) {
    for(let i=-13;i<=13;i++) {
      const t=i/13;
      points.push([s*2.74*t,4.911+1.184*t**6,s*(3.769+.13*t**4)]);
    }
    points.push([s*2.825,5.407,s*3.018],[s*2.914,5.148,s*2.654],[s*3.418,5.36,s*2.541]);
    for(let i=9;i>=-9;i--){
      const t=i/9;
      points.push([s*(3.956+.098*t**4),4.872+1.016*t**6,s*2.577*t]);
    }
    points.push([s*3.418,5.36,-s*2.541],[s*2.914,5.148,-s*2.654],[s*2.825,5.407,-s*3.018]);
  }
  const top=(index:number,p:number,under=false):V=>{
    const [x,y,z]=points[index%points.length], edge=Math.max(-1.15,Math.min(1.15,.581*x));
    const v=4.88+(y-4.88)*(1-p)**3+1.916*p*(.51+.49*p);
    return f(x*(1-p)+edge*p,under? v-.194:v,z*(1-p));
  };
  for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i];
    const a=top(i,0),b=top(i+1,0),c=top(i+1,0,true),d=top(i,0,true);
    k.quad('tileEdge',a,b,c,d);
    k.beam('ebony',d,c,.119,5);
    for(let j=0;j<4;j++){
      const p=j/4,q=(j+1)/4;
      const left=top(i,p),next=top(i,q);
      k.quad('tile',left,next,top(i+1,q),top(i+1,p));
      k.quad('ebony',top(i,p,true),top(i+1,p,true),top(i+1,q,true),top(i,q,true));
      k.beam('tileEdge',left,next,.058,5);
      if(y>5.86) k.beam('tileLight',left,next,.154,6);
    }
    const tip=f(x*1.018,y-.028,z*1.018);
    k.beam('tileEdge',top(i,.046),tip,.161,7);
    k.ball('tileLight',tip,[.073,.075,.078],6,3);
    if(i%2===0) k.beam('wood',d,top(i,.322,true),.063,5);
    if(y>5.86) {
      carve(k,f,'tileEdge',[[x,y-.04,z,.084,.077],[x*1.021,y+.218,z*1.023,.051,.052],
        [x*1.047,y+.577,z*1.043,.019,.018]]);
    }
  }
  const path=(h:number)=>[-2.22,-1.81,-1.158,0,1.158,1.81,2.22].map(x=>f(x,h+.281*(x/2.22)**6,0));
  k.line('tileLight',path(6.993),.128,5);
  k.line('tileEdge',path(6.779),.143,5);
  k.lattice(f,[0,6.878,0],3.595,.243,'diamond','tile',null);
  for (const s of both) {
    k.beam('tile',f(1.15*s,6.812,0),f(2.19*s,6.423,0),.198,5);
    k.beam('tileEdge',f(1.785*s,6.48,0),f(2.154*s,7.256,0),.119,5);
    k.line('tileEdge',[f(1.361*s,6.036,1.067),f(1.763*s,6.031,1.074),f(2.138*s,5.877,1.072)],.146,6);
    rider(k,offset(f,s*1.741,6.076,1.067),s);
  }
}

function theatre(k:YuKit) {
  // p52, way 428179917. The rear stage stands on piles and projects just
  // past the surveyed bank of way 428179919. The apron faces north.
  const f=frame(-1051.715,2672.955,pi-.161), y=.883;
  const deck:P[]=[[-2.174,3.055],[2.174,3.055],[2.174,2.043],[3.359,2.043],[3.359,-2.043],
    [2.174,-2.043],[2.174,-3.215],[-2.174,-3.215],[-2.174,-2.043],[-3.359,-2.043],[-3.359,2.043],[-2.174,2.043]];
  const footprint=(s:number)=>deck.map(([u,v]):P=>{const [x,,z]=f(s*u,0,s*v);return [x,z]});
  k.slab('granite',footprint(.983),y-.261,.151);
  k.slab('stone',footprint(1),y-.111,.111);
  k.panel('paving',f,[0,.318,.581],[6.492,.636,2.838]);
  k.panel('stone',f,[0,.312,2.427],[4.168,.624,1.064]);
  // The deep truss transfers the weight of the raised peaks onto the beam
  // grid rather than letting the upturned edge bear on a thin fascia.
  k.panel('ebony',f,[0,4.98,0],[4.148,.44,5.838]);
  k.panel('ebony',f,[0,4.935,0],[6.297,.409,3.815]);
  for(let i=-5;i<=5;i++) k.panel('wood',f,[i*.308,4.688,0],[.081,.176,5.68]);
  for(const s of both) {
    for(const [x,z] of [[1.97,2.767],[1.97,1.834],[1.97,-1.834],[1.97,-2.969],[3.097,1.834],[3.097,-1.834]]){
      if(z<0){
        k.panel('granite',f,[s*x,.105,z],[.211,1.13,.211]);
        k.panel('stone',f,[s*x,.58,z],[.307,.111,.307]);
      }
      k.panel('granite',f,[s*x,.977,z],[.357,.188,.358]);
      k.post('stone',f(s*x,1.044,z),.225,.119,8,.184);
      k.panel('stone',f,[s*x,2.94,z],[.229,3.662,.23]);
      k.panel('ebony',f,[s*x,4.512,z],[.335,.286,.345]);
      k.panel('wood',f,[s*x,4.665,z],[.524,.153,.511]);
      k.panel('gold',f,[s*x,4.479,z],[.372,.031,.391]);
    }
    const side=offset(f,s*3.096,0,0,-s*pi/2);
    const panel=(g:YFrame,x:number,z:number,w:number)=>{
      k.panel('wine',g,[x,1.371,z],[w,.982,.116]);
      k.panel('ebony',g,[x,1.894,z],[w,.079,.15]);
      k.lattice(g,[x,2.884,z],w,1.929,'grid','wine',null);
      const count=Math.round(w/.603);
      for(let j=0;j<count;j++){
        const u=x+w*((j+.5)/count-.5);
        k.line('wood',[g(u-.181,2.883,z+.047),g(u,3.306,z+.047),
          g(u+.181,2.883,z+.047),g(u,2.483,z+.047)],.032,4,true);
      }
      k.panel('wine',g,[x,4.203,z],[w,.736,.143]);
      k.panel('wood',g,[x,4.108,z+.071],[w,.096,.04]);
    };
    panel(side,0,0,3.673);
    panel(side,2.392*s,-1.127,1.147);
    panel(f,s*2.541,1.832,1.126);
    panel(f,s*2.541,-1.832,1.126);
    panel(f,s*.98,-2.964,1.967);
    const x=1.969*s;
    k.panel('wood',f,[x,4.642,-.08],[.215,.237,6.132]);
    k.panel('ebony',f,[3.093*s,4.586,0],[.222,.335,4.186]);
    k.panel('wine',f,[x,2.676,2.886],[.155,2.444,.019]);
    const verse=s>0?inscriptions.yuSunset:inscriptions.yuWine;
    [...verse].forEach((ch,i)=>k.sign(f,ch,[x,3.756-i*.216,2.896],.138,.189,'lime',null));
    k.panel('granite',f,[x,2.676,-3.087],[.137,2.444,.019]);
    // Pierced gilt pendants at each end of the proscenium.
    for(const u of [.651,1.969,3.097]) {
      const g=offset(f,u*s,4.108,u>2?2.04:2.946);
      k.panel('wood',g,[0,.088,0],[.171,.44,.133]);
      for(const t of both){
        carve(k,g,'gold',[[0,.294,0,.023,.03],[.103*t,.172,.042,.036,.045],[.058*t,.062,.077,.027,.039],
          [.111*t,-.027,.06,.031,.049],[.019*t,-.087,.061,.024,.026]],5);
      }
      if(u<1){
        k.post('wine',g(0,-.291,0),.079,.184,7,.12);
        k.post('gold',g(0,-.311,0),.078,.036,7);
      }
    }
    k.lantern(f(1.43*s,3.55,.52),.162,.407,'silk');
    k.beam('wood',f(1.43*s,3.721,.52),f(1.43*s,4.793,.52),.025);
    k.panel('wine',f,[s*1.624,4.569,0],[.096,.184,3.793]);
    k.panel('wine',f,[s*1.946,2.342,-.607],[.153,2.924,.163]);
  }
  for(const z of [-2.977,-1.835,1.836,2.763]){
    k.panel('ebony',f,[0,4.608,z],[Math.abs(z)<2?6.527:4.349,.336,.305]);
  }
  k.panel('wood',f,[0,4.141,2.825],[4.115,.388,.137]);
  k.panel('ebony',f,[0,4.089,2.89],[3.867,.242,.051]);
  k.panel('wood',f,[0,4.427,2.82],[3.881,.288,.143]);
  k.lattice(f,[0,4.437,2.902],3.687,.22,'diamond','cedar',null);
  for(let i=0;i<16;i++){
    const x=(i-7.5)*.231;
    k.line('gold',[f(x-.124,4.12,2.928),f(x-.049,4.001,2.932),f(x+.067,4.037,2.932),
      f(x+.044,4.16,2.928),f(x-.032,4.118,2.928),f(x-.014,4.068,2.931)],.025);
    k.beam('cedar',f(x+.049,4.058,2.93),f(x+.133,4.163,2.928),.032);
  }
  // Screen separates the two approximately 70 cm entrances backstage.
  k.panel('ebony',f,[0,2.708,-.667],[2.34,3.652,.143]);
  k.lattice(f,[0,2.598,-.575],2.282,2.91,'diamond','wood',null);
  k.panel('wood',f,[0,2.678,-.503],[1.76,1.144,.061]);
  k.panel('lime',f,[0,2.678,-.462],[1.582,.981,.028]);
  k.panel('ebony',f,[0,1.337,.027],[1.431,.126,.76]);
  for(const s of both) for(const t of both){
    k.line('wood',[f(s*.59,.883,t*.305),f(s*.533,1.103,t*.278),f(s*.6,1.307,t*.317)],.115,5);
  }
  rock(k,f(0,1.719,.021),[.482,.42,.289],172,2);
  k.line('wine',[f(-1.956,1.827,2.795),f(0,1.619,2.795),f(1.956,1.827,2.795)],.013,5);
  theatreRoof(k,f);
}


// Lower wooden skirts and inset fenestration, with actual openings at the
// centre of the rooms that can be seen or approached across the courtyards.
function screen(k:YuKit,f:YFrame,w:number,h:number,n:number,m:Finish,infill:Finish|null,open=false) {
  const d=w/n;
  k.panel('ebony',f,[0,h-.139,0],[w,.287,.168]);
  for(let i=0;i<n;i++){
    if(open && 2*i+1===n) continue;
    const x=d*(i+.5)-w/2;
    k.panel(m,f,[x,.397,0],[d,.806,.12]);
    k.lattice(f,[x,.8+(h-1.074)/2,0],d-.011,h-1.074,infill?'bar':'grid',m,infill);
  }
}

function hexu(k:YuKit) {
  // p57, way 428179922, facing the rockery with its back to the pool.
  const f=frame(-1049.36,2687.92,-.17);
  base(k,f,7.435,6.724,.45);
  steps(k,f,0,3.362,2.378,.45);
  for(const s of both) {
    const end=offset(f,0,.45,2.933*s,s===1?0:pi);
    screen(k,end,6.63,3.822,3,'wine',null,s===1);
    screen(k,offset(f,3.315*s,.45,0,-s*pi/2),5.846,3.822,3,'wine',null);
    for(const x of [-3.313,-1.105,1.105,3.313]) column(k,f,x,2.929*s,.45,4.292,.111,'wine');
    for(const z of [-1,1]) column(k,f,s*3.318,z,.45,4.292,.106,'wine');
    k.panel('ebony',f,[0,4.089,s*2.928],[7.066,.326,.222]);
    k.panel('wood',f,[s*1.095,4.115,0],[.138,.244,6.677]);
  }
  shrineBay(k,offset(f,0,.45,-2.347),true);
  // The furniture is carved banyan root. Give each foot a separate fork.
  for(const s of both){
    const g=offset(f,s*1.677,.45,.382,s*pi*.377);
    k.panel('wood',g,[0,.488,0],[.684,.097,.626]);
    for(let j=0;j<6;j++) {
      const a=j*pi/3,u=.334*Math.cos(a),v=.351*Math.sin(a);
      k.line('bark',[g(u*1.181,0,v),g(u*.725,.174,v*1.105),g(u*1.011,.44,v*.754)],.096,5);
      k.line('wood',[g(u*1.1,.095,v),g(u+.12,.247,v+.06),g(u*.931,.367,v*.795)],.068);
      if(v<.18) k.line('wood',[g(u,.46,v),g(u+.065,.745,v-.03),g(u*.711,1.05-v*.451,v-.057)],.104,5);
    }
    k.line('bark',[g(-.301,.78,.19),g(-.315,.996,-.28),g(.023,1.241,-.37),
      g(.297,.987,-.29),g(.301,.827,.225)],.098,5);
  }
  k.panel('wood',f,[0,1.176,.767],[1.358,.117,.82]);
  for(const s of both) for (const t of both) k.line('bark',[f(s*.581,.455,.763+t*.371),
    f(s*.452,.746,.778+t*.247),f(s*.593,1.146,.78+t*.311)],.155,6);

  roof(k,f,8.495,7.87,4.318,2.07,{kick:1.005,wood:'ebony',detail:1});
  for(const s of both) {
    rider(k,offset(f,s*1.462,6.393,0),-s);
    k.post('tileEdge',f(2.594*s,6.428,0),.103,.287,6,.061);
    k.ball('tile',f(2.579*s,6.732,0),[.106,.11,.148],6,4);
  }
  // The unusually low balustrade on the pond side is a series of squat piers.
  k.panel('stone',f,[0,.256,-3.688],[6.778,.523,.295]);
  k.panel('stone',f,[0,.944,-3.688],[6.864,.122,.218]);
  for(let i=-6;i<=6;i++) k.panel('granite',f,[i*.526,.689,-3.688],[.132,.421,.171]);
  for (const s of both) rock(k,f(s*3.422,.316,-3.734),[.534,.622,.528],75+s,1);
}

function kuai(k:YuKit) {
  // p53, way 428179918. The high pavilion looks west across the stage.
  const f=frame(-1039.641,2674.674,pi/2-.168);
  // Recess the central pier to make the opening below the cantilevered rock.
  k.panel('rockDark',f,[0,.908,-.622],[6.227,2.118,3.054]);
  for (const s of both) {
    k.panel('rockDark',f,[2.012*s,.905,1.547],[2.818,2.271,1.523]);
    for(let i=0;i<6;i++) {
      rock(k,f(s*(.996+.43*i),.751+.484*(i%2),2.506+.364*Math.cos(1.9*i)),
        [1.008,1.158+.475*(i%2),1.129],81+i+10*s,i%2?1:0);
    }
    for(let i=0;i<4;i++) rock(k,f(s*3.475,.941+Math.cos(i*3.1)*.437,1.58-i*1.127),
      [.984,1.44,.941],103+i+5*s,i%2?0:1);
  }
  rock(k,f(-.193,2.145,2.855),[1.793,.681,.98],175,1);
  rock(k,f(-.441,2.915,2.836),[.985,.871,.71],176,2);
  rock(k,f(-.764,3.578,2.808),[1.142,.518,.716],177,1);
  shrub(k,f(-2.238,1.931,2.793),.701,1.33,929);
  k.panel('stone',f,[0,2.151,0],[7.183,.219,4.622]);

  for (const s of both) {
    const end=offset(f,0,2.249,s*1.232,s===1?0:pi);
    screen(k,end,6.036,2.915,3,'wood',null,s===1);
    screen(k,offset(f,3.008*s,2.249,0,-s*pi/2),2.466,2.915,1,'ebony','paper');
    for(const x of [-3.332,-1.761,1.761,3.332]) column(k,f,x,s*2.041,2.217,5.117,.109,'wine');
    k.panel('wood',f,[0,4.946,2.042*s],[7.068,.309,.223]);
    fret(k,f,0,4.793,2.04*s,3.544,.299,'wood');
    k.lantern(f(s*1.293,4.235,1.681),.169,.451,'silk');
    k.beam('wood',f(s*1.293,4.439,1.681),f(s*1.293,5.157,1.681),.025);
  }
  roof(k,f,9.404,6.274,5.162,1.041,{style:'hip',kick:.971,wood:'ebony',detail:1});
  k.panel('wine',f,[0,5.781,0],[6.827,1.096,4.019]);
  k.panel('granite',f,[0,6.348,0],[7.365,.159,4.456]);
  for(const s of both) {
    const end=offset(f,0,6.414,s*1.713,s===1?0:pi);
    screen(k,end,6.136,2.663,3,'wine','glass');
    screen(k,offset(f,3.067*s,6.414,0,-s*pi/2),3.422,2.663,1,'wine','paper');
    for(const x of [-3.079,-1.855,1.855,3.079]){
      column(k,f,x,1.731*s,6.417,9.079,.103,'wine');
    }
    k.rail(f,[-3.557,2.171*s],[3.557,2.171*s],6.423,.624,'wine');
    k.rail(f,[3.567*s,-2.164],[3.567*s,2.164],6.423,.624,'wine');
  }
  k.panel('ebony',f,[0,8.785,1.986],[6.908,.327,.213]);
  k.sign(f,rightToLeft(inscriptions.yuKuai),[0,8.731,2.109],1.314,.49,'marble','cedar');
  roof(k,f,8.952,5.697,9.149,1.678,{style:'xie',kick:1.081,wood:'ebony',detail:1});

  // Distinctive cusped pediment and badge above the upper floor. Each side
  // curls upward again just before meeting the outer end of the ridge.
  for(const s of both) {
    const g=offset(f,0,0,2.113*s,s===1?0:pi);
    const top=(i:number)=>9.674+1.265*Math.exp(-.069*i*i)+.269*(i/10)**6;
    for(let i=-10;i<10;i++){
      const x=i*.245,u=x+.245,y=top(i),h=top(i+1);
      for(const t of both) k.quad('tileEdge',g(x,9.201,t*.093),g(u,9.201,t*.093),g(u,h,t*.093),g(x,y,t*.093));
      k.quad('tileLight',g(x,y,-.093),g(x,y,.093),g(u,h,.093),g(u,h,-.093));
      k.beam('tileLight',g(x,y,.07),g(u,h,.07),.104,6);
      k.beam('tile',g(x,y-.161,.108),g(u,h-.161,.108),.067,5);
    }
    for(const t of both) k.panel('tileEdge',g,[t*2.451,(9.201+top(10))/2,0],[.048,top(10)-9.201,.214]);
    k.line('tileLight',[g(-.204,9.939,.122),g(-.187,10.349,.122),g(.02,10.48,.122),
      g(.216,10.354,.122),g(.17,9.964,.122),g(0,9.865,.122)],.065,5,true);
    k.ball('tile',g(0,10.188,.131),[.117,.169,.088],7,4);
  }
}

// A sheltered open well at the west end of the northern pond and the
// smaller listening pavilion use one octagonal timber module at two scales.
function octagon(k:YuKit,f:YFrame,r:number,well:boolean) {
  const a=(j:number)=>j*pi/4+pi/8;
  const pt=(j:number,h:number,d:number)=>f(d*Math.cos(a(j)),h,d*Math.sin(a(j)));
  k.post('granite',f(0,-.138,0),r,.281,8);
  k.post('stone',f(0,.093,0),r+.053,.085,8);
  const h=well?3.015:2.918;
  for(let i=0;i<8;i++){
    k.post('wine',pt(i,.175,r*.839),.089,h-.164,7);
    k.beam('wood',pt(i,h-.158,r*.839),pt(i+1,h-.158,r*.839),.131,4,.239);
    if(i%2===0 || !well && i!==5) {
      k.beam('wine',pt(i,.974,r*.839),pt(i+1,.974,r*.839),.079);
      k.beam('wood',pt(i,.457,r*.839),pt(i+1,.457,r*.839),.176,4,.09);
    }
    const section=(u:number,p:number)=>{
      const b=(u-p)*.5, x=(1-b)*Math.cos(a(i))+b*Math.cos(a(i+1));
      const z=(1-b)*Math.sin(a(i))+b*Math.sin(a(i+1));
      return f(x*r*1.382*(1-p),h+p*(.62+.986*p)+.516*(1-p)**3*(1-2*b)**4,z*r*1.382*(1-p));
    };
    for(let j=0;j<6;j++) {
      const l=j/3,v=(j+1)/3, p=(t:number)=>section(l+t,t), q=(t:number)=>section(v+t,t);
      for(const t of [0,.25,.5,.75]){
        k.quad('tile',p(t),q(t),q(t+.25),p(t+.25));
        k.beam(j===0?'tileLight':'tileEdge',p(t),p(t+.25),j===0?.121:.046,5);
      }
      k.beam('ebony',p(0),q(0),.141,5);
    }
  }
  k.post('tile',f(0,h+1.528,0),.194,.388,8,.101);
  k.ball('tileLight',f(0,h+1.934,0),[.142,.197,.142],7,4);
  k.post('wood',f(0,h-.014,0),r*.984,.085,8);
  if(well) {
    k.post('granite',f(0,.17,0),.568,.345,10,.52);
    k.post('shadow',f(0,.513,0),.344,.012,10);
    for(let i=0;i<8;i++) k.beam('stone',pt(i,.581,.433),pt(i+1,.581,.433),.166);
  }
  k.beam('ebony',f(0,h,0),f(0,h-.47,0),.027);
  k.lantern(f(0,h-.657,0),.191,.427,'silk');
}


function studio(k:YuKit,f:YFrame,elev:number,w:number,d:number) {
  base(k,f,w,d,elev);
  for(const s of both){
    for(const t of both) column(k,f,(w/2-.235)*s,(d/2-.211)*t,elev,elev+2.985,.093,'wine');
    screen(k,offset(f,s*(w/2-.243),elev,0,-s*pi/2),d-.473,2.938,1,'wine','paper');
  }
  screen(k,offset(f,0,elev,d/2-.211),w-.465,2.941,3,'wine',null,true);
  k.panel('plaster',f,[0,1.446+elev,.214-d/2],[w-.468,2.923,.131]);
  k.lattice(f,[0,1.628+elev,.302-d/2],1.179,1.194,'diamond','ebony',null);
  roof(k,f,w+1.065,d+1.036,3.011+elev,1.305,{kick:.732,detail:0});
  k.beam('wood',f(0,elev+2.991,0),f(0,elev+2.531,0),.03);
  k.lantern(f(0,elev+2.391,0),.145,.391,'silk');
}

function treasure(k:YuKit) {
  // p49, way 428179913. The northeast entrance passes under the central
  // bay. The two wings are shallower, as seen from the octagonal well.
  const f=frame(-1054.65,2637.594,-.133);
  base(k,f,9.291,8.164,.145);
  k.panel('wood',f,[0,3.532,0],[9.219,.305,7.942]);
  for(const s of both) {
    const side=offset(f,7.424*s,0,0);
    base(k,side,5.619,4.902,.124);
    k.panel('wood',side,[0,3.392,0],[5.606,.267,4.891]);
    k.panel('plaster',side,[0,3.184,-1.895],[5.554,6.271,.168]);
    k.panel('plaster',side,[2.597*s,3.179,0],[.17,6.246,3.933]);
    for(const x of [-2.614,0,2.614]){
      column(k,side,x,2.214,.124,6.391,.109,'wood');
    }
    screen(k,offset(side,0,.119,1.722),5.278,3.188,2,'wood','paper');
    screen(k,offset(side,0,3.41,1.473),5.293,2.891,2,'wine','glass');
    k.rail(side,[-2.617,2.212],[2.617,2.212],3.51,.682,'wood');
    roof(k,side,5.851,5.616,6.397,1.246,{style:'hip',kick:.529,detail:0});
    for(const x of [-4.266,-1.741,1.741,4.266]) {
      column(k,f,x,s*3.632,.141,3.438,.116,'wine');
      column(k,f,x,s*3.627,3.619,6.965,.105,'wine');
    }
    const end=offset(f,0,.145,3.075*s,s>0?0:pi);
    screen(k,end,8.54,3.278,3,'wood',null,true);
    screen(k,offset(end,0,3.521,0),8.535,3.246,3,'wood',s>0?'paper':'glass');
    k.rail(f,[-4.295,s*3.686],[4.295,3.686*s],3.656,.742,'wine');
    k.panel('wood',f,[4.264*s,3.496,0],[.192,6.806,6.166]);
    k.lantern(f(1.78*s,2.715,3.278),.215,.487,'silk');
    k.beam('wood',f(1.78*s,2.951,3.278),f(1.78*s,3.427,3.278),.038);
  }
  roof(k,f,9.469,9.071,6.973,2.185,{kick:.968,wood:'ebony',detail:1});

  octagon(k,frame(-1062.876,2648.61,-.15),1.442,true);
  studio(k,frame(-1044.713,2647.326,pi/2-.143),.958,3.333,3.477);
  rock(k,[-1046.263,.438,2647.874],[.946,1.081,1.582],182,1);
  rock(k,[-1046.214,.31,2645.851],[.831,.826,1.045],183,1);
  shrub(k,[-1045.835,1.063,2645.937],1.281,1.476,642);
}

function backCourt(k:YuKit) {
  // p56, way 428179921. Conservative exterior for the former Laojun hall,
  // including the southern porch in its footprint, without an invented sign.
  const f=frame(-1049.788,2700.393,-.266);
  base(k,f,12.652,6.355,.291);
  roof(k,f,13.689,7.164,4.347,1.925,{style:'xie',kick:.892,detail:1});
  for(const s of both) {
    screen(k,offset(f,0,.291,s*2.605,s>0?0:pi),11.961,4.01,5,'wood','paper',s>0);
    k.panel('plaster',f,[s*5.977,2.257,0],[.197,4.064,5.365]);
    k.panel('wood',f,[0,4.125,s*2.875],[12.586,.334,.22]);
    for(const x of [-6,-3.583,-1.187,1.187,3.583,6]) column(k,f,x,s*2.877,.282,4.299,.119,'wood');
  }
  const porch=offset(f,-.277,0,4.448);
  base(k,porch,5.566,3.112,.298);
  steps(k,porch,0,1.556,3.061,.298);
  for(const s of both) {
    column(k,porch,s*2.437,1.304,.289,3.491,.121,'wood');
    k.rail(porch,[2.431*s,-1.474],[2.431*s,1.279],.297,.758,'wood');
    k.lantern(porch(1.917*s,2.627,1.311),.179,.446,'silk');
    k.beam('wood',porch(1.917*s,2.821,1.311),porch(1.917*s,3.401,1.311),.026);
  }
  k.panel('wood',porch,[0,3.341,1.32],[5.378,.287,.174]);
  fret(k,porch,0,3.198,1.31,4.803,.253,'wood');
  roof(k,porch,6.22,3.928,3.544,1.103,{style:'roundXie',kick:.495,detail:0});
  // The two small buildings beneath Kuai Lou enclose a separate court.
  const study=frame(-1036.416,2684.497,pi/2-.185);
  studio(k,study,.624,4.529,4.115);
  steps(k,study,0,2.057,1.41,.624);
  octagon(k,frame(-1036.802,2691.336,-.175),1.583,false);
  const garden=frame(-1038.819,2694.11,-.208);
  for(const s of both){
    k.panel('plaster',garden,[s*2.691,1.258,0],[3.026,2.517,.202]);
    k.lattice(garden,[s*2.694,1.569,.105],1.148,.806,'diamond','ebony',null);
    k.lattice(offset(garden,0,0,0,pi),[s*2.694,1.569,.105],1.148,.806,'diamond','ebony',null);
  }
  k.panel('plaster',garden,[0,2.38,0],[2.388,.278,.195]);
  k.panel('tile',garden,[0,2.548,0],[8.421,.168,.447]);
  k.panel('tileEdge',garden,[0,2.664,0],[8.467,.131,.216]);
  rock(k,[-1043.87,.603,2681.251],[1.284,1.152,.945],433,1);
  rock(k,[-1043.826,1.487,2681.157],[.821,.742,.532],434,1);
  rock(k,[-1042.367,.447,2682.291],[1.165,.871,1.235],435,0);
  shrub(k,[-1042.371,1.231,2682.376],.777,1.494,933);
}

function theatreGarden(k:YuKit) {
  // Rocks on the east shoulder of the stage turn the corner of the pond
  // into a pocket of ground, with a view through to Bao Yun Yan beyond.
  const edge:V[]=[
    [-1048.154,.294,2670.643],[-1047.422,.517,2670.188],[-1046.886,.184,2669.54],
    [-1047.774,.977,2670.58],[-1047.273,.292,2671.65],[-1047.138,.175,2672.288],
  ];
  edge.forEach((p,i)=>rock(k,p,[.61+.113*Math.sin(i),i===3?.731:.556,.684],488+i,i%2?1:0));
  tree(k,[-1047.585,.726,2670.17],3.857,2.378,'pine',162);
  shrub(k,[-1047.221,.468,2669.761],.596,1.27,163);
  shrub(k,[-1048.346,.335,2670.305],.329,1.021,164);
  tree(k,[-1056.918,0,2671.519],9.767,5.858,'camphor',182);
  for(let i=0;i<5;i++){
    const a=i*1.2566;
    rock(k,[-1056.92+.541*Math.cos(a),.108,2671.52+.57*Math.sin(a)],[.424,.238,.361],751+i,0);
  }
  shrub(k,[-1057.3,.135,2671.897],.552,1.359,167);
  shrub(k,[-1056.72,.15,2670.92],.531,1.37,168);
  // Continue the stone spurs in front of Kuai Lou to the bare eastern
  // boundary, keeping the gap between the hall and the stage traversable.
  tree(k,[-1043.52,0,2667.693],8.383,5.574,'camphor',169);
  tree(k,[-1039.214,0,2666.738],6.68,3.149,'bamboo',171);
  tree(k,[-1043.715,0,2682.524],5.37,2.822,'bamboo',173);
  for (let i=0;i<7;i++){
    const x=-1043.46+.732*i,z=2667.888+.592*Math.sin(i*1.7);
    rock(k,[x,.351,z],[.881,.709+.382*Math.sin(i),.977],52+i,i%3?1:0);
    if(i%2===0) shrub(k,[x,.162,z-.565],.765+.119*i,1.384,803+i);
  }
  rock(k,[-1043.099,1.438,2668.594],[.675,1.132,.847],45,2);
  rock(k,[-1041.923,1.318,2668.57],[1.182,.641,.881],46,1);
  shrub(k,[-1043.381,.879,2668.684],.68,1.327,893);
  shrub(k,[-1043.947,.269,2680.838],.785,1.451,896);
}

export function east(k:YuKit):void {
  walls(k);
  dianchun(k);
  theatre(k);
  kuai(k);
  hexu(k);
  treasure(k);
  backCourt(k);
  theatreGarden(k);
}
