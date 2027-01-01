import type { Face } from './space-shanghai-block';
import type { huabinPlan, HuabinSpan } from './space-shanghai-huabin-homes-plan';
import { huabinProjection } from './space-shanghai-huabin-homes-windows';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// The 2019 courtyard view of way 544164100 shows the stair towers
// between the two projecting ends. The 2018 and 2025 roof images give
// about 26 m between them. Keep the ground porches on their own spans.
export const gardenStairs = (d:number):HuabinSpan[] => [[-16.36,-10.24,d],[9.36,15.48,d]];
export const slabShift = (index:number) => index%2 ? -.31 : .31;
export const slabHalf = (span:number) => (span-.65)/2;
export const slabRim = 4.08;

// Looking up from the red pavilion, both edges of the stair frame are
// visible behind the narrow balcony to its right. Only the porch wing
// reaches the full northern extent of the surveyed footprint.
export function gardenUpper(ground:ReturnType<typeof huabinPlan>) {
  const d=ground.rear[2][2]-.562;
  const rear=ground.rear.map(([l,r,z],i):HuabinSpan => [l,r,i===1||i===3 ? d : z]);
  const outline=ground.outline.map(([u,z],i):[number,number] => [u,rear[i>>1]?.[2] ?? z]);
  return { ...ground,rear,outline };
}

type Finishes = Record<'chalk'|'cocoa'|'sand'|'shade'|'zinc'|'grille'|'roof',Members>;
type Skin = { base:number;top:number;floors:number;detail:boolean;level:(i:number)=>number };

// Stair landings have two narrow windows, vertical returns and a deeper
// lintel every few floors. The pale upper panel has a single dark slot.
export function slabStair(m:Finishes,f:Face,w:number,sign:number,{base,top,floors,level,detail}:Skin) {
  const half=slabHalf(w), border=.451, inner=half-border;
  const head=top-.323, soffit=top-.935;
  const slot=-sign*(inner-.518);
  if (!detail) {
    const support:Face=(u,y,d=0)=>f(u,y,d-.234);
    huabinProjection(support,m.cocoa,m.sand,m.sand,-half,half,soffit,top+slabRim-.04,.435);
    const infill:Face=(u,y,d=0)=>f(u,y,d+.182);
    huabinProjection(infill,m.chalk,m.chalk,m.sand,-inner,inner,head,top+slabRim-.436,.067);
    sheet(m.shade,f,head+.25,top+slabRim-.467,slot-.388,slot+.388,.278);
    for (const s of [-1,1]) {
      const u=s*(half-.194);
      huabinProjection(f,m.cocoa,m.cocoa,m.sand,u-.194,u+.194,base-.062,soffit,.192);
    }
    for (let j=floors-4;j>=3;j-=4) {
      const y=level(j)+.076;
      huabinProjection(f,m.cocoa,m.cocoa,m.sand,-inner-.072,inner+.072,y-.105,y+.105,.19);
    }
    return;
  }
  for (let j=0;j<5;j++) {
    const y=top+slabRim-.628-.149*j;
    sheet(m.zinc,f,y-.037,y+.037,slot-.386,slot+.386,.304);
  }
}

// The long shaft behind the service balconies has a shorter opening
// above a pale cross beam. Recesses remain dark in the night view.
export function slabWell(m:Finishes,f:Face,width:number,{floors,level,top,detail}:Skin) {
  const a=width/2,h=level(floors-1);
  if (!detail) {
    sheet(m.shade,f,level(1),h-.139,-a,a,.056);
    sheet(m.shade,f,h+.728,top-.621,-a,a,.056);
    for (const s of [-1,1]) {
      const u=s*(a+.081);
      huabinProjection(f,m.chalk,m.chalk,m.sand,u-.083,u+.083,level(1),top-.512,.269);
    }
    for (let j=1;j<floors-1;j++) {
      const y=level(j);
      sheet(m.roof,f,y-.071,y+.094,-a,a,.095);
      for (const s of [-1,1]) {
        const u=s*a*.51;
        sheet(m.grille,f,y+.634,y+1.421,u-.344,u+.344,.122);
      }
    }
  } else {
    for (const s of [-1,1]) {
      const u=s*a*.82;
      sheet(m.zinc,f,level(1),h-.16,u-.031,u+.031,.133);
    }
    huabinProjection(f,m.chalk,m.chalk,m.sand,-a,a,h-.136,h+.713,.269);
  }
}

// Metal edges of the narrow service balconies on the two end returns.
export function slabRacks(m:Finishes,f:Face,x:number,width:number,{level,detail,floors}:Skin) {
  const l=x-width/2,r=x+width/2;
  for (let i=1;i<floors;i++) {
    const y=level(i);
    if (!detail) {
      sheet(m.sand,f,y-.069,y+.118,l,r,.441);
      sheet(m.shade,f,y+.887,y+.968,l,r,.433);
      m.roof.quad(f(l,y-.069),f(r,y-.069),f(r,y-.069,.441),f(l,y-.069,.441));
      if (i%4!==1) {
        sheet(m.zinc,f,y+.118,y+.782,l+.126,r-.126,.325);
        sheet(m.grille,f,y+.178,y+.676,l+.229,r-.338,.351);
      }
    } else {
      for (const u of [l+.025,x,r-.025]) sheet(m.shade,f,y+.117,y+.966,u-.023,u+.023,.457);
    }
  }
}
