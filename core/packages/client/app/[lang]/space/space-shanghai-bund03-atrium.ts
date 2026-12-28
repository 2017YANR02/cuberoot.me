import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { ax, az, ceiling, grid, pair, pi, type Kit } from './space-shanghai-bund03-kit';

// Venue Rental 2018 p.22 gives the 4.17 m clear aisle, two 2.49 m end
// openings, 1.00 m deep piers and the deeper L-shaped terminal piers.
// Fit the 3.248 m centre spacing to the already fitted rooflight.
const rin = 2.085, rout = 3.085, end = 7.35;
const spring = 3.23;
const top = 17.84;

function pavement({ m, box, quad }: Kit) {
  // The original atrium paving is paler than the exhibition floor. The
  // hairline stone joints expose the dark mortar just below the surface.
  const finish = .018;
  const left = ax - 8.55, front = az - rout;
  for (let i = 0; i < 18; ++i) {
    for (let j = 0; j < 7; ++j) {
      const x = left + .95 * i, z = front + 2 * rout * j / 7;
      const next = z + 2 * rout / 7;
      const c = (i + 2 * j) % 11 === 0 ? m.bone : m.travertine;
      quad(c, [x,finish,z], [x,finish,next-.003], [x+.947,finish,next-.003], [x+.947,finish,z]);
    }
  }
  for (const s of pair) {
    const z = az + s * (rin - .154);
    box(m.green, ax, .02, z, 14.7, .008, .124);
    box(m.brass, ax, .021, z - s * .087, 14.7, .008, .013);
    box(m.green, ax + s * 7.227, .02, az, .109, .008, 2 * rin - .448);
  }
  // The short tapered returns at the edges leave no cantilevered paper edge.
  for (const s of pair) {
    const z = az + s * rout, x = ax + s * 8.55;
    quad(m.bone,[ax-8.55*s,finish,z],[ax-8.55*s,0,z+s*.035],[ax+8.55*s,0,z+s*.035],[ax+8.55*s,finish,z]);
    quad(m.bone,[x,finish,az+rout*s],[x+s*.035,0,az+rout*s],[x+s*.035,0,az-rout*s],[x,finish,az-rout*s]);
  }
}

function stone({ m, box, disc, panel, sheet }: Kit) {
  for (const s of pair) {
    const z = az + s * (rout + rin) / 2;
    const inner = localFace(ax, az + s * rin, s === 1 ? pi : 0);
    for (const [i, x] of grid.entries()) {
      const corner = i === 0 || i === 5;
      const width = corner ? 1.2 : 1.42;
      const reach = corner ? 1.84 : 1;
      box(m.marble, x, 2.201, z - s * (reach - 1) / 2, width, 4.4, reach);
      const face = corner ? localFace(x, az + s * 1.245, s === 1 ? pi : 0)
        : localFace(x, az + s * rin, s === 1 ? pi : 0);
      const back = localFace(x, az + s * rout, s === 1 ? 0 : pi);
      for (const f of [face,back]) {
        for (const y of [1.082, 2.155, spring])
          sheet(m.green, f, 0, y, .002, width - .005, .006);
        panel(m.green, f, 0, .05, .006, width - .003, .061, .019);
      }
      // The paired light-wash apertures are inset in the marble at the feet
      // of the piers. Terminals leave a wider unobstructed turning circle.
      const d = corner ? 1.121 : 1.956;
      const lampX = x + (corner ? (i ? -.295 : .295) : 0);
      disc(m.brass,[lampX,.022,az+d*s],.077,.013,.077,10);
      disc(m.lamp,[lampX,.031,az+d*s],.054,.008,.054,10);
      if (corner) continue;
      panel(m.brass,face,0,2.685,.055,.102,.147,.108);
      panel(m.shade,face,0,2.665,.098,.12,.056,.111);
      panel(m.iron,face,0,2.736,.098,.134,.096,.119);
    }
    for (let i = 0; i < grid.length - 1; ++i) {
      const l = grid[i] + (i === 0 ? .6 : .71);
      const r = grid[i+1] - (i === 4 ? .6 : .71);
      box(m.marble,(l+r)/2,(spring+ceiling)/2,z,r-l,ceiling-spring,1);
      box(m.green,(l+r)/2,spring-.014,z,r-l,.029,.972);
      box(m.brass,(l+r)/2,spring-.031,z,r-l-.067,.008,.032);
    }
    box(m.marble, ax + s * 7.95, (spring+ceiling)/2,az,1.2,ceiling-spring,2.49);
    box(m.green, ax + s * 7.95, spring-.014,az,1.183,.029,2.475);
    sheet(m.green, inner,0,3.856,.002,14.7,.009);
  }
}

// The central court rises inside the host shell. The upper gallery windows
// sit in the actual setback, behind paired projecting columns. The restaurant
// rooms beyond the glass stay outside this indoor group.
function balconies({ m, panel, sheet, turn, rod }: Kit) {
  for (const s of pair) {
    const long = localFace(ax, az + s * rin, s > 0 ? pi : 0);
    const short = localFace(ax + s * end, az, s * pi / 2);
    panel(m.dark,long,0,11.123,-.57,14.714,13.484,.078);
    panel(m.dark,short,0,11.107,-.567,5.381,13.455,.082);
    for (const [level, [lo, hi]] of [[ceiling,9.45],[9.45,13.06],[13.06,top]].entries()) {
      for (const [j, [face,width,count]] of ([[long,14.7,5],[short,4.17,2]] as const).entries()) {
        const band = level ? .634 : .838;
        const light = lo + band, y = (light + hi) / 2;
        const span = width/count, clear = hi - light - .198;
        panel(m.wood,face,0,lo+band/2,-.236,width,band,.504);
        panel(m.dark,face,0,lo+.066,.043,width-.023,.131,.127);
        panel(m.brass,face,0,lo+.14,.086,width-.037,.021,.024);
        panel(m.wood,face,0,light-.036,.034,width+.015,.117,.104);
        panel(m.dark,face,0,hi-.093,-.231,width-.011,.187,.448);
        panel(m.amber,face,0,hi-.161,-.034,width-.032,.038,.097);
        for (let i = 0; i < count; ++i) {
          const u = (i + .5)*span - width/2, h = clear;
          const lit = (i * 3 + level + 2 * j + s) % 5 !== 0;
          const tint = lit ? m.amber : m.dark;
          const rail = hi-.19-.22*h;
          panel(m.wood,face,u,y-.099,-.372,span-.014,h,.15);
          sheet(tint,face,u,y-.097,-.291,span-.128,h-.162,3,4);
          for (const t of pair) {
            panel(m.dark,face,u+t*(span/2-.057),y-.096,-.212,.102,h,.188);
            panel(m.dark,face,u+t*span/6,rail*.5+light*.5,-.248,.031,rail-light,.089);
          }
          panel(m.wood,face,u,rail,-.223,span-.061,.103,.175);
          panel(m.brass,face,u,rail+.071,-.141,span-.067,.024,.061);
          for (let j = 0; j < 6; ++j) {
            const v = u + span*((j+.5)/6-.5);
            sheet(m.brass,face,v,hi-.185-.11*h,-.258,.019,.19*h);
          }
          // A dark handrail floats just above the lower timber spandrel.
          if (level === 0 || level === 2) {
            panel(m.dark,face,u,light+.384,-.061,span-.019,.054,.062);
            for (const t of pair) panel(m.brass,face,u+t*.34*span,light+.191,-.067,.022,.377,.028);
          }
        }
      }
      // Use the same centre lines on all levels. The narrow collars at the
      // head and base are turned with the shaft without overlapping caps.
      const h = hi-lo;
      for (let i=0; i<6; ++i) {
        const u = (i-2.5)*2.838;
        const p = long(u,lo,.124);
        turn(m.wood,p,[[.218,.015],[.218,.123],[.158,.167],[.159,.248],[.139,h-.257],
          [.166,h-.199],[.166,h-.145],[.235,h-.103],[.237,h-.012]],12);
        rod(m.brass,long(u,lo+.177,.124),long(u,lo+.214,.124),.163,12);
        rod(m.dark,long(u,hi-.154,.124),long(u,hi-.128,.124),.19,12);
      }
      turn(m.wood,short(0,lo,.12),[[.192,.018],[.192,.121],[.13,.21],
        [.119,h-.211],[.183,h-.118],[.183,h-.026]],12);
    }
  }
}

function skylight({ m, box, quad, g }: Kit) {
  // A diffusing ceiling terminates beneath the original opaque roof slab.
  // These sloping lights align with the external skylight in plan.
  for (const sign of pair) {
    const z = az + sign * (rin - .313);
    box(m.wood,ax,top-.091,z,14.72,.24,.632);
    box(m.brass,ax,top-.213,z-.29*sign,14.705,.021,.042);
    box(m.shade,ax,top-.207,z-.232*sign,14.686,.034,.043);
    box(m.wood,ax+sign*7.22,top-.074,az,.264,.203,3.56);
    const a = top - .001, b = top + .279;
    for (let j=0;j<12;j++) {
      const p = ax + (j-6)*1.182, q = p + 1.182, v = az + sign*1.49;
      // Downward-facing ceiling, seen only from below.
      quad(m.shade, [sign>0?p:q,b,az],[sign>0?q:p,b,az],[sign>0?q:p,a,v],[sign>0?p:q,a,v]);
      if(j) g.beam([p,b-.029,az],[p,a-.034,v],.051,m.dark,.066);
    }
  }
  box(m.dark,ax,top+.22,az,14.251,.102,.083);
  box(m.bone,ax,top+.312,az,14.795,.04,4.212);
}

// The exhibition changes. An original folded ceramic ribbon winds around
// two slender uprights, leaving the long views through every side opening.
function whiteRibbon({ m, disc, rod, g }: Kit) {
  disc(m.basalt,[ax,.07,az],.681,.103,.672,36);
  disc(m.green,[ax,.143,az],.68,.044,.68,36);
  disc(m.white,[ax,.2,az],.625,.078,.61,36);
  for (const s of pair) rod(m.brass,[ax+s*.093,.232,az],[ax+s*.093,4.61,az],.033,10,.016);
  const shape = (t: number, u: number) => {
    const h = 6.374 * t, a = 3.21 * pi * t + .32 * Math.sin(4*pi*t);
    const sweep = .366 + .13*Math.sin(3*pi*t + .87);
    const breadth = (.224 + .318*Math.sin(pi*t))*(.84+.18*Math.cos(8*pi*t));
    const r = (.29 + .23*Math.sin(5.06*pi*t)) * .41 + breadth * Math.cos(u);
    const b = sweep*Math.sin(2.35*pi*t) + (.037+.065*Math.sin(pi*t))*Math.sin(u) + .081*Math.cos(2*u);
    return [ax + r * Math.cos(a) + b*Math.sin(a), .233 + h + .044 * Math.sin(pi*t)*Math.cos(3*u),
      az + r * Math.sin(a) - b*Math.cos(a)];
  };
  const points: number[] = [], uv: number[] = [], index: number[] = [];
  const rings = 88, sides = 14;
  for (let i = 0; i <= rings; ++i) for (let j = 0; j < sides; ++j) {
    points.push(...shape(i/rings,2*pi*j/sides));
    uv.push(1,0);
    if (i) {
      const a = (i-1)*sides+j, b = (i-1)*sides+(j+1)%sides;
      index.push(a,b,b+sides,b+sides,a+sides,a);
    }
  }
  for(let j=1; j<sides-1; ++j) {
   const a=rings*sides;
    index.push(0,j+1,j,a,a+j,a+j+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  g.add(geo,m.white);
}

export function atrium(k: Kit) {
  pavement(k);
  stone(k);
  balconies(k);
  skylight(k);
  whiteRibbon(k);
}
