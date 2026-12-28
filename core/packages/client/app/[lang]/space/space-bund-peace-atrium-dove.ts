import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { type AtriumKit, both, ringPoint, sector, turn } from './space-bund-peace-atrium-kit';

const tau = Math.PI*2;

// A ring of broad folded leaves under mixed clusters of seasonal flowers.
// A deterministic phyllotaxis keeps the packing even on the smaller table.
export function flowers(k: AtriumKit, x: number, y: number, z: number, radius: number, count: number) {
  const {m,tri} = k;
  for(let i=0;i<count;i++) {
    const a = i*2.399963, r = radius*(.581+.288*((i*17)%37)/37);
    const c = Math.cos(a), s = Math.sin(a);
    const p = (u: number,v: number,h: number): Vec3 => [x+u*c+(v+r)*s,y+h,z-u*s+(v+r)*c];
    const a0 = p(0,-.112,0), tip = p(0,.286,-.06+.15*Math.sin(i*1.1));
    const ridge = p(0,.127,.105+.035*Math.sin(i*.4));
    for (const side of both) {
      const mid = p(.103*side,.131,.066);
      tri(m.foliage,a0,ridge,mid,[.5,0],[.5,.66],[side/2+.5,.57]);
      tri(m.foliage,ridge,tip,mid,[.5,.66],[.5,1],[side/2+.5,.57]);
    }
    if (i%3===0) continue;
    const h=.125+.058*Math.sin(i*11.32);
    const petalCount = i%4===1 ? 13 : 9;
    for(let j=0;j<petalCount;j++) {
      const b = j*2.399963;
      const u = Math.cos(b), v = Math.sin(b);
      const w = .055+.024*Math.sin(j*3.3), d = .043+.083*j/petalCount;
      const rise = h+.081*(1-j/petalCount);
      const foot = p(.026*u,.024*v,h-.035);
      const peak = p(u*d,v*d,rise);
      const tip = p(u*(d+.027),v*(d+.027),rise-.031);
      for (const side of both) {
        const mid = p(u*d*.81+side*w*v,v*d*.81-side*w*u,rise-.032);
        tri(m.blossom,foot,peak,mid,[.5,0],[.5,.74],[side/2+.5,.66]);
        tri(m.blossom,peak,tip,mid,[.5,.74],[.5,1],[side/2+.5,.66]);
      }
    }
  }
}

function plinth(k: AtriumKit) {
  const { m, g, drum, ball, box, stripe, light } = k;
  for(let i=0;i<8;++i) {
    const f = sector(i,1.54);
    const [x,,z] = ringPoint(i,1.54,0,1);
    drum(m.iron,[x,.103,z],.129,.107,.119,8,turn/2);
    drum(m.bronze,[x,.171,z],.107,.043,.084,8,turn/2);
    drum(m.bronze,[x,.549,z],.077,.738,.073,8,turn/2);
    drum(m.iron,[x,.933,z],.091,.058,.097,8,turn/2);
    drum(m.brass,[x,.975,z],.077,.036,.055,8);
    ball(m.bronze,[x,1.059,z],.087,.085,.087,10);
    for (const y of [.151,.897]) box(f,m.bronze,0,y,0,1.209,.046,.047);
    for (const s of both) {
      box(f,m.bronze,s*.488,.526,.003,.018,.714,.019);
      box(f,m.iron,s*.399,.526,.003,.013,.732,.012);
      for (const sign of both) {
        const at = (u: number, h: number) => f(u*s,.52+h*sign,.014);
        g.beam(at(.01,.091),at(.405,.29),.014,m.bronze);
        g.beam(at(.399,.14),at(.137,.012),.015,m.bronze);
        g.beam(at(.435,.28),at(.435,.142),.015,m.bronze);
      }
      g.beam(f(.073*s,.524,.011),f(.073*s,.879,.011),.016,m.iron);
      g.beam(f(.073*s,.179,.011),f(.073*s,.495,.011),.016,m.iron);
    }
    box(f,m.bronze,0,.523,.017,.134,.076,.027);
    const base = sector(i,.679);
    const [bx,,bz] = ringPoint(i,.679,0);
    const front = localFace(bx,bz,(i+4)*turn);
    box(base,m.bronze,0,.611,.01,.558,.979,.05);
    stripe(front,m.opal,0,.617,.022,.273,.782);
    stripe(front,m.moulding,0,.617,.029,.137,.782,3,6,true);
    for (const s of both) box(base,m.brass,.191*s,.61,-.031,.017,.924,.019);
    light(base(0,.6,-.121),.207);
  }
  drum(m.nero,[0,.112,0],.811,.125,.773,8,turn/2);
  drum(m.iron,[0,.205,0],.758,.076,.723,8,turn/2);
  drum(m.bronze,[0,1.048,0],.717,.154,.976,24);
  drum(m.bronze,[0,1.184,0],.981,.143,.988,32);
  drum(m.bronze,[0,1.412,0],.528,.326,.537,32);
  for(const y of [1.288,1.553]) drum(m.brass,[0,y,0],.538,.014,.539,32);
  drum(m.bronze,[0,1.575,0],.55,.033,.556,32);
  flowers(k,0,1.23,0,1.083,90);
  for(let j=0;j<11;j++) {
    const a=.587*j+.16*Math.sin(j*5.3);
    const fern = localFace(.708*Math.sin(a),.708*Math.cos(a),-a);
    const height=.292+.086*Math.cos(j*2.84);
    const point=(v:number,across=0)=>fern(.113*v+across,1.278+v*height-.131*v*v-.27*Math.abs(across),v*.437);
    for(let i=0;i<8;++i) {
      const t=.13+i*.101;
      g.beam(point(t-.085),point(t+.018),.006,m.foliage);
      for(const side of both) {
        const span=side*.118*(1-t*t);
        const a=point(t),b=point(t+.021,.56*span),c=point(t+.115,span),d=point(t+.062,.58*span);
        k.quad(m.foliage,a,b,c,d);
      }
    }
  }
}

// Shi Senbin's anniversary sculpture, unveiled in 2019, faces south-east.
// The 1,580 cast feathers are modelled as individual folded facets. Their
// lengths, rows and overlap follow the silhouette rather than a scan.
export function crystalDove(k: AtriumKit) {
  plinth(k);
  const {g,m,ball,quad,tri} = k;
  const fly = localFace(0,0,-.419);
  const wingPlane = localFace(0,0,-.074);
  type Surface = (u: number, v: number, lift: number) => Vec3;
  const feather = (surface: Surface, u: number, v: number, w: number, h: number, lift: number, scallop = false) => {
    const at = (x: number,y: number,d: number) => surface(u+x*w,v+y*h,d*lift);
    const bottom = at(0,0,.09), mid = at(0,.578,1.03), end = at(0,1,scallop ? 1.235 : .836);
    for (const side of both) {
      const a = at(.481*side,.42,.342), b = at(.468*side,.797,scallop ? .605 : .427);
      const c = at(.329*side,.931,scallop ? .927 : .54);
      const l=side/2+.5;
      tri(m.crystal,bottom,mid,a,[.5,0],[.5,.578],[l,.42]);
      tri(m.crystal,a,mid,b,[l,.42],[.5,.578],[l,.797]);
      tri(m.crystal,b,mid,c,[l,.797],[.5,.578],[.5+side*.29,.946]);
      if(scallop) {
        const tip = at(.177*side,.987,1.17);
        tri(m.crystal,c,mid,tip,[.5+side*.329,.931],[.5,.578],[.5+side*.177,.987]);
        tri(m.crystal,tip,mid,end,[.5+side*.177,.987],[.5,.578],[.5,1]);
      } else tri(m.crystal,c,mid,end,[.5+side*.329,.931],[.5,.578],[.5,1]);
    }
  };
  // Horizontal sections: height, half-width, half-depth, offset along beak.
  const profile = [
    [2.919,.032,.049,.541],[2.881,.121,.142,.543],[2.788,.175,.184,.537],
    [2.686,.17,.212,.504],[2.631,.184,.224,.461],[2.574,.212,.256,.365],
    [2.505,.257,.317,.252],[2.451,.287,.375,.167],[2.349,.331,.439,.105],
    [2.217,.361,.453,.081],[2.098,.333,.393,.045],[2.013,.309,.365,.048],
    [1.891,.323,.36,.043],[1.777,.367,.39,.022],[1.646,.462,.476,.012],
    [1.584,.495,.495,.003],
  ];
  const body: Surface = (u,v,d) => {
    const pos = THREE.MathUtils.clamp(v,0,1)*(profile.length-1);
    const index = Math.min(Math.floor(pos),profile.length-2);
    const [y,w,h,z] = profile[index].map((a,i)=>THREE.MathUtils.lerp(a,profile[index+1][i],pos-index));
    return fly((w+d)*Math.sin(u),y,z+(h+d)*Math.cos(u));
  };
  const rows = [9,10,11,12,14,15,16,17,20,21,23,25,30,30,30,29,28,27,25,24,23,22,22,22];
  for (let row=0;row<rows.length;row++) {
    const n = rows[row], d = row<7 ? .016 : row<19 ? .03 : .049;
    const spread = row>=19 ? 2.8 : 1.84;
    for (let j=0; j<n; j++) {
      const angle = (j+(row%2)*.5)*tau/n;
      const mantle = row>=18;
      const v = row/(rows.length+(mantle ? Math.min(spread,1.854) : spread)-1);
      const variation = .034*Math.sin(2.56*j+row*1.979);
      const plume: Surface = (a,b,h) => body(a,b,h*(1+.056*Math.cos(j*2.73))+
        (mantle ? .012*(1-Math.cos(n*(a-angle))) : 0));
      const length = Math.min(1-v,spread*(1+variation)/(rows.length+spread-1));
      feather(plume,angle,v,tau*(mantle ? 1.49 : 1.34)/n,length,mantle ? .069 : d,mantle);
    }
  }
  for (let i=0;i<profile.length-1;i++) for (let j=0; j<16; j++) {
    const p=(a: number,b: number) => body(a*tau/16,b/(profile.length-1),0);
    quad(m.crystal,p(j,i),p(j+1,i),p(j+1,i+1),p(j,i+1));
  }
  ball(m.crystal,fly(0,2.854,.543),.102,.063,.121,12);
  const span = [12,13,15,17,18,19,20,21,21,19,17,15,12];
  for (const side of both) {
    // Raised wings curve forward at the shoulder. Primary feathers sweep
    // backward at their tips. Front and rear are separately shingled.
    const wing: Surface = (u,v,d) => {
      const spread = Math.sin(Math.PI*THREE.MathUtils.clamp(v,0,1));
      const tip = THREE.MathUtils.smoothstep(v,.72,1);
      const w = .184*(1-v)+.301*spread+.06+.086*tip;
      const bow = (1-u*u)*(.072+.112*spread)+.013;
      const x = .193+.876*v+.048*Math.sin(5.39*v)+d*bow-.136*u*spread;
      const y = 2.268+1.296*v-.11*d*bow+.141*u*spread+.095*tip*u;
      const z = .047-.451*v*v+u*w-.071*spread;
      return wingPlane(x*side,y,z);
    };
    for (const front of both) {
      for (let i=0; i<span.length; i++) {
        const n = span[i], v = i/15.82;
        const h = (i<8 ? 2.1 : 3.56)/15.82;
        for (let j=0;j<n;j++) {
          const u = (2*j+1+(i%2)*.435)/n-1;
          const edge = j===0 && i>1;
          const quill: Surface = (a,b,d) => {
            const sweep = edge ? .222*(b-v)/h : 0;
            return wing(a-sweep,b,front*(.28+.412*d));
          };
          feather(quill,u,v,(edge ? 3.64 : 2.81)/n,h*(1+.14*Math.sin(j*2.7)),1,true);
        }
      }
      for (let i=0; i<10; i++) for (let j=0; j<4; j++) {
        const p=(a:number,b:number)=>wing(a/2-1,b*.097,.266*front);
        quad(m.crystal,p(j,i),p(j+1,i),p(j+1,i+1),p(j,i+1));
      }
    }
  }
  for (const s of both) {
    const tail: Surface = (a,b,d) => fly(a*(.245+.32*b),1.996+.344*b-.13*a*a+.038*d*s,-.159-1.026*b+.19*a*a);
    for(let i=0; i<5; i++) {
      const n = i===0 && s<0 ? 19 : 20;
      for(let j=0; j<n; j++) feather(tail,(2*j+1)/n-1,i*.151,2.691/n,.369+.05*Math.sin(j*.812),1.52,true);
    }
  }
  // Small warm irises, dark pupils and an olive sprig keep the bird readable
  // in silhouette against the amber glass behind it.
  for (const s of both) {
    ball(m.brass,fly(s*.151,2.766,.64),.032,.03,.03,10);
    ball(m.iron,fly(s*.167,2.765,.649),.019,.019,.019,10);
    ball(m.opal,fly(s*.177,2.773,.647),.004,.004,.004,6);
    const beak = fly(0,2.672+s*.012,.908);
    const left = fly(-.077,2.713+s*.017,.678), right = fly(.077,2.713+s*.017,.678);
    const crown = fly(0,2.704+s*.068,.782);
    tri(m.crystal,left,beak,crown,[0,2],[1,2],[.5,3]);
    tri(m.crystal,crown,beak,right,[0,2],[1,2],[.5,3]);
    g.beam(fly(.068*s,2.707,.705),fly(.002*s,2.675,.881),.009,m.bronze);
  }
  g.beam(fly(-.185,2.639,.913),fly(.103,2.709,.797),.013,m.foliage);
  g.beam(fly(-.185,2.639,.913),fly(-.294,2.574,.947),.011,m.foliage);
  for (let j=0; j<6; j++) {
    const x = -.232+.052*j;
    const leaf = (h: number, s: number) => fly(x-.097*h,2.618+h*(j%2 ? .046 : -.054)+.016*j+.024*s,.93-.021*j+.016*s);
    quad(m.foliage,leaf(0,0),leaf(.58,1),leaf(1,0),leaf(.52,-1));
  }
}
