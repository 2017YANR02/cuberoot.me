import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Members } from './space-shanghai-tower-members';
import { front, planPoint, type Face, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { lobby, north, project, signFace, south, threshold, type Arrival } from './space-shanghai-mandarin-entry-frame';

export const drive = .087;
// OSM 965030440 is the planted island on the inside of service loop 965030438.
// Retain the garden's original kerbs, turf and tree positions in the cutout.
const island: Plan = [
  [-16.4,-30.1],[-14,-33.9],[5.1,-45.9],[9,-46.6],[12.7,-44.3],[28.8,-22.2],
  [29.2,-19.5],[27.8,-17],[6.4,-2.7],[2.8,-2.4],[-.4,-4.4],[-15.5,-26.4],
];

function pavement({ g }: Arrival, m: Members, base: Plan, start: number, top: number,
  f: Face, width: number, depth: number, holes: Plan[] = []) {
  const geo = new THREE.ExtrudeGeometry(shanghaiShape({ points:base, holes }), {
    depth: top-start, steps: 1, bevelEnabled: false,
  }).rotateX(-Math.PI/2);
  const { position, uv, normal } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(normal.getY(i)) < .9) continue;
    const [u, v] = project(f,[position.getX(i),position.getZ(i)]);
    uv.setXY(i, .906*u/width, .608*v/depth);
  }
  g.add(geo, m.material, [0,start,0]);
}

function strip(m: Members, f: Face, x: number, z: number, w: number, d: number, y: number) {
  m.quad(f(x-w/2,y,z-d/2), f(x-w/2,y,z+d/2), f(x+w/2,y,z+d/2), f(x+w/2,y,z-d/2));
}

function arrow(site: Arrival, f: Face, u: number, v: number, direction: number) {
  const outline: Plan = [[-1.36,-.126],[.27,-.126],[.14,-.52],[1.19,0],[.14,.52],[.27,.126],[-1.36,.126]];
  const points = outline.map(([x,z]) => planPoint(f,u+direction*x,v+direction*z));
  site.g.extrude({ points }, drive+.003, .011, site.m.marking.material);
}

function setts({ m }: Arrival, f: Face, half: number, rows: number, start: number) {
  // Staggered, variegated stone in the stopping lane. The rest of the loop
  // follows the same module in the paving shader, including the narrow returns.
  const w = .372, d = .19;
  for (let row = 0; row < rows; row++) {
    const z = start+(row+.5)*d;
    for (let col = -half; col < half; col++) {
      const x = (col+.5*(row%2))*w;
      const shade = Math.sin(row*38.172+col*75.289)*13362.19;
      const tone = shade-Math.floor(shade);
      const fade = Math.min(1,(rows-row)/10,(half-Math.abs(col))/8);
      if (tone > .484*fade) continue;
      strip(tone>.24 ? m.ash : m.basalt, f, x, z, w-.012, d-.011, drive+.006);
    }
  }
}

function crossing(site: Arrival) {
  const { m, box } = site;
  for (let i=0; i<10; i++) strip(m.marking,north,0,5.942+i*.881,4.01,.422,drive+.013);
  for (const side of [-1,1]) {
    for (let j=0; j<(side===1?3:4); j++) strip(m.yellow,north,side*(3.9+j*4.9),12.086,2.14,.085,drive+.013);
    arrow(site,north,side*8.4,side===1?9.324:14.145,side);
    // Drain intercepts the ramp at the kerb. Keep slots recessed below the nosing.
    for (let i=0; i<31; i++) strip(m.ink,north,side*(.043+i*.071),5.489,.032,.081,drive+.012);
  }
  box(north, m.steel, [0,drive+.003,5.489], [4.47,.014,.125]);
  // The yellow box and divided lanes sit before the turn, clear of the zebra.
  const x = 14.03, z = 18.772, w = 4.93, d = 3.5;
  for (const side of [-1,1]) {
    strip(m.yellow, north, x+side*w/2, z, .079, d, drive+.011);
    strip(m.yellow, north, x, z+side*d/2, w, .078, drive+.012);
    for (let i=-4;i<=4;i++) {
      const h = .932*i;
      const a = Math.max(-w/2,h-d/2), b = Math.min(w/2,h+d/2);
      m.yellow.strut(north(x+a,drive+.011,z+side*(a-h)),north(x+b,drive+.011,z+side*(b-h)),.055,4,.004);
    }
  }
}

function northCourt(site: Arrival) {
  const { m, box } = site;
  const driveEdge: Plan = [
    ...lobby.slice(3,37),[-11.77,9.2],[-7.44,9.36],[.3,9.58],[5.8,9.06],[10,7.55],
    [18.4,2.35],[26.4,-2.96],[32.8,-6.81],[36.9,-11.3],[39,-16.8],[38.5,-21.2],
    [36.9,-25.3],[18.9,-50.8],[15.6,-53.5],[10,-55.4],[4.46,-54.9],[-2,-53.2],
    [-14.6,-45.5],[-18.3,-41.6],[-35.9,-31.8],
  ];
  pavement(site,m.paving,driveEdge,-.021,drive,north,.372,.19,[island]);
  setts(site,north,42,69,5.42);
  setts(site,signFace,30,42,.021);
  for (const u of [-15.8,15.8]) strip(m.basalt,north,u,11.94,.254,13.09,drive+.009);
  const edge: Plan = [
    [-20.157,3.236],[-19.773,4.317],[-19.085,5.013],[-18.308,5.36],
    [-2.25,5.36],[-2.25,3.415],[2.25,3.415],[2.25,5.36],
    [18.274,5.36],[19.031,5.015],[19.793,4.339],[20.171,3.296],
  ];
  const apron = [...lobby.slice(3,34),...edge.map(([u,v]) => planPoint(north,u,v))];
  pavement(site,m.granite,apron,.06,threshold,north,.762,.383);
  // The kerb drops to the crossing without a sill at the bottom of the ramp.
  m.granite.quad(north(-2.25,threshold,3.415),north(-2.25,drive+.009,5.36),
    north(2.25,drive+.009,5.36),north(2.25,threshold,3.415),0,0,5.35,3.112);
  const points = [lobby[33],...edge.map(([u,v]) => planPoint(north,u,v)),lobby[3]];
  for (let i=1; i<points.length; i++) {
    if (i>=6 && i<=8) continue;
    const a = points[i-1], b = points[i], f = front(a,b);
    const length = Math.hypot(a[0]-b[0],a[1]-b[1]);
    const count = Math.ceil(length/1.184);
    for (let k=0; k<count; k++) {
      box(f,m.kerb,[(k+.5)*length/count-length/2,.18,.059],[length/count-.008,.202,.15]);
    }
  }
  crossing(site);
  // Kerbside drainage at the gate in front of the water wall.
  for (const x of [-9,-5,5,9]) {
    box(signFace,m.steel,[x,.087,.244],[.764,.023,.231]);
    for (let i=-6;i<=6;i++) strip(m.ink,signFace,x+.052*i,.244,.026,.168,.101);
  }
  for (const u of [-7.3, 7.3]) strip(m.yellow,signFace,u,3.81,3.2,.093,.101);
}

function galleryApproach(site: Arrival) {
  const { m, box } = site;
  const landing: Plan = [
    [-7.422,0],[3.872,0],[5.324,1.32],[5.226,2.047],[4.965,2.685],[4.332,3.075],
    [-5.839,3.075],[-6.634,2.828],[-7.117,2.358],[-7.422,1.62],
  ];
  pavement(site,m.granite,landing.map(([u,d]) => planPoint(south,u,d)),.009,threshold,south,.82,.42);
  // Angle the stone approach across the existing platform to the actual
  // hotel-apron, leaving the two rows of columns unobstructed.
  const stations = [[0,3.075,.28],[.38,5.12,.248],[5.399,20.8,.248],[6.24,23.762,.244]];
  const pt = (i: number, u: number, h = 0): Vec3 => {
    const [a,d,y] = stations[i];
    return south(a+u*.967, y+h, d-(i ? u*.259 : 0));
  };
  for (let i=1; i<stations.length; i++) {
    m.granite.quad(pt(i-1,-2.478),pt(i,-2.478),pt(i,2.478),pt(i-1,2.478),
      0, stations[i-1][1], 4.95, stations[i][1]);
    for (const s of [-1,1]) {
      const x = s*2.478;
      m.basalt.quad(pt(i-1,x),pt(i,x),pt(i,x,-.056),pt(i-1,x,-.056));
      for (const [offset,width] of [[2.276,.176],[2.088,.023]]) {
        const u = s*offset;
        m.basalt.quad(pt(i-1,u-width/2,.006),pt(i,u-width/2,.006),
          pt(i,u+width/2,.006),pt(i-1,u+width/2,.006));
      }
    }
  }
  for (const side of [-1,1]) box(south,m.brass,[side*2.272,.282,1.535],[.034,.009,3.06]);
}

export function arrivalPaving(site: Arrival) {
  northCourt(site);
  galleryApproach(site);
}
