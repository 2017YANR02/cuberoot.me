import * as THREE from 'three';
import { front, length, planPoint, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { pavement, signs, terrace, turn, type PostOffice } from './space-shanghai-bund-post-kit';
import { allegories } from './space-shanghai-bund-post-statues';

const dialY=28.347;
const bellDeck=terrace+13;
const summit=pavement+51.16;

function dial(k: PostOffice,f: Face) {
  const {g,m,disc,box,relief}=k;
  const point=(a: number,r: number):Point=>[r*Math.sin(a),dialY+r*Math.cos(a)];
  const ring=(r: number,t: number,d: number,mat: THREE.Material,n=44,lo=0,hi=2*Math.PI)=>{
    const points=(s: number)=>Array.from({length:n+1},(_,i)=>f(...point(lo+(hi-lo)*i/n,s),d));
    ribbon(g,points(r+t),points(r),mat);
  };
  disc(f,0,dialY,.117,2.094,.255,m.granite,40);
  disc(f,0,dialY,.256,1.792,.149,m.light,40);
  disc(f,0,dialY,.357,1.603,.08,m.metal,48);
  disc(f,0,dialY,.404,1.5,.048,m.lamp,48);
  ring(1.411,.023,.439,m.metal);
  ring(.941,.036,.442,m.metal);
  ring(.883,.009,.443,m.metal);
  for(let j=0;j<60;j++) {
    const a=j*Math.PI/30;
    const p=(r: number,d: number)=>point(a+d,r);
    const q=j%5?.009:.019;
    relief(f,[p(j%5?1.383:1.349,-q),p(1.478,-q),p(1.478,q),p(j%5?1.383:1.349,q)],.447,0,m.metal);
  }
  // Each stroke follows the dial's tangent. Keep the clockmaker's IIII.
  const numerals=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  numerals.forEach((str,i)=>{
    const a=i*Math.PI/6;
    const stroke=(u: number,y: number,v: number,h: number,w: number)=>{
      const xy=(x: number,r: number):Point=>[x*Math.cos(a)+r*Math.sin(a),dialY+r*Math.cos(a)-x*Math.sin(a)];
      relief(f,[xy(u-w/2,y),xy(u+w/2,y),xy(v+w/2,h),xy(v-w/2,h)],.451,0,m.nero);
    };
    let centre=-[...str].reduce((w,c)=>w+(c==='I'?.092:.192),0)/2;
    for(const c of str) {
      const advance=c==='I'?.092:.192;
      const x=centre+advance/2;
      if (c==='I') stroke(x,.993,x,1.335,.042);
      else {
        stroke(x-.077,1.335,x+(c==='V'?0:.077),.993,.045);
        stroke(x+.077,1.335,x-(c==='V'?0:.077),.993,.023);
      }
      for(const y of [1,1.323]) stroke(x,y-.012,x,y+.012,advance*.858);
      centre+=advance;
    }
  });
  for(const [a,r,w] of [[-1.036,.847,.134],[1.143,1.304,.082]]) {
    const edge=(x: number,d: number):Point=>[x*Math.cos(a)+d*Math.sin(a),dialY+d*Math.cos(a)-x*Math.sin(a)];
    relief(f,[edge(-w,-.182),edge(-w,.66*r),edge(-1.624*w,.66*r),edge(0,r),
      edge(w*1.624,.66*r),edge(w,.66*r),edge(w,-.182)],.47,.053,m.metal);
  }
  disc(f,0,dialY,.522,.136,.077,m.brass);
  // Keystone hood, consoles and pendant floral swag below the bezel.
  for(let i=0;i<19;i++) {
    const a=(i-9)*.163,b=a+.078,c=a-.078;
    const r=i===9?2.558:2.367;
    relief(f,[point(c,2.041),point(c,r),point(b,r),point(b,2.041)],.023,.316,m.light);
  }
  for(const s of signs) {
    box(f,s*2.234,dialY-.218,.205,.526,1.042,.432,m.shaft);
    for(const j of [0,1,2]) box(f,s*2.226,dialY-.669+j*.388,.317,.614-j*.054,.111,.353,m.light);
    disc(f,s*2.229,dialY-.196,.489,.138,.048,m.granite,9);
    for(let i=0;i<10;i++) {
      const t=.156*i;
      disc(f,s*(.119+1.687*Math.sin(t)),dialY-1.956-.571*Math.cos(t),.161,.127+.043*Math.cos(t),.172,m.shaft,6);
    }
  }
  box(f,0,22.646,.047,.517,1.126,.151,m.metal);
  for(let i=0;i<6;i++) box(f,0,22.25+.151*i,.146,.49,.049,.087,m.shaft);
}

// A straight front and rear face with bulging lateral drums. The statues
// sit on the two curved cornices above the shoulders of the dial.
function clockStage(k: PostOffice,f: Face) {
  const {g,box,m,lathe,caption}=k;
  const outline=(offset: number):Plan=>{
    const path:Plan=[];
    for(const s of signs) for(let i=0;i<=10;i++) {
      const a=(i-5)*Math.PI/10;
      path.push(planPoint(f,-s*(4.312+offset+1.881*Math.cos(a)),-s*(4.146+offset)*Math.sin(a)));
    }
    return path;
  };
  g.extrude({points:outline(0)},terrace-.043,12.164,m.stone);
  for(const [y,h,d] of [[21.392,.287,.509],[21.661,.202,.324],[21.856,.414,.173],
    [32.111,.136,.164],[32.789,.173,.239],[32.94,.359,.426],[33.271,.245,.628],[33.504,.688,.392],
    [34.179,.192,.515]]) g.extrude({points:outline(d)},y,h,h<.3?m.light:m.shaft);
  for (const s of signs) {
    const side=turn(f,0,4.146*s,s===1?0:Math.PI);
    for (const hand of signs) for(let j=0;j<15;j++) {
      box(side,hand*3.884,22.559+.636*j,.072,.937-(j%2)*.285,.58,.328,m.light);
    }
    for(let j=-7;j<=7;j++) {
      const x=j*.567;
      const centre=side(x,32.435,.111);
      k.bead(centre,.192,.193,.096,m.shaft,6);
      box(side,x,32.509,.157,.064,.392,.106,m.light);
    }
    lathe(f(6.811*s,terrace,3.262),[[.998,0],[.976,.242],[.764,.373],[.649,.599],
      [1.008,.813],[.969,1.123],[.816,1.309],[.942,1.462],[.694,1.547],[.411,1.78],
      [.267,1.843],[.402,2.338],[.32,2.543],[.063,2.872]],m.shaft,12);
    box(f,6.811*s,terrace-.048,3.262,2.207,.286,2.04,m.light);
  }
  dial(k,turn(f,0,4.146));
  allegories(k,f);
  // Narrow steel frame with the historic four-character illuminated sign.
  for(let i=-4;i<=4;i++) box(f,i*1.016,35.272,4.133,.057,2.267,.061,m.metal);
  for(const y of [34.69,35.86]) box(f,0,y,4.189,9.324,.052,.067,m.metal);
  caption(f,'人民邮电',[0,35.397,4.242],9.678,1.982,m.neon,.094);
}

function lantern(k: PostOffice,f: Face) {
  const {g,m,box,lathe,disc}=k;
  const base=(a: number,b: number,level: number,drop: number)=>{
    const points=[];
    for(let j=0;j<4;j++) {
      const edge=turn(f,0,0,j*Math.PI/2);
      for (let i=0;i<8;i++) {
        const u=i/4-1,v=1-u*u;
        points.push(edge(u*a,level-v*drop,-a+b*v));
      }
    }
    points.push(points[0]);
    return points;
  };
  let last=base(4.201,.549,bellDeck,0);
  const tier=(a: number,b: number,y: number,drop: number,mat: THREE.Material)=>{
    const next=base(a,b,y,drop);
    ribbon(g,last,next,mat);
    last=next;
  };
  // The four open bays remain see-through. The entablature sweeps down
  // towards the middle of each face while the four corners turn upwards.
  tier(4.222,.586,34.766,0,m.light);
  tier(3.915,.652,34.962,.02,m.shaft);
  tier(3.924,.672,35.293,.037,m.light);
  const slab=(y: number,a: number)=>g.extrude({points:base(a,.628,y,0).slice(0,-1).map(([x,,z])=>[x,z])},y,.313,m.stone);
  slab(35.026,3.899);
  for(const s of signs) for(const t of signs) {
    box(f,s*2.504,39.687,t*2.504,1.522,8.958,1.522,m.stone);
    box(f,s*2.537,35.544,t*2.537,1.993,.573,1.994,m.light);
    box(f,s*2.541,43.714,t*2.541,1.969,.981,1.973,m.light);
    for(const [dx,dz] of [[3.245,2.374],[2.374,3.245]]) {
      const p=f(s*dx,0,t*dz);
      lathe(p,[[.55,35.267],[.58,35.527],[.478,35.731],[.478,35.915],[.417,36.007],
        [.353,42.867],[.432,42.946],[.404,43.112],[.548,43.408],[.556,43.627]],m.shaft,12);
      const face=turn(f,s*dx,t*dz,dx>dz?-s*Math.PI/2:t===1?0:Math.PI);
      for(const hand of signs) disc(face,hand*.302,43.228,.516,.15,.159,m.light,9);
    }
    for(const x of [0,1]) {
      const a=x?s*3.696:s*2.923,b=x?t*2.943:t*3.697;
      lathe(f(a,bellDeck,b),[[.093,0],[.063,1.099],[.207,1.329]],m.metal,7);
      k.bead(f(a,bellDeck+1.412,b),.135,.198,.135,m.lamp,5);
    }
  }
  slab(43.588,3.737);
  last=base(3.526,.479,44.553,.831);
  tier(3.741,.538,44.851,.839,m.shaft);
  tier(3.779,.547,45.151,.877,m.stone);
  tier(4.018,.583,45.287,.917,m.light);
  tier(4.124,.614,45.646,.94,m.light);
  tier(4.025,.605,45.784,.954,m.copper);
  tier(3.672,.515,46.032,.929,m.bronze);
  tier(3.041,.474,46.373,.714,m.copper);
  tier(2.524,.417,46.933,.626,m.copper);
  tier(2.039,.369,47.879,.395,m.copper);
  tier(1.882,.316,48.603,.224,m.copper);
  tier(1.991,.282,48.775,.151,m.bronze);
  tier(1.876,.212,49.078,.098,m.copper);
  tier(1.325,.117,49.378,.062,m.copper);
  tier(1.246,.117,49.87,0,m.metal);
  tier(1.452,.121,49.94,.098,m.bronze);
  tier(.94,.096,50.362,.117,m.copper);
  tier(.475,.053,50.818,.065,m.bronze);
  tier(.286,.016,summit,.015,m.copper);
  for(const s of signs) for(const t of signs) {
    const ribs=[[3.971,45.781],[3.034,46.367],[2.496,46.914],[2.032,47.874],[1.875,48.655]];
    for(let i=1;i<ribs.length;i++) {
      const point=([a,y]: number[])=>f(s*a,y,t*a);
      g.beam(point(ribs[i-1]),point(ribs[i]),.098,m.bronze);
    }
    g.beam(f(s*3.794,45.493,t*3.794),f(s*3.794,46.703,t*3.794),.086,m.metal);
    k.bead(f(s*3.794,46.741,t*3.794),.126,.182,.126,m.brass,6);
  }
  // 8.2 m above the 51.16 m crest. A short folded fly with matching
  // reverse field, no runtime animation or cloth texture.
  const pole=summit+8.2;
  lathe(f(0,0,0),[[.173,summit-.31],[.127,summit+.184],[.079,pole-.078]],m.metal,9);
  k.bead(f(0,pole-.087,0),.082,.087,.082,m.brass,7);
  const flag=(x: number,y: number,d=0)=>f(x,pole-.213-y+.219*Math.sin(x*2.073)+x*.127,
    .406*Math.sin(2.748*x)+d);
  const line=(v: number,d: number)=>Array.from({length:17},(_,j)=>flag(-j*.193,v,d));
  ribbon(g,line(2.038,.011),line(0,.011),m.red);
  ribbon(g,line(0,-.011),line(2.038,-.011),m.red);
  for(const s of signs) for(const [x,y,r] of [[-.49,.458,.297],[-.944,.11,.088],[-1.134,.358,.089],[-1.12,.656,.088],[-.935,.889,.088]]) {
    const shape: Plan=Array.from({length:10},(_,j)=>{
      const a=j*Math.PI/5,rad=j%2?r*.382:r;
      return [x+rad*Math.sin(a),-y+rad*Math.cos(a)];
    });
    const face:Face=(u,v)=>flag(u,-v,s*.047);
    // Material is front-sided. Reverse the local tangent for the far field.
    const back: Face=(u,v)=>face(-u,v);
    if(s>0) k.relief(face,shape,0,0,m.gilding);
    else k.relief(back,shape.map(([u,v])=>[-u,v]),0,0,m.gilding);
  }
}

export function postalClock(k: PostOffice) {
  const f=turn(k.door,0,-5.235);
  clockStage(k,f);
  lantern(k,f);
  // Open guard over the convex balconies, with a separate coping following
  // each curve. Four short rails bridge the flanking corner posts.
  for(const s of signs) {
    const points: Plan=Array.from({length:9},(_,j)=>{
      const a=(j-4)*Math.PI/9;
      return planPoint(f,s*(4.567+1.895*Math.cos(a)),4.081*Math.sin(a));
    });
    for(let j=1;j<points.length;j++) {
      const a=points[j-1],b=points[j],face=front(a,b),w=length(a,b);
      k.box(face,0,34.589,0,w+.043,.121,.22,k.m.light);
      k.box(face,0,34.423,0,.086,.335,.086,k.m.shaft);
    }
  }
}

