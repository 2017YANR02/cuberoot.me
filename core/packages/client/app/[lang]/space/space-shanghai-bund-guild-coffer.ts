import type { Members } from './space-shanghai-tower-members';
import { sides, tau, type Kit, type V } from './space-shanghai-bund-guild-kit';

type Pt = [number,number];
type Relief = (u:number,v:number,h:number) => V;

// Curled bodies, antlers, whiskers and three-toed claws. A raised line drawing,
// not a reproduction of the individual scales on the painted original.
export function dragon(k:Kit, place:Relief, size:number, detail:boolean) {
  const { m }=k;
  const path=(points:Pt[],weight:number,offset=.016,o=m.gold)=>{
    const line=points.map(([x,y])=>place(size*x,size*y,offset*size));
    o.chain(line,weight*size,4);
  };
  const body:Pt[]=[
    [-.16,.24],[-.30,.17],[-.35,.04],[-.28,-.07],[-.13,-.08],[.02,.015],
    [.125,.155],[.239,.191],[.321,.105],[.31,-.009],[.186,-.144],[.023,-.237],
    [-.14,-.25],[-.263,-.22],[-.225,-.31],[-.105,-.37],[.022,-.351],
  ];
  path(body,.068);
  path([[-.036,.291],[-.127,.31],[-.205,.27],[-.19,.191],[-.089,.169],[-.018,.184]],.047);
  path([[-.079,.209],[-.035,.231],[-.125,.255],[-.16,.235]],.033);
  path([[-.15,.283],[-.21,.35],[-.22,.416]],.019);
  path([[-.204,.34],[-.271,.325],[-.297,.37]],.017);
  path([[-.139,.308],[-.123,.379],[-.065,.409]],.014);
  path([[-.082,.173],[.014,.097],[.043,.117],[.046,.16]],.012);
  path([[-.13,.278],[-.108,.276]],.021,.047,m.dark);
  for(const side of sides){
    const arm:Pt[]=side===1 ? [[.21,.164],[.197,.283],[.132,.302],[.12,.36]]
      : [[-.16,-.068],[-.123,.022],[-.044,.008],[-.02,.062]];
    const leg:Pt[]=side===1 ? [[.253,-.073],[.32,-.108],[.307,-.201],[.348,-.219]]
      : [[.044,-.245],[.123,-.264],[.129,-.334],[.201,-.344]];
    for(const limb of [arm,leg]) {
      path(limb,.029);
      const [x,y]=limb[limb.length-1];
      for(const n of [-1,0,1]) path([[x,y],[x+n*.032,y+(limb===arm?.041:-.042)]],.013);
    }
  }
  if(!detail)return;
  for(let i=1;i<body.length-4;i++) {
    const [x,y]=body[i], [u,v]=body[i+1],len=Math.hypot(x-u,y-v);
    const a=(y-v)/len,b=(u-x)/len;
    path([[x+.027*a,y+.027*b],[x+.067*a+(x-u)*.26,y+.067*b+(y-v)*.26],
      [u+.028*a,v+.028*b]],.012,.028);
    path([[x-.033*a,y-.033*b],[x+.003*a,y+.003*b]],.011,.054,m.dark);
  }
  const pearl:Pt[]=Array.from({length:13},(_,i)=>[.052+.042*Math.cos(i*tau/12),.26+.042*Math.sin(i*tau/12)]);
  path(pearl,.022);
  path([[.016,.26],[.059,.301],[.093,.302],[.074,.346]],.014);
}

export const cofferX=16.23;
export function coffer(k:Kit) {
  const { m,box }=k;
  const x=cofferX, y=6.285, apothem=2.018, r=apothem/Math.cos(Math.PI/8);
  const oct=(i:number,radius:number,lift:number):V=>[
    x+radius*Math.cos((i-.5)*tau/8),y+lift,radius*Math.sin((i-.5)*tau/8)];
  const at=(j:number,z:number,h:number):V=>[
    x+z*Math.cos(j*tau/8),y+h,z*Math.sin(j*tau/8)];
  // The four polygonal spandrels, then the perimeter. No plane above
  // the viewer cuts off the octagonal opening.
  const a=.41421356237*apothem;
  for(const u of sides) for(const v of sides) {
    const p:V=[x+u*apothem,y,v*apothem], q:V=[x+u*a,y,v*apothem], s:V=[x+u*apothem,y,v*a];
    m.dark.triangle(p,q,s);
    const center:V=[x+u*1.64,y-.01,v*1.64];
    const l:V=[x+u*1.91,y-.012,v*1.91], n:V=[x+u*1.29,y-.012,v*1.91], b:V=[x+u*1.91,y-.012,v*1.29];
    m.blue.triangle(l,n,b);
    m.gold.chain([l,n,b],.028,4,true);
    for(const pts of [[l,n],[l,b],[n,b]])m.green.strut(center,[(pts[0][0]+pts[1][0])/2,y-.025,(pts[0][2]+pts[1][2])/2],.044);
  }
  for(const side of sides) {
    box(m.wood,x+side*(apothem+.283),y+.083,0,.566,.16,7.43);
    box(m.wood,x,y+.085,side*(apothem+.848),2*apothem,.169,1.696);
    box(m.red,x+side*(apothem+.123),y-.062,0,.216,.199,7.41);
    box(m.red,x,y-.059,side*(apothem+.109),2*apothem+.1,.181,.192);
  }
  function ring(o:Members,rad:number,dy:number,width:number,depth=width) {
    const path=Array.from({length:8},(_,i)=>oct(i,rad,dy));
    o.chain(path,width,4,true,depth);
  }
  ring(m.red,r+.024,-.008,.238,.184);
  ring(m.gold,r+.117,-.101,.045);
  ring(m.gold,r-.075,-.101,.058);
  ring(m.lit,r-.114,.023,.025);
  for(let j=0;j<5;j++){
    const rad=r-.045-j*.273,yr=j*.226;
    for(let i=0;i<8;i++) {
      const a=oct(i,rad,yr),b=oct(i+1,rad,yr);
      const c=oct(i+1,rad-.275,yr+.231), d=oct(i,rad-.275,yr+.231);
      m.dark.quad(a,b,c,d);
      for (const f of [.125,.375,.625,.875]) {
        const along=(u:V,v:V,t:number):V=>[u[0]+(v[0]-u[0])*t,u[1],u[2]+(v[2]-u[2])*t];
        const lo=along(a,b,f),hi=along(d,c,f);
        const end:V=[hi[0],yr+y+.039,hi[2]];
        const start:V=[lo[0],yr+y+.039,lo[2]];
        m.red.strut(start,end,.092,4,.117);
        const tip=along(start,end,.94);
        m.gold.strut([tip[0],tip[1]-.066,tip[2]],[tip[0],tip[1]+.052,tip[2]],.099);
        m.wood.strut(end,hi,.089);
      }
    }
    ring(m.wood,rad-.196,yr+.111,.109,.106);
    ring(m.gold,rad-.185,yr+.058,.022);
  }
  const cei=y+1.122, rad=.68, shell=r-.045-5*.273;
  for(let i=0;i<8;i++) {
    m.dark.quad(oct(i,shell,1.127),oct(i+1,shell,1.127),oct(i+1,.704,1.136),oct(i,.704,1.136));
    const p=at(i+.5,r-.07,.044), q=at(i+.5,shell,1.109);
    m.gold.strut(p,q,.056);
  }
  // Gilt dragon on the underside of the circular boss.
  const point=(i:number,r:number,h:number):V=>[x+r*Math.cos(i*tau/48),cei+h,r*Math.sin(i*tau/48)];
  for (let i=0;i<48;i++) {
    m.dark.triangle([x,cei+.036,0],point(i,.722,.036),point(i+1,.722,.036));
    m.gold.quad(point(i,rad,0),point(i+1,rad,0),point(i+1,.579,0),point(i,.579,0));
    m.lit.strut(point(i,.57,.013),point(i+1,.57,.013),.017);
    if (!(i%2)) m.dark.strut(point(i,.616,-.009),point(i+1,.644,-.009),.024);
  }
  ring(m.gold,.721,1.102,.089);
  dragon(k,(u,v,h)=>[x+u,cei-h,v],1.19,true);
}
