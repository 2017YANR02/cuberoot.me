import { offset, type P, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { rock, shrub, tree } from './space-shanghai-yu-flora';
import { roof } from './space-shanghai-yu-roof';
import { fret } from './space-shanghai-yu-inner-gallery';

const sides=[-1,1];

function inlet(k:YuKit,f:YFrame,shore:P[],seed:number) {
  // OSM omits these two enclosed, very small garden pools. The top of
  // the surface clears the surrounding paving by two centimetres.
  k.slab('water',shore.map(([x,z]):P=>{const p=f(x,0,z);return [p[0],p[2]];}),.016,.039);
  for(let i=0;i<shore.length;i++){
    const [x,z]=shore[i], [u,v]=shore[(i+1)%shore.length];
    const n=Math.ceil(Math.hypot(x-u,z-v)/.628);
    for(let j=0;j<n;j++){
      const d=(j+.47)/n;
      rock(k,f(x+(u-x)*d,.141,z+(v-z)*d),[.479,.299+.083*Math.sin(i+5*j),.463],seed+10*i+j,0);
    }
  }
}

function dragonHead(k:YuKit,f:YFrame) {
  k.ball('rockDark',f(0,.461,0),[.217,.195,.245],7,4);
  k.ball('rock',f(0,.397,.183),[.129,.113,.219],7,4);
  k.ball('rockLight',f(0,.476,.249),[.121,.067,.129],6,3);
  k.ball('shadow',f(0,.351,.383),[.041,.032,.025],6,3);
  for(const s of sides){
    k.ball('granite',f(s*.128,.481,.147),[.04,.041,.061],6,3);
    k.beam('rockLight',f(.066*s,.516,.125),f(.172*s,.558,.133),.042,5);
    k.line('rock', [f(.115*s,.565,.032),f(.174*s,.721,-.017),f(.144*s,.792,-.115)],.072,5);
    k.line('rockLight', [f(.086*s,.357,.277),f(.227*s,.33,.229),f(.292*s,.386,.157)],.027);
  }
}

function nineDragons(k:YuKit,f:YFrame){
  inlet(k,f,[[7.25,-32.501],[9.322,-32.197],[10.732,-31.443],[10.343,-29.316],[11.041,-28.392],
    [10.876,-26.635],[10.067,-24.437],[8.998,-24.13],[7.406,-24.717],[7.661,-26.649],
    [6.751,-28.164],[6.809,-29.406],[7.398,-30.938]],7628);
  for(const [x,z,s] of [[6.894,-28.681,-1],[7.42,-25.644,-1],[10.459,-30.452,1],[10.776,-27.218,1]]){
    rock(k,f(x+s*.149,.474,z),[.471,.643,.662],5762+x,1);
    dragonHead(k,offset(f,x-s*.271,0,z,s*Math.PI/2));
  }
  k.panel('granite',f,[6.224,.054,-28.9955],[.253,.11,6.821]);
  k.panel('granite',f,[11.582,.063,-27.912],[.253,.128,6.929]);
  k.rail(f,[6.224,-32.332],[6.224,-25.659],.063,.842,'wood','beauty');
  k.rail(f,[11.582,-31.299],[11.582,-24.525],.08,.86,'wood','beauty');
  tree(k,f(11.251,0,-31.86),5.166,1.845,'bamboo',1073);
  tree(k,f(7.359,0,-31.672),8.299,5.775,'camphor',7316);
  for(let i=0;i<4;i++) shrub(k,f(8.432+.413*i,.192,-32.046),.403,.618,8543+i);
}

// The small screen and the pierced rock in front share an axis with 静观.
// Leave the path between this screen and the back projection of 还云楼.
function longevityStone(k:YuKit,f:YFrame){
  inlet(k,f,[[-4.19,-22.289],[-2.769,-22.47],[.453,-22.569],[2.184,-22.124],[3.374,-22.391],
    [3.222,-21.319],[1.254,-20.954],[-2.43,-20.885],[-4.344,-21.311]],5923);
  for(const [x,z,h,w] of [[-3.991,-21.433,1.239,.643],[-2.544,-21.428,2.282,.763],[-.822,-21.293,3.146,.686],
    [.703,-21.293,2.134,.665],[2.514,-21.311,1.404,.73],[4.217,-20.724,2.525,.641]]) {
    rock(k,f(x,h*.472,z),[w,h*.536,.587],7378+x,h>2.9?2:1);
    rock(k,f(x-.19,h*.807,z),[w*.854,h*.154,.433],8199+z,0);
  }
  rock(k,f(-.894,3.097,-21.263),[.624,.131,.488],7178,0);
  rock(k,f(-.472,.615,-21.915),[.974,.366,.348],7632,1);
  const g=offset(f,-.82,0,-19.819,Math.PI);
  for(const s of sides){
    k.panel('plaster',g,[s*2.551,1.435,0],[3.135,2.881,.24]);
    k.panel('tile',g,[s*2.551,2.875,0],[3.188,.176,.433]);
    k.panel('tileEdge',g,[s*2.551,3.012,0],[3.187,.103,.289]);
    k.lattice(g,[s*2.239,1.615,.186],1.276,1.347,'ice','jade','shadow');
    k.panel('wood',g,[s*.49,1.437,0],[.997,2.857,.21]);
    k.panel('red',g,[s*.755,.954,.108],[.078,.051,.051]);
  }
  k.lattice(g,[0,2.282,.178],1.978,.625,'diamond','ebony','shadow');
  k.panel('wood',g,[0,2.931,0],[2.198,.253,.414]);
  roof(k,g,3.766,1.919,3.033,.955,{style:'xie',detail:0,kick:.643});
  tree(k,f(-4.319,0,-20.769),7.017,4.243,'maple',6221);
  shrub(k,f(-2.894,.221,-21.976),.465,.942,7712);
  shrub(k,f(3.262,.131,-20.957),.891,1.162,8542);
}

function songcui(k:YuKit,f:YFrame){
  // Two timber stages on the rockery with a glazed upper room between
  // steep square canopies. The lower rail opens onto the east steps.
  k.panel('stone',f,[0,.225,0],[3.911,.452,3.916]);
  for (let i=0;i<2;i++){
    const h=(i+1)*.149;
    k.panel('stone',f,[2.441-.324*i,h/2,0],[.361,h,1.887]);
  }
  for(let i=0;i<4;i++){
    const g=offset(f,0,0,0,i*Math.PI/2);
    k.post('stone',g(-1.737,.421,1.737),.193,.178,8,.135);
    k.post('wood',g(-1.737,.582,1.737),.134,2.886,8);
    k.panel('wood',g,[0,3.272,1.742],[3.612,.317,.179]);
    if(i!==3){
      fret(k,g,0,.821,1.727,3.27,.479);
      k.panel('wood',g,[0,.661,1.727],[3.391,.391,.153]);
    }
    k.panel('wood',g,[0,4.239,1.14],[2.362,.974,.155]);
    k.lattice(g,[0,5.245,1.143],2.317,1.312,'grid','wood','glass');
    k.post('wood',g(-1.126,3.884,1.122),.101,2.223,8);
    k.panel('wood',g,[0,5.961,1.121],[2.49,.242,.17]);
    k.lantern(g(-1.529,2.935,1.523),.116,.362,'silk');
    k.beam('wood',g(-1.529,3.106,1.523),g(-1.529,3.43,1.523),.024);
  }
  roof(k,f,5.29,5.29,3.444,1.546,{style:'pyramid',kick:1.191,detail:1});
  roof(k,f,4.166,4.166,6.083,1.81,{style:'pyramid',kick:1.254,detail:1});
  k.post('tileEdge',f(0,7.829,0),.207,.213,8,.186);
  k.ball('tileLight',f(0,8.113,0),[.169,.19,.17],7,4);
  k.post('tileEdge',f(0,8.172,0),.105,.359,7,.013);
}

function dryBoat(k:YuKit,f:YFrame){
  // Diminishing stone courses and a tapering bow with undulating tile lines.
  const bow:P[]=[[-1.663,-1.841],[1.663,-1.841],[1.663,1.399],[1.241,2.026],[0,2.492],[-1.241,2.026],[-1.663,1.399]];
  k.slab('stone',bow.map(([x,z]):P=>{const p=f(x,0,z);return [p[0],p[2]];}),0,.442);
  for(let i=0;i<2;i++) {
    const h=(i+1)*.147;
    k.panel('stone',f,[0,h/2,-2.329+.326*i],[1.588,h,.34]);
  }
  for(const s of sides){
    k.post('wood',f(s*1.483,.44,1.291),.094,2.793,8);
    k.post('wood',f(s*1.483,.44,-1.604),.094,2.793,8);
    k.rail(f,[s*1.478,-1.586],[s*1.478,1.203],.441,.891,'wood','beauty');
    k.panel('wood',f,[s*1.482,2.995,-.159],[.198,.364,3.133]);
    k.lattice(f,[s*1.068,1.646,-1.615],.828,1.875,'grid','wood',null);
    k.post('wood',f(s*.652,.44,-1.615),.055,2.351,7);
  }
  fret(k,f,0,.539,1.299,2.796,.699);
  fret(k,f,0,2.511,1.299,2.796,.351);
  k.panel('wood',f,[0,3.046,1.291],[3.14,.349,.213]);
  k.panel('wood',f,[0,2.886,-1.604],[3.132,.663,.179]);
  for(let i=0;i<4;i++){
    const w=1.486-i*.194;
    k.line('granite',Array.from({length:12},(_,j)=>f(w*(2*j/11-1),.446,1.488+.15*i+.086*Math.sin(j*1.25))),.029);
  }
  roof(k,offset(f,0,0,-.164),4.837,4.662,3.219,1.375,{style:'xie',kick:.894,detail:1});
}

function rollingWall(k:YuKit,f:YFrame){
  const sample=(t:number,h:number,z:number)=>f(t,2.599+.294*Math.cos(t*1.844)+h,z);
  for(let i=-10;i<10;i++){
    const a=i*.251,b=(i+1)*.251;
    for(const z of [-.11,.11]) {
      k.quad('plaster',f(a,0,z),f(b,0,z),sample(b,0,z),sample(a,0,z));
    }
    k.beam('tile',sample(a,0,0),sample(b,0,0),.394,4,.137);
    k.beam('tileEdge',sample(a,.113,0),sample(b,.113,0),.233,4,.111);
  }
  for(const u of [-1.714,0,1.714]) {
    k.lattice(f,[u,1.679,.183],1.187,.991,'diamond','tile','shadow');
  }
  for(const s of sides){
    const t=2.51*s;
    k.quad('plaster',f(t,0,-.11),f(t,0,.11),sample(t,0,.11),sample(t,0,-.11));
  }
}

export function rockCourt(k:YuKit,f:YFrame):void {
  nineDragons(k,f);
  longevityStone(k,f);
  songcui(k,offset(f,8.992,0,-20.116));
  dryBoat(k,offset(f,9.164,0,-13.861));
  rollingWall(k,offset(f,14.734,0,-12.38,Math.PI));
  for(const [x,z,h] of [[7.256,-16.578,1.331],[7.246,-13.815,1.139],[10.831,-12.461,.887],
    [10.863,-17.553,1.464],[14.532,-13.193,1.332],[20.252,-13.423,1.705]]) {
    rock(k,f(x,h*.431,z),[.641,h*.568,.568],x+7560,1);
  }
  tree(k,f(13.945,0,-14.315),7.353,4.903,'camphor',8127);
  tree(k,f(21.248,0,-19.548),5.211,2.692,'bamboo',8101);
}
