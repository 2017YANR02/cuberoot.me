import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { heading, level, office, pair, pitch, quarter, type Frame, type Plaza } from './space-shanghai-world-plaza-kit';

// The 3 x 3 light groups turn into short angled returns, then a deep
// shadow joint and a continuous bay of dark glass on the next axis.
const section: Plan = [
  [-8.45,22.68],[8.45,22.68],[11.94,19.19],[11.54,18.79],[11.86,18.47],
  [12.64,19.25],[19.25,12.64],[18.47,11.86],[18.79,11.54],[19.19,11.94],
];
const octants = [0,1,2,3];
const stages = [
  { first:6, end:29, scale:1 },
  { first:29, end:35, scale:.888 },
  { first:35, end:39, scale:.776 },
] as const;
const ledge = 158.6;

function ring(scale: number): Plan {
  const result: Plan = [];
  for (let [i,[x,z]] of section.entries()) {
    x*=scale; z*=scale;
    for (const side of octants) {
      result[side*section.length+i] = [x,z];
      [x,z]=[z,-x];
    }
  }
  return result;
}

function skin(k: Plaza, frame: Frame, stage: typeof stages[number], index: number) {
  const { m } = k;
  const { scale,first,end } = stage;
  const lo=level(first), hi=level(end);
  const occupied = lo<=office && hi>office;
  const face = stage === stages[2] ? m.spine : m.band;
  const pts: Plan = [...section,[22.68,8.45]];
  for (let j=0; j<pts.length-1; j++) {
    const [x,z]=pts[j], [u,v]=pts[j+1], w=Math.hypot(u-x,v-z)*scale;
    const { box,pane,quad }=frame.sub((x+u)*scale*.5,(z+v)*scale*.5,Math.atan2(v-z,u-x));
    const broad=j===0, centre=j===5;
    const returns=j===1 || j===9;
    if (!broad && !centre && !returns) {
      pane(m.dark,-w/2,w/2,lo,hi,0);
      if (occupied) pane(m.ink,w/2,-w/2,office,office+pitch,-.014);
      continue;
    }
    const tint=centre?m.glass:m.smoke;
    const cells=broad?12:centre?6:3;
    // The exposed face is coated. On the occupied storey the actual
    // inward-facing clear pane sits 6 cm behind this one-sided sheet.
    pane(tint,-w/2,w/2,lo,hi,0,cells,end-first,43*index+3*j,first+4);
    if (occupied) {
      pane(m.clear,-w/2,w/2,office,office+pitch,-.064);
      box(m.cream,0,office+.329,-.106,w,.656,.165);
      box(m.metal,0,office+.67,-.118,w,.042,.211);
      for (let n=1;n<cells;n++) {
        if (broad && (n===2 || n===5 || n===8 || n===11)) continue;
        box(m.dark,w*(n/cells-.5),office+1.765,-.087,.065,2.2,.101);
      }
    }
    if (broad) {
      // Four granite blades extend through the striped apron, with a
      // chamfered metallic edge on their outside arrises.
      for (const n of [-1.5,-.5,.5,1.5]) {
        const at=w*n/4;
        box(m.spine,at,(lo+hi)*.5,.18,.876*scale,hi-lo+.06,.493);
        box(m.pier,at+.32*scale,(lo+hi)*.5,.443,.105,hi-lo+.036,.064);
        box(m.band,at-.385*scale,(lo+hi)*.5,.414,.064,hi-lo-.038,.083);
        if (occupied) box(m.cream,at,office+1.848,-.16,.79*scale,3.665,.326);
        box(m.trim,at,lo+.255,.478,.59*scale,.144,.083);
      }
    }
    for (const side of pair) {
      const x=side*(w/2-.04);
      box(m.dark,x,(hi+lo)/2,.035,.095,hi-lo,.136);
      if (centre) {
        box(m.metal,x,(hi+lo)/2,.127,.053,hi-lo,.079);
        box(m.red,x,lo+.61,.178,.182,.165,.167);
      }
    }
    for (let floor=first;floor<end;floor++) {
      const y=level(floor);
      if (!centre) {
        // The back and the two end caps are inside the curtain. Keep
        // both horizontal reveals and a thin under-lip of white light.
        const a=w/2, b=y-.382, t=y+.415;
        pane(face,-a,a,b,t,.145);
        quad(face,[-a,t,.145],[a,t,.145],[a,t,-.018],[-a,t,-.018]);
        quad(m.dark,[a,b,.145],[-a,b,.145],[-a,b,-.018],[a,b,-.018]);
        pane(m.metal,-a,a,t,t+.072,.139);
        pane(m.dark,-a,a,b,b+.113,.159);
        pane(m.white,-a+.036,a-.036,t-.123,t+.018,.168);
      } else {
        pane(m.dark,-w/2,w/2,y-.077,y+.121,.106);
        const lit=floor===first || (floor-first)%5===0;
        pane(lit?m.white:m.metal,-w/2+.088,w/2-.088,y+.091,y+(lit?.209:.141),.142);
      }
    }
  }
}

function top(k: Plaza, frame: Frame) {
  const { m }=k;
  const cap=ring(stages[2].scale), start=level(39);
  frame.slab(m.roof,cap,start,ledge-.26);
  frame.slab(m.band,cap,ledge-.287,ledge);
  for (const n of octants) {
    const side=frame.sub(0,0,n*quarter);
    const { box }=side;
    const z=22.68*stages[2].scale;
    box(m.pier,0,start+.411,z+.105,13.14,.873,.433);
    box(m.band,0,ledge-.818,z+.107,13.15,1.14,.44);
    for (let i=-3;i<=3;i++) {
      box(m.spine,i*2.074,155.073,z+.064,.31,5.63,.443);
      box(m.trim,i*2.074,155.073,z+.293,.069,5.5,.053);
    }
    const corner=side.sub(0,0,-quarter*.5);
    corner.box(m.crown,0,155.231,17.527,7.195,7.567,.206);
    for (let i=-3;i<=3;i++)
      corner.box(m.dark,i*1.184,155.28,17.684,.129,7.544,.147);
    for (let i=0;i<=4;i++)
      corner.box(m.white,0,start+.626+1.69*i,17.766,7.12,.095,.091);
    for (const s of pair) {
      corner.box(m.metal,s*3.715,154.892,17.319,.214,7.369,1.413);
      side.box(m.dark,s*10.8,159.12,9.7,1.48,1.246,3.02);
      for (const zz of [8.89,10.41]) side.drum(m.metal,s*10.8,159.81,zz,.631,.183,.57);
    }
    box(m.trim,0,ledge-.18,z+.308,13.09,.138,.074);
    // Three tapered, square-lantern stages separated by real horizontal
    // catwalks. The inclines have independent mullions and ridge channels.
    for (const [a,b,bottom,high,cols] of [
      [10.346,8.017,158.84,164.13,12],
      [7.481,5.372,164.32,168.82,9],
      [4.861,2.281,169.08,172.12,6],
    ]) {
      side.quad(m.crown,[a,bottom,a],[b,high,b],[-b,high,b],[-a,bottom,a]);
      for (let i=0;i<cols;i++) {
        const t=2*i/cols-1;
        side.bar(i?m.metal:m.white,[a*t,bottom,a+.026],[b*t,high,b+.026],i?.093:.149);
      }
      for (const t of [0,.34,.67,.995]) {
        const r=a+(b-a)*t, y=bottom+t*(high-bottom);
        box(t>.9?m.white:m.metal,0,y,r+.025,2*r+.139,.104,.115);
      }
    }
  }
  for (const [w,y] of [[21.12,158.72],[16.57,164.22],[11.03,168.94],[5.09,172.261]])
    frame.box(m.metal,0,y,0,w,.299,w);
  // The photographed spire rises from a stack of maintenance rings.
  const { drum,bar }=frame;
  for (const [a,b,r,t] of [[172.4,173.58,2.024,1.449],[173.58,177.68,.791,.5],
    [177.68,189.1,.403,.23],[189.1,199.974,.211,.105]]) {
    drum(m.metal,0,(a+b)/2,0,r,b-a,t);
  }
  for (const [y,r] of [[173.58,1.64],[175.017,1.471],[176.554,1.253],[178.02,.976]]) {
    drum(m.dark,0,y,0,r,.175);
    drum(m.white,0,y+.136,0,r+.009,.102);
  }
  for (let i=0;i<8;i++) {
    const a=quarter*i/2;
    const foot:Vec3=[Math.cos(a)*1.645,173.6,Math.sin(a)*1.645];
    bar(m.metal,foot,[foot[0]*.563,178.18,foot[2]*.563],.101);
  }
  drum(m.red,0,199.994,0,.132,.232,.107,8);
  drum(m.red,0,189.13,0,.332,.255,.32,8);
}

export function tower(k: Plaza) {
  const frame=k.at(0,0,heading);
  for (const stage of stages) {
    const perimeter=ring(stage.scale);
    for (const n of octants) skin(k,frame.sub(0,0,-n*quarter),stage,n);
    frame.slab(k.m.dark,perimeter,level(stage.end)-.295,level(stage.end)-.003);
    if (stage.first>6) {
      frame.slab(k.m.stone,perimeter,level(stage.first)-.037,level(stage.first)+.131);
    }
  }
  const plan=ring(stages[1].scale);
  frame.slab(k.m.carpet,plan,office-.292,office);
  frame.slab(k.m.cream,plan,office+2.8,office+pitch-.316);
  top(k,frame);
}
