import { type Frame, type Kit, halfX, halfZ, grade, pi, signs, lobbyHeight } from './space-shanghai-pudong-porsche-kit';
import { letters } from './space-shanghai-pudong-porsche-facade';
import { liftBank, monitors, planter, roundTable, settee } from './space-shanghai-pudong-porsche-furniture';

// A flush accessible passage between the drums remains open in both directions.
// Glass is confined to the two end arcs and the three pivoting leaves.
function drum({m}: Kit, f: Frame) {
  const radius=1.82;
  f.disk(m.black,0,.011,0,radius+.137,.026,32);
  f.disk(m.chrome,0,.029,0,radius+.064,.015,32);
  f.disk(m.rug,0,.042,0,radius-.065,.018,32);
  f.disk(m.chrome,0,3.221,0,radius+.09,.327,32);
  f.disk(m.edge,0,3.382,0,radius+.126,.089,32);
  f.disk(m.edge,0,3.07,0,radius+.123,.059,32);
  f.disk(m.lamp,0,3.031,0,radius-.158,.045,32);
  f.disk(m.graphite,0,1.54,0,.096,3.064);
  for (const s of signs) {
    const a=f.at(0,0,0,s===1?0:pi);
    const xy=(i:number) => {
      const t=(i/10-.5)*1.5;
      return [radius*Math.cos(t), radius*Math.sin(t)] as const;
    };
    for (let i=0; i<=10; i++) {
      const [x,z]=xy(i);
      if (i===0 || i===10) a.line(m.edge,[x,.037,z],[x,3.091,z],.079,6);
      if (!i) continue;
      const [u,v]=xy(i-1);
      m.clear.quad(a.p(x,.056,z),a.p(x,3.059,z),a.p(u,3.059,v),a.p(u,.056,v));
      a.line(m.chrome,[x,.104,z],[u,.104,v],.083);
      a.line(m.edge,[x,.961,z],[u,.961,v],.033);
    }
  }
  for (let j=0; j<3; j++) {
    const vane=f.at(0,0,0,.52+j*2*pi/3);
    vane.panel(m.clear,.085,radius-.084,.139,3.018);
    vane.box(m.chrome,radius-.073,1.595,0,.036,2.935,.049);
    vane.box(m.chrome,radius/2,.136,0,radius-.11,.092,.047);
    vane.box(m.edge,radius/2,.971,.048,radius-.148,.052,.039);
  }
}

function doors(k: Kit, f: Frame) {
  const {m} = k;
  const edge=(halfZ-.72)*2/7;
  const center=3.985;
  for (const s of signs) {
    drum(k,f.at(s*center,0,0));
    for (const [lo,hi] of [[1.21,center-1.82],[center+1.82,edge]]) {
      const u=(lo+hi)*s/2;
      f.panel(m.clear,u-(hi-lo)/2,u+(hi-lo)/2,.11,3.4);
      f.box(m.chrome,u,.055,.018,hi-lo-.009,.11,.17);
      f.box(m.edge,u,.96,.039,hi-lo-.004,.04,.038);
    }
    for (const u of [1.21,center-1.82,center+1.82]) f.box(m.chrome,u*s,1.69,0,.1,3.38,.157);
    // Pair of swing doors held against the side lights.
    const side=f.at(1.189*s,0,.066,pi/2-s*.069);
    side.panel(m.clear,.035,1.164,.075,3.17);
    side.box(m.chrome,.602,.101,0,1.152,.092,.045);
    side.box(m.chrome,1.16,1.607,0,.046,3.089,.045);
    side.line(m.edge,[1.004,.589,.071],[1.004,1.682,.071],.043,8);
    for (const h of [.623,1.64]) side.line(m.edge,[1.004,h,.02],[1.004,h,.086],.037,6);
  }
  f.box(m.graphite,0,3.305,.021,2.417,.178,.265);
  f.box(m.glow,0,3.239,.154,2.032,.043,.039);
  f.box(m.graphite,0,3.835,.057,2*edge,.914,.227);
  f.box(m.chrome,0,3.414,.155,2*edge,.11,.119);
  letters(f,m.neon,0,3.88,.172,4.943,.452,.068);
  f.box(m.rug,0,.017,-1.41,2.54,.041,2.26);
}

function forecourt(k: Kit, f: Frame) {
  const {m}=k;
  // Stop before the common plaza. No deck, structure or collision is
  // introduced at the other two towers or beyond the mall boundary.
  f.box(m.tile,0,-.134,5.33,37.26,.268,10.66);
  for (const s of signs) {
    f.box(m.black,s*18.59,.009,5.43,.151,.024,10.366);
    f.box(m.black,s*9.32,.007,5.43,.086,.021,10.366);
    for(let j=0;j<4;j++) {
      const u=s*(10.59+2.22*j);
      for(let i=0;i<4;i++) {
        const tile=f.at(u+(j%2===0?.426:-.426),0,1.81+i*2.163);
        tile.box(m.black,0,.006,0,1.02,.015,1.058);
      }
    }
    for(const u of [2.6,5.3,8,10.7,13.4,16.1]) {
      const post=f.at(u*s,0,9.2);
      post.disk(m.chrome,0,.357,0,.091,.714,10);
      post.disk(m.edge,0,.74,0,.102,.059,10);
      post.disk(m.glow,0,.653,0,.097,.036,10);
    }
    for (const u of [9.97,15.92]) {
      const bed=f.at(s*u,0,2.01);
      bed.rounded(m.black,0,.283,0,2.64,.564,1.302,.241);
      bed.rounded(m.leaf,0,.592,0,2.49,.088,1.174,.171);
      for (let j=-2; j<=2; j++) {
        const bush=bed.at(j*.465,.603,0,j*.536);
        for (let i=0;i<9;i++) {
          const leaf=bush.at(0,0,0,2.399*i);
          m.leaf.triangle(leaf.p(0,0,-.151),leaf.p(.343,.353+.072*(i%4),.063),leaf.p(0,0,.16));
        }
      }
    }
  }
  for (let i=-6;i<=6;i++) for (let j=0;j<7;j++) {
    if ((i+j)%2!==0) continue;
    f.box(m.black,i*1.358,.006,.677+j*1.352,1.342,.016,1.336);
  }
  f.box(m.chrome,0,.007,10.176,36.67,.022,.19);
  for (const v of [10.144,10.212]) f.box(m.ink,0,.021,v,36.5,.016,.014);
  // The projecting steel comb carries a glazed canopy and downlights.
  for (let i=-7;i<=7;i++) {
    const u=i*1.461;
    f.box(m.chrome,u,4.669,3.035,.145,.307,6.31);
    f.box(m.edge,u,4.523,3.068,.232,.075,6.36);
    if (i%2===0) for (const v of [.85,2.612,4.373,5.765]) {
      f.disk(m.graphite,u,4.474,v,.104,.049,8);
      f.disk(m.lamp,u,4.439,v,.082,.027,8);
    }
    if (i===7) continue;
    for (let j=0; j<3; j++) {
      const a=u+.09, b=u+1.371, near=6.112-2*j, far=near-1.928;
      m.clear.quad(f.p(a,4.815,far),f.p(a,4.815,near),f.p(b,4.815,near),f.p(b,4.815,far));
    }
  }
  for (const v of [.135,2.142,4.148,6.173]) {
    f.box(m.silver,0,4.824,v,20.68,.12,.122);
    f.box(m.lamp,0,4.461,v,20.62,.042,.041);
  }
  f.box(m.edge,0,4.646,6.3,20.835,.426,.155);
  f.box(m.graphite,0,4.694,6.381,20.6,.097,.023);
  for (const s of signs) {
    f.box(m.chrome,s*10.334,4.637,3.07,.19,.412,6.458);
    for (const u of [2,5]) {
      const a=s*1.461*u;
      f.line(m.chrome,[a,7.216,-.027],[a,4.855,5.58],.078,8);
      f.box(m.edge,a,7.225,.073,.224,.35,.245);
    }
  }
}

function atrium(k: Kit) {
  const {m} = k, a=k.frame(0,grade,0);
  const W=halfX-.72, D=halfZ-.72, h=lobbyHeight;
  a.box(m.stone,0,-.13,0,2*W,.26,2*D);
  a.box(m.ceiling,0,h+.24,0,2*W+.53,.48,2*D+.53);
  liftBank(k,a,true);
  for (const s of signs) {
    for (const j of signs) {
      for (const z of [9.97,21.76]) {
        const post=a.at(s*16.72,0,j*z);
        post.disk(m.stone,0,h/2,0,.57,h,18);
        post.disk(m.chrome,0,.159,0,.598,.325,18);
        post.disk(m.edge,0,h-.152,0,.689,.304,18);
        post.disk(m.lamp,0,h-.326,0,.642,.053,18);
      }
      a.box(m.black,s*7.739,.013,j*9.11,.12,.028,12.872);
      a.box(m.chrome,s*16.741,.007,j*12.031,.056,.021,23.521);
    }
    for (const x of [9.11,11.8,14.41,17.91]) {
      a.box(m.graphite,x*s,h-.043,0,.189,.086,49.82);
      a.box(m.lamp,x*s,h-.094,0,.081,.029,49.309);
    }
    // The second-floor side wings flank the full-height lobby.
    const wing=a.at(0,0,s*16.8,s>0?pi:0);
    wing.box(m.stone,0,2.551,-3.613,19.1,5.12,7.048);
    wing.box(m.timber,0,2.478,-.051,18.871,4.859,.089);
    for (let j=-12; j<=12; j++) wing.box(m.chrome,j*.743,2.53,.022,.038,4.88,.094);
    wing.box(m.ink,0,.104,.043,18.93,.209,.116);
    wing.box(m.edge,0,5.196,-5.312,37.51,.4,10.53);
    wing.box(m.lamp,0,4.979,-.331,35.226,.052,.081);
    wing.panel(m.clear,-18.5,18.5,5.388,6.53,-.21);
    wing.box(m.chrome,0,6.53,-.21,37.08,.058,.094);
    for(let j=-10;j<=10;j++)wing.box(m.chrome,j*1.82,5.905,-.215,.046,1.12,.052);
    wing.box(m.stone,0,7.63,-6.21,21.88,4.47,6.66);
    for (const x of [-15.16,15.16]) wing.box(m.lamp,x,h-.094,-5.314,.077,.043,10.418);
    for (const x of [-12.22,12.22]) {
      const lounge=wing.at(x,0,-1.47,x<0?-pi/2:pi/2);
      settee(k,lounge,2.649,m.fabric,false);
      roundTable(k,lounge.at(0,0,1.239),.507,m.timber);
      planter(k,wing.at(x,0,-3.59),.394,1.57);
    }
  }
  // Reception and paired optical gates sit off the clear line between
  // the accessible entrance, through lobby and lift bank.
  const counter=a.at(11.29,0,-7.16,-pi/2);
  counter.rounded(m.black,0,.116,0,6.49,.226,.916,.24);
  counter.rounded(m.stone,0,.604,0,6.733,.789,1.055,.267);
  counter.rounded(m.chrome,0,1.016,0,6.75,.047,1.061,.26);
  counter.box(m.lamp,0,.265,.528,6.192,.035,.02);
  for(const u of [-1.72,1.63])monitors(k,counter.at(u,1.042,0,pi),false);
  for(const s of signs) {
    planter(k,counter.at(s*3.901,0,-.083),.323,1.39);
    for (const z of [.657,1.965]) {
      const gate=a.at(8.74,0,s*z);
      gate.rounded(m.chrome,0,.486,0,1.287,.972,.192,.086);
      gate.rounded(m.ink,0,.994,0,1.321,.054,.205,.068);
      gate.box(m.glow,.459,1.026,0,.099,.016,.079);
      gate.panel(m.clear,-.372,.372,.274,1.144,-s*.115);
    }
    const face=a.at(s*7.662,0,0,-s*pi/2);
    for (const j of signs) {
      face.box(m.chrome,j*7.891,3.514,.034,10.382,.073,.109);
      face.box(m.graphite,j*7.892,6.631,.032,10.407,.062,.123);
      for (let i=0;i<7;i++) face.box(m.silver,j*(3.052+1.547*i),4.932,.022,.031,9.597,.073);
    }
    face.text(m.ink,'3',0,5.222,.099,1.31,1.645,.048);
    for (const z of [-13.858,13.858]) planter(k,a.at(10.33*s,0,z),.634,2.91);
  }
  const bench=a.at(10.091,0,7.307,-pi/2);
  settee(k,bench,3.021,m.rug);roundTable(k,bench.at(0,0,1.413),.48,m.stone);
  for (const z of [-6.94,6.94]) {
    const bench=a.at(-10.771,0,z,pi/2);
    settee(k,bench,3.713,m.fabric,false);
    roundTable(k,bench.at(0,0,1.384),.606,m.chrome);
  }
}

export function hall(k: Kit) {
  const east=k.frame(halfX-.72,grade,0,-pi/2);
  forecourt(k,east);
  doors(k,east);
  atrium(k);
}
