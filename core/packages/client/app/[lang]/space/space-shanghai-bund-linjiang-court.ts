import { between, front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { base, stairs } from './space-shanghai-bund-linjiang-base';
import { both, court, pi, type Kit } from './space-shanghai-bund-linjiang-kit';

// The two drives are independent of the east-bank promenade. Stop short of
// the roadway centreline offsets and the green site to the north.
const yard:Plan=[[-41.24,-20.95],[44.73,-26.21],[44.73,25.97],[-41.24,25.97]];
function fence(k: Kit, start: Point, end: Point, cap: boolean) {
  const { m, rect, box, round, pane }=k;
  const f=front(start,end), span=length(start,end);
  const sections=Math.ceil(span/4.92), n=Math.round(span/.251);
  rect(m.blocks,f,0,court+.239,0,span,.478,.29);
  rect(m.grey,f,0,court+.501,0,span,.053,.378);
  for(const h of [.66,1.57,1.79])rect(m.frame,f,0,court+h,0,span,.062,.048);
  for(let i=0;i<n;i++){
    const u=((i+.5)/n-.5)*span;
    pane(m.frame,f,u-.018,u+.018,court+.51,court+1.973,0);
    if(i%2===0)m.frame.triangle(f(u-.064,court+1.926),f(u+.064,court+1.926),f(u,court+2.087));
  }
  for(let i=0;i<sections+(cap?1:0);i++){
    const [x,z]=between(start,end,i/sections);
    box(m.blocks,x,court+1.036,z,.507,2.072,.507);
    box(m.steel,x,court+2.106,z,.587,.068,.587);
    round(m.grey,[x,court+2.211,z],.095,.143,.147,8);
    round(m.lamp,[x,court+2.362,z],.106,.18,.112,8);
  }
}

function carport(k: Kit) {
  const { m, box, rect, print }=k;
  const start=13.57, end=35.83, z=-21.872, half=1.941;
  const run=end-start, x=(start+end)/2, n=11;
  for(const s of both){
    const edge=z+s*half;
    box(m.tile,x,court+.25,edge,run,.5,.319);
    box(m.steel,x,court+.552,edge,run,.112,.334);
    for(let i=0;i<n;i++){
      const a=start+i*run/n, b=start+(i+1)*run/n;
      m.clear.quad([a,court+.608,edge],[a,court+2.921,edge],[b,court+2.921,edge],[b,court+.608,edge]);
      if(i%2===0)box(m.frame,b-.02,court+1.76,edge,.022,2.272,.028);
    }
  }
  for(let i=0;i<=n;i++){
    const a=start+i*run/n;
    box(m.steel,a,court+2.859,z,.117,.14,half*2+.17);
    for(const s of both){
      box(m.steel,a,court+1.628,z+s*half,.108,2.462,.119);
      box(m.grey,a,court+2.978,z+s*(half-.232),.298,.092,.069);
    }
    if(i===n)break;
    const b=start+(i+1)*run/n;
    m.clear.quad([a,court+3.01,z-half-.285],[a,court+3.01,z+half+.285],
      [b,court+3.01,z+half+.285],[b,court+3.01,z-half-.285]);
  }
  box(m.steel,x,court+3.034,z,run,.063,.086);
  // The ground mesh is continuous in this part of the city. Model the
  // entrance cover and closed gate at grade, without a second terrain cut.
  const entry=localFace(start,z,pi/2);
  rect(m.frame,entry,0,court+1.348,-run+.177,3.648,2.696,.146);
  for(let i=0;i<17;i++)rect(m.grey,entry,0,court+.217+i*.149,-run+.264,3.605,.084,.028);
  for(let i=0;i<11;i++)rect(m.grey,entry,0,court+.005,-i*.088,3.528,.01,.036);
  rect(m.sign,entry,-1.611,court+1.947,.048,.493,1.267,.091);
  [...'地下车库'].forEach((s,i)=>print(m.plaster,entry,s,[-1.611,court+2.372-i*.273,.098],.225,.218));
  m.plaster.triangle(entry(-1.709,court+1.475,.101),entry(-1.498,court+1.475,.101),entry(-1.603,court+1.363,.101));
}

export function linjiangCourt(k: Kit) {
  k.g.extrude({points:yard,holes:[base]},0,court,k.m.tile.material);
  stairs(k);
  const { m, rect, print, box }=k;
  // Public approach from Zhongshan South Road and a service gap on Waima Road.
  fence(k,[-40.79,-20.38],[44.225,-25.628],false);
  fence(k,[44.225,-25.628],[44.225,9.94],true);
  fence(k,[44.225,17.47],[44.225,25.39],true);
  fence(k,[-40.79,25.39],[-40.79,-4.46],true);
  fence(k,[-40.79,-13.935],[-40.79,-20.38],false);
  const plaque=localFace(-41.098,-2.02,pi/2);
  box(m.grey,-41.033,court+.238,-2.02,.404,.476,4.518);
  rect(m.grey,plaque,0,court+1.341,.007,4.61,1.828,.296);
  rect(m.vein,plaque,0,court+1.337,.161,4.412,1.658,.038);
  print(m.lamp,plaque,'临江花苑大厦',[0,court+1.625,.193],3.579,.454);
  print(m.plaster,plaque,'中山南路865号',[0,court+.994,.191],2.16,.248);
  for(const z of [-13.289,-5.168]) {
    box(m.grey,-40.714,court+.591,z,.42,1.182,.409);
    box(m.black,-40.718,court+.945,z,.436,.262,.419);
    box(m.jade,-40.942,court+.944,z,.029,.105,.304);
  }
  // Inlaid parking stops along the quieter side of the court.
  for(let i=0;i<=6;i++){
    const z=1.51+i*3.34;
    box(m.plaster,-37.41,court+.004,z,4.85,.008,.062);
    if(i<6)for(const s of both)box(m.black,-39.04,court+.059,z+1.67+s*.721,.176,.118,.564);
  }
  carport(k);
}
