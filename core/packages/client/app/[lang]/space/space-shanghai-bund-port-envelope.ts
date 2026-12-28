import { between, front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { sipgHallWindow } from './space-shanghai-sipg-hall-survey';
import { canopyY, courses, level, meeting, pairs, pitch, point, roomClear, roomEnd, roomRow,
  roomStart, seq, softRect, spring, straight, type Port } from './space-shanghai-bund-port-kit';

// The light behind each edge is a separate strip with the city's shared
// night-only material. Daylight reveals the silver frame and the cavity.
function strip(lamp: Members, a: Vec3, b: Vec3, dx: number, dz: number) {
  const edge = ([x,y,z]: Vec3, k: number): Vec3 => [x+k*dx,y,z+k*dz];
  lamp.quad(edge(a,-1),edge(b,-1),edge(b,1),edge(a,1));
}

const sill = level(courses);
const parapet = sill + 4.816;
export const crest = ([,z]: Point) => 136.6 + 8.4 * Math.min(1,(z+6.45)/33.9);

export function envelope({ m, street, bow, sash, river, cap, footprint, sign }: Port) {
  // Only the two riverside elevations have a second skin. The inner grid
  // has one UV unit per office pane. Omit it completely at the walkable bay.
  for (const i of seq(64)) {
    const a = bow[i], b = bow[i+1], d = length(a,b);
    const innerA = sash[i], innerB = sash[i+1];
    const at = (j: number, y: number, depth = 0) => point(river(j,depth),y);
    const pane = (mat: Members, lo: number, hi: number) => {
      mat.quad(point(innerA,lo),point(innerA,hi),point(innerB,hi),point(innerB,lo),
        i,(lo-spring)/pitch,i+1,(hi-spring)/pitch);
    };
    if (i >= roomStart && i < roomEnd) {
      pane(m.office,spring,level(roomRow));
      pane(m.slate,level(roomRow),meeting+.23);
      pane(m.lowIron,meeting+.23,meeting+roomClear);
      pane(m.slate,meeting+roomClear,level(roomRow+1));
      pane(m.office,level(roomRow+1),sill);
    } else pane(m.office,spring,sill);
    // The ends of the cavity taper into the blue corner glazing.
    m.skin.quad(at(i,spring,.023),at(i,sill,.023),at(i+1,sill,.023),at(i+1,spring,.023));
    m.slate.strut(at(i,spring,.02),at(i,sill,.02),.038);
    const wash = (lo: number, hi: number) => {
      m.spill.quad(at(i,lo,-.06),at(i,hi,-.06),at(i+1,hi,-.06),at(i+1,lo,-.06));
    };
    if (i >= roomStart && i < roomEnd) {
      wash(spring,level(roomRow));
      wash(level(roomRow+1),sill);
    } else wash(spring,sill);
    const tangentX = (b[0]-a[0])/d, tangentZ = (b[1]-a[1])/d;

    for (const n of seq(courses+1)) {
      const y = level(n), high = n===courses;
      const belt = n % 3 === 0 || high;
      // Box members are deep in the perpendicular direction, with the
      // heavier floor transoms projecting at the three-storey nodes.
      (belt ? m.slate : m.edge).strut(at(i,y,.286),at(i+1,y,.286),belt ? .728 : .407,4,belt ? .271 : .104);
      const start = i + (i+n)%2, end = i*2 + 1-start;
      const primary = high || (start + (start>end ? n : -n)) % 6 === 0;
      const y1 = high ? crest(bow[end]) : level(n+1);
      const beam = primary ? m.edge : m.silver;
      beam.strut(at(start,y,.321),at(end,y1,.321),primary ? .62 : .362,4,primary ? .253 : .113);
      const led = n + .85*Math.sin(i*.14) < 7.1 ? m.cyan : n < 16 ? m.azure : m.iris;
      const offset = primary ? .656 : .526;
      const half = primary ? .132 : .091;
      strip(led,at(start,y,offset),at(end,y1,offset),tangentX*half,tangentZ*half);
      if (belt) {
        const y0 = y-.052, y1 = y+.052;
        led.quad(at(i,y0,.677),at(i,y1,.677),at(i+1,y1,.677),at(i+1,y0,.677));
      }
    }
    // The screen rises at a rake. Seen from a boat the
    // tallest part is the narrow bow, with two lower sign-bearing ends.
    const topA = crest(a), topB = crest(b);
    m.skin.quad(at(i,sill),at(i,topA),at(i+1,topB),at(i+1,sill));
    m.edge.strut(at(i,topA,.18),at(i+1,topB,.18),.67,4,.219);
    m.azure.strut(at(i,topA,.543),at(i+1,topB,.543),.04,4,.094);
    m.slate.strut(at(i,sill),at(i,topA),.072);
    if (i < sipgHallWindow.start || i >= sipgHallWindow.end) pane(m.back,sill,parapet-.69);
  }

  // A pair of blue glazed returns wraps the corners on Dongdaming Road.
  // The canopy interrupts only the centre of the three-storey vestibule.
  for (const i of seq(street.length-1)) {
    const a = street[i], b = street[i+1], y = canopyY;
    const pane = (mat: Members, lo: number, hi: number) =>
      mat.quad(point(a,lo),point(a,hi),point(b,hi),point(b,lo),i+68,(lo-spring)/pitch,i+69,(hi-spring)/pitch);
    pane(m.back,y,level(12));
    pane(m.slate,level(12),level(12)+.79);
    pane(m.back,level(12)+.79,parapet-2.16);
    pane(m.slate,parapet-2.16,parapet-1.74);
    pane(m.back,parapet-1.74,parapet-.69);
    m.slate.strut(point(a,y),point(a,parapet-.5),i%3===0 ? .121 : .057);
    m.edge.strut(point(a,parapet-.54),point(b,parapet-.54),.56,4,.37);
    m.azure.strut(point(a,parapet-.265),point(b,parapet-.265),.41,4,.085);
  }
  cap(footprint,spring-.19,m.plaster,true);
  const inner = sash.slice(0,-1).concat(street.slice(0,-1));
  cap(inner,parapet-.69,m.edge);
  for (const i of seq(64)) {
    const a = point(sash[i],parapet-.53), b = point(sash[i+1],parapet-.53);
    m.edge.strut(a,b,.39,4,.37);
  }
  // Each name reads left-to-right from its own side of the river bend.
  // Channel letters sit on tangent planes so the white faces stay flat.
  for (const mid of [5,59]) {
    const face: Face = (u,y,out=0) => {
      const t = mid - u/1.337, a = Math.floor(t);
      return point(between(river(a,out),river(a+1,out),t-a),y);
    };
    for (const y of [sill+1.139,sill+3.921]) {
      m.slate.chain(seq(13).map(j => face(j-6,y,.79)),.145);
      for (const j of [-5,-2,2,5]) m.slate.strut(face(j,y,.17),face(j,y,.87),.118);
    }
    sign(face,'SIPG',[0,sill+2.674,.851],12.37,3.82,.32,m.lamp);
  }
  for (const i of [0,64]) {
    m.silver.strut(point(bow[i],spring),point(bow[i],crest(bow[i])),.54,8);
  }
}

// Roof wells and the outward-facing maintenance boom are visible through
// the high screen from the river. Equipment locations are inferred.
export function plantDeck({m,box,drum,slab}: Port) {
  const y = parapet-.69;
  slab(softRect(straight,0,-.51,11.8,15.94,2.14,5),y-.18,y+3.47,m.edge);
  slab(softRect(straight,0,-.51,12.15,16.22,2.25,5),y+3.43,y+3.68,m.silver);
  for (const k of pairs) {
    for (const j of seq(3)) {
      const x = 10.26*k, z = -9.4+j*5.86;
      box(m.slate,[x,y+.27,z],[4.29,.61,4.88]);
      box(m.edge,[x,y+1.36,z],[3.92,1.71,4.57]);
      for (const i of seq(6)) box(m.silver,[x+1.969*k,y+.69+i*.237,z],[.13,.069,4.34]);
      for (const side of pairs) {
        const h = z+side*1.041;
        drum(m.slate,[x,y+2.27,h],.897,.129,.897,16);
        drum(m.dark,[x,y+2.336,h],.788,.09,.802,16);
        for (const i of seq(4)) {
          const a = Math.PI*.5*i;
          m.edge.strut([x,y+2.394,h],[x+.82*Math.cos(a),y+2.394,h+.82*Math.sin(a)],.073);
        }
      }
    }
    for (const j of seq(5)) {
      const x = -4.94+2.47*j;
      m.slate.strut([x,y+3.68,-.5+7.1*k],[x,y+4.75,-.5+7.1*k],.051);
    }
    m.slate.strut([-4.94,y+4.75,-.5+7.1*k],[4.94,y+4.75,-.5+7.1*k],.062);
  }
  for (const z of [-6.2,2.3]) {
    box(m.slate,[0,y+4.05,z],[7.6,.91,2.38]);
    for (const i of seq(11)) box(m.edge,[i*.64-3.2,y+4.58,z],[.21,.17,2.39]);
  }
  // Roof-mounted cradle for cleaning the two curved elevations.
  const foot: Vec3 = [-2,y+5.05,-1.4], head: Vec3 = [19.9,y+7.4,-4.8];
  drum(m.silver,[-2,y+4.29,-1.4],1.13,1.41);
  m.silver.strut(foot,head,.83,4,1.07);
  const pin: Vec3 = [-2,y+8.02,-1.4];
  m.edge.strut(foot,pin,.11,6);
  m.slate.strut(pin,head,.056);
  box(m.edge,[-4.4,y+5.17,-1.05],[3,1.9,2.1]);
  m.edge.strut(head,[20.14,y+8.7,-4.8],.113);
}

export function boardroomFrame({sash}: Port) {
  const a=sash[roomStart], b=sash[roomEnd], face=front(a,b);
  const [x0,z0]=planPoint(face,0), [x1,z1]=planPoint(face,1);
  const roomPlan: Plan = sash.slice(roomStart,roomEnd+1);
  // Project the actual bowed inner wall into the meeting room coordinate
  // frame. Glass partitions terminate exactly on that skin.
  const openings = roomPlan.map(([x,z]):Point =>
    [(x-x0)*(x1-x0)+(z-z0)*(z1-z0),(z-z0)*(x1-x0)-(x-x0)*(z1-z0)]);
  return {face,roomPlan,openings};
}
