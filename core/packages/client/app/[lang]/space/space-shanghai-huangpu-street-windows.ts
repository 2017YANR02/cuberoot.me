import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { attic, box, course, eave, moulding, pair, pane, reveal, run, shifted,
  type Edge, type House, type StreetEdge } from './space-shanghai-huangpu-street-kit';

const rows = [
  {bottom:6.605, sill:6.793, head:9.294, top:9.975},
  {bottom:9.975, sill:10.782, head:13.284, top:14.005},
  {bottom:14.005, sill:14.775, head:17.211, top:17.775},
  {bottom:attic, sill:18.739, head:20.568, top:eave},
];

// Short iron members receive no buried end plates. Keep three sides for
// edge-on views from the pavement without separate meshes for every sash.
export function rail(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) {
  const l=x-w/2, r=x+w/2, b=y-h/2, a=y+h/2;
  pane(m,f,l,r,b,a,d);
  if (w>h) {
    m.quad(f(r,a,d-t),f(l,a,d-t),f(l,a,d),f(r,a,d));
    m.quad(f(r,b,d),f(l,b,d),f(l,b,d-t),f(r,b,d-t));
  } else {
    m.quad(f(l,b,d),f(l,a,d),f(l,a,d-t),f(l,b,d-t));
    m.quad(f(r,b,d-t),f(r,a,d-t),f(r,a,d),f(r,b,d));
  }
}

// The original red brick lintels are shallow segments over flat steel heads.
// Seven radial divisions follow the intrados rather than a painted rectangle.
function lintel({m}: House, f: Face, y: number, w: number) {
  const half=w/2+.022, rise=.112, radius=(half*half+rise*rise)/(2*rise);
  const angle=Math.asin(half/radius);
  const arch = (u: number, r: number, d: number) => {
    const theta=(u*2-1)*angle;
    return f((radius+r)*Math.sin(theta),y+rise-radius+(radius+r)*Math.cos(theta),d);
  };
  const cap = (t: number, d: number) => f(half*(2*t-1),y,d);
  for (const i of run(7)) {
    const a=i/7, b=(i+1)/7;
    const lowA=arch(a,0,.036), lowB=arch(b,0,.036);
    if (i!==0) m.iron.triangle(cap(a,.036),lowB,lowA);
    if (i!==6) m.iron.triangle(cap(a,.036),cap(b,.036),lowB);
    const highA=arch(a,.218,.049), highB=arch(b,.218,.049);
    m.fired.quad(lowB,highB,highA,lowA);
    m.fired.quad(highB,arch(b,.218,-.014),arch(a,.218,-.014),highA);
    if (i===0 || i===6) {
      const k=i===0 ? a : b;
      m.fired.quad(arch(k,0,.036),arch(k,.218,.049),arch(k,.218,-.014),arch(k,0,-.014));
    }
    if (i>0) m.stone.quad(arch(a-.006,.004,.038),arch(a+.006,.004,.038),
      arch(a+.006,.214,.051),arch(a-.006,.214,.051));
  }
}

function sash(k: House, edge: Edge, x: number, w: number, row: number, id: number) {
  const {m}=k, f=shifted(edge.f,x), half=w/2, metal=row===3;
  const {sill,head}=rows[row], h=head-sill;
  const glass = id%13<3 ? m.warm : id%5<2 ? m.blue : m.cool;
  reveal(metal ? m.charcoal : m.stone,f,-half,half,sill,head,-.202);
  pane(glass,f,-half,half,sill,head,-.201);
  for (const side of pair) rail(m.iron,f,side*(half-.029),sill+h/2,-.121,.058,h,.087);
  rail(m.iron,f,0,sill+h/2,-.11,.047,h,.093);
  for (const level of metal ? [.014,.708,.986] : [.012,.488,.722,.987]) {
    rail(m.iron,f,0,sill+h*level,-.101,w-.094,.045,.085);
  }
  if (metal) {
    box(m.charcoal,f,0,head+.053,.025,w+.193,.103,.166);
    box(m.silver,f,0,sill-.037,.026,w+.123,.084,.165);
  } else {
    box(m.sill,f,0,sill-.052,-.023,w+.162,.104,.413);
    lintel(k,f,head,w);
  }
  if (!metal && id%13===9) {
    // An occasional outward-opening casement, with a dark room behind it.
    const b=sill+.045, t=sill+.708*h, l=-half+.054;
    const open: Face=(u,y,d=0)=>f(l+u*.546-d*.838,y,-.075+u*.838+d*.546);
    const span=half-.091;
    pane(m.clear,open,0,span,b,t,0);
    for (const a of [0,span]) box(m.iron,open,a,(b+t)/2,0,.04,t-b+.032,.041);
    for (const a of [b,sill+.488*h,t]) box(m.iron,open,span/2,a,0,span-.023,.034,.046);
  }
}

// Louvered enclosures and rainwater hoppers were retained on the restored
// facades. The metal attic has smaller, uncovered condenser fans.
export function condenser(k: House, f: Face, x: number, y: number, exposed = false) {
  const {m}=k;
  const w=exposed ? .81 : 1.072, h=exposed ? .608 : .737;
  box(exposed?m.silver:m.charcoal,f,x,y,.237,w,h,.426);
  if (exposed) {
    const point=(i: number,r: number,d: number) => f(x-.072+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5),d);
    for (const i of run(10)) {
      m.shade.triangle(point(i,.248,.454),point(i+1,.248,.454),f(x-.072,y,.454));
      m.silver.quad(point(i,.197,.458),point(i,.214,.458),point(i+1,.214,.458),point(i+1,.197,.458));
    }
    for (const i of [-1,0,1]) pane(m.zinc,f,x+.259,x+.344,y+i*.081,y+.026+i*.081,.461);
  } else {
    for (const i of run(7)) {
      const v=y+.064+(i-3)*.102;
      m.zinc.quad(f(x+w/2,v-.084,.498),f(x+w/2,v,.445),f(x-w/2,v,.445),f(x-w/2,v-.084,.498));
    }
    for (const s of pair) rail(m.silver,f,x+s*(w/2-.019),y,.503,.036,h,.063);
  }
  for (const s of pair) m.iron.strut(f(x+s*w*.354,y-h/2-.017,-.012),f(x+s*w*.354,y-h/2-.017,.433),.05);
}

function lines(k: House, edge: StreetEdge) {
  const {m}=k;
  for (const y of [6.605,9.975,14.005]) {
    moulding(m.stone,edge,y-.126,y-.076,.059);
    moulding(m.sill,edge,y-.076,y+.016,.119);
  }
  course(m.fired,edge,0,edge.w,17.775,18.003);
  moulding(m.charcoal,edge,18.003,18.109,.268);
  moulding(m.lamp,edge,18.024,18.068,.292,.261);
  moulding(m.zinc,edge,18.109,attic,.401);
  // Drip edge of the original roofline below the set-back addition.
  const a=[0,...edge.joints,edge.w], b=[0,...edge.upper.joints,edge.upper.w];
  for (let i=1;i<a.length;i++) m.zinc.quad(edge.f(a[i-1],attic,.401),
    edge.f(a[i],attic,.401),edge.upper.f(b[i],attic+.173),edge.upper.f(b[i-1],attic+.173));
  moulding(m.charcoal,edge.upper,eave-.183,eave-.098,.132);
  moulding(m.silver,edge.upper,eave-.098,eave,.256);
  moulding(m.lamp,edge.upper,eave-.074,eave-.046,.262,.253);
}

function plumbing(k: House, edge: StreetEdge, x: number) {
  const {m}=k, f=shifted(edge.f,x);
  m.iron.strut(f(0,.264,.15),f(0,17.69,.15),.108,7);
  for (const y of [.45,3.46,6.49,9.88,13.91,17.44])
    box(m.charcoal,f,0,y,.131,.176,.068,.22);
  box(m.iron,f,0,17.687,.158,.261,.211,.271);
  box(m.iron,f,0,17.841,.169,.367,.115,.356);
  box(m.zinc,f,0,17.932,.172,.423,.062,.38);
}

function straps(k: House, f: Face, x: number, y: number) {
  const p=(i: number, r: number) => f(x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r,.022);
  for (const i of run(8)) k.m.iron.triangle(p(i,i%2 ? .11 : .164),p(i+1,i%2 ? .164 : .11),f(x,y,.047));
}

export function streetWindows(k: House, edge: StreetEdge) {
  const {m}=k;
  const tip=edge.side==='tip', arc=edge.side==='curve', count=edge.count;
  const offset=edge.side==='daming'?11:edge.side==='jinshan'?39:0;
  lines(k,edge);
  for (const row of run(4)) {
    const metal=row===3, {bottom,sill,head,top}=rows[row], part=metal?edge.upper:edge;
    const {f,w}=part, pitch=w/count, span=metal ? .99 : tip?1.056:1.167;
    let left=0;
    const wall=(a: number,b: number,y: number,t: number) => {
      course(metal?m.zinc:m.brick,part,a,b,y,t);
      if (!metal) return;
      for (let u=Math.ceil((a+.02)/.198)*.198;u<b-.014;u+=.198)
        m.charcoal.quad(f(u-.012,y,.005),f(u+.012,y,.005),f(u+.012,t,.005),f(u-.012,t,.005));
    };
    for (let i=0;i<count;i++) {
      const x=tip?(i===0 ? .514 : .797)*w:(i+.5)*pitch;
      const id=offset+7*i+row*23;
      const l=x-span/2, r=x+span/2;
      wall(left,l,bottom,top);
      wall(l,r,bottom,sill);
      wall(l,r,head,top);
      sash(k,part,x,span,row,id);
      const side=i%2===0 ? 1 : -1;
      if (tip) {
        if (!i && row!==1 && !metal) condenser(k,f,x-1.222,sill+.57);
      } else if (!arc && id%8<(metal?4:6)) {
        const shift=metal?1.038:1.249;
        condenser(k,f,x+side*shift,sill+(metal ? .444 : .824),metal);
        if (!metal) {
          const u=x+side*(shift+.35);
          m.charcoal.strut(f(u,sill+.48,.076),f(u,sill-.242,.076),.038);
        }
      }
      if (!metal && (row===2 || id%11<3) && !tip) {
        // Short projecting clothes rails attach to the head, not the air boxes.
        const y=head-.31;
        for (const side of pair)
          m.iron.strut(f(x+side*.736,y,.016),f(x+side*.736,y,.646),.033);
        for (const d of [.422,.625]) m.iron.strut(f(x-.783,y,d),f(x+.783,y,d),.032);
      }
      if (!metal && row>0 && i>0) straps(k,f,i*pitch-.211,head+.096);
      left=r;
    }
    wall(left,w,bottom,top);
  }
  if (edge.side==='daming' || edge.side==='jinshan') {
    for (let i=2;i<count;i+=2) plumbing(k,edge,i*edge.w/count);
    plumbing(k,edge,edge.side==='daming' ? .262 : edge.w-.263);
  }
}
