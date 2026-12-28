import { localFace, type Face } from './space-shanghai-block';
import { lift } from './space-shanghai-bund-ocean-hotel-furniture';
import { centreRing, crown, dining as y, eaves, hands, lobby, pi, turn, xy, type Hotel, type Mat } from './space-shanghai-bund-ocean-hotel-kit';
import type { Vec3 } from './space-state';

// The early construction account gives a 17.8 m core, 24 radial
// trusses on each of two levels, and 96 panes around the restaurant.
const drum=8.9, bays=96, step=2*pi/bays, sill=13.898, head=14.735;
const point=(i: number,r: number,h: number): Vec3 =>
  [r*Math.sin(i*step),h,r*Math.cos(i*step)];
function ribbon(k: Hotel, mat: Mat, r: number, bottom: number, upper: number, top: number,
  start=0, end=bays, scale=1) {
  const bin=k.parts(mat);
  for (let i=start;i<end;i++)
    bin.quad(point(i+1,r,bottom),point(i+1,upper,top),point(i,upper,top),point(i,r,bottom),
      (i+1)*scale,0,i*scale,1);
}

function shell(k: Hotel) {
  const {m,disc,parts,solid}=k;
  const bottom=lobby+89.1, top=lobby+98.34;
  // A short stone neck carries the dished aluminium soffit, interrupted
  // at the front by the two panoramic lift shafts.
  ribbon(k,m.ivory,drum,eaves+.183,drum,bottom);
  ribbon(k,m.steel,drum,bottom,11.862,bottom);
  ribbon(k,m.ivory,11.862,bottom,13.295,bottom+.844);
  ribbon(k,m.cove,13.295,bottom+.844,13.321,bottom+.924);
  ribbon(k,m.azure,13.321,bottom+.924,13.813,y-.18,0,bays,.5);
  ribbon(k,m.steel,13.813,y-.18,sill,y+.285);
  ribbon(k,m.clear,sill,y+.285,head,y+2.519);
  ribbon(k,m.steel,head,y+2.519,14.918,y+3.126);
  ribbon(k,m.dark,14.918,y+3.126,14.957,y+3.216);
  ribbon(k,m.azure,14.957,y+3.216,14.964,top-.41,0,bays,.5);
  for (let i=0;i<3;i++) {
    const h=y+3.422+i*.399;
    ribbon(k,m.steel,14.994,h,14.994,h+.11);
  }
  ribbon(k,m.cove,14.964,top-.41,14.985,top-.339);
  ribbon(k,m.steel,14.985,top-.339,14.98,top);
  ribbon(k,m.beam,15.006,top-.06,15.006,top+.035);
  ribbon(k,m.steel,14.98,top,13.94,top+.18);
  ribbon(k,m.azure,13.94,top+.18,12.048,top+2.89,0,bays,.5);
  ribbon(k,m.steel,12.048,top+2.89,11.94,top+3);
  ribbon(k,m.steel,11.94,top+3,8.91,top+3);
  disc(xy,m.ivory,0,(top+3+crown)/2,0,drum,crown-(top+3),drum,48);
  disc(xy,m.steel,0,crown-.085,0,9.117,.17,9.117,48,true);
  for (let i=0;i<bays;i++) {
    // Two narrow black joints separate each wide oak-lined window.
    const post=i%3===0;
    const w=post?.23:.035;
    parts(post ? m.walnut : m.steel).strut(point(i,sill-.014,y+.238),point(i,head-.014,y+2.575),w);
    if (post) {
      parts(m.walnut).strut(point(i,sill-.168,y+.014),point(i,head-.162,y+2.741),.185);
      parts(m.brass).strut(point(i,13.48,y+.018),point(i,13.48,y+.984),.039);
    }
    if (i%4===0) {
      const path=[point(i,drum,bottom-.069),point(i,11.861,bottom-.063),
        point(i,13.369,bottom+.815),point(i,sill+.091,y+.247),
        point(i,head+.086,y+2.552),point(i,15.107,y+3.224),point(i,15.107,top+.088)];
      parts(m.steel).chain(path,.146);
      parts(m.beam).chain(path.slice(2).map(([x,h,z])=>[x*1.006,h,z*1.006]),.062);
      parts(m.steel).strut(point(i,13.976,top+.181),point(i,12.093,top+2.93),.083);
      parts(m.steel).strut(point(i,11.694,top+3),point(i,11.694,top+3.664),.052);
    }
    if (i%6===0) {
      const f=centreRing((i+3)*step,8.934);
      solid(f,m.air,0,top+4.514,0,2.623,1.732,.09);
    }
  }
  ribbon(k,m.steel,11.699,top+3.583,11.699,top+3.673);
  ribbon(k,m.steel,11.683,top+3.673,11.683,top+3.583);
}

function deck(k: Hotel) {
  const {m,parts,light}=k;
  // The floor rises to a continuous gilded rail. The innermost band
  // remains clear all the way round, including the service station.
  for (let j=0;j<10;j++) {
    const r=drum+j*.5;
    ribbon(k,m.cinnabar,r+.5,y,r,y);
  }
  ribbon(k,m.walnut,sill+.013,y+.363,sill+.013,y-.017);
  ribbon(k,m.walnut,sill+.013,y+.351,13.643,y+.351);
  ribbon(k,m.walnut,13.643,y+.351,13.643,y-.032);
  ribbon(k,m.walnut,head+.013,y+2.756,head+.013,y+2.493);
  ribbon(k,m.walnut,14.43,y+2.484,head+.013,y+2.484);
  ribbon(k,m.walnut,14.43,y+2.758,14.43,y+2.484);
  for (let i=0;i<bays;i++) {
    parts(m.brass).strut(point(i,13.481,y+.976),point(i+1,13.481,y+.976),.062,6);
    if (i%4===0) {
      parts(m.cream).strut(point(i,8.888,y+2.722),point(i,14.47,y+2.722),.106,4,.053);
      light(point(i+2,11.621,y+2.527),1.568);
    }
  }
  for (const [r,edge,mat] of [[8.72,10.445,m.cream],[10.445,10.65,m.brass],
    [10.65,10.764,m.opal],[10.764,13.672,m.cream],[13.672,14.53,m.cream]] as const)
    ribbon(k,mat,r,y+2.753,edge,y+2.753);
}

// The fixed cylindrical core is staggered teak planking. Stop each
// course at the same two jambs so that the lift landing remains open.
function landing(k: Hotel) {
  const {m,solid,grid,light}=k;
  const w=drum*Math.sin(3*step),z=drum*Math.cos(3*step);
  for (let i=0;i<12;i++) {
    const h=i*.229;
    const start=3+(i%3)*2;
    if (start>3) ribbon(k,m.walnut,drum,y+h,drum,y+h+.229,3,start);
    for (let j=start;j<93;j+=7) {
      const last=Math.min(j+7,93);
      ribbon(k,(j+i*3)%5===2?m.oak:m.walnut,drum,y+h,drum,y+h+.229,j,last);
      k.parts(m.dark).strut(point(j,drum+.014,y+h),point(j,drum+.014,y+h+.219),.021);
      // Inlaid lit blocks interrupt the alternating grain of the teak.
      if ((2*j+i)%4===1 && last-j>=4)
        ribbon(k,m.opal,drum+.01,y+h+.022,drum+.01,y+h+.199,j+1,j+3);
    }
    ribbon(k,i===0||i===11?m.brass:m.dark,drum+.009,y+h+.216,drum+.009,y+h+.226,3,bays-3);
  }
  ribbon(k,m.oak,drum,y+2.327,drum+.177,y+2.481,3,bays-3);
  ribbon(k,m.walnut,drum+.177,y+2.481,drum+.177,y+2.748,3,bays-3);
  for (const s of hands) {
    solid(xy,m.oak,s*w,y+1.387,z-1.872,.184,2.777,3.924);
    solid(xy,m.brass,s*w,y+1.389,z+.086,.21,2.789,.088);
  }
  grid(xy,m.marble,y-.002,0,z-1.872,w*2,4.195,.481);
  solid(xy,m.cream,0,y+2.808,z-1.872,w*2,.117,4.222);
  solid(xy,m.black,0,y+1.39,z-3.714,w*2,2.816,.243);
  lift(k,localFace(0,z-3.553,0),y,'27');
  solid(xy,m.opal,0,y+2.717,z-1.934,1.153,.096,.551);
  light([0,y+2.552,z-1.926],1.012);
  // A shallow service credenza on the back of the ring.
  const service=centreRing(pi,drum+.361);
  solid(service,m.walnut,0,y+.488,0,3.37,.963,.677);
  solid(service,m.black,0,y+.989,0,3.499,.082,.732);
  for (let i=0;i<10;i++) {
    const x=(i-4.5)*.316;
    k.disc(service,m.white,x,y+1.132,0,.122,.189,.128,10);
    k.disc(service,m.brass,x,y+1.151,0,.133,.013,.134,10,true);
  }
}

function chair(k: Hotel, f: Face) {
  const {m,solid,contact,parts}=k;
  for (const s of hands) for (const d of hands)
    parts(m.walnut).strut(f(s*.208,y,d*.193),f(s*.195,y+.444,d*.17),.04);
  solid(f,m.blue,0,y+.449,.025,.518,.109,.491);
  // A lightly curved upholstered back closes around the blue seat.
  const p=(v:number, h:number, z:number) => f(v*.261,y+h,z+.049*v*v-.132*(h-.41));
  for (let i=0;i<4;i++) {
    const a=i*.5-1,b=a+.5,bin=parts(m.blue);
    bin.quad(p(a,.418,-.195),p(b,.418,-.195),p(b,.939,-.195),p(a,.939,-.195));
    bin.quad(p(b,.418,-.256),p(a,.418,-.256),p(a,.939,-.256),p(b,.939,-.256));
    bin.quad(p(a,.939,-.195),p(b,.939,-.195),p(b,.939,-.256),p(a,.939,-.256));
  }
  for (const s of hands) {
    parts(m.blue).quad(p(s,.418,-.224-.031*s),p(s,.418,-.224+.031*s),p(s,.939,-.224+.031*s),p(s,.939,-.224-.031*s));
    parts(m.walnut).strut(f(s*.242,y+.469,.176),f(s*.242,y+.656,.176),.032);
    solid(f,m.blue,s*.242,y+.662,-.006,.052,.053,.454);
  }
  contact(f(0,y,0),.327);
}

function settings(k: Hotel, f: Face, i: number) {
  const {m,disc,parts,light}=k;
  const rim=.756;
  disc(f,m.walnut,0,y+.366,0,.23,.711,.162,10);
  disc(f,m.linen,0,y+.755,0,rim,.066,rim,28);
  const hem=(j:number,h:number) => {
    const a=pi*j/20,r=rim+(.786-h)*.053*Math.sin(a*10+i);
    return f(r*Math.sin(a),y+h,r*Math.cos(a));
  };
  for (let j=0;j<40;j++) {
    parts(m.linen).quad(hem(j,.097),hem(j+1,.097),hem(j+1,.759),hem(j,.759));
  }
  for (let j=0;j<4;j++) {
    const q=turn(f,0,0,j*pi/2+pi/4);
    chair(k,turn(q,0,1.006,pi));
    disc(q,m.white,0,y+.798,.522,.128,.019,.157,12);
    disc(q,m.brass,0,y+.812,.522,.136,.008,.14,12,true);
    const tip=q(.036,y+.991,.474),a=q(-.091,y+.82,.566),b=q(.091,y+.82,.574);
    const c=q(.071,y+.82,.449),d=q(-.059,y+.82,.454);
    parts(m.white).triangle(a,b,tip); parts(m.white).triangle(b,c,tip);
    parts(m.white).triangle(c,d,tip); parts(m.white).triangle(d,a,tip);
    for (const side of [.204,.223]) parts(m.walnut).strut(q(side,y+.799,.401),q(side,y+.799,.625),.01);
    disc(q,m.white,-.164,y+.846,.355,.036,.111,.047,8,true);
  }
  disc(f,m.white,0,y+.859,0,.104,.149,.074,10);
  for (let j=0;j<3;j++) {
    const q=turn(f,0,0,2*pi*j/3);
    k.oval(q,j===2?m.white:m.cinnabar,0,y+.982,.057,.043,.062,.043);
  }
  k.contact(f(0,y,0),.929);
  light(f(.18,y+2.293,.188),.587);
}

export function rotunda(k: Hotel) {
  shell(k);
  deck(k);
  landing(k);
  // The real rotating deck is represented in one position. Keep two
  // breaks in the table line for the landing and the service credenza.
  for (let i=1;i<18;i++) if (i!==9) settings(k,centreRing(i*pi/9,11.832),i);
}
