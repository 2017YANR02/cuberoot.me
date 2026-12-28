import { SphereGeometry } from 'three';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import { signalHead, avenueLamp } from './space-shanghai-crossings';
import { local, measure, position, section, type WalkKit } from './space-shanghai-lujiazui-tower-walk-kit';

// Match the exposed outline of Jin Mao forecourt slab 12. Only the open
// strips between its two edges, the lawn and the carriageway are closed.
const gardenSide: Plan = [
  [268.444,1822.216],[271.94,1822.298],[271.561,1870.695],[271.181,1874.683],
  [270.364,1878.403],[268.906,1881.239],[266.464,1883.03],[263.696,1884.288],
  [261.123,1884.454],[253.335,1883.774],[252.373,1881.854],[258.98,1882.21],
  [265.16,1880.71],[269.81,1873.58],[271.11,1824.3],[268.338,1824.468],
];
const roadside: Plan = [
  [276.02,1822.397],[275.639,1870.905],[275.219,1875.317],[274.236,1879.797],
  [272.094,1883.961],[268.536,1886.57],[264.704,1888.312],[261.077,1888.546],
  [225.045,1885.396],
];
export const corner: Plan = [
  [277.386,1822.432],[277.322,1870.82],[277.29,1881.73],[277.04,1884.06],
  [276.4,1886.25],[275.32,1888.04],[273.74,1889.62],[271.68,1890.73],
  [269.34,1891.33],[267.15,1891.45],[225.045,1886.54],
];
const opposite: Plan = [
  [300.022,1868.212],[300.927,1868.293],[302.68,1895.7],[305.381,1898.035],
  [301.458,1898.704],[299.77,1868.196],
];

function edges({m,slab,rail}: WalkKit) {
  for (const ring of [gardenSide,[...roadside,...corner.slice().reverse()],opposite]) {
    slab(m.pavement,ring,-.324,.031);
  }
  // The captured road graph consists of independent directional ribbons.
  // Seat the missing median under their edges without changing route heights.
  slab(m.road,[
    [286.34,1822.45],[289.63,1822.45],[290.8,1867],[292.7,1901.4],
    [300.47,1936.5],[294.86,1936.5],[286.91,1907.54],[286.2,1898],
  ],-.32,.003);
  slab(m.road,[
    [225.3,1895.82],[281.8,1902.42],[282.25,1903.78],[225.3,1896.05],
  ],-.31,.006);
  // The original orthogonal road ribbons leave a triangular notch between
  // them and the rounded kerb. Keep the repair below the roadway finish.
  slab(m.road,[...corner.slice(2,10),[267.15,1891.94],[277.47,1893.31],[277.47,1881.73]],-.31,.001);

  // Square-sawn kerbs stop on either side of the two dropped crossings.
  const kerb = (points: Plan) => {
    const {span,at}=measure(points);
    const n=Math.ceil(span/1.18);
    for (let i=0;i<n;i++) rail(m.kerb,at(i*span/n+.003),at((i+1)*span/n-.003),-.018,.185,.158);
  };
  kerb([corner[0],corner[1],[277.3,1879.76]]);
  kerb([[276.88,1885.08],...corner.slice(4,9)]);
  kerb([[264.09,1891.09],[225.045,1886.54]]);
  kerb([[299.81,1868.29],[300.44,1879.72]]);
  kerb([[300.76,1885.11],[301.48,1898.66]]);
  kerb([[239.58,1906.95],[262.12,1909.91]]);
  kerb([[267.08,1910.53],[272.61,1911.27],[274.25,1911.84],[275.88,1912.95],
    [277.11,1914.39],[278.15,1916.55],[283.55,1936.47]]);
}

function crossing(k: WalkKit, a: Point,b: Point,w: number,count: number) {
  const {m,slab,inlay,rail} = k;
  const dx=b[0]-a[0],dz=b[1]-a[1],l=length(a,b);
  const p = (t:number,v=0):Point => [a[0]+(dx*t-dz*v)/l,a[1]+(dz*t+dx*v)/l];
  // Paint alone has no support in the gaps between stripes when the
  // selected walking set does not include the city-wide traffic meshes.
  slab(m.road,section([a,b],-w/2,w/2),-.128,-.013);
  for (let i=0;i<count;i++) {
    const t=.48+(l-.96)*i/(count-1);
    inlay(m.chalk,section([p(t,-w/2+.095),p(t,w/2-.095)],-.227,.227),.033);
  }
  // Bands of truncated ribs on both pedestrian approaches. The Shanghai
  // Tower edge has an existing 48 mm higher verge beneath its landing.
  for (const start of [true,false]) {
    const t=start?-.46:l+.46;
    const top=!start && dz>10 ? .093 : .056;
    const ends:Plan=[p(t,-1.66),p(t,1.66)];
    slab(m.kerb,section(ends,-.268,.268),-.069,top);
    for (let i=0;i<22;i++) {
      const d=-1.578+i*.15;
      for (const s of [-1,1]) rail(m.gold,p(t+s*.049,d),p(t+s*.195,d),top+.007,.037,.014);
    }
  }
}

function laneEnds({m,inlay}: WalkKit, a: Point,b: Point, approach: boolean) {
  const l=length(a,b);
  const mark=(start:number,end:number,offset:number) => {
    const axis=[between(a,b,start/l),between(a,b,end/l)];
    inlay(m.chalk,section(axis,offset-.063,offset+.063),.028);
  };
  // Short solid lines on the approaches, broken lines on the far side.
  const stop=approach?l-10:l;
  for(const offset of [-1.41,1.41]) {
    for(let s=0;s<stop-.75;s+=8.7)mark(s,Math.min(s+3.28,stop-.55),offset);
    if(approach)mark(stop,l,offset);
  }
}

// The divider seen from the corner is scalloped green steel. The low
// silver railing on the pedestrian side dips between pointed uprights.
function guard(k: WalkKit,a: Point,b: Point,median: boolean) {
  const {m,rail,pole,g}=k;
  const material=median?m.green:m.metal;
  const bays=Math.round(length(a,b)/(median?2.55:2.14));
  for (let i=0;i<=bays;i++) {
    const point=between(a,b,i/bays), h=median?.845:1.092;
    pole(material,point,.024,h,.063);
    pole(material,point,.013,.079,.205);
    pole(material,point,.075,.194,.108);
    pole(material,point,h-.075,h+.01,.105);
    g.add(new SphereGeometry(.061,7,4),material,position(point,h+.032));
    if (!i) continue;
    const sample=(t:number)=>between(a,b,(i-1+t)/bays);
    const level=(t:number)=>median?.79+.158*Math.sin(t*Math.PI):1.04-.094*Math.sin(t*Math.PI);
    rail(material,sample(0),sample(1),.224,.035,.042);
    for (let j=0;j<8;j++) {
      rail(material,sample(j/8),sample((j+1)/8),level(j/8),.052,.048,level((j+1)/8));
    }
    const pickets=median?16:13;
    for (let j=1;j<pickets;j++) {
      const t=j/pickets;
      const q=sample(t);
      g.beam(position(q,.238),position(q,level(t)-.014),.022,material,.026);
    }
  }
}

function signals(k: WalkKit,foot: Point,normal: Point,outreach?: Point,approach?: Point) {
  const {m,rail,pole}=k;
  const [x,z]=local(foot),[nx,nz]=normal;
  const h=outreach?9.16:3.38;
  if (outreach && approach) {
    const [a,b]=outreach;
    avenueLamp(k,[x,.019,z,h,x+a*1.91,h-.08,z+b*1.91,a,b,1.07,.451]);
    const at=(s:number):Point=>[foot[0]+a*s,foot[1]+b*s];
    rail(m.iron,at(0),at(5.19),5.99,.133,.167);
    rail(m.iron,at(0),at(2.47),6.97,.069,.074,6.056);
    rail(m.iron,at(5.14),at(5.14),5.48,.088,.107,6.38);
    const [u,v]=local(at(5.14));
    const [ax,az]=approach;
    signalHead(k,[u+ax*.18,5.902,v+az*.18,ax,az,.438,1.214,.271,.3,3]);
  } else {
    pole(m.iron,foot,.02,h,.116);
    pole(m.dark,foot,.019,.39,.198);
    pole(m.metal,foot,h-.021,h+.03,.156);
  }
  signalHead(k,[x+nx*.163,2.564,z+nz*.163,nx,nz,.325,.792,.231,.236,2,
    x+nx*.121,1.16,z+nz*.121]);
}

export function street(k: WalkKit) {
  const {m,inlay}=k;
  edges(k);
  crossing(k,[266.73,1891.19],[264.37,1911.88],4.53,23);
  crossing(k,[277.1,1882.24],[300.87,1882.57],4.85,26);
  for (const [a,b] of [
    [[260.92,1907.33],[262.07,1898.94]],
    [[277.78,1877.83],[286.22,1877.9]],
  ] as [Point,Point][]) inlay(m.chalk,section([a,b],-.16,.16),.035);
  laneEnds(k,[225.47,1900.55],[261.58,1905.26],true);
  laneEnds(k,[261.52,1895.62],[225.36,1891.36],false);
  laneEnds(k,[281.91,1823.27],[281.82,1877.58],true);
  laneEnds(k,[295.74,1878.47],[294.11,1823.28],false);

  guard(k,[226.14,1895.99],[260.93,1900.33],true);
  guard(k,[287.98,1822.64],[289.07,1877.64],true);
  guard(k,[291.28,1914.36],[296.52,1935.56],true);
  guard(k,[232.16,1887.09],[263.18,1890.69],false);
  guard(k,[277.03,1832.94],[276.98,1855.63],false);

  signals(k,[263.57,1890.48],[-.114,.993]);
  signals(k,[267.43,1911.42],[.114,-.993],[.114,-.993],[-.993,-.114]);
  signals(k,[276.04,1885.65],[1,.014]);
  signals(k,[301.36,1879.57],[-1,-.014],[-.998,.055],[.055,.998]);
}
