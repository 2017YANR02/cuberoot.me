import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { huabinPaneStart, huabinReturns, panesPerStack } from './space-shanghai-huabin-homes-windows';
import type { yingtaiElevation, yingtaiFinishes } from './space-shanghai-huabin-homes-yt-bays';
import { yingtaiWindow } from './space-shanghai-huabin-homes-yt-plan';
import { sheet } from './space-shanghai-residential';

type Palette=ReturnType<typeof yingtaiFinishes>;
type Elevation=ReturnType<typeof yingtaiElevation>;

// The two returns in the lower left of the 2014 court photograph.
// The smaller panels on the pale wall catch the same light as the
// surrounding stone. Keep them as shallow, unlit recesses.
export function yingtaiElbowEnd(m:Palette,f:Face,e:Elevation,i:number,seed:number) {
  const {n,h,half,level,band,panel,bottom}=e;
  const base=level(2);
  const reach=.257;
  panel(0,-half,half);
  const front:Face=(x,y,d=0)=>f(x,y,d+reach);
  const top=h+.806;
  huabinReturns(m.ivory,f,-half,half,base,top,reach);
  m.stone.quad(f(-half,base),f(half,base),front(half,base),front(-half,base));
  m.ivory.quad(front(-half,top),front(half,top),f(half,top),f(-half,top));
  if (i===6) {
    sheet(m.stone,f,bottom,base,-half,half,0,-half,bottom,half,base);
    return sheet(m.ivory,front,base,top,-half,half,0);
  }
  const x=-2.162,a=x-1.201,b=x+1.201,l=-.227,r=1.024;
  const u=huabinPaneStart(seed*panesPerStack,3);
  const d=.393;
  sheet(m.stone,f,bottom,base,-half,a,0,-half,bottom,a,base);
  sheet(m.stone,f,bottom,base,b,half,0,b,bottom,half,base);
  let y=bottom;
  for (let k=0;k<2;k++) {
    const lo=level(k)+.723,hi=level(k+1)-.587;
    sheet(m.stone,f,y,lo,a,b,0,a,y,b,lo);
    sheet(m.pane,f,lo,hi,a,b,d,u,k,u+3,k+1);
    huabinReturns(m.steel,f,a,b,lo,hi,d);
    m.steel.quad(f(a,hi,d),f(b,hi,d),f(b,hi),f(a,hi));
    band(m.stone,x,b-a+.193,lo-.14,lo,.511);
    y=hi;
  }
  sheet(m.stone,f,y,base,a,b,0,a,y,b,base);
  sheet(m.ivory,front,base,top,-half,a,0);
  sheet(m.ivory,front,base,top,b,l,0);
  sheet(m.ivory,front,base,top,r,half,0);
  huabinReturns(m.ivory,front,a,b,base,h,d-reach);
  huabinReturns(m.buff,front,l,r,base,h,-reach);
  sheet(m.buff,f,base,h,l,r,0);
  y=base;
  for (let k=2;k<n;k++) {
    const lo=level(k)+.723,hi=level(k+1)-.587;
    sheet(m.ivory,f,y,lo,a,b,d);
    sheet(m.pane,f,lo,hi,a,b,d,u,k,u+3,k+1);
    sheet(m.ivory,front,y,lo,l,r,0);
    m.ivory.quad(front(l,lo),front(r,lo),f(r,lo),f(l,lo));
    m.stone.quad(f(l,hi),f(r,hi),front(r,hi),front(l,hi));
    band(m.ivory,x,b-a+.293,lo-.21,lo,.541,reach);
    y=hi;
  }
  sheet(m.ivory,f,y,h,a,b,d);
  sheet(m.ivory,front,y,h,l,r,0);
  sheet(m.ivory,front,h,top,a,r,0);
  for (const x of [-3.612,-.563,1.802,half-.357]) band(m.ivory,x,.432,base,top+.15,.528,reach);
}

export function yingtaiElbowCourt(m:Palette,f:Face,e:Elevation,seed:number) {
  const {n,h,half,level,band,service,panel,bottom}=e;
  const base=level(2);
  const crown=level(n-4);

  function column(slot:number,x:number,width:number) {
    const l=x-width/2,r=x+width/2;
    panel(slot,l,r);
    const start=huabinPaneStart((seed+slot)*panesPerStack,3);
    const d=yingtaiWindow.bay;
    const shift=slot ? h : level(n-2);
    const setback=.071;
    huabinReturns(m.buff,f,l,r,bottom,shift,d);
    if (shift<h) {
      huabinReturns(m.buff,f,l,r,shift,h,setback);
      m.buff.quad(f(l,shift,d),f(r,shift,d),f(r,shift,setback),f(l,shift,setback));
      for (const v of [.072,.198,.324])
        band(m.plum,x,width+.143,shift+v-.104,shift+v,.549,setback);
    }
    let y=bottom;
    for (let k=0;k<n;k++) {
      const at=level(k), lo=at+.756,hi=level(k+1)-.493;
      const depth=at>=shift ? setback : d;
      const mat=k<2 ? m.stone : slot && at<crown ? m.clay : m.plum;
      if (at===shift) {
        sheet(mat,f,y,shift,l,r,d,l,y,r,shift);
        y=shift;
      }
      sheet(mat,f,y,lo,l,r,depth,l,y,r,lo);
      sheet(m.pane,f,lo,hi,l,r,depth,start,k,start+3,k+1);
      if (at<shift) band(mat,x,width+.139,lo-.138,lo,d+.072,d);
      y=hi;
    }
    sheet(m.clay,f,y,h,l,r,shift<h ? setback : d,l,y,r,h);
  }

  column(0,-4.355,2.302);
  column(1,.094,2.338);
  service(2,2.381,.748);
  const l=3.693,r=half-.104,wall=-.493;
  panel(3,l,r);
  sheet(m.stone,f,bottom,base,l,r,0,l,bottom,r,base);
  huabinReturns(m.reveal,f,l,r,base,h,wall);
  sheet(m.reveal,f,base,h,l,r,wall);
  for (let k=2;k<n;k++) {
    const y=level(k);
    const upper=k>=n-4,rail=upper ? 1.414 : l;
    const mat=upper ? m.ivory : m.clay;
    const end=upper ? half+.067 : r;
    const cap=y+.836;
    if (k>=8 || k%5!==3) {
      const x=4.386;
      box(f,m.silver,x,y+1.411,-.263,.928,1.213,.678);
      sheet(m.louvre,f,y+.91,y+1.927,x-.394,x+.392,.098);
    }
    m.stone.quad(f(l,y,wall),f(r,y,wall),f(r,y),f(l,y));
    band(mat,(rail+end)/2,end-rail,y-.034,cap,upper ? .524 : .448);
  }
  band(m.ivory,-.582,3.981,crown-.108,crown+.369,.54);
  for (const x of [1.455,half-.065]) band(m.buff,x,.221,crown,h,.514);
}

// The top of the bay facing the garden is stepped. A short flight
// crosses the open terrace to a second, smaller service enclosure.
export function yingtaiElbowRoof(m:Palette,at:Face,h:number) {
  const x=-7.04,z=5.963,a=2.291,b=3.598;
  for (const s of [-1,1]) {
    box(at,m.ivory,x+s*a,h+2.49,z,.191,5.037,b*2+.18);
    box(at,m.ivory,x,h+2.49,z+s*b,2*a-.163,5.037,.183);
    box(at,m.grey,x,h+3.347,z+s*1.42,2.529,1.218,1.472);
    box(at,m.louvre,x,h+3.985,z+s*1.42,2.03,.077,1.269);
  }
  box(at,m.ivory,x,h+2.806,z,2*a-.087,.113,2*b-.024);
  box(at,m.buff,-2.912,h+2.446,2.826,4.173,4.921,5.65);
  box(at,m.ivory,-2.912,h+4.963,2.826,4.383,.213,5.883);
  box(at,m.louvre,-2.912,h+5.077,2.826,2.765,.039,3.533);
  box(at,m.louvre,-2.88,h+2.097,-.072,1.88,1.132,.173);
  const f:Face=(u,y,d=0)=>at(-11.5-d,h+y,-8.05+u);
  const w=7.084, centre=.07, level=3.129;
  box(f,m.clay,centre,1.074,-1.703,w,2.599,4.533);
  box(f,m.ivory,centre,2.488,-1.678,w+.282,.379,4.672);
  box(f,m.ivory,centre,2.747,-1.635,w+.459,.159,4.788);
  box(f,m.buff,centre,2.974,-1.703,w,.336,4.523);
  box(f,m.ivory,centre,3.456,.482,w,.705,.189);
  for (const s of [-1,1])
    box(f,m.ivory,centre+s*(w/2-.093),3.455,-1.673,.186,.705,4.268);
  box(f,m.buff,.893,3.428,-5.737,6.214,6.872,3.898);
  box(f,m.ivory,.893,6.901,-5.737,6.423,.139,4.053);
  box(f,m.grey,1.394,6.988,-5.741,4.226,.073,1.786);
  const count=8,run=.244,rise=.174,landing=level+count*rise;
  const head=-3.637,foot=head+count*run;
  box(f,m.ivory,.154,6.372,-3.439,2.578,.335,1.011);
  box(f,m.buff,.154,5.263,-3.704,1.779,2.104,.263);
  sheet(m.reveal,f,landing,6.218,-.553,.814,-3.533);
  box(f,m.grey,.121,landing-.079,head,1.428,.157,.317);
  const l=-.42,r=.681;
  for (let j=0;j<count;j++) {
    const y=level+j*rise,z=foot-j*run;
    sheet(m.steel,f,y,y+rise,l,r,z);
    m.steel.quad(f(l,y+rise,z),f(r,y+rise,z),f(r,y+rise,z-run),f(l,y+rise,z-run));
  }
  for (const u of [l,r]) {
    m.steel.strut(f(u,level,foot),f(u,landing,head),.108);
    m.steel.strut(f(u,level+.89,foot),f(u,landing+.89,head),.043);
    for (const j of [0,count/2,count]) {
      const y=level+j*rise,d=foot-j*run;
      m.steel.strut(f(u,y,d),f(u,y+.89,d),.042);
    }
  }
}
