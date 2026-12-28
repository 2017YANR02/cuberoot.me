import { localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { drumArc, drumPlan, drumTop, lantern, parapet, pi, prow, rad, segments, shaft, shaftR, signs, type Ocean } from './space-shanghai-bund-ocean-kit';
import type { Vec3 } from './space-state';
import { galleryBay } from './space-shanghai-north-shipping-gallery-window';

const band = 13.86;
function circularFace(degrees:number):Face {
  return (x,y,d=0) => {
    const t=degrees*rad-x/band;
    return [(band+d)*Math.cos(t), y, (band+d)*Math.sin(t)];
  };
}

// Roof characters are freestanding, folded metal channels. The strokes and
// the trestles behind them share local axes on each individual tangent plane.
function channel(k:Ocean, angle:number, glyph:'中'|'远'|'海'|'运') {
  const {m,part} = k;
  const theta=rad*angle;
  const f=localFace(band*Math.cos(theta),band*Math.sin(theta),theta-pi/2);
  const start=lantern+2.894;
  const bar=(...uv:number[])=>{
    for (let j=2;j<uv.length;j+=2) {
      const a=uv[j-2], b=uv[j-1], x=uv[j], y=uv[j+1];
      const length=Math.hypot(x-a,y-b), r=.149/length;
      const p=(u:number,v:number,s:number,d:number)=>f((u-5)*.368+s*r*(y-b),start+v*.363-s*r*(x-a),d);
      const cap=[p(a,b,1,.27),p(x,y,1,.27),p(x,y,-1,.27),p(a,b,-1,.27)];
      const back=[p(a,b,1,.058),p(x,y,1,.058),p(x,y,-1,.058),p(a,b,-1,.058)];
      m.red.quad(cap[0],cap[1],cap[2],cap[3]);
      m.silver.quad(back[3],back[2],back[1],back[0]);
      for (let i=0;i<4;i++) m.silver.quad(cap[i],back[i],back[(i+1)%4],cap[(i+1)%4]);
    }
  };
  for (const sign of signs) {
    const s=sign*1.12;
    part(m.sash,f,s,start+1.59,-.15,.073,3.946,.084);
    m.sash.strut(f(s,start+2.972,-.156),f(s,lantern+.131,-3.702),.071);
    part(m.sash,f,s,lantern+.116,-3.702,.289,.083,.389);
    for (const y of [.77,2.55]) part(m.sash,f,s,start+y,-.047,.093,.096,.278);
  }
  for (const y of [.77,2.55]) part(m.sash,f,0,start+y,-.048,3.748,.066,.226);
  if (glyph==='中') {
    bar(1.1,2.55,1.1,7.71,8.9,7.71,8.9,2.55);
    bar(1.4,3.44,8.6,3.44);
    bar(5,.25,5,9.92);
  } else if (glyph==='海') {
    bar(.62,9.4,2.12,8.23);
    bar(.23,6.49,1.95,5.39);
    bar(.47,.58,2.11,3.84);
    bar(4.5,9.78,3.72,8.4,2.62,7.12);
    bar(3.97,8.53,9.71,8.53);
    bar(3.99,6.78,8.71,6.78,8.28,1.05,7.82,.37,6.62,.43);
    bar(4.12,6.41,3.42,1.92,9.68,1.92);
    bar(2.36,4.34,9.88,4.34);
    bar(5.39,6.05,6.48,5.12);
    bar(5.1,3.68,6.12,2.64);
  } else {
    bar(.75,9.24,2.12,7.73);
    bar(.27,5.87,2.04,5.87,2.04,1.9);
    bar(.19,.43,1.96,1.81,3.61,.84,5.02,.65,9.98,.65);
    bar(3.61,8.79,8.91,8.79);
    bar(2.78,6.32,9.78,6.32);
    if (glyph==='远') {
      bar(5.03,6.21,4.74,4.15,4.03,2.98,2.78,2.26);
      bar(7.12,6.21,7.12,2.89,7.56,2.42,9.08,2.42,9.73,3.8);
    } else {
      bar(5.82,6.11,4.64,4.16,3.27,2.53,8.63,3.22);
      bar(7.1,4.86,9.34,2.05);
    }
  }
}

function roofSigns(k:Ocean) {
  const {m,label,part} = k;
  const centre=lantern+1.606, f=circularFace(135);
  for (let i=0;i<84;i++) {
    const a=f((i+3)*4*rad*band,centre-1.189), b=f((i+4)*4*rad*band,centre-1.189);
    const c:Vec3=[b[0],centre+1.189,b[2]], d:Vec3=[a[0],centre+1.189,a[2]];
    m.cobalt.quad(a,b,c,d);
    m.silver.quad([a[0]*.989,a[1],a[2]*.989],[a[0]*.989,d[1],a[2]*.989],
      [b[0]*.989,c[1],b[2]*.989],[b[0]*.989,b[1],b[2]*.989]);
    m.silver.strut(c,d,.113);
    if (i%3===0) {
      m.sash.strut(f((i+3)*4*rad*band,lantern-.04,-.243),f((i+3)*4*rad*band,centre+1.133,-.243),.129);
    }
  }
  // The two halves of the river-facing sign flank the diagonal shaft.
  for (const theta of [169,270,38]) {
    label(m.opal,circularFace(theta),'COSCO',[0,centre,.12],10.22,1.452,.172);
    channel(k,theta+10,'中');
    channel(k,theta-10,'远');
  }
  for (const theta of [94,220,-15]) {
    label(m.opal,circularFace(theta),'SHIPPING',[0,centre,.125],13.185,1.412,.18);
    channel(k,theta+11,'海');
    channel(k,theta-11,'运');
  }
  // The round steel globe stands off the concrete nose of the lift overrun.
  const cy=91.942;
  for (const r of [1,.527]) {
    const hoop=Array.from({length:36},(_,i)=>{
      const a=i*pi/18, x=2.254*r*Math.cos(a);
      return shaft(x,cy+2.265*Math.sin(a),4.21-.031*x*x);
    });
    m.cobalt.chain(hoop,r===1?.203:.099,6,true);
  }
  for (const s of signs) {
    part(m.cobalt,shaft,0,cy+s*1.37,4.191,3.55,.106,.097);
    for(const h of [-1.22,1.22]) part(m.silver,shaft,s*1.782,cy+h,3.742,.119,.113,.791);
    part(m.sash,shaft,s*1.873,cy,3.758,.136,.213,1.061);
  }
  part(m.cobalt,shaft,0,cy+.039,4.338,5.848,1.998,.116);
  label(m.opal,shaft,'COSCO',[0,cy+.462,4.412],5.407,.816,.135);
  label(m.opal,shaft,'SHIPPING',[0,cy-.487,4.412],5.241,.649,.121);
}

// A high rear return and two sloped cheeks open onto a recessed equipment
// trench. The ladder mast is mounted on the roof, separate from its elevation.
function roofPlant(k:Ocean) {
  const {m,part,floor,cylinder} = k;
  const front=.85, back=-21.01, x=shaftR;
  const low=95.16, base=lantern-.058;
  const depth=front-back;
  const rise=(d:number)=>low+(parapet-low)*(.85-d)/depth;
  const outline:Plan=[planPoint(shaft,-x,back),planPoint(shaft,x,back),...prow()];
  floor(m.rose,outline,base,low-base);
  const top:Plan=[planPoint(shaft,-x+.29,back+.59),planPoint(shaft,x-.29,back+.59),planPoint(shaft,x-.29,front),planPoint(shaft,-x+.29,front)];
  floor(m.dark,top,low+.002,.056);
  for (const s of signs) {
    const near=s*x, inside=s*(x-.31);
    const a=shaft(near,low-.025,back), b=shaft(near,low-.025,front);
    const c=shaft(near,low+.095,front), d=shaft(near,parapet,back);
    const e=shaft(inside,low-.025,back), h=shaft(inside,parapet,back);
    const j=shaft(inside,low+.095,front), l=shaft(inside,low-.025,front);
    if (s===1) {
      m.rose.quad(a,d,c,b);
      m.rose.quad(e,l,j,h);
    } else {
      m.rose.quad(a,b,c,d);
      m.rose.quad(e,h,j,l);
    }
    m.silver.quad(c,d,h,j);
    m.silver.quad(b,c,j,l);
    m.silver.quad(a,d,h,e);
    for (const t of [-16.7,-9.38,-2.719]) {
      const p=shaft(s*(x+.019),rise(t)-1.531,t);
      const q=shaft(s*(x+.026),rise(t)-1.531,t);
      const face=localFace(p[0],p[2],Math.atan2(q[2]-p[2],q[0]-p[0])-pi/2);
      part(m.sash,face,0,p[1],.018,.764,.658,.098);
      for(let i=0;i<4;i++) part(m.silver,face,0,p[1]-.208+.141*i,.083,.719,.052,.049);
    }
  }
  part(m.rose,shaft,0,(parapet+low)/2,back+.218,2*x-.58,parapet-low,.439);
  part(m.silver,shaft,0,low+.342,-15.07,4.87,.532,5.295);
  part(m.sash,shaft,0,low+.643,-15.07,4.616,.135,4.862);
  for (const s of signs) {
    const p=shaft(s*1.07,low+.812,-14.106);
    cylinder(m.silver,p[0],p[1],p[2],.861,.264,.86,20);
    cylinder(m.dark,p[0],p[1]+.144,p[2],.76,.059,.76,20);
    for(let j=-3;j<=3;j++) part(m.silver,shaft,s*1.07+.178*j,low+1.004,-14.106,.055,.047,2*Math.sqrt(.552-.03168*j*j));
    m.silver.chain([shaft(s*1.779,low+.079,-3.12),shaft(s*1.779,low+.632,-3.12),
      shaft(s*1.779,low+.642,-11.688),shaft(s*1.779,low+.121,-11.688)],.164,8);
    part(m.silver,shaft,s*.463,parapet+3.188,back+.291,.117,6.51,.126);
    part(m.red,shaft,s*2.746,parapet+.092,back+.434,.222,.191,.214);
    part(m.silver,shaft,s*2.746,parapet-.064,back+.434,.384,.127,.397);
  }
  for (let j=0;j<9;j++) part(m.silver,shaft,0,parapet+.575+j*.689,back+.291,.869,.072,.086);
  m.silver.strut(shaft(-.46,parapet+6.39,back+.295),shaft(.46,parapet+5.278,back+.295),.094);
  // A vented ring behind the letters, service platforms, and fan guards.
  cylinder(m.sash,0,lantern+1.377,0,9.13,2.773,9.14,42);
  for (let j=0;j<7;j++) cylinder(m.silver,0,lantern+.332+j*.371,0,9.251,.112,9.273,42);
  cylinder(m.rose,0,lantern+3.66,0,9.273,1.844,9.313,42);
  cylinder(m.silver,0,lantern+4.611,0,9.349,.094,9.355,42);
  for(const s of signs) {
    part(m.sash,shaft,s*5.159,lantern+5.164,-17.327,3.044,1.045,5.472);
    part(m.silver,shaft,s*5.159,lantern+5.731,-17.327,3.186,.153,5.568);
    for (const d of [-16.101,-18.493]) {
      const p=shaft(s*5.159,lantern+5.875,d);
      cylinder(m.dark,p[0],p[1],p[2],1.04,.147,1.04,20);
      cylinder(m.silver,p[0],p[1]+.128,p[2],.243,.22,.232,12);
      for(let j=0;j<8;j++) {
        const t=j*pi/4;
        m.silver.strut([p[0],p[1]+.133,p[2]],[p[0]+Math.cos(t),p[1]+.129,p[2]+Math.sin(t)],.069);
      }
    }
  }
}

export function oceanCrown(k:Ocean) {
  const {m,floor,part,sheet} = k;
  segments(drumArc,(f,w,i)=>{
    if (i < galleryBay.start || i >= galleryBay.end) {
      sheet(m.mirror,f,w,drumTop,lantern,0,0,520+i/6,23,1/6,1);
    }
    part(m.silver,f,0,drumTop+.405,.033,w+.017,.806,.331);
    part(m.silver,f,0,lantern-.639,.067,w+.016,1.295,.425);
    sheet(m.sash,f,w+.007,lantern-1.357,lantern-1.268,.283);
    sheet(m.wash,f,w,lantern-.947,lantern-.393,.29);
    if (i%6===0) part(m.silver,f,w/2,drumTop+2.307,.071,.341,4.229,.314);
  });
  floor(m.silver,drumPlan,lantern-.138,.224);
  roofPlant(k);
  roofSigns(k);
}
