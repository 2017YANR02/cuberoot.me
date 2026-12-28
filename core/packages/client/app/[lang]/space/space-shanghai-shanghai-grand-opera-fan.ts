import * as THREE from 'three';
import { between, length, type Point, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { add, angle, deg, operaSite, point, radius, ray, type Opera } from './space-shanghai-shanghai-grand-opera-kit';

// The design team's ACI section uses 68 structural leaves (410 mm), three
// tread heights per leaf. Public access counts include one additional
// threshold on the short flight. Both rotate clockwise from above.
export const fanStart = -149*deg;
export const sweep = 295*deg;
export const leaves = 68;
export const deck = leaves*.410;
export const axis = 157.5*deg;
const bay = sweep/leaves;
const wallRadius = (t: number) => 12.5+4.5*t;
const stairWidth = (i: number) => 12.9+Math.sin(i*1.29)*2.3+Math.sin(i*.48)*2.1;
const bore = 1.08;
const beamDepth = .92;
const offset = (r: number, parallel: number) => add(ray(axis,r),axis+Math.PI/2,parallel);

// Stop the low end of each soffit at the paving without introducing a
// horizontal slab through the entrance. The finished edge is thin even
// though the radial member is deeper where it meets the pivot.
const underside = (y: number, depth: number) => y-depth*(1-Math.exp(-(y+.23)/depth));
export function soffitAt(p: Point) {
  const a = angle(p);
  const t = Math.max(0,Math.min(1,(a-fanStart)/sweep));
  return underside(.41*Math.max(1, Math.ceil(t*leaves)),1.83);
}

// Retain the outline's direction changes when a fan leaf straddles a
// corner. A straight chord there would clip the rear wall of the theatre.
function perimeter(plot: Plan) {
  const stops = plot.map(angle).sort((a,b)=>a-b);
  function distance(a: number) {
    const [x,z] = ray(a,1);
    let r = 0;
    for (let j=0;j<plot.length;j++) {
      const [u,v] = plot[j], [d,e] = plot[(j+1)%plot.length];
      const f = (u*z-v*x)/((e-v)*x-(d-u)*z);
      if (f>=-1e-7 && f<=1.0000001) r = Math.max(r,(u+f*(d-u))*x+(v+f*(e-v))*z);
    }
    return r;
  }
  function sweepEdge(a: number, b: number) {
    return [a,...stops.filter(t => t>a+1e-5 && t<b-1e-5),b].map(t=>ray(t,distance(t)));
  }
  return {distance,sweepEdge};
}

// Outer rail follows the step in profile, including the longer landings.
// Narrow, solid pickets on the cantilever and the top beam cast a real
// shadow. There is no invisible collision screen in front of the rail.
function rail({bar,m,blades}: Opera, a: Point, b: Point, y: number, high: number, dense: boolean) {
  const count = Math.max(1,Math.ceil(length(a,b)/(dense ? .196 : 1.27)));
  const pitch = dense ? .029 : .058;
  bar(a,b,y+1.143,.064,.076,m.silver,0,high+1.143,false);
  const level=dense ? .232 : .695;
  bar(a,b,y+level,.044,.057,m.silver,0,high+level,false);
  for (let i=0;i<count;i++) {
    const t = (i+.5)/count;
    const p = between(a,b,t), h = y+(high-y)*t;
    blades(p,p,Math.min(y,high)-.012,h+1.143,pitch,pitch*1.18,m.silver);
  }
}

// The two folded shells return into the same concrete pivot. Carry the
// fold through the exposed waist with a ruled, rotating oval instead of
// stopping both helicoids abruptly against a straight vertical seam.
function pivotShell({m,g}: Opera) {
  const sides=20, bands=leaves/2;
  const shell=new THREE.BufferGeometry();
  const vertices:number[]=[], tex:number[]=[], index:number[]=[];
  const edge=(i: number,j: number)=>{
    const t=i/bands, a=fanStart+sweep*t, b=2*Math.PI*j/sides;
    const u=(2.82+1.29*(2*t-1)**2)*Math.cos(b), v=1.25*Math.sin(b);
    return point(add(ray(a,u),a+Math.PI*.5,v),t*(deck-beamDepth+.11)-.04);
  };
  for (let i=0;i<=bands;i++) {
    for(let j=0;j<sides;j++) {
      const p=edge(i,j);
      vertices.push(...p);
      tex.push(p[0],p[2]);
      if (i===bands) continue;
      const a=i*sides+j, b=i*sides+(j+1)%sides;
      index.push(a,a+sides,b+sides,a,b+sides,b);
    }
  }
  shell.setIndex(index);
  shell.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  shell.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
  shell.computeVertexNormals();
  g.add(shell,m.chalk);
}

export function doubleHelix(k: Opera) {
  const {g,m,plot,quad,top,bar,face} = k;
  const edge = perimeter(plot);
  pivotShell(k);

  // The three fly towers rise through the outer metal roof. The independent
  // walkable C zone is pinched slightly at the small hall's glazing.
  const limit = (t: number) => {
    const a = fanStart+t*sweep, x = a/deg;
    const r = 53.8+23.8*t - 3.7*Math.exp(-((x/22)**2))+2.4*Math.exp(-(((x-145)/18)**2));
    return Math.min(r,edge.distance(a)-.4);
  };

  // Structural expansion gap, scalloped eave and metal-clad unoccupied roof.
  function roof(i: number, a: number, b: number, u: Point, v: Point, h: number, prev: number) {
    const stations = edge.sweepEdge(a,b);
    const back = underside(h,1.83);
    const foot = underside(prev,1.83);
    let p = u;
    for (let j=0;j<stations.length-1;j++) {
      const q = j===stations.length-2 ? v : between(u,v,(angle(stations[j+1])-a)/(b-a));
      const start = stations[j], stop = stations[j+1];
      top(i%4===1 ? m.tread : m.chalk,p,q,stop,start,h);
      top(m.soffit,p,start,stop,q,back);
      face(m.fin,start,stop,back,h);
      if (h>2.6) bar(start,stop,back+.088,.075,.079,m.seam,.026);
      p=q;
    }
    face(m.cut,u,stations[0],prev,h);
    face(m.soffit,stations[0],u,foot,back);
    if (i>10 && length(u,stations[0])>2) {
      // The thin return of each folded sheet is visible in grazing light.
      bar(u,stations[0],h-.062,.062,.058,m.seam,.004);
    }
  }

  function flight(short: boolean) {
    const start = fanStart+(short?Math.PI:0);
    const count = short ? 205 : 204;
    const first = short ? deck/count : 0;
    const outside = short ? (t: number)=>22+10*t : limit;
    // The short stair has a separate first tread before its first full leaf.
    if (short) {
      const a = start-1.48*deg;
      const u = ray(a,12.5), v = ray(a,22), p = ray(start,12.5), q = ray(start,22);
      top(m.tread,u,p,q,v,first);
      face(m.cut,u,v,0,first); face(m.chalk,v,q,0,first); face(m.cut,p,u,0,first);
    }
    for (let i=0;i<leaves;i++) {
      const t=i/leaves, next=(i+1)/leaves;
      const a=start+i*bay, b=start+(i+1)*bay;
      const u=wallRadius(t), v=wallRadius(next);
      const x=outside(t), z=outside(next);
      const innerA=ray(a,u), innerB=ray(b,v);
      const outerA=ray(a,x), outerB=ray(b,z);
      const low=first+(deck-first)*t, h=first+(deck-first)*next;
      const webDepth=short?1.21:1.83;
      const depth=short ? .765 : 1.83;
      const soffit=underside(h,depth), web=underside(h,webDepth);
      const rimA=ray(a,bore), rimB=ray(b,bore);
      const bank=(level: number)=>Math.min(level+.91,deck-beamDepth);
      const y = bank(h), y0 = bank(low);
      // Zone B, the raised inner parapet and deep, free-standing concrete
      // shell. Each face tapers back to the common column on its underside.
      top(m.chalk,rimA,rimB,innerB,innerA,y);
      if (y>y0+.0001) face(m.cut,rimA,innerA,y0,y);
      quad(m.soffit,point(rimA,web-1.64),point(innerA,web),point(innerB,web),point(rimB,web-1.64));
      const prior=underside(low,webDepth);
      quad(m.soffit,point(innerA,prior),point(innerA,web),point(rimA,web-1.64),point(rimA,prior-1.64));
      if (!i) face(m.chalk,rimA,innerA,-.14,y0);
      if (i===leaves-1) {
        // The tangent at the last radial cut is wider than the beam.
        // Close the haunch all the way to its centre, including the wedge
        // beyond the last walkable riser, above the cantilever.
        const sign=short ? -1 : 1;
        const hub=offset(sign*bore,0), root=offset(v*sign,-2.4*sign);
        top(m.chalk,rimB,hub,root,innerB,y);
        quad(m.soffit,point(rimB,web-1.64),point(innerB,web),point(root,web),point(hub,web-1.64));
        face(m.chalk,root,hub,web,y,web-1.64,y);
      }

      const midA=short ? outerA : ray(a,u+stairWidth(i));
      const midB=short ? outerB : ray(b,v+stairWidth(i+1));
      if (!short) {
        // A continuous broad stone tier provides the seat beside each
        // group of three lower risers. Vary the width of the stair runs.
        top(m.tread,midA,midB,outerB,outerA,h);
        face(m.cut,midA,outerA,low,h);
        roof(i,a,b,outerA,outerB,h,low);
      }
      for (let j=0;j<3;j++) {
        const e=j/3, f=(j+1)/3;
        const p=between(innerA,innerB,e), q=between(innerA,innerB,f);
        const r=between(midA,midB,e), s=between(midA,midB,f);
        const riser=low+(h-low)*e, tread=low+(h-low)*f;
        top(m.tread,p,q,s,r,tread);
        face(m.cut,p,r,riser,tread-.017);
        face(m.seam,p,r,tread-.017,tread);
        if (y>tread) face(m.chalk,p,q,tread,y);
        if (y<tread) face(m.cut,q,p,y,tread);
        if (short) face(m.chalk,r,s,soffit,tread);
        else if (j<2) face(m.cut,s,r,tread,h);
      }
      // A single uninterrupted soffit below all three treads. Its depth
      // changes across the cantilever rather than filling in a stair drum.
      quad(m.soffit,point(innerA,web),point(outerA,soffit),point(outerB,soffit),point(innerB,web));
      const old=underside(low,depth);
      quad(m.soffit,point(outerA,old),point(outerA,soffit),point(innerA,web),point(innerA,prior));
      if (i<leaves-3) {
        g.beam(point(ray(a,u+.115),low+.962),point(ray(b,v+.115),h+.962),.062,m.silver);
        const mount = ray(b,v+.115);
        g.beam(point(mount,h+.766),point(mount,h+.962),.045,m.silver);
      } else {
        rail(k,ray(a,u+.112),ray(b,v+.112),low,h,false);
      }
      if (short) {
        rail(k,ray(a,x-.48),ray(b,z-.48),low,h,true);
      } else {
        // The low wall turns into a landing edge at the high end.
        const p=ray(a,x-.195),q=ray(b,z-.195);
        bar(p,q,h+.213,.427,.17,m.cut);
        rail(k,p,q,h,h,false);
        // Alternating short and long timber rests; none spans the public lane.
        if (i>1 && i<67 && i%3!==1) {
          const theta=a+bay*(i%2 ? .7 : .435);
          const left=Math.max(radius(midA),radius(midB))+2.2+(i*3%9)*.86;
          const right=Math.min(x,z)-3.6;
          const span=Math.min(right-left,6.4+(i*7%10));
          const p=ray(theta,left), q=ray(theta,left+span);
          bar(p,q,h+.14,.273,.52,m.black);
          bar(p,q,h+.315,.148,.66,m.teak);
          for (const d of [-.16,0,.16]) {
            const shift=(v: Point,t: number)=>add(v,theta+Math.PI/2,t);
            top(m.garnet,shift(p,d),shift(p,d+.011),shift(q,d+.011),shift(q,d),h+.39);
          }
        }
        if (i>12 && i<66 && i%2===0) {
          const p=ray(a,u+2.63),q=ray(a,u+3.27);
          bar(p,q,low+.062,.043,.038,m.lamp,.007);
        }
      }
    }
    landing(short,start+sweep,outside(1));
  }

  // A 4.8 m transverse beam connects the flights over the column. The
  // final treads meet its sides, leaving clear routes at BOTH ends.
  function landing(short: boolean, a: number, r: number) {
    const sign=short?-1:1;
    const left=ray(a,17), right=ray(a,r);
    const tip=offset(r*sign,-2.4*sign);
    const root=offset(17*sign,-2.4*sign);
    const depth=short ? .765 : 1.83;
    const web=short ? 1.21 : 1.83;
    top(m.tread,left,root,tip,right,deck);
    quad(m.soffit,point(left,deck-web),point(right,deck-depth),point(tip,deck-web),point(root,deck-web));
    face(m.chalk,root,left,deck-beamDepth,deck);
    face(m.fin,tip,root,deck-web,deck-beamDepth);
    if (short) face(m.fin,right,tip,deck-depth,deck,deck-web,deck);
    rail(k,left,root,deck,deck,false);
    rail(k,ray(a,r-.48),offset((r-.48)*sign,-2.4*sign),deck,deck,true);
    if (!short) {
      const e = ray(a,edge.distance(a));
      const f = offset(edge.distance(axis)-.8,-2.4);
      const end = offset(edge.distance(axis)-.8,2.4);
      const start = offset(r,2.4);
      top(m.chalk,right,tip,f,e,deck);
      top(m.chalk,tip,start,end,f,deck);
      top(m.soffit,right,e,f,tip,deck-depth);
      top(m.soffit,tip,f,end,start,deck-depth);
      face(m.fin,e,f,deck-depth,deck);
      face(m.fin,f,end,deck-depth,deck);
      face(m.fin,end,start,deck-depth,deck);
      face(m.fin,start,tip,deck-depth,deck-beamDepth);
    }
  }

  flight(false); flight(true);
  const end=limit(1);
  bar(offset(-32,0),offset(end,0),deck-beamDepth/2,beamDepth,4.8,m.chalk);
  for (const sign of [-1,1]) {
    rail(k,offset(-16.98,sign*2.303),offset(16.98,sign*2.303),deck,deck,true);
    const d=sign>0?end:32;
    rail(k,offset(sign*17,sign*2.303),offset(sign*(d-.4),sign*2.303),deck,deck,true);
    rail(k,offset((d-.4)*sign,-2.3),offset((d-.4)*sign,2.3),deck,deck,true);
  }
}

// Snøhetta's completed fan, photographs by Yumeng Zhu (N744, N780, N783).
// https://www.snohetta.com/projects/shanghai-grand-opera-house
// Fold the panel joints across the soffit of the short stair. The narrow
// V sections meet the slab along both edges, even on the sloping leaves.
// Joint spacing, fixture sections and the warm reflected light are estimated.
function soffitJoints({ m, quad }: Opera, i: number, h: number) {
  const web = underside(h, 1.21), outer = underside(h, .765);
  const a = fanStart + Math.PI + i * bay, b = a + bay;
  const t = i / leaves, next = (i + 1) / leaves;
  const p = ray(a, wallRadius(t)), q = ray(a, 22 + 10 * t);
  const r = ray(b, 22 + 10 * next), s = ray(b, wallRadius(next));
  const joint = (from: Point, to: Point, f: number) => {
    const at = (u: number, depth = 0) => point(between(from, to, u), web + (outer - web) * u - depth);
    return [at(f - .00083), at(f, .012), at(f + .00083)];
  };
  // The chords widen with radius. Split the joints on the slab's actual
  // p-r diagonal so neither side cuts across a non-planar quadrilateral.
  for (const f of [.2, .4, .6, .8]) {
    const stations = [joint(p, q, f), joint(p, r, f), joint(s, r, f)];
    for (const j of [0, 1]) {
      const u = stations[j], v = stations[j + 1];
      quad(m.seam, u[0], u[1], v[1], v[0]);
      quad(m.seam, u[1], u[2], v[2], v[1]);
    }
  }
}

// A recessed light on the return of the inner shell. Its lower bevel
// faces the forecourt. Stop before the separate cantilever lights in
// southOperaDetail and keep the long flight inside the curved glazing.
function foldLight({ m, quad }: Opera, a: number, u: number, web: number, short: boolean) {
  const edge = (r: number, scale: number) => {
    const y = web - .133 - 1.64 * Math.max(0, (u - r) / (u - bore));
    const at = (out: number, rise: number) =>
      point(add(ray(a, r), a + Math.PI / 2, out * scale), y + rise * scale);
    return [at(0, -.074), at(.066, -.017), at(.066, .021), at(0, .083)];
  };
  const start = edge(4.22, .23);
  const run = [start, edge(u, 1)];
  if (!short) run.push(edge(19.6 + 11.8 * Math.max(0, Math.sin(a)) ** 2, .41));
  for (let i = 1; i < run.length; i++) {
    const p = run[i - 1], q = run[i];
    for (let j = 0; j < 3; j++) {
      quad(j === 0 ? m.glow : m.ivory, q[j], q[j + 1], p[j + 1], p[j]);
    }
  }
  const end = run[run.length - 1];
  quad(m.ivory, start[0], start[1], start[2], start[3]);
  quad(m.ivory, end[3], end[2], end[1], end[0]);
}

// Small hooded guides beside the three-tread runs. The fitting sits
// entirely on the 410 mm terrace riser, outside the narrow walking lane.
function terraceGuide({ m, quad }: Opera, a: number, r: number, h: number) {
  const corner = (s: number, out: number, drop: number) =>
    point(add(ray(a, r + s), a - Math.PI / 2, out), h - drop);
  const side = (s: number) => [
    corner(s, 0, .012), corner(s, .055, .012), corner(s, .055, .05), corner(s, 0, .089),
  ];
  const p = side(.14), q = side(.43);
  quad(m.seam, p[0], p[1], p[2], p[3]);
  quad(m.seam, q[3], q[2], q[1], q[0]);
  quad(m.seam, p[0], q[0], q[1], p[1]);
  quad(m.seam, p[1], q[1], q[2], p[2]);
  quad(m.glow, p[2], q[2], q[3], p[3]);
}

// Connect the 45 mm handrail stubs to the preceding parapet chord. The
// parapet stops rising just below the bridge, so the final shoes are deeper.
function railShoe({ m, quad }: Opera, i: number, a: number, h: number) {
  const r = wallRadius(i / leaves);
  const p = ray(a, r), prev = ray(a - bay, wallRadius((i - 1) / leaves));
  const stem = ray(a, r + .115), seat = h + .766;
  const top = Math.min(seat - .048, deck - beamDepth - .055);
  const side = (t: number) => {
    const heel = between(p, prev, (.021 - t) / length(p, prev));
    const end = add(stem, a + Math.PI / 2, t);
    return [point(heel, top - .039), point(add(end, a, .014), seat),
      point(add(end, a, -.014), seat), point(heel, top)];
  };
  const left = side(-.014), right = side(.014);
  quad(m.seam, right[0], right[1], right[2], right[3]);
  quad(m.seam, left[3], left[2], left[1], left[0]);
  quad(m.seam, left[0], left[1], right[1], right[0]);
  quad(m.seam, left[2], left[3], right[3], right[2]);
}

export const grandOperaFanDetails: ShanghaiSite = {
  key: 'shanghaiGrandOperaFanDetails',
  ways: [],
  requires: [1316877742],
  build(lots, material) {
    const k = operaSite(lots, material);
    k.g.group.name = 'Shanghai Grand Opera folded stair fittings';
    // Match the exported fan's Float32 origin. At Z = 8067 m a double
    // position would shift the contact edges across the slab diagonals.
    const anchor = k.g.group.position;
    anchor.set(Math.fround(anchor.x), Math.fround(anchor.y), Math.fround(anchor.z));
    k.m.seam.name = 'Opera fan joints and stair hardware';
    k.m.ivory.name = 'Opera fan cove returns';
    k.m.glow = material(0xffe9cc, .075, .5, .36);
    k.m.glow.name = 'Opera fan reflected light';
    const threshold = deck / (3 * leaves + 1);
    for (let i = 1; i < leaves; i++) {
      const a = fanStart + i * bay, u = wallRadius(i / leaves);
      const next = (i + 1) / leaves;
      const h = deck * next, short = threshold + (deck - threshold) * next;
      terraceGuide(k, a, u + stairWidth(i), h);
      // At the landing the guard's lower rail occupies the same space.
      if (i < leaves - 3) {
        railShoe(k, i, a, deck * i / leaves);
        railShoe(k, i, a + Math.PI, threshold + (deck - threshold) * i / leaves);
      }
      if (short > 3) soffitJoints(k, i, short);
      // Allow for the extra 1.64 m of shell depth above the ground floor.
      if (h < 6.5) continue;
      foldLight(k, a, u, underside(h, 1.83), false);
      foldLight(k, a + Math.PI, u, underside(short, 1.21), true);
    }
    // The shell already casts the shadow above these recessed reflectors.
    // Keep the exposed hardware in the shadow pass.
    const group = k.group();
    for (const mesh of group.children) {
      if (mesh instanceof THREE.Mesh && mesh.material !== k.m.seam) mesh.castShadow = false;
    }
    return group;
  },
};
