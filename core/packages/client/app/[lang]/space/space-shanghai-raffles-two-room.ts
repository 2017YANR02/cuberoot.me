import { localFace } from './space-shanghai-block';
import { eastBay, edge, feast, hallX, jamb, room1, room2, room3, tau, type Du } from './space-shanghai-raffles-two-kit';

// These are the clear panes in the two openings at local tower elevation
// 231.38..234.62. The structural ribs, perimeter bands and outboard rails
// stay on the original tower. Only the interior glazing bead is added here.
function riverWindows(k: Du) {
  const {m,box,mesh}=k;
  const skew = (.0398 / Math.hypot(11.1,31.6));
  const front=localFace(0,.037,0);
  const side=localFace(.036,0,Math.PI/2-skew);
  for (const item of [
    {f:front,a:.426,b:edge,posts:Array.from({length:24},(_,i)=>jamb(i+1))},
    {f:side,a:.0655,b:eastBay*6+.0655,posts:Array.from({length:7},(_,i)=>i*eastBay+.0655)},
  ]) {
    const {a,b,f,posts}=item, mid=(a+b)/2;
    mesh(m.clear).quad(f(a,.026),f(b,.026),f(b,3.279),f(a,3.279));
    const d=f===front?1:-1;
    box(m.nero,mid,.177,.046*d,b-a+.032,.355,.115,f);
    box(m.bronze,mid,.364,.061*d,b-a+.035,.031,.152,f);
    for (const y of [.728,2.612,3.204]) {
      box(m.bronze,mid,y,.033*d,b-a+.034,.048,.08,f);
      box(m.brass,mid,y+.018,.079*d,b-a+.032,.009,.019,f);
    }
    for (const x of posts) {
      box(m.iron,x,1.765,.031*d,.066,2.896,.083,f);
      box(m.bronze,x,1.796,.086*d,.052,2.846,.037,f);
    }
    box(m.wall,mid,3.192,.17*d,b-a+.034,.137,.225,f);
    box(m.warm,mid,3.118,.218*d,b-a+.036,.012,.036,f);
  }
  box(m.iron,.232,1.63,.214,.414,3.27,.39);
  box(m.bronze,.24,1.633,.417,.397,3.244,.024);
  box(m.bronze,.446,1.633,.22,.026,3.245,.385);
  // The structural pier has a recessed black control screen and brushed sill.
  box(m.wall,.485,1.613,5.343,.865,3.24,1.128);
  box(m.bronze,.924,1.435,5.343,.021,.515,.292);
  box(m.shadow,.939,1.435,5.343,.012,.478,.251);
  box(m.iron,.488,.116,5.35,.891,.232,1.141);
  for(const z of [4.782,5.905]) box(m.bronze,.927,1.675,z,.022,2.96,.021);
  box(m.wall,.107,1.637,11.60,.126,3.28,3.943);
}

function inlays(k:Du) {
  const {m,box,mesh}=k;
  // Gold and cream wedges meet at the four-way joints of the dark stone.
  // Their tops are inset just above the floor to avoid shared depth.
  box(m.nero,(edge+.10)/2,-.084,6.84,edge+.04,.168,13.605);
  box(m.ceiling,(edge+.10)/2,3.377,6.84,edge+.04,.193,13.605);
  const tile=1.326;
  for(let i=0;i<28;i++)for(let j=0;j<10;j++) {
    const x=.523+(i+.5)*tile,z=.21+(j+.5)*tile;
    if(x>room1 && x<room3 && z<7.8) continue;
    for(let side=0;side<4;side++) {
      const f=localFace(x,z,side*Math.PI/2);
      const c=tile/2;
      mesh(m.onyx).quad(f(-c,.002,-c),f(0,.002,-.078),f(0,.002,-.169),f(-c+.117,.002,-c));
      mesh(m.onyx).quad(f(c-.117,.002,-c),f(0,.002,-.169),f(0,.002,-.078),f(c,.002,-c));
      mesh(m.marble).quad(f(-c+.162,.002,-c),f(-.065,.002,-.253),f(-.065,.002,-.293),f(-c+.206,.002,-c));
    }
  }
  // A narrow cream band runs along the cellar and the return wall.
  for(const z of [.184,13.514])box(m.marble,19.135,.002,z,37.87,.008,.228);
  for(const x of [.272,edge-.156])box(m.marble,x,.0024,6.854,.201,.009,13.071);
  for(const [a,b] of [[room1,room2],[room2,room3]]) {
    box(m.rug,(a+b)/2,.01,3.933,b-a-.166,.022,7.747);
    for(const d of [-1,1]) {
      box(m.sand,(a+b)/2,.022,3.927+d*3.6,b-a-.587,.005,.046);
      box(m.sand,(a+b)/2+d*((b-a)/2-.316),.0225,3.929,.041,.005,7.125);
    }
  }
}

function partitions(k:Du) {
  const {m,box,disk}=k;
  const slab=(x1:number,x2:number,z:number)=>{
    const x=(x1+x2)/2,w=x2-x1;
    box(m.marble,x,1.65,z,w,3.3,.131);
    for(const sign of [-1,1]) {
      box(m.iron,x,.059,z+sign*.073,w,.12,.02);
      box(m.bronze,x,.139,z+sign*.077,w,.019,.024);
      const n=Math.ceil(w/1.428);
      for(let j=1;j<n;j++)box(m.bronze,x1+w*j/n,1.602,z+sign*.069,.016,2.912,.014);
    }
  };
  // Pearlescent twin leaves fold away into each room. The stationary
  // clearance through all three private rooms is at least 1.6 metres.
  function doors(x:number,z:number,width:number) {
    box(m.wall,x,2.944,z,width,.697,.133);
    box(m.bronze,x,2.598,z,width+.085,.059,.221);
    for(const d of [-1,1]){
      const side=x+d*width/2;
      box(m.bronze,side,1.304,z,.052,2.605,.223);
      box(m.iron,side-d*.087,1.293,z-width/4,.101,2.549,width/2-.059);
      box(m.sand,side-d*.145,1.342,z-width/4,.025,2.271,width/2-.127);
      box(m.brass,side-d*.162,1.302,z-width/2+.098,.018,2.436,.021);
      const handle=side-d*.239;
      box(m.bronze,handle,1.21,z-width/2+.191,.039,.694,.043);
      for(const y of [.918,1.501])box(m.bronze,handle+d*.041,y,z-width/2+.191,.089,.032,.032);
    }
  }
  for(const [x,deep] of [[room1,9.8],[room2,7.86],[room3,7.88],[edge,13.653]]) {
    box(m.wall,x,1.646,deep/2+.049,.151,3.293,deep-.035);
    for(const sign of [-1,1]) {
      box(m.iron,x+sign*.078,.086,deep/2+.054,.038,.155,deep-.061);
      box(m.bronze,x+sign*.088,3.101,deep/2+.05,.043,.026,deep-.072);
      for(let n=1;n<deep/1.372;n++)box(m.bronze,x+sign*.081,1.632,n*1.372,.016,2.927,.012);
    }
  }
  for(const [x,start,end,z,w] of [
    [9.672,.165,room1,9.824,2.138],
    [13.89,room1,room2,7.896,1.968],
    [22.378,room2,room3,7.896,2.056],
  ]){
    slab(start,x-w/2,z);slab(x+w/2,end,z);doors(x,z,w);
  }
  slab(hallX-2.502,hallX+2.502,7.855);
  for(const d of [-1,1]){
    const x=hallX+d*3.639;
    box(m.marble,x,2.963,7.844,2.274,.658,.155);
    for(const offset of [-1,1])box(m.bronze,x+offset*1.103,1.348,7.84,.048,2.699,.229);
    box(m.brass,x,2.657,7.84,2.198,.044,.228);
  }
  slab(.148,hallX-1.535,13.579);slab(hallX+1.535,edge,13.579);
  // Only the elevator-side threshold is included. The service areas
  // beyond the restaurant are not observable in the published material.
  for(const d of [-1,1]) {
    const x=hallX+d*1.47;
    box(m.marble,x,1.655,14.426,.162,3.324,1.879);
    box(m.bronze,x-d*.094,1.68,13.528,.03,3.181,.076);
  }
  box(m.marble,hallX,-.069,14.483,2.861,.142,1.779);
  box(m.ceiling,hallX,3.314,14.483,2.885,.166,1.77);
  box(m.iron,hallX,1.66,15.296,2.894,3.31,.139);
  for(const d of [-1,1]) {
    box(m.bronze,hallX+d*.614,1.39,15.211,1.209,2.769,.057);
    box(m.iron,hallX+d*.612,.021,15.176,1.19,.041,.026);
  }
  // Screen the back-of-house approach at the far end of the tea lounge.
  box(m.marble,8.172,1.629,11.706,.151,3.306,3.728);
  for(const d of [-1,1]){
    const z=11.693+d*.477;
    box(m.wood,8.267,1.387,z,.046,2.733,.938);
    box(m.bronze,8.297,1.394,z-d*.418,.025,2.619,.019);
    box(m.brass,8.356,1.226,z-d*.34,.085,.28,.024);
    box(m.bronze,8.268,1.486,11.693+d*1.281,.018,2.788,.019);
  }
  box(m.iron,8.276,2.803,11.693,.072,.028,2.126);
  // Private dining ceiling coves and discreet recessed fixtures.
  for(const [x,z,r] of [[feast[0],feast[1],2.633],[hallX,3.711,2.746],[16.678,3.366,1.904],[24.636,3.366,1.904]]) {
    disk(m.wall,x,3.257,z,r,.081,40);
    disk(m.ceiling,x,3.212,z,r-.074,.036,40);
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      k.ceilingLight(x+(r-.263)*Math.sin(a),z+(r-.263)*Math.cos(a),3.189);
    }
  }
  for(let x=1.149;x<edge-.5;x+=2.657)for(const z of [1.012,6.945,12.845]) {
    if(z>12 && (x<8.3 || x>13.5&&x<22.5 || x>30))continue;
    k.ceilingLight(x,z,3.277);
  }
  // Long shadow gaps above the perimeter reveal and supply air slots.
  for(let i=0;i<8;i++) {
    const x=2.832+i*4.571;
    box(m.wall,x,3.24,.594,3.145,.088,.289);
    for(const dz of [-.035,.035])box(m.iron,x,3.19,.591+dz,2.631,.016,.024);
  }
}

export function diningPlan(k:Du) {
  inlays(k);
  riverWindows(k);
  partitions(k);
}
