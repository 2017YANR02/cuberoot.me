import type { Face, Plan } from './space-shanghai-block';
import { arc, lobby, pi, signs, street, tangent, towerPlan, type Kit } from './space-shanghai-jin-sui-kit';

// The cast "穗" is not present in the shared subset. Draw its individual
// strokes on this sign only. The other three are from the city typeface.
function grain(k: Kit, f: Face, y: number) {
  const {g,m} = k;
  const stroke = (path: Plan, w = .059) => {
    for (let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      const at = ([x,v]: number[]) => f((x-.5)*1.09,y+(.5-v)*1.051,.397);
      g.beam(at(a),at(b),w,m.brass.material,.078);
    }
  };
  stroke([[.368,.052],[.237,.097],[.043,.128]]);
  stroke([[.024,.326],[.39,.326]]);
  stroke([[.216,.11],[.216,.985]],.071);
  stroke([[.203,.328],[.142,.507],[.012,.731]]);
  stroke([[.223,.435],[.367,.584]]);
  stroke([[.388,.112],[.973,.112]]);
  stroke([[.684,.018],[.684,.579]]);
  stroke([[.459,.21],[.459,.484]]);
  stroke([[.445,.223],[.898,.223],[.898,.482],[.459,.482]]);
  stroke([[.47,.353],[.902,.353]],.049);
  stroke([[.424,.603],[.91,.561]]);
  stroke([[.843,.484],[.971,.63]],.054);
  stroke([[.453,.696],[.358,.883]]);
  stroke([[.546,.681],[.546,.896],[.585,.937],[.799,.937],[.847,.901],[.866,.811]]);
  stroke([[.649,.652],[.757,.777]]);
  stroke([[.871,.66],[.992,.831]]);
}

function sunburst(k: Kit) {
  const {m,mark,box} = k;
  const at = (x: number, y: number, d: number) => street(x,y,arc(x)+d);
  const y = 10.312;
  for (const r of [.73,1.276,2.43,3.594]) {
    const a = Array.from({length:25},(_,i) => at(r*Math.cos(i*pi/24),y+r*Math.sin(i*pi/24),.423));
    m.pearl.chain(a,.108);
  }
  for (let j=1; j<8; j++) {
    const a=j*pi/8;
    m.pearl.chain([.73,1.276,2.43,3.594].map(r => at(r*Math.cos(a),y+r*Math.sin(a),.424)),.089);
  }
  for (let i=-3;i<=3;i++) {
    const x = i*1.019, lo=y+Math.sqrt(3.594**2-x*x);
    box(m.pearl,x,(lo+17.21)/2,arc(x)+.422,.101,17.21-lo,.116);
  }
  for (const h of [15.71,16.12,16.53,16.94]) {
    for (let i=-2;i<2;i++) {
      m.steel.strut(at(i*1.939,h,.348),at((i+1)*1.939,h,.348),.097);
    }
  }
  for (let i=0; i<4; i++) {
    const f = tangent(street,(i-1.5)*1.505);
    if (i===1) grain(k,f,9.656);
    else mark(m.brass,f,'金穗大厦'[i],[0,9.66,.33],1.35,1.016,.096);
  }
}

function steps(k: Kit) {
  const {m,box,slab,mark} = k;
  const outline: Plan = [];
  for (const p of towerPlan) {
    if (p[1]>17.9 && Math.abs(p[0])<5) continue;
    outline.push(p);
    if (p[0]===5.88 && p[1]>0) outline.push([5.88,19.953],[5.47,20.354],[-5.47,20.354],[-5.88,19.953]);
  }
  slab(m.floor,outline,.044,lobby);
  for (let i=1;i<=6;i++) {
    const a=20.354+(i-1)*.388, h=lobby-.145*i;
    const w=5.49+i*.23, r=w+.221;
    slab(m.stone,[[-w,a-.012],[w,a-.012],[r,a+.39],[-r,a+.39]],.083,h);
    box(m.pale,0,h-.035,a+.399,2*r-.066,.04,.048);
  }
  box(m.steel,0,lobby-.041,20.361,10.856,.077,.061);
  for (const s of signs) {
    box(m.dark,s*3.311,lobby+1.72,18.304,.26,3.437,.281);
    box(m.steel,s*3.278,lobby+1.548,18.499,.237,3.136,.081);
    box(m.ink,s*3.206,lobby+1.35,18.573,.328,.375,.104);
    box(m.brass,s*3.206,lobby+1.35,18.632,.284,.087,.018);
  }
  const plate = tangent(street,-5.88);
  box(m.teal,0,lobby+1.81,.376,.775,.475,.079,plate);
  mark(m.white,plate,'379',[0,lobby+1.81,.414],.57,.258,.027);
}

function canopy(k: Kit) {
  const {box,m} = k;
  // Replacement canopy photographed in the renovation report. The
  // original transparent truss was removed. All six lights face down.
  box(m.steel,0,5.73,22.186,12.931,.361,8.453);
  box(m.dark,0,5.531,22.186,12.375,.054,7.979);
  box(m.steel,0,5.466,22.186,12.04,.081,7.751);
  box(m.pearl,0,5.951,22.18,13.132,.092,8.594);
  for (let j=0; j<6; j++) {
    const z = 19.36+j*1.205;
    box(m.dark,0,5.406,z,10.534,.046,.189);
    box(m.strip,0,5.375,z,10.484,.031,.127);
    box(m.dark,0,5.998,z,12.982,.018,.017);
  }
  for (const x of [-4.27,-2.13,0,2.13,4.27]) box(m.steel,x,6.011,22.164,.027,.021,8.512);
  for (const s of signs) box(m.dark,s*6.487,5.717,22.193,.044,.08,8.31);
  box(m.dark,0,5.684,26.43,12.833,.137,.088);
  box(m.steel,0,5.656,26.489,12.947,.055,.052);
}

function revolvingDoor(k: Kit) {
  const {m,box,cylinder,ring} = k;
  const z=18.174, cap=lobby+2.462;
  ring(m.jade,0,lobby+.007,z,1.958,.179,36);
  cylinder(m.steel,0,cap+.102,z,1.882,.222,1.882,32);
  cylinder(m.dark,0,cap-.036,z,1.84,.065,1.855,32);
  cylinder(m.white,0,cap-.082,z,1.729,.045,1.729,32);
  ring(m.strip,0,cap-.11,z,1.506,.048,32,true);
  const open = .939;
  for (const s of signs) {
    const point = (a: number, y: number, r = 1.79) => [s*Math.cos(a)*r,y,z+Math.sin(a)*r] as [number,number,number];
    for (let i=0; i<10; i++) {
      const a=2*open*(i/10-.5), b=2*open*((i+1)/10-.5);
      m.clear.quad(point(a,lobby),point(a,cap),point(b,cap),point(b,lobby));
      for (const h of [.071,2.317]) m.steel.strut(point(a,lobby+h),point(b,lobby+h),.094);
      m.steel.quad(point(a,lobby+1.063,1.796),point(a,lobby+1.158,1.796),
        point(b,lobby+1.158,1.796),point(b,lobby+1.063,1.796));
    }
    for (const a of [-open,0,open]) m.dark.strut(point(a,lobby),point(a,cap),.055);
    // Parked sliding leaves keep the central escape passage clear.
    const p = s*.932;
    m.clear.quad([p,lobby,z-1.43],[p,cap-.087,z-1.43],[p,cap-.087,z+1.43],[p,lobby,z+1.43]);
    for (const h of [.06,1.113,2.284]) box(m.steel,p,lobby+h,z,.048,.087,2.868);
    for (const v of [-1.41,0,1.41]) box(m.dark,p,lobby+1.18,z+v,.067,2.367,.067);
    // The paired swing doors open inward on either side of the drum.
    const u=s*3.09;
    box(m.steel,u,lobby+1.254,z,.081,2.517,.122);
    m.clear.quad([u,lobby,z],[u,cap,z],[u,cap,z-1.19],[u,lobby,z-1.19]);
    box(m.steel,u,lobby+1.21,z-1.191,.055,2.423,.038);
    box(m.steel,u-s*.102,lobby+1.071,z-.941,.035,.671,.035);
    for (const h of [.751,1.388]) box(m.steel,u-s*.054,lobby+h,z-.941,.117,.043,.044);
    box(m.steel,s*2.454,cap+.106,z,1.454,.312,.417);
    m.clear.quad([s*3.08,lobby,z],[s*3.08,cap,z],[s*3.997,cap,arc(4.02)],[s*3.997,lobby,arc(4.02)]);
  }
  m.clear.quad([-3.725,cap+.24,z],[-3.725,6.57,z],[3.725,6.57,z],[3.725,cap+.24,z]);
  box(m.steel,0,cap+.249,z,7.679,.164,.238);
  box(m.pale,0,5.83,z,7.631,1.435,.484);
  for (const x of [-2.41,0,2.41]) box(m.steel,x,4.544,z,.049,1.534,.082);
}

export function entrance(k: Kit) {
  steps(k);
  sunburst(k);
  canopy(k);
  revolvingDoor(k);
}
