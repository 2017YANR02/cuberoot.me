import { localFace, wordmark, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { abutment, joint, level, pier } from './space-shanghai-bund-post-bridge-grade';
import { along, axisPoint, evenly, pair, seq, type Mat, type Works } from './space-shanghai-bund-post-bridge-kit';

// The three curved soffits are haunches of the concrete cantilevers.
// Leave the suspended span open for the eight longitudinal steel girders.
const haunch = 17.43;
const wing = 19.17;
const sill = 35.65;
function underside(s:number) {
  const d=Math.abs(s);
  if (d<=haunch) return .324+3.287*Math.sqrt(Math.max(0,1-(d/haunch)**3.45));
  if (s>0) {
    // The south-bank walk passes under the inner end of this wing.
    const t=(s-29.4)/(s<29.4?29.4-wing:sill-29.4);
    return .285+1.947*Math.max(0,1-t**4)**.351;
  }
  const t=(2*d-wing-sill)/(sill-wing);
  return .285+1.615*Math.sqrt(Math.max(0,1-t*t));
}
const bottom=(s:number,x:number)=>{
  const depth=.658-.386*Math.max(0,Math.min(1,(s-27.9)/3.41));
  return Math.min(underside(s),level(along(s,x))-depth);
};
const samples=(a:number,b:number)=> {
  const field=evenly(a,b,Math.ceil((b-a)*1.62));
  // Concentrate sections where the curves become nearly vertical.
  const tips=pair.flatMap(side=>[haunch,wing,sill].flatMap(t=>
    [0,.017,.068,.161].map(d=>side*(t+(t===wing?d:-d)))));
  return [...field,...tips.filter(t=>t>a && t<b && field.every(x=>Math.abs(x-t)>.002))].sort((x,y)=>x-y);
};
const pierSection=(s:number,l:number,r:number,low:number,top:number):Vec3[]=>[
  axisPoint(l,low,s),axisPoint(r,low,s),axisPoint(r,top,s),axisPoint(l,top,s),
];

function boxGirders({sweep,m}:Works) {
  function concrete(x0:number,x1:number,a:number,b:number,mat:Mat) {
    sweep(mat,samples(a,b),s=>[
      axisPoint(x0,bottom(s,x0),s),axisPoint(x1,bottom(s,x1),s),
      axisPoint(x1,level(along(s,x1))-.085,s),axisPoint(x0,level(along(s,x0))-.085,s),
    ],true);
  }
  for (const side of pair) {
    concrete(side<0?-9.196:6.375,side<0?-6.375:9.196,-abutment,abutment,m.soffit);
  }
  concrete(-6.378,6.378,-abutment,-joint,m.soffit);
  concrete(-6.378,6.378,joint,abutment,m.soffit);
}

function suspended({m,sweep,g}:Works) {
  const point=(x:number,s:number,d:number)=>axisPoint(x,level(along(s,x))-d,s);
  const field=evenly(-joint,joint,21);
  const member=(x:number,w:number,lo:number,hi:number) => sweep(m.iron,field,s=>[
    point(x-w/2,s,lo),point(x+w/2,s,lo),point(x+w/2,s,hi),point(x-w/2,s,hi),
  ]);
  const lines=evenly(-5.68,5.68,7);
  for (const x of lines) {
    member(x,.104,.665,.227);
    member(x,.365,.709,.66);
    member(x,.383,.236,.143);
    for(const sign of pair) {
      const s=sign*(joint-.218);
      sweep(m.gap,[s-.201,s+.201],u=>[
        point(x-.193,u,.786),point(x+.193,u,.786),point(x+.193,u,.704),point(x-.193,u,.704),
      ],true);
      sweep(m.soffit,[s-.244,s+.244],u=>[
        point(x-.272,u,.862),point(x+.272,u,.862),point(x+.272,u,.781),point(x-.272,u,.781),
      ],true);
    }
    for (const s of evenly(-7.35,7.35,8)) {
      for (const side of pair) {
        const q=point(x+side*.111,s,.443);
        g.box([.123,.441,.036],q,m.iron);
        for (const y of [-.14,.14]) {
          g.box([.034,.048,.043],[q[0]+side*.08,q[1]+y,q[2]],m.steel);
        }
      }
    }
  }
  for (const s of [-5.51,0,5.51]) for(let i=1;i<lines.length;++i) {
    const l=lines[i-1], r=lines[i];
    g.beam(point(l,s,.297),point(r,s,.297),.087,m.iron);
    g.beam(point(l,s,.604),point(r,s,.604),.102,m.iron);
    for (const y of [.301,.602]) g.beam(point(l,s,y),point(r,s,.903-y),.038,m.steel);
  }
}

function foundations({m,sweep,g,barrel}:Works) {
  for (const sign of pair) {
    const p=sign*pier;
    // Skewed wall pier and the broader stone plinth at the high-water line.
    sweep(m.pier,[p-.865,p+.865],s=>pierSection(s,-9.33,9.33,-.51,.725),true);
    sweep(m.soffit,[p-.94,p+.94],s=>pierSection(s,-8.99,8.99,.709,1.04),true);
    sweep(m.pier,[p-.968,p+.968],s=>pierSection(s,-9.455,9.455,-.163,.247),true);
    const end=sign*abutment;
    sweep(m.pier,[end-.54,end+.54],s=>pierSection(s,-9.48,9.48,-.4,.52),true);
    sweep(m.granite,[end-.489,end+.489],s=>pierSection(s,-9.421,9.421,.491,.782),true);
    for(const side of pair) {
      const x=9.326*side,z=along(p,x);
      const cap=level(z)+.124;
      g.box([.485,cap+.039,1.64],[x,(cap-.039)/2,z],m.shell);
      // The rusticated pier nose is slightly proud of the ribs on either side.
      const h=(cap-.358)/6;
      for (let j=0;j<6;j++) {
        g.box([.134,h-.028,1.422],[x+.294*side,.358+h*(j+.5),z],m.panels);
      }
      g.box([.418,.147,1.784],[x+.144*side,cap-.071,z],m.relief);
      // Weathered triangular cutwater interrupting the lowest courses.
      barrel([x+.269*side,.277,z],.631,.733,m.pier,.069,8);
      const fx=x+side*.414;
      // A small horizontal slit lamp on the pier, clear of the water.
      g.box([.112,.107,.46],[fx,.68,z],m.iron);
      g.box([.074,.063,.359],[fx+side*.049,.681,z],m.green);
    }
  }
}

// The recess behind every coffer, its raised ribs and the continuous
// moulding along the bottom of the haunch cast real silhouettes. The
// heritage finish accepts offsets from the concealed washer in UV.
function spandrel(k:Works,side:number,a:number,b:number,count:number) {
  const {m,g,quad,sweep,font}=k;
  const x=side*9.239, s0=(b-a)/count;
  const bounds=(s:number)=>[bottom(s,x)+.09,level(along(s,x))-.112];
  function edge(mat:Mat,steps:number[],l:number,r:number,lo:(s:number)=>number,hi:(s:number)=>number,caps=false) {
    const [x0,x1]=side<0?[-r,-l]:[l,r];
    sweep(mat,steps,s=>pierSection(s,x0,x1,lo(s),hi(s)),caps);
  }
  const grid=samples(a,b);
  edge(m.relief,grid,9.122,9.335,s=>bottom(s,x)-.022,s=>bottom(s,x)+.125,true);
  edge(m.granite,grid,9.316,9.364,s=>bottom(s,x)+.048,s=>bottom(s,x)+.083,true);
  edge(m.relief,grid,9.13,9.353,s=>level(along(s,x))-.143,s=>level(along(s,x))+.052,true);

  for(const j of seq(count)) {
    const left=a+s0*j,right=left+s0, centre=(left+right)/2;
    const grid=samples(left,right);
    for(let u=1;u<grid.length;++u) {
      const t0=grid[u-1],t1=grid[u];
      const [b0,h0]=bounds(t0), [b1,h1]=bounds(t1);
      const lightUV=(s:number,y:number):Point=>[256+.692*(s-centre),256+y-level(along(s,x))-.179];
      const points:Vec3[]=[axisPoint(x,b0,t0),axisPoint(x,h0,t0),axisPoint(x,h1,t1),axisPoint(x,b1,t1)];
      const uv=[lightUV(t0,b0),lightUV(t0,h0),lightUV(t1,h1),lightUV(t1,b1)];
      if (side<0) {points.reverse();uv.reverse();}
      quad(m.panels,points[0],points[1],points[2],points[3],uv);
    }
    const z=along(centre,x), y=level(z);
    g.box([.101,.036,.256],[side*9.291,y-.159,z],m.iron);
    g.box([.074,.024,.214],[side*9.29,y-.181,z],m.wash);
    if (count===24 && j>=10 && j<=13) {
      const glyph='四川路桥'[side===1?13-j:j-10];
      const face=localFace(x,z,-side*Math.PI/2);
      const [base,top]=bounds(centre);
      wordmark(g,face,font,glyph,[0,(base+top)*.5,-.005],.582,.342,m.bronze,
        {depth:.036,weight:0,curveSegments:2});
    }
  }
  for (const s of evenly(a,b,count)) {
    const w=.04;
    edge(m.shell,[s-w,s+w],9.172,9.312,t=>bottom(t,x)+.078,t=>level(along(t,x))-.084,true);
  }
}

export function superstructure(k:Works) {
  boxGirders(k);
  suspended(k);
  foundations(k);
  for (const side of pair) {
    spandrel(k,side,-abutment,-pier-.731,11);
    spandrel(k,side,-pier+.731,pier-.731,24);
    spandrel(k,side,pier+.731,abutment,11);
    // Red centre mark above the channel, aligned with the lower trim.
    const z=along(0,side*9.338),y=bottom(0,side*9.338)+.056;
    k.g.box([.107,.154,.391],[side*9.383,y,z],k.m.iron);
    k.g.box([.053,.089,.314],[side*9.44,y,z],k.m.red);
  }
}
