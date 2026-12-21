import { CylinderGeometry, type MeshStandardMaterial } from 'three';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, corners, length, panel, type Lot, type Plan, type Point } from './space-shanghai-block';
import { up } from './space-shanghai-tower-layout';
import { apartmentPool, apartments, edgeStrip, outside, sheet, type Apartments, type Plate } from './space-shanghai-residential';
import { podium, tennis, type BaseLevels } from './space-shanghai-housing-base';
import { Members } from './space-shanghai-tower-members';
import { exteriorFinish } from './space-shanghai-finishes';
import { curtain } from './space-shanghai-curtain';
import type { loggia } from './space-shanghai-ocean-floors';
import layout from './space-shanghai-fortune.json';

type Terrace=Parameters<typeof loggia>[1];
type Tower=BaseLevels & {balc:Terrace[];faces:number[][];rims:Plate[];screen:number[][];screenY:number[];brow?:Plate};

// The recessed balcony wall and the guard follow two independent curves.
// The longest arc wraps past a semicircle. Use the normal of each individual
// segment, since its ends face away from the centre-line of the terrace.
function terrace(k:Apartments,b:Terrace,t:Tower,phase:number) {
  const {g,post,trim,white,skin,glass}=k;
  const front=b.front as Plan,back=b.back as Plan,rail=b.axis as Plan;
  const polygon=corners(front.concat(back.slice().reverse()));
  const normal=(j:number):Point=>[front[j][0]-back[j][0],front[j][1]-back[j][1]];
  const low=t.floors[0][1];
  const middle=Math.floor((front.length-1)/2);
  const c=between(back[middle],back[middle+1],.5);
  const axis=outside(back[middle],back[middle+1],normal(middle));
  for(const [a,v] of b.sides as Plan[]) {
    const w=length(a,v), f=outside(a,v,[c[0]-v[0],c[1]-v[1]]);
    sheet(white,f,low,t.top,-w/2,w/2,0);
    trim.strut(up(a,low),up(a,t.top),.229);
  }
  for(const p of b.panes)post.strut(up(p,low),up(p,t.top),.084);
  for(const [i,[base,y,door,head,next,sill,hand]] of t.floors.entries()) {
    if(i)g.extrude({points:polygon},base,y-base,k.concrete);
    const edge=i===0?white:trim;
    for(let j=1;j<front.length;j++) {
      const f=outside(back[j-1],back[j],normal(j-1)),r=length(back[j-1],back[j])*.5;
      const panes=(b.panes.length-1)/(back.length-1), u=phase*13+(j-1)*panes;
      sheet(skin,f,y,next,-r,r,.002,u,i,u+panes,i+1);
      sheet(white,f,head,next,-r,r,.021);
      const a=front[j-1],p=front[j],s=rail[j-1],q=rail[j];
      const f2=outside(a,p,normal(j-1)),w=length(a,p);
      sheet(edge,f2,base-.247,y+.045,-w*.5,w*.5,.029);
      edge.quad(f2(-w/2,y+.045,.044),f2(w/2,y+.045,.044),f2(w/2,y+.045,-.074),f2(-w/2,y+.045,-.074));
      edge.quad(f2(-w/2,base-.247,-.045),f2(w/2,base-.247,-.045),f2(w/2,base-.247,.044),f2(-w/2,base-.247,.044));
      glass.quad(up(s,sill),up(s,hand),up(q,hand),up(q,sill));
      // Continuous linear drain and sill, each a single exposed strip.
      // The line sits in the deck. There are no visible sides below it.
      const a0=b.drain[j-1] as Point,b0=b.drain[j] as Point;
      const run=outside(a0,b0,normal(j-1)),r0=length(a0,b0)/2;
      post.quad(run(-r0,y+.012,.027),run(r0,y+.012,.027),run(r0,y+.012,-.027),run(-r0,y+.012,-.027));
      sheet(post,f,door-.043,door+.04,-r,r,.061);
    }
    trim.chain(rail.map(p=>up(p,hand+.035)),.076,4,false,.062);
    post.chain(b.posts.map(p=>up(p,sill)),.063);
    for(const p of b.posts)post.strut(up(p,y),up(p,hand+.055),.052);
    if(front.length>4) {
      const value=(phase*23+i*31)%57;
      if(value%4===1)k.lamp.strut(axis(-.422,next-.068,.772),axis(.422,next-.068,.772),.071,4,.052);
      if(value%5===2) {
        const reach=Math.min(.886,length(c,front[middle])*.61);
        g.add(new CylinderGeometry(.326,.326,.051,16),k.timber,axis(.068,y+.703,reach));
        post.strut(axis(.068,y,reach),axis(.068,y+.7,reach),.098,7);
        for(const u of [-.596,.702]) {
          panel(g,axis,[.422,.068,.447],[u,y+.432,reach],k.timber);
          panel(g,axis,[.062,.394,.434],[u+Math.sign(u)*.196,y+.659,reach],k.timber);
          for(const z of [-.128,.128])post.strut(axis(u,y,reach+z),axis(u,y+.427,reach+z),.087);
        }
      }
    }
  }
}

function elevation(k:Apartments,b:Tower,phase:number) {
  podium(k,b);
  const {trim,white,post,cap,skin}=k;
  const low=b.floors[0][1],ledge=b.floors[0][4];
  let u=phase*41;
  for(const [x,z,X,Z,nx,nz,n,bays,blind] of b.faces) {
    const a:Point=[x,z],p:Point=[X,Z],w=length(a,p),f=outside(a,p,[nx,nz]),r=w*.5;
    for(let j=0;j<bays;j++) {
      const c=-r+w*j/bays;
      trim.strut(f(c,low,.029),f(c,b.top,.029),.266,4,.253);
    }
    if(blind) {
      sheet(white,f,low,b.top,-r,r,.047);
      for(const [i,[,,lo,hi]] of b.floors.entries())
        sheet(cap,f,lo+.372,hi-.389,-Math.min(r*.55,.521),Math.min(r*.55,.521),.071,0,i,1,i+1);
    } else {
      for(let j=1;j<n;j++){
        if((j*bays)%n===0)continue;
        const t=-r+w*j/n;
        post.strut(f(t,low,.043),f(t,b.top,.043),.072);
      }
      for(const [j,[base,,lo,hi,next]] of b.floors.entries()) {
        const s=base<ledge?trim:white;
        sheet(s,f,base-.014,lo+.22,-r,r,.071);
        sheet(skin,f,lo+.19,hi+.041,-r,r,0,u,j+.09,u+n,j+.954);
        sheet(s,f,hi,next,-r,r,.071);
        edgeStrip(trim,f,w,lo+.201,.072,.151,.058);
      }
    }
    u+=n;
  }
  for(const [i,p] of b.balc.entries())terrace(k,p,b,i+phase);
  const [rim,plant,coping]=b.rims;
  k.slab(rim,k.concrete);
  k.slab(plant,k.shade);
  k.slab(coping,k.alloy);
  if(b.brow)k.slab(b.brow,k.alloy);
  const [lo,hi]=b.screenY;
  for(const [x,z,X,Z,nx,nz,n] of b.screen) {
    const a:Point=[x,z],p:Point=[X,Z],w=length(a,p),r=w*.5,f=outside(a,p,[nx,nz]);
    sheet(cap,f,lo,hi,-r,r,0,u,0,u+n,3);
    for(let j=0;j<n;j++)post.strut(f(w*j/n-r,lo),f(w*j/n-r,hi),.079);
    for(let j=1;j<=3;j++)edgeStrip(trim,f,w,lo+j*(hi-lo)/3,.028,.092,j===3?.157:.054);
    u+=n;
  }
}

function residences(key:string, side:'river'|'court') {
  const q=layout[side];
  return {key, ways:q.ways, build(lots:Lot,material:MaterialFactory) {
    const k=apartments('Fortune Seaview '+side,q.at as Point,lots,material);
    (k.plaster as MeshStandardMaterial).color.set(0x69737c);
    (k.windows as MeshStandardMaterial).color.set(0x5c7885);
    (k.cladding as MeshStandardMaterial).color.set(0x47616d);
    for (const [j,t] of (q.homes as unknown as Tower[]).entries())elevation(k,t,j+2);
    return k.build();
  }};
}

function comac(lots:Lot,material:MaterialFactory) {
  const q=layout.comac,k=apartments('COMAC at Yangjiadu',[592,2956],lots,material);
  const {post,trim}=k;
  const blue=curtain(k.finish('grey blue ribbon',0x38556e,.51,.182,.001),'foyer');
  const navy=exteriorFinish(k.finish('navy panels',0x253a4c,.427,.375,.067),'cladding');
  const copper=exteriorFinish(k.finish('warm coping',0x945d4d,.552,.311,.061),'bronze');
  const window=new Members(k.g,blue),panelBand=new Members(k.g,navy);
  const [plinth,base,upper,screen,lip]=q.forms;
  k.slab(plinth,k.stone);
  k.slab({...base,y:[base.y[1]-.241,base.y[1]]},k.concrete);
  k.slab({...upper,y:[upper.y[1]-.193,upper.y[1]]},k.alloy);
  k.slab(screen,navy); k.slab(lip,copper);
  for(const [i,data] of [q.low,q.high].entries()) {
    const [lo,hi]=i?upper.y:base.y;
    const levels=i?q.floors.slice(2):q.floors.slice(0,2);
    let u=0;
    const plane=(a:Point,b:Point,n:Point,count:number)=>{
      const f=outside(a,b,n),w=length(a,b);
      for(const [j,[bottom,top,,sill]] of levels.entries()){
        sheet(window,f,bottom-.162,top+.019,-w*.5,w*.5,0,u,j+i*2,u+count,j+i*2+.947);
        sheet(panelBand,f,top,sill,-w*.5,w*.5,.017);
        edgeStrip(trim,f,w,top,.032,.083,.046);
      }
      u+=count;
      return f;
    };
    for(const [x,z,X,Z,nx,nz,count,bays] of data.faces) {
      const w=Math.hypot(x-X,z-Z),f=plane([x,z],[X,Z],[nx,nz],count);
      for(let j=0;j<count;j++) {
        const r=(j/count-.5)*w;
        const col=j*bays%count===0?trim:post;
        col.strut(f(r,lo,.03),f(r,hi,.03),col===trim?.123:.057);
      }
      if(!i&&nz>.9) {
        panel(k.g,f,[9.484,.227,3.82],[0,4.174,1.75],k.alloy);
        for(const s of [-1,1]) {
          trim.strut(f(s*4.323,0,2.85),f(s*4.323,4.11,2.85),.259,10);
          panel(k.g,f,[2.111,3.225,.097],[s*1.111,1.88,.084],k.foyer);
          for(const side of [-1,1])trim.strut(f(s*1.111+side*.947,.26,.149),f(s*1.111+side*.947,3.531,.149),.063);
        }
      }
    }
    const arc=data.round as Plan;
    for(let j=1;j<arc.length;j++) plane(arc[j-1],arc[j],[1,.49],(data.bars.length-1)/(arc.length-1));
    for(const p of data.bars)trim.strut(up(p,lo),up(p,hi),.073);
  }
  trim.chain(q.trim.map(p=>up(p,(q.y[0]+q.y[1])/2)),.143,4,true,q.y[1]-q.y[0]);
  window.flush();panelBand.flush();
  return k.build();
}

function gates(lots:Lot,material:MaterialFactory) {
  const k=apartments('Fortune Garden gates',[512,2822],lots,material);
  const water=apartmentPool(k);
  for(const gate of layout.grounds.gates) {
    k.slab(gate.canopy,k.stone);
    k.lamp.chain(gate.canopy.xz.map(p=>up(p,gate.canopy.y[0]-.014)),.063,4,true);
    for(const b of gate.walls) {
      k.slab(b.core,k.stone); k.slab(b.post,k.concrete);
      k.slab({xz:b.pool,y:[b.y-.137,b.y]},water);
      const [[a,l],[c,r]]=b.fall as Vec3[][];
      k.glass.quad(a,l,r,c);
      k.trim.strut(a,c,.084);
      k.lamp.strut(l,r,.039);
    }
  }
  tennis(k,[layout.grounds.tennis]);
  return k.build();
}

export const fortuneSites=[
  residences('fortuneRiver','river'),residences('fortuneCourt','court'),
  {key:'comac', ways:[964452000], build:comac},
  {key:'fortuneGates',ways:[],build:gates},
];
