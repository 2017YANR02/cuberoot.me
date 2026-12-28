import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

type Finish = THREE.Material;

// Small pieces share the interior kit's UV exposure and source collection.
// Only the planes near lamps and furniture need a light-bake grid.
export function joinery(k: Studio) {
  const { add, m, disc, rod } = k;
  function piece(mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number,
    edge = 0, pitch = 0, roll = 0) {
    const mesh = edge > 0
      ? new RoundedBoxGeometry(w, h, d, 1, Math.min(edge, .44 * Math.min(w,h,d)))
      : new THREE.BoxGeometry(w,h,d);
    if (pitch) mesh.rotateX(pitch);
    if (roll) mesh.rotateZ(roll);
    add(mat, mesh, x, y, z);
  }

  function panel(mat: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    step = .34) {
    const w=x1-x0, h=y1-y0, d=z1-z0;
    add(mat, new THREE.BoxGeometry(w, h, d, Math.ceil(w/step), Math.ceil(h/step), Math.ceil(d/step)),
      (x0+x1)/2, (y0+y1)/2, (z0+z1)/2);
  }

  // The sewn pieces follow a soft box profile. The central depression and
  // two radial tucks keep reflected highlights off a perfectly flat face.
  function cushion(mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number,
    pitch = 0, roll = 0, roundness = .42, segments = 16) {
    const geo = new THREE.SphereGeometry(1, segments, Math.max(8, Math.round(segments*.6)));
    const p = geo.getAttribute('position');
    const ease = (q:number) => Math.abs(q) < 1e-8 ? 0 : Math.sign(q)*Math.abs(q)**roundness;
    for (let i=0; i<p.count; i++) {
      const u=ease(p.getX(i)), v=ease(p.getY(i)), t=ease(p.getZ(i));
      const tuck=.032*Math.exp(-8*(u*u+t*t)) + .014*Math.cos(7*u)*Math.sin(5*t);
      p.setXYZ(i,w*.5*u,h*.5*v*(1-tuck),d*.5*t*(1+.009*Math.sin(5*v+3*u)));
    }
    geo.computeVertexNormals();
    if (pitch) geo.rotateX(pitch);
    if (roll) geo.rotateZ(roll);
    add(mat, geo, x, y, z);
  }

  function rect(mat: Finish, x:number, y:number, z:number, w:number, h:number, t:number, depth:number) {
    for (const s of both) {
      piece(mat,x,y+s*(h-t)/2,z,w,t,depth);
      piece(mat,x+s*(w-t)/2,y,z,t,h-2*t,depth);
    }
  }

  // Painted shapes have their own thin, outward facing surface. No images,
  // SVG or fonts are requested when the room is loaded.
  function ink(mat: Finish, xy: Point[], z: number) {
    add(mat,new THREE.ShapeGeometry(new THREE.Shape(xy.map(([x,y])=>new THREE.Vector2(x,y)))),0,0,z);
  }

  function ellipse(mat: Finish, x:number, y:number, z:number, rx:number, ry:number, angle=0, n=12) {
    add(mat,new THREE.CircleGeometry(1,n).scale(rx,ry,1).rotateZ(angle),x,y,z);
  }

  function spot(x:number, y:number, z:number) {
    disc(m.bronze,x,y-.009,z,.063,.018,.063,1,12);
    disc(m.glow,x,y-.021,z,.046,.008,.046,1,12);
  }

  function handle(x:number,y:number,z:number,length:number,mat=m.gold) {
    for (const s of both) rod(mat,[x,y+s*length/2,z],[x,y+s*length/2,z+.031],.011);
    rod(mat,[x,y-length/2-.013,z+.031],[x,y+length/2+.013,z+.031],.014);
  }

  function drumLamp(x:number, y:number, z:number, h:number, r:number) {
    disc(m.piano,x,y+.016,z,r*.65,.032,r*.65,1,14);
    disc(m.gold,x,y+.033,z,r*.58,.012,r*.58,1,14);
    disc(m.wenge,x,y+h*.486,z,.044,h*.892,.044,.33,12);
    const mid = y+h-.11;
    disc(m.glow,x,mid,z,r,.166,r,.985,22);
    for (const s of both) disc(m.bronze,x,mid+s*.086,z,r+.003,.007,r+.003,1,22);
    disc(m.glow,x,mid-.091,z,r-.012,.006,r-.012,1,22);
    disc(m.gold,x,y+h-.019,z,.014,.067);
  }

  function picture(kind:'watercolour'|'pattern'|'tree', width:number, height:number) {
    const h = height, w = width;
    const frame = kind==='watercolour' ? m.bronze : m.wenge;
    piece(m.plaster,0,0,.018,w-.025,h-.025,.032);
    rect(frame,0,0,.035,w,h,.047,.065);
    rect(m.gold,0,0,.045,w-.093,h-.093,.006,.039);
    if (kind==='tree') {
      piece(m.washed,0,0,.037,w-.144,h-.144,.004);
      const branch=(x:number,y:number,r:number,a:number,n:number) => {
        const u=x+r*Math.cos(a), v=y+r*Math.sin(a);
        const thick=.004+n*.005;
        if (Math.abs(u)>w/2-.083||Math.abs(v)>h/2-.082) return;
        piece(m.wenge,(x+u)/2,(y+v)/2,.043,r+.005,thick,.004,0,0,a);
        if (n>0) {
          branch(u,v,r*.71,a+.47,n-1);
          branch(u,v,r*.77,a-.6,n-1);
        } else ellipse(m.leaf,u,v,.048,.026,.009,a,7);
      };
      branch(-w*.31,-h*.38,h*.265,pi*.28,5);
      branch(w*.362,h*.38,h*.216,-pi*.72,4);
    } else if (kind==='watercolour') {
      // Muted blossom and brush marks on the mat above the two-seat sofa.
      const colours=[m.ochre,m.petal,m.linen,m.aqua,m.grey,m.maple,m.washed];
      for(let i=0;i<19;++i) {
        const u=Math.cos(i*2.637)*w*.21, v=Math.sin(i*1.91)*h*.154;
        ellipse(colours[i%7],u,v,.036+i*.00045,.043+.021*(i%3),.014+.009*(i%4),.95*i,9);
      }
      for(const s of both) ink(m.wenge,[[.023*s,-.156],[-.054*s,.032],[-.207*s,.115],
        [-.067*s,.047]],.047+s*.0004);
    } else {
      const span=(w-.18)/7, rise=(h-.18)/2;
      for (let i=0;i<7;i++) for (let j=0;j<2;j++) {
        const x=(i-3.5)*span,y=(j-1)*rise,t=.001*(j*7+i);
        ink([m.ochre,m.aqua,m.wenge,m.leaf,m.gold][(i+j*2)%5],[
          [x,y+rise],[x+.97*span,y+rise],[x+.89*span,y+rise*.32],[x+.6*span,y+.005],[x+.24*span,y+rise*.2]
        ],.036+t*.33);
        ink([m.linen,m.grey,m.maple][(i+j)%3],[[x,y],[x+span*.91,y],[x,y+.65*rise]],.043+t*.24);
      }
    }
  }

  // A closed, lightly bevelled rim with real depth around the inside edge.
  // Used on the enamel bath and the inset basin. All stations are clockwise
  // in the XZ plan as seen from above, from the outer foot to the waste.
  function bowl(mat: Finish, x:number, y:number, z:number, profile:Vec3[], n=32, exponent=.4) {
    const vertices: number[]=[], uv:number[]=[], indices:number[]=[];
    const taper=(q:number)=>Math.abs(q)<1e-8?0:Math.sign(q)*Math.abs(q)**exponent;
    for (const [i,[w,h,d]] of profile.entries()) {
      for (let j=0;j<n;j++) {
        const a=2*pi*j/n;
        vertices.push(taper(Math.cos(a))*w,h,taper(Math.sin(a))*d);
        uv.push(j/n,i/(profile.length-1));
        if (i) {
          const u=(i-1)*n+j, v=(i-1)*n+(j+1)%n;
          indices.push(u,u+n,v,v,u+n,v+n);
        }
      }
    }
    const mesh=new THREE.BufferGeometry();
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    add(mat,mesh,x,y,z);
  }

  return { ...k, piece, panel, cushion, rect, ink, ellipse, spot, handle, drumLamp, picture, bowl };
}
export type Joinery = ReturnType<typeof joinery>;
