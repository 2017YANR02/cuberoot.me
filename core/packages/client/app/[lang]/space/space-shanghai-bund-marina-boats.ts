import { CylinderGeometry, SphereGeometry } from 'three';
import type { Vec3 } from './space-state';
import { localFace, type Face, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { box, pontoon, water, type Basin } from './space-shanghai-bund-marina-kit';

type Model = 'express' | 'sedan' | 'flybridge' | 'hardtop' | 'sail';
type Berth = {
  stern: Point;
  heading: number;
  length: number;
  beam: number;
  model: Model;
  navy?: boolean;
  // Signed distance from centreline to the side of the pontoon.
  cleat: number;
  // The short fingers stop before the bow. The parallel wharf is full length.
  reach: number;
};

const stations = [
  [0,.781],[.051,.931],[.179,.995],[.383,1],[.563,.973],[.708,.899],
  [.794,.774],[.878,.558],[.944,.331],[.981,.134],[1,.018],
];

function roundedWindow(m: Members, centre: Vec3, f: Face, length: number, height: number) {
  const [x,y,z] = centre;
  const theta = (i:number) => i*Math.PI/4;
  const pt = (i:number) => f(x+.5*length*Math.cos(theta(i)),y+.5*height*Math.sin(theta(i)),z);
  for(let j=1;j<7;j++) {
    if(z>0) m.triangle(pt(0),pt(j),pt(j+1));
    else m.triangle(pt(0),pt(j+1),pt(j));
  }
}

// A series of chine, boot stripe, rub rail and sheer sections. Keep the bow
// raked below the waterline and give the transom a recessed bathing platform.
function mould({m}: Basin, f: Face, length: number, beam: number, h: number, finish: Members, sailing=false) {
  const row = (side: number, height: number, width: number, rake: number) =>
    stations.map(([u,k]) => {
      const rise = Math.max(0,(u-.577)/.423)**1.67;
      return f(length*(u-rake*rise)+rake*1.73,water+height*(1+.242*rise),side*width*k*beam*.5);
    });
  const loft = (a: Vec3[], b: Vec3[], side: number, skin: Members) => {
    for(let i=1;i<a.length;i++) {
      if(side>0) skin.quad(a[i-1],a[i],b[i],b[i-1]);
      else skin.quad(a[i-1],b[i-1],b[i],a[i]);
    }
  };
  const bands: [number,number,number,Members][] = [
    [-.643,.57,.173,m.rubber],[.119,.864,.094,m.rubber],
    [.192,.895,.083,m.frame],[h-.082,.996,.004,finish],[h,1,0,m.porcelain],
  ];
  const profile = (sign:number) => bands.map(([y,w,r])=>row(sign,y,w,r));
  const left=profile(-1), right=profile(1), front=stations.length-1;
  for(let i=1;i<bands.length;i++) {
    const paint=bands[i][3];
    loft(left[i-1],left[i],-1,paint);
    loft(right[i-1],right[i],1,paint);
    paint.quad(left[i-1][0],right[i-1][0],right[i][0],left[i][0]);
    paint.quad(left[i-1][front],left[i][front],right[i][front],right[i-1][front]);
  }
  const a=left[4], b=right[4];
  loft(a,b,-1,m.porcelain);
  const lift=(p:Vec3,y:number): Vec3=>[p[0],p[1]+y,p[2]];
  for (const line of [a,b]) {
    m.steel.chain(line,.051);
    const top=line.map(p=>lift(p,sailing?.574:.637));
    m.steel.chain(top.slice(2),.035);
    for (const j of [2,3,4,5,7,9]) m.steel.strut(line[j],top[j],.029);
    if (length>20 && !sailing) m.light.chain(line.slice(2,8).map(v=>lift(v,-.055)),.028);
  }
  m.steel.strut(lift(a[front],sailing?.574:.637),lift(b[front],sailing?.574:.637),.038);
  // Portholes follow the actual outward slope of the hull, on the
  // near-flat shoulder. Their rim is proud of the topside plating.
  if(!sailing) for(const side of [-1,1]) {
    for(const [u,w] of [[.207,.049],[.327,.063],[.474,.039],[.566,.041]]) {
      const frame: Face=(x,y)=>{
        const t=(y-water-.192)/(h-.274), s=(x-1.73*(.083-.079*t))/length;
        const j=stations.findIndex(([v])=>v>s);
        const [x0,r0]=stations[j-1], [x1,r1]=stations[j];
        const r=r0+(s-x0)*(r1-r0)/(x1-x0);
        return f(x,y,side*(beam*.5*r*(.895+t*.101)+.013));
      };
      roundedWindow(m.visor,[length*u,water+.617*h,side],frame,length*w,h*.146);
    }
  }
}

function moor(site:Basin, f:Face, berth:Berth, h:number) {
  const {m,g}=site, {length,beam,reach,cleat,model}=berth;
  const sign=Math.sign(cleat), twin=model==='sail';
  for(const u of [.108,.699]) {
    const x=u*length, d=beam*(u<.2?.462:.441)*sign;
    const q=f(x,h+.084,d);
    const end=Math.min(reach,u>.5?x+.813:-.381);
    const p=f(end,pontoon+.119,cleat+sign*.167);
    const mid:Vec3=[(p[0]+q[0])*.5,(p[1]+q[1])*.5-.19,(p[2]+q[2])*.5];
    m.cable.chain([q,mid,p],.039);
    for(const [u,y,z] of [[end,pontoon,cleat+sign*.167],[x,h,d]]) {
      box(m.steel,[.344,.047,.056],[u,y+.126,z],f);
      for(const dx of [-.069,.069]) m.steel.strut(f(u+dx,y,z),f(u+dx,y+.114,z),.042);
    }
  }
  // Two to three soft fenders on the mooring side, clear of the finger.
  for(const t of length>18?[.265,.388,.511]:[.271,.459]) {
    const edge=sign*(beam*.5+.085), y=h-.463, x=t*length;
    const j=stations.findIndex(([s])=>s>t);
    const [x0,r0]=stations[j-1], [x1,r1]=stations[j];
    const r=r0+(t-x0)*(r1-r0)/(x1-x0);
    const rail=sign*beam*(twin?.371+.1145*r:.5*r);
    m.cable.strut(f(x,h+(twin?.574:.637),rail),f(x,y+.24,edge),.017);
    g.add(new CylinderGeometry(.088,.117,.524,6),m.porcelain.material,f(x,y,edge));
    m.navy.strut(f(x,y+.171,edge),f(x,y+.207,edge),.214,6);
  }
  if(twin) return;
  box(m.porcelain,[1.204,.176,beam*.786],[-.444,water+.461,0],f);
  box(m.teak,[1.074,.038,beam*.753],[-.469,water+.562,0],f);
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) {
      const y=water+.57+(h-water-.57)*(j+1)/4;
      const depth=y+.069-(water+.537);
      box(m.porcelain,[.285,depth,beam*.163],[-.71+j*.284,y+.069-depth*.5,side*.292*beam],f);
      box(m.teak,[.311,.024,beam*.15],[-.718+j*.284,y+.077,side*.292*beam],f);
    }
  }
}

// The glazing has a curved plan, a sloping screen, a projecting roof and
// swept rear quarters. The saloon on a flybridge is taller than the express.
function cabin({m,g}:Basin, f: Face, berth:Berth, y:number) {
  const {length:L,beam:B,model}=berth;
  const raised=model==='flybridge'||model==='hardtop', sport=model==='express';
  const low=y+(sport?.275:.416), high=low+(sport?.824:raised?1.61:1.299);
  const rear=L*(sport?.322:.194), nose=L*.723;
  const ring = (x:number,u:number,w:number,h:number) => ([
    [x,-.73],[x+.038*L,-.989],[u-.136*L,-1],[u-.039*L,-.836],
    [u,-.336],[u,.336],[u-.039*L,.836],[u-.136*L,1],[x+.038*L,.989],[x,.73],
  ] as Point[]).map(([s,d])=>f(s,h,d*B*w));
  const base=ring(rear,nose,.396,y-.04);
  const sill=ring(rear-.019*L,nose,.402,low);
  const head=ring(rear+.021*L,nose-.114*L,.351,high);
  const top=ring(rear-.061*L,nose-.083*L,.393,high+.224);
  const skin=(a:Vec3[],b:Vec3[],paint:Members)=>{
    for(let j=0;j<a.length;j++) {
      const k=(j+1)%a.length;
      paint.quad(a[j],b[j],b[k],a[k]);
    }
  };
  skin(base,sill,m.porcelain); skin(sill,head,m.visor);
  skin(head,top,m.porcelain);
  for(let i=1;i<top.length-1;i++)m.porcelain.triangle(top[0],top[i+1],top[i]);
  for (const j of [0,1,3,6,8,9]) m.porcelain.strut(sill[j],head[j],j===1||j===8?.183:.064);
  m.steel.chain(sill,.045,4,true);
  const x=(rear+nose)*.5-.048*L;
  for(const d of [-1,1]) {
    const side=(a:number)=>d*a*B;
    m.porcelain.strut(f(rear-.088*L,y,side(.376)),f(rear+.053*L,high+.109,side(.359)),.115,4,.274);
    m.steel.strut(f(x+.119*L,low,side(.403)),f(x+.015*L,high,side(.354)),.063);
    box(m.hide,[L*.104,.152,B*.196],[L*.793,y+.247,side(.105)],f);
    box(m.porcelain,[L*.095,.211,B*.189],[L*.791,y+.103,side(.105)],f);
    m.light.strut(f(rear,high-.034,side(.36)),f(x,high-.034,side(.356)),.033);
  }
  box(m.teak,[rear*.87,.071,B*.709],[rear*.497,y+.032,0],f);
  box(m.hide,[.752,.437,B*.592],[.829,y+.273,0],f);
  box(m.hide,[.264,.589,B*.578],[.571,y+.566,0],f);
  const upper=high+.224;
  if(!raised) {
    box(m.visor,[L*.169,.042,B*.386],[x+.19,upper+.027,0],f);
    m.steel.strut(f(x-1.13,upper,0),f(x-1.386,upper+1.266,0),.054);
    g.add(new CylinderGeometry(.253,.304,.179,9),m.porcelain.material,f(x-1.157,upper+.111,0));
    return;
  }
  box(m.porcelain,[L*.232,.262,B*.536],[x-.037*L,upper+.105,0],f);
  box(m.teak,[L*.211,.056,B*.519],[x-.044*L,upper+.261,0],f);
  const roofY=upper+2.267;
  for(const side of [-1,1]) {
    const d=side*B;
    const foot=f(x-.151*L,upper+.138,d*.242), rear=f(x-.127*L,roofY,d*.202);
    m.porcelain.strut(foot,rear,.144,4,.202);
    m.steel.strut(f(x+.067*L,upper+.269,d*.224),f(x+.041*L,roofY,d*.193),.065);
    box(m.hide,[.713,.516,.637],[x-.449,upper+.543,d*.11],f);
    box(m.hide,[.198,.514,.643],[x-.711,upper+.872,d*.11],f);
    const a=f(x-.15*L,upper+.231,d*.264), b=f(x+.069*L,upper+.234,d*.264);
    const c=f(x+.049*L,upper+.914,d*.247), e=f(x-.119*L,upper+.729,d*.247);
    if(side>0) m.visor.quad(a,b,c,e);
    else m.visor.quad(a,e,c,b);
    m.steel.strut(c,e,.046);
  }
  box(m.visor,[.398,.719,B*.415],[x+.041*L,upper+.633,0],f);
  const shade=model==='hardtop'?m.porcelain:m.hide;
  const p=(i:number,d:number)=>f(x+L*(i*.066-.177),roofY+.152*(1-((i-2)/2)**2),d*B*.287);
  for(let j=1;j<=4;j++) {
    shade.quad(p(j-1,-1),p(j-1,1),p(j,1),p(j,-1));
    for(const d of [-1,1]) shade.strut(p(j-1,d),p(j,d),.061,4,.136);
  }
  const pole=x-.135*L;
  m.steel.strut(f(pole,roofY,0),f(pole-.258,roofY+1.119,0),.063);
  m.steel.strut(f(pole-.24,roofY+.955,-.559),f(pole-.24,roofY+.955,.559),.042);
  g.add(new CylinderGeometry(.321,.384,.242,10),m.porcelain.material,f(pole,roofY+.293,0));
  g.add(new SphereGeometry(.228,9,5),m.porcelain.material,f(pole,roofY+.474,0));
}

// The south-east corner has twin-hulled sailing craft rather than another
// powerboat. Represent the mainsail packed along its boom, as in port.
function catamaran(site:Basin, f:Face, boat:Berth) {
  const {m}=site, {beam:B,length:L}=boat;
  const h=water+1.376;
  for(const side of [-1,1]) {
    const hull:Face=(s,y,d=0)=>f(s,y,d+side*B*.371);
    mould(site,hull,L,B*.229,1.376,m.porcelain,true);
    box(m.visor,[L*.391,.224,.04],[L*.383,h-.409,side*B*.471],f);
  }
  box(m.porcelain,[L*.701,.269,B*.594],[L*.376,h-.102,0],f);
  box(m.teak,[L*.216,.047,B*.568],[L*.141,h+.049,0],f);
  box(m.visor,[L*.321,1.452,B*.697],[L*.427,h+.756,0],f);
  box(m.porcelain,[L*.438,.182,B*.751],[L*.386,h+1.532,0],f);
  for(const d of [-1,1]) {
    for(const x of [.19,.32,.46,.581]) m.porcelain.strut(f(L*x,h,d*B*.352),f(L*x-.37,h+1.484,d*B*.35),.109);
    m.steel.strut(f(L*.878,h,0),f(L*.878,h,d*B*.366),.117);
  }
  const mast=L*.558, head=f(mast,h+L*1.145,0);
  m.porcelain.strut(f(mast,h,0),head,.194,8);
  for(const side of [-1,1]) {
    for(const x of [.065,.917]) m.cable.strut(f(x*L,h,B*.371*side),head,.028);
    const spread=f(mast,h+L*.582,side*B*.232);
    m.steel.strut(f(mast,h+L*.582,0),spread,.073);
    m.cable.chain([f(mast,h,B*.416*side),spread,head],.023);
  }
  m.steel.strut(f(mast,h+2.44,0),f(.092*L,h+2.54,0),.104);
  m.navy.strut(f(mast,h+2.641,0),f(.105*L,h+2.742,0),.358,7);
  m.light.strut(head,f(mast,h+L*1.145+.172,0),.097);
  moor(site,f,boat,h);
}

export function vessel(site:Basin, berth:Berth) {
  const {stern:[x,z],heading,length,beam,model,navy}=berth;
  const f=localFace(x,z,heading);
  if(model==='sail') return catamaran(site,f,berth);
  const freeboard=length*.052+.583;
  mould(site,f,length,beam,freeboard,navy?site.m.navy:site.m.porcelain);
  cabin(site,f,berth,water+freeboard);
  moor(site,f,berth,water+freeboard);
}
