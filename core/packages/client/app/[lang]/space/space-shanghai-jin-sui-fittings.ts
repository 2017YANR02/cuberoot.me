import { localFace, type Face, type Plan } from './space-shanghai-block';
import { foliage } from './space-shanghai-jin-sui-garden';
import { pi, signs, type Kit } from './space-shanghai-jin-sui-kit';
import type { Vec3 } from './space-state';

export function sofa(k: Kit, x: number, floor: number, z: number, bearing: number, count = 2) {
  const {m,box} = k, f = localFace(x,z,bearing), w = count*.683+.269;
  box(m.ink,0,floor+.236,0,w,.216,.823,f);
  box(m.ink,0,floor+.513,-.349,w-.013,.528,.171,f);
  for (const s of signs) {
    box(m.ink,s*(w/2-.071),floor+.446,.03,.139,.348,.757,f);
    for (const t of signs) box(m.steel,s*(w/2-.106),floor+.079,t*.287,.078,.159,.075,f);
  }
  for (let j=0; j<count; j++) {
    const u = .683*(j-(count-1)/2);
    box(m.ink,u,floor+.395,.104,.673,.135,.633,f);
    box(m.ink,u,floor+.633,-.19,.662,.381,.169,f);
    box(m.bronze,u,floor+.419,.423,.659,.01,.009,f);
  }
}

export function table(k: Kit, x: number, floor: number, z: number, bearing: number, width = 1.39) {
  const {m,box}=k, f=localFace(x,z,bearing);
  box(m.walnut,0,floor+.348,0,width,.08,.65,f);
  box(m.jade,0,floor+.403,0,width-.06,.035,.601,f);
  for (const s of signs) for (const t of signs)
    box(m.bronze,s*(width/2-.101),floor+.155,t*.236,.06,.311,.064,f);
  for (let i=0;i<3;i++) box([m.white,m.ash,m.floor][i],.305-.033*i,floor+.428+.023*i,.043,.269,.024,.235,f);
  const [u,,v] = f(-.23,0,0);
  k.cylinder(m.white,u,floor+.515,v,.088,.194,.061,8);
  foliage(k,u,floor+.59,v,.375,11);
}

// The framed painting opposite the new reception desk is represented
// by a layered river landscape. All pigment fields are modelled in situ.
export function landscape(k: Kit, f: Face, y: number, w: number) {
  const {m,box}=k, h=w/4.668;
  box(m.walnut,0,y,.036,w+.29,h+.26,.132,f);
  box(m.brass,0,y,.109,w+.166,h+.148,.05,f);
  box(m.red,0,y,.139,w,h,.044,f);
  const point = (u: number,v: number,d: number) => f(u*w,y+v*h,d);
  const sun = (a: number) => point(.174+.049*Math.cos(a),.227+.236*Math.sin(a),.168);
  for (let i=0;i<20;i++) m.brass.triangle(point(.174,.227,.168),sun(i*pi/10),sun((i+1)*pi/10));
  for (let j=0;j<4;j++) {
    const mat = [m.ash,m.brass,m.walnut,m.bronze][j];
    const ridge = (i: number) => .084+.134*Math.sin(.44*i+j*.93)+.094*Math.cos(i*.88+j)
      -.056*j+.06*Math.sin(i*2.188+j*1.514);
    const bottom=-.369+.032*j;
    const depth=.175+j*.005;
    for (let i=0;i<41;i++) {
      const a=i/41-.5, b=(i+1)/41-.5;
      const v=Math.max(bottom+.009,ridge(i)), t=Math.max(bottom+.009,ridge(i+1));
      mat.quad(point(b,bottom,depth),point(b,t,depth),point(a,v,depth),point(a,bottom,depth));
    }
  }
  for (let i=0;i<12;i++) {
    const u=.394*Math.sin(i*.687), v=-.462+.026*(i%7);
    m.brass.strut(point(u,v,.201),point(u+.046+.008*(i%5),v,.201),.011);
  }
  for (let i=0;i<3;i++) {
    const u = -.322+.288*i, v = -.279+.048*(i%2);
    m.ink.quad(point(u,v,.212),point(u+.013,v-.066,.212),point(u+.068,v-.066,.212),point(u+.079,v,.212));
    m.floor.triangle(point(u+.036,v+.125,.215),point(u+.034,v+.007,.215),point(u+.069,v+.007,.215));
  }
}

// Brass-edged painted porcelain with a flared mouth and separate rows
// of coloured enamel. The profile gives both vases their true thickness.
export function porcelain(k: Kit, x: number, floor: number, z: number) {
  const {m,cylinder}=k;
  const profile: Plan = [[.196,0],[.221,.046],[.207,.097],[.214,.216],[.281,.65],[.309,1.024],
    [.278,1.168],[.214,1.263],[.127,1.367],[.108,1.519],[.135,1.701],[.204,1.824],[.238,1.865],
    [.239,1.899],[.217,1.899],[.177,1.845],[.102,1.69]];
  const p = (a: number,r: number,h: number): Vec3 => [x+r*Math.sin(a),floor+h,z+r*Math.cos(a)];
  for (let i=0; i<18; i++) {
    const a=i*pi/9,b=(i+1)*pi/9;
    for (let j=1;j<profile.length;j++) {
      const [r,h]=profile[j-1],[s,t]=profile[j];
      const glaze = [1,2,8,12,13,14].includes(j) ? m.brass : [3,7,10].includes(j) ? m.teal : m.floor;
      glaze.quad(p(b,r,h),p(b,s,t),p(a,s,t),p(a,r,h));
    }
    if (i>5 && i<13) continue;
    for (const j of [0,1,2]) {
      const u = a+j*.26, v=.346+j*.326, r=.24+j*.038;
      const mid = p(u,r+.012,v+.097);
      for (const s of signs) {
        m.teal.triangle(p(u-s*.131,r,v-.086),mid,p(u-s*.166,r+.009,v+.079));
        m.brass.triangle(p(u-s*.157,r+.01,v+.126),mid,p(u,r+.028,v+.195));
      }
      m.red.triangle(p(u-.086,r+.015,v+.107),p(u+.066,r+.015,v+.134),p(u,r+.016,v+.069));
    }
  }
  cylinder(m.ink,x,floor+1.686,z,.103,.018,.104,16);
}

// Square ding on the light stone plinth at the end of the lobby.
// Four feet and two open lugs are part of the silhouette at eye level.
export function vessel(k: Kit, x: number, y: number, z: number) {
  const {m,box} = k;
  const f=localFace(x,z,-pi/2);
  box(m.jade,0,y+.049,0,3.043,.109,1.711,f);
  box(m.floor,0,y+.248,0,3.165,.313,1.782,f);
  box(m.stone,0,y+.469,0,1.443,.13,1.22,f);
  box(m.pale,0,y+.551,0,1.511,.076,1.296,f);
  for (const s of signs) {
    for (const t of signs) {
      const foot=f(s*.367,y+.586,t*.292), top=f(s*.319,y+1.028,t*.273);
      m.bronze.strut(foot,top,.151,8);
      box(m.bronze,s*.367,y+.629,t*.292,.171,.083,.165,f);
      box(m.brass,s*.348,y+.818,t*.287,.149,.031,.139,f);
    }
    m.bronze.chain([f(s*.324,y+1.501,.187),f(s*.324,y+1.844,.187),f(s*.47,y+1.844,.187),f(s*.47,y+1.501,.187)],.066);
  }
  box(m.bronze,0,y+1.232,0,.934,.551,.794,f);
  box(m.bronze,0,y+1.491,0,1.067,.101,.927,f);
  box(m.ink,0,y+1.546,0,.88,.012,.816,f);
  for (const v of [1.025,1.376,1.435]) box(m.brass,0,y+v,.407,.959,.018,.027,f);
  for (const sign of signs) {
    const cheek = (u:number,v:number) => f(sign*u,y+v,.417);
    m.brass.chain([[.044,1.126],[.106,1.273],[.331,1.29],[.377,1.154],[.148,1.132],[.168,1.213],[.291,1.215]]
      .map(([u,v]) => cheek(u,v)),.029);
    box(m.bronze,sign*.327,y+1.339,.418,.163,.053,.056,f);
  }
  box(m.bronze,0,y+.265,.899,.68,.129,.018,f);
}
