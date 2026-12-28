import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { office as floor, pair, pi, type Kit } from './space-shanghai-standard-chartered-kit';

export function chair(k: Kit, x: number, z: number, a: number, desk = false, high = false) {
  const { m, panel }=k, f=localFace(x,z,a);
  const height=high?.743:.468, w=high?.45:.492;
  const cushion=desk?m.ink:m.paint, base=desk?m.mullion:m.ink;
  const y=floor+height;
  panel(cushion,f,0,y,.012,w,.086,.452);
  // A curved, short back for counter stools and a slim cantilevered
  // upholstered panel on the workstation variant.
  if (desk) {
    panel(m.mullion,f,0,y+.33,.234,w-.028,.482,.053);
    panel(m.ink,f,0,y+.33,.197,w-.077,.429,.047);
    m.ink.strut(f(0,y-.075,.178),f(0,y+.297,.277),.054);
    m.mullion.strut(f(0,floor+.093),f(0,y-.026),.081,6);
    for(let i=0;i<5;i++) {
      const t=i*pi*.4, u=.266*Math.cos(t),v=.266*Math.sin(t);
      base.strut(f(0,floor+.121),f(u,floor+.041,v),.039);
      panel(m.ink,f,u,floor+.03,v,.057,.06,.048);
    }
    for(const s of pair) {
      m.ink.strut(f(s*.241,y,.163),f(s*.241,y+.176,.157),.032);
      panel(m.ink,f,s*.241,y+.186,.051,.053,.036,.286);
    }
  } else {
    for(const e of pair) {
      for(const s of pair) base.strut(f(s*.217,floor,e*.203),f(s*.185,y,e*.167),.032);
      base.strut(f(.161*e,y,.143),f(.161*e,y+.231,.171),.028);
    }
    if(high) base.strut(f(-.201,floor+.28,-.181),f(.201,floor+.28,-.181),.027);
    // Upholstery follows a shallow horseshoe around the sitter.
    panel(high?m.walnut:m.sill,f,0,y-.042,.014,w-.014,.042,.441);
    const t=-a, bottom=y+.144, h=high?.219:.264;
    const [u,,v]=f(0,0,-.013);
    k.sweep(cushion,u,v,[[.203,bottom],[.261,bottom-.009],[.276,bottom+h-.018],
      [.239,bottom+h],[.213,bottom+h-.017],[.203,bottom]],t-1.185,t+1.185,5);
    for(const s of pair) panel(cushion,f,s*.224,bottom+h*.485,.073,.061,h,.056);
  }
}

// A shell wrapped around a drum seat. Sweep the inside, crest and outside
// over the same chords so the rim never protrudes through the upholstery.
export function lounge(k: Kit, x: number, z: number, turn: number) {
  const {m,round,sweep}=k;
  const a=turn-1.427, b=turn+1.427;
  round(m.paint,x,z,floor+.239,floor+.408,.456,.439,14);
  round(m.marble,x,z,floor+.404,floor+.476,.426,.437,14);
  sweep(m.paint,x,z,[[.393,floor+.308],[.486,floor+.276],[.497,floor+.742],
    [.46,floor+.784],[.405,floor+.771],[.388,floor+.466]],a,b,12);
  for (const t of [a,b]) {
    const p=(r:number,h:number):Vec3=>[x+Math.sin(t)*r,floor+h,z+Math.cos(t)*r];
    const side=t===a?-1:1, f=localFace(x+Math.sin(t)*.443,z+Math.cos(t)*.443,-t);
    k.panel(m.paint,f,.009*side,floor+.536,0,.037,.412,.105);
    m.ink.strut(p(.432,0),p(.421,.366),.029);
  }
  for(const t of [turn-.691,turn+.691]) {
    const u=x+.376*Math.sin(t),v=z+.376*Math.cos(t);
    m.ink.strut([u,floor,v],[u,floor+.31,v],.029);
  }
}

export function station(k: Kit, f: Face, u: number) {
  const {m,panel}=k;
  const desk=floor+.778;
  panel(m.mullion,f,u,desk+.282,0,.633,.369,.055);
  panel(m.navy,f,u,desk+.291,.032,.586,.318,.023);
  panel(m.sill,f,u,desk+.078,0,.062,.172,.047);
  panel(m.alloy,f,u,desk+.019,.05,.284,.039,.143);
  panel(m.ink,f,u,desk+.012,.348,.371,.022,.134);
  // Three shallow banks and a palm rest catch highlights below the screen.
  for (let row=0;row<3;row++) {
    const v=.303+row*.033;
    m.mullion.quad(f(u-.178,desk+.024,v),f(u-.178,desk+.024,v+.023),
      f(u+.172,desk+.024,v+.023),f(u+.172,desk+.024,v));
  }
  panel(m.mullion,f,u+.266,desk+.015,.363,.069,.029,.091);
  for(let j=0;j<4;j++) k.sheet(j===1?m.lime:m.sill,f,u-.162+.032*j,desk+.192+j*.046,.049,
    .185+.052*j,desk+.205+j*.046);
  k.sheet(m.blue,f,u+.157,desk+.202,.05,.187,desk+.382);
}

export function tea(k: Kit, x: number, y: number, z: number) {
  const { m,round }=k;
  round(m.paint,x,z,y,y+.021,.082,.072,8);
  round(m.marble,x,z,y+.019,y+.089,.049,.034,8);
  round(m.walnut,x,z,y+.087,y+.093,.041,.042,8);
  m.alloy.chain([[x+.036,y+.035,z],[x+.066,y+.04,z],[x+.071,y+.073,z],[x+.044,y+.081,z]],.009);
}
