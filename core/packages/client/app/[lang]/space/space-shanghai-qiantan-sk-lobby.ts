import { localFace, type Face, type Plan } from './space-shanghai-block';
import { doors, eastWall, frontWall, ground, pair, pi, rectPlan, type Sk } from './space-shanghai-qiantan-sk-kit';

const west = -21.85;
const screenZ = 13.566;
const entry = localFace(0,frontWall,0);
const jambs = [-5.55,-3.38,13.38,15.55];

function drum(k:Sk,x:number) {
  const {m,turn,disc} = k;
  const z=frontWall;
  const r=2.04;
  disc(m.frame,[x,.004,z],r+.074,.016,30);
  turn(m.steel,[x,3.14,z],[[0,0],[r+.1,0],[r+.1,.221],[r+.063,.269],[0,.269]],32);
  turn(m.light,[x,3.126,z],[[1.69,0],[1.75,0],[1.77,.022]],32);
  disc(m.steel,[x,0,z],.103,3.154);
  for (const a of [0,pi]) {
    const left=a-1.048,right=a+1.048;
    turn(m.clear,[x,0,z],[[r,.092],[r,3.072]],10,left,right);
    for (const y of [.018,3.062]) turn(m.steel,[x,y,z],[[r-.035,0],[r+.035,0],[r+.035,.082],[r-.035,.082]],10,left,right);
    for(const t of [left,a,right]) disc(m.steel,[x+r*Math.cos(t),.038,z+r*Math.sin(t)],.037,3.081,8);
  }
  for (let j=0;j<3;j++) {
    const t=pi*(.113+j*2/3);
    const f=localFace(x,z,t);
    k.pane(m.clear,f,.069,r-.047,.092,3.087);
    for(const y of [.094,1.038,3.061]) m.steel.strut(f(.071,y),f(r-.042,y),.044);
    m.steel.strut(f(r-.043,.097),f(r-.043,3.084),.055);
    m.steel.strut(f(1.476,.767,.076),f(1.476,1.323,.076),.038,8);
    for(const y of [.794,1.285]) m.steel.strut(f(1.476,y),f(1.476,y,.076),.031);
  }
}

function threshold(k:Sk) {
  const {m,panel,pane,box,badge} = k;
  // Two revolving doors and two clear side openings in the same plane.
  // Both bypass leaves are held parallel to their adjacent fixed lights.
  const fixed = (a:number,b:number) => {
    pane(m.clear,entry,a,b,.037,4.53);
    const n=Math.ceil((b-a)/2.25);
    for(let j=0;j<=n;j++) panel(m.steel,entry,a+(b-a)*j/n,2.263,0,.051,4.534,.101);
    panel(m.steel,entry,(a+b)/2,.043,0,b-a,.083,.118);
    panel(m.reveal,entry,(a+b)/2,3.425,0,b-a,.059,.099);
  };
  fixed(west,jambs[0]);
  fixed(jambs[1],doors[0]-2.04);
  fixed(doors[0]+2.04,3.79);
  fixed(6.21,doors[1]-2.04);
  fixed(doors[1]+2.04,jambs[2]);
  fixed(jambs[3],eastWall);
  for(const x of doors) {
    drum(k,x);
    pane(m.clear,entry,x-2.04,x+2.04,3.417,4.52);
    panel(m.steel,entry,x,3.467,0,4.065,.109,.167);
  }
  for(const d of pair) {
    const x=5+d*9.465, wing=5+d*10.498;
    pane(m.clear,entry,x-1.085,x+1.085,3.136,4.533);
    panel(m.steel,entry,x,3.149,0,2.173,.133,.179);
    panel(m.frame,entry,x,3.418,.073,.553,.188,.041);
    panel(m.service,entry,x,3.413,.108,.362,.064,.02);
    pane(m.clear,entry,Math.min(wing,wing+d*1.895),Math.max(wing,wing+d*1.895),.035,3.05,-.144);
    panel(m.steel,entry,wing,1.53,-.144,.069,3.059,.052);
    panel(m.steel,entry,wing+d*.09,1.12,-.229,.035,.627,.042);
    box(m.frame,x,.009,24.437,2.089,.021,3.08);
  }
  panel(m.black,entry,5,2.29,.04,2.413,4.58,.69);
  badge(entry,5,2.324,.391,.774);
  panel(m.black,entry,18.05,2.252,.09,2.287,4.51,.61);
  panel(m.light,entry,18.05,3.366,.411,.557,.371,.043);
  panel(m.black,entry,-8.05,2.262,.08,2.174,4.554,.6);
  // Bronze-tinted folded canopy: solid top, stainless edges and a dark
  // slotted underside, broad enough to cover both bypass thresholds.
  box(m.black,5,4.763,26.625,22.746,.442,9.629);
  box(m.reveal,5,5.036,26.642,22.842,.194,9.714);
  box(m.steel,5,4.864,31.528,22.861,.539,.09);
  box(m.light,5,4.51,31.155,22.391,.046,.093);
  for(let j=0;j<69;j++) {
    const x=-6.19+.329*j;
    box(m.steel,x,4.534,26.63,.102,.043,9.349);
    if (j%7===2) box(m.light,x+.107,4.505,27.07,.064,.034,5.432);
  }
}

// A single LED image interpreted as geometry. The blue sky, broken cloud
// edges and diving cetacean appear in the public arrival-hall photographs.
// The planes sit in a shallow black tray, below the ceiling blades.
function ledWall(k:Sk) {
  const {m,box,pane,facePlate,disc} = k;
  box(m.black,0,5.507,13.412,20.098,10.368,.295);
  pane(m.screen,ground,-9.9,9.9,.456,10.556,screenZ);
  const art=(path:Plan,out:number,mat=m.haze) => {
    // Corner-cut the cloud and fin contours. Keep clipped screen edges
    // and the tip of the tail crisp at close viewing distance.
    for(let pass=0;pass<2;pass++) {
      const softened:Plan=[];
      path.forEach(([x,y],i)=>{
        if (Math.abs(x)>9.88 || y<=.464 || y>=10.54 || (x===4.83 && y===8.78)) {
          softened.push([x,y]);
          return;
        }
        for(const side of pair) {
          const [u,v]=path[(i+path.length+side)%path.length];
          softened.push([x*.76+u*.24,y*.76+v*.24]);
        }
      });
      path=softened;
    }
    facePlate(mat,ground,path,screenZ+out);
  };
  art([[-9.9,.46],[9.9,.46],[9.9,1.26],[8.64,1.39],[7.89,1.15],[6.02,1.24],[5.7,1.53],[4.06,1.18],
    [3.62,1.24],[2.94,1.51],[2.46,1.48],[1.85,1.83],[1.23,1.67],[.63,2.01],[.1,1.98],
    [-.57,1.81],[-1.07,2.06],[-1.87,2.07],[-2.46,2.52],[-3.5,2.38],[-4.41,2.82],[-5.1,3.51],
    [-5.8,3.63],[-6.48,3.48],[-7,3.74],[-7.72,3.44],[-8.37,3.25],[-8.66,3.53],[-9.9,3.38]],.018);
  art([[-9.9,.46],[3.16,.46],[1.72,.65],[.6,.69],[-.54,.92],[-1.94,.82],[-3.49,1.34],[-4.72,1.21],
    [-5.83,1.74],[-6.83,1.74],[-7.86,2.34],[-9.31,2.18],[-9.9,2.67]],.025,m.light);
  art([[-9.89,8.72],[-8.3,9.15],[-7.89,9.62],[-7.11,9.99],[-6.7,9.81],[-5.49,10.114],[-4.77,10.55],[-9.89,10.55]],.014);
  art([[5.74,2.85],[6.54,3.22],[6.78,3.89],[7.54,4.17],[8.05,3.83],[8.71,3.9],[9.29,3.44],[9.9,3.53],[9.9,2.91]],.014);
  art([[-4.79,5.12],[-4.31,5.43],[-3.83,5.54],[-2.92,6.65],[-1.8,7.44],[-.78,7.79],
    [-.03,7.93],[.87,8.76],[1.46,8.858],[1.02,8.41],[1.053,7.901],[2.46,7.64],[3.84,7.75],
    [4.12,8.31],[4.83,8.78],[4.605,7.704],[5.49,7.37],[6.11,6.79],[5.21,6.942],[4.39,7.012],
    [3.676,7.225],[2.045,7.142],[.881,6.816],[-.05,6.488],[.55,5.68],[.68,5.04],
    [-.133,5.479],[-1.361,6.089],[-2.259,5.78],[-3.25,5.208],[-3.58,5.209],[-4.63,4.94]],.037,m.frame);
  art([[-4.568,5.095],[-3.31,5.466],[-2.33,6.289],[-1.484,6.628],[-.416,6.999],[1.239,7.258],[2.886,7.293],
    [1.021,6.889],[-.32,6.511],[-1.46,6.164],[-2.35,5.885],[-3.33,5.266]],.051);
  for(let i=0;i<=8;i++) {
    const x=-9.68+2.42*i;
    disc(m.steel,[x,.002,14.32],.139,.035);
    disc(m.steel,[x,.03,14.32],.021,.716,8);
    disc(m.black,[x,.738,14.32],.037,.043,8);
    if(i!==8) m.frame.strut([x,.734,14.32],[x+2.42,.734,14.32],.012);
  }
}

function bouquet(k:Sk,x:number,z:number) {
  const {m,turn}=k;
  turn(m.wall,[x,1.058,z],[[.096,0],[.161,.167],[.147,.342],[.126,.371],[.074,.383]],10);
  for(let i=0;i<13;i++) {
    const t=i*2.4,r=.114+.017*(i%6);
    const u=x+r*Math.cos(t),v=z+r*Math.sin(t),h=1.608+.047*(i%4);
    m.leaves.strut([x,1.409,z],[u,h,v],.009);
    const a:[number,number,number]=[u,h,v];
    m.leaves.triangle([x,1.468,z],[u+.077,h-.089,v+.1],[u+.112,h-.116,v-.054]);
    turn(m.cherry,a,[[.015,-.041],[.066,.004],[.06,.045],[0,.035]],5);
  }
}

function desk(k:Sk,d:number) {
  const {m,box,slab,panel,text}=k;
  const x=d*12.044;
  const profile:Plan=[[-2.07,-1.215],[-1.269,-1.215],[-1.269,-.471],[1.954,-.471],[2.081,-.411],
    [2.132,-.324],[2.132,.384],[2.038,.473],[-1.94,.473],[-2.037,.408],[-2.07,.311]];
  // Desks return around each corner of the screen, on a slim recessed toe.
  const at=(s:number):Plan=>profile.map(([a,b])=>[x+s*a*d,14.974+s*b]);
  slab(m.black,at(.923),.108,.111);
  slab(m.steel,at(1),1.03,.936);
  slab(m.wall,at(1.011),1.059,.04);
  if(d===1) text(m.frame,ground,'CONCIERGE',[x+.99,.801,15.46],1.195,.134,.012);
  bouquet(k,x-d*.813,14.981);
  box(m.frame,x,1.102,14.894,.239,.083,.171);
  box(m.steel,x,1.209,14.862,.069,.267,.066);
  box(m.frame,x,1.342,14.858,.557,.341,.048);
  box(m.screen,x,1.345,14.889,.501,.279,.011);
  panel(m.clear,ground,x+d*.818,1.213,14.972,.211,.302,.046);
  panel(m.wall,ground,x+d*.818,1.205,14.994,.193,.238,.014);
  panel(m.cherry,ground,x+d*.819,1.269,15.005,.108,.047,.013);
}

function access(k:Sk,d:number) {
  const {m,box,disc,panel,pane} = k;
  const lane=1.189;
  const z=7.19;
  for(let j=0;j<6;j++) {
    const x=d*(14.201+lane*j);
    box(m.frame,x,.04,z,.218,.074,1.384);
    box(m.steel,x,.514,z,.201,.919,1.346);
    for(const end of pair) {
      disc(m.steel,[x,.075,z+end*.661],.1,.887,10);
      box(m.service,x,.849,z+end*.77,.071,.083,.014);
    }
    box(m.black,x,.991,z,.209,.046,1.397);
    box(m.service,x,.998,z+.688,.167,.031,.039);
    box(m.frame,x,1.132,z+.46,.036,.235,.039);
    box(m.black,x,1.279,z+.456,.144,.209,.033);
    box(m.haze,x,1.292,z+.477,.117,.135,.009);
    // Retract the glass paddles on the central pair of lanes.
    if(j!==5 && j!==2) {
      for(const s of pair) {
        const u=x+d*(.5*lane+s*.271);
        pane(m.clear,ground,u-.224,u+.224,.324,1.121,z+.013);
        panel(m.steel,ground,u,.345,z+.01,.44,.025,.031);
      }
    }
  }
  const bank: Face=localFace(d*13.452,8.731,-d*pi/2);
  panel(m.black,bank,0,1.334,.063,.894,1.874,.093);
  panel(m.screen,bank,0,1.362,.115,.793,1.618,.021);
  for(let j=0;j<7;j++) panel(m.haze,bank,-.091,1.861-.183*j,.137,.477,.049,.012);
}

function liftHall(k:Sk) {
  const {m,box,panel,text}=k;
  const north=-.512, south=3.362;
  box(m.floor,0,6.075,north-3.895,26.889,12.175,7.79);
  box(m.floor,0,6.078,south+4.979,26.894,12.178,9.958);
  box(m.wall,0,8.03,1.43,26.887,8.498,3.909);
  for (const d of pair) {
    const f=localFace(0,d===1?north:south,d===1?0:pi);
    for (let j=0;j<6;j++) {
      const x=3.22*(j-2.5);
      panel(m.frame,f,x,1.489,.047,2.088,2.964,.081);
      panel(m.steel,f,x,1.477,.103,1.883,2.935,.066);
      panel(m.frame,f,x,1.492,.147,.023,2.93,.021);
      panel(m.black,f,x,3.193,.072,.315,.217,.067);
      panel(m.mango,f,x,3.19,.111,.031,.151,.014);
      panel(m.steel,f,x+1.329,1.134,.074,.138,.386,.042);
    }
    const signZ=5.702;
    const f2=localFace(13.452*d,signZ,-d*pi/2);
    text(m.frame,f2,d>0?'56-67':'41-55',[0,3.13,.038],1.673,.36,.023);
    // Keep both jambs on the core wall and the through corridor clear.
    panel(m.steel,f2,(signZ-south-.22)*d,6.037,.044,.35,12.058,.124);
  }
  for(let i=0;i<11;i++) {
    const x=(i-5)*2.404;
    box(m.frame,x,3.754,1.419,.134,.092,3.814);
    box(m.light,x,3.699,1.423,.074,.045,3.64);
  }
}

function ceiling(k:Sk) {
  const {m,box}=k;
  box(m.wall,1.256,12.219,8.155,46.255,.238,32.918);
  // Chevron blades and the warm ribbon behind each blade are at separate
  // depths. The centre seam is staggered down the 12.1 m entrance hall.
  for (let i=0;i<72;i++) {
    const x=-18.01+i*.537;
    for (const d of pair) {
      const a=17.581, b=d<0?13.366:21.798;
      m.reveal.strut([x,11.968,a],[x-3.618,11.968,b],.182,4,.222);
      m.light.strut([x+.085,11.843,a],[x-3.533,11.843,b],.076,4,.031);
    }
  }
  for(const d of pair) {
    for(let j=0;j<9;j++) {
      const x=d*(14.03+j*.902);
      const h=d===1?10.716:10.241;
      box(m.reveal,x,h,-.38,.276,.358,24.682);
      box(m.light,x,h-.206,-.38,.108,.058,24.561);
    }
    box(m.wall,d*17.74,11.56,1.894,8.55,1.59,22.778);
    for(const z of [-5,1.41,7.18]) {
      box(m.steel,d*13.731,10.124,z,.096,1.265,.115);
      box(m.light,d*13.735,9.554,z,.166,.125,.161);
    }
  }
}

export function lobby(k:Sk) {
  const {m,box,pane,panel}=k;
  // Continuous flooring serves both entrance paths and the through corridor.
  k.slab(m.floor,rectPlan(west,eastWall,-8.323,frontWall),0,.171);
  box(m.floor,1.24,6.025,-8.344,46.3,12.144,.143);
  box(m.floor,west-.054,6.027,8.156,.124,12.154,32.985);
  const endWall=localFace(west,17.565,-pi/2);
  for (const y of [2.13,5.022]) {
    panel(m.reveal,endWall,0,y,.035,1.68,2.693,.06);
    panel(m.plant,endWall,0,y,.073,1.593,2.627,.045);
  }
  // White return of the soffit, folded diagonally into the end wall
  // where the shallower entrance fascia meets the high slatted ceiling.
  m.wall.triangle(endWall(-4.23,4.715,.131),endWall(4.214,8.615,.131),endWall(-4.23,9.116,.131));
  m.reveal.strut(endWall(-4.23,4.712,.124),endWall(4.209,8.612,.124),.083);
  m.light.strut(endWall(-4.23,4.618,.115),endWall(4.211,8.518,.115),.061);
  box(m.wall,1.232,8.361,23.415,46.285,7.72,3.254);
  box(m.steel,1.25,4.542,23.227,46.25,.145,2.938);
  box(m.light,1.25,4.443,21.897,46.07,.068,.079);
  box(m.frame,1.25,4.661,21.778,46.234,.213,.091);
  const east = localFace(eastWall,0,-pi/2);
  // Face u runs northwards along the east elevation.
  pane(m.clear,east,-frontWall,8.297,0,4.55);
  for(let j=0;j<14;j++) panel(m.steel,east,-frontWall+2.494*j,2.293,0,.051,4.593,.106);
  box(m.wall,23.46,8.314,6.772,3.476,7.655,30.1);
  for (const d of pair) {
    box(m.black,d*13.36,6.047,13.214,.476,12.093,.364);
    box(m.frame,d*10.112,5.987,13.421,.178,11.973,.145);
    for(const t of [-1,1]) {
      box(m.black,d*11.591,3.831+t*.051,13.592,.242,.198,.289);
      k.disc(m.steel,[d*11.597,3.674,13.61+t*.185],.072,.185,8);
    }
  }
  threshold(k);
  liftHall(k);
  ledWall(k);
  for(const d of pair) {
    desk(k,d);
    access(k,d);
  }
  ceiling(k);
}
