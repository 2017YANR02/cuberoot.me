import type { Vec3 } from './geometry';
import type { CubePoseEstimate } from './locator-pose-estimator';
import { dot, project, type CameraPose } from './projection';
import type { PixelFrame } from './types';

// Length of a fourfold axis from the origin to the intersection of the
// three cap planes. The physical plastic tips are slightly rounded.
export const FTO_TIP = Math.sqrt(3) * 1.40692612;
const N = 128, unit = 17, mid = N / 2;
const stride = N * 3;

function grid() {
  const faces = [];
  for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) {
    const sign: Vec3 = [x,y,z];
    const vertices: Vec3[] = [[x*FTO_TIP,0,0],[0,y*FTO_TIP,0],[0,0,z*FTO_TIP]];
    const lines = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const from = vertices[j], t = i / 3;
      const along = (v: Vec3): Vec3 => [
        t * from[0] + (1-t) * v[0], t * from[1] + (1-t) * v[1], t * from[2] + (1-t) * v[2],
      ];
      lines.push({a:along(vertices[(j+1)%3]), b:along(vertices[(j+2)%3]), outer:!i, n:4*(3-i)});
    }
    faces.push({sign,lines});
  }
  return faces;
}
const model = grid();

/** RGB structure tensor in a normalised crop. A dark seam, an edge between
 * equally bright plastics and a silhouette all carry directional evidence. */
function gradients(frame:PixelFrame, seed:CameraPose, field:Float32Array, temp:Float32Array) {
  const {width:w,height:h,data} = frame;
  const pitch = seed.scale / unit;
  for (let y = 0, k = 0; y < N; y++) {
    const v = Math.max(0,Math.min(h-1,Math.floor(seed.y + (y+.5-mid)*pitch)));
    for (let x = 0; x < N; x++) {
      const u = Math.max(0,Math.min(w-1,Math.floor(seed.x + (x+.5-mid)*pitch)));
      const i = (v*w+u)*4;
      temp[k++] = data[i]; temp[k++] = data[i+1]; temp[k++] = data[i+2];
    }
  }
  field.fill(0);
  for (let y = 1; y < N-1; y++) for (let x = 1; x < N-1; x++) {
    const j = y * stride + x * 3;
    let xx = 0, xy = 0, yy = 0;
    for (let k = j; k < j+3; k++) {
      const a = temp[k+3] - temp[k-3], b = temp[k+stride] - temp[k-stride];
      xx += a*a; yy += b*b; xy += a*b;
    }
    const q = 1 / (xx+yy+1500);
    field[j] = (xx - .46*yy)*q; field[j+1] = (yy - .46*xx)*q; field[j+2] = 2.92*xy*q;
  }
}

function smooth(src:Float32Array, dst:Float32Array, r:number) {
  const d = 1/(2*r+1);
  for (let y = 0; y < N; y++) for (let c = 0; c < 3; c++) {
    let s = 0;
    for (let x = -r; x < N; x++) {
      const i = y*stride + x*3 + c;
      if (x+r < N) s += src[i+3*r];
      if (x-r > 0) s -= src[i-3*(r+1)];
      // Transpose to use the same kernel for both passes.
      if (x>=0) dst[x*stride+y*3+c] = s*d;
    }
  }
}

function support(pose:CameraPose, field:Float32Array) {
  let sum = 0, total = 0;
  for (const {sign,lines} of model) {
    const visible = dot(sign,pose.toward) - pose.perspective * FTO_TIP;
    if (visible <= 0) continue;
    for (const {a,b,n,outer} of lines) {
      const [ax,ay] = project(pose,a), [bx,by] = project(pose,b);
      const dx = bx-ax, dy = by-ay, length = Math.hypot(dx,dy);
      if (length < 4) continue;
      const nx = dy/length, ny = -dx/length;
      const w = Math.min(1, visible*1.5) * length * (outer ? 1.2 : 1);
      let hit = 0;
      for (let i = 0; i < n; i++) {
        const t = (i+.5)/n;
        const x = ax+t*dx-.5, y = ay+t*dy-.5;
        if (x < 0 || x >= N-1 || y < 0 || y >= N-1) continue;
        const u = x|0, v = y|0, j = v*stride+u*3;
        const fx = x-u, fy = y-v;
        const xx = (1-fy)*((1-fx)*field[j]+fx*field[j+3])+fy*((1-fx)*field[j+stride]+fx*field[j+stride+3]);
        const yy = (1-fy)*((1-fx)*field[j+1]+fx*field[j+4])+fy*((1-fx)*field[j+stride+1]+fx*field[j+stride+4]);
        const xy = (1-fy)*((1-fx)*field[j+2]+fx*field[j+5])+fy*((1-fx)*field[j+stride+2]+fx*field[j+stride+5]);
        hit += xx*nx*nx + yy*ny*ny + xy*nx*ny;
      }
      sum += w*hit/n; total += w;
    }
  }
  return sum / Math.max(total,1);
}

function step(pose:CameraPose, j:number, d:number) {
  const next = {...pose};
  if (j<2) next[j===0?'x':'y'] += d*unit;
  else if (j===2) next.scale += d*.5*unit;
  else if (j===6) next.perspective = Math.max(.01,Math.min(.145,pose.perspective + d*.1));
  else {
    const axes = ['right','up','toward'] as const;
    const a = axes[(j+1)%3], b = axes[(j+2)%3];
    const co = Math.cos(.5*d), si = Math.sin(.5*d);
    const mix = (u: Vec3,v: Vec3,s:number):Vec3 =>
      [co*u[0]+s*v[0],co*u[1]+s*v[1],co*u[2]+s*v[2]];
    next[a] = mix(pose[a],pose[b],si); next[b] = mix(pose[b],pose[a],-si);
  }
  return next;
}

/** Local registration of a predicted pose in the fourfold vertex basis. */
export function createGridFit() {
  const raw = new Float32Array(stride*N), temp = new Float32Array(raw.length), blur = new Float32Array(raw.length);
  return (frame: PixelFrame, seed: CubePoseEstimate) => {
    gradients(frame,seed,raw,temp);
    let pose: CameraPose = {...seed,x:mid,y:mid,scale:unit};
    for (const r of [4,2,1,0]) {
      if (r) { smooth(raw,temp,r); smooth(temp,blur,r); }
      function score(p:CameraPose) {
        const dist = ((p.x-mid)**2 + (p.y-mid)**2)/(unit*unit);
        const angle = 3-dot(p.right,seed.right)-dot(p.up,seed.up)-dot(p.toward,seed.toward);
        const ds = p.scale/unit - 1;
        return support(p,r?blur:raw) * (1+.65*ds) - .05*(dist+angle+4*ds*ds);
      }
      let best = score(pose);
      for (const d of (r===4?[.23,.17,.12]:r===2?[.11,.08,.06]:r===1?[.055,.04,.03]:[.024,.016,.009])) {
        for (let j = 0; j < 7; j++) {
          const base = pose;
          for (const sign of [-1,1]) {
            const candidate = step(base,j,sign*d);
            const value = score(candidate);
            if (value > best) { best = value; pose = candidate; }
          }
        }
      }
    }
    const pitch = seed.scale / unit;
    const quality = support(pose,raw);
    return {...pose,x:seed.x+(pose.x-mid)*pitch,y:seed.y+(pose.y-mid)*pitch,scale:pose.scale*pitch,confidence:seed.confidence, quality};
  };
}
