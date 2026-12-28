import { blend, cut, levelEdge, pane, roofPlate, transom, type Edge, type Lift } from './space-shanghai-loft';
import type { NorthPalette } from './space-shanghai-north-surfaces';

// TwinStar has a different physical perimeter at every storey. Foxconn
// flips its glazing folds on alternating floors. In both cases a new
// volume marks a slab, but the light grid continues through the stack.
function floor(p:Lift){
  if(p.id.startsWith('fox-floor-'))return Number(p.id.slice(-2));
  if(/^(abc|ccb)-\d+$/.test(p.id))return Number(p.id.slice(4));
  if(p.id.startsWith('boc-'))return Math.floor((p.y[0]-26)/4);
  if(/^(north|south)-(occupied|crown)$/.test(p.id))return Math.round((p.y[0]-24)/4.1);
  return Math.floor(p.y[0]/4);
}

type NorthWindow = { start:number; end:number; slice:number; skin:string | readonly string[] };
export type NorthOpenings = {
  sides?: readonly number[];
  openBase?: boolean;
  window?: NorthWindow | readonly NorthWindow[];
};

function windowGrid(m:NorthPalette,e:Edge,p:Lift,seed:number,openSlice?:number){
  const {width,panes,jamb,skin,a,b,c,d,ring,out}=e;
  if(width<.0001)return;
  const {surface,post,frame,opaque,depth,spandrel,clear,glass}=m.skin(skin);
  const [base,top]=p.y;
  if(!glass || !panes || top-base<.6){
    pane(surface,ring,seed,Math.max(1,panes),base,top,floor(p));
    return;
  }
  const trim=m.hardware(frame);
  const incline=skin==='boSlope';
  const edgeWindow=skin==='cfBase'||skin==='cfGem';
  const junction=skin.startsWith('fxFold');
  const y=p.slices,first=floor(p);
  const edge=Math.min(.38,jamb/width);
  const across=panes/(1-2*edge);
  for(let j=1;j<y.length;j++){
    const lo=y[j-1],hi=y[j];
    const cell=cut(cut(ring,lo,true),hi,false);
    if(cell.length<3)continue;
    // Keep the transoms and posts continuous across an occupied room.
    // Only the original opaque pane is replaced by the room's glazing.
    if(j!==openSlice)pane(surface,cell,seed-across*edge,across,lo,hi,first+j-1);
    if(clear||incline)continue;
    const at=p.bands?.[j-1]??hi;
    const joint=transom(cell,at);
    if(!joint)continue;
    const [l,r]=joint;
    const delta=Math.min(Math.max(.039,depth)*.66,.12);
    if(!junction){
      trim.strut(out(l,delta),out(r,delta),p.band?.[1]??depth*1.67,4,p.band?.[0]??(skin==='cfBox'?.2:Math.min(.148,spandrel*.243)));
    }
    if(spandrel>.18&&!edgeWindow&&!junction){
      const q=transom(cell,hi-spandrel*.5-.077);
      if(q)m.hardware(opaque).strut(out(q[0],.019),out(q[1],.019),.062,4,spandrel);
    }
    if(skin==='khCyan'||skin==='dbBlue'){
      const h=transom(cell,hi-.602);
      if(h)trim.strut(out(h[0],delta),out(h[1],delta),.116,4,.077);
    }
  }
  if(clear)return;
  // Solid jamb strips bookend the regular pane spacing. Omit a return
  // where the next edge already provides the same corner post.
  for(let i=0;i<=panes;i++){
    if(i===panes&&edge===0)continue;
    const u=edge+i*(1-2*edge)/panes;
    const l=blend(a,b,u),r=blend(c,d,u);
    if(!incline)trim.strut(out(l,depth*.533),out(r,depth*.533),post,4,depth*1.61);
    if(jamb>.045&&(i===0||i===panes)){
      const t=i===0?edge/2:1-edge/2;
      trim.strut(out(blend(a,b,t),.018),out(blend(c,d,t),.018),jamb,4,jamb);
    }
  }
}

// These adjoining surfaces describe a continuous skin. A horizontal
// cap at either V seam in the Bank of China tower would cut through the
// glass. The four folded wings similarly share their floor boundaries.
function capSurfaces(m:NorthPalette,p:Lift,openBase=false) {
  const {id,front,kind}=p;
  const skin=front[0][4],q=m.skin(skin);
  const cap=q.glass&&!q.clear&&!['canopy','skylight','door','entry','entrance','atrium'].includes(kind)?
    m.hardware(0x839096):q.surface;
  const single=/^(abc|ccb)-\d+$/.test(id)||id.startsWith('fox-floor-');
  const base=single?id.endsWith('03')&&!id.startsWith('fox-')||id==='fox-floor-02':
    id!=='boc-inclined'&&id!=='boc-spindle';
  const head=single?id.endsWith('49')||id==='fox-floor-21':
    id!=='boc-square'&&id!=='boc-inclined';
  if(base&&!openBase)roofPlate(cap,p,false);
  if(head)roofPlate(cap,p,true);
}

export function northVolume(m:NorthPalette,p:Lift,phase:number,openings?:NorthOpenings){
  capSurfaces(m,p,openings?.openBase);
  const selection=openings?.window;
  const windows=selection&&('start' in selection?[selection]:selection);
  let u=phase;
  for(let i=0;i<p.front.length;i++){
    const e=levelEdge(p,i);
    if(!openings?.sides?.includes(i)){
      // A corner room meets two elevations. An ordered list also guards
      // against swapping the two skins when the loft is revised.
      const open=windows?.find(win=>i>=win.start&&i<win.end&&
        e.skin===(typeof win.skin==='string'?win.skin:win.skin[i-win.start]));
      windowGrid(m,e,p,u,open?.slice);
    }
    u+=e.panes||1;
  }
}
