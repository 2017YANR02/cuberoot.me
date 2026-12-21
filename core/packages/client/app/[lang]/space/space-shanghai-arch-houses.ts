import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, length, panel, type Lot, type Plan } from './space-shanghai-block';
import { apartmentPool, outside, sheet } from './space-shanghai-residential';
import { archSection } from './space-shanghai-arch-section';
import { up } from './space-shanghai-tower-layout';
import layout from './space-shanghai-arch-houses.json';

export function archHouses(lots:Lot,material:MaterialFactory){
  const k=archSection('Arch riverside',[656,3217],lots,material);
  const {g,slab,guard,sand,rose,bronze}=k;
  const {t7,club}=layout;
  for(const row of layout.rows){
    const levels=row.grid;
    for(const q of row.faces)k.surface(q,levels,'house');
    slab({xz:row.plan,y:[0,levels[0]]},rose);
    slab({xz:row.plan,y:[levels[4]-.117,levels[4]]},sand);
    for(const p of row.front){
      const [a,b]=p.edge as Plan,f=outside(a,b,p.n),w=length(a,b);
      for(let j=0;j<4;j++){
        const lo=levels[j],hi=levels[j+1];
        panel(g,f,[w,.317,.375],[0,hi-.159,.029],j<2?rose:sand);
        for(const c of [-.49,0,.49])panel(g,f,[.32,hi-lo,.371],[w*c,(lo+hi)/2,.097],j<2?rose:sand);
        if(j===3){
          sheet(k.cap,f,lo,hi,-w/2,w/2,0,0,3,8,4);
          for(let i=-3;i<=3;i++)bronze.strut(f(w*i/8,lo,.042),f(w*i/8,hi,.042),.082);
        }else{
          sheet(k.travertine,f,lo,hi,-w/2,w/2,-.065,0,lo,w,hi);
          for(const win of p.windows){
            const line=win.line as Plan,c=line[0],d=line.at(-1)!;
            const face=outside(c,d,p.n),r=length(c,d)/2,[l,h]=win.opening[j];
            sheet(k.skin,face,l,h,-r,r,.027,0,j,line.length-1,j+1);
            for(const m of line)bronze.strut(up(m,l),up(m,h),.076);
            for(const y of [h,l+.041])bronze.strut(face(-r,y,.04),face(r,y,.04),.085);
          }
        }
      }
      // Continuous two-storey surround with glazed returns. The pedestal
      // supports a separate corner terrace and an open fourth-floor frame.
      const [c,d,e,h]=p.bay.xz as Plan;
      const [bottom,top]=p.bay.y;
      for(const [u,v] of [[c,h],[d,e],[e,h]]){
        const r=length(u,v)/2;
        const m=between(u,v,.5),n=between(c,d,.5);
        const face=outside(u,v,[m[0]-n[0],m[1]-n[1]]);
        sheet(k.cap,face,bottom,top,-r,r,.016,0,0,Math.max(1,Math.round(2*r/1.47)),2);
        bronze.strut(face(-r,levels[1]),face(r,levels[1]),.102,4,.187);
      }
      slab({xz:p.bay.xz,y:[0,bottom]},rose);
      for(const m of [e,h]){
        panel(g,outside(e,h,p.n),[.386,top-bottom,.331],[m===e?length(e,h)/2:-length(e,h)/2,(top+bottom)*.5,0],rose);
      }
      for(let i=1;i<5;i++){
        const m=between(e,h,i/5);
        bronze.strut(up(m,bottom),up(m,top),.091);
      }
      slab(p.deck,k.stone);
      guard([d,e,h,c],p.deck.y[1],p.deck.y[1]+1.1);
      guard(p.top,p.y[0],p.y[1]);
      for(const q of p.roof)slab(q,k.stone);
      slab(p.hood,k.shade);
      slab(p.lid,k.dark);
      for(const q of p.steps)slab(q,sand);
      for(const q of p.screen)slab(q,rose);
      k.lamp.chain(p.lid.xz.slice(2).map(q=>up(q,p.lid.y[0]-.02)),.064);
    }
  }
  slab(layout.pool,apartmentPool(k));
  slab({...layout.timber,hole:layout.pool.xz},k.timber);
  k.travertine.chain(layout.lip.map(p=>up(p,layout.pool.y[1]+.013)),.39,4,true,.28);
  for(const b of [t7,club]){
    slab({xz:b.plan,y:[0,b.grid[0]]},sand);
    for(const q of b.faces)k.surface(q,b.grid,'roof'in b?'club':'flat',q.i===b.entry.i?b.entry:undefined);
    k.entrance(b.entry);
    const [c,d]=b.entry.way as Plan;
    const [u,v]=b.entry.portal as Plan;
    const f=outside(u,v,[c[0]-d[0],c[1]-d[1]]),w=length(u,v);
    for(let i=0;i<4;i++){
      const y=b.entry.y[0]*(1-i/4);
      panel(g,f,[w+.5,y,.41],[0,y/2,.2+i*.405],k.stone);
    }
    guard(b.plan,b.rail[0],b.rail[1],true,'roof'in b);
  }
  slab({xz:t7.plan,y:[t7.rail[0]-.08,t7.rail[0]+.016]},k.concrete);
  slab(t7.core,k.shade);
  slab(club.roof,k.dark);
  const opening=club.roof.hole;
  slab({xz:opening,y:[club.grid[3]-1.47,club.grid[3]-1.25]},k.cladding);
  k.trim.chain(opening.map(p=>up(p,club.rail[0])),.19,4,true,.313);
  k.rooflight(club.ribs as Vec3[][]);
  return k.finishSection();
}
