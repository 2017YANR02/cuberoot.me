import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { huabinRoofThickness } from './space-shanghai-huabin-homes-plan';
import type { Members } from './space-shanghai-tower-members';

type Gap = [lo:number, hi:number];
type Band = [lo:number, hi:number, finish:Members];
type Column = { l:number; r:number; gaps:Gap[] };
type Palette = Record<'base'|'chalk', Members>;

// The common wall is cut around the real glazing. Without this, a pane
// only centimetres from the render fights the wall several streets away.
export function huabinWalls(ring:Plan, m:Palette, base:number, top:number, slabs:boolean) {
  const lid = top - huabinRoofThickness;
  const runs=ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length], half=length(a,b)/2, f=front(a,b);
    const dx=(a[0]-b[0])/(2*half), dz=(a[1]-b[1])/(2*half);
    const [x,,z]=f(0,0);
    return {f,half,dx,dz,x,z,bands:[] as Band[],columns:[] as Column[]};
  });
  function find(f:Face,left:number,right:number) {
    const [x,,z]=f(left,top), [ex,,ez]=f(right,top);
    for(const run of runs){
      const {dx,dz,half}=run, w=right-left;
      if (Math.abs((ex-x)*dx+(ez-z)*dz-w)>.0001) continue;
      if (Math.abs((x-run.x)*dz-(z-run.z)*dx)>.0001) continue;
      const l=(x-run.x)*dx+(z-run.z)*dz, r=l+w;
      if (l>=-half-.0001 && r<=half+.0001) return {run,l,r};
    }
    throw new Error('No wall found for Huabin window at '+[x,z,ex,ez]);
  }
  function slot(f:Face,left:number,right:number) {
    const {run,l,r}=find(f,left,right);
    const gaps:Gap[]=[];
    run.columns.push({l,r,gaps});
    return gaps;
  }
  function stripes(f:Face,width:number,bands:Gap[],finish:Members) {
    const {run}=find(f,-width/2,width/2);
    for(const [lo,hi] of bands) run.bands.push([lo,Math.min(hi,lid),finish]);
  }
  function build() {
    const bottom=-.54;
    for (const {f,half,bands,columns} of runs) {
      function fill(l:number,r:number,lo:number,hi:number){
        if(r-l<.001 || hi-lo<.001)return;
        const draw=(a:number,b:number)=>{
          sheet(m.base,f,a,Math.min(base,b),l,r,0);
          sheet(m.chalk,f,Math.max(base,a),b,l,r,0);
        };
        for(const [a,b,finish] of bands){
          if(b<=lo || a>=hi)continue;
          draw(lo,Math.min(a,hi));
          sheet(finish,f,Math.max(lo,a),Math.min(b,hi),l,r,0);
          lo=Math.max(lo,b);
        }
        draw(lo,hi);
      }
      // Keep the uninterrupted base below the lowest sill in one piece.
      const plinth=Math.min(base,...columns.map(c=>c.gaps[0]?.[0]??base),...bands.map(b=>b[0]));
      sheet(m.base,f,bottom,plinth,-half,half,0);
      let edge=-half;
      for(const {l,r,gaps} of columns.sort((a,b)=>a.l-b.l)) {
        if(l<edge-.0001)throw new Error('Overlapping Huabin openings '+[l,edge,...f(l,0)]);
        fill(edge,l,plinth,lid);
        let y=plinth;
        for(const [lo,hi] of gaps) {
          if(lo<y || hi<=lo)throw new Error('Overlapping Huabin storeys');
          fill(l,r,y,lo);
          y=hi;
        }
        fill(l,r,y,lid);
        edge=r;
      }
      fill(edge,half,plinth,lid);
    }
    // The simplified model omits narrow panes and trims. Its backing
    // follows the same orthogonal corners, inside the visible walls.
    const inset=slabs ? .657 : 1.227;
    const footing=bottom-inset;
    const inner=runs.map(({dx,dz},i):Point=>{
      const a=runs[(i+runs.length-1)%runs.length];
      return [ring[i][0]+inset*(dz+a.dz),ring[i][1]-inset*(dx+a.dx)];
    });
    runs.forEach(({columns,bands,half,f:outside},i)=>{
      if (!columns.length && !bands.length && half>.61) return;
      const a=inner[i], b=inner[(i+1)%inner.length];
      const f=front(a,b), w=length(a,b)/2;
      // Broad lights keep their panes in the coarse mesh. Only the
      // narrow punched lights need a second dark backing at the base.
      const dark= !slabs || columns.some(c=>c.r-c.l<1.24 && (c.gaps[0]?.[0]??base)<base);
      const foot=dark ? base : footing;
      sheet(m.base,f,footing,foot,-w,w,0);
      sheet(m.chalk,f,foot,top,-w,w,0);
      // Anchor the backing to the same ends of the front face. Otherwise
      // a distant model can omit narrow piers and expose the sky.
      if (!slabs || (columns.length && columns[0].l+half<1.61))
        m.chalk.quad(f(-w,footing),f(-w,top),outside(-half,top),outside(-half,bottom));
      if (!slabs || (columns.length && half-columns[columns.length-1].r<1.61))
        m.chalk.quad(outside(half,bottom),outside(half,top),f(w,top),f(w,footing));
    });
  }
  return {slot,stripes,build};
}
