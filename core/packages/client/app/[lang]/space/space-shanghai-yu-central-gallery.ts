import { frame, type Finish, type P, type V, type YuKit } from './space-shanghai-yu-kit';
import { rock } from './space-shanghai-yu-flora';

// Follow 428186449 south from Huijing, then 165791698 in reverse across
// the water. The last passage under Hanbi continues as 760475690/691.
// Keep both landings of the dogleg opposite the study. A single straight
// shortcut would lose the view from within the covered bridge.
const route: P[] = [
  [-1063.6,2691.4],[-1056.4,2717.8],[-1052.7,2716.8],[-1049.7,2729.8],
  [-1044.2,2729],[-1040.5,2729.2],[-1038.8,2731.1],[-1039.1,2733.8],
  [-1039.5,2736.3],[-1039.6,2739.3],[-1039.1,2741.9],[-1038.1,2744.7],
  [-1037.8,2747.3],[-1037.8,2750.4],[-1037.9,2752.2],[-1038.5,2754.2],
  [-1039.7,2756.6],[-1041.2,2759.3],[-1042,2761.6],[-1041.7,2764.2],
];

function bays() {
  const posts:P[]=[];
  for (let i=1;i<route.length;i++) {
    const [x,z]=route[i-1], [u,v]=route[i];
    const n=Math.max(1,Math.round(Math.hypot(u-x,v-z)/2.73));
    for(let j=0;j<n;j++) posts.push([x+(u-x)*j/n,z+(v-z)*j/n]);
  }
  posts.push(route[route.length-1]);
  const direction = (i:number):P => {
    const j=Math.max(0,Math.min(posts.length-2,i)), [x,z]=posts[j], [u,v]=posts[j+1];
    const length=Math.hypot(x-u,z-v);
    return [(u-x)/length,(v-z)/length];
  };
  // Intersect successive offset lines. The stone deck, lintels and each
  // course of the roof then share a joint even at the two right angles.
  return posts.map(([x,z],i)=>{
    const [a,b]=direction(i-1), [c,d]=direction(i), m=1/(1+a*c+b*d);
    const floor=.134+.254*Math.min(1,Math.max(0,(z-2718)/11));
    return (t:number,h:number):V=>[x-(b+d)*m*t,floor+h,z+(a+c)*m*t];
  });
}

type Section = (t:number,h:number)=>V;

function bayRoof(k:YuKit,a:Section,b:Section,first:boolean,last:boolean) {
  const [x,,z]=a(0,0), [u,,v]=b(0,0);
  const n=Math.max(4,Math.round(Math.hypot(u-x,v-z)/.22));
  const point = (i:number,t:number,h:number):V=>{
    const p=a(t,h), q=b(t,h), s=i/n;
    return [p[0]+s*(q[0]-p[0]),p[1]+s*(q[1]-p[1]),p[2]+s*(q[2]-p[2])];
  };
  k.beam('tileEdge',a(0,3.31),b(0,3.31),.175,4,.19);
  for(const s of [-1,1]) {
    const profile = [[0,3.32],[.67,3.016],[1.39,2.83]];
    for(let j=1;j<profile.length;j++) {
      const [l,y]=profile[j-1], [r,h]=profile[j];
      k.quad('tile',a(s*l,y),b(s*l,y),b(s*r,h),a(s*r,h));
      k.quad('ebony',a(s*r,h-.125),b(s*r,h-.125),b(s*l,y-.125),a(s*l,y-.125));
      for(const edge of [first?a:null,last?b:null]) if(edge) {
        k.quad('tileEdge',edge(s*l,y),edge(s*r,h),edge(s*r,h-.125),edge(s*l,y-.125));
      }
      for(let i=0;i<n;i++) {
        const p=point(i+.5,s*l,y+.055), q=point(i+.5,s*r,h+.055);
        for(const w of [-.24,.24]) k.quad('tileEdge',p,q,point(i+.5+w,s*r,h),point(i+.5+w,s*l,y));
      }
    }
    k.quad('tile',a(s*1.39,2.83),b(s*1.39,2.83),b(s*1.39,2.705),a(s*1.39,2.705));
    for(let i=0;i<n;i++) {
      const m:Finish=i%4 ? 'tileEdge':'tileLight';
      k.quad(m,point(i+.11,s*1.388,2.833),point(i+.89,s*1.388,2.833),
        point(i+.68,s*1.417,2.713),point(i+.32,s*1.417,2.713));
    }
  }
}

function stoneRail(k:YuKit,a:Section,b:Section,s:number) {
  const p=a(s*.832,0), q=b(s*.832,0), length=Math.hypot(p[0]-q[0],p[2]-q[2]);
  const n=Math.max(1,Math.round(length/.5));
  k.beam('granite',a(s*.832,.046),b(s*.832,.046),.126,4,.092);
  k.beam('paving',a(s*.832,.43),b(s*.832,.43),.147,4,.1);
  for(let j=1;j<n;j++) {
    const x=p[0]+j*(q[0]-p[0])/n, y=p[1]+j*(q[1]-p[1])/n, z=p[2]+j*(q[2]-p[2])/n;
    k.beam('paving',[x,y+.08,z],[x,y+.39,z],.11);
  }
}

// The water gallery has square lamps with four red silken drops. Recess
// a narrow lit face in the bronze frame to keep the shade legible by day.
function lantern(k:YuKit,x:number,y:number,z:number,angle:number) {
  const f=frame(x,z,angle,y);
  k.beam('ebony',f(0,3.231,0),f(0,2.646,0),.029);
  k.panel('light',f,[0,2.424,0],[.221,.323,.221]);
  for(const h of [2.59,2.263]) {
    k.panel('ebony',f,[0,h,0],[.288,.055,.288]);
    k.panel('gold',f,[0,h+.014,0],[.294,.014,.294]);
  }
  for(const s of [-1,1]) for(const t of [-1,1]) {
    k.beam('wood',f(s*.11,2.238,t*.11),f(s*.11,2.622,t*.11),.027);
    k.beam('red',f(s*.129,2.255,t*.129),f(s*.134,2.047,t*.134),.017);
    k.beam('wine',f(s*.134,2.051,t*.134),f(s*.137,1.967,t*.137),.032);
  }
  k.post('amber',f(0,2.219,0),.076,.019,6);
}

export function waterGallery(k:YuKit) {
  const posts=bays();
  for(const [i,a] of posts.entries()) {
    const [,level,z]=a(0,0);
    const overWater=z>=2719;
    for(const s of [-1,1]) {
      const [x,,u]=a(s*.832,0);
      if(overWater) {
        rock(k,[x,-.017,u],[.414,.438,.434],301+2*i+s,0);
        k.post('granite',[x,-.32,u],.18,.56,6);
      }
      k.post('granite',a(s*.832,-.01),.106,.141,8);
      k.post('wine',a(s*.832,.118),.092,2.755,8,.082);
      k.beam('ebony',a(s*.84,2.616),a(s*1.21,2.772),.108);
    }
    k.beam('wood',a(-1,2.625),a(1,2.625),.127,4,.164);
    k.beam('ebony',a(-.819,2.793),a(.819,2.793),.206,4,.184);
    if(i===posts.length-1) break;
    const b=posts[i+1], [u,next,v]=b(0,0);
    const [x]=a(0,0), mid=(v+z)/2;
    const acrossPond=mid>2719;
    const depth=.215;
    bayRoof(k,a,b,i===0,i===posts.length-2);
    k.quad('paving',a(-.967,0),a(.967,0),b(.967,0),b(-.967,0));
    k.quad('granite',a(-.967,-depth),b(-.967,-depth),b(.967,-depth),a(.967,-depth));
    for(const end of [i===0?a:null,i===posts.length-2?b:null]) if(end) {
      k.quad('stone',end(-.967,0),end(.967,0),end(.967,-depth),end(-.967,-depth));
    }
    for(const s of [-1,1]) {
      k.quad('stone',a(s*.967,0),b(s*.967,0),b(s*.967,-depth),a(s*.967,-depth));
      k.beam('ebony',a(s*.83,2.649),b(s*.83,2.649),.141,4,.205);
      k.beam('wood',a(s*.838,2.347),b(s*.838,2.347),.052,4,.047);
      const start=a(s*.838,2.324), finish=b(s*.838,2.324);
      const n=Math.max(1,Math.round(Math.hypot(start[0]-finish[0],start[2]-finish[2])/.54));
      for(let j=0;j<n;j++) {
        const t=(j+.5)/n, X=start[0]+(finish[0]-start[0])*t, Y=start[1]+(finish[1]-start[1])*t, Z=start[2]+(finish[2]-start[2])*t;
        k.beam('wood',[X,Y,Z],[X,Y+.243,Z],.041);
        if(acrossPond) k.beam('wood',[X-(finish[0]-start[0])*.22/n,Y+.109,Z-(finish[2]-start[2])*.22/n],
          [X+(finish[0]-start[0])*.22/n,Y+.109,Z+(finish[2]-start[2])*.22/n],.041);
      }
      // Open the west side towards the study and the east side at the
      // flight of steps into Tingtao. Don't enclose crossing paths.
      const passage = (s===1 && x< -1049 && mid>2726) || (s===-1 && mid>2731 && mid<2734);
      if(acrossPond && !passage) {
        stoneRail(k,a,b,s);
        k.beam('ebony',a(s*.845,-.228),b(s*.845,-.228),.135,4,.046);
        k.beam('amber',a(s*.873,-.246),b(s*.873,-.246),.037,4,.018);
      }
    }
    if(acrossPond || i%3===1) {
      lantern(k,(x+u)/2,(level+next)/2,mid,Math.atan2(v-z,u-x));
    }
  }
  // Two shallow stone treads on the open side facing the study.
  const landing=frame(-1049.402,2730.737,-.145);
  for(let i=0;i<2;i++) k.panel('stone',landing,[0,.042+i*.065,.534-i*.338],[1.838,.172+i*.13,.35]);
  k.box('paving',[-1041.68,.385,2764.206],[1.924,.023,.354],-.246);
  // Jiyu Peak stands to one side of the narrow deck.
  rock(k,[-1041.51,.16,2739.66],[.83,.59,.81],714,0);
  rock(k,[-1041.52,1.16,2739.58],[.49,1.05,.58],699,2);
}
