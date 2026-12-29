import { between, front, length, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { frontX, frontZ, level, office, pair, pitch, setback, wing, xyz, type Marine } from './space-shanghai-marine-tower-kit';

// The high floor behind the west chamfer and the left bank of front windows
// is one connected suite. The same openings define its reveals and blinds.
export const westOffice=front(wing[1],wing[2]);
const first=level(6), roof=level(24);
const slit=2.54;
const sill=.535, head=2.626;
// Hold both setback slabs back from the V-shaped recess. Filling the
// whole site outline here would draw a stripe across the continuous reveal.
const terrace=(plan:Plan):Plan=>[
  plan[0],[slit,frontZ],[slit-.19,11.92],[0,13.89],[.19-slit,11.92],[-slit,frontZ],
  ...plan.slice(1),
];

// Silver ribbon windows between the granite piers, including both chamfers.
// https://www.sh-kuaizu.com/hyxw/17251.html. The sill section is estimated.
// Sweep each run once, stopping at the jambs rather than at every pane.
function ribbonSill({m}:Marine,f:Face,width:number,y:number) {
  const section=(u:number)=>[
    f(u,y+.052,-.147), f(u,y+.052,-.081), f(u,y+.031,-.081),
    f(u,y+.005,.067), f(u,y-.054,.067), f(u,y-.054,-.004),
  ];
  const left=section(.005-width/2),right=section(width/2-.005);
  for(let i=0;i<left.length-1;i++) {
    const finish=i===2||i===3?m.metal:m.mullion;
    finish.quad(left[i],left[i+1],right[i+1],right[i]);
  }
  // Close the folded drip at each end. Its back disappears into the spandrel.
  m.metal.quad(left[2],left[5],left[4],left[3]);
  m.metal.quad(right[2],right[3],right[4],right[5]);
}

function windows(k:Marine,f:Face,span:number,from:number,to:number,start:number,
  open=false,jamb=.13,perforated=false) {
  const {m,bar,sheet}=k;
  const width=span-2*jamb, bays=Math.max(1,Math.round(width/1.35));
  const bottom=level(from),top=level(to);
  if (width<.58) {
    bar(m.granite,f,0,(top+bottom)/2,-.112,span,top-bottom,.224);
    return;
  }
  for (const sign of pair) {
    bar(m.granite,f,sign*(span-jamb)/2,(top+bottom)/2,-.128,jamb+.002,top-bottom,.256);
    bar(m.mullion,f,sign*(width/2-.015),(top+bottom)/2,-.142,.052,top-bottom,.073);
  }
  // One continuous stone band between each two rows. Return its upper
  // and lower edges to the glass, leaving the outermost 14 cm in shadow.
  for (let n=from;n<=to;n++) {
    const base=level(n);
    const lo=n===from?bottom:base-pitch+head;
    const hi=n===to?top:base+sill;
    bar(m.granite,f,0,(lo+hi)/2,-.128,width+.003,hi-lo,.256);
    if(n===to) break;
    const clear=open&&n===9;
    const a=base+sill, b=base+head;
    const vent=perforated&&(n===19||n===22);
    sheet(clear?m.clear:vent?m.vent:m.mirror,f,0,a,b,-.145,width,start,n,bays);
    ribbonSill(k,f,width,a);
    m.mullion.strut(f(-width/2,b-.024,-.101),f(width/2,b-.024,-.101),.046,4,.073);
    if (clear) {
      for (const sign of pair) {
        const y=sign<0?office+sill*.5:office+(head+2.72)/2;
        bar(m.white,f,0,y,-.346,width,sign<0?sill:.12,.198);
      }
      bar(m.marble,f,0,a+.014,-.337,width,.05,.38);
      for(let j=1;j<bays;j++) bar(m.mullion,f,width*(j/bays-.5),(a+b)/2,-.163,.069,b-a,.105);
      const printed=[.22,.21,.24,.24,.39,.49,.45,.29,.22,.26,.52,.41,.24,.29,.32];
      for(let j=0;j<bays;j++) {
        const x=width*((j+.5)/bays-.5),h=printed[(j+start)%printed.length];
        bar(m.white,f,x,b-h/2,-.245,width/bays-.043,h,.021);
        bar(m.metal,f,x,b-h,-.244,width/bays-.038,.031,.033);
      }
    } else if(!vent) {
      // A few top-hung windows are ajar. Their tip and side pieces sit
      // outside the weather line of the darker fixed sash behind them.
      const j=(n*13+start*7)%(bays+14);
      if (j<bays && j>0 && n%3===1) {
        const x=width*((j+.5)/bays-.5), w=width/bays-.04;
        const a0=f(x+w/2,a+.031,.137), a1=f(x-w/2,a+.031,.137);
        const b0=f(x+w/2,b-.031,-.112), b1=f(x-w/2,b-.031,-.112);
        m.mirror.quad(a0,b0,b1,a1,start+j,n,start+j+1,n+1);
        m.mullion.chain([b0,a0,a1,b1],.041);
        for(const s of pair) {
          const h=f(x+s*w/2,a+.03,-.134);
          m.graphite.triangle(h,s>0?a0:b1,s>0?b0:a1);
        }
      }
    }
  }
}

function shaft(k:Marine) {
  const {m,box,bar,sheet,slab}=k;
  for(const s of pair) {
    windows(k,localFace(s*(frontX+slit)*.5,frontZ,0),frontX-slit,6,24,s>0?20:1,s<0,1.835);
    box(m.basalt,s*(slit-.12),(roof+first)/2,12.94,.24,roof-first,2.24);
    box(m.metal,s*(slit-.068),(roof+first)/2,14.08,.074,roof-first,.084);
    const a:Point=[0,13.94], b:Point=[s*(slit-.185),11.96];
    const f=s>0?front(b,a):front(a,b), w=length(a,b);
    sheet(m.graphite,f,0,first,roof,0,w,30,6,2,18);
    for (let n=6;n<=24;n++) bar(m.mullion,f,0,level(n),.017,w+.005,.04,.041);
  }
  box(m.metal,0,(roof+first)/2,13.977,.365,roof-first,.243);
  box(m.mullion,0,(roof+first)/2,14.118,.113,roof-first,.042);
  sides(wing,(a,b,i,w)=>{
    if(i===0) return;
    windows(k,front(a,b),w,4,17,40+i*20,i===1,i===3?.81:.146);
  });
  sides(setback,(a,b,i,w)=>{
    if(i===0) return;
    windows(k,front(a,b),w,17,24,170+i*19,false,w<1.38?.43:.17,i===4||i===8);
  });
  slab(m.granite,terrace(wing),level(17)-.23,level(17)+.015);
  // Both tips of the broad lower wing become narrow service terraces.
  for(const s of pair) {
    const end=s<0?2:5;
    for (const i of [end-1,end]) {
      const a=wing[i], b=wing[(i+1)%wing.length];
      const p=between(a,b,i===end?0:.73), q=between(a,b,i===end?.41:1);
      const f=front(p,q),w=length(p,q);
      bar(m.granite,f,0,level(17)+.363,-.138,w,.7,.236);
      bar(m.metal,f,0,level(17)+.74,-.138,w+.019,.061,.283);
      for (let j=0;j<4;j++) bar(m.mullion,f,(j-1.5)*w/4,level(17)+.761,-.125,.054,.081,.28);
    }
    box(m.vent,s*31.06,level(17)+.391,-.74,1.84,.78,1.15);
    for(const z of [-.99,-.49]) box(m.metal,s*31.06,level(17)+.811,z,1.91,.047,.117);
  }
  slab(m.granite,terrace(setback),roof-.18,roof+.014);
  // Last inhabited shoulders step back from the lower granite faces.
  for(const s of pair) {
    const cheek:Plan=[[10.26,11.984],[19.56,11.984],[28.13,3.42],[25.56,-6.58],[20.26,-12.12],[7.96,-11.93],[15.62,-2.378]];
    const cap:Plan=cheek.map(([x,z])=>[x*s,z]);
    sides(cap,(a,b,i,w)=>{
      if((Math.abs(a[0])+Math.abs(b[0]))*.5<14.5 && Math.abs(a[1]-b[1])>1.3)
        bar(m.basalt,front(a,b),0,roof+pitch/2,-.111,w,pitch,.222);
      else windows(k,front(a,b),w,24,25,390+i*15+(s>0?110:0),false,.224);
    });
    slab(m.granite,cap,level(25)-.12,level(25)+.08);
    sides(cap,(a,b,_,w)=>{
      const f=front(a,b);
      bar(m.metal,f,0,level(25)+.108,-.093,w,.075,.207);
      bar(m.granite,f,0,level(25)+.283,-.109,w+.038,.291,.181);
      bar(m.metal,f,0,level(25)+.447,-.11,w+.041,.041,.236);
    });
    // Twin rows of louvred roof equipment with tops returning to the
    // service walkway, set well below the top of the inclined glass.
    for(const x of [17.73,20.54]) {
      const y=level(25);
      box(m.vent,s*x,y+.591,-.783,2.14,1.024,6.05);
      box(m.metal,s*x,y+1.126,-.783,2.233,.058,6.066);
      for(const z of [-2.704,-.783,1.138]) {
        k.drum(m.mullion,s*x,y+1.195,z,.856,.099,.847,14);
        k.drum(m.metal,s*x,y+1.252,z,.138,.046,.154,10);
        for(let j=0;j<4;j++) box(m.graphite,s*x,y+1.261,z,1.752,.027,.074,j*Math.PI*.25);
      }
      for(const z of [-3.942,-.783,2.376]) {
        const xx=s*(x+.996);
        m.metal.chain([[xx,y+.079,z],[xx,y+.649,z],[xx-s*1.992,y+.649,z],[xx-s*1.992,y+.079,z]],.087);
      }
    }
    box(m.vent,s*16.6,level(25)+.493,6.322,6.083,.826,1.806);
    for(let i=0;i<7;i++) box(m.metal,s*(14.092+.839*i),level(25)+.973,6.322,.116,.138,1.85);
    k.drum(m.mullion,s*19.273,level(25)+.525,11.761,.153,.636,.179,8);
    k.drum(m.enamel,s*19.273,level(25)+.894,11.761,.136,.148,.139,8);
  }
}

// Behind the two shoulders the blue screen is a ridge. The two inscriptions
// follow the inclined top, while the open steelwork projects over the seam.
function crown(k:Marine) {
  const {m,box,text,slab,drum}=k;
  const peak=100.21,base=roof+.011;
  const prow:Plan=[[0,13.882],[-15.07,-1.88],[-6.95,-10.84],[6.95,-10.84],[15.07,-1.88]];
  const heights=[peak,90.12,89.95,89.95,90.12];
  const spine:Point=[0,-5.47];
  const hip=95.26;
  sides(prow,(a,b,i,w)=>{
    const j=(i+1)%prow.length;
    const h0=heights[i],h1=heights[j];
    const p=xyz(a,h0),q=xyz(b,h1),c=xyz(spine,hip);
    m.sky.quad(xyz(a,base),p,q,xyz(b,base),i*18,24,i*18+Math.round(w/1.54),28);
    m.metal.triangle(q,p,c);
    m.metal.strut(p,q,.174);
    m.mullion.strut(p,c,.113);
    const n=Math.round(w/1.56);
    for (let u=0;u<n;u++) {
      const v=u/n,at=between(a,b,v);
      m.metal.strut(xyz(at,base),xyz(at,h0+v*(h1-h0)),.052);
    }
    if(i!==0&&i!==4) return;
    const f=front(a,b);
    const letters=i===0?'CSSC':'中船集团';
    for (let l=0;l<letters.length;l++) {
      const t=(i===0?3-l:l)*2.87+5.22;
      const y=peak-4.12-.34*t;
      const x=(i===0?1:-1)*(w/2-t);
      text(m.enamel,f,letters[l],[x,y,.145],2.664,2.157,.241);
      for(const v of [-.53,.53]) m.mullion.strut(f(x,y+v,.01),f(x,y+v,.183),.16);
    }
  });
  // A V-shaped open truss, separately modelled cross-ties, finial and beacon.
  for(const s of pair) {
    const out:Point=[s*1.962,12.328],tip:Point=[0,14.406];
    const y0=89.96,dy=1.665;
    m.metal.strut(xyz(out,y0),xyz(out,y0+10*dy),.15,6);
    for(let l=0;l<10;l++) {
      const a=xyz(out,y0+l*dy),b=xyz(tip,y0+l*dy);
      m.mullion.strut(a,b,.108,6);
      m.metal.strut(l%2?a:b,xyz(l%2?tip:out,y0+(l+1)*dy),.121,6);
      if(l<6) m.mullion.strut(a,[a[0],a[1],a[2]-.72],.093);
      if(l>5) m.mullion.strut(a,[0,a[1],11.976],.088);
      if(l===5||l===8) {
        m.metal.strut(xyz(out,y0+dy*l),xyz(tip,y0+dy*(l+.5)),.072,6);
        m.metal.strut(xyz(out,y0+dy*(l+.5)),xyz(tip,y0+dy*l),.072,6);
      }
    }
    m.metal.strut(xyz(out,y0+10*dy),[0,108.96,13.224],.159,6);
  }
  m.metal.strut([0,89.42,14.406],[0,106.61,14.406],.192,8);
  m.metal.strut([0,106.61,14.406],[0,108.96,13.224],.167,6);
  m.mullion.strut([0,99.2,11.976],[0,106.44,11.976],.123,6);
  m.metal.strut([0,106.44,11.976],[0,108.96,13.224],.119,6);
  drum(m.metal,0,112,13.224,.054,6.31,.142,8);
  drum(m.enamel,0,115.21,13.224,.095,.152,.088,8);
  // Sky-exposed roof and screen behind the plant. No antennae in the room.
  slab(m.vent,[[-7,-13.219],[7,-13.219],[7,-9.433],[-7,-9.433]],roof+.021,roof+.052);
  for(const s of pair) {
    box(m.vent,s*4.63,roof+1.52,-12.18,6.14,2.95,1.83);
    box(m.metal,s*4.63,roof+3.023,-12.18,6.24,.118,1.97);
    for(const z of [-12.66,-11.91]) {
      box(m.mullion,s*4.63,roof+3.104,z,5.87,.043,.341);
      for(let j=0;j<9;j++) box(m.metal,s*(2.18+j*.6),roof+3.14,z,.062,.05,.34);
    }
  }
}

export function marineShaft(k:Marine) {
  shaft(k);
  crown(k);
}

// Inside returns and the floor of the west suite use the exact same planes
// as the exterior. No proxy walls or additional sky geometry behind the panes.
export function officeFootprint():Plan {
  const corner=planPoint(westOffice,-length(wing[1],wing[2])/2+.316,-.155);
  return [[-2.6,frontZ-.15],[-frontX+.06,frontZ-.15],corner,[-29.33,-4.51],[-2.6,-4.51]];
}
