import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Reserve the finer contact-light grid for visible broad surfaces. Tiny
// battens and rails do not need extra subdivisions along their length.
export function detail(k: Studio) {
  const { m, add, place, tube, disc } = k;
  function bar(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
  }
  function frame(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number,
    edge: number, depth: number) {
    for (const s of both) {
      bar(mat, x, y + (h-edge)*s/2, z, w, edge, depth);
      bar(mat, x + (w-edge)*s/2, y, z, edge, h - 2*edge, depth);
    }
  }
  function down(x: number, z: number, ceiling: number, r = .054) {
    disc(m.silver, x, ceiling - .006, z, r, .012, r, 1, 12);
    disc(m.wick, x, ceiling - .015, z, r*.72, .007, r*.72, 1, 12);
  }
  function draw(mat: THREE.Material, x: number, y: number, z: number, w = .138) {
    for (const s of both) {
      k.ball(mat, x + w*.5*s, y, z, .014, .014, .01, 6);
    }
    tube(mat, [[x-w/2,y,z], [x-w*.44,y-.024,z+.024], [x,y-.027,z+.028],
      [x+w*.44,y-.024,z+.024], [x+w/2,y,z]], .0065, 7);
  }
  function switchPlate(x: number, y: number, z: number, count: number, dial = false) {
    const w = count*.071 + .014;
    bar(m.gold, x, y, z, w, .09, .014);
    for (let i=0;i<count;i++) {
      const p = x + (i-(count-1)/2)*.071;
      bar(m.satin, p, y, z+.008, .065, .078, .009);
      if (i === 0 && dial) {
        bar(m.smoke, p, y+.012, z+.014, .046, .028, .006);
        bar(m.tea, p, y+.015, z+.0178, .033, .011, .002);
        for (const s of both) bar(m.bronze, p+.01*s, y-.017, z+.015, .014, .008, .006);
      } else if (i === count-1) {
        for (const s of both) bar(m.smoke, p+.009*s, y+.006, z+.014, .0042, .012, .003);
        bar(m.smoke,p,y-.012,z+.014,.005,.009,.003);
      } else {
        for (const s of both) bar(m.washed, p+.013*s, y, z+.014, .022, .051, .009);
        bar(m.bronze,p-.013,y+.013,z+.0195,.012,.0025,.002);
      }
    }
  }
  function print(w: number, h: number, hue: THREE.Material = m.grey, waterTown = false) {
    frame(m.bronze, 0, 0, .018, w, h, .022, .036);
    bar(m.silk, 0, 0, .019, w-.04, h-.04, .015);
    frame(m.gold, 0, 0, .028, w-.066, h-.066, .005, .006);
    const iw = w*.746, ih = h*.677;
    bar(m.linen, 0, 0, .028, iw, ih, .004);
    // Three overlapping brush silhouettes and an isolated sun. The contours
    // stay inside the paper mat even when the print changes aspect ratio.
    for (let i=0;i<3;++i) {
      k.strip([m.grey,hue,m.wenge][i],24,(u,up)=>[
        iw*(u-.5), ih*(up ? .032 - i*.146 + .09*Math.sin(7*u + i*2.6) +
          .05*Math.sin(18*u + i) + .057*Math.cos(23*u+4*i) : -.495), .0305+.00055*i,
      ]);
    }
    place(iw*.226, ih*.244, .031, 0, () => {
      add(m.cabernet, new THREE.CircleGeometry(Math.min(iw,ih)*.081,14));
    });
    if (waterTown) {
      // A smaller Jiangnan roofline, tiered tower and low rippled bank.
      bar(m.grey,0,-.326*ih,.033,iw,.337*ih,.001);
      for(let j=0;j<5;++j) {
        const level=ih*(-.186+.081*j), span=iw*(.17-.016*j);
        bar(m.linen,-iw*.237,level+.037*ih,.034,span*.65,.076*ih,.001);
        for(const s of both) bar(m.wenge,iw*-.237+s*span*.207,level+.041*ih,.035,span*.057,.064*ih,.001);
        k.strip(m.smoke,7,(u,high)=>[
          -iw*.237+span*(u-.5),level+ih*(.068+(high?.036:0)+.053*Math.abs(u-.5)),.036]);
      }
      bar(m.bronze,-iw*.237,ih*.283,.035,iw*.006,ih*.099,.0012);
      for(let j=0;j<3;++j) {
        const x=iw*(.061+j*.139), y=ih*(-.224+j*.019);
        bar(m.silk,x,y,.036,iw*.126,ih*.132,.001);
        for(const s of both)bar(m.smoke,x+s*.027*iw,y,.0369,.016*iw,.041*ih,.001);
        k.strip(m.wenge,5,(u,high)=>[x+iw*.16*(u-.5),
          y+ih*(.062+(high?.051:0)-.056*Math.abs(u-.5)),.037]);
      }
      for (let j=0;j<16;++j) {
        const len=iw*(.037+.064*(1+Math.sin(2.31*j)));
        bar(j%3?m.tea:m.silk,.41*iw*Math.cos(1.63*j),-ih*(.311+.011*j),.0345,len,ih*.005,.001);
      }
    }
    for (let i=0;i<3;++i) for (const s of both) {
      k.strip(m.smoke, 4, (t, high) => {
        const u=s<0?1-t:t;
        return [iw*(-.31 + i*.086 + s*.039*u), ih*(.214 + .054*i + .05*u*(1.2-u) + (high?.009:0)), .0313];
      });
    }
  }
  function lilies(x: number, y: number, z: number, size: number) {
    place(x, y, z, 0, () => {
      k.turn(m.glass, 0, 0, 0, [[.041,0],[.047,.012],[.033,size*.375],[.031,size*.425],[.026,size*.425],[.03,size*.376]], 1, 14);
      k.disc(m.crystal, 0, .006, 0, .042, .009, .042, 1, 12);
      for (let i=0;i<3;++i) place(0,0,0,i*2.4,() => {
        const height=size*(.8-.085*i), span=size*(.134+.025*i);
        tube(m.leaf, [[.0,.012,0],[.014,size*.4,.004],[span,height,0]], .0045, 5);
        k.ball(m.leaf,span*.65,height*.77,0,.012,size*.166,.006,6,0,-.43);
        k.rod(m.ochre,[span,height-.005,0],[span+.007,height+.047,0],.008);
        fabric(k,m.satin,12,3,(u,v)=>{
          const a=(u-.5)*pi*1.96, f=1-v, r=.007+(.026+.013*Math.cos(a))*f;
          return [span+r*Math.sin(a),height-.018+f*(.069+.028*Math.cos(a)),r*Math.cos(a)];
        });
      });
    });
  }
  return { bar, frame, down, draw, switchPlate, print, lilies };
}

// Increasing u goes across the piece. Increasing v goes down a hanging
// surface or towards the foot of a bed. The exposed normals are dv × du.
export function fabric(k: Studio, mat: THREE.Material, nx: number, ny: number,
  cut: (u: number, v: number) => Vec3) {
  const geo = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = geo.attributes.position;
  for (let j=0;j<=ny;++j) for(let i=0;i<=nx;++i) p.setXYZ(j*(nx+1)+i,...cut(i/nx,j/ny));
  geo.computeVertexNormals();
  k.add(mat, geo);
}
