import { localFace, type Face } from './space-shanghai-block';
import { east, office as y, pair, pi, type Bright } from './space-shanghai-bund-bright-kit';
import { planter } from './space-shanghai-bund-bright-hall';

// Each desk looks along one of the two window walls. Reuse the survey
// coordinates for the partition joints so no rail crosses the view bays.
const meetingBack=-10.557;
const azimuth=Math.atan2(east(1,0)[2]-east(0,0)[2],east(1,0)[0]-east(0,0)[0]);
function seat(k: Bright, f: Face, guest=false) {
  const {m,rect}=k;
  const upholstery=guest?m.leather:m.ink;
  const top=y+.457;
  k.foot(f(0,y),.479);
  rect(upholstery,f,0,top,0,.507,.091,.493);
  m.silver.strut(f(0,y+.074,0),f(0,top,0),.061,6);
  for (let i=0;i<5;i++) {
    const t=i*2*pi/5;
    m.ink.strut(f(0,y+.103,0),f(.314*Math.cos(t),y+.018,.314*Math.sin(t)),.036);
  }
  for (const s of pair) {
    m.ink.strut(f(s*.242,top-.051,-.091),f(s*.242,top+.183,-.124),.033);
    rect(m.ink,f,s*.242,top+.183,-.065,.043,.039,.243);
  }
  const h=guest?.408:.573;
  for (const s of pair) {
    const a=f(.236*s,top+.044,-.208), b=f(.254*s,top+h,-.296);
    const c=f(0,top+h,-.357), d=f(0,top+.044,-.278);
    // Mesh on a bowed support, with a rolled upper rail.
    const back=guest?m.leather:m.fabric;
    back.quad(a,b,c,d);
    m.ink.chain([a,b,c],.039);
  }
}

function workstation(k: Bright, u: number, z: number, s: number, n: number) {
  const {m,rect,pane}=k;
  const [x,,v]=east(u,0,z);
  const f=localFace(x,v,azimuth-s*pi/2);
  const [cx,,cz]=f(0,0,.963);
  seat(k,localFace(cx,cz,azimuth+s*pi/2+.054*Math.sin(n)));
  k.foot(f(-.476,y,.414),.529);
  rect(m.linen,f,-.476,y+.316,.414,.346,.629,.523);
  rect(m.silver,f,-.474,y+.581,.689,.191,.034,.054);
  rect(m.shadow,f,-.472,y+.389,.681,.323,.012,.013);
  rect(m.ink,f,0,y+.753,.448,.485,.017,.187);
  rect(m.ink,f,0,y+.764,.164,.224,.031,.164);
  m.silver.strut(f(0,y+.769,.163),f(0,y+1.039,.137),.047);
  rect(m.ink,f,0,y+1.071,.134,.581,.356,.051);
  if (n%4) {
    pane(m.glassBlue,f,-.269,.269,y+.928,y+1.221,.161);
    pane(m.white,f,-.251,-.106,y+.95,y+1.179,.163);
    for (let j=0;j<4;j++) {
      const h=y+1.154-.052*j;
      pane(j===2?m.cove:m.sill,f,-.078,.225-.054*j,h,h+.016,.164);
    }
  }
}

function studio(k: Bright) {
  const {m,rect}=k;
  const z=-4.264;
  for (const [row,u] of [-7.686,-3.746,.194].entries()) {
    rect(m.linen,east,u,y+.712,z,1.496,.067,4.453);
    for (const p of pair) {
      rect(m.white,east,u,y+.359,z+p*2.133,1.463,.688,.079);
      rect(m.silver,east,u+p*.634,y+.035,z+p*2.133,.209,.064,.119);
    }
    for (let j=0;j<3;j++) {
      const d = z+(j-1)*1.473;
      rect(m.leather,east,u,y+.887,d,.04,.272,1.383);
      rect(m.silver,east,u,y+.822,d,.056,.069,1.425);
      for (const s of pair) workstation(k,u,d,s,2*j+row+(s>0?1:0));
    }
  }
  for (let i=0;i<=22;i++) {
    const u=-10.642+.944*i;
    m.sill.strut(east(u,y+2.72,-9.701),east(u,y+2.72,-.343),.018);
  }
  for (let j=0;j<14;j++) {
    const z=-.474-j*.708;
    m.sill.strut(east(-10.642,y+2.721,z),east(10.648,y+2.721,z),.019);
  }
  for (const u of [-10.642,10.648]) rect(m.white,east,u,y+2.695,-5.064,.106,.079,9.452);
  for (let i=0;i<7;i++) {
    const u=-9.226+i*2.832;
    for (const v of [-2.247,-5.079,-7.911]) {
      rect(m.lamp,east,u,y+2.69,v,.912,.044,.251);
      rect(m.sill,east,u,y+2.712,v,.923,.021,.374);
    }
    const d=-6.802;
    for (let j=0;j<4;j++) rect(m.shadow,east,u,y+2.709,d+.077*j,.756,.026,.038);
  }
  planter(k,east(-10.331,y,-1.052),1.191);
}

function meeting(k: Bright) {
  const {m,rect,pane}=k;
  const a=3.558, b=10.649;
  // Frosted side panels and a clear 1.6 m door sit in the divider between
  // the sixth and seventh window. The wall has no continuous glass at the door.
  for (const u of [a,b]) {
    const [x,,z]=east(u,0,0);
    const f=localFace(x,z,azimuth+pi/2);
    for (const [p,q] of [[meetingBack,-8.661],[-7.028,-.279]]) {
      pane(m.clear,f,p,q,y+.045,y+2.686,0);
      rect(m.ink,f,(p+q)/2,y+.056,0,q-p,.094,.104);
      rect(m.ink,f,(p+q)/2,y+2.673,0,q-p,.116,.119);
      const n=Math.ceil((q-p)/1.681);
      for (let i=0;i<=n;i++) rect(m.ink,f,p+i*(q-p)/n,y+1.35,0,.057,2.705,.087);
      for (let j=0;j<9;j++) {
        rect(m.sill,f,(p+q)/2,y+.776+j*.059,0,q-p-.046,.018,.026);
      }
    }
    rect(m.ink,f,-7.844,y+2.341,0,1.698,.054,.081);
    pane(m.clear,f,-8.658,-7.028,y+2.369,y+2.714,0);
  }
  const core=(a+b)/2;
  rect(m.linen,east,core,y+1.369,meetingBack,b-a,2.742,.185);
  rect(m.ink,east,core,y+1.486,-10.442,2.788,1.422,.083);
  pane(m.glassBlue,east,core-1.326,core+1.326,y+.858,y+2.117,-10.398);
  for (let i=0;i<8;i++) {
    const u=core-1.16+i*.305;
    pane(m.cove,east,u,u+.156,y+.969,y+1.121+i*.086,-10.384);
  }
  rect(m.wood,east,core,y+.735,-4.605,1.568,.075,4.679);
  rect(m.linen,east,core,y+.778,-4.605,1.49,.026,4.566);
  for (const d of [-3.16,-6.037]) {
    k.foot(east(core,y,d),.76);
    rect(m.bronze,east,core,y+.352,d,.929,.699,.189);
    rect(m.ink,east,core,y+.807,d,.207,.027,.387);
  }
  for (const s of pair) for (let i=0;i<4;i++) {
    const z=-3.021-1.083*i;
    const [x,,v]=east(core+s*1.206,0,z);
    seat(k,localFace(x,v,azimuth+s*pi/2),true);
    rect(m.white,east,core+s*.512,y+.804,z,.236,.018,.341);
    rect(m.ink,east,core+s*.489,y+.82,z+.132,.176,.018,.021);
  }
  planter(k,east(9.969,y,-1.166),1.327);
}

function core(k: Bright) {
  const {m,box,sign}=k;
  box(m.white,7.546,y+1.346,-.594,9.462,2.778,9.864);
  for (const s of pair) {
    const z=-.594+s*4.961;
    for (const x of [4.697,7.567,10.437]) {
      box(m.wood,x,y+1.133,z,1.788,2.312,.176);
      for (const d of pair) box(m.silver,x+d*.363,y+1.066,z+s*.119,.713,2.151,.102);
      box(m.ink,x,y+2.346,z+s*.114,.452,.166,.116);
      box(m.cove,x,y+2.347,z+s*.181,.189,.064,.038);
      box(m.bronze,x+.968,y+1.056,z,.099,.294,.089);
    }
    box(m.lamp,7.451,y+2.673,z+s*1.474,8.937,.081,.164);
  }
  const side=localFace(12.303,-.594,-pi/2);
  k.rect(m.linen,side,0,y+1.346,0,9.849,2.76,.143);
  sign(m.wood,side,'25',[2.811,y+1.531,.088],.901,.622);
  for (let i=0;i<16;i++) {
    k.rect(m.wood,side,-3.073+i*.191,y+1.352,.116,.064,2.678,.099);
  }
  box(m.wood,15.292,y+.447,-2.039,1.007,.897,3.576);
  box(m.white,15.302,y+.897,-2.033,1.13,.092,3.652);
  box(m.linen,15.664,y+1.032,-1.911,.243,.23,3.469);
  planter(k,[15.314,y,-4.498],1.371);
  // A pair of low cabinets and glass meeting rooms facing the city.
  for (const x of [2.486,7.266]) {
    box(m.white,x,y+.411,9.833,4.32,.822,.638);
    box(m.linen,x,y+.854,9.833,4.42,.083,.662);
    for (let i=-2;i<=2;i++) box(m.silver,x+i*.847,y+.566,9.489,.312,.044,.041);
    for (let i=0;i<6;i++) box(i%2?m.fabric:m.leather,x-1.636+i*.159,y+1.076,9.847,.126,.361,.337);
  }
  for (const x of [5.621,11.683,17.745]) {
    box(m.linen,x,y+.373,-11.103,3.846,.753,1.437);
    box(m.wood,x,y+.762,-11.103,3.977,.071,1.526);
    box(m.cove,x,y+2.686,-11.103,3.491,.076,.287);
    for (const s of pair) for (const d of pair) {
      box(m.fabric,x+d*.991,y+.238,-11.103+s*1.14,.649,.484,.523);
      box(m.leather,x+d*.991,y+.696,-11.103+s*1.339,.648,.459,.119);
    }
  }
  // Stop the north partition inside the diagonal conference wall.
  const z=-8.046, x=10.989;
  const n=localFace(x,z,0);
  const [px,,pz]=east(0,0,meetingBack);
  const meetingJoint=px+(z-pz)/Math.tan(azimuth)-x;
  for (const [a,b] of [[-9.42,-2.892],[-1.218,meetingJoint]]) {
    k.pane(m.clear,n,a,b,y,y+2.731,0);
    const count=Math.ceil((b-a)/1.67);
    for (let i=0;i<=count;i++) k.rect(m.ink,n,a+(b-a)*i/count,y+1.365,0,.064,2.729,.102);
    k.rect(m.ink,n,(a+b)/2,y+.074,0,b-a,.146,.113);
  }
  for (const z of [-5.618,-2.798,.022,2.842,5.662,8.482]) {
    box(m.lamp,1.306,y+2.706,z,1.558,.04,.266);
  }
}

export function brightOffice(k: Bright) {
  studio(k);
  meeting(k);
  core(k);
}
