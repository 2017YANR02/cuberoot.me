import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { crown, ends, floor, panorama, plate, research, roof, type Cmg } from './space-shanghai-west-spire-kit';

// 39 units across the long elevation. The south glazing projects at low
// levels, then folds back flush at the first continuous upper office floor.
const bays = [39, 9, 16, 17, 3, 22, 25];
const pt = ([x, z]: Point, y: number): Vec3 => [x, y, z];
function out(a: Point, b: Point, d: number): Point {
  const r = d / length(a, b);
  return [(b[1] - a[1]) * r, (a[0] - b[0]) * r];
}
function push([x,z]: Point, [u,v]: Point): Point { return [x+u, z+v]; }

// The silver fins retreat continuously on both returns. Keep the
// mullion, diagonal end cap and horizontal brise-soleil on the same line.
function cut(a: Point,b: Point,y: number): Point {
  const z=19.34+(7.64-19.34)*(y-floor(3))/(roof-floor(3));
  return between(a,b,(z-a[1])/(b[1]-a[1]));
}

function storeys(k: Cmg) {
  const { m, box, sheet } = k;
  for (let n = 3; n < 32; n++) {
    const a = plate(n), b = plate(n + 1), low = floor(n), high = floor(n+1);
    const occupied = low === research || low === panorama;
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      if (i === 4 && n >= 14) continue;
      const p = a[i], q = a[j], l = b[i], r = b[j];
      if (i === 4 && n === 13) {
        m.blue.triangle(pt(p, low), pt(l, high), pt(q, low), 0, n, 0, n+1, 1, n);
        continue;
      }
      const count = i === 4 ? Math.ceil(length(p,q)/1.47) : bays[i];
      if (occupied) {
        // The two camera floors sit behind unbroken clear panels. The
        // lower and upper spandrels mask the slab edge and ceiling plenum.
        const cut = (rise: number): [Point,Point] =>
          [between(p,l,rise/(high-low)), between(q,r,rise/(high-low))];
        const [a0,b0] = cut(.19), [a1,b1] = cut(3.14);
        m.vent.quad(pt(p,low),pt(a0,low+.19),pt(b0,low+.19),pt(q,low));
        m.clear.quad(pt(a0,low+.19),pt(a1,low+3.14),pt(b1,low+3.14),pt(b0,low+.19));
        m.vent.quad(pt(a1,low+3.14),pt(l,high),pt(r,high),pt(b1,low+3.14));
        for (const rise of [.196,3.126]) {
          const [u,v] = cut(rise);
          m.alu.strut(pt(u,low+rise),pt(v,low+rise),.088);
        }
        for (let h = 0; h < count; h++) {
          const u = h / count;
          m.steel.strut(pt(between(a0,b0,u),low+.18),pt(between(a1,b1,u),low+3.16),.068);
        }
      } else {
        const seed = i * 42;
        m.blue.quad(pt(p,low), pt(l,high), pt(r,high), pt(q,low), seed,n,seed+count,n+1);
      }
      if (i===2 || i===6) {
        const start = cut(p,q,low), finish = i===2 ? q : p;
        const offset = out(p,q,.234);
        m.ink.strut(pt(push(start,offset),low+.315),pt(push(finish,offset),low+.315),.527,4,.235);
      }
      const horizontal = i === 5 || i === 3 && n >= 14;
      const major = (n - 2) % 3 === 0 || n === 3 || n === 14;
      const width = length(p,q), angle = Math.atan2(q[1]-p[1], q[0]-p[0]);
      if (horizontal || major || i === 4) {
        const depth = horizontal ? .86 : major ? .323 : .155;
        const centre = push(between(p,q,.5), out(p,q,depth / 2 - .046));
        box(horizontal ? m.ink : m.alu, centre[0], low+.022, centre[1], width+.07,
          horizontal ? .354 : .245, depth, angle);
        if (horizontal) {
          const lip = push(centre, out(p, q, depth/2));
          box(m.steel,lip[0],low+.143,lip[1],width-.015,.076,.048,angle);
        }
      } else {
        const offset = out(p,q,.027);
        sheet(m.ink, push(p,offset),push(q,offset),low-.038,low+.059);
      }
    }
  }
}

function fins(k: Cmg) {
  const { m } = k;
  // Blades on the narrow ends fan inward toward the service spine. The
  // west face has a sloping termination, visible from Yunjin Road.
  for (const [start, stop] of [[3,14],[14,32]]) {
    const p = plate(start), q = plate(stop), y0 = floor(start), y1 = floor(stop);
    for (const i of [0,1,2,3,5,6]) {
      const j = (i+1) % p.length;
      const horizontal = i === 5 || i === 3 && start === 14;
      const dep = horizontal ? .114 : i === 0 ? .257 : .39;
      const endAt = (plan: Plan, y: number) => cut(plan[i],plan[j],y);
      const p0 = i===6 ? endAt(p,y0) : p[i], p1 = i===2 ? endAt(p,y0) : p[j];
      const q0 = i===6 ? endAt(q,y1) : q[i], q1 = i===2 ? endAt(q,y1) : q[j];
      if (i===6 || i===2) {
        const A=push(endAt(p,y0),out(p[i],p[j],.376));
        const B=push(endAt(q,y1),out(q[i],q[j],.376));
        m.alu.strut(pt(A,y0),pt(B,y1),.415,4,.548);
        m.edge.strut(pt(push(i===6?p[i]:p[j],out(p[i],p[j],.259)),y0),
          pt(push(i===6?q[i]:q[j],out(q[i],q[j],.259)),y1),.239,4,.482);
      }
      const stride = horizontal ? 2 : 1;
      for (let h = 0; h < bays[i]; h += stride) {
        const t = h / bays[i];
        const a = between(p0, p1, t), b = between(q0, q1, t);
        const wide = i === 0 && h % 3 === 0;
        const depth = wide ? .384 : dep, width = wide ? .13 : horizontal ? .059 : .105;
        const cap = (a0: Point, b0: Point, pos: Point, y: number): Vec3[] => {
          const v = out(a0,b0,1), d = out(a0,b0,depth);
          const at = (w: number): Point => [pos[0]-w*v[1], pos[1]+w*v[0]];
          return [pt(at(-width/2),y),pt(push(at(-width/2),d),y),pt(push(at(width/2),d),y),pt(at(width/2),y)];
        };
        const A = cap(p[i],p[j],a,y0), B = cap(q[i],q[j],b,y1);
        for (let face=0;face<3;face++) {
          const mat = face === 1 ? (horizontal ? m.ink : m.alu) : m.steel;
          mat.quad(A[face],B[face],B[face+1],A[face+1]);
        }
        if (!horizontal && (h%2 === 0 || wide)) {
          const U = out(p[i],p[j],.012), V = out(q[i],q[j],.012);
          const lifted = (v: Vec3, d: Point): Vec3 => [v[0]+d[0],v[1],v[2]+d[1]];
          const light = (start === 14 ? h+i : h+3*i+1) % 7 < 4 ? m.line : m.dusk;
          light.quad(lifted(A[1],U), lifted(B[1],V), lifted(B[2],V), lifted(A[2],U));
        }
      }
    }
  }
}

function mechanical(k: Cmg) {
  const { m, box, drum, slab } = k;
  const top = plate(32), back = top[6][1], front = top[0][1];
  const deck: Plan = [top[0],top[1],top[3],top[6]];
  slab(m.vent, deck, roof+.115, .44);
  function height([,z]: Point) {
    if (z>=back-.092) return crown-2.497;
    if (z>7.65) return crown-5.178;
    return crown-.11 - (z-front)*.063;
  }
  const east=deck[1][0],west=deck[0][0];
  const rim:Plan=[deck[0],deck[1],[east,7.64],[east,8.27],[east,back-.716],
    deck[2],deck[3],[west,back-.716],[west,8.27],[west,7.64]];
  for (let i=0;i<rim.length;i++) {
    const a=rim[i], b=rim[(i+1)%rim.length], n=Math.max(1,Math.round(length(a,b)/1.414));
    const delta=out(a,b,-.244);
    const inside = (v: Point) => push(v,delta);
    const recessed = a[1]>7.65 && b[1]>7.65 && a[1]!==b[1];
    const skin = recessed ? m.vent : m.blue;
    skin.quad(pt(a,roof),pt(a,height(a)),pt(b,height(b)),pt(b,roof),0,32,n,33.4);
    m.vent.quad(pt(inside(b),roof),pt(inside(b),height(b)),pt(inside(a),height(a)),pt(inside(a),roof));
    m.alu.strut(pt(a,height(a)),pt(b,height(b)),.91,4,.22);
    m.alu.strut(pt(a,roof+.09),pt(b,roof+.09),.215,4,.448);
    for (let j=0;j<n;j++) {
      const p = between(a,b,j/n), lip = push(p,out(a,b,.154));
      m.alu.strut(pt(lip,roof),pt(lip,height(p)),.139,4,.314);
      if (j%3 === 0) m.steel.strut(pt(inside(p),roof),pt(inside(p),height(p)),.17);
    }
  }
  box(m.stone, -1.8,roof+2.12,.79,27.48,4.17,10.92);
  box(m.alu, -1.8,roof+4.213,.79,27.81,.184,11.31);
  for (const side of ends) {
    box(m.vent,-1.8,roof+2.43,.79+side*5.48,24.05,2.367,.12);
    for (let i=0;i<8;i++) {
      const x = -20 + i * 5.7, z = .8 + side * 10.4;
      box(m.ink,x,roof+.293,z,4.93,.356,4.27);
      box(m.steel,x,roof+1.154,z,4.73,1.39,3.957);
      drum(m.vent,x,roof+1.868,z,1.67,.134,16);
      drum(m.steel,x,roof+1.957,z,.277,.147,8);
      for(let j=0;j<7;j++) {
        const a = j*Math.PI*2/7;
        const point = (r:number, da:number): Vec3 =>
          [x+Math.cos(a+da)*r,roof+1.944+.092*da,z+Math.sin(a+da)*r];
        m.alu.quad(point(.237,-.07),point(.247,.235),point(1.49,.013),point(1.46,-.317));
      }
      for (const dz of [-2.33,2.33]) {
        m.steel.strut([x-2.85,roof+.641,z+dz],[x+2.85,roof+.641,z+dz],.184,6);
        if (i%2===0) m.ink.strut([x,roof+.641,z+dz],[x,roof+.641,z+dz*.82],.136);
      }
    }
    // Perimeter cradle rails and warning beacons are recessed in the cap.
    for (const z of [front+1.5,back-1.48]) {
      const x = side*24.4;
      drum(m.ink,x,roof+.433,z,.181,.676);
      m.steel.strut([x,roof+.75,z],[x,height([x,z])-.52,z],.106);
      drum(m.red,x,height([x,z])-.43,z,.164,.264,8);
    }
  }
  for (const x of [-25.2,-24.6,24.6,25.2]) box(m.alu,x,roof+.198,.81,.08,.184,31.19);
  for (const z of [front+1.94,front+2.55,back-2.55,back-1.94]) box(m.alu,0,roof+.206,z,49.92,.204,.08);
  box(m.steel,24.98,roof+1.16,5.4,1.76,1.73,3.78);
  m.alu.strut([25,roof+1.73,5.79],[25,roof+4.62,5.79],.64,8);
  m.alu.strut([25,roof+4.19,5.79],[16.88,roof+5.01,2.63],.531);
  m.ink.strut([16.88,roof+5.01,2.63],[17.2,roof+.363,2.63],.061);
}

export function tower(k: Cmg) {
  storeys(k);
  fins(k);
  mechanical(k);
}
