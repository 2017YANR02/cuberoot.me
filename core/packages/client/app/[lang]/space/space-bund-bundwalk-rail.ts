import { between, length, type Plan, type Point } from './space-shanghai-block';
import { forecourtHeight, type Corner, type WalkRun } from './space-bund-bundwalk-plan';

function unit(a: Point, b: Point): Point {
  const size = length(a, b);
  return [(b[0] - a[0]) / size, (b[1] - a[1]) / size];
}

const dot = (u: Point, v: Point) => u[0] * v[0] + u[1] * v[1];

// Circular returns are tangent to both straight kerbs. Use their actual
// radii for the inside stripe too, keeping the walking surface continuous.
function fillet(line: Corner[]): Plan {
  const path: Plan = line.map(([x,z]) => [x,z]);
  return path.flatMap((p, i): Plan => {
    const radius = line[i][2];
    if (!radius) return [p];
    const a = unit(path[i-1], p), b = unit(p, path[i+1]);
    const angle = Math.atan2(a[0]*b[1] - a[1]*b[0], dot(a,b));
    const inset = radius * Math.tan(angle/2);
    const centre: Point = [p[0]-a[0]*inset-a[1]*radius, p[1]-a[1]*inset+a[0]*radius];
    const n = Math.ceil(angle * radius / .34);
    return Array.from({length: n+1}, (_, k): Point => {
      const phi = angle*k/n, c = Math.cos(phi), s = Math.sin(phi);
      return [centre[0] + radius * (a[1]*c + a[0]*s), centre[1] + radius * (a[1]*s - a[0]*c)];
    });
  });
}

// Distances are measured along the kerb. Miter each bend once so the
// joints, drain apertures, drop kerbs and tactile strips meet edge-to-edge.
export function pavementRail(run: WalkRun) {
  const path = [...run.before ?? [], ...fillet(run.road), ...run.after ?? []];
  const last = path.length - 1;
  const stations: number[] = [0];
  const normals = path.map((p,i): Point => {
    if (i) stations.push(stations[i-1]+length(path[i-1],p));
    const a = i ? unit(path[i-1],p) : unit(p,path[1]);
    const b = i===last ? a : unit(p,path[i+1]);
    const denom = 1 + dot(a,b);
    return [-(a[1]+b[1])/denom, (a[0]+b[0])/denom];
  });
  // Two boundaries meet the Peninsula driveway. The third meets Yuanmingyuan
  // Road. Each is a constant x despite the slight curve in Beijing Road.
  if (run.drive) normals[last] = [0,-1];
  if (run.drive==='west') normals[0] = [0,-1];
  const end = stations[last];
  const startGuide = stations[run.before?.length ?? 0];
  const endGuide = stations[last-(run.after?.length ?? 0)];
  const depth = run.depth ?? 2.73;
  const sweep = stations.slice();
  for (const [from,profile] of [[0,run.start],[end,run.end]] as const) {
    if (!profile) continue;
    const [,hold,taper] = profile;
    for (const d of [hold,hold+taper]) if (d>0) sweep.push(Math.abs(from-d));
  }
  if (run.drive) {
    for (let i=1;i<=6;i++) sweep.push(run.drive==='west' ? i*.6 : end-i*.6);
  }
  const axis = [...new Set(sweep)].sort((a,b) => a-b);
  const depthAt = (s: number) => {
    const profile = s<end/2 ? run.start : run.end;
    if (!profile) return depth;
    const [tip,hold,taper] = profile;
    return tip + (depth-tip)*Math.min(1,Math.max(0,(Math.min(s,end-s)-hold)/taper));
  };
  const project = (x: number, z: number) => {
    let at = 0, shortest = Infinity;
    path.slice(1).forEach((q,i) => {
      const p = path[i], axis = unit(p,q);
      const s = Math.max(0,Math.min(length(p,q),dot(axis,[x-p[0],z-p[1]])));
      const distance = Math.hypot(p[0]+axis[0]*s-x,p[1]+axis[1]*s-z);
      if (distance < shortest) { shortest = distance; at = stations[i]+s; }
    });
    return at;
  };
  const inlets = (run.inlets ?? []).map(([x,z]) => project(x,z));
  const openings = run.openings.map(([x,z,width]) => ({ at: project(x,z), half: width*.5, flare: .84 }));
  const paintStart = run.bare==='start' ? openings[0].at : 0;
  const paintEnd = run.bare==='end' ? openings[openings.length-1].at : run.bare==='all' ? 0 : end;
  const at = (s: number, d: number): Point => {
    let i = 0;
    while (i+1 < last && s > stations[i+1]) i++;
    const t = (s-stations[i])/(stations[i+1]-stations[i]);
    const p = between(path[i],path[i+1],t), n = between(normals[i],normals[i+1],t);
    return [p[0]+d*n[0],p[1]+d*n[1]];
  };
  const lower = (s: number) => openings.reduce((amount, {at,half,flare}) =>
    Math.max(amount,Math.min(1,1+(half-Math.abs(s-at))/flare)),0);
  // The walk is at -0.44 m. Only the apron between a crossing and the
  // through guide falls to the road surface (-0.64 m in the city mesh).
  const height = (s: number, d: number) =>
    forecourtHeight(run,at(s,d)) - .196 * lower(s) * Math.max(0,1-d/(depthAt(s)-.36));
  return { normals, axis, startGuide, endGuide, end, depthAt, openings, inlets, paintStart, paintEnd, at, height };
}

export type Rail = ReturnType<typeof pavementRail>;
