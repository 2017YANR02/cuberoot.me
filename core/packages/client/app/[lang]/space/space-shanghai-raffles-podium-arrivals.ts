import { length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { at, run, second, turn, type Podium } from './space-shanghai-raffles-podium-kit';

const paving=.182;

export function bench(k:Podium,f:Face,y:number,w:number) {
  const {box,m}=k;
  for(const sign of [-1,1])box(f,sign*(w/2-.291),y+.204,0,.157,.407,.449,m.graphite);
  box(f,0,y+.415,0,w,.102,.521,m.timber);
  box(f,0,y+.711,-.251,w,.242,.084,m.timber);
  for(const sign of [-1,1])box(f,sign*(w/2-.281),y+.578,-.217,.05,.41,.059,m.graphite);
}

export function planeTree(k:Podium,f:Face,y:number,t:number,seed:number) {
  const {oval,m,mesh}=k;
  mesh(m.walnut).strut(f(0,y-.04),f(0,y+t*.607),t*.038,6);
  for(let j=0;j<3;j++) {
    const a=seed*2.77+2.094*j,dx=Math.cos(a)*.17*t,dz=Math.sin(a)*.17*t;
    const base=y+t*(.645+j*.063),w=t*(.187+(seed%3)*.029);
    mesh(m.walnut).strut(f(0,y+t*(.421+j*.06)),f(dx,base,dz),t*.024);
    oval(f(dx,base,dz),w,t*.21,w*.94,j===2?m.turf:m.leaves);
  }
  oval(f(0,y+t*.851),t*.191,t*.22,t*.199,m.leaves);
}

function plantedSeat(k:Podium,f:Face,w:number,seed:number) {
  const {m,box}=k;
  const y=paving;
  box(f,0,y+.205,0,w,.411,2.058,m.limestone);
  box(f,0,y+.511,-.172,w-.329,.278,1.317,m.leaves);
  box(f,0,y+.453,.813,w-.321,.113,.526,m.timber);
  box(f,0,y+.316,1.033,w-.463,.046,.033,m.honey);
  planeTree(k,f,y+.462,4.65+.374*(seed%4),seed);
}

function streetLantern(k:Podium,f:Face) {
  const {m,box}=k;
  box(f,0,2.916,0,.124,5.62,.128,m.graphite);
  box(f,0,5.723,.389,.214,.169,1.017,m.graphite);
  box(f,0,5.628,.542,.15,.031,.627,m.opal);
  box(f,0,.382,0,.247,.442,.249,m.pavingDark);
}

// The mapped service loop runs under the north elevation. Leave both roads
// intact and keep all columns, platforms and seats between their edges.
function terminalHall(k:Podium) {
  const {terminal,m,mesh,box,face}=k;
  const rear=run(terminal[3],terminal[4]);
  const span=length(terminal[3],terminal[4]);
  const deck=localFace(5.68,-65.54,-.069);
  box(rear,0,paving/2,2.721,span,paving,5.442,m.paving);
  box(rear,0,paving+.004,5.176,span-.045,.008,.144,m.bronze);
  box(deck,0,.084,0,77.129,.168,4.282,m.paving);
  for(const s of [-1,1])box(deck,0,.173,s*1.949,77.047,.01,.123,m.bronze);
  const post=(f:Face,x:number,d:number)=>{
    const high=second-.763;
    box(f,x,high/2,d,1.033,high,1.105,m.ivory);
    box(f,x,.565,d,1.116,.929,1.183,m.pavingDark);
    box(f,x,high-.097,d,1.214,.234,1.425,m.steel);
  };
  for(let i=0;i<7;i++) {
    const x=12*(i-3);
    post(deck,x,0);
    post(rear,x===12?17.81:x,4.015);
    // Multi-line bus stop totem next to the column, clear of both lanes.
    if(i===6)continue;
    const f=turn(deck,x+1.634,0,Math.PI);
    box(f,0,1.493,0,1.107,2.666,.166,m.graphite);
    face(f,-.471,.471,.487,2.715,.087,m.ivory);
    face(f,-.451,.451,2.208,2.697,.091,m.mint);
    for(let j=0;j<5;j++) {
      const y=2.03-j*.297;
      face(f,-.379,.291,y-.047,y,.1,m.graphite);
      face(f,-.379,.073,y-.123,y-.089,.101,m.pavingDark);
    }
    bench(k,turn(deck,x+6.81,.537),.168,3.75);
    // A shallow glazed waiting room behind the double-sided platform.
    // The central bay stays open all the way to the shopping entrance.
    if(i!==2){
      const cabin=turn(deck,x+6.65,-1.013,Math.PI);
      box(cabin,0,2.038,0,8.863,3.774,1.541,m.glass);
      box(cabin,0,4.037,.018,9.189,.362,1.887,m.pavingDark);
      box(cabin,0,3.893,.913,8.946,.086,.094,m.honey);
      for(let j=-2;j<=2;j++) {
        box(cabin,j*1.687,2.023,.787,.073,3.712,.083,m.steel);
      }
    }
    box(rear,x+6.074,8.336,2.722,7.808,.238,.466,m.opal);
    box(deck,x+5.952,8.279,-.742,6.691,.188,.25,m.opal);
  }
  const canopy=run(k.p[36],k.p[0]);
  for(let j=-3;j<=3;j++)post(canopy,j*10.98,.131);
  for(const z of [-.61,.703]) {
    mesh(m.steel).strut(deck(-38.103,8.011,z),deck(38.103,8.011,z),.108);
  }
  // A light ribbon along the mouths of both bays.
  for(const d of [-.695,-7.168])box(canopy,0,8.402,d,100.681,.121,.232,m.honey);
  // Paved approach and pedestrian crossing. It sits 6 mm above the two
  // existing road surfaces and leaves enough width to pass the stop flags.
  const street=localFace(4.626,-80.711,-.025);
  box(street,0,paving/2,0,81.139,paving,5.179,m.paving);
  for(const x of [-34,-19,6,20,35]) {
    const f=turn(street,x,-.89);
    box(f,0,paving+.236,0,9.813,.481,1.601,m.leaves);
    planeTree(k,f,paving+.274,4.792,Math.abs(x));
  }
  box(at,-3.372,.008,-66.572,2.064,.016,24.912,m.pavingDark);
  for(const z of [-70.139,-59.869])for(let j=-3;j<=3;j++) {
    box(at,-3.372,.019,z+j*.619,1.977,.006,.273,m.paving);
  }
}

function plazas(k:Podium) {
  const {p,w,e,south,inset,g,m,box,mesh}=k;
  const pad=(points:Plan)=>g.extrude({points},0,paving,m.paving);
  // The OSM ring takes a detour around the west tower's open forecourt.
  // It is paving only. Stop at the same setback as the party wall.
  pad([w[0],...p.slice(11,17),south[0],w[1]]);
  pad([...p.slice(16,21),...inset,e[9],[78.63,55.97],[74.42,80.63],
    [55.582,95.111],[-51.62,92.93],[-62.743,84.114]]);
  pad([...p.slice(25),[67.97,-86.73],[95.318,-88.18],[123.33,-69.159],
    [129.21,-32.55],[121.33,-16.148],[108.682,-8.96]]);
  pad([...p.slice(0,9),[-103.12,-13.48],[-112.68,-34.686],[-111.21,-64.87],
    [-95.65,-81.467],[-64.946,-82.673]]);
  // Pale joints, drainage bands and illuminated stone benches line the
  // approach. The axis through each doorway stays open.
  const entries=[run(p[3],p[4]),run(p[17],p[18]),run(p[30],p[31]),run(inset[1],inset[2])];
  for(const [i,f] of entries.entries()){
    const depth=[10.25,12.98,18.53,16.75][i];
    for(const s of [-1,1]) {
      const dx=s*(i===1?2.16:2.931);
      box(f,dx,paving+.009,depth/2,.165,.018,depth,m.pavingDark);
      for(let j=2;j<depth/2;j+=2) {
        const v=j*2;
        box(f,s*1.027,paving+.003,v,2.017,.006,.207,m.limestone);
      }
    }
    for(let j=-2;j<=2;j++) {
      const x=.688*j;
      mesh(m.pavingDark).quad(f(x-.166,paving+.007,1.48),f(x-.166,paving+.007,1.568),
        f(x+.166,paving+.007,1.568),f(x+.166,paving+.007,1.48));
    }
  }
  const beds=[
    [-102.31,-53.09,2.11,7.463],[-94.6,-70.45,2.265,8.082],[-106.68,-32.22,-1.69,6.647],
    [-80.51,24.53,.65,11.45],[-70.76,32.32,.65,10.87],[-68.13,65.51,-.556,8.139],
    [-54.242,81.31,-.507,7.84],[-24.182,86.213,.018,9.113],[1.39,86.79,.018,14.4],
    [31.137,87.73,.018,11.68],[52.484,88.52,-.131,8.52],[71.3,66.58,-.879,8.281],
    [106.862,-73.713,-1.801,6.958],[117.927,-55.569,-1.678,6.976],
    [122.146,-36.819,-1.78,8.042],[113.259,-19.877,-.814,8.125],[88.864,-84.713,3.141,10.8],
  ];
  beds.forEach(([x,z,a,w],i)=>{
    const f=localFace(x,z,a);
    plantedSeat(k,f,w,i);
    if(i%2)streetLantern(k,turn(f,w*.385,1.414));
  });
  const drive=run(p[19],p[20]);
  for(let j=-7;j<=7;j++) {
    const x=j*5.48;
    box(drive,x,paving+.004,5.47,.062,.008,10.46,m.pavingDark);
  }
  const edge=run(w[0],w[1]);
  for(const d of [5.613,6.047,15.52,26.9]){
    const a=planPoint(edge,-25.111,d),b=planPoint(edge,16.113,d);
    box(run(a,b),0,paving+.008,0,length(a,b),.016,.223,m.pavingDark);
  }
}

export function arrivals(k:Podium) {
  terminalHall(k);
  plazas(k);
}
