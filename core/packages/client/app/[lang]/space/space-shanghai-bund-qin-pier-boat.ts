import { CircleGeometry } from 'three';
import { localFace, planPoint, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { lift, spanDeck } from './space-shanghai-walkway';
import { float, sides, type Finish, type Pier } from './space-shanghai-bund-qin-pier-kit';
import { rim } from './space-shanghai-bund-qin-pier-quay';
import type { Vec3 } from './space-state';

// Pujiang Cruise 6, west-facing in the middle berth. Overall length,
// beam and draught from the Shanghai Tourism Trade Association, 2019.
const bearing=Math.PI+.00414, x=-71.19;
const f=localFace(x,82.141,bearing), level=1.113, rise=2.861, roof=level+rise*2;
const half:Plan=[[-20.25,-3.872],[-19.14,-4.789],[-17.12,-5],[12.17,-5],[15.53,-4.755],
  [17.688,-4.066],[19.06,-3.019],[20.036,-1.611],[20.25,-.378]];
const sidesOf=(p:Plan):Plan=>[...p,...p.slice().reverse().map(([x,z]):Point=>[x,-z])];
const plan=(p:Plan)=>p.map(([u,d])=>planPoint(f,u,d));
const hull=sidesOf(half);
const stage:Plan=sidesOf([[-17.877,-3.126],[-16.819,-4.473],[11.77,-4.473],[13.883,-3.932],[15.193,-2.199]]);
// Each cutout lies above its own flight. The common landing turns
// through 180 degrees ahead of the stair and leaves the next run clear.
const offset=(tier:number)=>tier?1.135:-1.135;
const stairs:Plan=[[-15.158,-.887],[-9.26,-.887],[-9.26,.887],[-15.158,.887]];

function shell(k:Pier) {
  const {m,g,rod,rail} = k;
  const p=plan(hull), v=plan(hull.map(([u,d])=>[u*.94,d*.889]));
  wall(g,v,-1.49,level-.551,m.frame,p);
  wall(g,p,.562,level-.113,m.paper);
  g.extrude({points:p},level-.113,.113,m.oak);
  const edge=(i:number)=>f(hull[i][0],level,hull[i][1]);
  for (let i=0;i<hull.length;i++) {
    const a=edge(i), b=edge((i+1)%hull.length);
    rod(m.neon,lift(a,-.133),lift(b,-.133),.038);
    if (hull[i][1]===5 && hull[(i+1)%hull.length][1]===5) {
      rail(a,f(-4.035,level,5),m.silver,1.041,2.531,false,false);
      rail(f(-6.677,level,5),b,m.silver,1.041,2.531,false,false);
    } else rail(a,b,m.silver,1.041,2.531,false,false);
  }
  // A short brow bridges the fenders. Its far end lands inside the two
  // recessed gates so neither gangway leaves a step in the cabin threshold.
  const a=rim(x+4.179,float+.013,.395), b=rim(x+6.514,float+.013,.395);
  const c=f(-4.174,level+.014,4.88), d=f(-6.51,level+.014,4.88);
  spanDeck(g,m.silver,[b,d],[a,c],.094);
  for (const [p,q] of [[a,c],[b,d]]) rail(p,q,m.frame,1.069,1.8);
  for (const i of [-15.133,13.779]) rod(m.walnut,f(i,level+.174,4.61),rim(x-i*1.336,float+.395,1.24),.057);
}

function stair(k:Pier,tier:number) {
  const {m,g,rail,rod} = k;
  const y=level+tier*rise, sign=tier===0?1:-1;
  const start=sign>0?-15.118:-9.289;
  const lane:Face=(u,y,d=0)=>f(u,y,d+offset(tier));
  const pitch=5.829/17;
  for (let i=0;i<17;i++) {
    const u=start+sign*i*pitch,h=y+rise*(i+1)/17;
    const a=lane(u,h,.866), b=lane(u,h,-.866), c=lane(u+sign*pitch,h,.866), d=lane(u+sign*pitch,h,-.866);
    spanDeck(g,m.oak,sign>0?[b,d]:[a,c],sign>0?[a,c]:[b,d],.184);
    rod(m.silver,a,b,.043,.021);
  }
  for (const side of sides) {
    const a=lane(start,y,side*.837), b=lane(start+sign*5.829,y+rise,side*.837);
    rail(a,b,m.silver,.991,1.499,true);
    rod(m.frame,lift(a,-.052),lift(b,-.052),.127,.247);
    const d=side*.919;
    rail(lane(-15.131,y+rise,d),lane(-9.29,y+rise,d),m.silver,1.044,1.664,true);
  }
  const cap=sign>0?-15.164:-9.241;
  rail(lane(cap,y+rise,-.875),lane(cap,y+rise,.875),m.silver,1.044,1.664,true);
}

function salon(k:Pier,tier:number) {
  const {m,g,rod,rail,parts,post} = k;
  const y=level+tier*rise, top=y+rise, front=13.437-tier*.815, stern=-16.49+tier*.23;
  const r=4.104-tier*.413;
  g.extrude({points:plan(stage),holes:[plan(stairs.map(([u,d])=>[u,d+offset(tier)]))]},top-.181,.181,tier?m.oak:m.plaster);
  wall(g,plan(stage),top-.407,top-.182,m.paper);
  for (let j=0;j<stage.length;j++) {
    const [u,d]=stage[j],[a,b]=stage[(j+1)%stage.length];
    const p=f(u,top,d),q=f(a,top,b);
    rod(m.paper,lift(p,-.101),lift(q,-.101),.188,.276);
    rod(m.neon,lift(p,-.276),lift(q,-.276),.041);
    rail(p,q,m.silver,1.064,2.522,false,false);
  }
  for (const side of sides) {
    const edge=side*r;
    for (const [lo,hi] of !tier && side>0?[[stern,-6.532],[-4.131,front]]:[[stern,front]]) {
      parts(m.glass).quad(f(lo,y+.112,edge),f(hi,y+.112,edge),f(hi,top-.369,edge),f(lo,top-.369,edge));
      rod(m.paper,f(lo,y+.143,edge),f(hi,y+.143,edge),.137,.297);
      const n=Math.ceil((hi-lo)/2.354);
      for (let i=0;i<=n;i++) {
        const u=lo+(hi-lo)*i/n;
        rod(m.frame,f(u,y,edge),f(u,top-.218,edge),.103);
      }
    }
    // Slim salon lights, wall seats and groups of timber cafe tables.
    rod(m.warm,f(-15.918,top-.206,side*2.631),f(10.675,top-.206,side*2.631),.079,.059);
    for (let j=0;j<4;j++) {
      const u=-2.133+j*3.568, b=side*2.417;
      const [a,,d]=f(u,y,b);
      post(m.frame,a,d,y,y+.729,.058);
      post(m.oak,a,d,y+.716,y+.781,.577,.577,9);
      for (const s of sides) {
        const c=u+s*.908;
        rod(m.ash,f(c-.302,y+.44,b),f(c+.302,y+.44,b),.62,.094);
        rod(tier?m.oxblood:m.blue,f(c+s*.236,y+.453,b),f(c+s*.317,y+.926,b),.536,.114);
        for (const w of sides) rod(m.frame,f(c+w*.165,y,b),f(c+w*.165,y+.449,b),.043,.411);
      }
    }
  }
  for (const a of [front,stern]) {
    const shift=a===front?-.901:.128;
    parts(m.glass).quad(f(a,y,-r),f(a,y,r),f(a+shift,top-.314,r),f(a+shift,top-.314,-r));
    for (let j=-2;j<=2;j++) rod(m.paper,f(a,y,j*r/2),f(a+shift,top-.234,j*r/2),.109);
    for (const s of sides) parts(m.glass).triangle(f(a,y,s*r),f(a+shift,top-.314,s*r),f(a,top-.314,s*r));
  }
  // Narrow timber inlays along the main aisle. The soffit ribs and
  // light strips line up with the table bays below.
  for (const s of sides) {
    rod(tier?m.brass:m.walnut,f(-7.908,y+.004,s*1.468),f(10.452,y+.004,s*1.468),.061,.011);
  }
  for (let j=0;j<5;j++) {
    const u=-3.917+j*3.568;
    rod(tier?m.ash:m.paper,f(u,top-.227,-2.54),f(u,top-.227,2.54),.113,.096);
    for (const s of sides) rod(m.warm,f(u,top-.284,s*1.384),f(u,top-.284,s*1.698),.077,.019);
  }
  if(tier) {
    parts(m.blue).quad(f(-7.917,y+.008,-1.337),f(-7.917,y+.008,1.337),f(10.437,y+.008,1.337),f(10.437,y+.008,-1.337));
  }
  stair(k,tier);
}

function wings(k:Pier,side:number) {
  const {m,g,parts,rod,print} = k;
  const pt=(u:number,y:number)=>f(u,y,side*4.726);
  const inner=([u,y,d]:Vec3):Vec3=>[
    u+side*.04*Math.sin(bearing),y,d-side*.04*Math.cos(bearing),
  ];
  const sweep=(t:number,a:number,b:number,c:number)=>a*(1-t)**2+2*b*t*(1-t)+c*t*t;
  // The sentinel at the stern is a curved white fin edged in red rope light.
  const arc=(t:number,front:boolean)=>pt(front?sweep(t,-9.645,-11.523,-19.526):sweep(t,-17.219,-16.169,-19.526),
    level+sweep(t,0,5.839,7.509));
  for (let j=0;j<11;j++) {
    const low=j/11,high=(j+1)/11;
    const a=arc(low,false),b=arc(low,true),c=arc(high,true),d=arc(high,false);
    const [l,r,t,v]=side>0 ? [a,b,c,d] : [b,a,d,c];
    if (j===10) {
      parts(m.paper).triangle(l,r,t);
      parts(m.plaster).triangle(inner(r),inner(l),inner(t));
    } else {
      parts(m.paper).quad(l,r,t,v);
      parts(m.plaster).quad(inner(r),inner(l),inner(v),inner(t));
    }
    rod(m.neon,b,c,.064); rod(m.neon,a,d,.064);
  }
  const p=pt(12.462,level), q=pt(6.601,roof-.111);
  rod(m.paper,p,q,.137,.687);
  for (const s of sides) rod(m.neon,pt(12.462+.43*s,level),pt(6.601+.43*s,roof-.111),.05);
  const heading=bearing+(side<0?Math.PI:0);
  const [u,y,v]=f(9.291,level+3.326,side*4.873);
  const face:Face=localFace(u,v,heading);
  const ellipse=(mat:Finish,r:number,h:number,d:number)=>
    g.add(new CircleGeometry(1,22).scale(r,h,1).rotateY(-heading),mat,face(0,y,d));
  ellipse(m.neon,1.738,.576,0);
  ellipse(m.blue,1.655,.509,.017);
  print(face,m.vermilion,'浦江游览6',[0,y,.026],2.365,.397);
}

function wheelhouse(k:Pier) {
  const {m,rod,parts,post,ringBuoy}=k;
  const deck=level+rise;
  // The wheelhouse projects ahead of the upper lounge behind the
  // second-deck railing. Low swept screens meet the side light bands.
  for (const s of sides) {
    const yaw=bearing+(s<0 ? Math.PI : 0);
    const [u,y,d]=f(11.23,deck+.702,s*4.518);
    ringBuoy(u,y,d,yaw);
    const foot=f(14.331,deck,s*1.887), shoulder=f(13.764,deck+.927,s*1.693);
    const brow=f(12.17,roof-.336,s*1.666), postFoot=f(12.169,deck,s*1.886);
    const end=lift(postFoot,.927);
    if (s>0) {
      parts(m.paper).quad(foot,shoulder,end,postFoot);
      parts(m.spandrel).triangle(shoulder,brow,end);
    } else {
      parts(m.paper).quad(postFoot,end,shoulder,foot);
      parts(m.spandrel).triangle(shoulder,end,brow);
    }
    rod(m.paper,foot,shoulder,.108);
    rod(m.paper,shoulder,brow,.1);
    rod(m.opal,f(12.482,roof-.082,s*1.528),f(12.251,roof-.139,s*2.511),.062);
    const [x,,z]=f(13.146,roof,s*1.066);
    post(m.frame,x,z,roof,roof+.486,.074);
    rod(m.paper,f(12.976,roof+.486,s*1.066),f(13.381,roof+.486,s*1.066),.232,.232,7);
  }
  const side=(d:number)=>f(13.764,deck+.927,d*1.693);
  const bottom=(d:number)=>f(14.331,deck,d*1.887);
  const top=(d:number)=>f(12.17,roof-.336,d*1.666);
  parts(m.paper).quad(bottom(-1),side(-1),side(1),bottom(1));
  parts(m.spandrel).quad(side(-1),top(-1),top(1),side(1));
  parts(m.ash).quad(f(12.489,deck,-1.876),f(12.489,deck,1.876),
    f(11.624,roof-.245,1.877),f(11.624,roof-.245,-1.877));
  rod(m.walnut,f(12.048,deck+.724,-1.691),f(12.048,deck+.724,1.691),.279,.127);
  rod(m.warm,f(11.717,deck+2.062,-1.339),f(11.717,deck+2.062,1.339),.031,.054);
  for (const j of [-1,0,1]) rod(m.paper,side(j),top(j),.083);
  rod(m.paper,side(-1),side(1),.094,.168);
  rod(m.silver,top(-1),top(1),.128,.176);
}

function sunDeck(k:Pier) {
  const {m,rod,parts,post} = k;
  for (const s of sides) {
    const p=(j:number,d:number) => f(-2.745+11.114*Math.cos(j*Math.PI/20),roof+1.164+(3.493+d)*Math.sin(j*Math.PI/20),s*3.322);
    for (let i=0;i<20;i++) {
      for (const h of [0,.526]) rod(m.silver,p(i,h),p(i+1,h),.063);
      rod(m.silver,p(i,0),p(i+1,.526),.036);
      if (i%4===2&&s===1) rod(m.silver,p(i,0),[p(i,0)[0],p(i,0)[1],p(i,0)[2]+6.644],.048);
    }
    for (const u of [-13.859,8.369]) rod(m.frame,f(u,roof,s*3.322),f(u,roof+1.172,s*3.322),.109);
    for (let i=0;i<11;i++) {
      const u=-6.668+i*1.326;
      const p=(x:number,h:number,v:number)=>f(u+x,roof+h,s*2.652+v);
      for (const v of [-.452,.452]) {
        parts(m.aqua).quad(p(-.262,.42,v-.325),p(-.262,.42,v+.325),p(.245,.42,v+.325),p(.245,.42,v-.325));
        parts(m.glass).quad(p(-.262,.42,v-.325),p(-.339,.85,v-.325),p(-.339,.85,v+.325),p(-.262,.42,v+.325));
        rod(m.frame,p(0,0,v),p(0,.418,v),.128);
      }
    }
  }
  const [u,,v]=f(10.111,roof);
  post(m.paper,u,v,roof,roof+4.972,.093,.051);
  for (let i=0;i<3;i++) rod(m.silver,f(10.111,roof+3.108+i*.524,-.898),f(10.111,roof+3.108+i*.524,.898),.061);
  post(m.opal,u,v,roof+4.951,roof+5.164,.077);
  for (const s of sides) rod(m.frame,f(10.111,roof+3.922),f(12.476,roof+.082,s*2.163),.024);
}

export function pierBoat(k:Pier) {
  shell(k);
  salon(k,0);
  salon(k,1);
  for (const s of sides) wings(k,s);
  wheelhouse(k);
  sunDeck(k);
}
