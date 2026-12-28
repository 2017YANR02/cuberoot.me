import { between, type Plan, type Point } from './space-shanghai-block';
import { balustrade, edge, grade, podium, pt, type QuayKit } from './space-shanghai-poly-pudong-quay-kit';
import { approach } from './space-shanghai-poly-pudong-quay-steps';
import type { Vec3 } from './space-state';

// The plan in gmp's project atlas is turned a quarter turn. Here north
// is -Z, with the three open courts between the four riverside pavilions.
const bays:Plan[]=[
  [[-44.8,-58.24],[-39.46,-32.15],[-33.19,-32.15],[-26.97,-58.24]],
  [[2.77,-58.24],[9.031,-28.34],[24.45,-28.34],[29.56,-58.24]],
  [[62.26,-59.39],[65.48,-37.8],[73.98,-37.8],[77.74,-59.39]],
];
const east:Plan=[[104.52,-59.39],[103.62,-47.04],[107.12,-34.36],[104,-7.04]];
const south:Plan=[
  [66.57,-5.47],[61.31,-1.19],[57.35,.412],[54.22,.505],[42.1,.118],
  [40.03,0],[-1,0],[-1.22,5.81],[-29.81,5.28],[-38.65,3.2],[-73.41,3.2],
];
// A 2.4 m arrival strip fits between the grade change and the 8 m road.
// The existing green areas beyond the east and SW site edges are retained.
function podiumStone(k:QuayKit) {
  const {m,slab}=k;
  const raised:Plan=[[-73.41,-58.24],...bays[0],...bays[1],[49.05,-58.24],
    [58.11,-59.39],...bays[2],...east,...south];
  const toe:Plan=[[-73.62,-60.91],[49.05,-60.91],[58.11,-62.08],
    [104.51,-62.08],[104.87,-59.387],[103.85,-47.103],[107.36,-34.34],
    [104.23,-6.791],[66.669,-5.235],[61.39,-.932],[57.35,.633],
    [54.18,.729],[42.12,.332],[40.071,0],[-1,0],[-1.22,6.01],[-29.84,5.49],
    [-38.765,3.412],[-73.62,3.413]];
  slab(m.trim,toe,grade-.185,grade);
  slab(m.step,raised,grade-.022,podium);
  for(const bay of bays) {
    const [left,a,b,right]=bay;
    const w=bay===bays[1]?4.28:3.106;
    for(const [x,z] of [[left[0]-w/2-.247,left[1]],[right[0]+w/2+.247,right[1]]]) {
      approach(k,x,z,w);
    }
    for(const [l,r] of [[left,a],[a,b],[b,right]]) {
      const f=edge(l,r);
      f.band(m.trim,0,f.span,podium-.141,podium+.023,-.074,.094);
      f.band(m.trim,0,f.span,grade+.015,grade+.152,-.073,.056);
      f.band(m.bronze,.081,f.span-.081,podium-.209,podium-.147,-.02,.037,false);
      for(let i=0,n=Math.round(f.span/2.7);i<n;i++) {
        const u=f.span*(i+.5)/n;
        f.pane(m.reveal,u-.041,u+.041,grade+.149,podium-.202,.013);
      }
      balustrade(k,l,r,podium+.022);
    }
  }
  approach(k,-59.086,-58.24,5.781);
  approach(k,93.697,-59.39,6.046);
  const frontSpans=[
    [-73.41,-61.993,-58.24],[-56.178,-48.175,-58.24],[-23.561,-1.838,-58.24],
    [34.179,49.05,-58.24],[81.183,90.584,-59.39],[96.817,104.52,-59.39],
  ];
  for(const [l,r,z] of frontSpans) {
    const f=edge([l,z],[r,z]);
    f.band(m.trim,0,f.span,podium-.104,podium+.027,-.123,.061);
    f.band(m.fascia,0,f.span,grade+.027,podium-.097,-.02,.029);
    // Side supports and thin handrails at the short changes of grade.
    const n=Math.floor(f.span/2.62);
    for(let i=0;i<n;i++) {
      const u=f.span*(i+.5)/n;
      f.band(m.reveal,u-.082,u+.081,grade+.315,grade+.432,.024,.047);
      f.pane(m.pearl,u-.052,u+.052,grade+.345,grade+.395,.049);
    }
  }
}

// Branch rings are irregular but deterministic. Every crown has a shaded
// underside, a lighter tip and separate limbs rooted below the foliage.
function crown(k:QuayKit,o:Vec3,w:number,h:number,s:number,red=false) {
  const {m}=k;
  const n=6;
  const ring=(j:number,top:boolean):Vec3=>{
    const a=(j%n)*2*Math.PI/n+s+(top?.394:0);
    const r=w*(.776+.131*Math.sin(j%n*4.713+s*1.39))*(top?.85:1);
    return [o[0]+Math.cos(a)*r,o[1]+h*((top?.472:-.238)+.121*Math.cos(j%n*2.19+s)),o[2]+Math.sin(a)*r];
  };
  const upper:Vec3=[o[0]+w*.11,o[1]+h*.829,o[2]];
  const lower:Vec3=[o[0],o[1]-h*.693,o[2]+w*.173];
  for(let i=0;i<n;i++) {
    const a=ring(i,false),b=ring(i+1,false),c=ring(i+1,true),d=ring(i,true);
    (red?m.shrub:m.trees).triangle(lower,a,b);
    (red?m.shrub:i%4===0?m.newLeaf:m.trees).quad(a,d,c,b);
    (red?m.shrub:i%3===1?m.trees:m.newLeaf).triangle(upper,c,d);
  }
}
function tree(k:QuayKit, p:Point, y:number, h:number, s:number) {
  const {m}=k;
  const at=(x:number,z:number,t:number):Vec3=>[p[0]+x*h,y+t*h,p[1]+z*h];
  const base=at(0,0,.0), trunk=at(.018,-.01,.36), fork=at(.005,.026,.65);
  m.bark.strut(base,trunk,.039*h,7);
  m.bark.strut(trunk,fork,.027*h,6);
  for(let i=0;i<6;i++) {
    const a=i*2.39+s, r=.221+.047*Math.cos(s+i*1.26);
    const t=.49+.056*i, x=r*Math.cos(a), z=r*Math.sin(a);
    const joint=at(x*.69,z*.76,t-.065);
    m.bark.strut(i<3?trunk:fork,joint,h*.0163,5);
    m.bark.strut(joint,at(x,z,t+.057),h*.0099,4);
    crown(k,at(x,z,t+.128),h*.217,h*.281,a);
  }
  crown(k,at(.002,.059,.837),h*.278,h*.298,s+.934);
}
function bed(k:QuayKit, plan:Plan, y:number, planting:number[][]) {
  const {m,slab}=k;
  const middle=between(between(plan[0],plan[1],.5),between(plan[2],plan[3],.5),.5);
  slab(m.trim,plan,y-.01,y+.173);
  slab(m.turf,plan.map(p=>between(p,middle,.052)),y+.164,y+.192);
  for(const [x,z,h,a] of planting) {
    k.disk(m.bark,[x,z],y+.183,y+.199,.548,9);
    tree(k,[x,z],y+.196,h,a);
  }
}
function retreat(k:QuayKit, bay:Plan, i:number) {
  const [nw,sw,se,ne]=bay;
  const at=(u:number,v:number)=>between(between(nw,sw,v),between(ne,se,v),u);
  const grove=[at(.157,.034),at(.161,.858),at(.831,.858),at(.851,.034)];
  bed(k,grove,grade,[
    [...at(.266,.459),4.262+.346*i,1.78+i],
    [...at(.691,.264),5.218+.3*i,.701+i],
    [...at(.554,.742),4.025+.23*i,4.113+i],
  ]);
  for(let j=0;j<6;j++) {
    const p=at(.22+.101*j,.126+.019*Math.sin(j));
    crown(k,pt(p,grade+.614),.879,.607,5.7+j,true);
  }
}
function amenity(k:QuayKit,a:Point,b:Point) {
  const {m}=k;
  const f=edge(a,b),w=f.span;
  for(const u of [.31,w-.31]) {
    f.band(m.trim,u-.081,u+.081,podium-.02,podium+.333,-.222,.222);
  }
  f.band(m.bronze,.067,w-.067,podium+.301,podium+.385,-.255,.255);
  for(let i=0;i<6;i++) {
    const d=-.242+.083*i;
    f.band(m.deck,0,w,podium+.372,podium+.44,d,d+.073);
  }
}

export function forecourts(k:QuayKit) {
  podiumStone(k);
  bays.forEach((p,i)=>retreat(k,p,i));
  bed(k,[[-43.311,-29.264],[-40.512,-12.731],[-34.44,-12.731],[-30.956,-29.264]],podium,
    [[-40.163,-24.04,5.06,.915],[-34.675,-26.479,5.74,.089],[-37.168,-16.373,4.476,2.01]]);
  bed(k,[[5.475,-24.28],[8.638,-9.37],[24.301,-9.37],[26.692,-24.28]],podium,
    [[9.414,-19.64,6.13,1.38],[13.638,-12.412,5.494,.223],[22.01,-19.23,5.98,3.1],[21.563,-13.543,4.483,5.1]]);
  bed(k,[[65.72,-33.17],[67.72,-16.66],[74.17,-16.66],[77.531,-33.17]],podium,
    [[68.992,-28.39,4.374,1.18],[73.042,-31.091,4.058,.334],[71.542,-20.482,5.601,2.353]]);
  for(const [a,b] of [
    [[-42.58,-25.302],[-41.92,-21.84]],[[5.302,-21.97],[6.147,-18.39]],
    [[23.51,-8.651],[20.122,-8.651]],[[78.047,-31.83],[77.244,-28.119]],
  ] as [Point,Point][]) amenity(k,a,b);
  // Narrow slot drains keep the through paths level at each garden edge.
  for(const [a,b] of [
    [[-45.542,-29.486],[-31.042,-29.486]],[[4.886,-24.907],[27.404,-24.907]],
    [[65.412,-33.677],[78.114,-33.677]],[[7.782,-8.037],[24.911,-8.037]],
  ] as [Point,Point][]) {
    const f=edge(a,b);
    f.band(k.m.trim,0,f.span,podium-.002,podium+.004,-.059,.059);
    for(let j=0;j<3;j++)f.band(k.m.reveal,.005,f.span-.005,podium+.003,podium+.007,-.042+j*.038,-.032+j*.038,false,false);
  }
  for(const [x,z] of [[-38.55,-11.8],[-33.42,-29.76],[7.38,-8.702],[25.34,-9.191],[65.215,-33.089],[75.12,-16.93]]) {
    k.box(k.m.trim,x,z,.173,.176,podium,podium+.51);
    k.box(k.m.pearl,x,z,.143,.151,podium+.506,podium+.637);
    k.box(k.m.bronze,x,z,.182,.184,podium+.629,podium+.666);
  }
}
