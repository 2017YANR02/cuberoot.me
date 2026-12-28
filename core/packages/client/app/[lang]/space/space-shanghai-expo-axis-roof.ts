import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canopyFinish } from './space-bund-esplanade-lights-finish';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';
import { eave, high, hubs, ridge } from './space-shanghai-expo-axis-cables';
import { around, axisKit, drum, grade, join, lift, lower, mix, promenade, rect, rim } from './space-shanghai-expo-axis-kit';
import { perimeter, profile, sunValleys, valleys, type Valley } from './space-shanghai-expo-axis-sun';

// See the engineering team's description of the six lattice shells,
// zig-zag ridge cable, 31 outside masts and 19 interior low points.
// https://www.knippershelbig.com/en/projects/expo-achse-weltausstellung-2010/
// https://www.taiyokogyo.com.cn/index.php/2024/05/14/shanghai-expo-boulevard/
function roofKit(lots:Lot, material:MaterialFactory) {
  const kit=axisKit('Expo Axis sun valleys',lots,material);
  const {batch,finish}=kit;
  return {
    ...kit,
    steel:batch(finish('Powder coated lattice',0xd8dddf,.46,.31,.184)),
    blade:batch(finish('Recessed steel webs',0x73848f,.56,.37,.068)),
    sky:batch(finish('Ice blue LED channels',0x80bbef,.35,.31,1.69)),
    violet:batch(finish('Iris LED channels',0x928fd9,.34,.34,1.46)),
    glass:batch(architecturalGlass(finish('Triangular inner glazing',0x91b2bf,.21,.17,.008))),
    cloth:batch(canopyFinish(finish('Tensioned PTFE',0xe5e2d6,.016,.75,.03),'sail')),
    petal:batch(canopyFinish(finish('Double skin petals',0xcfc7b5,.018,.79,.014),'sail')),
    silk:batch(finish('Translucent bell',0xe0dad2,.084,.57,.39)),
    mast:batch(finish('Tapered masts',0xc8cacc,.362,.41,.167)),
    lead:batch(finish('Socket plates',0x464b53,.48,.49,.067)),
    wire:batch(finish('Galvanised stays',0x8b929b,.67,.35,.14)),
    warm:batch(finish('Cove light',0xffdb99,.16,.36,1.55)),
    stone:batch(finish('Anchor blocks',0x999794,.013,.85,.061)),
  };
}

type Roof = ReturnType<typeof roofKit>;

function outside(m:Roof) {
  for (const p of high) {
    const [x,y,z]=p, sign=Math.sign(x);
    const shoe:Vec3=[sign*42.46,grade+.42,z];
    rect(m.stone,shoe[0],grade-.06,z,1.96,1.04,1.96,'top');
    // Each spindle consists of three round tubes tied at the shoes.
    for (const offset of [0,2.0943951024,4.1887902048]) {
      const ring=(k:number, r:number, d:number) => {
        const [u,h,v]=mix(shoe,p,k);
        return around(5,a=>[u+r*Math.cos(a)+d*Math.cos(offset),h,v+r*Math.sin(a)+d*Math.sin(offset)]);
      };
      const middle=ring(.49,.158,.383);
      join(m.mast,ring(0,.103,.13),middle);
      join(m.mast,middle,ring(1,.082,.1));
    }
    m.lead.strut(shoe,mix(shoe,p,.038),.78,8);
    drum(m.lead,x,z,[[y-.24,.255],[y+.28,.22]],8,true);
    for (const d of [-1,1]) {
      const anchor: Vec3=[sign*(d>0?60.8:58.85),grade+.34,z+d*5.67];
      rect(m.stone,anchor[0],grade-.17,anchor[2],2.51,1.041,1.51,'top');
      m.wire.strut(p,anchor,.133,4);
      m.lead.strut(anchor,mix(anchor,p,.065),.243,6);
      m.steel.strut(mix(anchor,p,.067),mix(anchor,p,.132),.207,6);
    }
  }
}

// A gathered fabric bell and separate annular stiffeners support each
// pendent. The central stay continues above the cloth to the ridge guys.
function pendant(m: Roof, centre: Vec3, vertices: Vec3[]) {
  const [x,y,z]=centre;
  const d=promenade;
  drum(m.lead,x,z,[[d,.92],[d+.32,.92],[d+.51,.72]],12,true);
  drum(m.silk,x,z,[[d+.49,.64],[d+2.23,1.08],[y-1.15,1.89],[y,2.56]],18);
  drum(m.mast,x,z,[[d+2.53,1.23],[d+2.78,1.78],[d+2.93,1.74]],16,true);
  drum(m.warm,x,z,[[d+2.51,1.34],[d+2.635,1.48]],16);
  drum(m.lead,x,z,[[y-.37,2.19],[y-.25,2.65],[y+.055,2.66]],18);
  drum(m.steel,x,z,[[y-.23,2.77],[y-.048,2.77]],18);
  drum(m.warm,x,z,[[y-.305,2.624],[y-.23,2.70]],18);
  for (const a of around(8,t=>[Math.cos(t),0,Math.sin(t)])) {
    m.wire.strut([x+.79*a[0],d+.21,z+.79*a[2]],[x+2.57*a[0],y-.12,z+2.57*a[2]],.082);
  }
  const top: Vec3=[x,Math.max(...vertices.map(p=>p[1]))+.22,z];
  m.mast.strut([x,d+.41,z],top,.287,7);
  drum(m.lead,x,z,[[y-.05,2.59],[y+.08,2.48]],18,true);
  for (const p of vertices) {
    m.wire.strut(top,p,.078,3);
    const u=2.52/Math.hypot(p[0]-x,p[2]-z);
    m.wire.strut(top,[x+(p[0]-x)*u,y-.08,z+(p[2]-z)*u],.058,3);
  }
}

function panel(m: Roof, outer: Vec3[], collar: Vec3[]) {
  const rows=[0,.032,.108,.25,.45,.72,1];
  const levels=rows.map((q,j)=>outer.map((p,i):Vec3=>{
    const t=j===3 ? .126+.125*Math.abs(Math.sin(i*Math.PI/3)):q;
    const v=mix(collar[i],p,t);
    const h=p[1]-collar[i][1];
    // A steep tangent over the throat, flattening towards a ridge.
    v[1]+=h*.512*(Math.sqrt(t)-t);
    return v;
  }));
  for (let j=1;j<levels.length;j++) {
    const bottom=levels[j-1], top=levels[j];
    for (let i=1;i<top.length;i++) {
      const petal = j<=3;
      const f=petal?m.petal:m.cloth;
      f.quad(bottom[i-1],top[i-1],top[i],bottom[i],
        (i-1)/(top.length-1),rows[j-1],i/(top.length-1),rows[j]);
    }
  }
  const corner=levels.map(path=>path[0]);
  m.wire.chain(corner,.069,3);
}

// The cloth terminates against the flared glass at several heights,
// leaving a clear eye of sky in each downlight well. Windward and leeward
// edges end at the mast pairs rather than closing across the last bay.
function cuff(m:Roof, v:Valley, edge:Vec3[], closed=false) {
  const points: Vec3[]=edge.map(p=>{
    const t=1-Math.sqrt(1-Math.min(.92,(p[1]-lower-2.43)/(rim-lower)));
    const s=profile(v,t), a=Math.atan2((p[2]-s.z)/s.rz,(p[0]-s.x)/s.rx);
    return perimeter(v,t,a);
  });
  m.wire.chain(points,.181,4);
  const rows=[0,.14,.41,.73,1];
  let before=points;
  for (let j=1;j<rows.length;j++) {
    const t=rows[j];
    const next=edge.map((p,i)=>lift(mix(points[i],p,t),-4*t*(1-t)*1.87));
    for (let i=1;i<edge.length;i++) {
      m.cloth.quad(before[i-1],next[i-1],next[i],before[i],
        (i-1)/(edge.length-1),rows[j-1],i/(edge.length-1),rows[j]);
    }
    if (!closed) for (const end of [0,edge.length-1]) m.wire.strut(before[end],next[end],.128,4);
    before=next;
  }
}

function run(...parts: Vec3[][]) {
  return parts.flatMap((p,i)=>i?p.slice(1):p);
}

function membrane(m:Roof) {
  const cords=new Set<number>();
  const edge = (i:number) => {
    const path=ridge(i);
    if (!cords.has(i)) {
      m.wire.chain(path,.127,3);
      cords.add(i);
    }
    return path;
  };
  const side = (i:number) => {
    const path=eave(i);
    m.wire.chain(path,.152,3);
    return path;
  };
  for (const [i,x,z] of hubs) {
    const y=promenade+8.03+(i%4===1? .72:0);
    const centre: Vec3=[x,y,z];
    const spans = [edge(i),edge(i+1),side(i).reverse()];
    if (i%2) { spans.reverse(); for (const s of spans) s.reverse(); }
    pendant(m,centre,spans.map(path=>path[0]));
    for (const span of spans) {
      const angle=(p:Vec3)=>Math.atan2(p[2]-z,p[0]-x);
      const a=angle(span[0]), b=angle(span[span.length-1]);
      const sweep=b>a?b-a:b-a+Math.PI*2;
      const collar=span.map((_,j): Vec3 => {
        const t=a+sweep*j/(span.length-1);
        return [x+2.565*Math.cos(t),y,z+2.565*Math.sin(t)];
      });
      panel(m,span,collar);
    }
  }
  cuff(m,valleys[0],run(side(0),edge(2),side(1).reverse()));
  cuff(m,valleys[1],run(edge(5),edge(6)));
  cuff(m,valleys[2],run(edge(8),edge(9)));
  cuff(m,valleys[3],run(edge(12),side(13),edge(15),side(14).reverse(),side(12).reverse()),true);
  cuff(m,valleys[4],run(edge(20),edge(21)));
  cuff(m,valleys[5],run(side(28).reverse(),edge(27).reverse(),side(27)));
}

export function expoRoofSystem(lots: Lot, material: MaterialFactory) {
  const m=roofKit(lots,material);
  sunValleys(m);
  outside(m);
  membrane(m);
  for (const sheet of [m.cloth,m.petal,m.silk]) sheet.flush(g=>{ toCreasedNormals(g,.5); });
  return m.group();
}
