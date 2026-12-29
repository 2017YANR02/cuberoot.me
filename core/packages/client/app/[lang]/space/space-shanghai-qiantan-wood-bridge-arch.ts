import { pitch, signs } from './space-shanghai-qiantan-taikoo-kit';
import type { WoodBatches, WoodRoute } from './space-shanghai-qiantan-wood-bridge-gates';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// TJAD's 80 m clear span over the two metro lines. The white bow, timber
// soffit and glass sides follow the Swire and darc Awards gallery views.
// Springing, sections and spacing are fitted to this export's two landings.
// https://www.archina.com/index.php?a=show&g=works&id=11971&m=index
// https://darcawards.com/portfolio/taikoo-li-qiantan/
const lower = pitch[2];
const first = 115, last = 193.85;
const bottom = lower - .76;
type Section = (d: number, u: number) => Vec3;
type Place = (d: number, u: number, y: number) => Vec3;

function span(point: Section, length: number): Place {
  return (d, u, y) => {
    const [x,,z] = point(d, u);
    if (d <= length) return [x, y, z];
    const [a,,b] = point(length - 1, u);
    return [x+(x-a)*(d-length), y, z+(z-b)*(d-length)];
  };
}

// Extrude one edge along the bridge, reversing the winding on the far side.
function panel(m: Members, a: Vec3, b: Vec3, c: Vec3, d: Vec3, sign: number) {
  if (sign > 0) m.quad(a,b,c,d);
  else m.quad(d,c,b,a);
}

// Recessed nodes replace small sections of the shadow joint. The curved
// light channel is likewise part of the steel section, with no decals.
// https://www.lucitag.com/en/pages/projects/taikoo-li-qiantan
function markers(m: WoodBatches, place: Place, sign: number, start: number, end: number) {
  const at = (d: number, h: number) => place(d, sign*2.66, lower+h);
  let low = at(start,-.308), high = at(start,-.242);
  const strip = (batch: Members, d: number) => {
    const a = at(d,-.308), b = at(d,-.242);
    panel(batch,low,a,b,high,sign);
    low = a;
    high = b;
  };
  for (let i = 0; i < 32; i++) {
    const d = start+(i+.5)*(end-start)/32;
    strip(m.dark,d-.033);
    strip(m.lamp,d+.033);
  }
  strip(m.dark,end);
}

function tie(m: WoodBatches, place: Place, route: WoodRoute) {
  // The two fixed gallery fascias are skewed relative to the running track.
  // Stop at their movement joints, leaving all existing L3 guards intact.
  const row = (d: number) => {
    const section = (sign: number) => {
      function at(u: number, h: number) {
        const v = sign*u;
        const s = d === 0 ? 99.96 + .046*v : d === route.total
          ? Math.min(195.66+.287*v, 195.859+.4*v, 196.19+.025*v) : d;
        return place(s, v, lower+h);
      }
      return [
        at(2.285,-.76), at(2.562,-.51), at(2.66,-.308), at(2.66,-.242), at(2.66,0),
        at(2.02,0), at(2.02,.14), at(1.943,.14), at(1.864,.14), at(1.864,.082), at(1.864,0),
        at(1.943,1.126), at(1.897,1.172), at(1.99,1.172),
      ];
    };
    return signs.map(section);
  };
  const close = (end: Vec3[][], direction: number) => {
    const [l,r] = end;
    for (let j = 0; j < 4; j++) panel(m.metal,l[j],r[j],r[j+1],l[j+1],direction);
    for (const [i,sign] of signs.entries()) {
      const p = end[i];
      panel(m.dark,p[10],p[5],p[6],p[8],direction*sign);
      if (sign === direction) m.dark.triangle(p[11],p[13],p[12]);
      else m.dark.triangle(p[11],p[12],p[13]);
    }
  };
  const profile = [m.metal, m.metal, m.dark, m.metal, m.metal, m.dark, m.dark, m.dark, m.lamp, m.dark];
  const turn = route.d.filter(d => d > 101 && d < 119);
  let prev = row(0);
  close(prev,1);
  for (const station of [...turn, 193, route.total]) {
    const next = row(station);
    m.metal.quad(prev[1][0], prev[0][0], next[0][0], next[1][0]);
    m.teak.quad(prev[0][10], prev[1][10], next[1][10], next[0][10]);
    for (const [i, sign] of signs.entries()) {
      const edge = (a: number, b: number, batch: Members) =>
        panel(batch, prev[i][a], next[i][a], next[i][b], prev[i][b], sign);
      for (const [j, batch] of profile.entries()) {
        if (j === 2 && station === 193) markers(m,place,sign,turn[turn.length-1],station);
        else edge(j,j+1,batch);
      }
      edge(7,11,m.glass);
      edge(11,13,m.dark);
      edge(13,12,m.dark);
      edge(12,11,m.dark);
    }
    prev = next;
  }
  close(prev,-1);
}

function arch(m: WoodBatches, place: Place, soffit: (d: number) => number, sign: number) {
  const at = (d: number, u: number, y: number) => place(d, sign*u, y);
  const heights = (d: number) => {
    const t = (d-first)/(last-first), rise = 4*t*(1-t);
    const foot = lower + 4.47*rise;
    return [foot, foot+.61-.1*rise];
  };
  const profile = (d: number) => {
    const [a,b] = heights(d);
    return [at(d,2.071,a), at(d,2.29,a), at(d,2.365,(a+b)/2), at(d,2.29,b), at(d,2.071,b),
      at(d,2.071,a+.12), at(d,2.071,a+.082)];
  };
  // Subdivide at each hanger cheek so that its foot follows the curved bow.
  const bearing = (i: number) => first+.28 + i*(last-first-.56)/10;
  const stations = Array.from({ length: 33 }, (_,i) => first+(last-first)*i/32);
  for (let i = 0; i <= 10; i++) {
    const a = bearing(i)-.092, b = bearing(i)+.092;
    stations.push(a,b);
    const [ap,aq] = heights(a), [bp,bq] = heights(b);
    const web = (x: number, y: number, h: number, k: number) => {
      const l = [at(a,2.112,x),at(a,2.112,h)], r = [at(b,2.112,y),at(b,2.112,k)];
      const p = [at(a,2.25,x),at(a,2.25,h)], q = [at(b,2.25,y),at(b,2.25,k)];
      panel(m.metal,p[0],q[0],q[1],p[1],sign);
      panel(m.metal,r[0],l[0],l[1],r[1],sign);
      panel(m.metal,l[0],p[0],p[1],l[1],sign);
      panel(m.metal,q[0],r[0],r[1],q[1],sign);
    };
    if (i && i < 10) web(lower,lower,ap,bp);
    web(aq,bq,soffit(a),soffit(b));
  }
  let prev = profile(first);
  for (const d of stations.sort((a,b) => a-b).slice(1)) {
    const next = profile(d);
    for (const [j, p] of prev.entries()) {
      const k = (j+1)%prev.length;
      panel(j === 5 ? m.lamp : m.metal,p,next[j],next[k],prev[k],sign);
    }
    prev = next;
  }
  for (const d of [first,last]) {
    const [a,b,c,e,f] = profile(d);
    panel(m.metal,a,b,e,f, d === first ? sign : -sign);
    if (d === first ? sign > 0 : sign < 0) m.metal.triangle(b,c,e);
    else m.metal.triangle(e,c,b);
  }
}

function vault(m: WoodBatches, place: Place, ceiling: number) {
  // The spring line undulates along both sides of the gallery. No top
  // caps are needed where the exposed battens touch the upper carrier.
  for (let i = 0; i < 43; i++) {
    const d = 118.64 + i*1.64, phase = i*Math.PI/21;
    const row = (j: number) => {
      const t = Math.PI*j/8, u = 1.938*Math.cos(t);
      const drop = .215 + .074*Math.cos(2*phase) +
        (1-Math.sin(t))*(1.56+.31*Math.cos(phase)+.16*u*Math.sin(phase));
      return [place(d-.079,u,ceiling), place(d+.079,u,ceiling),
        place(d+.079,u,ceiling-drop), place(d-.079,u,ceiling-drop)];
    };
    let a = row(0);
    m.teak.quad(a[3],a[2],a[1],a[0]);
    for (let j = 1; j <= 8; j++) {
      const b = row(j);
      m.teak.quad(a[0],b[0],b[3],a[3]);
      m.teak.quad(b[1],a[1],a[2],b[2]);
      m.wood.quad(a[3],b[3],b[2],a[2]);
      a = b;
    }
    m.teak.quad(a[0],a[1],a[2],a[3]);
  }
}

export function woodArch(m: WoodBatches, route: WoodRoute, point: Section, soffit: (d: number) => number) {
  const place = span(point, route.total);
  tie(m,place,route);
  for (const sign of signs) {
    arch(m,place,soffit,sign);
    // Existing ground in this tile is 558.52 mm below the stone terrace.
    for (const [d,y] of [[first,-.55852],[last,0]]) {
      m.metal.strut(place(d,sign*1.6,y), place(d,sign*1.6,bottom), .936, 12);
    }
  }
  vault(m,place,soffit(154));
}
