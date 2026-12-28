import { localFace, type Plan } from './space-shanghai-block';
import { landscape, porcelain, sofa, table, vessel } from './space-shanghai-jin-sui-fittings';
import { foliage, yucca } from './space-shanghai-jin-sui-garden';
import { lobby as floor, pi, signs, street, towerPlan, type Kit } from './space-shanghai-jin-sui-kit';
import { lifts } from './space-shanghai-jin-sui-lifts';

const ceiling = floor+3.567;

function stonework(k: Kit) {
  const {m,box,slab,light} = k;
  // Stop the soffit before the revolving door to retain the higher
  // clerestory. The shallow inner tray carries the paired downlights.
  slab(m.white,towerPlan.map(([x,z]) => [x*.989,z*.989]),5.121,5.38);
  box(m.white,0,ceiling+.186,12.951,19.487,.406,5.634);
  box(m.white,0,ceiling+.174,8.676,11.311,.26,3.316);
  box(m.steel,0,ceiling+.122,15.766,19.32,.272,.116);
  for (let i=0;i<4;i++) box(m.dark,0,ceiling-.024,15.498+i*.066,19.024,.026,.034);
  for (const z of [10.77,15.21]) {
    box(m.dark,0,ceiling-.039,z,19.289,.086,.148);
    box(m.strip,0,ceiling-.093,z,19.233,.028,.085);
  }
  for (const x of [-8.78,-6.46,-4.12,-1.95,0,1.95,4.12,6.46,8.78]) {
    for (const z of [11.535,14.53]) for (const s of signs) light(x+s*.139,ceiling-.008,z,.058);
  }
  for (const s of signs) {
    box(m.floor,s*9.614,floor+1.963,13.769,.204,3.926,7.413);
    box(m.jade,s*9.492,floor+.081,13.647,.105,.162,7.156);
    box(m.steel,s*9.504,floor+1.114,13.651,.069,.143,7.107);
    box(m.white,s*7.477,floor+1.921,10.141,4.172,3.843,.327);
    box(m.jade,s*7.48,floor+.078,10.324,4.211,.157,.057);
    box(m.steel,s*7.498,floor+1.195,10.312,4.152,.123,.064);
    box(m.steel,s*7.54,floor+2.834,10.31,4.177,.127,.057);
    box(m.floor,s*5.376,floor+1.82,8.743,.29,3.64,3.10);
    box(m.floor,s*3.619,floor+1.783,7.251,3.64,3.566,.308);
    box(m.jade,s*3.689,floor+.086,7.456,3.674,.173,.151);
    box(m.jade,s*5.189,floor+.097,8.848,.119,.18,2.953);
    box(m.jade,s*4.29,floor+2.862,10.261,2.444,.453,.449);
    box(m.floor,s*4.29,floor+3.429,10.231,2.531,.689,.409);
    for (const t of signs) {
      box(m.jade,s*4.29+t*1.069,floor+1.325,10.252,.285,2.65,.463);
      box(m.brass,s*4.29+t*.921,floor+1.325,10.478,.029,2.65,.039);
    }
    box(m.strip,s*4.29,floor+2.631,10.265,1.743,.021,.058);
    box(m.white,s*6.802,4.955,16.851,5.436,.425,1.61);
    for (const x of [5.008,7.31,8.544]) light(x*s,4.746,16.473,.068);
  }
  box(m.floor,0,floor+1.924,10.236,6.443,3.848,.461);
  box(m.jade,0,floor+.095,10.486,6.438,.191,.082);
  box(m.steel,0,floor+1.096,10.488,6.391,.084,.064);
  for (const z of [10.51,12.742,14.974,17.206]) {
    box(m.jade,0,floor+.003,z,18.941,.007,.143);
  }
  for (let i=-4;i<=4;i++) {
    const x=i*2.219;
    box(m.jade,x,floor+.004,13.87,.143,.008,6.997);
    for (const z of [10.51,12.742,14.974,17.206]) box(m.brass,x,floor+.009,z,.122,.006,.128);
  }
  for (const s of signs) box(m.jade,s*4.286,floor+.003,8.97,.139,.008,2.797);
}

function companyWall(k: Kit) {
  const {m,box,mark} = k;
  for (const s of signs) {
    porcelain(k,s*2.928,floor+.012,10.84);
    yucca(k,s*2.271,floor+.013,10.969,.973);
  }
  mark(m.ink,street,'中国长城资产',[.269,floor+2.284,10.478],3.222,.349,.053);
  mark(m.ink,street,'CHINA GREAT WALL',[.27,floor+1.951,10.479],3.031,.113,.041);
  mark(m.ink,street,'上海分公司',[.237,floor+1.507,10.479],1.817,.216,.04);
  const emblem = (a: number,r: number,h: number,z: number) => street(-1.808+Math.cos(a)*r,floor+h+Math.sin(a)*r,z);
  for (let i=0;i<24;i++) {
    const a=i*pi/12, b=(i+1)*pi/12;
    for (const j of [0,1]) {
      const r=j ? .254 : .314;
      const y=j ? 2.234 : 2.174;
      const mat=j ? m.teal : m.brass;
      mat.triangle([-1.808,floor+y,10.512+.011*j],emblem(a,r,y,10.512+.011*j),emblem(b,r,y,10.512+.011*j));
    }
  }
  box(m.steel,0,floor+.087,10.991,4.164,.166,.829);
  box(m.jade,0,floor+.151,10.986,4.062,.081,.734);
  for (let i=-7; i<=7;i++) {
    const x=i*.247;
    foliage(k,x,floor+.186,11.114,.664,13);
    foliage(k,x,floor+.199,10.778,1.059,12);
    if (i%2) continue;
    for (const s of signs) {
      const p=x+s*.057;
      const h=floor+.582+.066*Math.sin(4*i+s);
      m.leaf.strut([x,floor+.229,10.9],[p,h,10.954],.012);
      m.red.triangle([p,h-.022,10.949],[p-.091,h+.122,10.98],[p+.065,h+.144,10.998]);
      m.brass.strut([p,h,10.982],[p+.015,h+.117,11.01],.019);
    }
  }
}

function exhibit(k: Kit) {
  const {m,box} = k;
  const f=localFace(-9.451,13.735,-pi/2);
  box(m.white,0,floor+1.853,.051,6.639,3.38,.132,f);
  for (let j=-4;j<=4;j++) box(m.dark,j*.796,floor+1.854,.149,.027,3.39,.056,f);
  for (const y of [.21,2.296,2.946,3.494]) box(m.dark,0,floor+y,.163,6.432,.032,.063,f);
  box(m.strip,0,floor+3.398,.224,6.393,.067,.039,f);
  vessel(k,-7.569,floor+.009,13.022);
  sofa(k,-7.921,floor+.01,16.057,pi/2,1);
  sofa(k,-6.306,floor+.01,16.287,pi,1);
  table(k,-6.569,floor+.008,15.212,0,1.13);
  yucca(k,-5.393,floor+.01,16.806,1.127);
}

function reception(k: Kit) {
  const {m,box,slab} = k;
  landscape(k,localFace(9.437,13.686,pi/2),floor+1.947,5.768);
  box(m.strip,9.148,floor+3.046,13.696,.294,.048,6.312);
  sofa(k,7.398,floor+.01,15.98,pi,2);
  sofa(k,8.271,floor+.01,14.417,pi/2,1);
  table(k,7.215,floor+.009,14.718,0);
  yucca(k,8.743,floor+.011,16.449,.953);
  yucca(k,8.584,floor+.01,11.01,1.41);
  // Mitred black plinth and a double-height working ledge.
  const plan: Plan = [[4.593,11.606],[5.122,11.079],[5.349,11.291],[5.012,11.731],[5.012,12.01],
    [7.515,12.01],[7.515,12.481],[4.968,12.481],[4.593,12.111]];
  slab(m.ink,plan,floor+.006,floor+.988);
  slab(m.floor,plan.map(([x,z])=>[6+(x-6)*1.037,11.925+(z-11.925)*1.074]),floor+.989,floor+1.087);
  box(m.walnut,6.42,floor+.753,11.73,2.263,.062,.758);
  box(m.bronze,6.187,floor+.142,12.498,2.372,.078,.042);
  box(m.steel,6.273,floor+.947,11.654,.044,.371,.069);
  box(m.ink,6.274,floor+1.212,11.689,.616,.354,.054);
  box(m.grey,6.275,floor+1.224,11.656,.576,.316,.024);
  box(m.brass,5.441,floor+1.133,12.264,.359,.099,.062);
  box(m.white,7.108,floor+1.097,12.212,.337,.025,.264);
}

export function lobbyRooms(k: Kit) {
  stonework(k);
  companyWall(k);
  exhibit(k);
  reception(k);
  lifts(k,floor,false);
}
