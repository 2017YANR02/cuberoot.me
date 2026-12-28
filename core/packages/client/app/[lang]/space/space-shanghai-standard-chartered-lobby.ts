import { localFace } from './space-shanghai-block';
import { foyer as floor, pair, pi, south, spring, type Kit } from './space-shanghai-standard-chartered-kit';
import { lifts, partition } from './space-shanghai-standard-chartered-common';
import { cluster, pot } from './space-shanghai-standard-chartered-garden';
import { characters, ribbonMark } from './space-shanghai-standard-chartered-signs';
import { plate } from './space-shanghai-standard-chartered-shaft';

const mezzanine=floor+4.37;
const crown=spring-.434;

function stoneTiles(k: Kit) {
  const { m,slab }=k;
  // A staggered polished inlay sits just over the continuous walking
  // surface. Keep the lowest edge of the outer drum free of floor decals.
  slab(m.marble,plate,floor-.065,floor+.005);
  for(let j=-19;j<19;j++) {
    const x=j*.903;
    for(let i=-5;i<=5;i++) {
      const u=.631*Math.sin(17.664*j), z=u+i*2.577, t=(j+5*i+78)%7;
      const h=floor+.012;
      const tile=t===0||t===2?m.maple:t===3?m.sill:t===5?m.ground:m.marble;
      tile.quad([x,h,z-1.279],[x,h,z+1.279],[x+.895,h,z+1.279],[x+.895,h,z-1.279],x,z,x+.895,z+2.558);
    }
  }
  for (const s of pair) {
    k.box(m.ink,0,floor+.02,s*14.246,6.002,.015,1.624);
    for(const t of pair) k.box(m.alloy,t*3.047,floor+.02,s*14.246,.057,.024,1.622);
  }
}

function frontDesk(k: Kit) {
  const {m,box,round,print}=k;
  // Offset blades let the glazed lift hall stay visible between the
  // visitor desk and the media wall. The right lane is extra wide.
  const x=-4.653;
  box(m.mullion,x,floor+1.361,6.274,5.062,2.714,.163);
  box(m.ink,x,floor+.481,7.666,4.977,.956,.746);
  box(m.marble,x,floor+.999,7.673,5.137,.11,.846);
  box(m.amber,x,floor+.087,8.066,4.941,.061,.058);
  for(let i=0;i<42;i++) {
    const u=x-2.469+i*.12;
    box(m.walnut,u,floor+.548,8.047,.069,.902,.165);
    box(i%4?m.walnut:m.brass,u,(floor+2.23+crown)/2,6.519,.088,crown-floor-2.23,.35);
  }
  characters(k,m.alloy,south,[x+.647,floor+2.877,6.789],.298,.347,true,.035);
  ribbonMark(k,south,[x+1.977,floor+2.821,6.789],.484);
  print(m.paint,south,'Standard Chartered Tower',[x+.656,floor+2.599,6.799],2.076,.121);
  // Spray of orchids above the walnut counter.
  round(m.ink,x-.633,7.692,floor+1.056,floor+1.208,.128,.101,9);
  cluster(k,x-.633,floor+1.191,7.692,.193,.244,7);
  for(let j=0;j<5;j++) {
    const u=x-.755+j*.056, y=floor+1.47+.101*Math.sin(j*.917), z=7.631+.057*(j%3);
    m.herb.strut([x-.633,floor+1.182,7.692],[u,y,z],.012);
    for(const s of pair) m.red.triangle([u,y,z],[u+.065*s,y+.037,z+.009],[u+.029*s,y+.067,z+.026]);
  }
  // Counter hardware sits just below the main sign, seen from the door.
  box(m.ink,x-1.724,floor+1.211,7.623,.478,.259,.046);
  box(m.sill,x-1.723,floor+1.122,7.668,.051,.162,.089);
  box(m.sill,x-1.724,floor+1.07,7.669,.284,.029,.157);
  box(m.mullion,x+1.646,floor+1.068,7.763,.452,.031,.311);
  box(m.paint,x+1.641,floor+1.094,7.762,.376,.022,.254);
  m.brass.strut([x+1.587,floor+1.11,7.729],[x+1.701,floor+1.11,7.817],.014);
  box(m.ink,4.567,floor+4.69,6.354,5.078,9.313,.368);
  for (let i=0;i<36;i++) box(m.walnut,2.116+i*.141,floor+5.995,6.579,.088,11.046,.127);
  box(m.ink,4.573,floor+2.44,6.678,4.864,2.349,.184);
  // A low-resolution art wall with the river profile between two ridges.
  box(m.navy,4.56,floor+2.441,6.802,4.729,2.187,.083);
  for(let i=0;i<32;i++) {
    const u=2.363+i*.141, h=.361+(.821+.326*Math.cos(i*.496))*Math.abs(Math.sin(i*1.117));
    const mat=i%3===0?m.sill:m.blue;
    k.sheet(mat,south,u,floor+1.454,6.856,.119,floor+1.454+h);
    k.sheet(m.lamp,south,u,floor+1.457+h*.47,6.871,.079,floor+1.494+h*.47);
  }
  box(m.alloy,4.579,floor+1.436,6.884,4.692,.079,.041);
  for(const x of [-1.749,-.706,.706,1.749]) {
    box(m.sill,x,floor+.443,7.183,.186,.89,1.389);
    box(m.ink,x,floor+.908,7.183,.213,.084,1.431);
    box(m.lime,x,floor+.963,7.634,.109,.029,.171);
    box(m.clear,x+.129,floor+.698,7.169,.021,.565,.496);
    box(m.lamp,x,floor+1.027,7.224,.163,.111,.159);
  }
  for(const s of pair) {
    box(m.alloy,s*1.841,floor+5.826,6.295,.281,11.643,.348);
    box(m.sill,s*1.936,floor+5.767,6.479,.102,11.516,.104);
  }
  box(m.sill,0,floor+3.879,6.197,3.69,.26,.632);
  for(const y of [floor+5.468,floor+9.033]) box(m.alloy,0,y,6.357,3.72,.142,.165);
}

function branch(k: Kit) {
  const {m,box,panel,sheet,round,print}=k;
  // On the left when entering from Century Avenue, a bank frontage
  // extending around the first corner of the gallery.
  const f=localFace(-11.247,9.66,-pi/2), z=9.66;
  panel(m.navy,f,0,floor+1.834,-.235,10.583,3.671,.419);
  for(const s of pair) {
    const x=s*3.336;
    panel(m.paint,f,x,floor+1.497,.026,3.112,2.943,.176);
    sheet(m.canopy,f,x,floor+.134,.145,2.943,floor+2.914);
    panel(m.mullion,f,x,floor+.128,.209,2.953,.104,.112);
    panel(m.maple,f,x,floor+.745,.241,2.554,1.21,.304);
    panel(m.marble,f,x,floor+1.381,.256,2.621,.106,.346);
    panel(m.navy,f,x,floor+1.884,.188,.791,.621,.143);
    panel(m.blue,f,x,floor+1.881,.276,.638,.467,.048);
    panel(m.lime,f,x-.012,floor+1.937,.318,.551,.061,.044);
  }
  panel(m.sill,f,0,floor+1.536,.024,3.556,3.033,.089);
  sheet(m.canopy,f,0,floor+.039,.145,3.493,floor+3.016);
  for(const u of [-1.702,0,1.702]) panel(m.alloy,f,u,floor+1.512,.181,.073,3.011,.092);
  for (const s of pair) panel(m.ink,f,s*.177,floor+1.169,.244,.046,.754,.076);
  panel(m.navy,f,0,floor+3.566,.197,10.603,1.022,.286);
  characters(k,m.paint,f,[3.747,floor+3.568,.374],.421,.569,false,.042);
  ribbonMark(k,f,[-4.339,floor+3.571,.377],.845,.04);
  print(m.lamp,f,'standard chartered',[-2.528,floor+3.577,.373],2.838,.263);
  for(const s of pair) pot(k,-10.301,floor+.012,z+s*4.231,1.466);
  box(m.ink,-15.682,floor+1.993,4.263,9.044,4.012,.191);
  box(m.sill,-15.672,floor+2.168,14.923,9.124,4.329,.216);
  box(m.navy,-15.682,floor+1.651,4.381,8.88,3.012,.135);
  for (let i=0;i<12;i++) box(m.walnut,-19.705+i*.722,floor+1.574,4.536,.074,2.846,.31);
  box(m.mullion,-15.628,mezzanine-.423,z,9.288,.846,10.781);
  for(const h of [mezzanine+.041,mezzanine+1.1]) box(m.alloy,-11.01,h,z,.081,.073,10.626);
  sheet(m.clear,f,0,mezzanine,.216,10.56,mezzanine+1.095);
  for(const x of [-17.68,-14.489]) {
    round(m.mullion,x,9.56,mezzanine,mezzanine+.822,.619,.262,9);
    round(m.maple,x,9.56,mezzanine+.817,mezzanine+.916,.677,.677,10);
    pot(k,x,mezzanine+.916,9.56,.493);
  }
}

function cafe(k: Kit) {
  const {m,box,panel,sheet,print,round}=k;
  const f=localFace(12.834,-4.89,pi/2);
  panel(m.walnut,f,0,floor+2.108,-.217,11.22,4.217,.447);
  panel(m.sill,f,0,floor+2.104,.026,10.108,3.914,.135);
  panel(m.ink,f,0,floor+1.546,.135,9.134,2.948,.114);
  panel(m.navy,f,0,floor+1.494,.216,8.63,2.781,.08);
  sheet(m.canopy,f,0,floor+.007,.311,8.683,floor+2.931);
  print(m.paint,f,'COFFEE',[0,floor+3.472,.117],2.614,.403);
  for (let i=-2;i<=2;i++) {
    panel(m.maple,f,i*1.614,floor+1.722,.349,1.577,.051,.166);
    panel(m.amber,f,i*1.614,floor+1.694,.404,1.487,.021,.041);
    for(let j=0;j<3;j++) panel(i%2?m.paint:m.brass,f,i*1.614+(j-1)*.334,floor+1.837,.376,.173,.197,.126);
  }
  panel(m.walnut,f,0,floor+.499,1.49,7.811,.984,.812);
  panel(m.marble,f,0,floor+1.017,1.488,7.984,.131,.876);
  panel(m.amber,f,0,floor+.118,1.922,7.724,.043,.062);
  for(const s of pair) {
    box(m.mullion,11.426,floor+1.294,-4.89+s*2.715,.529,.438,1.201);
    const z=-4.89+s*2.716;
    // Two espresso groups face the central aisle. The outgoing counter
    // has a lower black tray with cups beneath the hot water spouts.
    box(m.ink,11.121,floor+1.146,z,.264,.114,1.153);
    box(m.alloy,11.122,floor+1.413,z,.096,.157,1.173);
    box(m.ink,11.075,floor+1.439,z,.021,.057,1.033);
    for (const e of pair) {
      const v=z+e*.285;
      round(m.alloy,11.125,v,floor+1.302,floor+1.372,.055,.045,7);
      round(m.paint,11.091,v,floor+1.201,floor+1.276,.062,.042,8);
      round(m.walnut,11.091,v,floor+1.275,floor+1.283,.052,.057,8);
      box(m.lamp,11.062,floor+1.436,v,.013,.021,.069);
    }
    for(let j=0;j<4;j++) round(m.paint,11.452,z+(j-1.5)*.229,floor+1.511,floor+1.62,.061,.079,8);
    round(m.mullion,11.547,-4.89+s*5.84,floor,mezzanine,.681,.683,16);
    pot(k,10.414,floor+.015,-4.89+s*5.898,1.382);
  }
  panel(m.ink,f,0,floor+1.096,1.673,1.395,.047,.392);
  for (let i=-2;i<=2;i++) {
    const p=f(i*.278,floor+1.121,1.673);
    round(m.walnut,p[0],p[2],p[1],p[1]+.123,.063,.051,8);
    round(m.paint,p[0],p[2],p[1]+.12,p[1]+.139,.068,.073,8);
  }
  box(m.satin,16.008,mezzanine-.284,-4.877,8.596,.568,13.991);
  for (const s of pair) box(m.walnut,16.507,floor+1.984,-4.89+s*5.585,7.443,3.971,.188);
  for(let i=0;i<5;i++) {
    const z=-10.386+i*2.713;
    round(m.ink,11.956,z,mezzanine-.403,mezzanine-.261,.159,.157,8);
    round(m.lamp,11.956,z,mezzanine-.417,mezzanine-.393,.131,.131,8);
  }
}

function overhead(k: Kit) {
  const {m,box,round}=k;
  box(m.paint,0,crown-.096,0,38.67,.191,31.139);
  box(m.paint,0,crown-.104,16.811,20.321,.218,2.546);
  box(m.paint,0,crown-.107,-16.787,20.26,.214,2.517);
  box(m.mullion,0,(crown+floor+3.771)/2,0,14.216,crown-floor-3.771,12.415);
  for (const s of pair) {
    box(m.walnut,s*7.179,(crown+floor)/2,0,.174,crown-floor,12.371);
    box(m.mullion,s*4.677,crown-1.863,6.252,4.991,3.625,.092);
    for(let j=-3;j<=3;j++) box(m.ink,s*7.277,(crown+floor)/2,j*1.66,.027,crown-floor-.056,.056);
    for(const x of [-8.693,8.693]) round(m.mullion,x,s*12.904,floor,crown,.605,.619,20);
    for(let i=-2;i<=2;i++) {
      const x=i*6.547;
      for(const z of [7.494,10.58,13.661]) {
        box(m.sill,x,crown-.278,s*z,4.872,.188,1.137);
        box(m.lamp,x,crown-.389,s*z,4.629,.033,.942);
      }
    }
    for(let j=-3;j<=3;j++) box(m.amber,s*9.031,crown-.228,j*3.313,.079,.057,3.287);
    // Guarded upper gallery overlooking the tall banking room.
    box(m.paint,s*17.678,mezzanine+4.481,0,4.411,.682,30.748);
    partition(k,s*15.522,0,mezzanine+4.807,1.051,30.587,pi/2);
    box(m.amber,s*15.449,mezzanine+4.287,0,.076,.068,30.64);
  }
}

export function lobby(k: Kit) {
  stoneTiles(k);
  overhead(k);
  lifts(k,floor,false);
  frontDesk(k);
  branch(k);
  cafe(k);
}
