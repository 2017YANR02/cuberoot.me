import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { facing, main, shift, side, west, type Sky, type Finish } from './space-shanghai-pearl-sky-kit';
import { displays } from './space-shanghai-pearl-sky-displays';
import { boarding } from './space-shanghai-pearl-sky-boarding';
import type { Vec3 } from './space-state';

// Arcplus architectural decoration institute, 2023, the 263 m pre-show and shuttle from the architect's account:
// https://www.thepaper.cn/newsDetail_forward_25581534
// Local plan: r is out towards the western core gap, t points south along
// the gallery. The display sequence is documented. Plan and offsets are fit
// to the clearances between the three cylinders in the existing model.
const westPlan = (r: number, t: number): Point => [
  r*Math.cos(west) + t*Math.sin(west), r*Math.sin(west) - t*Math.cos(west),
];
const corner = 10.5, gate = -.59, ceiling = 2.79;
const curve = (a: number, r: number, offset = 0) => westPlan(offset+r*Math.cos(a), r*Math.sin(a));
const height = (p: Point, y: number): Vec3 => [p[0],main+y,p[1]];
const station = (a: number, r: number, offset = 0) => shift(facing(west-a+Math.PI,curve(a,r,offset)),0,main);

// A metal outside face and a separately finished inner surface enclose
// the turn. The centre of the bend changes at the first padded cassette.
function aisle(k: Sky, bend: boolean) {
  const { m, quad, rod, plate } = k;
  const off = bend ? corner : 0;
  const low = 11.55-off, high = 14.45-off, n = bend ? 7 : 12;
  const pos = (a: number, r: number, h: number) => height(curve(a,r,off),h);
  const start = bend ? 0 : gate, end = bend ? Math.PI/2 : 0;
  const aAt = (i: number) => start+(end-start)*i/n;
  for (let i=0; i<n; i++) {
    const a = aAt(i), b = aAt(i+1);
    quad(m.night,pos(a,low,.009),pos(a,high,.009),pos(b,high,.009),pos(b,low,.009));
    quad(m.night,pos(a,low,ceiling),pos(b,low,ceiling),pos(b,high,ceiling),pos(a,high,ceiling));
    for (const s of side) {
      const r = s > 0 ? high : low;
      const face = (mat: Finish, d: number, y0: number, y1: number, reverse = false) => {
        const flip = (s < 0) !== reverse, p = flip ? b : a, q = flip ? a : b;
        quad(mat,pos(p,r+d,y0),pos(p,r+d,y1),pos(q,r+d,y1),pos(q,r+d,y0));
      };
      face(bend ? m.night : m.blue,0,0,ceiling);
      face(m.alloy,s*.092,0,3.29,true);
      face(m.nickel,s*.104,.012,.127,true);
      face(m.cyan,s*.105,2.45,2.479,true);
      face(m.nickel,s*.105,2.493,2.61,true);
      if (bend) {
        for (let j=1;j<=3;j++) {
          const y = ceiling*j/4;
          face(m.ice,-s*.024,y-.012,y+.012);
        }
      } else {
        face(m.ice,-s*.013,.067,.088);
        if (s === 1 && i >= 4) face(m.ice,-s*.021,1.126,1.143);
        if (s < 0) {
          const u = r+.069;
          for (const y of [.32,.67,.977]) rod(pos(a,u,y),pos(b,u,y),.052,m.nickel,6);
          if (i%2 === 0) rod(pos(a,u,0),pos(a,u,.98),.063,m.nickel,8);
        }
      }
      if (i%2===0) rod(pos(a,r+s*.106,.137),pos(a,r+s*.106,2.447),.027,m.nickel);
    }
    if (bend) {
      for (let j = 1; j <= 3; j++) {
        const r = low+(high-low)*j/4;
        quad(m.ice,pos(a,r-.014,ceiling-.025),pos(b,r-.014,ceiling-.025),
          pos(b,r+.014,ceiling-.025),pos(a,r+.014,ceiling-.025));
      }
      // The skins swell away from stitched edges and turn into the ceiling.
      // Keep each pad's seams below the adjacent light strip.
      const pad = (s: number, j: number) => {
        const p = (u: number, v: number) => {
          const t = a+(b-a)*(.018+.964*u);
          const q = (j+.033+.934*v)/4;
          const depth = .014+.077*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
          const r = s ? (s===1 ? high : low)-s*depth : low+(high-low)*q;
          return pos(t,r,s ? q*ceiling : ceiling-depth);
        };
        for (let u=0;u<4;u++) for (let v=0;v<4;v++) {
          const v0 = s===1 ? v/4 : (v+1)/4, v1 = s===1 ? (v+1)/4 : v/4;
          quad(s ? m.teal : m.blue, p(u/4,v0),p(u/4,v1),p((u+1)/4,v1),p((u+1)/4,v0));
        }
      };
      for (let j=0; j<4; j++) for (const s of [-1,0,1]) pad(s,j);
    } else {
      // Trapezoidal opal overhead panels flank a dark mechanical spine.
      const lit = (mat: Finish, r1: number, r2: number, level: number, inset: number) =>
        quad(mat,pos(a+inset,r1,level),pos(b-inset,r1,level),
          pos(b-inset,r2,level),pos(a+inset,r2,level));
      lit(m.screen,13.658,14.313,ceiling-.017,.003);
      lit(m.ice,13.564,13.606,ceiling-.022,.001);
      lit(m.alloy,12.12,13.43,ceiling-.035,.0016);
      lit(m.blue,12.27,13.20,ceiling-.051,.004);
      if (i%3===1) lit(m.cyan,12.438,13.065,ceiling-.063,.011);
    }
  }
  if (!bend) {
    const f = shift(facing(west-gate+Math.PI/2,curve(gate,13)),0,main);
    for (const s of side) {
      plate(f,m.nickel,[s*1.447,1.41,0],[.218,2.83,.137]);
      plate(f,m.ice,[s*1.348,1.239,.074],[.03,2.35,.016]);
    }
    plate(f,m.white,[0,2.875,.014],[3.108,.814,.15]);
    plate(f,m.night,[0,2.676,.093],[2.67,.386,.045]);
    k.label(f,'351 m',[0,2.682,.121],1.04,.219,m.ice);
  }
}

function preShow(k: Sky) {
  const { startScreen, station: display } = displays(k);
  startScreen(shift(station(-.499,14.45),0,1.473,.036));
  for (let i=0;i<7;i++) {
    const f = station(-.369+i*.055,14.45);
    display(shift(f,0,1.134,.028),i);
  }
  // Small ceiling sensor at the threshold of the padded section.
  k.drum(k.m.nickel,height(curve(-.023,13),2.677),.092,.103,10);
  k.drum(k.m.night,height(curve(-.023,13),2.612),.064,.049,10);
}

function geneWall(k: Sky) {
  const { m, plate, rod, g } = k;
  const { badge, cell } = displays(k);
  const windows: Plan = Array.from({length:6}, (_,i) => westPlan(10-.987*i,3.945-.86*(i/5)**1.44));
  const arc: Plan = [
    westPlan(2.5,-1.68), westPlan(4.15,-2.6), westPlan(7.86,-2.6),
    westPlan(8.85,-1.36), westPlan(8.85,.14), westPlan(9.02,.65),
    westPlan(9.25,.896), westPlan(9.77,1.05), westPlan(10.5,1.05),
    westPlan(10.5,3.95), ...windows, westPlan(4.32,3.055), westPlan(2.5,1.68),
  ];
  const hall = [...arc,westPlan(3.053,1.136),westPlan(3.053,-1.136)];
  g.extrude({points:hall}, main+.001,.008,m.night);
  g.extrude({points:hall}, main+ceiling,.116,m.blue);
  for (let i=0;i+1<arc.length;i++) {
    if (i===8) continue; // open passage from the padded bend
    const a = arc[i], b = arc[i+1], f = shift(front(a,b),0,main);
    const w = length(a,b);
    plate(f,m.blue,[0,1.638,-.072],[w+.015,3.276,.145]);
    for (const y of [.069,2.555]) plate(f,m.ice,[0,y,.014],[w,.025,.018]);
    plate(f,m.night,[0,2.692,.327],[w,.132,.676]);
    plate(f,m.screen,[0,2.62,.331],[w*.921,.028,.492]);
    rod(f(-.5*w,2.63,.703),f(.5*w,2.63,.703),.042,m.ice);
    if (i < 10 || i > 14) continue;
    const column = i-10, pair = column%2===0;
    // Five 960 mm LED bays by 2048 mm, 9.8304 m² in all. The luminous
    // cut-corner cells are inset from the seams in the dark module frames.
    plate(f,m.joint,[0,1.339,.027],[.96,2.048,.052]);
    const colors = [m.gold,m.mint,m.pink,m.cyan,m.ice,m.gold,m.mint,m.pink];
    const pieces = pair ? 2 : 1;
    for (let j=0;j<pieces;j++) {
      const index = column+Math.floor((column+1)/2)+j;
      const y = pair ? .831+1.016*j : 1.339;
      const t = shift(f,0,y,.053), size = pair ? .959 : 1.928;
      const tilt = pair ? (column===2 ? -.11 : .073) : .039;
      badge(t,m.teal,.902,size,.016,.091,.017,tilt);
      badge(t,m.night,.884,size-.019,.018,.085,0,tilt);
      cell(shift(t,0,0,.019),colors[index],index);
      if (!pair) for (const s of side) {
        const chip = shift(t,0,.632*s,.019);
        badge(chip,m.blue,.614,.136,.008,.035);
        for (let n=0;n<5;n++) badge(shift(chip,-.177+.089*n,0),colors[index],.045,.036,.013,.009);
      }
    }
  }
  // A fixed queue return keeps the boarding vestibule open on both sides.
  for (const r of [5.98,7.66]) {
    const p = westPlan(r,-.944);
    k.drum(m.nickel,height(p,.495),.035,.977,10);
    k.drum(m.chrome,height(p,.032),.143,.05,12,.109);
  }
  for (const y of [.349,.667,.963]) rod(height(westPlan(5.98,-.944),y),height(westPlan(7.66,-.944),y),.044,m.chrome,8);
  for (let i=0;i<6;i++) {
    const f: Face = shift(facing(west,westPlan(4.32+i*.85,.548)),0,main);
    plate(f,m.night,[0,2.718,0],[2.12,.108,.732]);
    plate(f,m.nickel,[0,2.656,0],[1.915,.032,.611]);
    for (const s of side) plate(f,m.ice,[s*.903,2.623,0],[.058,.044,.62]);
    for (let j=0;j<5;j++) plate(f,m.joint,[0,2.638,(j-2)*.092],[1.38,.031,.059]);
  }
}

export function waiting(k: Sky) {
  aisle(k,false);
  aisle(k,true);
  preShow(k);
  geneWall(k);
  boarding(k);
}
