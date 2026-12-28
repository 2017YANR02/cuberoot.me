import { belly, entryFlight, firstFlight, hall, landing, lastFlight, loft, pair, park, salons, type Terminal } from './space-shanghai-bund-terminal-kit';
import type { Vec3 } from './space-state';

// Both escalators are stationary and use real walkable treads. Keep each
// nosing in the tread plane, so neither the shoe nor the shadow map has to
// resolve a row of thin overlapping boxes.
function steps(k: Terminal, start: Vec3, end: Vec3, half: number, count: number, escalator: boolean) {
  const { m, batch, rail, rod } = k;
  const [x,y,z] = start, dx = end[0]-x, rise = end[1]-y;
  const dir = Math.sign(dx), width = dir*half;
  const face = (u: number, v: number, d: number): Vec3 => [x+u*dx,y+v*rise,z+d];
  for (let i=0; i<count; i++) {
    const a = i/count, b = (i+1)/count, s = a+.113/count, lip = b-.017/rise;
    batch(escalator ? m.gasket : m.walnut).quad(
      face(a,a,-width),face(a,a,width),face(a,lip,width),face(a,lip,-width),0,0,2*half,rise/count-.017);
    batch(escalator ? m.silver : m.gold).quad(
      face(a,lip,-width),face(a,lip,width),face(a,b,width),face(a,b,-width));
    batch(m.gold).quad(face(a,b,-width),face(a,b,width),face(s,b,width),face(s,b,-width));
    batch(escalator ? m.steel : m.wood).quad(
      face(s,b,-width),face(s,b,width),face(b,b,width),face(b,b,-width),0,0,2*half,Math.abs(dx)/count);
  }
  const depth = escalator ? .54 : .294;
  const on = (t: number, d: number, h: number): Vec3 => [x+t*dx,Math.max(.012,y+t*rise+h),z+d];
  batch(m.steel).quad(on(0,width,-depth),on(0,-width,-depth),on(1,-width,-depth),on(1,width,-depth));
  for (const side of pair) {
    const d = side*width;
    const a = on(0,d,-depth), b = on(1,d,-depth), c = on(1,d,.17), e = on(0,d,.17);
    if (side>0) batch(m.steel).quad(a,b,c,e);
    else batch(m.steel).quad(e,c,b,a);
    rod(on(0,d,.151),on(1,d,.151),.09,m.silver);
    rail(on(0,d,.113),on(1,d,.113),escalator ? m.dark : m.walnut,1.016,escalator ? 3.17 : 1.57);
    if (escalator) rod(on(0,d,.301),on(1,d,.301),.026,m.cool);
  }
}

function glassIncline(k: Terminal) {
  const { m, batch, rail, rod } = k;
  const { x, steps: n } = entryFlight;
  for (const s of pair)
    steps(k,[x,park,s*1.085],[landing,hall,s*1.085],1.001,n,true);
  for (const s of pair) {
    const z = s*2.337;
    rail([landing,hall,z],[-10.31,hall,z],m.silver);
  }
  rail([-10.306,hall,-2.337],[-10.306,hall,2.337]);
  // Glazing follows the incline and stops against the underside. The
  // landing itself is open to the panorama level above.
  const at = (i: number, side: number, top: boolean): Vec3 => {
    const u = .34-12.83*i/9;
    const y = top ? park+3.441+(belly-park-3.441)*i/9 : park+(x-u)*13/entryFlight.run-.48;
    return [u,y,side*2.261];
  };
  for (let i=0; i<=9; i++) {
    const a = at(i,-1,true), b = at(i,1,true);
    rod(a,b,.119,m.gasket);
    if (i<9) batch(m.glass).quad(a,b,at(i+1,1,true),at(i+1,-1,true));
    for (const s of pair) {
      const foot = at(i,s,false), top = at(i,s,true);
      rod(foot,top,.087,m.silver);
      if (i===9) continue;
      const next = at(i+1,s,true);
      batch(m.glass).quad(foot,top,next,at(i+1,s,false));
      rod(top,next,.103,m.gasket);
      rod(foot,at(i+1,s,false),.182,m.silver);
    }
  }
  for (const s of pair)
    rod(at(9,s,false),[landing,hall-.5,s*2.261],.173,m.silver);
}

function liftBank(k: Terminal) {
  const { g, m, rod, pane } = k;
  // Two lifts behind a braced glass screen. The pair of service volumes
  // ends below the sloping east roof instead of clipping the upper lights.
  for (const x of [14.52,18.74]) {
    g.box([3.9,belly-.42,3.27],[x,(belly+.14)/2,-6.63],m.under);
    for (const side of pair) {
      const u = x+side*1.895;
      rod([u,park,-4.61],[u,belly,-4.61],.203,m.steel);
      rod([u,park,-8.72],[u,belly,-8.72],.182,m.steel);
    }
    for (let j=0; j<4; j++) {
      const y = park+j*(belly-park)/4, top = y+(belly-park)/4;
      for (const side of pair)
        rod([x+side*1.861,y,-8.65],[x-side*1.861,top,-8.65],.208,m.steel);
      rod([x-2.106,y,-4.61],[x+2.106,y,-4.61],.117,m.silver);
      if (j<1) continue;
      pane([x-2.11,-4.56],[x+2.11,-4.56],y,top-y,m.glass);
    }
  }
  for (const level of [park,hall]) {
    const h = level===park ? 3.04 : salons-hall-.345;
    g.box([8.63,h,3.86],[16.63,level+h/2,-6.66],m.walnut);
    for (const x of [14.52,18.74]) {
      g.box([2.36,2.71,.247],[x,level+1.355,-4.65],m.gold);
      for (const s of pair)
        g.box([.997,2.489,.079],[x+s*.509,level+1.249,-4.494],m.dark);
      g.box([1.3,.051,.116],[x,level+2.62,-4.5],m.lamp);
      g.box([.14,.224,.059],[x+1.339,level+1.102,-4.692],m.silver);
    }
  }
  for (const x of [12.41,20.85])
    pane([x,-8.67],[x,-4.61],park+3.05,belly-park-3.05,m.glass);
}

export function terminalStairs(k: Terminal) {
  glassIncline(k);
  liftBank(k);
  for (const [flight, from, to] of [
    [firstFlight,hall,salons],[lastFlight,salons,loft],
  ] as const) {
    const { x, z, run, steps: n } = flight;
    steps(k,[x,from,z],[x+run,to,z],1.185,n,false);
    k.rail([x-.05,to,z-1.311],[x-.05,to,z+1.311],k.m.gold);
    for (const d of pair) k.rail([x-.05,to,z+d*1.311],[x+run-.018,to,z+d*1.311],k.m.gold);
  }
}
