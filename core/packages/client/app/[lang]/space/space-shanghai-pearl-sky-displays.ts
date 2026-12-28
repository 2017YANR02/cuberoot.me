import type { Face, Point } from './space-shanghai-block';
import { shift, side, TAU, type Finish, type Sky } from './space-shanghai-pearl-sky-kit';

// Small face-local reliefs. The screen motifs are original geometry, not
// photographs, live interfaces, or replicas of the exhibition's animations.
export function displays(k: Sky) {
  const { batch, quad, m } = k;
  const circle = (f: Face, r: number, angle: number, d: number) =>
    f(r * Math.cos(angle), r * Math.sin(angle), d);
  function rim(f: Face, mat: Finish, r: number, w: number, d: number,
    n = 24, start = 0, end = TAU, ratio = 1) {
    const pos = (rad: number, a: number) => f(rad*Math.cos(a), rad*Math.sin(a)*ratio, d);
    for (let i = 0; i < n; i++) {
      const a = start+(end-start)*i/n, b = start+(end-start)*(i+1)/n;
      quad(mat,pos(r-w,a),pos(r,a),pos(r,b),pos(r-w,b));
    }
  }
  function disk(f: Face, mat: Finish, r: number, d: number, n = 20) {
    for (let i = 0; i < n; i++) batch(mat).triangle(f(0,0,d),
      circle(f,r,i*TAU/n,d), circle(f,r,(i+1)*TAU/n,d));
  }
  function badge(f: Face, mat: Finish, w: number, h: number, d: number, cut: number,
    depth = 0, slope = 0) {
    const x = w/2, y = h/2;
    const profile: Point[] = [
      [-x+cut,-y],[x-cut,-y],[x,-y+cut],[x,y-cut],
      [x-cut,y],[-x+cut,y],[-x,y-cut],[-x,-y+cut],
    ];
    const p = (i: number, z: number) => {
      const [u,v] = profile[i%8];
      return f(u,v+slope*u,z);
    };
    for (let i = 0; i < 8; i++) {
      batch(mat).triangle(f(0,0,d), p(i,d), p(i+1,d));
      if (depth > 0) quad(mat, p(i,d-depth), p(i+1,d-depth), p(i+1,d), p(i,d));
    }
  }
  // A 12.6-inch screen sits within each round bezel. Shallow tabs
  // and partial progress arcs make the seven stations readable side-on.
  function station(f: Face, index: number) {
    for (let i = 0; i < 20; i++) {
      const a = i*TAU/20,b = (i+1)*TAU/20;
      quad(m.nickel,circle(f,.245,a,-.01),circle(f,.245,b,-.01),
        circle(f,.245,b,.118),circle(f,.245,a,.118));
    }
    disk(f,m.night,.245,.118);
    rim(f,m.ice,.233,.015,.121);
    rim(f,m.cyan,.197,.005,.122,20);
    badge(f,m.blue,.256,.192,.126,.014,.006);
    const accent = [m.ice,m.mint,m.pink,m.cyan,m.gold,m.ice,m.mint][index];
    rim(f,accent,.074,.008,.129,14,.19,5.6);
    disk(shift(f,0,.018), m.screen,.018,.132,8);
    badge(shift(f,0,-.024),accent,.064,.034,.132,.009);
    rim(f,m.screen,.144,.008,.133,8,-2.08,-1.07);
  }
  function startScreen(f: Face) {
    badge(f,m.nickel,2.096,1.376,.085,.069,.121);
    badge(f,m.ice,2.045,1.329,.09,.05);
    badge(f,m.night,2,1.28,.095,.046);
    const orbit = shift(f,-.468,.007,.096);
    disk(orbit,m.blue,.356,.003,32);
    rim(orbit,m.teal,.332,.05,.006,21,.72,4.7);
    rim(orbit,m.cyan,.365,.016,.009,36);
    rim(orbit,m.ice,.418,.004,.011,32,-1.15,4.25);
    rim(orbit,m.screen,.472,.006,.013,20,.7,2.2);
    rim(orbit,m.ice,.477,.012,.018,32,0,TAU,.335);
    disk(shift(orbit,.407,.081),m.gold,.031,.023,10);
    for (let i = 0; i < 13; i++) {
      const a = i*TAU/13;
      disk(shift(orbit,.492*Math.cos(a),.492*Math.sin(a)),m.ice,.008,.024,6);
    }
    k.label(f,'2072',[.453,.134,.108],.745,.231,m.screen);
    k.label(f,'351 m',[.456,-.094,.11],.578,.124,m.ice);
    for (const s of side) badge(shift(f,.458,s*.44),m.teal,.769,.023,.113,.009);
  }
  function cell(f: Face, mat: Finish, index: number) {
    const n = 12 + (index%4)*2;
    const wobble = (i: number) => .231+.042*Math.sin((index%4+3)*TAU*i/n+.5*index);
    for (let i = 0; i < n; i++) {
      const a = i*TAU/n, b = (i+1)*TAU/n;
      const r = wobble(i), s = wobble(i+1);
      batch(mat).triangle(f(0,0,.015),circle(f,r,a,.015),circle(f,s,b,.015));
      quad(m.screen, circle(f,r-.009,a,.016),circle(f,r,a,.016),
        circle(f,s,b,.016),circle(f,s-.009,b,.016));
      const r2 = .309+.028*Math.sin(i*3.22);
      const p = shift(f,r2*Math.cos(a),r2*Math.sin(a));
      disk(p,i%2 ? m.ice : mat, .009+i%3*.004,.018,5);
      batch(mat).triangle(circle(f,r-.008,a-.02,.016),circle(f,r2-.011,a,.016),circle(f,r-.008,a+.02,.016));
    }
    disk(f,m.night,.136,.02,20);
    rim(f,m.screen,.119,.008,.022,20);
    for (let i = 0; i < 5; i++) {
      const a = TAU*i/5+index;
      disk(shift(f,.069*Math.cos(a),.069*Math.sin(a)), mat, .021,.024,7);
    }
    disk(f,m.screen,.022,.024,10);
  }
  return { badge, rim, disk, station, startScreen, cell };
}
