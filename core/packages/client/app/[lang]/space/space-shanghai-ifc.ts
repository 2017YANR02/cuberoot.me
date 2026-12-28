import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { between, block, front, length, panel, ribbon, scaled, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { masonry, sheetMetal } from './space-shanghai-masonry';
import { clipRitzWindow } from './space-shanghai-ritz-lobby-apertures';
import { ifcRoof } from './space-shanghai-ifc-roofs';
import { ifcSigns } from './space-shanghai-ifc-signs';
import { ifcLobby } from './space-shanghai-ifc-entrances';
import { paving } from './space-shanghai-plaza';

export function ifcNorth(lots: Lot, material: MaterialFactory, font: Font) {
  return tower(true,lots,material,font);
}
export function ifcSouth(lots: Lot, material: MaterialFactory, font: Font) {
  return tower(false,lots,material,font);
}

// In plan the towers are neither reflections nor scaled copies. The cuts
// get wider towards the top. Keep the corners shared with the mall fixed.
function tower(north: boolean, lots: Lot, material: MaterialFactory, font: Font) {
  const centre: Point = north ? [-123.45,1591.96] : [-216.8,1649.16];
  const { g, outline, finish, group } = block(north?'Shanghai IFC North':'Shanghai IFC South',centre,lots,material);
  const glass = curtain(finish('low-E glass',0x638296,.46,.22,.001),'ifc');
  const guest = north ? glass : curtain(finish('hotel glass',0x577488,.48,.205,.001),'ritz');
  const lobby = curtain(finish('shopfronts',0x708993,.36,.21,.001),'foyer');
  const clear = curtain(finish('clear glass',0xb4cdd5,.22,.18,.001),'atrium');
  const steel = finish('stainless fins',0xc3d2d9,.63,.286,.089);
  const metal = finish('silk screen',0x939fa4,.25,.38,.083);
  const edge = finish('warm wash',0xbdb09b,.29,.33,1.87);
  const cover = finish('lower glass mask',0xa6adb0,.38,.38,.191);
  const shadow = finish('recesses',0x152129,.23,.421,.061);
  const blade = finish('louvres',0x788289,.474,.388,.03);
  const ivory = masonry(finish('travertine',0xe5d5b8,.026,.652,.184));
  const bronze = finish('soffit',0xa58b69,.511,.288,.14);
  const warm = finish('entrance light',0xffe2b4,.066,.365,1.48);
  const lamps = finish('night light',0xffefd8,.078,.341,1.14);
  const base = outline(north ? 423304682:164968674);
  if (!north) {
    // The short southwest chamfer is visible over the hotel entrance.
    const c = base[6];
    base.splice(6,1,between(c,base[5],.13),between(c,base[7],.182));
  }
  const top = base.slice();
  const size = base.length;
  const crown = north ? 245.87 : 237.12;
  if(north){
    base[7]=between(base[7],base[8],.562);
    base[5]=between(base[5],base[6],.141);
    top[3]=between(base[3],base[2],.089);
    top[4]=between(base[4],base[5],.175);
    top[2]=between(base[2],base[3],.082);
    top[0]=between(base[0],base[1],.133);
  }else{
    base[4]=between(base[4],base[5],.533);
    top[7]=between(top[7],top[8],.29);
    top[6]=between(top[6],top[5],.213);
  }
  const divisions = north ? [16,11,20,18,12,9,14,10,11] : [12,13,16,14,8,16,8,9,11];
  const smooth = north ? [1,3,5,7,8] : [0,2,4,6,8];
  const cut = (y:number):Plan => base.map((a,i)=>between(a,top[i],Math.min(1,Math.max(0,(y-10)/(crown-10)))));
  const wallPoint = (r:Plan,i:number,t:number,y:number,out=0):Vec3 => {
    const a=r[i],b=r[(i+1)%size];
    return front(b,a)((t-.5)*length(a,b),y,out);
  };
  // Map the zone's fractional bay and storey addresses to the glass.
  // Duplicate corners deliberately, keeping a hard reflection on each cut.
  function wrap(lo:number,hi:number,m:THREE.Material,out=0,rows=0) {
    // The corner mitres move between floors. One tall triangulated quad
    // would bow out through the straight balcony and lighting strips.
    if(rows>2){
      for(let i=0;i<rows;i++)wrap(lo+(hi-lo)*i/rows,lo+(hi-lo)*(i+1)/rows,m,out,1);
      return;
    }
    const a=scaled(cut(lo),1+out/23),b=scaled(cut(hi),1+out/23);
    const low:Vec3[]=[],high:Vec3[]=[];
    for(let i=0;i<=size;i++) {
      const k=(size-i)%size;
      low.push([a[k][0],lo,a[k][1]]);
      high.push([b[k][0],hi,b[k][1]]);
    }
    if(!rows) return ribbon(g,low,high,m);
    for(let i=0,offset=0;i<size;i++){
      const j=size-i-1,panes=divisions[j],width=length(a[j],a[(j+1)%size]);
      const uv = (u:number,v:number):Point => [offset+u*panes/width,4.32*(Math.round(lo/4.32)+v*rows)];
      if (north || m!==guest || !clipRitzWindow(g,m,j,panes,low[i],low[i+1],high[i],high[i+1],uv)) {
        ribbon(g,low.slice(i,i+2),high.slice(i,i+2),m,uv);
      }
      offset+=panes;
    }
  }

  // The base has two tall clear floors and a continuous ventilation slot.
  // Two pairs of deeper service floors above interrupt the illuminated stripes.
  wrap(9.66,22.62,glass,0,2);
  wrap(22.62,26.98,glass,0,1);
  for(const h of [10.21,16.14,22.62]) wrap(h-.61,h+.63,h===10.21?cover:metal,.084);
  const zones=north ? [[26.98,97.38,16],[107.32,177.72,16],[187.44,crown,14]] :
    [[26.98,97.38,16],[107.32,177.72,16],[187.44,crown,12]];
  for(const [lo,hi,count] of zones) {
    wrap(lo,hi,lo>180 ? guest:glass,0,count);
    for(let f=0;f<=count;f++){
      const y=lo+f*(hi-lo)/count;
      const lit=f>0 && f<count && f%2===1 && y<242;
      const depth=lit ? .585:.556;
      wrap(y-depth,y+depth,lit?edge:metal,.076);
      wrap(y-depth-.069,y-depth+.009,steel,.108);
    }
  }
  for(const [lo,hi,rows] of [[22.71,26.81,1],[97.38,107.32,2],[177.72,187.44,2]]) {
    if(rows>1)wrap(lo,hi,glass,0,rows);
    for(let j=0;j<rows;j++){
      const y=lo+(hi-lo)*(j+.5)/rows;
      for(let i=0;i<size;i++){
        const a=cut(y),width=length(a[i],a[(i+1)%size]);
        const count=Math.max(2,divisions[i]-(width>13?4:2));
        const span=count*width/divisions[i];
        if(span<3.6)continue;
        const face=front(a[(i+1)%size],a[i]);
        const h=rows===1 ? 3.14:3.745;
        panel(g,face,[span,h,.145],[0,y,.192],shadow);
        for(let k=-2;k<=2;k++)panel(g,face,[span,.144,.309],[0,y+h*k/5,.344],blade);
        for(const side of [-1,1])panel(g,face,[span,.111,.203],[0,y+side*h/2,.282],steel);
      }
    }
  }
  for(let i=0;i<size;i++){
    const n=divisions[i];
    const sheer=smooth.includes(i);
    for(let j=0;j<n;j++){
      const width=j===0 ? .16:sheer ? .054:.109;
      const out=sheer && j!==0 ? .066:.257;
      const depth=sheer && j!==0 ? .092:.302;
      const m=sheer && j!==0 ? blade:steel;
      const start=wallPoint(base,i,j/n,9.59,out),end=wallPoint(top,i,j/n,crown+.01,out);
      g.beam(start,end,width,m,depth);
      if(!sheer && (j%3===0 || j===n-1)){
        for(const y of [24.8,102.35,182.58]){
          const t=wallPoint(cut(y),i,j/n,y,.525);
          g.box([.113,y<50?3.91:9.64,.139],t,steel);
        }
      }
    }
  }
  const sheet=sheetMetal(finish('roof trays',0xa1a9ac,.421,.445,.054));
  ifcRoof(g,top,north,crown,{sheet,steel,metal,blade,shadow,clear,lobby,lamps,ivory,bronze,warm});
  const ink = finish('letter faces',0x101e35,.289,.316,.054);
  const red = finish('brand red',0xdd172c,.165,.36,.952);
  ifcSigns(g,font,north,top,{steel,shadow,lamps,ink,red});
  ifcLobby(g,font,north,base,{steel,metal,shadow,clear,lobby,lamps,ivory,bronze,warm,ink,
    pavement:paving(finish),hedge:finish('trimmed hedges',0x41632d,.036,.87,.048)});
  return group();
}
