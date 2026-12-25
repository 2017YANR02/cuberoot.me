import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { ring, tau } from './space-xuhui-kit';
import { mix, plaza } from './space-xuhui-survey';
import { Elevation } from './space-xuhui-media-bays';
import { gardenLevel } from './space-xuhui-media-campus';

// Sculptural public stair on the Yunxiu Road side. The changing radius,
// faceted red soffits, metal arrises and curved glass are modelled separately.
const x=-143.681,z=464.113;
const arrival=Math.PI;
const entry=-.324;
const walk=3.68;

function helix(t:number,d:number,level:number):Vec3 {
  return [x+(8.716+d)*Math.cos(t),level,z+(11.158+d)*Math.sin(t)];
}

type Surface=(u:number,v:number)=>Vec3;

// Diamond seams follow the folds in the skin. Every tile shares its exact
// four corners with the neighbouring tile, including as it turns under.
function scales(p:Plot,n:number,m:number,surface:Surface) {
  const plus=(a:Vec3,b:Vec3,t:number):Vec3=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  const row=(j:number)=>Array.from({length:n+1},(_,i)=>surface(i/n,j/m));
  let lower=row(0);
  for(let j=0;j<m;j++){
    const upper=row(j+1);
    for(let i=0;i<n;i++){
      const a=lower[i],b=lower[i+1],c=upper[i+1],d=upper[i];
      // Two shadow joints per facet; the remaining edges belong to
      // adjacent cells. No depth bias or coplanar decals are needed.
      const e=plus(a,b,.069),f=plus(d,c,.069);
      const u=plus(e,f,.078),v=plus(b,c,.078);
      p.quad('patina',a,e,f,d);
      p.quad('patina',e,b,v,u);
      const r=p.random();
      p.quad(r<.28?'umber':r<.793?'cinnabar':'coral',u,v,c,f);
    }
    lower=upper;
  }
}

function crown(p:Plot) {
  // A continuous inclined ellipse over the entry. The deep fold spirals
  // around the north return, leaving the south-facing aperture open.
  const level=(t:number)=>16.76+4.46*Math.cos(t+.25)+.94*Math.sin(2*t);
  const edge=(t:number,d:number,y:number):Vec3=>[
    x+.16+(10.852+d)*Math.cos(t),
    level(t)+y,
    z-.79+(12.966+d)*Math.sin(t),
  ];
  const n=112;
  const cap=edge;
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n;
    p.quad('granite-pavers',cap(a,-3.52,0),cap(b,-3.52,0),cap(b,0,0),cap(a,0,0));
    p.quad('silver',cap(a,0,0),cap(b,0,0),cap(b,0,-.762),cap(a,0,-.762));
    p.quad('panel',cap(a,-3.52,0),cap(a,-3.52,-.742),cap(b,-3.52,-.742),cap(b,-3.52,0));
    for(const d of [-.071,-3.46]){
      p.quad('rail',cap(a,d,0),cap(b,d,0),cap(b,d,1.06),cap(a,d,1.06));
      p.beam('silver',cap(a,d,1.063),cap(b,d,1.063),.064);
      if(i%3===0)p.beam('brushed',cap(a,d,.027),cap(a,d,1.088),.052);
    }
    p.beam('honey',cap(a,0,-.691),cap(b,0,-.691),.054);
  }
  scales(p,n,8,(u,v)=>edge(u*tau+v*.189,-v*3.52,-.745-.54*Math.sin(v*Math.PI)));
  // The front and back folds lean in opposite directions, one towards
  // the centre and one out towards the projecting aluminium fascia.
  const turn=(u:number,v:number):Vec3=>{
    const a=Math.PI*(1.027+.901*u);
    const from=edge(a,-.631,-.797);
    const t=a+.788*v;
    const y=mix(from[1],3.215,v);
    const r=1-Math.sin(v*1.39)*.642;
    return [x+10.276*r*Math.cos(t),y,z-.79+12.084*r*Math.sin(t)];
  };
  scales(p,51,17,turn);
  // Solid reverse face on the inside of the bend. The fins reveal the
  // fabric thickness when seen through the oculus from the stair below.
  const inside=(u:number,v:number):Vec3=>{
    const [a,y,b]=turn(u,v);
    return [mix(a,x,.033),y,mix(b,z,.033)];
  };
  p.patch('umber',51,17,(u,v)=>inside(1-u,v));
  for(let i=0;i<=40;i++){
    for(let j=0;j<16;j++)p.beam('patina',inside(i/40,j/16),inside(i/40,(j+1)/16),.038);
  }
  for(const u of [0,1])for(let j=0;j<17;j++){
    const a=turn(u,j/17),b=turn(u,(j+1)/17);
    p.beam('silver',a,b,.18,4,.238);
  }
}

function steps(p:Plot) {
  const g=gardenLevel,n=44,step=(g-plaza)/n,s=walk*.5;
  const theta=(u:number)=>mix(entry,arrival,u);
  const stair=(u:number,d:number,dy:number)=>helix(theta(u),d,mix(plaza,g,u)+dy);
  for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n;
    // Each tread is flat. The stringers and handrails rise continuously.
    const x0=stair(a,-s,step),x1=stair(a,s,step);
    const y0=stair(b,-s,0),y1=stair(b,s,0);
    p.quad('granite-pavers',x0,y0,y1,x1);
    p.quad('precast',x0,x1,stair(a,s,0),stair(a,-s,0));
    for(const side of [-1,1]){
      const d=s*side;
      const A=stair(a,d,-.708),B=stair(b,d,-.708);
      const C=stair(b,d,.232),D=stair(a,d,.232);
      if(side>0)p.quad('silver',D,C,B,A);
      else p.quad('panel',A,B,C,D);
      p.quad('rail',D,C,stair(b,d,1.224),stair(a,d,1.224));
      p.beam('silver',stair(a,d,1.232),stair(b,d,1.232),.066);
      if(j%2===0)p.beam('brushed',D,stair(a,d,1.232),.064);
      p.beam('honey',stair(a,d,-.59),stair(b,d,-.59),.061);
    }
  }
  scales(p,62,10,(u,v)=>{
    const t=theta(u),a=t+.529*v;
    const h=mix(Math.max(plaza+.048,mix(plaza,g,u)-.71),plaza-.151,v);
    const d=s-5.23*Math.sin(v*1.471);
    return helix(a,d,h);
  });
  // Radius and end angle match the adjoining garden landing.
  const last=helix(arrival,0,g);
  p.box('granite-pavers',last[0],g-.15,last[2]-.72,walk+.11,.294,1.534);
  p.box('brushed',last[0],g-.47,last[2]-.72,walk+.11,.36,1.534);
}

function lobby(p:Plot) {
  p.slab('brushed',ring(x,z,4.416,36,5.463),plaza-.24,4.361);
  const n=33;
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n;
    const at=(t:number,y:number):Vec3=>[x+4.57*Math.cos(t),y,z+5.616*Math.sin(t)];
    p.quad(i%3?'shadow-pane':'pane',at(a,plaza),at(a,4.281),at(b,4.281),at(b,plaza));
    p.beam('brushed',at(a,plaza),at(a,4.325),.092);
  }
  p.slab('panel',ring(x,z,4.761,36,5.821),4.198,4.469);
  const f=new Elevation(p,x-1.337,z+14.821,-.247);
  f.block('liner',0,plaza+.133,0,7.471,.266,.912);
  f.block('cinnabar',0,plaza+.43,0,7.201,.343,.728);
  f.sign('cinnabar','诺布',0,plaza+1.224,-.482,3.814,1.423,.822);
  f.sign('led','诺布',0,plaza+1.224,.344,3.814,1.423,.081);
  f.sign('silver','NORBULAND',0,plaza+.438,.374,3.214,.231,.051);
  f.block('honey',0,plaza+.196,.463,7.151,.08,.036);
}

export function ribbon(p:Plot) {
  p.paint('patina',0x511f1b,.18,.51,.059);
  p.paint('umber',0x9e3624,.251,.413,.258);
  p.paint('cinnabar',0xc5432a,.21,.453,.339);
  p.paint('coral',0xd05539,.19,.412,.389);
  lobby(p);
  crown(p);
  steps(p);
}
