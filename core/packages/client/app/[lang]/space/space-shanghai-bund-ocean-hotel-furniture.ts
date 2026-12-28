import { type Face } from './space-shanghai-block';
import { hands, pi, turn, type Mat, type Hotel } from './space-shanghai-bund-ocean-hotel-kit';

export function tulips(k: Hotel, f: Face, x: number, y: number, z: number, s=1) {
  const {m,disc,oval,parts}=k;
  disc(f,m.brass,x,y+.098*s,z,.074*s,.193*s,.121*s);
  disc(f,m.black,x,y+.204*s,z,.124*s,.029*s,.116*s);
  for (let i=0;i<8;i++) {
    const a=i*2.4;
    const t=turn(f,x,z,a);
    const h=y+s*(.338+.068*Math.sin(2*a)),v=s*(.036+.018*i);
    parts(m.leaf).strut(t(0,y+.211*s,0),t(0,h,v),.012*s);
    oval(t,m.green,0,h-.052*s,v*.87,.036*s,.068*s,.072*s);
    oval(t,i%2===0 ? m.cinnabar : m.white,0,h,v,.045*s,.062*s,.043*s);
  }
}

export function lamp(k: Hotel, f: Face, x: number, y: number, z: number, s=1) {
  const {m,disc,parts,light}=k;
  disc(f,m.walnut,x,y+.012*s,z,.136*s,.024*s,.136*s,16);
  disc(f,m.brass,x,y+.036*s,z,.116*s,.024*s,.108*s,16);
  parts(m.brass).strut(f(x,y+.041*s,z),f(x,y+.506*s,z),.032*s,8);
  disc(f,m.opal,x,y+.476*s,z,.175*s,.247*s,.139*s,16);
  disc(f,m.brass,x,y+.363*s,z,.178*s,.01*s,.177*s,16,true);
  disc(f,m.brass,x,y+.601*s,z,.143*s,.008*s,.141*s,16,true);
  light(f(x,y+.336*s,z),.44*s);
}

export function sofa(k: Hotel, f: Face, y: number, w: number, fabric: Mat) {
  const {m,solid,contact}=k;
  solid(f,m.walnut,0,y+.141,0,w-.174,.22,.79);
  solid(f,fabric,0,y+.264,0,w,.177,.882,.048);
  for (const s of hands) {
    const u=s*(w/4-.068);
    solid(f,fabric,u,y+.402,.051,w/2-.148,.183,.698,.057);
    solid(f,fabric,u,y+.623,-.341,w/2-.114,.631,.226,.073,-.117);
    solid(f,fabric,s*(w/2-.084),y+.484,.021,.178,.574,.837,.078,-.09);
    solid(f,s===1 ? m.green : m.linen,s*w*.294,y+.666,-.079,.42,.42,.163,.071,-.286,s*.267);
  }
  for (const s of [-.34,0,.34]) contact(f(w*s,y,0),.603,.6);
}

export function armchair(k: Hotel, f: Face, y: number, fabric: Mat) {
  const {m,solid,contact,parts}=k;
  for (const a of hands) for (const b of hands)
    parts(m.walnut).strut(f(.303*a,y,.317*b),f(.275*a,y+.381,.267*b),.057);
  solid(f,m.walnut,0,y+.299,0,.691,.094,.684);
  solid(f,fabric,0,y+.404,.042,.66,.148,.631,.059);
  solid(f,fabric,0,y+.622,-.291,.725,.623,.139,.059,-.143);
  for (const d of hands) solid(f,fabric,d*.328,y+.51,.053,.086,.411,.606,.034,-.151);
  contact(f(0,y,0),.529,.488);
}

// The library lights are recessed beneath the front lip of each shelf.
export function library(k: Hotel, f: Face, y: number, width: number, h: number, n: number) {
  const {m,solid,plane,light}=k;
  solid(f,m.walnut,0,y+h/2,0,width,h,.133);
  for (const d of hands) solid(f,m.oak,d*(width/2-.046),y+h/2,.132,.092,h,.373);
  for (let i=0;i<n;i++) {
    const top=y+h*(i+1)/n,bottom=y+h*i/n;
    solid(f,m.oak,0,top-.029,.17,width-.181,.06,.358);
    solid(f,m.opal,0,top-.076,.302,width-.224,.023,.049);
    light(f(0,top-.139,.423),.44);
    if (i===0) {
      solid(f,m.oak,0,y+(h/n)/2,.138,width-.191,h/n-.065,.383);
      continue;
    }
    const shift=Math.cos(i*2.62)*width*.136;
    const inks=[m.black,m.blue,m.green,m.brass,m.linen,m.walnut];
    for (let j=0;j<9;j++) {
      const x=shift+width*(j-4)*.062, up=.229+.118*Math.sin(i*4.34+j*.785)**2;
      solid(f,inks[(j+i*3)%inks.length],x,bottom+up/2,.228,width*.059,up,.184);
      plane(f,m.brass,x-.021,x+.021,bottom+.057,bottom+.074,.323);
    }
  }
}

// Lift banks in the original six-car arrangement. A solid door at the
// back of each reveal prevents a thin bright line down the middle.
export function lift(k: Hotel, f: Face, y: number, level: string) {
  const {m,solid,plane,sign,light}=k;
  solid(f,m.black,0,y+1.29,-.063,1.738,2.58,.154);
  for (const d of hands) {
    solid(f,m.brass,d*.342,y+1.124,.051,.669,2.248,.064);
    solid(f,m.walnut,d*.768,y+1.163,.094,.139,2.339,.263);
    solid(f,m.brass,d*.818,y+1.178,.216,.033,2.351,.048);
    plane(f,m.oak,.337*d-.03,.337*d+.03,y+.052,y+2.173,.086);
  }
  solid(f,m.walnut,0,y+2.304,.111,1.641,.111,.224);
  solid(f,m.dark,0,y+2.429,.066,.46,.196,.08);
  sign(f,level,[0,y+2.423,.117],level.length*.083,.119,m.opal,.008);
  solid(f,m.steel,0,y+.014,.131,1.454,.024,.29);
  solid(f,m.brass,.992,y+1.227,.064,.11,.306,.048);
  for (const h of [1.158,1.265]) solid(f,m.opal,.992,y+h,.091,.049,.046,.016);
  light(f(0,y+2.687,.481),.928);
}

export function compass(k: Hotel, f: Face, y: number, r: number) {
  const {m,disc,parts}=k;
  disc(f,m.brass,0,y+.004,0,r,.008,r,48);
  disc(f,m.black,0,y+.011,0,r-.064,.008,r-.064,48);
  for (let i=0;i<16;i++) {
    const a=i*pi/8,t=turn(f,0,0,a);
    const p=t(0,y+.018,(i%2===0?.894:.547)*r),q=t(0,y+.018,0);
    parts(m.linen).triangle(q,t(-r*.079,y+.018,r*.2),p);
    parts(m.copper).triangle(q,p,t(r*.079,y+.018,r*.2));
  }
}
