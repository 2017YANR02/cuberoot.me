import { type Face, scaled } from './space-shanghai-block';
import { deck, furnished, pair, podiumTop, roof, type Sk } from './space-shanghai-qiantan-sk-kit';

// The published section labels L05, L18, L35 and L51 as mechanical or
// refuge levels. It skips 4, 13, 14, 24, 34, 44, 54 and 64. There are 56
// curtain courses above the three-level podium, up to and including L67.
const services = new Set([0,11,26,41]);

// A hood is folded outwards over the head of the pane below. Leave the
// diagonal clerestory on its left open to daylight, including at L60.
// A single sloping aluminium sheet, a hollow soffit and the two returns
// give the strongly alternating highlights visible from the street.
function scale({m}:Sk, f:Face, l:number, r:number, y:number) {
  const a = y+.443, b = y-1.32, t = l+(r-l)*.456;
  const left = f(l,a,.083), right = f(r,a,.083);
  const high = f(t,b,.874), low = f(r,b,.874);
  const inside = f(t,b,.068), back = f(r,b,.068);
  m.snow.quad(low,right,left,high,0,0,r-l,1.76);
  m.reveal.quad(high,inside,back,low);
  m.snow.triangle(left,inside,high);
  m.reveal.triangle(right,low,back);
  // Concealed strip below each fold. The existing outline shader fades
  // the reflected lavender-white light out completely in daylight.
  m.trim.quad(f(r,b-.014,.896),f(r,b+.069,.896),f(t,b+.069,.896),f(t,b-.014,.896));
}

export function tower(k: Sk) {
  const {m, walls, plan, pane, panel, slab} = k;
  const top=deck(56);
  slab(m.frame,plan,deck(0)-1.33,.365);
  for (const {f,w,i,count,pitch} of walls) {
    const l = -w/2, r = w/2;
    pane(m.plant,f,l,r,podiumTop,deck(0),0);
    // UV is a continuous window address, not a metre coordinate. Each
    // side starts on a new column range to avoid repeated night patterns.
    const first = i*21;
    for (let j=0;j<56;j++) {
      const lo=deck(j), hi=deck(j+1);
      if (services.has(j)) {
        pane(m.plant,f,l,r,lo,hi,0);
        pane(m.snow,f,l,r,lo+.44,hi-1.66,.027);
        pane(m.trim,f,l,r,lo+.62,lo+.72,.044);
      } else {
        pane(j===furnished?m.clear:m.blue,f,l,r,lo,hi,0,first,j+5,first+count,j+6);
        pane(m.reveal,f,l,r,lo+2.256,lo+2.335,.053);
      }
      for (let c=0;c<count;c++) {
        const x=l+c*pitch;
        scale(k,f,x+.026,x+pitch-.026,lo);
      }
    }
    for (let j=0;j<=count;j++) {
      const u = l+j*pitch;
      // Stacked units use a continuous front aluminium jamb with a
      // weather gasket recessed on either side.
      pane(m.frame,f,u-.124,u+.124,deck(0)-1.312,top,.034);
      panel(m.snow,f,u,(deck(0)+top-1.32)/2,.102,.171,top-deck(0)+1.32,.112);
    }
    for (let c=0;c<count;c++) scale(k,f,l+c*pitch+.026,l+(c+1)*pitch-.026,top);
  }
  crown(k);
}

function crown(k: Sk) {
  const {m,walls,slab,pane,panel,badge,plan,turn,box,disc} = k;
  const top=deck(56);
  slab(m.plaza,plan,top+.025,.35);
  for (const {f,w,i,count,pitch} of walls) {
    pane(m.plant,f,-w/2,w/2,top,roof-1.06,-.31);
    for (let j=0;j<count;j++) {
      const l=-w/2+j*pitch+.02, r=l+pitch-.04;
      const low=top+.44;
      // A sawtooth top edge, a pale folded return on the leading edge
      // and a dark reveal behind the joint. No flat opaque lid at the top.
      const a=f(l,low,.072), b=f(r,low,.072);
      const c=f(r,roof-.87,.29), d=f(l+.36,roof-.16,.484);
      m.snow.quad(b,c,d,a);
      m.reveal.quad(a,d,f(l,roof-.85,-.33),f(l,low,-.308));
      m.snow.quad(c,f(r,roof-.88,-.336),f(l+.36,roof-.16,-.336),d);
      m.steel.strut(f(l+.32,top+.01,-.49),f(l+.32,roof-.45,-.49),.142);
      m.trim.quad(f(r-.05,low,.12),f(r-.05,low+.19,.14),f(l+.05,low+.19,.14),f(l+.05,low,.12));
    }
    for (const height of [top+1.5,roof-1.38]) {
      panel(m.reveal,f,0,height,-.57,w-.31,.15,.123);
    }
    if (i===4 || i===2) {
      const x=w*(i===4?.121:.218), y=roof-4.2;
      for (const [u,t] of [[-3.9,-1.08],[-3.25,-3.47],[-1.73,-1.12],[-1.72,-2.91],[.05,-3.39],
        [-.43,2.62],[.94,1.89],[2.57,1.22],[2.3,-.21],[3.43,.38]]) {
        m.steel.strut(f(x+u,y+t,-.43),f(x+u,y+t,.771),.124);
      }
      badge(f,x,y,.737,10.25);
    }
  }
  // Setback plant screens, separated fan wells, an access hatch and
  // maintenance walkways remain below the visible serrated parapet.
  slab(m.plant,scaled(plan,.556),top+3.25,3.26);
  slab(m.reveal,scaled(plan,.563),top+3.35,.153);
  for (const side of pair) {
    for (const z of [-7.1,.1,7.3]) {
      const x=side*6.9;
      box(m.plant,x,top+4.12,z,5.9,1.58,5.8);
      turn(m.steel,[x,top+4.88,z],[[2.43,0],[2.48,.33],[2.44,.49],[2.19,.49],[2.16,.12]],20);
      disc(m.frame,[x,top+4.92,z],2.203,.043,20);
      for(let j=0;j<6;j++) {
        const t=j*Math.PI/3;
        m.reveal.strut([x,top+5.02,z],[x+2.05*Math.cos(t),top+5.02,z+2.05*Math.sin(t)],.181);
      }
    }
    box(m.steel,side*3.09,top+3.9,1.11,.335,.25,20.1);
    for (const t of [-18,17]) {
      disc(m.steel,[side*16.3,top,t<0?-10:t],.096,roof-top-.31,8);
      disc(m.cherry,[side*16.3,roof-.319,t<0?-10:t],.154,.319,8);
    }
  }
  box(m.plant,0,top+4.33,-12.9,4.91,2.02,3.18);
  box(m.snow,0,top+5.378,-12.9,5.04,.134,3.36);
  box(m.frame,0,top+4.33,-11.29,1.27,1.848,.061);
}
