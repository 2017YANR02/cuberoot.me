import { CatmullRomCurve3, IcosahedronGeometry, Vector3 } from 'three';
import type { Plan } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { grade as y, sides, type Kit, type Paint } from './space-shanghai-rui-yuan-kit';
import type { Vec3 } from './space-state';

function forecourt(k: Kit) {
  const { m,slab,box,disc }=k;
  // Retain the public east-west footway (958766054). The paving ends
  // before its north edge, and only the flush garden crossing meets it.
  const edge:Plan=[[-32.77,13.696],[-7.907,13.696],[-7.907,9.72],[-23.628,9.72],
    [-23.628,8.034],[-26.55,8.034],[-26.55,-7.82],[-16.62,-7.82],[-16.62,-13.49],
    [-8.94,-13.49],[-8.94,-7.82],[7.63,-7.82],[7.63,-13.36],[14.87,-13.36],
    [14.87,-7.82],[26.55,-7.82],[26.55,8.031],[7.91,8.031],[7.91,13.69],[31.29,13.69],
    [31.29,-20.63],[-32.77,-17.284]];
  slab(m.granite,edge,-.342,.552);
  for(const [x,z,w,d] of [[-15.762,11.404,14.472,1.221],[17.86,10.077,17.981,1.888],
    [28.105,5.206,2.091,7.191],[28.003,-8.873,1.943,5.521],[-29.084,.365,1.983,16.783],
    [-.716,-11.362,12.266,2.896],[-22.399,-11.62,7.987,3.581],[21.741,-12.821,11.031,3.016]]) {
    box(m.stone,x,y+.198,z,w,.397,d,.083);
    box(m.lawn,x,y+.421,z,w-.137,.061,d-.132);
    box(m.hedge,x,y+.754,z,w-.3,.794,d-.303,.275);
    const n=Math.ceil(Math.max(d,w)/3.43);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n-.5;
      k.g.add(new IcosahedronGeometry(.531+.038*Math.sin(7*j),1).scale(1,.79,1),
        j%4===0 ? m.lawn : m.hedge,[x+(w>d?w*t:0),y+1.057,z+(w>d?0:d*t)]);
    }
  }
  for (const s of sides) for(const i of [0,1]) {
    const x=s*(5.66-i*3.79), z=12.383;
    disc(m.bronze,x,y+.323,z,.068,.64,.079,10);
    disc(m.brass,x,y+.627,z,.081,.063,.083,10);
    disc(m.lamp,x,y+.704,z,.071,.097,.071,10);
    disc(m.bronze,x,y+.778,z,.101,.056,.103,10);
  }
}

const pathLevel=.101;
function path(k: Kit) {
  const { m,batch }=k;
  const knots:Plan=[[0,13.706],[0,15.2],[0,17.992],[-2.34,23.921],[-4.6,31.12],[-1.651,37.81],
    [3.361,43.23],[4.3,50.6],[-3.94,60.33],[-5.13,67.069],[0,75.23]];
  const spline=new CatmullRomCurve3(knots.map(([x,z],i)=>new Vector3(x,i===0?.202:i===1?.046:pathLevel,z)));
  const step=(t:number,d:number,up:number):Vec3=>{
    const p=spline.getPoint(t), tangent=spline.getTangent(t);
    return [p.x+d*tangent.z,p.y+up,p.z-d*tangent.x];
  };
  const n=72;
  function strip(mat:Paint,l:number,r:number,a:number,b:number) {
    for(let i=0;i<n;i++) {
      const u=i/n,v=(i+1)/n;
      batch(mat).quad(step(u,l,a),step(v,l,a),step(v,r,b),step(u,r,b),0,u*62,r-l,v*62);
    }
  }
  strip(m.granite,-1.318,1.318,0,0);
  // Low inner kerbs and a grass verge to the original OSM lawn at Y=-0.75.
  strip(m.cream,-1.318,-1.318,.076,0);
  strip(m.cream,1.318,1.318,0,.076);
  strip(m.granite,-1.46,-1.318,.076,.076);
  strip(m.granite,1.318,1.46,.076,.076);
  strip(m.lawn,-1.98,-1.46,-.246,.076);
  strip(m.lawn,1.46,1.98,.076,-.246);
}

function green(k: Kit) {
  const { m,box,disc,beam }=k;
  // The mapped green 958766053 is still the grass surface. No trees in
  // the 2,800 original park seeds lie inside it. Avoid both side streets.
  for(const [x,z,h,r] of [[-24.26,26.29,7.85,3.09],[-16.19,21.78,6.26,2.45],[10.84,23.31,7.12,2.75],
    [23.18,25.79,8.83,3.43],[24.61,40.25,8.54,3.1],[16.39,48.34,6.91,2.66],[-21.16,35.1,7.69,3.21],
    [-25.11,54.33,9.27,3.426],[-10.78,49.25,6.44,2.612],[11.238,62.787,8.387,3.215],
    [20.32,68.83,8.73,3.327],[-20.78,68.48,7.33,2.9],[-28.94,6.23,7.046,2.458],
    [28.344,8.264,6.857,2.61]]) {
    tree(k.g,[x,z<14?y+.245:-.113,z],h,r,m.wood,m.leaves);
  }
  for(const [x,z,r] of [[-17.975,51.21,3.33],[15.31,33.36,3.78]]) {
    disc(m.granite,x,.385,z,r,.976,r+.052,28);
    disc(m.hedge,x,.991,z,r-.129,.293,r-.055,28);
    disc(m.lawn,x,1.386,z,r-.891,.695,r-.859,24);
    disc(m.hedge,x,1.926,z,r-1.932,.411,r-1.89,20);
    for(const h of [.206,.482,.758]) disc(m.stone,x,h,z,r+.055,.021,r+.052,28);
  }
  for(const [x,z,w,d] of [[-16.258,19.147,26.899,1.058],[14.42,19.32,23.401,1.052],
    [-28.41,44.96,1.336,45.04],[26.65,44.668,1.326,44.341],[-17.052,72.915,21.138,1.153],
    [15.56,72.96,21.59,1.087],[17.441,42.216,11.13,1.331],[-17.221,26.493,9.26,1.51]]) {
    box(m.hedge,x,.432,z,w,1.143,d,.276);
  }
  // Slatted seats facing the curved path on the broad central lawn.
  for (const [x,z] of [[-8.351,30.853],[8.05,50.287]]) {
    const t=x<0?1:-1;
    box(m.granite,x+t*.421,-.033,z,3.595,.236,4.104);
    for(const s of sides) {
      box(m.bronze,x,.265,z+s*.931,.403,.377,.097);
      beam(m.bronze,[x,.349,z+s*.931],[x-.349*t,.976,z+s*.931],.061);
    }
    for(let i=-2;i<=2;i++) box(m.wood,x+.112*i,.519,z,.101,.072,2.284);
    for(let i=0;i<3;i++) box(m.wood,x-t*(.224+i*.055),.689+i*.111,z,.067,.097,2.282);
    for(const s of sides) {
      const u=x+.426*t,v=z+2.562*s;
      disc(m.granite,u,.373,v,.214,.923,.325,8);
      disc(m.cream,u,.861,v,.391,.142,.291,10);
      disc(m.hedge,u,.987,v,.359,.144,.333,10);
      k.oval(m.lawn,u,1.037,v,.417,.216,.417,9);
    }
  }
}

export function ruiYuanGarden(k: Kit) {
  forecourt(k);
  path(k);
  green(k);
}
