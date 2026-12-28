import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { block, localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import { angle, grade, origin, faces, pi, podium, roof, parapet, gallery, portal, side, type Kit } from './space-shanghai-qiantan-center-kit';

// Fifteen full three-metre bays between tangencies. Three shorter
// bays follow each radiused corner. Half-stations divide the glazing.
const glass = 26.36;
const nose = 27.24;
const finHalfWidth = .351;
const gardenRails = [
  [1.14,.03,.05],[3.05,.082,.064],[4.18,.39,.135],[7.29,.084,.064],[8.39,.41,.135],
  [11.54,.087,.064],[12.6,.41,.135],[15.77,.084,.064],[16.51,.38,.135],
] as const;
export function at(i:number, n:number, y:number, out=glass, shift=0):Vec3 {
  if (n<0) return at((i+3)%4,n+18,y,out,shift);
  if (n>=18) return at((i+1)%4,n-18,y,out,shift);
  if (n<=15) return side(i,-22.5+n*3+shift,y,out);
  const t=(n-15)*pi/6, c=Math.cos(t),s=Math.sin(t);
  return side(i,22.5+(out-22.5)*s+shift*c,y,22.5+(out-22.5)*c-shift*s);
}

// Three deeper service bands fit the horizontal breaks in the completed
// curtain wall. The positions in between are approximate. Level 48 is
// where the contractor records the start of the non-rectilinear fins.
const refuges = [16,31,44];
const pitch = 4.5;
const extra = (roof-podium-51*pitch)/refuges.length;
const floor = (n:number) => podium+(n-6)*pitch+refuges.filter(j=>j<n).length*extra;
const spring = floor(48);

// Tangent stations at a series of branch junctions, read from KPF's
// tower photograph and the view across Dongyu Road. The centre lines
// close in staggered pairs, leaving a reveal between two separate fins.
// Using one ordered set per height avoids coplanar crossed ribbons.
const regular = Array.from({length:18},(_,i)=>i);
const rows: [number,number[]][] = [
  [spring,regular],
  [232,[0,1,1.97,2.94,4.11,5.15,6.1,7,7.85,8.9,9.98,11.08,12.15,13.1,14.04,15.07,16.02,17]],
  [240,[.02,.88,1.76,2.66,4.34,5.27,6.31,7.12,7.57,8.75,9.97,11.49,12.14,13.3,14.28,15.4,16.08,17.14]],
  [246,[.04,.51,1.5,2.25,4.24,5.09,6.17,6.52,7.57,8.83,10.35,11.07,12.33,13.64,14.9,15.71,16.53,17.44]],
  [251,[.14,.69,1.7,2.08,3.8,4.88,5.84,6.74,7.73,9.16,10.16,10.42,12.41,14.18,14.43,15.29,16.94,17.76]],
  [256,[.04,1.04,2.2,2.69,3.5,4.58,5.51,7.26,8.28,9.38,9.67,10.46,12.73,13.65,14.66,14.91,16.9,17.71]],
  [261,[-.15,1.52,2.74,3.02,3.37,4.29,5.24,7.7,8.69,8.96,9.84,10.92,13.08,13.34,14.46,15.43,16.47,17.42]],
  [266,[-.03,1.91,2.47,2.95,3.77,4.05,5.24,7.87,8.14,9.18,10.31,11.58,12.49,13.72,14.18,15.83,16.17,17.14]],
  [270.3,[.06,1.94,2.2,3.18,3.45,4.23,5.44,7.41,8.4,9.29,10.57,11.81,12.09,13.17,14.34,15.47,16.43,16.82]],
  [274.6,[.04,1.46,2.49,2.75,3.72,4.62,5.76,7.12,8.29,9.2,10.42,11.47,12.43,12.69,14.13,15.15,16.31,17.04]],
  [parapet,regular],
];

function sections() {
  const out:[number,number[]][]=[[7.24,regular],[podium,regular],[spring,regular]];
  for (let k=1;k<rows.length;k++) {
    const [lo,a]=rows[k-1], [hi,b]=rows[k];
    const prev=rows[Math.max(k-2,0)][1],next=rows[Math.min(k+1,rows.length-1)][1];
    const slope=(p:number,q:number)=>p*q>0?2*p*q/(p+q):0;
    const steps=k>=2&&k<=5?3:2;
    for (let j=1;j<steps;j++) {
      const t=j/steps;
      const row=a.map((x,i)=>{
        const d=b[i]-x;
        const v1=slope(x-prev[i],d),v2=slope(d,next[i]-b[i]);
        return x+d*t*t*(3-2*t)+t*(1-t)*((1-t)*v1-t*v2);
      });
      out.push([lo+(hi-lo)*t,row]);
    }
    out.push([hi,b]);
  }
  return out;
}

function fins({m,quad}:Kit) {
  const levels=sections();
  for (const i of faces) for (let j=0;j<18;j++) {
    const opening=i===3&&(j===7||j===8);
    const ring=levels.map(([h,row],index)=>{
      const y=opening&&index===0?portal:h;
      const n = row[j];
      const p = (out:number,shift:number) => at(i,n,y,out,shift);
      const half = n>15||n<0 ? .295 : finHalfWidth;
      return [p(glass-.025,-half), p(nose,-half), p(nose,half), p(glass-.025,half),
        p(nose+.005,-.018),p(nose+.005,.018)] as const;
    });
    for (let t=1;t<ring.length;t++) {
      const a=ring[t-1],b=ring[t];
      for (let j=0;j<3;j++) quad(j===1?m.clay:m.reveal,a[j],b[j],b[j+1],a[j+1]);
      quad(m.frame,a[4],b[4],b[5],a[5]);
      // The rear face is visible through the clear garden wall. The
      // lower opaque office glass already hides the rest of this return.
      if (levels[t][0]>=roof) quad(m.reveal,a[3],b[3],b[0],a[0]);
    }
    const a=ring[0],b=ring[ring.length-1];
    quad(m.reveal,a[0],a[1],a[2],a[3]);
    quad(m.clay,b[3],b[2],b[1],b[0]);
  }
}

// UVs count half-bays and floors. At the service storeys a real metal
// belt interrupts the glass, with no second sheet across the vents.
function shaft({m,quad}:Kit) {
  for (const i of faces) {
    function zone(mat:Material, start:number, end:number, first:number, last:number, door=false) {
      function panel(a:number,b:number) {
        const p=(n:number,y:number)=>at(i,n,y);
        quad(mat,p(a,start),p(a,end),p(b,end),p(b,start),36*i+2*a,first,36*i+2*b,last);
      }
      if (door) { panel(0,6.5); panel(8.5,15); } else panel(0,15);
      for (let t=15;t<18;t+=.5) panel(t,t+.5);
    }
    // The west-facing lobby on the podium's third floor stays open.
    if (i===3) {
      zone(m.lobby,7.24,gallery,1,1.24);
      zone(m.lobby,gallery,portal,1.24,2.4,true);
      zone(m.lobby,portal,podium,2.4,5);
    } else zone(m.lobby,7.24,podium,1,5);
    let first=6;
    for (const n of refuges) {
      zone(m.pane,floor(first),floor(n),first,n);
      zone(m.vent,floor(n),floor(n)+extra,0,1);
      zone(m.pane,floor(n)+extra,floor(n+1),n,n+1);
      first=n+1;
    }
    zone(m.pane,floor(first),roof-.36,first,57);
    zone(m.frame,roof-.36,roof,0,1);
    // The blue-hour view shows a lit ribbon behind the first bends.
    // The detachable night detail handles the slender lights on the fins.
    for (const [a,b] of [[0,15],[15,15.5],[15.5,16],[16,16.5],[16.5,17],[17,17.5],[17.5,18]]) {
      const p=(n:number,y:number)=>at(i,n,spring+4.5+y,glass+.021);
      quad(m.night,p(a,.68),p(a,3.19),p(b,3.19),p(b,.68));
    }
  }
}

function gardenGlass({m,quad,rod,disc}:Kit) {
  const high=parapet-.14;
  const low=roof;
  for (const i of faces) {
    // Narrow and wide transoms alternate. Keep the corner sight lines
    // genuinely open through the top four tiers of laminated glass.
    for (let n=0;n<18;n+=.5) {
      const atGlass=(u:number,y:number,d=0)=>at(i,u,y,glass+d);
      const near=(h:number,d=0)=>atGlass(n,h,d);
      const far=(h:number,d=0)=>atGlass(n+.5,h,d);
      quad(m.clear,near(low),near(high),far(high),far(low));
      rod(m.frame,near(low,-.042),near(high,-.042),.052);
      if (n%1===0) {
        const off=n>15?.39:.52;
        rod(m.reveal,near(low,-off),near(high,-off),.235,8);
        for (const h of [low+4.18,low+8.39,low+12.6,high-.23])
          rod(m.reveal,near(h,-off),near(h,-.04),.093);
      }
    }
    for (const [h,width,offset] of gardenRails) {
      const rail=(a:number,b:number) => {
        const p=(n:number,d:number,h0:number)=>at(i,n,low+h+h0,glass-d);
        const depth=width>.2?.25:.072;
        const A=p(a,offset+depth/2,-width/2),B=p(b,offset+depth/2,-width/2);
        const C=p(a,offset+depth/2,width/2),D=p(b,offset+depth/2,width/2);
        const E=p(a,offset-depth/2,-width/2),F=p(b,offset-depth/2,-width/2);
        const G=p(a,offset-depth/2,width/2),H=p(b,offset-depth/2,width/2);
        const col=width>.2?m.reveal:m.frame;
        quad(col,A,B,D,C); quad(col,E,G,H,F);
        quad(col,C,D,H,G); quad(col,A,E,F,B);
      };
      rail(0,15);
      for(let n=15;n<18;n+=.5) rail(n,n+.5);
    }
    for (const n of [.5,14.5]) {
      const [x,,z]=at(i,n,high,glass-.62);
      disc(m.steel,[x,high-.23,z],.103,.235,8);
      disc(m.red,[x,high+.009,z],.064,.115,8);
    }
  }
}

export function centerFacade(k:Kit) {
  shaft(k);
  fins(k);
  gardenGlass(k);
}

// The four elevations share one set of light paths. Retain every section
// across the curved corners. On a flat face join nearly straight runs if
// the centre line stays within 54 mm of every original fin station.
function finLightPaths() {
  const levels = sections().slice(1);
  return regular.map(bay => {
    if (bay === 0 || bay >= 14) return levels;
    let start = 0;
    return levels.filter((_, k) => {
      if (k === 0 || k === levels.length - 1) return true;
      const [lo, a] = levels[start], [hi, b] = levels[k + 1];
      for (let j = start + 1; j <= k; j++) {
        const [h, row] = levels[j];
        const n = a[bay] + (b[bay] - a[bay]) * (h - lo) / (hi - lo);
        if (Math.abs(n - row[bay]) * 3 > .054) {
          start = k;
          return true;
        }
      }
      return false;
    });
  });
}

// KPF's 3 m bays and the four illuminated tiers in TOTO's dusk photograph.
// The folded profiles and luminaire positions are estimates. The original
// tower owns the curved fins, glass, louvres and the light band below them.
// https://www.kpf.com/project/qiantan-center
// https://www.toto.com/en/project/pdf/Shangri-La_Qiantan.pdf
export const qiantanCenterFacadeDetails: ShanghaiSite = {
  key: 'qiantanCenterFacadeDetails',
  ways: [],
  requires: [1540167631],
  build(lots, material) {
    const { g, finish, group } = block('Qiantan Center facade details', origin, lots, material);
    const trim = new Members(g, finish('folded aluminium', 0x778a94, .48, .35, .064));
    const diffuser = new Members(g, finish('garden cove diffusers', 0xffe9c2, .04, .46, 1.08));
    const trace = new Members(g, outlineLight(finish('fin lighting', 0xeff5ff, .03, .455, .535)));
    const rails = gardenRails.filter(([, width]) => width > .2);
    const paths = finLightPaths();
    const place = localFace(0, 0, angle);

    for (const i of faces) for (let bay = 0; bay < 18; bay++) {
      // The dusk view past the Shangri-La shows a fine white light on
      // each fin. Include the soft spill on the rib in the strip width
      // and lower its radiance so it survives subpixel travel views.
      let last: [Vec3, Vec3] | undefined;
      for (const [h, row] of paths[bay]) {
        const n = row[bay];
        const half = n > 15 || n < 0 ? .12 : .15;
        const edge = (d: number) => place(...at(i, n, h + grade, nose + .059, d));
        const next: [Vec3, Vec3] = [edge(-half), edge(half)];
        if (last) trace.quad(last[0], next[0], next[1], last[1]);
        last = next;
      }

      // The glass and transoms use two chords per corner bay. Interpolate
      // on those chords so the sill feet meet the actual wall, not an arc.
      const corner = bay >= 15;
      function point(t: number, h: number, offset: number) {
        const n = bay + t;
        if (!corner) return place(...at(i, n, h + grade, glass + offset));
        const a = Math.floor(n * 2) / 2;
        const [x, , z] = at(i, a, h, glass + offset);
        const [u, , v] = at(i, a + .5, h, glass + offset);
        const f = 2 * (n - a);
        return place(x + f * (u - x), h + grade, z + f * (v - z));
      }

      // Section order is wall contact, folded edge, wall contact. Omit the
      // hidden face against the vent or the underside of the transom.
      type Section = [Vec3, Vec3, Vec3];
      function fold(start: number, end: number, section: (t: number) => Section, outer: Members, caps = true) {
        const left = section(start), right = section(end);
        if (caps) {
          trim.triangle(left[0], left[2], left[1]);
          trim.triangle(...right);
        }
        function span(a: Section, b: Section) {
          trim.quad(a[0], a[1], b[1], b[0]);
          outer.quad(a[1], a[2], b[2], b[1]);
        }
        if (corner) {
          const mid = section(.5);
          span(left, mid);
          span(mid, right);
        } else span(left, right);
      }

      // Flat runs end on the fin returns, leaving no internal end caps.
      const gap = corner ? .21 : finHalfWidth / 3;
      for (const level of refuges) {
        const bottom = floor(level);
        for (const h of [bottom + .24, bottom + extra - .07]) {
          fold(gap, 1 - gap, t => [
            point(t, h - .174, 0), point(t, h - .127, .297), point(t, h, 0),
          ], trim, corner);
        }
      }

      // A downward-facing opal lens hangs directly below each deep rail.
      // The inner return clears the posts; the outer edge misses the glass.
      if (!corner && bay % 3 !== 0) continue;
      for (const [h, width] of rails) {
        const underside = roof + h - width / 2;
        fold(corner ? .105 : .04, corner ? .895 : 2.96, t => [
          point(t, underside, -.24), point(t, underside - .314, -.349),
          point(t, underside, -.097),
        ], diffuser);
      }
    }
    trim.flush();
    diffuser.flush();
    trace.flush();
    return group();
  },
};
