import { DoubleSide } from 'three';
import { front, length, localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { shipAngle, shipOrigin, shipRun, shipSails, shipTroughs, shipWalkKey,
  shipWall } from './space-shanghai-banks31-jiangnan-ship-plan';

function quay(k: Landscape) {
  const {box,granite,paving,steel,light} = k;
  for (let j=1;j<shipWall.length;j++) {
    const a=shipWall[j-1],b=shipWall[j],w=length(a,b);
    const f=front(a,b);
    box(granite,0,-.826,.321,w+.047,2.284,.776,f);
    box(paving,0,.372,.321,w+.069,.154,.807,f);
    box(steel,0,-.141,-.087,w+.03,.141,.065,f);
    const n=Math.ceil(w/3.437);
    for (let i=0;i<n;i++) {
      const u=w*(i/n-.5);
      box(steel,u,.817,.335,.116,.919,.134,f);
      box(steel,u,.497,.335,.165,.164,.192,f);
      if (i%3===1) {
        box(steel,u,1.254,.335,.213,.132,.199,f);
        box(light,u,1.248,.439,.173,.067,.047,f);
      }
      if (w>30&&i%4===0) {
        box(granite,u,-.462,-.063,.68,1.691,.413,f);
        for (const s of signs) box(steel,u+s*.242,-.489,-.282,.147,1.684,.075,f);
        box(paving,u,.393,-.064,.845,.162,.648,f);
      }
    }
    for (const y of [.691,.943,1.243])
      steel.strut(f(-w/2,y,.335),f(w/2,y,.335),y>1 ? .088 : .052,6);
  }
}

function shelters(k: Landscape, sail: Members, frame: Members) {
  const {box,post,steel,granite,light,bark} = k;
  for (const {x,z,w,d,angle} of shipSails) {
    const f=localFace(x,z,angle);
    const rise=(u:number,v:number)=>3.386+.702*v*Math.cos(Math.PI*u)+.839*(1-v*v)*(1-.61*u*u);
    function at(u:number,v:number): Vec3 {
      const sx=1-.13*(1-v*v);
      const sz=1-.175*Math.sin(Math.PI*u)**2;
      return f(.498*w*u*sx,rise(u,v),.499*d*v*sz);
    }
    for (const s of signs) {
      for (const t of [-1,0,1]) {
        const u=.473*w*t,v=.459*d*s;
        const [a,,b]=f(u,0,v),tip=at(t,s);
        post(granite,a,b,-.071,.291,.163,.139,8);
        frame.strut(f(u,.251,v),tip,.124,8);
        // Braces meet the raked post at the actual height of the
        // collar, rather than on the vertical through its footing.
        const t0=(1.716-.251)/(tip[1]-.251);
        const head:Vec3=[a+t0*(tip[0]-a),1.716,b+t0*(tip[2]-b)];
        for (const q of signs) {
          const side=t===q ? at(t,s*.296) : at(t+.24*q,s);
          frame.strut(head,side,.065,6);
        }
        box(steel,head[0],head[1],head[2],.168,.081,.187);
      }
      // Slatted seats remain against the posts, leaving the long
      // sightline through all three canopies open to walkers.
      for (const t of signs) {
        const u=t*3.174,v=2.134*s;
        box(granite,u,.172,v,3.539,.379,.564,f);
        for (let j=-2;j<=2;j++) box(bark,u,.416,v+.125*j,3.694,.093,.111,f);
        for (const q of signs) box(steel,u+1.396*q,.348,v,.087,.096,.623,f);
      }
    }
    for (let i=-10;i<10;i++) {
      const a=i/10,b=(i+1)/10;
      for (const s of signs)frame.strut(at(a,s),at(b,s),.091,6);
      for (let j=-4;j<4;j++) {
        const c=j/4,d=(j+1)/4;
        sail.quad(at(a,c),at(a,d),at(b,d),at(b,c));
      }
      if (i%2===0) {
        const [u,y,v]=at(a,0);
        box(steel,u,y-.126,v,.123,.169,.324);
        box(light,u,y-.212,v,.098,.058,.289);
      }
      frame.strut(at(a,0),at(b,0),.104,5);
    }
    for (const t of [-1,0,1])
      for (let j=-4;j<4;j++) frame.strut(at(t,j/4),at(t,(j+1)/4),.086,5);
  }
}

// A single dark walk inside the long undulating stone edge. Several
// breaks between planted troughs connect to the inland running lane.
// The small projection at the theatre has its own crescent inlay.
// https://mt1.google.com/vt/lyrs=s&x=439072&y=214284&z=19
// https://mt1.google.com/vt/lyrs=s&x=439077&y=214281&z=19
function platforms(k: Landscape) {
  const {box,granite,paving,lawn,bark,strip,fill,shrubs} = k;
  const turns=[0,215.83,330.76];
  for (let i=0;i<2;i++) {
    const w=turns[i+1]-turns[i];
    const z=(x:number)=>i ? -24.07*x/w : 0;
    const p=(u:number,v:number):Point=>[turns[i]+u,z(u)+v];
    const end=i ? w-6.193 : w;
    const run=i ? [.05,81.043] : [5.019,179.473];
    fill(bark,[p(.002,-21.852),p(end,-21.852),p(end,-.12),p(.002,-.12)],-.026);
    fill(paving,[p(.002,-2.35),p(end,-2.35),p(end,-.283),p(.002,-.283)],-.011);
    const a=run[0], b=run[1], n=Math.ceil((b-a)/2.46);
    const edge:Plan=Array.from({length:n+1},(_,j)=>{
      const x=a+(b-a)*j/n;
      const sin=Math.sin(Math.PI*j/n);
      const v=2.864+1.364*Math.sin(x*.174+.761);
      return p(x,-2.38-sin*v);
    });
    fill(paving,[...edge,p(b,-.358),p(a,-.358)],.003);
    strip(granite,edge,.139,.019);
    for (let j=0;j<n;j+=2) {
      const [u,v]=edge[j],lo=z(u-turns[i]);
      strip(granite,[edge[j],[u,lo-.711]],.043,.015);
      strip(granite,[[u,v-.226],[u,lo-21.797]],.039,-.013);
    }
  }
  for (const {x,z,w:length,d,angle} of shipTroughs) {
    const f=localFace(x,z,angle);
    const edge=(u:number,v:number)=>planPoint(f,u-length/2,v);
    const front=d/2,rear=-d/2;
    fill(lawn,[edge(0,rear),edge(length,rear),edge(length,front),edge(0,front)],.096);
    for (const v of [front,rear]) {
      box(granite,0,.124,v,length+.196,.413,.276,f);
      box(paving,0,.336,v,length+.322,.081,.36,f);
    }
    for (const u of [-length/2,length/2]) {
      box(granite,u,.129,(front+rear)/2,.313,.426,front-rear,f);
      box(paving,u,.347,(front+rear)/2,.368,.094,front-rear,f);
    }
    for (const s of signs) {
      const v=(front+rear)/2+s*1.604;
      shrubs(edge(1.161,v),edge(length-1.161,v),2.384);
    }
  }
  const a=shipWall[6],b=shipWall[7];
  const f=localFace((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));
  const p=(u:number,v:number)=>planPoint(f,u,v);
  fill(paving,[p(-26.36,-19.94),p(26.36,-19.94),p(26.36,-.204),p(-26.36,-.204)],-.022);
  const arc:Plan=Array.from({length:49},(_,i)=>{
    const a=Math.PI*i/48;
    return p(24.461*Math.cos(a),-20.1+13.357*Math.sin(a));
  });
  fill(bark,arc,.002);
  strip(granite,arc,.217,.019);
  for (let i=1;i<48;i+=2) {
    const a=Math.PI*i/48;
    strip(granite,[p(24.53*Math.cos(a),-20.1+13.452*Math.sin(a)),
      p(25.71*Math.cos(a),-.752)],.057,.016);
  }
  for (let i=4;i<=44;i+=5) k.bench(arc[i-1],arc[i+1]);
}

export const shipWalk:ShanghaiSite={
  key:shipWalkKey,ways:[],requires:[307448822,441870147],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Shipbuilding Promenade',shipOrigin,shipAngle,lots,material,roads);
    const {pad,granite,strip,track,paint,paving}=k;
    pad(granite,[[-1.064,-36.547],[110.416,-33.41],[188.6,-31.848],[226.78,-34.156],
      [319.435,-52.921],[367.797,-62.383],[387.321,-68.12],[412.215,-84.247],
      [438.24,-105.118],[426.58,-93.49],...shipWall.slice().reverse()],-.062);
    platforms(k);
    quay(k);
    strip(paving,shipRun,7.903,-.041);
    strip(track,shipRun,3.561,-.012);
    for (const s of signs) strip(granite,shipRun,.094,.002,s*1.577);
    const sail=paint('White membrane',0xe9e7dc,.059,.691,.222);
    const frame=paint('Ivory frame',0xbcbcb7,.383,.584,.116);
    sail.material.side=DoubleSide;
    shelters(k,sail,frame);
    return k.build();
  },
};
