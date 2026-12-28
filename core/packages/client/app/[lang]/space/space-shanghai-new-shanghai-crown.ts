import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { club, deck, grid, pi, signs, tau, type Kit } from './space-shanghai-new-shanghai-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const sectors = 36;
const radius = 12.78;
const polar = (angle: number, r: number, y: number): Vec3 => [r*Math.cos(angle), y, r*Math.sin(angle)];

// The square penthouse seen between the re-entrant glass corners becomes
// a circular neck, then three outward-stepping steel saucers. The glass
// drum below the helipad remains transparent around its entire perimeter.
export function skyCrown(k: Kit) {
  const { m, box, drum, ring } = k;
  const shoulder = grid(36) + .144;
  box(m.nickel, 0, shoulder + 3.145, 0, 26.195, 6.29, 26.195);
  for (let i = 0; i < 4; i++) {
    const f = localFace(0, 0, i*pi/2);
    for (let j = -8; j <= 8; j++) {
      m.dark.strut(f(j*1.456, shoulder + .039, 13.105), f(j*1.456, shoulder + 6.285, 13.105), .054);
      if (j%2 === 0) m.lamp.strut(f(j*1.456-.16,shoulder+.26,13.14), f(j*1.456+.16,shoulder+.26,13.14), .141);
    }
    for (const s of signs) {
      sheet(m.vent, f, shoulder+.44, shoulder+5.241, s*9-1.48, s*9+1.48, 13.129);
    }
    m.dark.strut(f(-13.1,shoulder+6.29,13.117), f(13.1,shoulder+6.29,13.117), .219);
  }
  drum(m.alloy, 0, 156.25, 0, 8.34, 2.51, 8.34, sectors);
  // A turned profile with a single wall per surface, including the treads.
  function flange(mat: Members, y: number, r: number, y2: number, r2: number) {
    for (let i = 0; i < sectors; i++) {
      const a = i*tau/sectors, b = (i+1)*tau/sectors;
      mat.quad(polar(a,r,y), polar(a,r2,y2), polar(b,r2,y2), polar(b,r,y));
    }
  }
  for (const [i,r] of [8.34,9.82,11.3].entries()) {
    const base = 157.396 + 1.865*i;
    flange(m.dark, base, r, base + .878, r + 1.48);
    flange(m.alloy, base+.878, r+1.48, base+1.789, r+1.48);
    flange(m.cove, base+1.789, r+1.48, base+1.865, r+1.48);
  }
  drum(m.dark, 0, club - .198, 0, radius, .384, radius, sectors);
  drum(m.stone, 0, club - .049, 0, radius-.116, .098, radius-.116, sectors);
  const soffit = deck - 1.18;
  drum(m.white, 0, soffit + .085, 0, radius, .17, radius, sectors);
  drum(m.alloy, 0, deck-.515, 0, 14.46, 1.012, radius-.015, sectors);
  drum(m.dark, 0, deck - .081, 0, 14.63, .162, 14.63, sectors);
  ring(m.white, 0, deck+.012, 0, 10.38, .414, 72);
  ring(m.brass, 0, deck+.013, 0, 13.96, .17, 72);
  for (const s of signs) {
    box(m.white, s*2.21, deck+.007, 0, .925, .017, 7.92);
    box(m.brass, 0, deck+.006, s*11.91, .281, .015, 2.135);
  }
  box(m.white, 0, deck+.009, 0, 3.483, .014, 1.014);

  const chord = 2*radius*Math.sin(pi/sectors), flat = radius*Math.cos(pi/sectors);
  for (let i = 0; i < sectors; i++) {
    const a = i*tau/sectors, b = (i+1)*tau/sectors;
    const f = localFace(0,0,(a+b)/2-pi/2);
    sheet(m.clear, f, club+.221, soffit-.115, -chord/2, chord/2, flat);
    m.alloy.strut(polar(a,radius,club), polar(a,radius,soffit), .083);
    m.dark.strut(polar(a,radius-.096,club+.109), polar(b,radius-.096,club+.109), .278, 4, .277);
    m.alloy.strut(polar(a,radius-.032,soffit-.073), polar(b,radius-.032,soffit-.073), .168);
    m.cove.strut(polar(a,11.78,soffit-.028), polar(b,11.78,soffit-.028), .092);
    if (i%3 === 0) {
      m.dark.strut(polar(a,8.33,155.08), polar(a,8.33,157.497), .226);
      // The radial ribs follow the turned steps so the brackets emerge
      // from the skirt at each lip, with no stray tips through the cladding.
      for(let j=0;j<3;j++) {
        const r=8.34+1.48*j,y=157.396+1.865*j;
        m.satin.strut(polar(a,r,y),polar(a,r+1.48,y+.878),.147);
        m.satin.strut(polar(a,r+1.48,y+.878),polar(a,r+1.48,y+1.865),.147);
      }
    }
    // Raised radial perimeter net, outside the flat landing circle.
    m.dark.strut(polar(a,14.415,deck-.163), polar(a,15.554,deck+.686), .126);
    for (let j = 1; j <= 3; j++) {
      const r = 14.415 + 1.139*j/3, y = deck-.163 + .849*j/3;
      m.alloy.strut(polar(a,r,y), polar(b,r,y), j === 3 ? .108 : .042);
    }
    if (i%6 === 0) {
      const [x,,z] = polar(a,14.395,deck);
      drum(m.chrome,x,deck+.141,z,.156,.285,.181,8);
      drum(m.beacon,x,deck+.357,z,.112,.158,.117,8);
    }
  }
  diningRoom(k,soffit);
}

// Published descriptions place a panoramic restaurant at the top. Tables
// and the service island are an interpretation, with a clear outer aisle.
function diningRoom({ m,g,box,drum,ring,rect }: Kit, soffit: number) {
  const h=soffit-club;
  drum(m.walnut,0,club+h/2,0,4.58,h+.012,4.58,32);
  drum(m.brass,0,club+.073,0,4.634,.15,4.634,32);
  drum(m.brass,0,soffit-.15,0,4.645,.213,4.645,32);
  for (const s of signs) {
    box(m.brass, s*4.43, club+1.254, 0, .377, 2.52, 2.294);
    box(m.dark, s*4.636, club+1.17, 0, .065, 2.341, 1.925);
    for (const t of signs) box(m.alloy, s*4.68, club+1.146, t*.462, .08, 2.287, .886);
  }
  const trim=new THREE.RingGeometry(7.007,7.145,64).rotateX(pi/2);
  g.add(trim,m.lamp.material,[0,soffit-.018,0]);
  ring(m.brass,0,club+.003,0,7.835,.047,64);
  ring(m.walnut,0,club+.004,0,7.781,.137,64);
  ring(m.satin,0,club+.005,0,10.82,.087,64);
  for(let i=0;i<24;i++) {
    const a=i*tau/24;
    const [x,,z]=polar(a,5.855,club);
    g.add(new THREE.CircleGeometry(.117,10).rotateX(pi/2),m.lamp.material,[x,soffit-.015,z]);
    if(i%12===0) continue;
    m.brass.strut(polar(a,4.543,club+.11),polar(a,4.543,soffit-.09),.104);
  }
  // Leave both view axes free of columns and pendant shades.
  for (let j = 0; j < 9; j++) {
    const a = tau*(j+.36)/9;
    const [x,,z] = polar(a, 9.311, club);
    const f = localFace(x,z,a-pi/2);
    drum(m.dark, x, club+.027, z, .357, .055, .371, 12);
    drum(m.brass, x, club+.387, z, .069, .686, .089, 10);
    drum(m.walnut, x, club+.753, z, .742, .081, .697, 24);
    drum(m.white, x, club+.8, z, .674, .017, .671, 24);
    drum(m.brass, x, club+.943, z, .025, .269, .032, 8);
    drum(m.lamp, x, club+1.13, z, .097, .13, .138, 12);
    for (const s of signs) {
      const [px,,pz] = f(s*.39,club,0);
      drum(m.white, px, club+.83, pz, .158, .047, .104, 12);
      ring(m.brass,px,club+.856,pz,.146,.008,12);
      for (const t of signs) {
        m.satin.strut(f(s*.281,club+.82,t*.209),f(s*.517,club+.82,t*.209),.016);
        m.satin.strut(f(s*.254,club+.82,t*.209),f(s*.336,club+.82,t*.209),.032,4,.012);
      }
      const [tx,,tz] = f(s*.297,club,.251);
      drum(m.clear, tx, club+.915, tz, .047, .153, .03, 8);
      const [u,,v] = f(1.002*s,club,0);
      drum(m.navy,u,club+.434,v,.311,.134,.303,12);
      for (const t of signs) {
        m.brass.strut(f(s*.879,club,t*.223), f(s*.899,club+.412,t*.186), .031);
        m.brass.strut(f(s*1.213,club,t*.223), f(s*1.198,club+.846,t*.182), .036);
      }
      rect(m.navy, f, s*1.237, club+.712, 0, .105, .499, .527);
      rect(m.brass,f,s*1.237,club+.966,0,.073,.022,.482);
    }
  }
}
