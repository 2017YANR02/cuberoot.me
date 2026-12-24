import { axis, level, pair, plane, seq, type Studio } from './space-bund-reception-kit';
import type { Plan, Point } from './space-shanghai-block';
import { gardens } from './space-bund-reception-garden';

const base=.314, west=22.8, rear=-43.34, outer=35;
const stair=244.5, half=2.784, left=stair-half, right=stair+half;
const top=22.313, tread=.422, landing=1.837, rise=(level-base)/26;
const turn=top+12*tread, second=turn+landing, toe=second+12*tread;

// Keep all the landings tangent to the public walk. The two flights use
// real risers below the 227 mm step limit of the walking camera. Even the
// sloped handrails and the underside of the inlaid nosings follow the run.
function flights(s:Studio) {
  const {cube,beam,m,over,strip}=s;
  const width=2*half;
  for (const [start,high] of [[top,level],[second,level-13*rise]]) {
    for (const i of seq(13)) {
      const z=start+i*tread,y=high-i*rise;
      strip(axis,stair,y-rise/2,z,width,rise,m.limestone);
      if(i<12)over(axis,stair,y-rise,z+tread/2,width,tread,m.paving);
      cube(stair,y-.021,z,width-.024,.042,.066,m.bronze);
      strip(axis,stair,y-.046,z+.034,width-.057,.017,m.light);
    }
    for(const d of pair) {
      const at=stair+d*(half-.261);
      for (const i of [0,3,6,9,12]) {
        const y=high-i*rise,v=start+i*tread;
        cube(at,y+.422,v-.034,.067,.971,.065,m.bronze);
        cube(at,y+.037,v-.061,.145,.074,.125,m.rim);
      }
      const h=high+.906;
      for (const dy of [0,.285])beam(axis(at,h-dy,start-.032),axis(at,h-dy-12*rise,start+12*tread-.032),.064,m.rim);
      const bar=high-13*rise+.906;
      const end=start===top?second-.032:toe+.472;
      for(const dy of [0,.285])beam(axis(at,bar-dy+rise,start+12*tread-.032),axis(at,bar-dy,end),.064,m.rim);
      if(start===top) {
        cube(at,h-.46,start-.362,.072,.939,.067,m.bronze);
        cube(at,h,start-.21,.062,.069,.4,m.rim);
      } else cube(at,bar-.448,toe+.472,.072,.906,.072,m.bronze);
    }
  }
  over(axis,stair,level-13*rise,turn+landing/2,width,landing,m.paving);
  over(axis,stair,base,(toe+outer)/2,width,outer-toe,m.paving);
  for (const d of pair) {
    const u=stair+d*half,w=outer-top;
    const face=plane(u,(outer+top)/2,d*Math.PI/2);
    strip(face,0,(base+level)*.5,0,w,level-base,m.plinth);
    cube(u+d*.17,level+.191,(outer+top)/2,.362,.432,w,m.sill);
    cube(u+d*.172,level+.939,(outer+top)/2,.095,.102,w,m.rim);
    cube(u+d*.172,level+.673,(outer+top)/2,.061,.043,w,m.bronze);
    for(const k of seq(8)) {
      const v=top+.114+k*(w-.228)/7;
      cube(u+d*.171,level+.632,v,.073,.721,.086,m.bronze);
    }
    for (const [start,high] of [[top,level],[second,level-13*rise]]) {
      for (const i of [1,5,9]) {
        const z=start+(i+.668)*tread,y=high-(i+1)*rise+.599;
        const local=(z-(outer+top)/2)*d;
        s.relief(face,local,y,.052,.536,.223,.085,m.bronze);
        s.strip(face,local,y+.013,.056,.459,.117,m.milk);
        s.relief(face,local,y+.098,.093,.573,.045,.124,m.rim);
      }
    }
  }
}

function terrace(s:Studio) {
  const {m,quad,over,cube,strip}=s;
  // Small paver fields limit spatial-index cost. In particular the long
  // quay wall must not be one 220 m triangle in the rotated city frame.
  const field=(a:number,b:number,low:number,high:number)=>{
    const n=Math.ceil((b-a)/13),k=Math.ceil((high-low)/13);
    const w=(b-a)/n,d=(high-low)/k;
    for(const x of seq(n))for(const v of seq(k))over(axis,a+w*(x+.5),level,low+d*(v+.5),w,d,m.paving);
  };
  field(west,31.51,12,outer);
  field(31.51,left,rear,outer);
  field(left,right,rear,top);
  field(right,250,rear,outer);
  const arc:Plan=seq(37).map(i=>{
    const t=Math.PI*i/36;
    return [250+31.44*Math.sin(t),-4.17+39.17*Math.cos(t)];
  });
  // Slightly truncate the ellipse on the Huangpu Road side.
  const xs:Point[]=[[250,rear],[263.48,-40.61],...arc.slice(0,-6).reverse()];
  for(let i=0;i<xs.length-1;i++) {
    const [u,v]=xs[i], [next,end]=xs[i+1];
    if (next===250 || u===250) {
      const a=axis(250,level,v),b=axis(Math.max(u,next),level,u===250?end:v),c=axis(250,level,end);
      const mid=axis((250+Math.max(u,next))/2,level,u===250?end:(v+end)/2);
      quad(a,c,mid,b,m.paving);
    } else quad(axis(250,level,v),axis(250,level,end),axis(next,level,end),axis(u,level,v),m.paving);
  }
  const edge=(a:Point,b:Point,balcony=false)=>{
    const [u,v]=a,[x,z]=b;
    const angle=Math.atan2(z-v,x-u);
    const d=Math.hypot(x-u,z-v), n=Math.ceil(d/6.748), w=d/n;
    const f=plane((u+x)/2,(v+z)/2,angle);
    for(const i of seq(n)) {
      const t=(i+.5-n/2)*w;
      strip(f,t,1.857,-.003,w,5.084,m.plinth);
      s.relief(f,t,4.162,.148,w,.456,.214,m.limestone);
      s.relief(f,t,3.861,.115,w,.141,.199,m.bronze);
      strip(f,t,3.773,.094,w,.052,m.light);
      s.relief(f,t,.467,.085,w,.561,.22,m.sill);
      if(balcony) {
        s.box(f,t,level+.22,-.122,w+.019,.441,.289,m.limestone);
        s.box(f,t,level+1.041,-.187,w+.021,.08,.094,m.rim);
        s.box(f,t,level+.625,-.187,w+.021,.041,.049,m.bronze);
        const posts=Math.ceil(w/1.89);
        for(let k=0;k<posts;k++)s.box(f,t+(k/posts-.5)*w,level+.728,-.187,.056,.648,.071,m.bronze);
      }
    }
  };
  edge([west,outer],[left,outer]);
  edge([right,outer],[250,outer],true);
  edge([250,rear],[31.51,rear],true);
  edge([31.51,rear],[31.51,12],true);
  edge([31.51,12],[west,12]);
  for(let i=1;i<xs.length;i++)edge(xs[i],xs[i-1],true);
  // The lower parapet alternates dark service louvers and coursed stone.
  for(const [a,b] of [[west,48],[100,127.35],[154,191],[221.61,left]]) {
    const span=b-a, count=Math.ceil(span/7), pitch=span/count;
    for(const i of seq(count)) {
      const x=a+(i+.5)*pitch;
      s.relief(axis,x,2.201,outer+.157,pitch-.172,2.849,.291,m.shadow);
      for(const j of seq(14))s.relief(axis,x,.931+.195*j,outer+.326,pitch-.356,.078,.169,m.plinth);
      for(const t of pair)s.relief(axis,x+t*(pitch/2-.074),2.193,outer+.271,.142,2.946,.279,m.rim);
    }
  }
  for (const [a,b] of [[48.12,99.87],[127.43,153.78],[191.16,221.43]]) {
    const n=Math.ceil((b-a)/2.618), width=(b-a)/n;
    for(const k of seq(n)) {
      const x=a+(k+.5)*width;
      strip(axis,x,2.222,outer+.105,width-.043,2.874,m.limestone);
      cube(x+width*.49,2.231,outer+.136,.061,2.935,.183,m.rim);
    }
  }
}

export function platform(s:Studio) {
  terrace(s);
  flights(s);
  gardens(s);
}
