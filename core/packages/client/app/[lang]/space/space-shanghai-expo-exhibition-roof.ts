import type { Vec3 } from './space-state';
import type { Members } from './space-shanghai-tower-members';
import { ends, flanks, ground, ridge, valley, sides, type Pavilion } from './space-shanghai-expo-exhibition-kit';

// The nine primary trusses run east-west. The folds are perpendicular
// to them, 36 m on centre with a 3 m rise. The raised slot at each low
// line encloses the upper chord. The atrium replaces a half-bay of PV
// with daylight glazing, visible from the two bridges.
// https://www.pipcn.net/research/201108/15080.htm, figures 4 and 5
// https://www.chinaweddingexpo.com.cn/list/23.html, roof photograph
export function foldedRoof({ m, vertical }: Pavilion) {
  for (let x = -108; x < 144; x += 72) {
    for (let z = -108; z <= 108; z += 36) {
      for (const sz of sides) {
        if (Math.abs(z + sz*18) > 108) continue;
        const edge = Math.abs(z) === 108;
        const span = edge ? 17.7 : 16.8;
        const run = edge ? 108.9 * sz * -1 : z;
        for (const sx of sides) {
          const axis = x === 36 && sx === -1;
          const point = (u: number, v: number, depth = 0): Vec3 =>
            [x + sx*u, ridge - 3*v + depth, run + sz*span*v];
          const strip = (v: number, u: number, end: number) => {
            m.steel.quad(point(u,v,.022), point(u,v+.008,.022), point(end,v+.008,.022), point(end,v,.022));
          };
          // Each quarter of the diamond is a distinct roof plane.
          const skin = (part: Members, a: Vec3, b: Vec3, c: Vec3) => {
            if ((b[2]-a[2])*(c[0]-a[0]) > (b[0]-a[0])*(c[2]-a[2])) part.triangle(a,b,c);
            else part.triangle(a,c,b);
          };
          const p = point(0,0), q = point(36,0), r = point(0,1), s = point(36,1);
          if (axis && !edge) {
            skin(m.skylight,p,r,q);
            skin(m.glass,r,s,q);
            // Narrow steel cross-ties and a translucent ceiling sail.
            for (let i=1; i<12; i++) m.steel.strut(point(i*3,0,-.11),point(i*3,1,-.11),.083);
            for (const i of [0, 1]) {
              m.dark.quad(point(2,.51*i+.143,.062),point(2,.51*i+.29,.062),
                point(6.2,.51*i+.29,.062),point(6.2,.51*i+.143,.062));
            }
          } else {
            skin(edge ? m.soffit : m.ice,p,q,r);
            skin(m.pv,q,r,s);
            if (!edge) {
              // A smaller folded metal light scoop sits within the
              // white diamond. Its short end is open to the sky.
              const a = point(12,0,.045), b = point(0,.45,.046);
              const c = point(0,0,.53);
              skin(m.sheet,a,b,c);
              m.steel.strut(a,b,.135);
              const under = x < 0 ? m.graphite : m.soffit;
              const lower = (u: number, v: number) => point(u,v,-.31);
              if (sx === sz) under.quad(lower(0,0),lower(36,0),lower(36,1),lower(0,1));
              else under.quad(lower(0,0),lower(0,1),lower(36,1),lower(36,0));
              m.skylight.triangle(point(11.6,0,-.327),point(0,.438,-.327),point(0,0,-.37));
            }
            // The little flues set in the blue cells are paired on
            // either side of the 72 m expansion bays.
            for (let i=0; i<3; i++) {
              const a = 15.5 + 2.9*i;
              m.dark.quad(point(a,.791,.051),point(a,.892,.051),point(a+2.6,.892,.051),point(a+2.6,.791,.051));
            }
            for (let j=1;j<6;j++) {
              const t = j/6;
              strip(t,36*(1-t),36);
              m.steel.quad(point(36*t,1-t,.031), point(36*t,1,.031),
                point(36*t+.112,1,.031), point(36*t+.112,1-t,.031));
            }
          }
          m.ice.strut(point(36,0,.06),point(0,1,.06),.22,4,.104);
          if (sx > 0 || x === -108) m.steel.strut(point(36,0,.045),point(36,1,.045),.143);
        }
      }
    }
    for (let z = -90; z <= 90; z += 36) {
      // Three-faced monitor, uninterrupted across all four halls.
      for (const side of sides) {
        const a = z + side*1.2, b = z + side*.54;
        m.sheet.quad([x-36,valley,a],[x-36,ridge-.82,b],[x+36,ridge-.82,b],[x+36,valley,a]);
      }
      m.soffit.quad([x-36,ridge-.82,z-.54],[x-36,ridge-.82,z+.54],
        [x+36,ridge-.82,z+.54],[x+36,ridge-.82,z-.54]);
    }
  }
  for (const sign of sides) {
    // Fascias and short parapet returns. The green walls stop at the
    // enclosed hall, leaving the 18.9 m end wings as open porticoes.
    const z = sign * 108.9, x = sign * 144;
    vertical(m.ice,ends(sign,0,z),-144,144,ridge-.57,ground+27.2);
    m.steel.strut([-144,ridge+.87,z],[144,ridge+.87,z],.159);
    m.dark.strut([-144,ridge-.554,z],[144,ridge-.554,z],.103);
    vertical(m.sheet,flanks(sign,x,0),-108.9,108.9,ridge-.58,ground+27.2);
    m.steel.strut([x,ridge+.87,-108.9],[x,ridge+.87,108.9],.159);
    for (const end of sides) {
      m.graphite.triangle([x,ground+19.8,end*90],[x,ridge-.58,end*90],[x,ridge-.58,end*108.9]);
      for (let j=0; j<9; j++) {
        const f = j/9, a = 90+18.9*f, b = a+1.05;
        const y = ground+19.8+(ridge-.58-ground-19.8)*f;
        m.steel.chain([[x+sign*.068,ridge-.58,end*a],[x+sign*.068,y,end*a],
          [x+sign*.068,ridge-.58,end*b]],.108);
      }
    }
  }
}

// The plan alternates a 36 m projected bay and a shallow crease. The
// same edge also sets out the tops of the punched curtain screens.
export const reveal = (x: number) => Math.abs(x - 36*Math.round(x/36))/18;
export const roofWall = (x: number) => 90 + 2.62 * (1-reveal(x));
export const soffitBase = (x: number) => ground + 19.8 - 3.05*reveal(x);

export function entranceEaves({ m, post }: Pavilion) {
  for (const s of sides) {
    const seat = (x: number): Vec3 => [x,soffitBase(x),s*roofWall(x)];
    const lip = (x: number): Vec3 => [x,ridge-.57,s*108.9];
    for (let x=-144; x<144; x+=36) {
      const center = seat(x+18);
      m.soffit.triangle(seat(x),center,lip(x));
      m.graphite.triangle(center,lip(x+36),lip(x));
      m.steel.triangle(center,seat(x+36),lip(x+36));
      // A thin revealed line at each valley and the return of the
      // stainless soffit make the alternating triangles legible.
      m.dark.strut(lip(x),center,.144);
      m.steel.strut(lip(x+36),center,.143);
    }
    for (let x=-144; x<=144; x+=36) {
      const u = x * .997;
      const at = s*106.2;
      // The pair opens along the *depth* of the portico, not along
      // its length. The splayed feet are visible from the side plaza.
      const head: Vec3 = [u,ground+19.14,at];
      for (const dz of [-1.62,1.62]) {
        m.ice.strut([u,ground,at+dz],head,.483,9);
        post(m.steel,u,at+dz,ground,ground+.47,.655,9);
      }
      m.ice.strut(head,[u,ridge-.57,at],.48,9);
      post(m.steel,u,at,ground+18.99,ground+19.27,.651,9);
      post(m.steel,u,at,ground+24.7,ground+25.71,.823,9);
      post(m.lamp,u,at,ground+24.83,ground+24.89,.86,9);
    }
  }
}
