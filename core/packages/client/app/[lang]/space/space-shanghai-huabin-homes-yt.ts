import { block, front, localFace, offsetPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { huabinPaneStart, huabinReturns, panesPerStack } from './space-shanghai-huabin-homes-windows';
import {
  yingtaiElevation, yingtaiFinishes, yingtaiPavingTop as paving, yingtaiWallBase, type YingtaiOpening,
} from './space-shanghai-huabin-homes-yt-bays';
import { yingtaiElbowCourt, yingtaiElbowEnd, yingtaiElbowRoof } from './space-shanghai-huabin-homes-yt-elbow';
import { yingtaiFieldWall, yingtaiFieldWing } from './space-shanghai-huabin-homes-yt-field';
import {
  huabinYingtaiSouthKey, yingtaiSouth, yingtaiApronWidth, yingtaiDoor, yingtaiLanding, yingtaiLandingHalfWidth,
  yingtaiStair, yingtaiWindow, type YingtaiTower as Tower,
} from './space-shanghai-huabin-homes-yt-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// Zhonghai Yingtai, south of Longrui Road. The nearest block has a
// projecting stair core between two service courts. Two shorter L-shaped
// towers step back towards the river. See references/huabin-homes.md.
type Site = ReturnType<typeof block>;
type Palette = ReturnType<typeof yingtaiFinishes>;
type Elevation = ReturnType<typeof yingtaiElevation>;

function setback(ring: Plan, d: number) {
  const closed = [ring[ring.length-1],...ring,ring[0]];
  return ring.map((_,i) => offsetPoint(closed,i+1,-d));
}

// One mitred plinth including the doorstep. The courtyard uses this
// same perimeter for its cut-out, down to the four landing corners.
export function yingtaiApron(b: Tower): Plan {
  const rim = setback(b.ring,yingtaiApronWidth), half = yingtaiLandingHalfWidth;
  const at = (u:number, d=yingtaiApronWidth) => yingtaiDoor(b,u,d);
  rim.splice(b.door.edge+1,0,at(half),at(half,yingtaiLanding),at(-half,yingtaiLanding),at(-half));
  return rim;
}

// At 250 m the original thin applied finishes shimmered against their
// backing. Partition the wall itself into brick, stone and stair panels.
function skin(m: Palette, b: Tower, f: Face, w: number, i: number,
  openings:Map<number,YingtaiOpening>, start=-w/2) {
  const street=b.form==='slab', base=b.height-(b.floors-(street ? 3 : 2))*b.pitch;
  const bottom=yingtaiWallBase, cut=b.height-6*b.pitch;
  const h=street && i===4 ? b.height+yingtaiStair.rise+.157 : b.height;
  const well=street && (i===2 || i===6);
  const wall=(l:number,r:number,lo=bottom,hi=h,d=0,spandrel?:Members)=>{
    const fill=(mat:Members,y0=lo,y1=hi,left=l,right=r)=>
      sheet(mat,f,y0,y1,left,right,d,left,y0,right,y1);
    if (spandrel) return fill(spandrel===m.plum && lo>=h-2*b.pitch ? m.clay : spandrel);
    if (well) return fill(m.plum);
    fill(m.stone,lo,Math.min(hi,base));
    const y=Math.max(lo,base);
    if (!street || i<3 || i>5) return fill(m.clay,y);
    const top=Math.min(hi,cut);
    fill(m.ivory,Math.max(lo,cut));
    if (i!==4) return fill(m.clay,y,top);
    const stripe=1.126;
    fill(m.ivory,y,top,Math.max(l,-stripe),Math.min(r,stripe));
    fill(m.clay,y,top,l,Math.min(r,-stripe));
    fill(m.clay,y,top,Math.max(l,stripe),r);
  };
  if (!openings.size) return wall(start,w/2);
  // From the Huabin courtyard the recessed stair windows are over 330 m
  // away. Close the openings omitted in the distant mesh well behind
  // the glass, not with another face immediately under it.
  const edge=w/2-(well ? 0 : .143);
  wall(-edge,edge,bottom,h,-1.23);
  huabinReturns(well ? m.plum : i===4 ? m.ivory : m.clay,f,-edge,edge,bottom,h,-1.23);
  let x=start;
  for (const {l,r,depth,lights,spandrel} of [...openings.values()].sort((a,b)=>a.l-b.l)) {
    if (l<x || r>w/2) throw new Error('Check the Longrui window spacing at '+b.way);
    wall(x,l);
    let y=bottom;
    if (depth) huabinReturns(spandrel??m.reveal,f,l,r,y,h,depth);
    for (const [lo,hi] of lights) {
      wall(l,r,y,lo,depth,spandrel);
      y=hi;
    }
    wall(l,r,y,h,depth,spandrel);
    x=r;
  }
  wall(x,w/2);
}

function streetTower(m: Palette, b: Tower, f: Face, w: number, i: number, seed: number) {
  if (i===10 || i===12 || i===14)
    return yingtaiFieldWall(m,f,i,seed,yingtaiElevation(m,b,f,w,seed));
  const openings=new Map<number,YingtaiOpening>();
  const e=yingtaiElevation(m,b,f,w,seed,openings);
  streetElevation(m,f,w,i,e);
  skin(m,b,f,w,i,openings);
}

// Fit the round grille into the metal casing. A dark disc laid over
// a solid front flickers from the opposite side of Longwu Road.
function condenser(m:Palette,f:Face,x:number,lo:number,hi:number) {
  const l=x-.529,r=x+.529,d=.426;
  const u=x-.126,v=(lo+hi)/2, radius=.397*(hi-lo), bevel=radius*(Math.SQRT2-1);
  const at=(a:number,b:number)=>f(u+a,v+b,d);
  const edge=[
    at(bevel,-radius),at(radius,-bevel),at(radius,bevel),at(bevel,radius),
    at(-bevel,radius),at(-radius,bevel),at(-radius,-bevel),at(-bevel,-radius),
  ];
  for (let j=1;j<7;j++) m.louvre.triangle(edge[0],edge[j],edge[j+1]);
  for (let j=0;j<8;j+=2) {
    const a=j<4 ? radius : -radius, b=j===2 || j===4 ? radius : -radius;
    m.silver.triangle(edge[j],at(a,b),edge[j+1]);
  }
  sheet(m.silver,f,lo,hi,l,u-radius,d);
  sheet(m.silver,f,lo,hi,u+radius,r,d);
  sheet(m.silver,f,lo,v-radius,u-radius,u+radius,d);
  sheet(m.silver,f,v+radius,hi,u-radius,u+radius,d);
  huabinReturns(m.silver,f,l,r,lo,hi,d);
  m.silver.quad(f(l,hi,d),f(r,hi,d),f(r,hi),f(l,hi));
}

function streetElevation(m: Palette, f: Face, w: number, i: number, e:Elevation) {
  const { n,h,level,service,glass,band,porch,bayWindow }=e;
  if (i===0 || i===8) {
    // As seen from the Longwu crossing, the two banks of utility
    // balconies flank a single stairwell, with condensers near the ends.
    const s = i===8 ? 1 : -1;
    const x=-s*1.373;
    service(0,s*3.607,.942);
    bayWindow(1,s*1.136,2.943,true);
    bayWindow(2,-s*3.654,2.076,false);
    service(3,x,.866);
    for (const x of [-2.469,-.568,2.817]) band(m.clay,s*x,.232,-.351,h,.515);
    band(m.silver,-s*2.113,.084,-.278,h,.223);
    for (let k=0;k<n;k++) {
      const y = level(k)+.231;
      band(m.clay,x,1.578,y-.109,y,.493);
      if (k<n-9 && (k+2*i)%7===1) continue;
      const soffit=level(k+1)-(k<4 ? 2.102 : 1.985);
      condenser(m,f,x,y,Math.min(y+.561,soffit));
    }
    for (const k of [3,n-6,n-2]) {
      // The white courses stop short of the inner service window.
      // Their centre lip steps down under the equipment tray.
      const y=level(k), end=w/2+.097, start=k===3 ? end : end-1.963;
      const reach=k===3 ? .658 : .715;
      const strip=(a:number,b:number,top:number)=>
        band(m.ivory,s*(a+b)/2,b-a,y-.216,y+top,reach);
      strip(-end,-1.988,.373);
      strip(-1.988,-.758,.211);
      strip(-.758,start,.373);
    }
    return;
  }
  if (i===4) {
    const cut = level(n-6);
    for (const s of [-1,1]) {
      const slot=s<0 ? 0 : 1, x=s*2.79;
      service(slot,x,1.136,1);
      glass(slot,n,x,1.136,h+.871,h+2.239,2,0);
    }
    band(m.buff,0,w+.184,cut-.216,cut+.31,.293);
    porch();
    return;
  }
  if (i===3 || i===5) {
    band(m.buff,0,w+.184,level(n-6)-.216,level(n-6)+.31,.296);
    return;
  }
  if (i===2 || i===6) {
    const s=i===2 ? 1 : -1;
    for (let k=0;k<n;k++) {
      const y=level(k+1);
      glass(0,k,-s*1.038,.673,y-1.972,y-.765,1,.252);
      glass(1,k,s*.982,.933,y-1.972,y-.765,1,.252);
    }
    for (let k=n-2;k>=2;k-=4) band(m.ivory,0,w,level(k)-.182,level(k)+.306,1.493);
    band(m.ivory,0,w+.149,h-.067,h+.596,1.618,1.164);
    return;
  }
  if (i===9 || i===15) {
    const x = (i===9 ? -1 : 1)*1.47;
    for (const s of [-1,1]) band(m.ivory,x+s*.144,.131,level(3),level(n-4),.234);
    for (const k of [3,n-6,n-2]) band(m.ivory,0,w+.188,level(k)-.211,level(k)+.375,.227);
    return;
  }
  if (i===11 || i===13) service(0,0,1.024);
}

// Both ends of the taller wing have a dark stacked bay. The end facing
// the school steps in four storeys below the roof, under the pale trim.
function cornerBay(m:Palette, f:Face, e:Elevation, i:number, seed:number) {
  const {n,half,level,band}=e;
  const end=i===0, lower=end ? n-4 : n;
  const l=-half,w=end ? 2.247 : 2.435,r=l+w,x=l+w/2;
  const slot=seed+(end ? 1 : 0);
  const d=yingtaiWindow.bay, setback=.208;
  function section(first:number,last:number,depth:number,frame:number,panes:number) {
    const u=huabinPaneStart(slot*panesPerStack,panes);
    const mat=first ? m.buff : end ? m.clay : m.plum;
    const a=l+frame,b=r-frame;
    const floor=first ? level(first) : yingtaiWallBase, stop=level(last);
    huabinReturns(mat,f,l,r,floor,stop,depth);
    for (const start of [l,b])
      sheet(first ? m.buff : m.steel,f,floor,stop,start,start+frame,depth);
    let y=floor;
    for (let k=first;k<last;k++) {
      const lo=level(k)+.513, hi=level(k+1)-.302;
      sheet(mat,f,y,lo,a,b,depth,a,y,b,lo);
      sheet(m.pane,f,lo,hi,a,b,depth,u,k,u+panes,k+1);
      if (!first) band(end ? m.buff : m.plum,x,w+.064,lo-.096,lo,depth+.063,depth);
      y=hi;
    }
    sheet(mat,f,y,stop,a,b,depth,a,y,b,stop);
  }
  section(0,lower,d,.064,3);
  if (lower<n) {
    section(lower,n,setback,.304,2);
    const y=level(lower);
    m.buff.quad(f(l,y,d),f(r,y,d),f(r,y,setback),f(l,y,setback));
  }
  return r;
}

function gardenStair(m:Palette,b:Tower,f:Face,e:Elevation,seed:number) {
  const {n,h,level,band,panel,service,bayWindow,porch}=e;
  const stepped=b.form==='stepped';
  const first=stepped ? 1 : 2, base=level(first);
  function pier(mat:Members,l:number,r:number,d:number,head:number,slot:number,span:number,xs:number[]) {
    panel(slot,l,r);
    sheet(m.stone,f,yingtaiWallBase,base,l,r,0,l,yingtaiWallBase,r,base);
    m.stone.quad(f(l,base),f(r,base),f(r,base,d),f(l,base,d));
    huabinReturns(mat,f,l,r,base,head,d);
    mat.quad(f(l,head,d),f(r,head,d),f(r,head),f(l,head));
    const pad=span/2;
    let left=l;
    for (const x of xs) {
      const a=x-pad,c=x+pad, u=huabinPaneStart((seed+slot++)*panesPerStack,1);
      sheet(mat,f,base,head,left,a,d);
      let y=base;
      for (let k=first;k<n;k++) {
        const lo=level(k)+(stepped ? .688 : .614),hi=level(k+1)-.492;
        sheet(mat,f,y,lo,a,c,d);
        sheet(m.pane,f,lo,hi,a,c,d,u,k,u+1,k+1);
        y=hi;
      }
      sheet(mat,f,y,head,a,c,d);
      left=c;
    }
    sheet(mat,f,base,head,left,r,d);
  }
  if (stepped) {
    // Three narrow stair lights on two different planes. The paired
    // openings run right up to the ventilation grille of the headhouse.
    pier(m.buff,-2.937,-1.033,.224,h+.136,0,.764,[-1.889]);
    pier(m.ivory,-1.033,.931,.357,h+2.092,1,.473,[-.456,.352]);
    band(m.louvre,-.051,1.304,h+.313,h+1.105,.415);
    service(3,2.482,1.116,1);
  } else {
    const core=b.door.x;
    pier(m.ivory,core-1.768,core+1.768,.273,h+1.58,0,.882,[core-.791,core+.791]);
    bayWindow(2,3.81,3.842,true);
    service(3,-5.785,1.13);
  }
  porch();
}

function schoolWing(m:Palette, i:number, w:number, e:Elevation) {
  const {n,h,level,band,service,bank}=e;
  if (i===0) {
    service(0,1.257,1.223);
  } else if (i===4) {
    service(1,.697,.916);
    service(2,2.812,1.143);
    band(m.clay,-.775,.231,level(2),h,.168);
    for (const k of [4,n-8,n-4]) band(m.buff,0,w+.08,level(k)-.146,level(k)+.214,.216);
    return;
  } else {
    if (w<3.5) return;
    if (w<5.73) return service(0,0,1.197);
    bank(Math.max(2,Math.round(w/3.97)),0,i!==1);
    if (w<=10) return;
  }
  for (const k of [4,n-8,n-4]) band(m.ivory,0,w+.118,level(k)-.171,level(k)+.264,.536);
}

function gardenTower(m: Palette, b: Tower, f: Face, w: number, i: number, seed: number) {
  const stepped=b.form==='stepped';
  const end=stepped && (i===0 || i===4);
  const openings=new Map<number,YingtaiOpening>();
  const e=yingtaiElevation(m,b,f,w,seed,openings);
  const start=end ? cornerBay(m,f,e,i,seed) : undefined;
  if (i===2) gardenStair(m,b,f,e,seed);
  else if (stepped) schoolWing(m,i,w,e);
  else if (i===9) yingtaiElbowCourt(m,f,e,seed);
  else if (i===5 || i===6) yingtaiElbowEnd(m,f,e,i,seed);
  else elbowWing(m,w,i,e);
  skin(m,b,f,w,i,openings,start);
}

function elbowWing(m:Palette,w:number,i:number,e:Elevation) {
  const {n,level,half,service,band,bayWindow,bank}=e;
  if (i===0) {
    service(0,.781,1.089);
    bayWindow(1,-half+1.37,2.147,false);
    for (const k of [4,n-8,n-4]) band(m.ivory,0,w+.352,level(k)-.162,level(k)+.259,.283);
    return;
  }
  if (w<3.5) return;
  if (w<5.73) return service(0,0,1.197);
  bank(Math.max(2,Math.round(w/3.97)),0,i!==1);
  if (w>10) for (const k of [4,n-8,n-4]) band(m.ivory,0,w+.35,level(k)-.155,level(k)+.26,.507);
}

function shell({g}: Site, m: Palette, b: Tower, ring: Plan, anchor: Point) {
  const h = b.height;
  const rim = (out: number) => setback(ring,out);
  const plinth = yingtaiApron(b).map(([x,z]):Point => [x-anchor[0],z-anchor[1]]);
  g.extrude({points:plinth},-.448,paving+.448,m.paving.material);
  // Close the narrow joints omitted from the Longteng towers at low
  // detail. Keep this core well inside the mitered corner windows.
  if (b.form==='river') g.extrude({points:rim(-1.36)},-.438,h+.324,m.clay.material);
  // The deck and cap use mitred corners so the two re-entrant courts
  // remain open and the fascia also reads from the river.
  g.extrude({points:ring},h-.091,.124,m.grey.material);
  // Sweep just the exposed steps. Stacked solid rings put two full caps
  // on each horizontal joint, including over both of the light wells.
  const a=rim(.254), c=rim(.414), d=rim(.516), inside=rim(-.25), outer=rim(-.094);
  function course(p:Plan,y:number,q:Plan,t:number) {
    for (let i=0;i<p.length;i++) {
      const j=(i+1)%p.length;
      m.ivory.quad([p[i][0],h+y,p[i][1]],[q[i][0],h+t,q[i][1]],
        [q[j][0],h+t,q[j][1]],[p[j][0],h+y,p[j][1]]);
    }
  }
  course(ring,-.217,a,-.217);
  course(a,-.217,a,.127);
  course(a,.127,c,.127);
  course(c,.127,c,.471);
  course(c,.471,d,.471);
  course(d,.471,d,.815);
  course(d,.815,inside,.815);
  course(inside,.815,inside,.033);
  // A solid upstand closes the thin ledges at long range.
  course(outer,-.106,outer,.815);
}

// The front of the headhouse shares the stairwell's last two windows.
// The taller centre screen stands between the two lower parapets.
function stairRoof(m:Palette,at:Face,h:number) {
  const {half:a,front:z,rise}=yingtaiStair, end=-3.028, mid=(z+end)/2;
  const upper=h+rise, width=4.026, depth=end-z-.154;
  sides([[-a,z],[a,z],[a,end],[-a,end]],(l,r,i,w)=>{
    if (!i) return;
    const face=front(l,r);
    sheet(m.ivory,(u,y,v)=>at(...face(u,y,v)),h-.051,upper+.157,-w/2,w/2,0);
  });
  box(at,m.buff,0,upper+.063,mid,a*2+.121,.192,end-z+.143);
  box(at,m.ivory,0,upper+.842,mid,width,1.576,depth);
  box(at,m.grey,0,upper+1.663,mid,width-.207,.081,depth-.213);
  for (const s of [-1,1]) {
    box(at,m.buff,s*(width/2-.084),upper+1.854,mid,.168,.484,depth);
    box(at,m.ivory,0,upper+1.858,mid+s*(depth/2-.083),width-.314,.491,.166);
    box(at,m.louvre,s*3.117,upper+.168,mid+.46,1.42,.054,1.839);
  }
}

function gardenRoof(m:Palette,at:Face,h:number,stepped:boolean) {
  const x = stepped ? 3.61 : 9.21;
  const z = stepped ? -.61 : .4;
  const w = 5.572;
  box(at,m.ivory,x,h+1.869,z,w,3.758,5.248);
  box(at,m.buff,x,h+3.846,z,w+.292,.237,5.511);
  box(at,m.grey,x,h+3.975,z,w-.284,.081,4.926);
  const face: Face = (u,y,v=0) => at(x-u,h+y,z-2.624-v);
  for (const s of [-1,1]) {
    const u = s*1.197;
    box(face,m.louvre,u,2.483,.072,1.236,1.556,.171);
    box(face,m.ivory,u,3.366,.174,1.456,.143,.431);
    box(at,m.buff,x+s*(w/2-.62),h+1.193,z+3.241,.912,2.36,1.625);
    box(at,m.grey,x+s*(w/2-.62),h+2.379,z+3.241,1.041,.155,1.721);
  }
}

function southRoof(m: Palette, b: Tower, at: Face) {
  const h=b.height, street=b.form==='slab', stepped=b.form==='stepped';
  if (street) stairRoof(m,at,h);
  else gardenRoof(m,at,h,stepped);
  const ducts: Point[] = street ? [[-11.12,-.25],[10.97,-.25],[2.47,4.365]] :
    stepped ? [[-6.291,-9.131],[-1.102,4.636]] : [];
  if (b.form==='elbow') yingtaiElbowRoof(m,at,h);
  for (const [a,d] of ducts) {
    box(at,m.stone,a,h+.667,d,3.216,1.318,1.931);
    box(at,m.ivory,a,h+1.355,d,3.455,.195,2.16);
    for (const side of [-1,1]) box(at,m.louvre,a+side*.748,h+1.457,d,1.232,.076,1.471);
  }
}

export function yingtaiHomes(key: string, label: string, anchor: Point, towers: Tower[], first: number,
  wall: typeof streetTower, roof: typeof southRoof, stride=8): ShanghaiSite {
  return {
    key, ways: towers.map(b => b.way),
    build(lots,material) {
      const site = block(label,anchor,lots,material);
      const m = yingtaiFinishes(site);
      towers.forEach((b,j) => {
        const lot = site.outline(b.way);
        const [x,z] = [b.x-anchor[0],b.z-anchor[1]];
        if (!lot.length || lot.some(([u,v]) => Math.hypot(u-x,v-z)>33))
          throw new Error('Check the south Yingtai parcel against way '+b.way);
        const at = localFace(x,z,b.angle);
        const ring: Plan = b.ring.map(([a,d]) => [a-anchor[0],d-anchor[1]]);
        shell(site,m,b,ring,anchor);
        roof(m,b,at);
        sides(ring,(a,c,i,w) => wall(m,b,front(a,c),w,i,1024+(first+j)*160+i*stride));
      });
      for (const group of Object.values(m)) group.flush();
      return site.group();
    },
  };
}

export const huabinYingtaiSouth = yingtaiHomes(huabinYingtaiSouthKey,'Longrui south towers',
  [-4755,12556],yingtaiSouth,0,(m,b,f,w,i,seed) => {
    if (b.form==='slab') return streetTower(m,b,f,w,i,seed);
    if (b.form==='stepped' && (i===12 || i===13 || i===16 || i===17))
      return yingtaiFieldWing(m,f,i,seed,yingtaiElevation(m,b,f,w,seed));
    gardenTower(m,b,f,w,i,seed);
  },southRoof);
