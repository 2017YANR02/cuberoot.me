import type { Vec3 } from './space-state';
import { across, angle, bays, deckU, deckZ, endDeck, ground, signs, type Ship } from './space-shanghai-expo-ship-kit';

// The 1990s welding shed used two levels of travelling cranes. The crane
// bridges are gone. Their deep plate girders and stiffeners remain in situ.
// Tongji, figures 2 and 3 https://tjfj.tongji.edu.cn/fe/22/c20567a196130/page.htm
export function shipFrame(k: Ship) {
  const { m, box } = k;
  // Split the open assembly floor at the grid lines. In walking mode this
  // also keeps the footprint of each rotated collision triangle small.
  const xLines = [-61.4, -55.5, -39.5, -23.5, -7.5, 7.5, 22.5, 39, 55.5, 61.4];
  const zLines = [-85, ...bays, 85];
  for (let i=1; i<xLines.length; ++i) {
    for (let j=1; j<zLines.length; ++j) {
      const l=xLines[i-1], r=xLines[i], n=zLines[j-1], s=zLines[j];
      m.yard.quad([l,ground,n],[l,ground,s],[r,ground,s],[r,ground,n],l/2.4,n/2.4,r/2.4,s/2.4);
    }
  }
  for (const sign of signs) {
    box(m.base,sign*61.36,.057,0,.08,.305,170);
    box(m.base,0,.056,84.96*sign,122.62,.307,.08);
  }
  for (const x of across) {
    for (const z of bays) {
      const fromEdge=z-deckZ(x), u=deckU(x)+fromEdge*Math.sin(angle);
      const bridge = Math.abs(fromEdge) < 9 && u < endDeck-.72;
      const pier = (lo: number, hi: number, cells: number) => {
        for (const s of signs) {
          m.iron.strut([x+s*.63,lo,z],[x+s*.63,hi,z],.38,4,.69);
          m.web.strut([x+s*.81,lo,z],[x+s*.81,hi,z],.76,4,.085);
        }
        for (let j=0; j<cells; ++j) {
          const y = lo + (hi-lo)*j/cells, y1=lo+(hi-lo)*(j+1)/cells;
          const sign = j%2===0 ? 1 : -1;
          m.web.strut([x-sign*.595,y,z],[x+sign*.595,y1,z],.203,4,.167);
        }
      };
      box(m.base,x,.52,z,2.06,.72,1.51);
      box(m.iron,x,.919,z,1.96,.12,1.31);
      pier(.956,13.91,5);
      if (!bridge) pier(13.89,23.86,4);
      else box(m.iron,x,22.632,z,1.812,.641,1.197);
      pier(23.76,34.53,4);
      for (const h of [11.55,22.83,32.72]) box(m.web,x,h,z,1.88,.325,1.36);
      // Cast shoes transfer the railway ledge load into the paired legs.
      for (const sign of signs) {
        m.web.strut([x+sign*.64,9.98,z],[x+sign*1.12,11.57,z],.33,4,.45);
      }
    }
    for (const y of [12.72,24.01]) {
      box(m.web,x,y,0,.233,2.34,162.82);
      for (const side of signs) {
        box(m.iron,x,y+side*1.17,0,1.052,.15,162.99);
        // A plate stiffener rather than a row of full-height solid walls.
        for (let z=-78; z<81; z+=3) {
          if (bays.includes(z)) continue;
          const a=x+.108*side, b=x+.49*side;
          m.web.quad([a,y-1.1,z],[a,y+1.1,z],[b,y+1.1,z],[b,y-1.1,z]);
        }
      }
      box(m.zinc,x+.042,y+1.282,0,.109,.153,162.96);
    }
    for (let j=1; j<bays.length; ++j) {
      const mid = (bays[j-1]+bays[j])*.5;
      if (Math.abs(mid-deckZ(x))<15 || (j+across.indexOf(x))%3!==0) continue;
      for (const s of signs) {
        m.web.strut([x,14,mid+s*8.72],[x,22.8,mid],.29,4,.251);
      }
    }
  }
  // Intermediate maintenance landings are visible behind the ribs.
  for (const x of [-54.29,54.29]) {
    for (const z of [-63,-9,45]) {
      if (Math.abs(z-deckZ(x))<15) continue;
      for (const y of [14.12,25.44]) {
        box(m.iron,x,y,z,1.42,.17,4.43);
        for (const d of [-2.12,0,2.12]) m.zinc.strut([x*.988,y,z+d],[x*.988,y+1.15,z+d],.062);
        for (const h of [.57,1.126]) m.zinc.strut([x*.988,y+h,z-2.125],[x*.988,y+h,z+2.125],.055);
      }
    }
  }
}

export function shipRoof({ m, box }: Ship) {
  // Two original crane bays divide in two, the wide western bay in three.
  const rows = [-55.5,-39.5,-23.5,-7.5,7.5,22.5,39,55.5];
  const bottom=32.42, top=35.48;
  function truss(x: number, z: number, dx: number, dz: number) {
    const at = (s: number, h: number): Vec3 => [x+dx*s,h,z+dz*s];
    for (const y of [bottom,top]) m.truss.strut(at(0,y),at(1,y),.27,4,.318);
    for (let i=0; i<6; ++i) {
      m.truss.strut(at(i/6,i%2?top:bottom),at((i+1)/6,i%2?bottom:top),.152);
    }
  }
  for (const x of rows) {
    for (const z of bays) {
      if (z<81) truss(x,z,0,18);
      if (x<55.5) truss(x,z,rows[rows.indexOf(x)+1]-x,0);
      m.truss.strut([x,bottom,z],[x,top,z],.31);
      if (x===55.5 || z===81) continue;
      const half=(rows[rows.indexOf(x)+1]-x)*.5, cx=x+half, cz=z+9;
      // Unit membrane cones have a dark weather cap. The fabric curves
      // steeply into the small lantern ring and flattens at the edges.
      const section: [number,number,number][] = [
        [half,9,35.58], [half*.5,4.5,36.93], [2.86,2.86,38.39], [1.61,1.61,40.39], [1.35,1.35,40.91],
      ];
      const ring = (t: number, i: number): Vec3 => {
        const [w,d,y]=section[t], a=i*Math.PI/4;
        const f = t<2 && i%2!==0 ? Math.SQRT2 : 1;
        return [cx+w*f*Math.cos(a),y,cz-d*f*Math.sin(a)];
      };
      for (let i=0; i<8; ++i) {
        for (let t=0; t<4; ++t) {
          const p = t===3 ? m.web : m.roof;
          p.quad(ring(t,i),ring(t,i+1),ring(t+1,i+1),ring(t+1,i));
        }
        m.iron.triangle(ring(4,i),ring(4,i+1),[cx,42,cz]);
        if (i%2===1) {
          m.truss.strut(ring(0,i),[cx,34.9,cz],.058);
        }
      }
      m.truss.strut([cx,34.91,cz],[cx,40.57,cz],.146);
      m.wash.quad([cx-.21,34.89,cz-.21],[cx+.21,34.89,cz-.21],
        [cx+.21,34.89,cz+.21],[cx-.21,34.89,cz+.21]);
    }
  }
  // Average only within one tensile panel. A discontinuity along each
  // truss distinguishes the seams from the continuous pull at the cap.
  m.roof.flush(geo => {
    const { position, normal } = geo.attributes;
    const blend = new Map<string, Vec3>();
    const vertsPerPanel = 8*3*6;
    const at = (i: number) => Math.floor(i/vertsPerPanel)+':'+Math.round(position.getX(i)*1000)
      +':'+Math.round(position.getZ(i)*1000);
    for (let i=0; i<position.count; i+=3) {
      for (let j=i; j<i+3; ++j) {
        const key=at(j);
        const n: Vec3=blend.get(key) ?? [0,0,0];
        n[0]+=normal.getX(j);
        n[1]+=normal.getY(j);
        n[2]+=normal.getZ(j);
        blend.set(key,n);
      }
    }
    for (let i=0; i<position.count; ++i) {
      const [x,y,z]=blend.get(at(i))!;
      const scale=1/Math.hypot(x,y,z);
      normal.setXYZ(i,x*scale,y*scale,z*scale);
    }
  });
  for (const side of signs) {
    box(m.header,0,33.06,side*81.67,113.34,5.74,1.35);
    box(m.iron,0,30.155,side*81.69,113.36,.119,1.4);
    box(m.wash,0,30.079,side*81.312,112.68,.063,.13);
    box(m.header,side*55.99,33.07,0,1.39,5.78,162.36);
    box(m.zinc,side*56.65,35.997,0,.132,.169,164.79);
  }
}

// S-shaped louvres wrap two sides only. The giant ends of the works remain
// open, including the view under the slanted glass gallery from the river.
// September 2023 https://www.sohu.com/a/726509522_121495903
export function shipRibs({ m }: Ship) {
  // Radial offsets on the two faces of a bent blade, from foot to head.
  const profile = [
    [6.45,56.41,56.17], [8.56,57.59,56.47], [12.67,59.02,57.55],
    [17.62,59.85,58.22], [21.73,59.72,58.09], [24.14,59.21,57.74],
    [25.52,58.55,57.03], [26.79,57.82,56.39], [28.62,57.16,55.97],
    [30.33,56.99,55.94], [35.03,56.99,56.26], [36.75,56.92,56.72],
  ];
  for (const side of signs) {
    const ranges = side<0 ? [[-81,9],[45,81]] : [[-81,81]];
    for (const [a,b] of ranges) {
      for (let z=a+1; z<b; z+=2) {
        const pt=(i: number, front: boolean, face: number): Vec3 => {
          const [y,outer,inner]=profile[i];
          return [(front?outer:inner)*side,y,z+face*(front ? .132 : .085)];
        };
        for (let i=1; i<profile.length; ++i) {
          for (const face of signs) {
            const f=i===1 || i===profile.length-1 ? m.zinc : m.foil;
            f.quad(pt(i-1,false,face),pt(i-1,true,face),pt(i,true,face),pt(i,false,face));
          }
          m.wash.quad(pt(i-1,true,1),pt(i-1,true,-1),pt(i,true,-1),pt(i,true,1));
          m.web.quad(pt(i-1,false,-1),pt(i-1,false,1),pt(i,false,1),pt(i,false,-1));
        }
        for (const i of [0,profile.length-1]) {
          m.zinc.quad(pt(i,false,-1),pt(i,true,-1),pt(i,true,1),pt(i,false,1));
        }
      }
      for (const j of [1,2,3,4,5,6,8,9]) {
        const [y,outer,r]=profile[j];
        m.web.strut([side*(r+.08),y,a+.941],[side*(r+.08),y,b-.941],.111);
        m.iron.strut([side*(outer-.086),y,a+.934],[side*(outer-.086),y,b-.934],.079);
      }
      for (const z of bays) {
        if (z<a || z>b) continue;
        for (const j of [2,4,5,8]) {
          const [y,,r]=profile[j];
          const off=z===a?1:z===b?-1:0;
          m.web.strut([side*55.5,y-.49,z],[side*(r+.13),y,z+off],.195);
        }
      }
    }
  }
}
