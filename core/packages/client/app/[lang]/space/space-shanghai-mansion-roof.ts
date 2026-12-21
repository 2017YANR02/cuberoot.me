import type { Vec3 } from './space-state';
import { front, length, panel, type Plan } from './space-shanghai-block';
import { up, tau } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import type { Apartments } from './space-shanghai-residential';
import type mansion from './space-shanghai-mansion.json';

type Head=typeof mansion.west.roof;

// A hollow metal flaring, rolled back over itself at the lip. In the
// axial view the two mouths read as narrow golden crescents. The bright
// circular rim on the north elevation belongs to the separate cross-arch.
function cup(k:Apartments,part:Head['gold'][number],gold:Members,seam:Members){
  const {slab,post,trim}=k;
  const [x,z]=part.centre;
  const rings=part.radial.map(([r,y])=>Array.from({length:48},(_,i):Vec3=>{
    const t=tau*i/48;
    return [x+r*Math.cos(t),y,z+r*Math.sin(t)];
  }));
  for (let i=0;i<rings.length;i++){
    const m=part.dark.includes(i)?seam:gold;
    const a=rings[i],b=rings[(i+1)%rings.length];
    for(let j=0;j<48;j++){
      const p=(j+1)%48;
      m.quad(a[j],b[j],b[p],a[p]);
      if(j%4===0)seam.strut(a[j],b[j],.022);
    }
  }
  // The plant room beneath the dish has two rows of inset glazing and
  // a dark sunken centre visible through the gold throat from above.
  const [a,b,c,d,e]=part.rings;
  slab(a,k.foyer);slab(b,k.plaster);slab(c,k.foyer);
  slab(d,seam.material);slab(e,k.dark);
  for(const [a,b] of part.supports as Vec3[][])trim.strut(a,b,.122);
  for(const [a,b] of part.ribs as Vec3[][])post.strut(a,b,.103);
  for(const i of [4,8,11]) (i===8?k.lamp:gold).chain(rings[i],i===8?.052:.079,4,true);
}

function barrel(k:Apartments,arch:Head['arch'],gold:Members) {
  const {white,trim,slab}=k;
  arch.pieces.forEach((q,i)=>{
    const [a,b]=q.y;
    // Embed the feet of the four supports in the roof finish.
    slab(i>=2&&i<=5?{...q,y:[a-.24,b]}:q,i===0?k.shade:k.plaster);
  });
  for(const [a,b,c,d] of arch.faces as Vec3[][])white.quad(a,b,c,d);
  for(const [a,b] of arch.seams as Vec3[][])trim.strut(a,b,.109);
  const trimRings=arch.trim as Vec3[][];
  for(let i=0;i<trimRings.length;i++){
    const a=trimRings[i],b=trimRings[(i+1)%trimRings.length];
    for(let j=0;j<a.length;j++){
      const p=(j+1)%a.length;
      gold.quad(a[j],b[j],b[p],a[p]);
    }
  }
  k.lamp.chain(trimRings[2],.046,4,true);
}

export function mansionRoof(k:Apartments,q:Head){
  const {g,slab,trim,post}=k;
  const gold=new Members(g,k.finish('brushed gold bowls',0xe9bb68,.653,.289,.492));
  const seam=new Members(g,k.finish('antique gold returns',0xa47b41,.582,.342,.29));
  slab(q.trim[0],k.plaster);
  slab(q.trim[1],k.plaster);
  slab(q.trim[2],k.concrete);
  trim.chain(q.trim[1].xz.map(p=>up(p,q.trim[1].y[1])),.154,4,true,.075);
  for (const p of q.bays) {
    for(const [i,t] of p.slabs.entries())slab(t,i===3||i===5?k.dark:k.plaster);
    for(const [a,b] of p.slats as Plan[])trim.strut(up(a,p.y),up(b,p.y),.11,4,.09);
    const body=p.slabs[0];
    const [lo,hi]=body.y;
    const walls=body.xz as Plan;
    for(const [i,a] of walls.entries()){
      const b=walls[(i+1)%walls.length];
      if(length(a,b)>14){
        const f=front(a,b);
        for(const side of [-1,1]){
          const t=length(a,b)*.312*side;
          panel(g,f,[1.856,1.279,.078],[t,lo+.96,0],k.shade);
          panel(g,f,[.068,1.38,.098],[t,lo+.96,0],k.alloy);
        }
      }
    }
    for(let y=lo+1.49;y<hi;y+=1.49)post.chain(walls.map(a=>up(a,y)),.019,4,true);
  }
  for (const ring of q.gold)cup(k,ring,gold,seam);
  barrel(k,q.arch,gold);
  gold.flush();seam.flush();
}
