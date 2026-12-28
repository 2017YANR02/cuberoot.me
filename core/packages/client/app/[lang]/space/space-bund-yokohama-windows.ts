import { planPoint, type Plan } from './space-shanghai-block';
import { axisPitch, directions, eastOrder, elevation, sideBay, sideSill, signSill, type FaceKit, type Kit } from './space-bund-yokohama-kit';
import { mask } from './space-bund-yokohama-order';

function grille(k: Kit, x: number, y: number, z: number) {
  const { m, box, pane, rim, ring, medal, bar } = k;
  box(x,y,z,1.977,1.492,.12,m.iron);
  rim(x,y,z+.045,1.859,1.337,.062,.067,m.alloy);
  pane(x,y,z+.069,1.712,1.173,m.reveal);
  rim(x,y,z+.063,1.657,1.092,.035,.061,m.iron);
  medal(x,y,z+.135,.365,.365,.071,m.iron,16);
  ring(x,y,z+.164,.302,.302,.031,.054,m.alloy,16);
  for (let j=0;j<10;j++) {
    const a = j*Math.PI/5;
    const p = Math.cos(a), q = Math.sin(a);
    bar([x+.101*p,y+.101*q,z+.192],[x+.24*p,y+.24*q,z+.192],.024,m.alloy);
  }
  medal(x,y,z+.221,.102,.102,.058,m.reveal,8);
  for (const s of directions) {
    const u = x+s*.511;
    ring(u,y+.01,z+.077,.104,.097,.028,.074,m.alloy,10);
    for (const t of directions) {
      bar([u+s*.03,y+.061*t,z+.108],[u+s*.249,y+.286*t,z+.108],.05,m.iron);
      bar([u+s*.18,y+.164*t,z+.106],[u+s*.266,y+.109*t,z+.106],.053,m.iron);
    }
  }
}

// A fanlight is set a little farther back than its cross-bar. Four
// different curtain states also change the glow behind the metal sashes.
export function sash(k: Kit, x: number, lo: number, hi: number,
  z: number, w: number, variant: number, cross: number, side: FaceKit = k) {
  const h = hi-lo, y=(lo+hi)/2;
  const { m } = k;
  side.pane(x,y,z,w,h,m.glass[variant]);
  side.rim(x,y,z-.017,w+.048,h+.039,.082,.104,m.iron);
  side.box(x,y,z+.038,.059,h-.063,.069,m.iron);
  if (cross>0) side.box(x,lo+h*cross,z+.047,w-.046,.047,.079,m.iron);
}

export function recessedWall(k: Kit) {
  const { m, span, rim, box } = k;
  span(0,2*eastOrder+.04,8.607,signSill+.003,-3.067,-2.359,m.vault);
  for (const s of directions) {
    span(s*axisPitch/2,2.94,8.662,25.46,-2.519,-1.872,m.stone);
    span(s*6.387,.544,8.674,25.433,-2.525,-1.882,m.stone);
  }
  for (const i of [-1,0,1]) {
    const x = i*axisPitch;
    const top = 21.906;
    rim(x,(top+8.828)/2,-2.257,2.14,top-8.828,.093,.34,m.iron);
    for (const [a,b] of [[12.989,15.242],[17.705,19.454]]) {
      span(x,2.091,a,b,-2.201,-1.986,m.iron);
      box(x,b-.092,-1.924,2.033,.103,.146,m.reveal);
      box(x,a+.083,-1.911,2.057,.098,.126,m.reveal);
      grille(k,x,(a+b)/2,-1.931);
    }
    sash(k,x,8.89,13.008,-2.121,1.984,i===0?3:2,.612);
    sash(k,x,15.226,17.716,-2.119,1.984,i===-1?2:1,.32);
    sash(k,x,19.446,21.861,-2.122,1.984,i===1?1:2,.747);
    span(x,2.135,21.895,23.328,-2.42,-1.873,m.stone);
    rim(x,22.692,-1.89,1.849,.591,.048,.086,m.carved);
    box(x,23.016,-1.852,2.214,.077,.211,m.carved);
    box(x,23.171,-1.86,.39,.123,.05,m.vault);
    span(x,2.129,25.119,25.49,-2.45,-1.877,m.rough);
    sash(k,x,23.306,25.149,-2.142,1.993,0,0);
    for (const s of directions) span(x+s*.999,.152,23.21,25.246,-2.239,-1.886,m.stone);
    for (const s of directions) box(x+s*.93,22.891,-1.848,.113,.33,.147,m.rough);
  }
}

function balcony(k: Kit, x: number) {
  const { m, box, span, bar, bead, medal, ring } = k;
  const lower = 8.872, top = 9.959;
  const depth = 1.279;
  for (const y of [lower,top]) {
    box(x,y,depth,3.315,.067,.067,m.iron);
    for (const s of directions) box(x+s*1.612,y,.708,.061,.062,1.155,m.iron);
  }
  for (const s of directions) {
    const u = x+s*1.612;
    for (const v of [.154,.687,depth]) span(u,.062,lower,top,v-.029,v+.029,m.iron);
    for (const t of directions) {
      bar([u,9.427+.461*t,.21],[u,9.427-.461*t,.66],.043,m.iron);
      bar([u,9.427+.461*t,.71],[u,9.427-.461*t,1.23],.043,m.iron);
    }
    for (const v of [.902,1.597]) {
      box(x+s*v,9.477,depth,.061,1.327,.068,m.iron);
      bead(x+s*v,10.173,depth,.08,.097,.08,m.alloy,8);
    }
    for (const v of [1.061,1.442]) box(x+s*v,9.416,depth,.028,1.043,.045,m.iron);
    for (const t of directions)
      bar([x+s*1.076,9.417+t*.393,depth],[x+s*1.437,9.417-t*.393,depth],.039,m.iron);
    const hub = x+s*.368;
    ring(hub,9.427,depth-.013,.337,.338,.039,.065,m.iron,18);
    for (let j=-4;j<=4;j++) {
      const a = j*Math.PI/9;
      bar([hub,9.427,depth],[hub+s*.318*Math.cos(a),9.427+.317*Math.sin(a),depth],.027,m.alloy);
    }
  }
  for (const y of [9.036,9.801]) box(x,y,depth,3.212,.035,.043,m.iron);
  medal(x,9.424,1.333,.375,.375,.103,m.alloy,8);
  medal(x,9.424,1.387,.284,.284,.073,m.iron,8);
  medal(x,9.424,1.436,.18,.18,.047,m.alloy,14);
  bead(x,9.424,1.464,.115,.115,.055,m.iron,10);
}

function oriel(k: Kit, x: number) {
  const { g, m, box, span, rim, bar, ring, lathe } = k;
  const sill = (w: number, d: number, y: number, h: number, stone: typeof m.stone) => {
    const a = w/2;
    const profile: Plan = [[-a,-.19],[a,-.19],[a,d-.33],[a-.132,d-.25],[a-.188,d-.164],
      [a-.212,d],[-a+.212,d],[-a+.188,d-.164],[-a+.132,d-.25],[-a,d-.33]];
    g.extrude({points:profile.map(([u,z])=>planPoint(k.face,x+u,z))},y,h,stone);
  };
  sill(3.749,1.367,7.995,.101,m.ash);
  sill(3.85,1.403,8.087,.149,m.carved);
  sill(3.764,1.379,8.221,.472,m.rough);
  sill(3.902,1.466,8.678,.139,m.carved);
  for (const s of directions) {
    const u = x+s*1.337;
    rim(x+s*.734,7.714,.004,.719,.414,.033,.049,m.ash);
    box(u,7.969,.738,.531,.161,1.01,m.carved);
    const flank = elevation(g,(a,y,z=0)=>k.face(u+z,y,-a));
    flank.carve([[-.043,7.422],[-.411,7.448],[-.68,7.489],[-.903,7.586],[-1.016,7.741],
      [-1.028,7.961],[-.023,7.961]],-.22,.44,m.rough);
    for (const t of directions) {
      flank.medal(-.797,7.766,t*.218,.159,.159,.048,m.carved,12);
      box(u+.143*t,7.822,1.029,.074,.215,.066,m.carved);
      bar([u+.147*t,7.738,1.042],[u+.147*t,7.456,.574],.072,m.carved);
    }
    span(u,.489,7.398,7.503,.04,.616,m.carved);
    span(x+s*1.142,.697,8.747,13.921,-.261,.798,m.stone);
    span(x+s*1.237,.081,8.775,13.945,.774,.859,m.rough);
  }
  box(x,7.91,.843,.856,.166,1.062,m.carved);
  box(x,7.733,.751,.726,.211,.987,m.rough);
  // The stepped stone drops down the front of the flat arch. An angled
  // console supports the face, with a short rolled end at its foot.
  const side = elevation(g,(a,y,z=0)=>k.face(x+z,y,-a));
  side.carve([[-.009,6.585],[-.91,6.592],[-1.006,6.713],[-1.034,6.886],[-1.061,7.324],
    [-1.195,7.627],[-1.216,7.787],[-.026,7.788]],-.341,.682,m.rough);
  side.medal(-.978,6.703,0,.121,.121,.576,m.carved,14);
  for (const s of directions) {
    side.medal(-.981,6.702,.198*s,.131,.132,.061,m.rough,12);
    side.medal(-.867,7.431,.341*s,.224,.236,.084,m.carved,18);
    side.medal(-.864,7.436,.391*s,.109,.117,.029,m.rough,14);
    side.ring(-.864,7.437,.353*s,.18,.188,.026,.102,m.ash,16);
  }
  mask(k,x,7.144,1.064,false);
  span(x,1.681,13.314,14.083,-.269,.834,m.rough);
  k.pane(x,11.078,.548,1.657,4.719,m.glass[2]);
  rim(x,11.063,.556,1.661,4.709,.07,.075,m.iron);
  box(x,10.316,.594,.058,3.012,.077,m.iron);
  box(x,11.802,.611,1.607,.076,.089,m.iron);
  rim(x,11.181,.707,2.118,4.938,.247,.219,m.carved);
  rim(x,11.176,.892,2.286,5.087,.046,.084,m.rough);
  ring(x,12.492,.678,.559,.559,.023,.033,m.iron,28);
  rim(x,12.49,.649,1.17,1.17,.031,.044,m.iron);
  for (const s of directions) bar([x-.567,12.49+s*.561,.708],[x+.567,12.49-s*.561,.708],.03,m.iron);
  sill(3.328,1.111,13.801,.137,m.ash);
  sill(3.478,1.191,13.924,.125,m.carved);
  sill(3.633,1.238,14.038,.333,m.rough);
  sill(3.746,1.267,14.35,.114,m.carved);
  lathe(x,.176,[[.763,14.361],[.757,14.519],[.568,14.588],[.509,14.793],
    [.552,14.849],[.552,14.947],[.49,14.987],[.092,15.019]],m.alloy,20);
  for (let i=-3;i<=3;i++) {
    const a = .389*i;
    bar([x+.682*Math.sin(a),14.545,.176+.682*Math.cos(a)],
      [x+.507*Math.sin(a),14.804,.176+.507*Math.cos(a)],.044,m.edge);
  }
  box(x,14.006,1.194,2.262,.033,.064,m.light);
  balcony(k,x);
}

export function flank(k: Kit, s: number) {
  const { half, span, box, rim, m } = k;
  const x = s*sideBay;
  const outer = half-sideBay-.792, inner = sideBay-.792-eastOrder;
  span(s*(half-outer/2),outer,sideSill-.054,signSill+.01,-2.788,.003,m.stone);
  span(s*(eastOrder+inner/2),inner,sideSill-.038,signSill+.012,-2.761,.005,m.stone);
  span(x,1.635,sideSill-.046,signSill+.021,-2.768,-.622,m.vault);
  span(x,1.586,sideSill-.022,15.186,-.794,-.063,m.stone);
  for (const [a,b] of [[17.627,19.607],[22.05,23.836]]) span(x,1.595,a,b,-.827,-.041,m.stone);
  for (const [lo,hi,state] of [[15.164,17.682,1],[19.582,22.093,s<0?2:3],[23.797,25.388,0]]) {
    sash(k,x,lo,hi,-.316,1.599,state,hi>23?0:.65);
    if (hi<23) {
      rim(x,(hi+lo)/2,-.043,2.34,hi-lo+.646,.329,.112,m.rough);
      box(x,lo-.031,.099,2.625,.117,.301,m.carved);
    }
    box(x,lo-.45,.012,.448,.133,.065,m.vault);
  }
  for (const columnX of [s*(eastOrder+1.048),s*(half-1.061)]) {
    span(columnX,2.082,9.017,23.901,-.034,.112,m.stone);
    span(columnX,2.105,23.855,24.014,-.022,.183,m.carved);
    span(columnX,2.059,24.003,24.957,-.041,.134,m.rough);
    span(columnX,2.146,24.939,25.133,-.019,.21,m.carved);
    span(columnX,2.208,25.113,25.401,-.082,.258,m.rough);
    for (let j=-7;j<=7;j++) box(columnX+.128*j,24.506,.14,.054,.772,.071,m.carved);
    box(columnX,9.109,.129,2.105,.149,.265,m.carved);
    box(columnX,9.681,.146,.273,.236,.23,m.ash);
    box(columnX,9.796,.189,.252,.032,.189,m.light);
  }
  oriel(k,x);
}
