import { cornice, deck, halfX, halfZ, pair, pi, planOrigin, sequence, type Frame, type Gallery } from './space-shanghai-bund-28-gallery-kit';
import { coffer, dado, topRail } from './space-shanghai-bund-28-gallery-timber';
import { medallion } from './space-shanghai-bund-28-gallery-shields';
import type { Vec3 } from './space-state';

type Aperture={x:number;d:number;bottom:number;w:number;h:number;rows:number;incline:number};

// Match the rebate and sash depth in glen-roof and glen-windows. The lane
// frontage is not quite parallel to this wall. Each return has its own depth.
function northPair():Aperture[] {
  const span=Math.hypot(40.56,.67), c=40.56/span,s=.67/span;
  return [1,0].map(i=>{
    const t=1.953+i*(span-3.906)/9;
    return {
      x:-.54-t*c-.195*s-planOrigin[0],d:-8.88-t*s+.195*c-planOrigin[1]+halfZ,
      bottom:21.957+.094-deck,w:(1.341-.188)*c,h:1.858-.188,rows:5,incline:s/c,
    };
  });
}

function eastPair():Aperture[] {
  return [[6.22,21.923,1.231,1.848],[2.259,22.034,1.275,1.964]].map(([u,y,w,h])=>({
    x:-.31-u-planOrigin[1],d:halfX+planOrigin[0]+.735,bottom:y+.1205-deck,w:w-.241,h:h-.241,rows:6,incline:0,
  }));
}

function light(k:Gallery,f:Frame,p:Aperture) {
  const {m}=k, {d,bottom:b,w,h,rows,incline}=p;
  const pane=(u:number,y:number,v=0):Vec3=>[u,b+y,d+v+incline*u];
  const corners:Vec3[]=[pane(-w/2,0),pane(w/2,0),pane(w/2,h),pane(-w/2,h)];
  const r=w/2+.082;
  const face:Vec3[]=[[-r,b-.047,.017],[r,b-.047,.017],[r,b+h+.086,.017],[-r,b+h+.086,.017]];
  f.quad(m.clear,corners[0],corners[1],corners[2],corners[3]);
  f.join(m.teak,face,corners);
  // The existing ironwork faces outwards. Add the back faces of its bars at
  // matching pitches, then a pair of bronze catches on the meeting stile.
  for (const u of [-w/4,0,w/4]){
    const a=rows===5 ? .017:.0135;
    f.quad(m.lead,pane(u-a,0,.011),pane(u+a,0,.011),pane(u+a,h,.011),pane(u-a,h,.011));
  }
  for(let j=1;j<rows;++j) {
    const y=h*j/rows,a=rows===5 ? .017:.0135;
    f.quad(m.lead,pane(-w/2,y-a,.013),pane(w/2,y-a,.013),pane(w/2,y+a,.013),pane(-w/2,y+a,.013));
  }
  for(const s of pair) {
    f.box(m.teak,s*(r+.041),b+h/2,.028,.092,h+.216,.084,true);
    f.box(m.carving,s*(r+.012),b+h/2,.067,.018,h+.208,.023,true);
    f.box(m.shade,0,b+h/2+s*(h/2+.077),.029,2*r+.17,.105,.086,true);
    f.box(m.bronze,s*.019,b+h*.392,d+.019,.035,.167,.036);
    f.tube(m.brass,[[s*.022,b+h*.401,d+.028],[s*.024,b+h*.403,d+.066],
      [s*.061,b+h*.397,d+.083],[s*.065,b+h*.335,d+.088]],.012);
  }
  f.box(m.teak,0,b-.051,.071,2*r+.233,.059,.184);
  f.box(m.carving,0,b-.024,.101,2*r+.26,.017,.154);
  f.wall(m.teak,0,(b-.057)/2,0,2*r,b-.057);
  f.wall(m.teak,0,(b+h+.081+cornice)/2,0,2*r,cornice-b-h-.081);
  for(const sign of pair)coffer(k,f,sign*r*.477,(b-.033)/2,.002,r*.86,b-.314);
  f.box(m.shade,0,.082,.016,2*r,.164,.068,true);
  f.box(m.shade,0,.174,.023,2*r,.032,.065,true);
}

function drapery(k:Gallery,f:Frame,w:number) {
  const {m}=k;
  const span=w/2+.397;
  f.tube(m.bronze,[[-span-.08,3.064,.117],[span+.08,3.064,.117]],.026,8);
  for(const s of pair) {
    f.tube(m.carving,[[s*(span+.071),3.064,.117],[s*(span+.106),3.064,.117],
      [s*(span+.151),3.064,.117]],[.035,.049,.016],8);
    f.box(m.bronze,s*span,3.057,.062,.045,.052,.105,true);
    // Below the tie-back the curtain turns out onto the floor. Upper folds
    // fan toward the valance, leaving the original central divisions readable.
    const bands=[[.012,.335,.641,.162],[.162,.259,.674,.123],[.854,.096,.734,.055],
      [1.178,.076,.761,.046],[1.551,.127,.717,.063],[2.276,.212,.663,.089],[3.063,.309,.576,.093]];
    const across=sequence(17,-1,1);
    const rows=bands.map(([y,width,center,depth],i)=>across.map((v):Vec3=>[
      s*(center+v*width),y+(i===0 ? .008*(1+Math.sin(v*13)):0),
      .176+depth*(.49+.428*Math.cos(4*pi*v+.286*i))+(i===0 ? .085:0),
    ]));
    for(let i=1;i<rows.length;i++) {
      if(s===1)f.join(m.indigo,rows[i-1],rows[i],false);
      else f.join(m.indigo,rows[i],rows[i-1],false);
    }
    f.tube(m.brass,[[s*.667,1.108,.193],[s*.686,1.076,.236],[s*.797,1.071,.245],[s*.848,1.133,.178]],.015,5);
    f.spin(m.ochre,s*.833,1.061,.212,[[.027,-.112],[.009,-.015],[.018,.002],[.008,.019]],6);
  }
  // Several sculpted, nested folds in one soft, scalloped swag.
  const across=sequence(21,-1,1);
  let previous:Vec3[]=[];
  for(const t of sequence(10,0,1)) {
    const row=across.map((v):Vec3=>[
      v*(span-.126+t*.087),3.083-(.247+.367*(1-t))*(1-v*v)-.088*(1-t),
      .292+.116*(1-v*v)+.039*Math.cos(t*pi*9)+.025*t,
    ]);
    if(previous.length)f.join(m.lilac,previous,row,false);
    previous=row;
  }
}

export function roomWindows(k:Gallery) {
  const {frame}=k;
  for(const north of [true,false]) {
    const f=north?frame(0,0,-halfZ):frame(halfX,0,0,pi/2);
    const w=north?halfX:halfZ;
    let from=-w;
    for(const p of north?northPair():eastPair()) {
      const r=p.w/2+.082;
      dado(k,f,from,p.x-r,true);
      const center=f.at(p.x,0,0);
      light(k,center,p);
      drapery(k,center,p.w);
      from=p.x+r;
    }
    dado(k,f,from,w,true);
    topRail(k,f,2*w);
    medallion(k,f.at(0,2.356,.049),north?'cross':'crescent');
  }
}
