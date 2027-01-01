import type { Face } from './space-shanghai-block';
import { huabinPaneStart, huabinReturns, panesPerStack } from './space-shanghai-huabin-homes-windows';
import type { yingtaiElevation, yingtaiFinishes } from './space-shanghai-huabin-homes-yt-bays';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Palette=ReturnType<typeof yingtaiFinishes>;
type Elevation=ReturnType<typeof yingtaiElevation>;

// The red-track photograph looks north at 1302204215. The pale centre
// frame starts one floor above the cornice on the two recessed wings.
export function yingtaiFieldWall(m:Palette,f:Face,i:number,seed:number,e:Elevation) {
  const {n,h,level,half,glass,band,bottom}=e;
  const base=level(3), shoulder=level(4);
  const solid=(mat:Members,l:number,r:number,lo:number,hi:number,d=0)=>
    sheet(mat,f,lo,hi,l,r,d,l,lo,r,hi);
  // Close the fine joints in the distant mesh well behind the lights.
  solid(m.clay,-half+.119,half-.119,bottom,h,-1.34);
  huabinReturns(m.clay,f,-half+.119,half-.119,bottom,h,-1.34);

  function stack(slot:number,l:number,r:number,first:number,last:number,w:number) {
    const mat=first ? m.clay : m.stone;
    const x=(l+r)/2, a=x-w/2, b=x+w/2;
    const top=level(last);
    let y=first ? level(first) : bottom;
    solid(mat,l,a,y,top);
    solid(mat,b,r,y,top);
    for (let k=first;k<last;k++) {
      const lo=level(k)+(first ? .641 : .928), hi=level(k+1)-(first ? .462 : .526);
      solid(mat,a,b,y,lo);
      glass(slot,k,x,w,lo,hi,first ? 3 : 2,k<2 ? .264 : 0);
      if (k<2) band(m.stone,x,w+.094,lo-.112,lo,.349);
      y=hi;
    }
    solid(mat,a,b,y,top);
  }

  // Carry a continuous ribbon of glass through the frame. One unit of
  // vertical UV still corresponds to one floor of the housing shader.
  function ribbon(slot:number,x:number,w:number,start:number) {
    const d=.103, l=x-w/2, r=x+w/2, lo=level(start);
    const u=huabinPaneStart((seed+slot)*panesPerStack,3);
    sheet(m.pane,f,lo,h,l,r,d,u,start,u+3,n);
    huabinReturns(m.reveal,f,l,r,lo,h,d);
    for (let k=start+1;k<n;k++) {
      const y=level(k);
      band(m.buff,x,w,y-.066,y+.079,.397,d-.009);
    }
  }

  const cornices=[3,7,n-6,n-2];
  if (i===12) {
    const inner=.672, outer=4.873, jamb=.641;
    solid(m.reveal,-inner,inner,bottom,h,-.391);
    huabinReturns(m.reveal,f,-inner,inner,bottom,h,-.391);
    for (const s of [-1,1]) {
      const l=s<0 ? -half : outer, r=s<0 ? -outer : half;
      const a=s<0 ? -outer : inner, b=s<0 ? -inner : outer;
      const slot=s<0 ? 0 : 2;
      stack(slot,l,r,0,3,2.314);
      stack(slot,l,r,3,n,2.763);
      stack(slot+1,a,b,0,4,2.163);
      ribbon(slot+1,(a+b)/2,b-a-2*jamb,4);
      band(m.stone,s*(inner+.067),.143,bottom,shoulder,.167,-.127);
      band(m.ivory,s*(inner+jamb/2),jamb,shoulder,h+.769,.428,-.132);
      band(m.ivory,s*(outer-jamb/2),jamb,shoulder,h+.769,.429);
      for (const k of cornices)
        band(m.ivory,(l+r)/2,r-l+.041,level(k)-.151,level(k)+.177,.293);
    }
    for (let k=7;k<n;k+=4)
      band(m.ivory,0,inner*2+.026,level(k)-.141,level(k)+.223,.402,-.128);
    band(m.ivory,0,outer*2+.14,shoulder-.136,shoulder+.255,.469);
    band(m.ivory,0,outer*2+.07,h-.111,h+.671,.466);
  } else {
    const s=i===10 ? 1 : -1, gap=.329;
    const l=s<0 ? -half : 0, r=l+half;
    stack(0,l,r,0,3,2.072);
    stack(0,l,r,3,n,half-2*gap);
    for (const x of [l+gap/2,r-gap/2]) band(m.clay,x,gap,base,h,.423);
    const a=-r,b=-l;
    stack(1,a,b,0,3,2.167);
    stack(1,a,b,3,n,2.38);
    for (const k of cornices)
      band(m.ivory,0,2*half+.069,level(k)-.136,level(k)+.204,.451);
  }
  band(m.stone,0,half*2+.014,bottom,.351,.299);
}

// Looking back across the same track, the nearer wing of 1302204212
// has two box windows, one flush light and a recessed service stack.
// Its pale return turns onto a much narrower, chamfered bay.
export function yingtaiFieldWing(m:Palette,f:Face,i:number,seed:number,e:Elevation) {
  const {n,h,half,level,glass,band,bottom}=e;
  const base=level(2),crown=level(n-4);
  function brick(a:number,b:number,y=bottom,t=h) {
    sheet(m.stone,f,y,Math.min(base,t),a,b,0,a,y,b,base);
    sheet(m.clay,f,Math.max(base,y),t,a,b,0,a,Math.max(base,y),b,t);
  }

  // Carry the lamp and the floor across both returns. Put masonry
  // between adjacent sills, so the glazing has no competing back face.
  function bay(slot:number,x:number,w:number,last:number,pale=false) {
    const d=pale ? .397 : .45, fold=pale ? .439 : .087;
    const l=x-w/2,r=x+w/2,a=l+fold,b=r-fold;
    const cell=huabinPaneStart((seed+slot)*panesPerStack,4);
    let y=bottom;
    for (let k=0;k<last;k++) {
      const lo=level(k)+.639, hi=level(k+1)-.398;
      const sill=lo-.171, head=hi+.135;
      const mat=pale ? m.ivory : k<2 ? m.stone : m.buff;
      if (pale) sheet(m.plum,f,y,sill,l,r,0);
      else brick(l,r,y,sill);
      const face=(mat:Members,y:number,t:number,depth:number)=>{
        mat.quad(f(a,y,depth),f(a,t,depth),f(l,t),f(l,y),cell+1,k,cell,k+1);
        sheet(mat,f,y,t,a,b,depth,cell+1,k,cell+3,k+1);
        mat.quad(f(r,y),f(r,t),f(b,t,depth),f(b,y,depth),cell+4,k,cell+3,k+1);
      };
      face(m.pane,lo,hi,d);
      face(mat,sill,lo,d);
      face(mat,hi,head,d);
      m.stone.quad(f(l,sill),f(r,sill),f(b,sill,d),f(a,sill,d));
      mat.quad(f(a,head,d),f(b,head,d),f(r,head),f(l,head));
      y=head;
    }
    if (pale) return sheet(m.plum,f,y,h,l,r,0);
    brick(l,r,y,crown);
    const span=.847;
    for (const side of [-1,1]) {
      const u=x+side*(w/2+span)/2;
      band(m.buff,u,w/2-span,crown,h,.183);
    }
    y=crown;
    for (let k=last;k<n;k++) {
      const lo=level(k)+.693,hi=level(k+1)-.546;
      brick(x-span,x+span,y,lo);
      glass(slot,k,x,span*2,lo,hi,2,0);
      y=hi;
    }
    brick(x-span,x+span,y,h);
  }
  if (i!==13) {
    // Stop the inner shell of the return behind the service recess.
    const l=-half+(i===16 ? 1.263 : .109),r=i===17 ? 2.726 : half-.109;
    sheet(m.clay,f,bottom,h,l,r,-1.37);
    huabinReturns(m.clay,f,l,r,bottom,h,-1.37);
  }
  if (i===12) {
    // The solid guard comes around the left corner in the field
    // photograph. Return it to the wall on both sides of the slab.
    const l=-half,r=half-.218, d=1.154, gap=.143;
    const a=l+.244,b=r-.226;
    band(m.ivory,(l+a)/2,a-l,bottom,h,.137);
    band(m.ivory,(b+half)/2,half-b,bottom,h,.144);
    const u=huabinPaneStart(seed*panesPerStack,4);
    sheet(m.pane,f,level(1),h,a,b,0,u,1,u+4,n);
    const lo=level(0)+.762, hi=level(1)-.317;
    brick(a,b,bottom,lo);
    glass(0,0,(a+b)/2,b-a,lo,hi,4,.223);
    brick(a,b,hi,level(1));
    for (let k=1;k<n;k++) {
      const y=level(k),t=y+.787,p=y-.181;
      sheet(m.buff,f,p,t,l,r,d);
      huabinReturns(m.ivory,f,l,r,p,t,d);
      m.stone.quad(f(l,p),f(r,p),f(r,p,d),f(l,p,d));
      const x=l+gap,z=r-gap,v=d-gap;
      m.stone.quad(f(x,y,v),f(z,y,v),f(z,y),f(x,y));
      m.buff.quad(f(x,y,v),f(x,t,v),f(z,t,v),f(z,y,v));
      m.ivory.quad(f(l,t,d),f(r,t,d),f(r,t,v),f(l,t,v));
      m.buff.quad(f(x,y),f(x,t),f(x,t,v),f(x,y,v));
      m.buff.quad(f(z,y,v),f(z,t,v),f(z,t),f(z,y));
      for (const [left,right] of [[l,x],[z,r]])
        m.ivory.quad(f(left,t,v),f(right,t,v),f(right,t),f(left,t));
    }
  } else if (i===16) {
    const slit=-1.964;
    let y=bottom;
    for (let k=1;k<n;k++) {
      const lo=level(k)+.811,hi=level(k+1)-.386;
      brick(-half,slit,y,lo);
      sheet(m.reveal,f,lo,hi,-half,slit,0);
      y=hi;
    }
    brick(-half,slit,y,h);
    brick(slit,-1.884);
    band(m.ivory,-1.631,.506,bottom,h+.42,.22);
    bay(0,-.042,2.674,n,true);
    band(m.ivory,(half+1.295)/2,half-1.295,bottom,h+.42,.148);
  } else if (i===13) {
    // The 2013 photograph shows a blank pale end wall.
    sheet(m.ivory,f,bottom,h,-half,half,0);
    for (const s of [-1,1]) band(m.buff,s*(half-.241),.482,bottom,h,.162);
  } else {
    let x=-half;
    const span=1.191;
    for (const [slot,u] of [[0,-4.928],[1,-1.274]]) {
      brick(x,u-span);
      bay(slot,u,span*2,n-4);
      x=u+span;
    }
    const a=1.063,b=2.523,l=3.025,r=half-.151;
    brick(x,a);
    let y=bottom;
    for (let k=0;k<n;k++) {
      const lo=level(k)+.794,hi=level(k+1)-.499;
      brick(a,b,y,lo);
      glass(2,k,(a+b)/2,b-a,lo,hi,2,0);
      if (k<4) band(m.stone,(a+b)/2,b-a+.107,lo-.094,lo,.169);
      y=hi;
    }
    brick(a,b,y,h);
    brick(b,l);
    brick(r,half);
    const rail=4.951,rear=-1.207;
    const start=level(1)-.084;
    sheet(m.stone,f,bottom,start,l,r,0,l,bottom,r,start);
    sheet(m.reveal,f,start,h,l,r,rear);
    huabinReturns(m.reveal,f,l,r,start,h,rear);
    for (let k=1;k<n;k++) {
      const y=level(k)+.044, floor=y-.128;
      const body=k<2 ? m.stone : m.clay;
      band(body,(rail+r)/2,r-rail,floor,y+.715,.144,-.051);
      band(m.buff,(rail+r)/2,r-rail+.071,y+.715,y+.818,.189,-.066);
      m.reveal.quad(f(l,y),f(r,y),f(r,y,rear),f(l,y,rear));
      m.reveal.quad(f(l,floor,rear),f(r,floor,rear),f(r,floor),f(l,floor));
      sheet(m.reveal,f,floor,y,l,rail,0);
    }
    for (const k of [4,n-8,n-4]) band(m.ivory,0,half*2+.078,level(k)-.173,level(k)+.258,.499);
  }
  band(m.stone,0,half*2+.026,bottom,.274,i===16 || i===12 ? .306 : .411);
}
