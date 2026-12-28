import { alipaySign } from './space-shanghai-pudong-alipay-signs';
import { both, quarter, depth, type Alipay, type Draft } from './space-shanghai-pudong-alipay-kit';

function revolving(k: Alipay, f: Draft) {
  const { m } = k;
  f.drum(m.sill,0,3.251,0,2.109,.293,2.109,28);
  f.drum(m.metal,0,3.375,0,2.131,.109,2.131,28);
  f.drum(m.opal,0,3.11,0,1.87,.04,1.87,24);
  f.drum(m.metal,0,1.55,0,.063,3.109);
  for (const side of both) {
    for (let i=-4; i<4; i++) {
      const a = i*.224, b = a+.224;
      const x = side*2.047*Math.cos(a), z = 2.047*Math.sin(a);
      const u = side*2.047*Math.cos(b), v = 2.047*Math.sin(b);
      f.quad(m.clear,[x,.038,z],[x,3.105,z],[u,3.105,v],[u,.038,v]);
      f.bar(m.metal,[x,.074,z],[u,.074,v],.079);
      f.bar(m.metal,[x,.919,z],[u,.919,v],.031);
      if (i % 4 === 0) f.bar(m.sill,[x,.04,z],[x,3.107,z],.057);
      if (i === 3) f.bar(m.sill,[u,.04,v],[u,3.107,v],.057);
    }
  }
  for (let i=0; i<4; i++) {
    const wing = f.sub(0,0,.794+i*quarter);
    wing.panel(m.clear,.069,1.992,.083,3.078,0);
    wing.box(m.sill,1.984,1.58,0,.049,3.053,.074);
    wing.box(m.metal,1.02,.079,0,1.96,.119,.049);
    wing.bar(m.metal,[.119,.977,.065],[1.975,.977,.065],.052,8);
    wing.box(m.metal,1.922,.978,.022,.052,.057,.146);
  }
}

function entry(k: Alipay) {
  const { m } = k;
  const f = k.axes.sub(0,depth);
  for (const sign of both) {
    revolving(k,f.sub(4.374*sign,-.315));
    f.panel(m.clear,Math.min(sign*6.431,sign*7.576),Math.max(sign*6.431,sign*7.576),0,3.385,0);
    f.panel(m.clear,Math.min(sign*1.602,sign*2.339),Math.max(sign*1.602,sign*2.339),0,3.385,0);
    f.box(m.metal,1.608*sign,1.695,0,.096,3.39,.198);
    // Both sliding leaves are parked against the sidelights.
    f.box(m.metal,1.684*sign,1.586,-.121,.054,3.165,.053);
    f.box(m.sill,1.709*sign,1.118,-.082,.05,.749,.068);
    f.box(m.ink,1.958*sign,1.25,.078,.328,.394,.083);
    f.box(m.cyan,1.953*sign,1.343,.124,.196,.031,.018);
    f.box(m.metal,7.417*sign,1.848,.112,.262,3.708,.142);
  }
  f.box(m.sill,0,3.286,0,3.63,.224,.297);
  f.box(m.opal,0,3.159,-.041,2.574,.039,.094);
  f.box(m.metal,0,.013,-.002,3.297,.033,.218);
  f.box(m.carpet,0,.01,-1.395,3.436,.024,2.41);
  f.box(m.sea,8.073,1.99,.131,.722,.417,.09);
  f.label(m.opal,'447',8.072,2.023,.176,.563,.221,.024);
  f.box(m.opal,8.073,1.849,.182,.587,.018,.013);

  // Cantilevered canopy with glass bays, paired clamps and pinned stays.
  f.box(m.metal,0,5.086,2.433,31.21,.279,.151);
  f.box(m.metal,0,5.108,4.818,31.266,.248,.154);
  f.box(m.sill,0,4.973,4.713,31.188,.058,.059);
  for (let i=-9;i<=9;i++) {
    const x = i*1.724;
    f.box(m.metal,x,5.05,2.391,.126,.214,4.796);
    if (i < 9) {
      const r = x+1.724;
      f.quad(m.clear,[x,5.153,4.81],[r,5.153,4.81],[r,5.153,.09],[x,5.153,.09]);
    }
    for (const z of [1.143,3.647]) {
      f.box(m.sill,x,4.969,z,.272,.112,.111);
      f.box(m.opal,x,4.903,z,.183,.029,.089);
    }
    if (i%3 !== 0) continue;
    f.bar(m.sill,[x,5.149,4.161],[x,8.637,.082],.041,6);
    f.box(m.metal,x,8.607,.111,.17,.317,.171);
  }
}

// The low sign sits in the planted corner on Nanquan North Road, clear
// of the straight path between the staircase and the main door.
function forecourt(k: Alipay) {
  const { axes:f,m } = k;
  f.slab(m.kerb,[[-32,-23.32],[-30.74,-24.68],[31.94,-24.68],[32.678,-23.24],
    [32.678,23.41],[31.79,24.194],[-31.3,24.194],[-32,23.212]],-.57,-.036);
  const stair = (a: Draft, w: number) => {
    for (let i=0;i<3;i++) {
      const h = .316 - i*.108;
      a.box(m.kerb,0,-.46+h/2,.191+i*.374,w,h,.381);
      a.box(m.metal,0,-.458+h,.336+i*.374,w-.089,.007,.022);
    }
  };
  stair(f.sub(0,24.194),26.02);
  stair(f.sub(32.678,9.416,-quarter),9.41);
  stair(f.sub(10.21,-24.68,Math.PI),11.591);
  stair(f.sub(-32,4.68,quarter),8.27);

  const hedge = (a: Draft, w: number, d: number) => {
    a.box(m.sill,0,.153,0,w,.379,d);
    a.box(m.ink,0,.359,0,w+.044,.067,d+.059);
    a.box(m.fern,0,.582,0,w-.163,.449,d-.125);
    for (let j=0;j<Math.floor(w);j++) {
      const x = -w/2+.62+j*(w-1.24)/Math.max(1,Math.floor(w)-1);
      a.oval(m.fern,x,.745,Math.sin(3.14*j+.5)*d*.103,.569,.206+.064*Math.cos(4.55*j),.481*d,6);
    }
  };
  hedge(f.sub(-22.43,23.234),14.801,1.374);
  hedge(f.sub(23.57,23.13),13.455,1.491);
  hedge(f.sub(31.442,-6.015,-quarter),19.9,1.754);
  hedge(f.sub(-30.809,-10.875,quarter),17.686,1.724);
  hedge(f.sub(-17.35,-23.512),17.972,1.37);
  const monument = f.sub(23.631,23.076);
  monument.box(m.metal,0,.68,0,5.582,1.4,.653);
  monument.box(m.sill,0,1.24,0,5.597,.056,.664);
  monument.box(m.white,0,2.352,0,5.6,2.163,.674);
  alipaySign(k,monument,0,2.357,.336,1.502,'plinth');
  for (let j=0;j<24;j++) {
    const x = -3.76+.322*j;
    monument.oval(m.tangerine,x,.846,.573+.053*Math.sin(j),.114,.116,.112,6);
  }
  for (const x of [-11.96,-9.31,-6.7,-3.99,4.15,6.718,9.324,11.989]) {
    f.drum(m.metal,x,.335,23.81,.093,.741);
    f.drum(m.opal,x,.652,23.81,.097,.051,.097,10);
  }
}

export function arrival(k: Alipay) {
  forecourt(k);
  entry(k);
}
