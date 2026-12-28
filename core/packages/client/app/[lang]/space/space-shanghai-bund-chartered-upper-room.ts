import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { both, height, pi, seq, type Frame, type Room } from './space-shanghai-bund-chartered-upper-kit';

// The sixth floor follows the upper addition, including the dog-leg at the
// lift lobby. Its southern wall is not parallel with the central row of piers.
const rake = 4.398/26.32;
const south = (z: number) => 14.457 + (z-4.475)*rake;
const zones = [
  [-8.15,2.843,4.757,8.15,8.15],
  [-13.67,4.757,9.631,south(4.757),south(9.631)],
  [-10.47,9.631,11.92,south(9.631),south(11.92)],
  [-8.416,11.92,21.67,south(11.92),south(21.67)],
];

// Clip alternating French-point parquet strips against each trapezium. The
// dark underlay supports the 3 mm joints and continues under the thresholds.
function clip(plan: Plan, distance: (p: Point)=>number) {
  const pieces: Plan = [];
  for (let i=0; i<plan.length; ++i) {
    const a=plan[i],b=plan[(i+1)%plan.length];
    const u=distance(a),v=distance(b);
    if (u>=0) pieces.push(a);
    if ((u<0)!==(v<0)) {
      const t = u/(u-v);
      pieces.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
  }
  return pieces;
}
function parquet(k: Room) {
  const { g,m,slab } = k;
  const batches: number[][] = [[],[],[]];
  const pitch=.785, step=.254, end=.626, seam=.0019;
  for (const [left,lo,hi,right0,right1] of zones) {
    const plan: Plan = [[left,lo],[right0,lo],[right1,hi],[left,hi]];
    slab(plan,-.006,m.ash);
    slab(plan,height,m.chalk,true);
    for(let i=Math.floor(left/pitch); i<Math.ceil(right1/pitch); ++i) {
      const a=i*pitch+seam,b=(i+1)*pitch-seam;
      for(let j=Math.floor((lo-end)/step); j<Math.ceil(hi/step); ++j) {
        const low=j*step+seam,span=step-2*seam;
        const y=low+(i%2?0:end),z=low+(i%2?end:0);
        let piece: Plan = [[a,y],[b,z],[b,z+span],[a,y+span]];
        piece=clip(piece,([x])=>x-left);
        piece=clip(piece,([,v])=>v-lo);
        piece=clip(piece,([,v])=>hi-v);
        piece=clip(piece,([x,v])=>right0+(right1-right0)*(v-lo)/(hi-lo)-x);
        const rand=((i*43+j*31+i*j*11)%73+73)%73;
        const batch=batches[i%2 ? (rand<18?0:1) : (rand<38?2:1)];
        for(let n=2;n<piece.length;++n) {
          const [ax,az]=piece[0],[bx,bz]=piece[n-1],[cx,cz]=piece[n];
          if((bx-ax)*(cz-az)-(bz-az)*(cx-ax)<.000018) continue;
          batch.push(ax,0,az,cx,0,cz,bx,0,bz);
        }
      }
    }
  }
  batches.forEach((values,i)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(values,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(values.length/3*2),2));
    geo.computeVertexNormals();
    g.add(geo,[m.walnut,m.oak,m.straw][i]);
  });
}

function pier(k: Room,x: number,z: number) {
  const { box,m,grid,face }=k;
  // A timber sleeve over each structural column. The broad shadow line
  // under the capital, base shoes and recessed panels are separate faces.
  box(x,1.58,z,.582,3.16,.582,m.olive);
  for (const [h,w,b,mat] of [
    [.099,.739,.21,m.marble],[.224,.693,.044,m.gilt],[.278,.644,.065,m.wall],
    [2.656,.633,.067,m.wall],[2.718,.649,.057,m.gilt],[2.967,.885,.075,m.olive],
    [3.018,.95,.041,m.wall],
  ] as const) box(x,h,z,w,b,w,mat);
  const shape = [[2.74,.309],[2.795,.327],[2.891,.397],[2.945,.43]];
  grid(4,3,(i,j)=>{
    const [y,r] = shape[j];
    return [x+r*(i===1||i===2?1:-1),y,z+r*(i===0||i===1||i===4?1:-1)];
  },m.olive);
  for (let i=0;i<4;++i) {
    const f=face(x,z,i*pi/2);
    for (const s of both) f.box(s*.211,1.505,.303,.033,2.148,.03,m.wall);
    for (const h of [.432,2.579]) f.box(0,h,.304,.405,.032,.026,m.wall);
    // Shallow flutes on the four frieze panels.
    for (let j=-1;j<=1;++j) f.box(j*.148,2.857,.369,.049,.133,.034,m.wall);
  }
}

function pelmet(k: Room,f: Frame,w: number) {
  const { m,grid }=k;
  f.box(0,2.996,.122,w+.277,.158,.246,m.wall);
  f.box(0,2.936,.265,w+.323,.035,.064,m.gilt);
  for (const s of both) {
    const n=24;
    const fold = (i: number,j: number,hem=false) => {
      const t=i/n, curve=Math.cos(t*10*pi);
      const y=[.013,.138,.98,2.56,2.913][j];
      const u=s*(w/2+.067)+(.5-t)*[.633,.601,.341,.476,.551][j];
      return f.at(u,y+(j<2?.011*curve:0)+(hem?.032:0),
        .149 + (.062+.013*Math.sin(2*t*pi))*curve + (j===2?-.037:0) + (hem?.006:0));
    };
    grid(n,4,(i,j)=>fold(i,j),m.silk,true);
    grid(n,1,(i,j)=>fold(i,0,j>0),m.wall,true);
    f.box(s*(w/2+.067),.981,.183,.358,.043,.034,m.gilt);
  }
}

function windows(k: Room) {
  const { m,face,box }=k;
  for(const x of [-5.343,0,5.343]) {
    pelmet(k,face(x,2.863),3.938);
    for (const s of both) {
      const u=x+s*2.296;
      box(u,1.475,2.877,.514,2.943,.073,m.wall);
      for (const t of both) box(u+.207*t,1.476,2.919,.021,2.662,.017,m.gilt);
      for (const y of [.144,2.807]) box(u,y,2.92,.407,.022,.021,m.gilt);
    }
    for (const j of [-1,0,1]) {
      if(!x && !j) continue;
      box(x+j*1.378,.08,2.839,1.057,.052,.253,m.stone);
    }
  }
  // The two inner sashes on the short returns are doors. No curtains
  // hang into the openings from the tall windows on either side.
  for (const x of [-12.544,12.937]) pelmet(k,face(x,4.767),1.527);
  for (const x of [-10.097,0,10.228]) {
    const z=x===0?2.67:4.61,w=x===0?.942:1.122;
    box(x,-.019,z,w,.041,.375,m.marble);
    for (const s of both) box(x+s*(w/2+.017),1.149,z+.091,.035,2.306,.081,m.gilt);
  }
  // The existing sloping side has eleven window axes. The last four
  // lie beyond the dining room, behind the kitchen wall.
  const angle=Math.atan2(26.32,4.398);
  for(const i of seq(7)) {
    const z=6.078+i*2.3114;
    const frame=face(south(z),z,angle);
    frame.box(0,.273,.052,1.448,.05,.246,m.stone);
    pelmet(k,frame,1.478);
  }
  for(const sign of both) {
    const f=face(sign*8.144,3.817,sign*pi/2);
    f.box(0,1.626,0,1.962,3.252,.104,m.wall);
    f.box(0,.169,.061,1.971,.209,.037,m.marble);
    for(const y of [.456,2.64])f.box(0,y,.059,1.616,.032,.024,m.gilt);
    for(const u of [-.806,.806])f.box(u,1.548,.059,.033,2.152,.021,m.gilt);
  }
}

function shell(k: Room) {
  const { box,face,m }=k;
  const wall=(x: number,z: number,span: number,rotation=0)=>{
    const f=face(x,z,rotation);
    f.box(0,height/2,0,span,height+.022,.117,m.wall);
    f.box(0,.094,.073,span+.003,.184,.058,m.marble);
    f.box(0,.212,.061,span,.039,.036,m.gilt);
    f.box(0,2.976,.096,span,.14,.132,m.olive);
    f.box(0,2.893,.129,span,.035,.061,m.gilt);
  };
  wall(-13.621,7.193,4.884,-pi/2);
  wall(-12.07,9.59,3.225,pi);
  wall(-10.433,10.766,2.352,-pi/2);
  wall(-9.426,11.878,2.019,pi);
  wall(-8.369,16.773,9.804,-pi/2);
  wall(4.464,21.624,25.739,pi);
  // Two panels in the rear service wall, with the dark reveal under
  // each frame cut into the elevation rather than a floating handle.
  for (const x of [10.71,14.942]) {
    const f=face(x,21.55,pi);
    f.box(0,1.244,.022,1.77,2.493,.083,m.ash);
    for (const s of both) {
      f.box(s*.423,1.19,.082,.832,2.378,.067,m.olive);
      f.box(s*.423,1.594,.123,.344,.57,.021,m.marble);
      f.box(s*.11,1.078,.161,.042,.544,.092,m.gilt);
    }
    f.box(0,2.512,.052,1.927,.067,.152,m.wall);
  }
  for(const x of [8.52,12.824,16.577]) {
    box(x,1.522,21.435,.274,3.021,.328,m.olive);
    box(x,1.575,21.234,.123,.44,.163,m.opal);
    k.light(x,1.57,21.052,.46);
  }
}

function coffers(k: Room) {
  const { box,m,spot }=k;
  const row=(x: number,z: number,span: number,yaw=0)=>{
    const f=k.face(x,z,yaw);
    f.box(0,3.134,0,span,.239,.388,m.chalk);
    for(const s of both) {
      f.box(0,3.152,s*.211,span,.109,.075,m.wall);
      f.box(0,3.086,s*.195,span,.031,.047,m.gilt);
    }
  };
  for(const z of [9.62,14.53,19.44]) {
    for(const x of [-7.773,-2.671,2.671,7.773]) pier(k,x,z);
    const left=z<10?-10.446:-8.374;
    row((south(z)+left)/2,z,south(z)-left);
  }
  for (const x of [-7.773,-2.671,2.671,7.773]) {
    let start=2.867;
    for (const end of [9.427,14.337,19.247,21.59]) {
      row(x,(start+end)/2,end-start,pi/2);
      start=end+.386;
    }
  }
  // Pendant points sit below the coffer beds. Short lines of recessed
  // warm lamps are attached to the ribs, not suspended in mid-air.
  for (const x of [-5.222,0,5.222,11.669]) for (const z of [9.62,14.53,19.44]) {
    for (const s of both) spot(x+s*1.204,3.014,z);
  }
  for (const x of [-5.19,0,5.19]) {
    box(x,3.231,3.233,4.681,.048,.087,m.olive);
    for(const s of both) spot(x+s*1.062,3.205,3.233,.723);
  }
}

export function diningRoom(k: Room) {
  parquet(k);
  shell(k);
  windows(k);
  coffers(k);
}
