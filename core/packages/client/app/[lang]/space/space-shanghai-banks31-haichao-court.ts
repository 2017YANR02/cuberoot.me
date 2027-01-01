import { counterclockwise, front, sides, type Face } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { roundedShop } from './space-shanghai-banks31-haichao-round';
import { haichaoCourt, zhongfuCorner, zhongfuOutline, type HaichaoWing } from './space-shanghai-banks31-haichao-plan';
import { box } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The street corner and the courtyard are two independent, L-shaped
// slabs. Narrow windows on the return walls, air-conditioner ledges and
// open stairs break up the long silver horizontal bands above the shops.
const signs=[-1,1] as const;
const base=14.61;

function street(k:StreetBlock,f:Face,w:number,publicSide:boolean,portal:boolean) {
  const {m}=k;
  const span=w/2, n=Math.max(1,Math.round(w/5.58)), pitch=w/n;
  box(m.roof,0,-.155,.211,w,.522,.756,f);
  box(m.trim,0,base-.141,.243,w+.053,.351,.787,f);
  box(m.copper,0,base-.763,.162,w,1.013,.536,f);
  box(m.trim,0,base-1.281,.242,w,.155,.695,f);
  if(w<3.45)return;
  box(m.bronze,0,3.843,.174,w,.742,.551,f);
  sheet(m.door,f,.105,3.585,-span+.13,span-.13,.136,0,0,n*3,1);
  if(portal){
    const edge=Math.min(5.21,span-.37);
    box(m.roof,0,4.274,1.527,edge*2+.371,.287,3.31,f);
    box(m.iron,0,4.273,3.176,edge*2+.405,.239,.156,f);
    box(m.lamp,0,4.106,2.914,edge*2-.215,.064,.137,f);
    for(const d of signs) {
      box(m.stone,d*(edge-.138),1.891,2.812,.466,4.517,.57,f);
      jamb(m.bronze,f,d*2.025,.059,4.163,.094,.419);
      box(m.trim,d*edge,3.949,1.48,.16,.399,3.073,f);
    }
  }
  for(let j=0;j<n;j++){
    const x=(j+.5-n/2)*pitch;
    jamb(m.stone,f,x-pitch/2+.114,.088,base-.127,.245,.367);
    if(publicSide && !portal){
      box([m.iron,m.bronze,m.copper][j%3],x,3.923,.471,pitch-.274,.821,.138,f);
      box(m.lamp,x,3.471,.435,pitch-.552,.058,.251,f);
      for(const d of signs)box(m.iron,x+d*.381,1.401,.272,.06,.847,.12,f);
    }
    jamb(m.iron,f,x,.118,3.551,.081,.262,.133);
    for(let floor=0;floor<3;floor++) {
      const y=5.047+floor*2.847, width=pitch*(floor===2?.24:.337);
      sheet(m.glass,f,y,y+1.421,x-width,x+width,.069,0,0,3,1);
      box(m.trim,x,y,.128,width*2+.139,.118,.273,f);
      if((j+floor)%3===0)box(m.plant,x+width-.64,y-.332,.24,.833,.576,.534,f);
    }
  }
  jamb(m.stone,f,span-.122,.088,base-.133,.255,.359);
}

// Stack the balustrades at the actual storey spacing. The stepped end
// bays stand proud of the two opaque corner walls in the reference views.
function balcony(k:StreetBlock,f:Face,x:number,w:number,deck:number,rows:number) {
  const {m}=k, l=x-w/2, r=x+w/2, step=(deck-base)/rows;
  sheet(m.door,f,base,deck,l,r,.176,0,0,3,rows);
  for(const end of [l,r])jamb(m.trim,f,end,base,deck,.143,1.314);
  for(let b=0;b<=rows;b++) {
    const y=base+b*step;
    box(m.trim,x,y+.093,.648,w,.203,1.482,f);
    if(b===rows)break;
    sheet(m.glass,f,y+.213,y+.964,l,r,1.273,0,0,3,1);
    box(m.iron,x,y+.993,1.28,w,.059,.078,f);
  }
}

function elevation(k:StreetBlock,f:Face,w:number,wing:HaichaoWing,i:number) {
  const {m}=k, {rows,top}=wing, deck=top-3.183;
  const span=w/2, count=Math.floor((w-.491)/3.446);
  if(w<3.08)return;
  const primary=wing.principal.includes(i), far=wing.ends.includes(i);
  const n=Math.max(1,count), pitch=(w-.348)/n, step=(deck-base)/rows;
  const rail=new Set(primary?[1,n-2]:far?[Math.floor(n/2)]:[]);
  const service=n>=5&&primary ? Math.floor(n/2): -1;
  const depth=primary?.238:.17;
  for(let b=0;b<rows;b++){
    const y=base+b*step;
    sheet(m.trim,f,y,y+.521,-span,span,depth+.108);
    sheet(m.roof,f,y+.483,y+.557,-span+.004,span-.004,depth+.132);
    if(far)box(m.trim,0,y+.116,.198,w+.047,.211,.572,f);
  }
  for(let j=0;j<n;j++) {
    const x=(j+.5-n*.5)*pitch, radius=pitch*.463;
    if(j===service){
      const panel=1.937;
      box(m.trim,x,(base+top)/2,.398,pitch-.163,top-base,1.033,f);
      sheet(m.plant,f,base+.011,top-.342,x-panel/2,x+panel/2,.928,0,0,1,rows);
      for(let row=0;row<=rows;row++)box(m.trim,x,base+row*step+.166,.972,panel,.265,.163,f);
      continue;
    }
    if(rail.has(j)&&pitch>2.5) {
      balcony(k,f,x,radius*2,deck,rows);
      continue;
    }
    const blank=far && (j===0 || j===n-1);
    if(blank) {
      box(m.trim,x,(base+deck)/2,.237,pitch,deck-base,.584,f);
      continue;
    }
    const l=x-radius, r=x+radius, air=(j+(wing.way%7))%4===1;
    if(primary || far){
      // The residential part is painted masonry, not a continuous glass grid.
      // Stair slots and utility rooms are narrower than the living room bays.
      const slit=(j+1)%6===0, half=slit?.369:radius*.827;
      for(let b=0;b<rows;b++){
        const y=base+b*step, sill=y+(slit?.537:.914);
        sheet(slit?m.plant:m.glass,f,sill,y+step-.394,x-half,x+half,depth,0,0,slit?1:3,1);
        sheet(m.roof,f,sill-.086,sill+.024,x-half-.062,x+half+.062,depth+.031);
      }
    } else sheet(m.glass,f,base+.041,deck,l,r,depth,0,0,air?2:3,rows);
    jamb(m.trim,f,r+.057,base,deck,.121,depth+.177);
    if(air){
      const unit=x+pitch*.224;
      for(let b=0;b<rows;b++){
        if((b*19+j*3)%9<2)continue;
        const y=base+b*step+.518;
        box(m.roof,unit,y,.585,1.163,.108,.781,f);
        box(m.plant,unit,y+.378,.592,.913,.659,.643,f);
      }
    }
  }
  box(m.trim,0,deck+.277,.23,w+.117,.462,.769,f);
  box(m.iron,0,deck+.722,.237,w+.123,.181,.56,f);
  if(primary) {
    // Open cornice frame with separate transverse members and stair head.
    for(const z of [-.317,-2.037])box(m.roof,0,deck+1.52,z,w+.332,.366,.473,f);
    const steps=Math.max(3,Math.round(w/4.23));
    for(let n=0;n<=steps;n++)box(m.trim,w*(n/steps-.5),deck+.736,-1.105,.264,1.573,2.527,f);
    if(i===wing.principal[0]) {
      box(m.trim,0,deck+1.488,-6.211,8.831,3.315,6.418,f);
      box(m.roof,0,top-.078,-6.211,9.078,.192,6.659,f);
      for(let v=-1;v<=1;v++)box(m.plant,v*2.182,deck+1.897,-2.949,1.813,1.214,.132,f);
    }
  }
}

export const haichaoCourtSites:ShanghaiSite[]=haichaoCourt.map((wing)=>({
  key:wing.key,ways:[wing.way],
  build(lots,material,font) {
    const k=streetBlock(wing.key,wing.at,lots,material,font,0x8a7265,'apartment','cladding');
    const p=counterclockwise(k.outline(wing.way)),deck=wing.top-3.183;
    const white=k.finish('Painted masonry',0xe4e4e2,.035,.725,.071);
    const curved=wing.way===zhongfuCorner;
    const wall=curved?zhongfuOutline(p):p;
    k.footing(wall,base+.015);
    k.g.extrude({points:wall},base,deck-base,white);
    k.slab(wall,deck-.013,.153,k.m.roof);
    sides(p,(a,b,i,w)=>{
      if(curved && i===1){
        roundedShop(k,p,base,wing.top,wing.rows);
        return;
      }
      const f=front(a,b);
      street(k,f,w,wing.shops.includes(i),i===wing.entry);
      elevation(k,f,w,wing,i);
    });
    return k.complete();
  },
}));
