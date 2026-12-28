import { localFace } from './space-shanghai-block';
import {
  axis, doorLine, grade, level, pi, sides, type Tailong,
} from './space-shanghai-pudong-tailong-kit';
import { foliage } from './space-shanghai-pudong-tailong-planting';
import type { Vec3 } from './space-state';

const facade = localFace(doorLine,axis,-pi/2);
const gap = 7.08, radius = 1.378, half = 2.87;
const doorY = level+2.914;

function revolvingDoor(k:Tailong, side: number) {
  const { m, panel, pane, drum, box } = k, u = side*gap/2;
  const z = axis-u;
  // The drum has two fixed glass arcs and three moving wings. Keep the
  // outward-opening leaf beside each drum physically open for the walk.
  for (const s of sides) {
    panel(m.marble,facade,u+s*(half-.086),level+1.601,.012,.17,3.211,1.551);
    panel(m.silver,facade,u+s*1.437,level+1.413,.011,.081,2.822,.214);
    panel(m.bronze,facade,u+s*2.678,level+1.413,.031,.049,2.828,.144);
  }
  panel(m.marble,facade,u,level+3.104,.016,2*half-.334,.261,1.54);
  panel(m.silver,facade,u,level+2.896,.058,2*half-.337,.16,1.279);
  panel(m.basalt,facade,u,level-.014,.006,5.416,.068,2.847);

  drum(m.ink,doorLine,doorY-.124,z,radius+.052,.084,radius+.058,32);
  drum(m.silver,doorLine,doorY-.011,z,radius+.079,.194,radius+.072,32);
  drum(m.silver,doorLine,level+1.411,z,.068,2.828,.077,12);
  drum(m.silver,doorLine,level+.017,z,radius+.057,.033,radius+.067,32);
  const pos = (a:number,h:number,r=radius):Vec3 =>
    facade(u+Math.cos(a)*r,level+h,Math.sin(a)*r);
  for (const s of [0,pi]) {
    const ang = (i:number) => s+pi*(i/8-.5)*.496;
    for (let j=0;j<8;j++) {
      const a=ang(j), b=ang(j+1);
      m.clear.quad(pos(a,.053),pos(a,2.786),pos(b,2.786),pos(b,.053));
      for (const y of [.096,2.745]) m.silver.strut(pos(a,y),pos(b,y),.061);
      m.orange.strut(pos(a,1.021,radius+.009),pos(b,1.021,radius+.009),.026);
    }
    for (const a of [ang(0),ang(8)]) m.silver.strut(pos(a,.035),pos(a,2.799),.069);
  }
  for (let i=0;i<3;i++) {
    const a = 2*pi*i/3+.417*side;
    const p=(r:number,y:number) => pos(a,y,r);
    m.clear.quad(p(.059,.109),p(.059,2.749),p(1.296,2.749),p(1.296,.109));
    m.silver.strut(p(1.296,.064),p(1.296,2.767),.067);
    for (const y of [.106,2.738]) m.silver.strut(p(.063,y),p(1.315,y),.081);
    m.bronze.strut(p(.517,1.031),p(1.249,1.031),.045,6);
  }
  const closed=u-side*2.067;
  panel(m.silver,facade,closed,level+.077,0,1.154,.099,.103);
  pane(m.clear,facade,closed-.584,closed+.584,level+.112,level+2.823,0);
  panel(m.bronze,facade,closed+side*.454,level+1.166,.095,.042,.66,.053);

  const leaf = localFace(doorLine,axis-u-side*2.671,side*.055);
  pane(m.clear,leaf,.022,1.157,level+.092,level+2.715,.022);
  for (const at of [0,1.163]) panel(m.silver,leaf,at,level+1.396,.024,.06,2.793,.086);
  for (const y of [.086,2.738]) panel(m.silver,leaf,.579,level+y,.024,1.179,.083,.081);
  for(const s of sides) {
    const h = .025+s*.095;
    m.bronze.strut(leaf(.953,level+.794,h),leaf(.953,level+1.54,h),.035,7);
    for (const y of [.911,1.421]) m.bronze.strut(leaf(.953,level+y,h),leaf(.953,level+y,.026),.031,6);
  }
  box(m.ink,doorLine+1.339,level+.003,z-side*2.11,.062,.021,1.079);
}

function screen(k:Tailong) {
  const { m,pane,panel } = k;
  const top=7.656;
  const lintel=level+3.224;
  const space=gap/2-half, outside=gap/2+half;
  for (const [a,b] of [[-15.0,-outside],[-space,space],[outside,15]]) {
    pane(m.clear,facade,a,b,level+.104,lintel,-.037);
    panel(m.silver,facade,(a+b)/2,level+.072,.01,b-a,.145,.16);
  }
  pane(m.clear,facade,-15,15,lintel,top,-.037);
  for (let j=-10;j<=10;j++) {
    const u=j*1.493;
    const bottom = Math.abs(u)<outside && Math.abs(u)>space ? lintel : level;
    panel(m.spandrel,facade,u,(bottom+top)/2,0,.063,top-bottom,.133);
    panel(m.silver,facade,u,(bottom+top)/2,.074,.023,top-bottom,.018);
  }
  for (const row of [lintel,5.797,top-.025]) panel(m.silver,facade,0,row,.01,29.988,.076,.136);
  for (const side of sides) revolvingDoor(k,side);
}

function canopy(k:Tailong) {
  const { m, box, drum, flat } = k;
  const x=28.57;
  for (let i=-2;i<=2;i++) {
    const z=axis+i*gap;
    drum(m.silver,x,3.925,z,.617,7.435,.617,26);
    for(let j=1;j<5;j++) drum(m.ink,x,level+j*1.488,z,.622,.024,.622,22);
    drum(m.basalt,x,.316,z,.644,.212,.648,24);
    drum(m.silver,x,7.672,z,.681,.16,.686,26);
    m.silver.strut([x+.171,7.441,z],[35.303,5.854,z],.059,8);
    m.ink.strut([x+.19,7.431,z],[x+1.273,7.18,z],.105,8);
    box(m.silver,x+.64,7.218,z,.243,.435,.157);
    box(m.silver,35.33,5.834,z,.232,.215,.118);
  }
  box(m.silver,27.827,7.641,axis,3.095,.173,30.057);
  for (let i=-10;i<=10;i++) {
    const z=axis+i*gap/5;
    box(m.silver,31.012,5.497,z,9.248,.313,.099);
    box(m.silver,31.052,5.331,z,9.206,.049,.176);
    box(m.bronze,31.04,5.685,z,9.228,.046,.145);
    for(const absolute of [30.332,34.863]) {
      box(m.ink,absolute,5.306,z,.173,.054,.161);
      box(m.white,absolute,5.27,z,.113,.026,.103);
    }
    if(i<10) flat(m.clear,31.046,z+gap/10,5.714,9.075,gap/5-.057);
  }
  for(let j=0;j<=6;j++) {
    const s = 26.561+j*1.49;
    box(m.silver,s,5.567,axis,.111,.218,28.531);
    box(m.spandrel,s,5.719,axis,.036,.057,28.392);
  }
  box(m.silver,35.632,5.506,axis,.129,.384,28.539);
  box(m.ink,35.679,5.527,axis,.068,.167,28.408);
  box(m.amber,35.704,5.467,axis,.03,.045,28.395);
}

function reflectingBasin(k: Tailong) {
  const { m, box,flat,drum } = k;
  const x=40.9, z=axis, top=grade+.431;
  box(m.ink,x,grade+.166,z,3.721,.334,15.826);
  box(m.basalt,x,grade+.34,z,3.931,.143,16.023);
  flat(m.pool,x,z,top,3.772,15.802);
  for (const s of sides) {
    box(m.basalt,x+s*1.925,top-.036,z,.147,.163,16.017);
    box(m.basalt,x,top-.037,z+s*7.931,3.839,.159,.15);
  }
  // The water feature is a cluster of low asymmetric facets, not jets.
  // Its two main peaks frame the centre column from across the driveway.
  const mound = (d:number, h:number, w:number, l:number, shift:number) => {
    const peak:Vec3=[x+shift,top+h,z+d+l*.109];
    const p:Vec3[]=[
      [x-w*.38,top-.025,z+d-l*.483], [x+w*.341,top-.025,z+d-l*.224],
      [x+w*.483,top-.025,z+d+l*.097], [x-w*.027,top-.025,z+d+l*.483],
      [x-w*.482,top-.025,z+d+l*.253],
    ];
    for(let i=0;i<p.length;i++) {
      const b=(i+1)%p.length;
      (i===1||i===4?m.paving:m.silver).triangle(p[i],peak,p[b]);
      m.silver.strut(p[i],peak,.026);
    }
  };
  mound(-1.84,1.274,3.114,4.762,-.142);
  mound(2.511,.847,2.635,4.99,.362);
  mound(-5.021,.345,1.788,2.216,.147);
  for(let i=0;i<9;i++) {
    const v = z+(i-4)*1.788;
    drum(m.ink,x+1.72,top+.021,v,.099,.079,.091,8);
    drum(m.amber,x+1.72,top+.066,v,.062,.023,.074,8);
  }
}

export function arrival(k: Tailong) {
  const { m, slab, box,flat } = k;
  const paving = [[21.9,6.91],[56.46,6.91],[56.46,39.303],[29.193,39.303],
    [29.197,9.29],[21.9,9.29]] as [number,number][];
  slab(m.paving,paving,-.02,grade+.02);
  for (const s of sides) {
    const z=axis+s*12.71;
    box(m.basalt,43.22,grade+.219,z,8.05,.443,2.499);
    box(m.stone,43.22,grade+.472,z,8.214,.129,2.596);
    box(m.green,43.22,grade+.588,z,7.786,.205,2.175);
    for(let j=0;j<9;j++) foliage(k,39.85+j*.833,grade+.67,z+.276*Math.sin(j*3.8),.64+(j%3)*.093,8);
  }
  for (let j=0;j<4;j++) {
    flat(m.basalt,31.301,axis-10.623+j*7.082,grade+.002,4.147,.088);
    flat(m.marble,31.351,axis-10.771+j*7.082,grade+.003,4.216,.104);
  }
  for(const xx of [30.256,33.689,36.215]) flat(m.basalt,xx,axis,grade+.004,.091,29.831);
  for (const s of sides) {
    const z=axis+s*9.581;
    flat(m.basalt,46.42,z,grade+.003,19.402,.113);
    flat(m.marble,46.42,z+.23*s,grade+.004,19.403,.116);
  }
  reflectingBasin(k);
  canopy(k);
  screen(k);
}
