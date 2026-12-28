import type { Vec3 } from './space-state';
import { depth, half, quarter, both, type Alipay, type Draft, type Paint } from './space-shanghai-pudong-alipay-kit';
import { ficus } from './space-shanghai-pudong-alipay-fittings';

// The public Alipay Lab occupies about 453 m², with a separate glazed
// corner and a second opening to the atrium. The exhibit positions are
// estimated from the 2026 photographs.
const left = 2.18, right = 28.72, rear = -4.165;

function labDoor(k: Alipay) {
  const { axes:f, m } = k;
  const front = f.sub(10.095,-depth,Math.PI);
  const centre = (left+right)/2;
  f.box(m.metal,centre,5.024,-23.016,26.912,.223,3.289);
  f.box(m.sill,centre,5.098,-24.664,26.914,.172,.112);
  for (const x of [5.212,15.483,25.754]) f.box(m.opal,x,4.903,-23.01,.063,.034,3.103);
  f.box(m.opal,centre,4.903,-24.018,26.416,.036,.053);
  front.box(m.metal,0,3.423,0,4.185,.14,.226);
  front.box(m.sea,0,3.764,.053,4.197,.521,.193);
  front.box(m.sill,0,4.368,.067,4.189,.704,.113);
  front.label(m.opal,'Alipay Lab',.116,4.383,.129,2.479,.415,.027);
  front.relief(m.opal,[[-1.748,4.606],[-1.489,4.606],[-1.489,4.431],[-1.304,4.431],[-1.304,4.156],[-1.748,4.156]],.127,.033);
  for (let j=-6;j<=6;j++) front.box(j%3===0?m.cyan:m.violet,.304*j,3.764+.087*Math.sin(j*1.002),.151,.267,.061,.014);
  for (const s of both) {
    const [l,r] = s>0 ? [1.363,2.06] : [-2.06,-1.363];
    front.panel(m.clear,l,r,.025,3.367,0);
    front.box(m.metal,1.349*s,1.692,.033,.061,3.346,.086);
    front.box(m.ink,1.487*s,1.171,.107,.036,.508,.053);
  }
  front.box(m.sill,0,.013,0,4.189,.029,.167);
  front.box(m.carpet,0,.015,-.861,2.657,.023,1.447);

  // Overlapping, scattered light bars on glass keep the arc of the
  // central shell discernible through the display when seen from outside.
  const glass = f.sub(18.719,-depth+.163,Math.PI);
  glass.panel(m.azure,-4.978,4.978,.082,4.89,0);
  for (let i=0;i<29;i++) {
    const x = (i-14)*.347;
    const v = 1.678+.351*Math.cos(i*.31)+.12*Math.cos(.806*i);
    glass.panel(i%4===2?m.jade:m.cyan,x-.053,x+.053,v,4.799,.021);
    glass.panel(m.jade,x-.077,x+.077,.202,v-.12,.025);
    if(i%3===0) glass.panel(m.opal,x-.137,x+.137,v+.533,v+.602,.027);
  }
  // A luminous rail turns the corner behind the glazing.
  for (const [a,b] of [[f.sub(20.403,-20.81,Math.PI),15.79],[f.sub(28.298,-13.268,-quarter),15.083]] as const) {
    a.box(m.white,0,.291,0,b,.561,.727);
    a.box(m.violet,0,.62,0,b,.133,.759);
    a.box(m.white,0,.733,0,b,.101,.796);
  }
}

function capsule(k: Alipay, f: Draft) {
  const { m } = k;
  f.drum(m.sill,0,.111,0,2.91,.206,2.881,20);
  f.drum(m.violet,0,.255,0,2.908,.087,2.894,20);
  f.drum(m.white,0,.383,0,2.826,.171,2.713,20);
  // Broad radius and a compressed vertical section leave clearance
  // beneath the luminous fins. Rings follow the curvature of the shell.
  const point = (a: number, v: number, d: number): Vec3 => {
    const b = Math.sin(.24+a)*.28 + .065*Math.cos(a*2) + v;
    return [(3.713+d)*Math.cos(b)*Math.cos(a),2.257+(2.166+d)*Math.sin(b),(3.567+d)*Math.cos(b)*Math.sin(a)];
  };
  f.oval(m.white,0,2.257,0,3.713,2.166,3.567,28);
  function band(v: number, h: number, paint: Paint, r: number) {
    for(let i=0; i<48; i++) {
      const a = i*Math.PI/24, b = (i+1)*Math.PI/24;
      f.quad(paint,point(a,v-h,r),point(a,v+h,r),point(b,v+h,r),point(b,v-h,r));
    }
  }
  for(const v of [-.28,.217]) {
    band(v,.061,m.violet,.032);
    band(v+.082,.017,m.opal,.041);
    band(v-.084,.017,m.blade,.035);
  }
  band(.664,.011,m.edge,.024);
  // Suspended green spheres at different heights, threaded back to the
  // real strip ceiling. Leave the entrance and sight line to the screen.
  for (let j=0;j<11;j++) {
    const a = j*.541+.24, x = 4.28*Math.cos(a), z = 4.043*Math.sin(a);
    const y = 3.63+.33*Math.sin(j*3.765), r = .141+.034*(j%4);
    f.bar(m.metal,[x,y+r*.76,z],[x,4.936,z],.009);
    f.oval(m.moss,x,y,z,r,r*.96,r,8);
  }
}

function forest(k: Alipay, f: Draft) {
  const { m } = k;
  const { box, panel } = f;
  box(m.sill,0,2.281,0,5.442,4.461,.193);
  panel(m.cyan,-2.651,2.651,.116,4.443,.106);
  // A graphic panorama made from coloured strips, with no image texture.
  // The horizontal screen returns across the floor as in the lecture setup.
  for(let i=0; i<27; i++) {
    const x = -2.659+i*.197, h=1.959+.62*Math.sin(i*.259+.93)+.144*Math.sin(i*.83);
    const v = .838+.32*Math.sin(i*.151)+.262*Math.cos(i*.46);
    panel(m.jade,x,x+.195,.087,h,.117);
    panel(m.sea,x,x+.195,.081,v,.131);
    if(i>1 && i%3!==0) {
      const top = v+.157+.07*(i%4);
      f.quad(m.sea,[x+.198,v,.132],[x+.121,top,.132],[x+.08,top,.132],[x,v,.132]);
    }
  }
  f.oval(m.opal,1.43,3.401,.124,.388,.398,.043,12);
  box(m.jade,0,.019,1.874,5.333,.032,3.645);
  for (const s of both) box(m.edge,2.564*s,.036,1.921,.124,.011,3.566);
  box(m.opal,0,.04,3.611,5.033,.013,.062);

  for (let row=0;row<5;row++) for(let i=0;i<5;i++) {
    const x = -4.211-i*.468, h= .627+.768*row;
    box(m.white,x,h,.041,.402,.692,.174);
    box(m.violet,x,h+.283,.141,.319,.052,.026);
  }
  // Freestanding low touch displays frame the gallery. Tilt both faces
  // towards a standing visitor, keeping their floor contact visible.
  for(const s of both) {
    const q = f.sub(3.429*s,2.257,-s*.201);
    q.box(m.white,0,.519,0,.619,1.027,.432);
    q.box(m.metal,0,.081,.035,.654,.161,.598);
    q.quad(m.ink,[-.376,.961,.26],[.376,.961,.26],[.376,1.289,-.212],[-.376,1.289,-.212]);
    q.quad(m.cyan,[-.318,1.002,.224],[.318,1.002,.224],[.318,1.265,-.15],[-.318,1.265,-.15]);
    q.box(m.opal,0,.837,.228,.422,.054,.019);
  }
}

function garden(k: Alipay, f: Draft) {
  const { m } = k;
  f.box(m.fern,0,2.666,.091,8.219,3.932,.235);
  f.box(m.white,0,.322,.397,8.442,.606,.824);
  f.box(m.jade,0,.424,.821,8.326,.041,.043);
  for(let i=-4;i<=4;i++) {
    ficus(k,f.sub(.903*i,.458),.623,.667+.184*Math.sin(3.92*i),false);
    const x = i*.894, h = 2.263+.709*Math.cos(5.186*i);
    f.oval(m.moss,x,h,.211,.263,.263,.137,8);
    f.oval(m.opal,x-.09,h+.101,.332,.054,.069,.026,6);
  }
}

export function exhibition(k: Alipay) {
  const { axes:f,m } = k;
  labDoor(k);
  f.box(m.white,left,2.525,-12.711,.212,5.083,17.113);
  f.box(m.white,4.441,2.527,rear,4.532,5.076,.245);
  f.box(m.white,18.846,2.524,rear,19.715,5.076,.245);
  f.box(m.white,7.848,4.134,rear,2.322,1.892,.243);
  f.box(m.sea,7.846,3.663,rear+.147,2.448,.602,.099);
  f.label(m.opal,'Alipay Lab',7.853,3.658,rear+.196,1.87,.303,.016);
  for (const x of [6.702,8.984]) f.box(m.metal,x,1.593,rear,.069,3.196,.25);
  f.box(m.white,15.493,4.999,-12.806,26.651,.202,17.221);
  for(let i=0;i<28;i++) {
    const x = 2.702+.951*i;
    f.box(m.white,x,4.814,-12.773,.164,.217,16.962);
    f.box(m.opal,x,4.701,-12.773,.114,.034,16.936);
  }
  for(let i=0;i<58;i++) f.box(m.metal,9.178+i*.339,2.49,rear-.136,.019,4.873,.036);
  capsule(k,f.sub(22.926,-13.434));
  forest(k,f.sub(13.721,rear-.272,Math.PI));
  garden(k,f.sub(left+.108,-12.91,-quarter));
  // Guard the two return ends of the plant wall with white reveals.
  for (const z of [-17.139,-8.695]) f.box(m.white,2.561,2.461,z,.569,4.89,.129);
  for (const x of [6.461,7.57,8.681]) {
    f.drum(m.white,x,.119,-11.806,.367,.242,.371,10);
    f.drum(m.felt,x,.322,-11.806,.378,.169,.376,10);
  }
  f.box(m.metal,half-.277,.658,-13.321,.079,.112,14.781);
}
