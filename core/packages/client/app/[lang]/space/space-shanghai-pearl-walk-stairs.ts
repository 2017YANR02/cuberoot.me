import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { between, front, length, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { type Promenade } from './space-shanghai-pearl-walk-kit';
import ring from './space-shanghai-ring-plan.json';

type Section = { left: Point; right: Point; y: number };
const middle = (row: Section) => between(row.left,row.right,.5);

// Read the six existing stations of each moving stair. Work downhill,
// including at Super Brand Mall where both stairs actually start on L3.
function escalatorAxis(left: number[], right: number[]) {
  const rows: Section[] = [];
  for (let i = 0; i < left.length; i += 3) {
    rows.push({ left:[left[i],left[i+2]], right:[right[i],right[i+2]], y:left[i+1] });
  }
  if (rows[0].y < rows[rows.length-1].y) {
    rows.reverse();
    for (const row of rows) [row.left,row.right] = [row.right,row.left];
  }
  const head = rows[0], face = front(head.right,head.left);
  const path = rows.map(row => [length(middle(row),middle(head)), row.y] as Point);
  return { path, face, half:length(head.left,head.right) / 2 };
}

type Escalator = ReturnType<typeof escalatorAxis>;

// Eliminate the old visual ramp without cutting the supporting steel.
// Each tread meets its riser above the inclined deck. The two curved
// transitions next to the combs have shallower rises than the long run.
function steps(site: Promenade, {face,path}: Escalator) {
  const { skin, amber, tread, steel, dark, silver } = site;
  const table: Face = (u, s, y = 0) => face(u,y,-s);
  const paint = (m: Material, x: number, s: number, y: number, w: number, h: number) =>
    skin.rectangle(m,table,x,s,w,h,y);
  const shoe = (s: number, y: number) => {
    for (const side of [-1,1]) {
      const at = (u: number, v: number) => table(side*.092+u-side*v*.072,v+s,y+.0038);
      const toe: Point[] = [[-.033,-.04],[.03,-.04],[.044,.03],[.032,.076],[.003,.094],[-.029,.082],[-.043,.046]];
      for (let i=1;i<toe.length-1;i++) skin.triangle(amber,at(...toe[0]),at(...toe[i]),at(...toe[i+1]));
      skin.quad(amber,at(-.027,-.097),at(.025,-.097),at(.029,-.056),at(-.031,-.056));
    }
  };
  for (let j=0;j<path.length-1;j++) {
    const [s,y] = path[j], [end,lo] = path[j+1], flat = y===lo;
    const count = flat ? 1 : Math.ceil((y-lo) / .202);
    const rise = (y-lo) / count, run = (end-s) / count;
    for (let k=0;k<count;k++) {
      const a = s + run*k, b = s + run*(k+1), h = y+.009-rise*k;
      paint(flat ? silver : tread,0,(a+b)*.5,h,1.022,run);
      if (flat) {
        const comb = j ? a+.042 : b-.042;
        paint(steel,0,comb,h+.0017,1.02,.082);
        for (let i=-19;i<=19;i++) paint(dark,i*.026,comb,h+.003,.009,.078);
        paint(amber,0,comb+(j ? .054 : -.054),h+.002,1.02,.022);
        for (let i=1;i<=4;i++) paint(dark,0,a+run*i/5,h+.0017,1.022,.006);
        shoe((a+b)*.5,h);
        continue;
      }
      // Flutes turn down the vertical riser. The narrow return of the
      // safety stripe stays visible to pedestrians approaching from below.
      const riser=(m: Material,x: number,w: number,drop: number,ht: number,off: number) => {
        const left=x-w*.5,right=x+w*.5;
        skin.quad(m,table(left,b+off,h-drop),table(right,b+off,h-drop),
          table(right,b+off,h-drop-ht),table(left,b+off,h-drop-ht));
      };
      riser(tread,0,1.022,0,rise,0);
      riser(amber,0,1.018,.0008,.013,.0016);
      for (let i=-6;i<=6;i++) {
        paint(silver,i*.076,(a+b-.023)*.5,h+.0013,.014,run-.029);
        riser(dark,i*.076,.016,.018,rise-.021,.0013);
      }
      paint(amber,0,b-.011,h+.002,1.018,.021);
      for (const side of [-1,1]) paint(amber,.493*side,(a+b-.021)*.5,h+.002,.024,run-.021);
      if (j===2 && k%8===3) shoe((a+b)*.5,h);
    }
  }
}

// Continuous dark handrail over the steel guide. Its exposed return bends
// into the skirt at each landing instead of ending at the last glass post.
function handrail(site: Promenade, {face,path,half}: Escalator, side: number) {
  const { g, skin, rubber, steel, dark, lamp } = site;
  const [s0,h0] = path[0], [s1,h1] = path[path.length-1];
  const u = (half-.062)*side;
  const line: Point[] = [[s0+.19,h0+.295]];
  const arc = (s: number, y: number, sign: number) => {
    for (let j=0;j<=11;j++) {
      const t = Math.PI*j/11;
      line.push([s+sign*.364*Math.sin(t), y+.683+sign*.364*Math.cos(t)]);
    }
  };
  arc(s0,h0,-1);
  for (const [s,y] of path.slice(1,-1)) line.push([s,y+1.047]);
  arc(s1,h1,1);
  line.push([s1-.19,h1+.295]);
  const rows = line.map(([s,y],j) => {
    const a = line[Math.max(0,j-1)], b = line[Math.min(j+1,line.length-1)];
    const len = length(a,b), ds=(b[0]-a[0])/len, dy=(b[1]-a[1])/len;
    return [[-.048,.026],[.048,.026],[.048,-.026],[-.048,-.026]].map(([x,v]) =>
      face(u+x,y+v*ds,-s+v*dy));
  });
  for (let i=1;i<rows.length;i++) {
    const a = rows[i-1], b = rows[i];
    for (let j=0;j<4;j++) {
      const k = (j+1)%4;
      skin.quad(rubber,a[j],a[k],b[k],b[j]);
    }
  }
  // The original balustrade is glass. Fill only its newel beyond the ends.
  for (const [s,y,sign] of [[s0,h0,-1],[s1,h1,1]]) {
    const offset = (da: number, ds: number, dy: number) => face(u+da,y+.683+dy,-s-sign*ds);
    for (let j=0;j<11;j++) {
      const edge = (t: number, d: number) => offset(d,.35*Math.sin(t),.35*Math.cos(t));
      const a = Math.PI*j/11, b = Math.PI*(j+1)/11;
      skin.quad(steel,edge(a,.032*sign),edge(b,.032*sign),edge(b,-.032*sign),edge(a,-.032*sign));
      for (const m of [-1,1]) {
        const p = edge(a,m*.032), q = edge(b,m*.032);
        const fwd = sign*m<0;
        skin.triangle(site.glass,offset(m*.032,0,0),fwd ? p : q,fwd ? q : p);
      }
    }
    panel(g,face,[.13,.225,.253],[u-side*.016,y+.169,-s-sign*.047],dark);
    panel(g,face,[.072,.022,.018],[u-side*.016,y+.203,-s-sign*.176],lamp);
  }
  for (let i=1;i<path.length;i++) {
    const [a,top] = path[i-1], [b,low] = path[i];
    const w = half-.506, x = side*(.506+w*.5);
    member(g,steel,face(x,top+.118,-a),face(x,low+.118,-b),w,.273);
    const inner = side*.504;
    member(g,dark,face(inner,top+.215,-a),face(inner,low+.215,-b),.019,.048);
  }
}

// Each patch sits over a real landing. Keep low raised metal studs, rather
// than a continuous kerb, in front of the lift and stair approaches.
export function attention(site: Promenade, face: Face, y: number, s: number, w: number) {
  const {skin,steel,silver} = site;
  const n = Math.max(1,Math.floor(w/.087));
  const pt = (x: number,z: number) => face(x,y+.004,z);
  skin.quad(silver,pt(-w/2,s+.131),pt(w/2,s+.131),pt(w/2,s-.131),pt(-w/2,s-.131));
  for (let j=0;j<n;j++) for (let k=-1;k<=1;k++) {
    const u = (j-(n-1)/2)*.087;
    const centre = face(u,y+.011,s+k*.078);
    const rim = (i: number) => pt(u+.022*Math.cos(i*Math.PI/3),s+k*.078-.022*Math.sin(i*Math.PI/3));
    for (let i=0;i<6;i++) skin.triangle(steel,centre,rim(i),rim(i+1));
  }
}

export function walkingStair(site: Promenade, rows: number[], approach: number | null) {
  const {skin,dark,silver} = site;
  const ascending = rows[4] < rows[rows.length-1];
  const step = (i: number): Section => ({left:[rows[i],rows[i+1]],right:[rows[i+2],rows[i+3]],y:rows[i+4]});
  for (let i=0;i<rows.length-5;i+=5) {
    const a = step(i), b = step(i+5);
    const f = front(ascending ? a.right : b.right, ascending ? a.left : b.left);
    const w = length(a.left,a.right)-.19;
    const at = (x: number,s: number): Vec3 => f(x,a.y+.004,ascending ? -s : s);
    const strip = (v: number,t: number,m: Material) => {
      const l = -.5*w, r = .5*w;
      if (ascending) skin.quad(m,at(l,v),at(r,v),at(r,v+t),at(l,v+t));
      else skin.quad(m,at(l,v+t),at(r,v+t),at(r,v),at(l,v));
    };
    if (length(a.left,b.left)>.8) {
      for (let j=0;j<3;j++) strip(.145+.054*j,.023,silver);
    } else {
      strip(.039,.033,dark);
      strip(.082,.012,silver);
    }
  }
  const first=step(0);
  if (approach!==null) attention(site,front(first.right,first.left),first.y,approach,Math.min(length(first.left,first.right)-.53,2.43));
}

function lowerLandings(site: Promenade) {
  const {g,skin,stone,silver,dark} = site;
  // The west steps already descend onto clockPlaza. The broad mall stair
  // has its own bottom landing (ring.slabs[19]). Keep those two unchanged.
  const toLocal = ([x,z]: Point): Point => [x-ring.anchor[0],z-ring.anchor[1]];
  for (const [id,deckId,offset] of [[1,8,2.67],[2,12,2.89],[3,16,2.47],[4,23,0]]) {
    const rows = ring.flights[id][2] as number[];
    const [x,z,r,s] = rows.slice(-5);
    const edge = ring.decks[deckId][id===1||id===4 ? 3 : 2] as number[];
    const es: Point = [edge[edge.length-3],edge[edge.length-1]];
    const a: Point = id===1||id===4 ? [x,z] : es;
    const b: Point = id===1||id===4 ? es : [r,s];
    const f = front(b,a), w=length(a,b);
    // Clip the east return to the two actual paving edges of ifcForecourt.
    // Its north return ends at the street-side face of the southeast lift.
    const polygon: Plan = id===4 ? [a,b,
      ...([[-239.255053,1529.8577],[-234.7,1526],[-232.2,1524.395722],[-235.92,1518.74]] as Plan).map(toLocal),
      [50.303,44.775],[47.845,47.392]] :
      [a,b,planPoint(f,w*.5,-offset),planPoint(f,-w*.5,-offset)];
    g.extrude({points:polygon},-.379,.403,stone);
    const rake = (u: number,v: number,y: number): Vec3 => f(u,y,-v);
    const left=-w/2+.12, right=w/2-.12;
    skin.quad(dark,rake(left,.57,.029),rake(right,.57,.029),rake(right,.706,.029),rake(left,.706,.029));
    const n=Math.floor((right-left)/.071);
    for (let k=0;k<n;k++) {
      const u=left+(right-left)*(k+.5)/n;
      skin.quad(silver,rake(u-.013,.565,.031),rake(u+.013,.565,.031),rake(u+.013,.711,.031),rake(u-.013,.711,.031));
    }
  }
}

// The same six-station stair profile continues on the adjoining link.
export function escalatorDetails(site: Promenade, left: number[], right: number[]) {
  const axis = escalatorAxis(left,right);
  steps(site,axis);
  for (const side of [-1,1]) handrail(site,axis,side);
}

export function stairDetails(site: Promenade) {
  for (const [m,,left,right] of ring.decks) {
    if (m!=='grey-ribbed-metal') continue;
    escalatorDetails(site,left as number[],right as number[]);
  }
  ring.flights.forEach(([, ,rows],i) => walkingStair(site,rows as number[],i===6 ? null : i<3 ? .271 : .538));
  lowerLandings(site);
}
