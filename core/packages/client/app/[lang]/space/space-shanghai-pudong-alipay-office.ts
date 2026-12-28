import { both, half, depth, office as y, quarter, type Alipay, type Draft } from './space-shanghai-pudong-alipay-kit';
import { bench, ficus, laptop, lifts } from './space-shanghai-pudong-alipay-fittings';

// Representative workplace on the upper occupied floor. Clear perimeter
// glazing is part of the facade and is not covered by the office finishes.
function chair(k: Alipay, f: Draft, task: boolean) {
  const { m } = k;
  const { box, bar, quad } = f;
  box(m.ink,0,y+.286,0,.067,.384,.067);
  for (let i=0;i<5;i++) {
    const arm = f.sub(0,0,i*1.256637);
    arm.bar(m.sill,[0,y+.119,0],[.311,y+.064,0],.042);
    arm.box(m.ink,.308,y+.031,0,.068,.062,.049);
  }
  box(m.ink,0,y+.463,0,.477,.094,.454);
  // The back is a curved mesh suspended between the back posts.
  for (const s of both) {
    bar(m.sill,[.244*s,y+.449,-.171],[.211*s,y+.971,-.257],.029);
    const back: typeof quad = s>0 ? quad : (p,a,b,c,d) => quad(p,d,c,b,a);
    back(m.felt,[0,y+.536,-.248],[s*.234,y+.532,-.191],[s*.217,y+.952,-.25],[0,y+.972,-.312]);
    back(m.ink,[0,y+.969,-.32],[s*.217,y+.951,-.257],[s*.234,y+.532,-.198],[0,y+.535,-.255]);
  }
  if (task) {
    box(m.ink,0,y+1.007,-.299,.323,.127,.069);
    box(m.sill,0,y+.698,-.289,.056,.505,.048);
  }
}

function benchDesk(k: Alipay, f: Draft, variant: number) {
  const { m } = k;
  f.box(m.birch,0,y+.724,0,5.704,.078,1.61);
  f.box(m.white,0,y+.389,0,5.374,.189,.451);
  for (const x of [-2.684,0,2.684]) f.box(m.white,x,y+.363,0,.071,.696,1.468);
  for (let i=0;i<4;i++) {
    const x = -2.131+i*1.42;
    f.box(m.white,x,y+.952,0,1.384,.359,.047);
    for (const s of both) {
      const a = f.sub(x,0,s>0?0:Math.PI);
      a.box(m.ink,0,y+.944,.244,.055,.354,.067);
      a.box(m.ink,-.01,y+1.119,.216,.578,.352,.045);
      if ((i+variant+s)%3 !== 0) a.panel(variant%2?m.sea:m.sill,-.278,.257,y+.969,y+1.271,.241);
      a.box(m.sill,0,y+.78,.563,.361,.021,.124);
      chair(k,a.sub(.061*Math.sin(i+variant),1.249,Math.PI+.124*Math.cos(i*4.51+variant+s)),true);
      if (s===1 && i%2===0) {
        a.box(m.white,-.48,y+.372,.409,.361,.648,.568);
        for (const h of [.244,.517]) a.box(m.sill,-.48,y+h,.694,.329,.013,.013);
      }
    }
    const pot=f.sub(x+.533,0);
    pot.box(m.white,0,y+1.176,0,.298,.158,.183);
    pot.oval(m.fern,0,y+1.304,0,.164,.108,.104,6);
  }
}

function meeting(k: Alipay) {
  const { axes:f,m } = k;
  const t=f.sub(-20.039,-14.026);
  // West meeting room. The opening is between the glass returns,
  // with a clear path along the north side all the way to the window.
  f.panel(m.clear,-half,-15.122,y,y+3.391,-8.229);
  f.panel(m.clear,-13.234,-12.12,y,y+3.391,-8.229);
  f.panel(m.clear,-15.122,-13.234,y+2.442,y+3.391,-8.229);
  for (let i=0;i<8;i++) f.box(m.sill,-28.85+i*1.961,y+1.707,-8.229,.048,3.42,.076);
  for (const x of [-15.122,-13.234]) {
    f.box(m.metal,x,y+1.22,-8.229,.074,2.452,.135);
    f.box(m.sill,x, y+1.119,-8.14,.054,.53,.062);
  }
  f.box(m.sill,-14.177,y+2.443,-8.229,1.938,.069,.119);
  f.box(m.metal,-22.013,y+.884,-8.216,13.744,.113,.053);
  f.box(m.sill,-20.464,y+3.339,-8.215,16.784,.119,.111);
  const flank=f.sub(-12.116,-14.82,-quarter);
  flank.panel(m.clear,-6.584,6.594,y,y+3.421,0);
  for (let i=0;i<=6;i++) flank.box(m.sill,-6.555+i*2.183,y+1.69,0,.065,3.381,.079);
  flank.box(m.metal,0,y+.883,.012,13.172,.096,.051);
  flank.box(m.white,0,y+1.644,0,5.691,3.272,.166);
  flank.box(m.sea,0,y+1.498,.111,4.023,1.241,.093);
  flank.box(m.granite,0,y+1.526,-.094,4.319,1.459,.054);
  flank.box(m.metal,0,y+.767,-.129,4.46,.071,.145);
  flank.box(m.ink,.153,y+.841,-.174,.241,.039,.033);

  t.box(m.birch,0,y+.746,0,6.1,.086,1.872);
  t.box(m.white,0,y+.603,0,5.802,.226,.479);
  for (const s of both) {
    t.box(m.ink,1.989*s,y+.362,0,.278,.714,1.128);
    t.box(m.sill,0,y+.802,.556*s,1.839,.027,.093);
    for (const x of [-2.302,-.794,.794,2.302]) {
      const seat=t.sub(x,1.343*s,s>0?Math.PI:0);
      chair(k,seat,false);
      t.box(m.white,x+.13,y+.802,.688*s,.301,.019,.217);
      t.box(m.sill,x+.358,y+.814,.688*s,.018,.018,.192);
    }
    t.bar(m.sill,[2.08*s,y+2.466,0],[2.08*s,y+3.621,0],.024);
    t.drum(m.clear,1.49*s,y+.889,.572*s,.059,.204,.067,8);
  }
  laptop(k,t.sub(-1.396,.563),y+.79);
  t.box(m.metal,0,y+2.427,0,4.682,.105,.258);
  t.box(m.opal,0,y+2.358,0,4.61,.043,.197);
  ficus(k,t.sub(-6.332,-3.744),y,1.693);
}

function pantry(k: Alipay) {
  const { axes:f,m } = k;
  const a=f.sub(.641,-5.751,Math.PI);
  a.box(m.birch,0,y+1.623,.236,11.438,3.251,.521);
  a.box(m.sea,0,y+1.677,.54,7.638,2.88,.211);
  a.box(m.white,0,y+.493,.838,7.685,.885,.617);
  a.box(m.granite,0,y+.959,.869,7.823,.094,.671);
  for(let i=0;i<10;i++) {
    const x = -3.44+i*.763;
    a.box(m.white,x,y+.49,1.164,.749,.822,.052);
    a.box(m.white,x,y+2.46,.811,.752,.978,.409);
    a.box(m.sill,x,y+.834,1.193,.238,.026,.032);
  }
  a.box(m.opal,0,y+1.964,.916,7.468,.038,.127);
  for (const s of both) {
    a.box(m.white,s*4.716,y+1.442,.822,1.501,2.853,.542);
    a.box(m.sill,s*4.716,y+1.557,1.115,1.318,.938,.078);
    for(const h of [1.257,1.752]) {
      a.box(m.ink,s*4.716,y+h,1.18,.791,.352,.089);
      a.box(m.cyan,s*4.716+.282,y+h+.068,1.228,.132,.059,.03);
    }
    a.box(m.metal,s*2.579,y+1.303,.902,.619,.599,.481);
    a.box(m.ink,s*2.579,y+1.296,1.152,.482,.437,.079);
    a.box(m.opal,s*2.579,y+1.486,1.195,.377,.021,.014);
    a.drum(m.white,s*1.94,y+1.082,1.012,.072,.143,.077,8);
  }
  a.box(m.sill,0,y+1.016,.898,.897,.022,.466);
  a.bar(m.metal,[0,y+1.025,.72],[0,y+1.318,.72],.043,6);
  a.bar(m.metal,[0,y+1.313,.72],[0,y+1.298,.931],.041,6);
  a.box(m.birch,0,y+.979,4.994,6.147,.079,1.097);
  for (const s of both) a.box(m.birch,2.89*s,y+.48,4.99,.106,.963,1.073);
  for (let i=-2;i<=2;i++) {
    const x=i*1.103;
    a.drum(m.sill,x,y+.343,5.789,.112,.669,.049,8);
    a.drum(m.tangerine,x,y+.683,5.789,.252,.079,.252,10);
    a.drum(m.white,x,y+1.083,5.188,.065,.122,.07,8);
  }
  ficus(k,a.sub(-2.574,4.791),y+1.021,.426,false);
}

// A shallow cycle display against the return of the lift core. The
// activity-themed graphics are simplified from the S Space photographs.
function cycleDisplay(k: Alipay, f: Draft) {
  const { m } = k;
  f.box(m.sea,0,y+1.61,.059,9.834,3.229,.152);
  f.panel(m.tangerine,-4.904,4.904,y+.212,y+1.086,.138);
  for (const h of [.319,.621,.94]) f.panel(m.white,-4.905,4.905,y+h,y+h+.033,.142);
  for (let i=0;i<6;i++) {
    const x = -4.5+i*.527;
    f.quad(m.white,[x,y+.903,.145],[x+.235,y+.903,.145],[x+.858,y+2.452,.145],[x+.623,y+2.452,.145]);
  }
  const hub = y+1.486;
  for (const x of [.921,2.1]) {
    f.box(m.sill,x,hub,.238,.075,.08,.228);
    for (let i=0;i<24;i++) {
      const a=i*Math.PI/12, b=(i+1)*Math.PI/12;
      const c=Math.cos(a), s=Math.sin(a), q=Math.cos(b), t=Math.sin(b);
      f.quad(m.ink,[x+c*.338,hub+s*.338,.324],[x+c*.381,hub+s*.381,.324],
        [x+q*.381,hub+t*.381,.324],[x+q*.338,hub+t*.338,.324]);
      if (i%2===0) f.bar(m.metal,[x,hub,.322],[x+c*.353,hub+s*.353,.322],.009);
    }
  }
  function tube(x0:number,h0:number,x1:number,h1:number,w=.041) {
    f.bar(m.white,[x0,hub+h0,.354],[x1,hub+h1,.354],w,6);
  }
  tube(.921,0,1.443,-.052); tube(1.443,-.052,1.217,.629);
  tube(.921,0,1.275,.459); tube(1.275,.459,1.93,.503);
  tube(1.443,-.052,1.947,.452,.06); tube(2.1,0,1.89,.641);
  tube(1.89,.641,2.115,.67); tube(2.115,.67,2.176,.589);
  f.box(m.ink,1.19,hub+.635,.354,.292,.064,.113);
  f.box(m.ink,2.163,hub+.55,.354,.067,.134,.085);
  f.box(m.metal,1.462,hub-.06,.373,.181,.136,.079);
  f.box(m.opal,0,y+3.134,.137,9.759,.043,.073);
}

// The exposed services, continuous light strips, shared desks with
// planters and blue pantry are taken from the S Space office photographs.
export function workplace(k: Alipay) {
  const { axes:f,m } = k;
  f.box(m.carpet,0,y-.113,0,2*half-.097,.226,2*depth-.097);
  f.box(m.granite,0,y+.006,11.488,3.79,.021,11.59);
  f.box(m.white,0,y+3.927,0,2*half-.096,.432,2*depth-.096);
  f.box(m.white,0,y+1.804,0,18.264,3.625,11.431);
  lifts(k,f.sub(0,5.719),y,true);
  for (const s of both) {
    for(const x of [-24.36,-16.228,-8.097,0,8.097,16.228,24.36]) {
      f.box(m.white,x,y+1.883,s*18.489,.712,3.779,.712);
      f.box(m.sill,x,y+.139,s*18.489,.736,.269,.74);
    }
    for (let j=-1;j<=1;j++) {
      const z = 6.329*j;
      f.box(m.white,26.082*s,y+1.861,z,.637,3.726,.637);
      f.box(m.sill,26.082*s,y+.104,z,.672,.193,.677);
    }
    const board=f.sub(9.152*s,0,-s*quarter);
    if (s>0) {
      cycleDisplay(k,board);
      continue;
    }
    board.box(m.birch,0,y+1.638,.074,7.94,3.252,.162);
    board.box(m.white,0,y+1.591,.165,6.407,1.595,.084);
    board.box(m.metal,0,y+.746,.207,6.547,.07,.146);
    board.box(m.sea,1.624,y+.799,.238,.278,.038,.083);
  }
  for (let i=-6; i<=6;i++) {
    const x=i*4.1;
    f.box(m.white,x,y+3.531,0,.418,.33,42.63);
    f.box(m.metal,x+.783,y+3.442,0,.069,.09,42.601);
    for (const z of [-14.32,-6.695,7.307,14.83]) {
      f.box(m.white,x,y+3.176,z,3.83,.103,.216);
      f.box(m.opal,x,y+3.113,z,3.773,.052,.139);
      for (const s of both) f.bar(m.metal,[x+1.411*s,y+3.221,z],[x+1.411*s,y+3.742,z],.021);
    }
  }
  for (const x of [-21.081,-11.638,11.982,20.493]) {
    benchDesk(k,f.sub(x,12.531),Math.round(x));
  }
  meeting(k);
  pantry(k);
  // Quiet seating faces across the western perimeter, with a clear
  // passage between the cabinets and the north wall.
  for (const x of [14.858,22.661]) {
    bench(k,f.sub(x,-15.6),y,3,m.sea);
    bench(k,f.sub(x,-11.711,Math.PI),y,3,m.tangerine);
    f.drum(m.sill,x,y+.226,-13.653,.362,.406,.152,10);
    f.drum(m.birch,x,y+.443,-13.653,.728,.067,.728,16);
    ficus(k,f.sub(x+.22,-13.672),y+.478,.306,false);
    ficus(k,f.sub(x+2.742,-14.77),y,1.573);
  }
}
