import type { Vec3 } from './space-state';
import { alipaySign } from './space-shanghai-pudong-alipay-signs';
import { half, depth, first, office, roof, quarter, both, type Alipay, type Draft } from './space-shanghai-pudong-alipay-kit';

// SOM's screens open towards the corners. Fold the top, soffit and nose
// from the same profiles, mitring the four end points on the diagonals.
function shades(k: Alipay, f: Draft, span: number, bays: number) {
  const { m } = k;
  const n = bays > 30 ? 10 : 8;
  function section(t: number, h: number, y: number) {
    const angle = .48 * (1 - Math.abs(t)**1.38);
    const dr = .706*Math.cos(angle);
    const height = y - .706*Math.sin(angle);
    const x = span*t, u = x + (Math.abs(t) === 1 ? t*dr : 0);
    const back: Vec3 = [x, y+h, 0];
    const tip: Vec3 = [u, height+h, dr];
    return {back,tip};
  }
  for (let row = 0; row <= 59; row++) {
    const y = first - .205 + row*1.5;
    let top = section(-1,.041,y), bot = section(-1,-.04,y);
    for (let i=1; i<=n; i++) {
      const t = 2*i/n - 1;
      const a = section(t,.041,y), b = section(t,-.04,y);
      f.quad(m.blade,top.tip,a.tip,a.back,top.back);
      f.quad(m.metal,bot.back,b.back,b.tip,bot.tip);
      f.quad(row%3 === 0 ? m.edge : m.blade,b.tip,a.tip,top.tip,bot.tip);
      top = a;
      bot = b;
    }
  }

  // Extruded fins at the lobby soffit and above the office view. The
  // repetitive skin elsewhere is a single row of folded sheet metal.
  for (const y of [first-.205,office+2.795]) {
    for (let i=1; i < bays; i++) {
      const t = 2*i/bays-1, a = .48*(1-Math.abs(t)**1.38);
      f.bar(m.sill,[t*span,y-.051,.011],[t*span,y-.051-.653*Math.sin(a),.65*Math.cos(a)],.024,4,.037);
    }
  }
}

function elevation(k: Alipay, f: Draft, side: number, span: number, bays: number) {
  const { m } = k;
  const { box, panel } = f;
  const bayWidth = 2*span/bays;
  // The first 17 standard storeys use the shared reflective glass. Both
  // the top workplace and the full double-height lobby are clear openings.
  panel(m.skin,-span,span,first-.17,office-.145,0,bays,17,side*42,3);
  panel(m.clear,-span,span,office-.145,office+3.72,0);
  panel(m.sill,-span,span,office+3.72,roof,.01);
  panel(m.louvre,-span,span,roof,99.92,0);
  panel(m.sill,-span,span,9.81,first-.17,.009);
  box(m.sill,0,10.298,.059,2*span,.526,.174);
  box(m.metal,0,9.818,.055,2*span,.113,.178);
  box(m.metal,0,5.132,.041,2*span,.152,.188);
  box(m.metal,0,office+.058,-.04,2*span,.205,.197);
  box(m.sill,0,office+3.712,-.03,2*span,.19,.188);
  box(m.sill,0,99.704,.224,2*span+.795,.287,.649);
  box(m.metal,0,99.922,.335,2*span+1.22,.156,.687);
  box(m.louvre,0,95.729,-.209,2*span-.16,7.905,.329);

  // Leave real apertures in the two lower facades. The upper transom
  // remains unbroken and receives the lights from the projecting heads.
  const door = side === 0 ? [-7.6,7.6] : side === 2 ? [-12.18,-8.01] : undefined;
  panel(m.clear,-span,span,5.14,9.823,0);
  if (door) {
    panel(m.clear,-span,door[0],0,5.14,0);
    panel(m.clear,door[1],span,0,5.14,0);
    panel(m.clear,door[0],door[1],3.453,5.14,0);
    for (const u of door) box(m.metal,u,1.742,0,.126,3.484,.207);
    box(m.sill,(door[0]+door[1])/2,3.483,0,door[1]-door[0],.203,.232);
  } else panel(m.clear,-span,span,0,5.14,0);
  for (let i=0;i<bays;i++) {
    const u = -span+i*bayWidth;
    const start = door && u>door[0]-.035 && u<door[1]+.035 ? 3.54 : 0;
    box(m.sill,u,(9.85+start)/2,-.054,.064,9.85-start,.178);
    box(m.metal,u,(9.863+start)/2,.046,.034,9.863-start,.043);
    box(m.sill,u,55.089,.028,.076,89.007,.127);
    if (i % 3 === 0) {
      box(m.metal,u,55.078,.11,.049,88.943,.043);
      // Paired low-profile projectors on outriggers below the first shade.
      const p = f.sub(u,0);
      p.bar(m.sill,[0,10.185,.12],[0,10.113,1.649],.091,4,.12);
      p.bar(m.sill,[0,10.48,.141],[0,10.119,1.53],.042);
      p.box(m.ink,0,10.181,1.626,.297,.168,.28);
      p.box(m.edge,0,10.234,1.487,.231,.081,.023);
    }
  }
  for (let i=0;i<18;i++) {
    const y = first + 4.5*i;
    box(m.sill,0,y-.309,.031,2*span,.398,.138);
    box(m.metal,0,y+.069,.05,2*span,.076,.096);
  }
  for (let j=1;j<=7;j++) box(m.blade,0,roof+j-.035,.047,2*span,.093,.142);
  shades(k,f,span,bays);
}

function plant(k: Alipay) {
  const { axes:f,m } = k;
  const { box, drum, bar } = f;
  box(m.sill,0,roof-.193,0,2*half-.15,.393,2*depth-.14);
  // Open plant court with a low central headhouse and separate outdoor
  // condensers, visible from the higher tower to the south.
  box(m.metal,1.08,94.111,-.59,27.31,4.61,15.02);
  box(m.blade,1.08,96.505,-.59,27.71,.201,15.41);
  for (const sign of both) {
    for (let i=-1;i<=1;i++) {
      box(m.louvre,1.23+i*8,94.09,-.59+sign*7.54,7.03,3.31,.128);
      box(m.sill,1.1+i*8,96.695,-.59+sign*7.57,9.26,.19,.109);
    }
    for (let i=-2;i<=2;i++) {
      const x = 6.44*i, z = 11.88*sign;
      box(m.metal,x,92.16,z,5.779,.713,4.703);
      box(m.louvre,x,93.433,z,5.548,1.895,4.456);
      box(m.blade,x,94.422,z,5.62,.105,4.481);
      for (const a of both) {
        drum(m.sill,x+a*1.334,94.564,z,1.095,.21,1.095,14);
        drum(m.metal,x+a*1.334,94.724,z,.257,.16);
        for (let r=0;r<3;r++) {
          const rotor = f.sub(x+a*1.334,z,Math.PI*r/3);
          rotor.box(m.metal,0,94.695,0,2.153,.047,.039);
        }
      }
    }
    for (const lift of [-1,1]) {
      box(m.louvre,sign*19.4,93.64,lift*5.31,4.13,3.691,8.61);
      box(m.blade,sign*19.4,95.53,lift*5.31,4.24,.123,8.71);
      for (const t of both) {
        const z = lift*5.31+t*.92;
        bar(m.metal,[sign*19.38,95.59,z],[sign*19.38,96.882,z],.39,8);
        bar(m.metal,[sign*19.36,96.861,z],[sign*10.77,96.861,z],.37,8);
        bar(m.metal,[sign*10.75,96.89,z],[sign*10.75,96.534,z],.37,8);
      }
    }
    for (let i=0;i<6;i++) {
      const x = -17.1+i*6.73, z=17.67*sign;
      box(m.metal,x,92.292,z,5.759,.969,.63);
      box(m.sill,x,92.814,z,5.79,.078,.712);
    }
  }
  for (let i=0;i<3;i++) {
    const x = -7.44+i*7.27;
    box(m.louvre,x,97.178,.044,5.827,1.189,5.589);
    box(m.blade,x,97.815,.044,5.93,.094,5.627);
  }
}

export function tower(k: Alipay) {
  const f = k.axes;
  elevation(k,f.sub(0,depth),0,half,38);
  elevation(k,f.sub(half,0,-quarter),1,depth,28);
  elevation(k,f.sub(0,-depth,Math.PI),2,half,38);
  elevation(k,f.sub(-half,0,quarter),3,depth,28);
  const crown = f.sub(0,depth);
  // The east sign is offset towards the Avenue, on a frame in front of
  // the screen, leaving the adjacent louvres visible through the letters.
  for (const y of [93.546,95.531,97.5]) {
    crown.box(k.m.sill,17.407,y,.743,15.499,.115,.128);
    for (const x of [10.38,14.327,18.172,22.01,25.038])
      crown.bar(k.m.sill,[x,y,-.037],[x,y,.803],.11);
  }
  alipaySign(k,crown,17.44,95.595,.796,5.434,'crown');
  plant(k);
}
