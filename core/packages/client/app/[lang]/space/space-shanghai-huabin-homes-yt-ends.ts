import type { Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { huabinPaneStart, panesPerStack } from './space-shanghai-huabin-homes-windows';
import type { YingtaiTower } from './space-shanghai-huabin-neighbors-plan';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Kit = Record<'ivory'|'sand'|'steel'|'chalk'|'roof'|'buff'|'gold'|'window'|'glass',Members>;

// The walking camera uses a 26 mm near plane. At a range of 330 m the
// depth buffer can no longer separate a painted wall from a thin applied
// sheet. Give each strip its own wall instead of covering an extrusion.
export function yingtaiWall(m:Kit,f:Face,t:YingtaiTower,i:number,w:number,h:number,end:boolean) {
  const base=(mat:Members,lo=-.48,hi=h)=>sheet(mat,f,lo,hi,-w/2,w/2,0);
  if (t.form==='middle' && !end && w>=8) {
    // A single recessed backing closes the view through narrow mullions
    // omitted in the far mesh. The visible skin is cut around each pane.
    return sheet(m.buff,f,-.48,h,-w/2,w/2,-1.174);
  }
  if (t.form==='street') {
    if (i===1 || i===3) return base(m.ivory);
    if (i===15) {
      base(m.gold,-.48,h-12);
      return base(m.sand,h-12);
    }
    if (i===16) return base(m.gold);
  }
  base(!end && w>=8 ? m.buff : m.gold);
}

export const yingtaiSill=.397;
export function yingtaiBay(m:Kit,f:Face,t:YingtaiTower,x:number,step:number,width:number,h:number,d:number) {
  const l=x-width/2,r=x+width/2;
  // Keep the end jamb shared with the next bay, with no sheet crossing
  // the glass. In a compressed telephoto view that sheet would shimmer.
  sheet(m.buff,f,-.48,h,x-step/2,l,0);
  sheet(m.buff,f,-.48,h,r,x+step/2,0);
  const y0=.8+yingtaiSill;
  sheet(m.buff,f,-.48,y0,l,r,d);

  for (let k=1;k<=t.floors;k++) {
    const y=.8+3*k;
    sheet(m.buff,f,y-yingtaiSill,k===t.floors ? h : y+yingtaiSill,l,r,d);
  }
  m.buff.quad(f(l,-.48),f(l,-.48,d),f(l,h,d),f(l,h));
  m.buff.quad(f(r,-.48,d),f(r,-.48),f(r,h),f(r,h,d));
}

export function yingtaiApartment(t:YingtaiTower,face:number,i:number,panes:number) {
  const slot=2600+(t.way%10)*180+face*9+i;
  return huabinPaneStart(slot*panesPerStack,panes);
}

// Two different profiles face Huabin. The Longwu towers have a narrow
// file of service windows and glass that turns towards the garden. The
// inner row has a broad centre opening. See references/huabin-homes.md.
export function yingtaiEnd(m:Kit,f:Face,t:YingtaiTower,i:number,w:number,h:number) {
  const street=t.form==='street';
  if (t.form==='middle' && (i===6 || i===8 || i===10)) {
    centrePiers(m,f,w,i,h);
    return false;
  }
  if (street ? ![1,3,15,16,17].includes(i) : t.form!=='middle' || ![7,9,11].includes(i)) return false;
  const half=w/2, n=t.floors, floor=(k:number)=>h-3*(n-k);
  const slot=2320+(t.way%10)*6;
  const pane=(cell:number,k:number,lo:number,hi:number,l:number,r:number,d:number,count:number)=>{
    const u=huabinPaneStart((slot+cell)*panesPerStack,count);
    sheet(m.window,f,lo,hi,l,r,d,u,k,u+count,k+1);
  };
  // The two blades of the projecting ledge meet the wall on the same
  // line. Their widths follow the setback rather than the roof above.
  const courses=(l:number,r:number)=>{
    for (let k=n-4;k>1;k-=4) {
      const y=floor(k), x=(l+r)/2;
      box(f,m.buff,x,y-.119,.13,r-l,.586,.294);
      box(f,m.ivory,x,y+.051,.185,r-l+.075,.176,.403);
    }
  };
  if (!street && i!==11) {
    // Equal distance from the inset face, past its outer column,
    // despite the two returns differing in depth by 80 cm.
    const x=(i===7 ? 1 : -1)*(1.39-half);
    for (let k=0;k<n;k++) {
      const y=floor(k);
      pane(i===7 ? 2 : 3,k,y+.89,y+1.99,x-.363,x+.363,.36,1);
      cap(f,m.sand,x,y+.831,.193,.86,.138,.419);
    }
    return true;
  }
  if (!street) {
    const a=w*.166;
    for (const s of [-1,1]) {
      const x=s*a/2;
      cap(f,m.sand,s*(a+.117),h/2,.208,.262,h,.441);
      for (let k=0;k<n;k++) {
        const y=floor(k);
        pane(s<0 ? 0 : 1,k,y+.198,y+2.788,x-a/2+.091,x+a/2-.091,.414,3);
        if (s<0) {
          sheet(m.glass,f,y+.187,y+.943,-a,-.023,.748,0,0,3,1);
          sheet(m.steel,f,y+.943,y+1.004,-a,-.023,.751);
        }
      }
    }
    cap(f,m.buff,0,h/2,.239,.172,h,.528);
    for (let k=0;k<n;k++) {
      const y=floor(k);
      box(f,m.buff,0,y,.372,a*2+.211,.414,.798);
    }
    courses(-half,half);
    return true;
  }
  if (i===1 || i===3) {
    cap(f,m.sand,-half+.132,h/2,.069,.226,h,.157);
    return true;
  }
  if (i===15) {
    // This ochre return is blank, with double courses every four storeys.
    courses(-half-.047,half+.183);
    for (let k=n-3;k<n;k++) cap(f,m.buff,0,floor(k),.095,w+.132,.147,.266);
    return true;
  }

  // The outer glass, inner spandrel and projecting slab all share a
  // mitred corner. Adjacent panes stay in one apartment lighting cell.
  const last=i===17;
  const edge=(d:number)=>last ? [half-1.533,half+d] : [-half-d,-half+2.623];
  const [p,q]=edge(.207),[l,r]=edge(.421),[a,b]=edge(.553);
  sheet(m.steel,f,.049,h,p,q,.207);
  cap(f,m.sand,last ? p-.071 : q+.071,h/2,.233,.182,h,.473);
  for (let k=0;k<n;k++) {
    const y=floor(k);
    pane(0,k,y+.222,y+2.778,l,r,.421,last ? 2 : 3);
    sheet(m.steel,f,y+1.152,y+1.211,l,r,.436);
    sheet(m.buff,f,y-.223,y+.223,a,b,.553);
    m.ivory.quad(f(a,y+.223,.553),f(b,y+.223,.553),f(q,y+.223,.203),f(p,y+.223,.203));
    m.roof.quad(f(p,y-.223,.203),f(q,y-.223,.203),f(b,y-.223,.553),f(a,y-.223,.553));
  }
  if (last) {
    const x=-half+1.611;
    for (let k=0;k<n;k++) {
      const sill=floor(k)+.866;
      pane(1,k,sill,sill+1.391,x-.526,x+.526,.278,2);
      sheet(m.steel,f,sill+1.331,sill+1.425,x-.551,x+.551,.324);
      (k<4 ? box : cap)(f,m.buff,x,sill-.053,.162,1.278,.141,.358);
    }
  } else {
    const x=.956, width=3.429;
    for (let k=0;k<n;k++) {
      const y=floor(k);
      pane(2,k,y+.284,y+2.687,x-width/2,x+width/2,.294,4);
      for (const s of [-1,1]) {
        const start=x+(s<0 ? -width/2 : 0);
        sheet(m.glass,f,y+.263,y+1.001,start,start+width/2,.503,0,0,2,1);
      }
      sheet(m.steel,f,y+.245,y+1.011,x-.032,x+.032,.516);
      sheet(m.steel,f,y+1.001,y+1.062,x-width/2,x+width/2,.511);
      (k<4 ? box : cap)(f,m.buff,x,y,.316,width+.21,.544,.442);
      if ((k+t.way)%6) {
        cap(f,m.chalk,-1.379,y+1.759,.194,.724,.561,.424);
        sheet(m.steel,f,y+1.572,y+1.951,-1.679,-1.151,.419);
      }
    }
  }
  return true;
}

// The middle row turns its long face towards Longrui Road. These
// uprights meet the existing bays and stop over the entrance canopy.
function centrePiers(m:Kit,f:Face,w:number,i:number,h:number) {
  if (i===8) {
    for (let j=-2;j<=2;j++) {
      const x=w*j/6;
      cap(f,m.gold,x,(h+4.032)/2,.193,Math.abs(j)===2 ? .472 : .693,h-4.032,.418);
    }
    return;
  }
  const p=(i===10 ? 1 : -1)*w/6;
  cap(f,m.gold,-p,h/2,.203,.895,h,.434);
  box(f,m.ivory,p,h/2+1.421,.43,.323,h+2.972,.881);
  for (const s of [-1,1]) cap(f,m.sand,p+s*.268,h/2+.672,.374,.121,h+1.511,.805);
  box(f,m.buff,p,h+1.78,.309,1.12,.137,.969);
}
