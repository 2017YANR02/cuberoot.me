import type { Vec3 } from './space-state';
import { bridge, ends, flanks, ground, portalHead, ridge, sides, valley, westDoors, type Pavilion } from './space-shanghai-expo-exhibition-kit';
import { roofWall, soffitBase } from './space-shanghai-expo-exhibition-roof';

// Public aprons stop inside the site's service loop, way/594109495.
// This floor remains continuous through every public doorway.
export function groundPlane({ m, floor, vertical }: Pavilion) {
  for (const s of sides) {
    const z = s*123, x = s*151.2;
    vertical(m.soffit,ends(s,0,z),-151.2,151.2,-.09,ground);
    vertical(m.soffit,flanks(s,x,0),-123,123,-.09,ground);
    for (let i=0; i<12; i++) {
      const a = -151.2+25.2*i, b = a+25.2;
      floor(m.apron,a,b,Math.min(90*s,z),Math.max(90*s,z));
    }
    // Drain slots, joint bands and marking at the two waiting areas.
    for (const dz of [96.4,109.84,119.6]) {
      floor(m.graphite,-147,147,dz*s-.064,dz*s+.064,ground+.009);
      floor(m.steel,-147,147,dz*s+.085,dz*s+.12,ground+.009);
    }
    for (let i=-8;i<=8;i++) {
      const u = 18*i;
      floor(m.basalt,u-.155,u+.155,Math.min(93*s,122*s),Math.max(93*s,122*s),ground+.005);
    }
    for (let i=0;i<6;i++) {
      const a = -90+i*30, b = a+30;
      floor(m.apron,Math.min(144*s,x),Math.max(144*s,x),a,b);
    }
  }
  for (let j=0; j<10; j++) {
    const a = -90+18*j, b = a+18;
    floor(m.terrazzo,-9,45,a,b);
    for (let x=-144; x<-9; x+=27) floor(m.concrete,x,x+27,a,b);
    for (let x=45; x<144; x+=33) floor(m.concrete,x,x+33,a,b);
  }
}

// Plan, section and string truss dimensions including the flat 36 m
// central cable section in H1, IASS 2009, figs. 3-4.
// https://riunet.upv.es/server/api/core/bitstreams/d71ed10a-2f0d-4bb8-94c7-9612d76d3c24/content
export function stringTrusses({ m, post, floor }: Pavilion) {
  const bottom = ground+22.89;
  for (let z=-72; z<=72; z+=18) {
    const high = (z%36 ? ridge-1.18 : ridge-.47);
    const apex = (x: number): Vec3 => [x,high,z];
    // Common continuous upper and lower chords, spanning the 126 m
    // hall, service walls and atrium (54 m), then two 45 m roof bays.
    m.steel.strut(apex(-135),apex(135),.275,6);
    for (const s of sides) {
      const low = (x: number): Vec3 => [x,bottom,z+s*1.5];
      m.steel.strut(low(-135),low(135),.213,6);
      for (let x=-135; x<135; x+=9) {
        m.steel.chain([low(x),apex(x+4.5),low(x+9)],.107);
      }
      const saddle = (x: number): Vec3 => [x,ground+14.812,z+s*.71];
      m.dark.chain([low(-135),saddle(-90),saddle(-54),low(-9)],.134);
      for (const x of [-90,-54]) {
        m.steel.chain([low(x-4.5),saddle(x),low(x+4.5)],.191);
        m.graphite.strut([x-.52,ground+14.812,z+s*.71],[x+.52,ground+14.812,z+s*.71],.216);
      }
    }
    for (const x of [-135,-9,45,90,135]) {
      const opening = x===-9 ? westDoors.find(([u,w])=>Math.abs(u-z)<w+.325) : undefined;
      if (opening) {
        // A column on the uninterrupted structural grid would cut
        // through H1-2. Terminate it at the head of the clear opening
        // and carry the header back to the two service piers.
        const [u,w] = opening;
        m.graphite.strut([x,portalHead-.03,u-w-.36],[x,portalHead-.03,u+w+.36],.735,4,.225);
        post(m.steel,x+.294,z,portalHead,bottom+.1,.645);
      } else post(m.steel,x,z,x<0 ? ground:bridge,bottom+.1,x===90 ? .8:.645);
      m.steel.strut([x,bottom,z-1.54],[x,bottom,z+1.54],.35);
    }
    for (let x=-130.5;x<-9;x+=9) {
      const y = bottom-.105;
      m.steel.strut([x,y,z-1.5],[x,y,z+1.5],.157);
      floor(m.lamp,x-.33,x+.33,z-.153,z+.153,y-.082);
    }
  }
  for (let x=-132; x<-9; x+=3) {
    const p: Vec3[] = [];
    for (let z=-90; z<=90; z+=18)
      p.push([x,z%36 ? valley-.36 : ridge-.38,z]);
    // Thin angle purlins. One horizontal flange and one vertical
    // web suffice at this height, even from the hall floor.
    for (let i=1;i<p.length;i++) {
      const a=p[i-1], b=p[i];
      m.soffit.quad(a,b,[x+.106,b[1],b[2]],[x+.106,a[1],a[2]]);
      m.steel.quad(a,b,[x,b[1]-.165,b[2]],[x,a[1]-.165,a[2]]);
    }
  }
}

export function endWalls({ m, vertical, box }: Pavilion) {
  for (const s of sides) {
    // Close the upper strip behind the canopy. The overhang is an
    // outdoor waiting area, with the glass wall a full bay behind it.
    for (let x=-144;x<144;x+=18) {
      const a = s*roofWall(x), b = s*roofWall(x+18);
      const y = soffitBase(x), t = soffitBase(x+18);
      m.graphite.quad([x,y,a],[x,valley+.32,a],[x+18,valley+.32,b],[x+18,t,b]);
      m.graphite.quad([x,valley+.32,a],[x,valley+.32,88.8*s],
        [x+18,valley+.32,88.8*s],[x+18,valley+.32,b]);
      if (x===0 || x===18) continue;
      m.steel.strut([x,ground,s*(roofWall(x)-.41)],[x,y,s*(roofWall(x)-.41)],.225);
      for (let row=0;row<4;row++) {
        const h = ground + 5.52+row*3.13;
        m.steel.strut([x,h,a-s*.34],[x+18,h,b-s*.34],.094);
      }
    }
    // At each public entrance a flat ceiling over the security area
    // terminates at the first open well. Long recessed light channels
    // alternate with the solid strips, as seen on the north desk.
    vertical(m.glass,ends(s,18,88.53*s),-17.99,17.99,bridge,ground+23.52);
    m.steel.strut([0,bridge+.09,88.53*s],[36,bridge+.09,88.53*s],.185);
    for (let i=0; i<4; i++) {
      const x = 3.8+9.45*i;
      for (let j=0; j<3; j++) {
        const z = s*(68.1+7.2*j);
        box(m.graphite,x-.132,x+.132,z-1.22,z+1.22,bridge-1.077,bridge-1.004);
        m.lamp.strut([x,bridge-1.102,z-.61],[x,bridge-1.102,z+.61],.103);
      }
    }
  }
}

// H1 has eighteen covered floor trenches. Freight leaves remain
// shut on the equipment side; the three public throats opposite are
// open. H2 has 45 black posts and exposed suspended service rails.
// https://www.hapeshanghai.com/uploads/allimg/20241120/2-241120155530U4.pdf#page=7
// https://shgexpo.com/uploads/allimg/20251029/2-2510291424195N.pdf#page=7
export function showFloors({ m, vertical, floor, label, box, post }: Pavilion) {
  for (const s of sides) {
    const f = flanks(-s,s*135,0);
    vertical(m.graphite,f,-90,90,ground,ground+5.88);
    // Follow the sawtooth on the inside wall. A full ridge-height
    // rectangle would emerge through the sloping photovoltaic skin.
    for (let i=0;i<10;i++) {
      const a=-90+18*i, b=a+18;
      const ya=(i%2 ? ridge:valley)-.31, yb=(i%2 ? valley:ridge)-.31;
      m.ice.quad(f(a,ground+5.88),f(a,ya),f(b,yb),f(b,ground+5.88));
    }
    vertical(m.soffit,f,-90,90,ground+13.55,ground+14.2,.032);
    for (let j=0; j<60; j++) {
      const z=-88.5+j*3;
      vertical(m.dark,f,z-.201,z+.201,ground+14.74,ground+15.09,.07);
    }
    if (s === -1) {
      for (let j=0;j<6;j++) {
        const z = [-74,-45,-13,13,45,74][j];
        const high = Math.abs(z)===45;
        const w = high ? 3 : 2.15, h = ground + (high?5.4:4.2);
        vertical(m.louvre,f,z-w,z+w,ground,h,.151);
        m.steel.chain([f(z-w,ground,.177),f(z-w,h,.177),f(z+w,h,.177),f(z+w,ground,.177)],.16);
        vertical(m.jade,f,z-.42,z+.42,h+.16,h+.381,.192);
      }
    } else {
      for (let i=0;i<4;i++) {
        const z = -60.75+40.5*i;
        box(m.ivory,130.7,134.96,z-5.85,z+5.85,ground,bridge-.21);
        vertical(m.louvre,f,z-2.38,z+2.38,ground,ground+4.95,4.348);
        vertical(m.dark,f,z-2.37,z+2.37,ground+5.26,ground+6.35,4.347);
        label(m.ice,f,'H2-'+(i+8),z,ground+5.82,4.366,3.1,.623);
      }
    }
  }
  for (let i=0;i<18;i++) {
    const z = 9*(i-8.5);
    floor(m.basalt,-134.7,-9.22,z-.245,z+.245,ground+.006);
    floor(m.steel,-134.7,-9.22,z-.246,z-.213,ground+.012);
    floor(m.steel,-134.7,-9.22,z+.213,z+.246,ground+.012);
    for (let x=-126; x<-11; x+=18) floor(m.graphite,x-.32,x+.32,z-.198,z+.198,ground+.009);
  }

  // The slab has a dark underside in H2 and a hardened concrete
  // finish in H3. Follow the sawtooth glass out past the 180 m grid,
  // including the half-bays at the ends of the 90 m wide east hall.
  const underside = bridge-.89;
  floor(m.concrete,45,135,-90,90,bridge);
  m.graphite.quad([45,underside,-90],[135,underside,-90],[135,underside,90],[45,underside,90]);
  for (const side of sides) {
    const edge = side>0 ? 135 : 45;
    vertical(m.graphite,flanks(side,edge,0),-90,90,underside,bridge);
    for (const end of sides) {
      vertical(m.ivory,flanks(-side,edge,end*90.65),-.65,.65,ground,ground+18.17);
    }
    const point = (x: number, y: number, outer: boolean): Vec3 =>
      [x,y,side*(outer ? Math.max(90,roofWall(x)-.1) : 90)];
    for (const peak of [45,72,108,135]) {
      for (const sign of sides) {
        const foot = peak+sign*((peak===45||peak===135)?9:18);
        if (foot<45 || foot>135) continue;
        const face = (y: number) => {
          const a = point(peak,y,false), b = point(peak,y,true), c = point(foot,y,false);
          if (sign===side) return [a,b,c] as const;
          return [a,c,b] as const;
        };
        const [a,b,c] = face(bridge), [u,v,w] = face(underside);
        m.concrete.triangle(a,b,c);
        m.graphite.triangle(u,w,v);
        m.soffit.quad(point(peak,bridge,true),point(foot,bridge,false),
          point(foot,underside,false),point(peak,underside,true));
      }
    }
  }
  // Exposed service plane in H2.
  for (let z=-72; z<=72; z+=18) {
    m.dark.strut([45,ground+10.56,z],[135,ground+10.56,z],.672,4,1.127);
    for (let x=54; x<=126; x+=18) {
      post(m.dark,x,z,ground,bridge-.874,.7);
      post(m.graphite,x,z,ground+.012,ground+.302,.774);
      for (const face of sides) {
        for (let n=0; n<3; n++) {
          const y = ground+.288*n+.39;
          const u = x+face*.354;
          m.gilt.quad([u,y,z-.344],[u,y+.134,z-.344],[u,y+.398,z-.105],[u,y+.27,z-.105]);
        }
      }
    }
  }
  for (let i=0;i<10;i++) {
    const x = 49.5+i*9;
    m.soffit.strut([x,ground+10.05,-90],[x,ground+10.05,90],.92,4,.658);
    m.dark.strut([x+1.86,ground+10.88,-90],[x+1.86,ground+10.88,90],.49,4,.541);
    for (let n=0;n<10;n++) {
      const z=-81+n*18;
      // Flared air terminal with a recessed dark mouth.
      const nozzle = (k: number, base: boolean): Vec3 => {
        const phase = k*Math.PI/3, r = base?.411:.232;
        return [x+r*Math.cos(phase),ground+(base?9.23:9.78),z+r*Math.sin(phase)];
      };
      for (let k=0;k<6;k++) {
        m.ice.quad(nozzle(k,false),nozzle(k,true),nozzle(k+1,true),nozzle(k+1,false));
        if (k>=1 && k<=4) m.dark.triangle(nozzle(0,true),nozzle(k,true),nozzle(k+1,true));
      }
      floor(m.lamp,x+1.32,x+2.41,z-.15,z+.15,ground+9.64);
      vertical(m.graphite,ends(1,x+1.86,z),-.046,.046,ground+9.64,ground+10.94);
      vertical(m.graphite,flanks(1,x+1.86,z),-.046,.046,ground+9.64,ground+10.94);
    }
  }
}
