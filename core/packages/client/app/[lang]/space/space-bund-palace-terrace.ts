import { IcosahedronGeometry } from 'three';
import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, north, river, roofY, series, shift, type Studio } from './space-bund-palace-kit';

// Deck layout follows the two views on pp. 62–63 of the hotel's brochure.
// https://www.swatch-art-peace-hotel.com/sites/default/files/files/module/file-box/peacehotel_2018_web.pdf
// Furnishings are indicative and can change independently of the building.
const deck=(x: number,z: number,angle=0,y=roofY): Face => {
  const [a,,b]=north(x,0,z);
  const f=localFace(a,b,angle);
  return (u,h,d)=>f(u,h+y,d);
};

function palm(k: Studio, x: number,z: number,h: number,seed: number) {
  const { box, drum, m, quad }=k;
  const f=deck(x,z);
  box(f,0,.319,0,.938,.642,.938,m.deck);
  for (const y of [.079,.565]) box(f,0,y,0,.964,.064,.964,m.brass);
  box(f,0,.661,0,.861,.061,.861,m.green);
  drum(f,0,0,.675,h*.839,.139,m.oak,.108,7);
  drum(f,0,0,h*.819,h*.924,.148,m.oak,.193,7);
  // The folded leaflets turn over as the older fronds droop. Their splayed
  // tips are individual triangles in silhouette, even without a leaf atlas.
  for (const i of series(17)) {
    const angle=i*2.4+seed, side=Math.sin(angle), fore=Math.cos(angle);
    const young=i/16, length=1.588-.87*young+.117*Math.sin(i+seed);
    const leaf=(t: number,s=0) => {
      const w=.021+.196*Math.sin(Math.PI*t);
      const v=t*length, u=w*s;
      return f(v*fore-u*side,h*.873+(1.362*young-.413)*t+
        .463*Math.sin(Math.PI*t)-.083*Math.abs(s),v*side+u*fore);
    };
    for (const s of both) {
      for (const j of series(5)) {
        const t=.2*j;
        const a=leaf(t), b=leaf(t+.2), c=leaf(Math.min(1,t+.284),s), d=leaf(t+(j===0?.043:.117),s*.828);
        if (s===1) quad(a,b,c,d,m.green);
        else quad(b,a,d,c,m.green);
      }
    }
  }
}

function umbrella(k: Studio, x: number, z: number, open: boolean) {
  const { m, drum, box, quad, rod }=k;
  const f=deck(x,z);
  box(f,0,.036,0,.667,.075,.667,m.carve);
  drum(f,0,0,.047,3.083,.033,m.brass,.029,7);
  if (!open) {
    drum(f,0,0,.778,1.93,.224,m.linen,.139,9);
    drum(f,0,0,1.923,2.807,.159,m.linen,.21,9);
    drum(f,0,0,2.795,3.037,.208,m.linen,.046,9);
    drum(f,0,0,1.794,1.88,.17,m.brass,.167,9);
    return;
  }
  const point=(i: number,t: number): Vec3 => {
    const u=i*Math.PI/4;
    return [Math.sin(u)*t,3.047-.179*t-.022*t*t,Math.cos(u)*t];
  };
  for (const i of series(8)) {
    quad(f(...point(i,1.983)),f(...point(i+1,1.983)),f(...point(i+1,.023)),f(...point(i,.023)),m.linen);
    const [x,,z]=point(i,.023);
    rod(f,[x,2.242,z],point(i,1.206),.026,m.brass);
    rod(f,[x,3.016,z],point(i,1.983),.021,m.brass);
  }
}

function rails(k: Studio, f: Face, w: number, base: number, rise: number, count: number) {
  const { box, plane, m }=k;
  const span=w/count;
  for (const i of series(count+1)) {
    const a=i*span;
    box(f,a,base+rise*.5,0,.052,rise+.04,.073,m.iron);
    if (i<count) plane(f,a+span/2,base+.048,base+rise-.011,0,span-.043,m.clear);
  }
  box(f,w/2,base+rise,0,w+.069,.043,.055,m.iron);
}

function chair(k: Studio, f: Face, h: number, stool=false) {
  const { m, box }=k;
  const finish=stool?m.iron:m.oak;
  box(f,0,h,0,.448,.066,.45,finish);
  box(f,0,h+.042,.011,.422,.038,.396,stool?m.show:m.carve);
  for (const s of both) {
    box(f,s*.195,h/2,.171,.038,h,.041,finish);
    const top=stool?h+.094:h+.468;
    box(f,s*.195,top/2,-.192,.044,top,.04,finish);
  }
  if (!stool) box(f,0,h+.371,-.191,.448,.208,.054,finish);
  else box(f,0,.257,.168,.408,.039,.044,finish);
}

function terraceBar(k: Studio) {
  const { m, box, plane, drum }=k;
  const f=deck(24.522,-13.851);
  box(f,0,.528,0,6.788,1.049,.76,m.carve);
  box(f,0,1.088,0,7.028,.137,.986,m.pale);
  box(f,0,.945,.4,6.539,.057,.096,m.lamp);
  for (const s of both) {
    box(f,3.117*s,.501,-1.256,.524,.994,2.192,m.iron);
    box(f,3.132*s,1.068,-1.287,.62,.143,2.211,m.carve);
  }
  for (const i of series(7)) {
    const u=(i-3)*.908;
    box(f,u,.472,.382,.737,.817,.055,m.pale);
    chair(k,deck(24.522+u,-12.949,Math.PI),.746,true);
  }
  box(f,0,.791,-2.286,5.708,1.572,.312,m.iron);
  for (const y of [.836,1.207,1.588]) {
    box(f,0,y,-2.156,5.623,.04,.402,m.brass);
    plane(f,0,y-.037,y-.013,-1.941,5.392,m.lamp);
  }
  for (const i of series(16)) {
    const x=(i%8-3.5)*.29, y=i<8?.858:1.23;
    const h=.143+.027*(i%3);
    const mat=[m.copper,m.brass,m.show,m.oak][i%4];
    drum(f,x,-2.01,y,y+h,.068,mat,.061,5);
    drum(f,x,-2.01,y+h-.008,y+h+.061,.031,mat,.022,5);
  }
  umbrella(k,24.2,-15.264,true);
}

function seating(k: Studio) {
  const { box, m, drum }=k;
  for (const [i,x] of [5.92,9.87,13.37,16.64].entries()) {
    for (const s of both) {
      const z=-8.306+1.581*s+.473*Math.sin(2.3*i+s);
      const turn=.166*Math.cos(x+s),f=deck(x,z,turn);
      box(f,0,.773,0,.912,.074,.872,m.iron);
      box(f,0,.389,0,.106,.764,.106,m.iron);
      box(f,0,.047,0,.541,.061,.541,m.iron);
      drum(f,0,0,.816,.95,.053,m.lamp,.047,6);
      for (const j of both) {
        const angle=turn+j*Math.PI*.5;
        chair(k,deck(x+j*.77*Math.cos(turn),z+j*.77*Math.sin(turn),angle+.08*j),.457);
      }
    }
  }
  for (const [row,z] of [-4.089,-8.898].entries()) {
    for (const [i,x] of [19.675,23.254,26.829].entries()) {
      const f=deck(x,z);
      box(f,0,1.047,0,2.344,.118,.84,m.iron);
      for (const s of both) {
        box(f,1.121*s,.51,0,.103,1.012,.824,m.iron);
        chair(k,deck(x+s*.53,z+(row===0?.583:-.555),row===0?Math.PI:0),.707,true);
      }
      if (row!==1 || i!==2) drum(f,0,0,1.107,1.224,.048,m.lamp,.046,6);
    }
  }
  // Dark wicker banquettes have a low semicircular back and a smaller
  // circular cocktail table in front. Open towards the centre aisle.
  for (const [i,x] of [4.05,8.272,12.279,16.09].entries()) {
    const f=deck(x,-1.785);
    box(f,0,.244,0,1.682,.493,.794,m.iron);
    box(f,0,.482,-.151,1.602,.104,.648,m.show);
    const pt=(j: number,y: number,r: number)=>f(r*Math.cos(j*Math.PI/8),y,r*.693*Math.sin(j*Math.PI/8));
    for (const j of series(8)) {
      k.quad(pt(j+1,.13,.924),pt(j,.13,.924),pt(j,.88,.924),pt(j+1,.88,.924),m.iron);
      k.quad(pt(j,.332,.846),pt(j+1,.332,.846),pt(j+1,.88,.846),pt(j,.88,.846),m.iron);
      k.quad(pt(j,.88,.846),pt(j+1,.88,.846),pt(j+1,.88,.924),pt(j,.88,.924),m.iron);
    }
    drum(f,0,-.977,.576,.629,.413,m.iron,.413,10);
    drum(f,0,-.977,0,.576,.074,m.iron,.061,6);
    if (i%2===0) drum(f,0,-.977,.629,.74,.05,m.lamp,.046,6);
  }
}

function viewingPlatform(k: Studio) {
  const { box, m }=k;
  const y=roofY+.679;
  box(river,3.135,roofY+.334,-3.004,6.042,.688,5.197,m.deck);
  for (const i of series(4)) {
    box(river,3.104,roofY+.079+i*.169,-6.742+i*.322,3.469,.162,.361,m.deck);
  }
  rails(k,shift(river,.182,-.647),5.932,y,1.024,5);
  for (const u of [.278,6.061]) {
    const [x,,z]=river(u,0,-5.561);
    const [a,,b]=river(u,0,-.706);
    rails(k,localFace(x,z,Math.atan2(b-z,a-x)),4.811,y,1.024,4);
  }
  for (const u of [1.685,4.556]) {
    box(river,u,y+1.007,-2.364,1.324,.073,.657,m.iron);
    for (const s of both) {
      box(river,u+s*.584,y+.499,-2.364,.081,1.003,.624,m.pale);
      const stool: Face=(a,h,d=0)=>river(u+s*.304+a,h+y,d-2.967);
      chair(k,stool,.697,true);
    }
  }
}

export function terrace(k: Studio) {
  const { m, box }=k;
  viewingPlatform(k);
  rails(k,shift(north,.263,-.353),29.742,roofY+.806,.753,19);
  rails(k,shift(north,2.405,-16.862),27.419,roofY+.784,.568,17);
  for (const [x,z,w] of [[14.813,-.716,29.49],[12.133,-16.576,18.998],[3.37,-13.238,1.273],
    [28.628,-15.23,1.86],[1.486,-3.797,2.177]]) {
    const f=deck(x,z);
    box(f,0,.302,0,w,.611,.538,m.iron);
    box(f,0,.754,0,w-.091,.391,.493,m.green);
    box(f,0,.56,z< -8?.273:-.273,w-.115,.034,.076,m.lamp);
    const n=Math.ceil(w/.986);
    for (const i of series(n)) {
      const u=(i+.5)*w/n-w*.5;
      const a=.516+.12*Math.cos(x+i*5.613);
      const sprig=new IcosahedronGeometry(1,0).rotateY(1.213*i).scale(a,.221,.317);
      k.g.add(sprig,m.green,f(u,.924+.063*Math.sin(i*2.241),.056*Math.cos(i*1.73)));
    }
  }
  const trees=[[4.191,-4.349,3.51],[4.64,-13.35,3.85],[10.497,-13.978,3.42],[14.18,-3.93,3.882],[16.391,-13.414,3.41]];
  for (const [i,[x,z,h]] of trees.entries()) palm(k,x,z,h,i);
  umbrella(k,7.883,-4.328,false);
  umbrella(k,12.755,-11.903,false);
  seating(k);
  terraceBar(k);
}
