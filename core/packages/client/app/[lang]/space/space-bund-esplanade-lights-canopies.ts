import * as THREE from 'three';
import { type block, type Face, localFace, type Plan, type Point, ribbon } from './space-shanghai-block';
import { type CityGeometry } from './space-shanghai-geometry';
import { type Vec3 } from './space-state';
import { canopyFinish } from './space-bund-esplanade-lights-finish';
import { bundCanopySeatRadius, bundSoundCanopies } from './space-bund-esplanade-lights-layout';

const step = Math.PI/6, half = step/2;
const sine = Math.sin(half), cosine = Math.cos(half);
const offsets = (n: number) => Array.from({ length: n+1 }, (_,i) => i/n);
type Canopy = typeof bundSoundCanopies[number];

function finishes(finish: ReturnType<typeof block>['finish']) {
  const panel = canopyFinish(finish('smoked fan panels', 0x8f8b84, .4, .31, .17),'fan');
  const sail = canopyFinish(finish('tensioned membrane', 0xf2eae2, .04, .63, .63),'sail');
  const motif = canopyFinish(finish('inlaid fan and tower motifs', 0xeaddc5, .38, .32, .18),'inlay');
  panel.side = sail.side = motif.side = THREE.DoubleSide;
  return {
    panel, sail, motif,
    frame: finish('canopy ribs', 0x545354, .5, .38, .185),
    reveal: finish('canopy sockets', 0x28262a, .18, .61, .05),
    seat: canopyFinish(finish('carved stone seats', 0xc7c3b8, .04, .42, .064),'stone'),
    core: canopyFinish(finish('central light wells', 0xeee8e1, .08, .45, .061),'stem'),
    lamp: finish('recessed downlights', 0xfff6e7, .073, .32, 5.26),
    spot: finish('dome floodlight lenses', 0xffdb9c, .05, .32, 2.2),
  };
}
type Finishes = ReturnType<typeof finishes>;

// A shallow circular stone seat surrounds the flared foot of each lamp.
// The inset luminous ring clears the ground. The matching wash is baked
// into the walk material at exactly the same centres.
function pedestal(g: CityGeometry, m: Finishes, at: Vec3, shoulder: number) {
  const lathe = (mat: THREE.Material, profile: Plan, segments = 48) => {
    const geo = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)),segments);
    const uv = geo.attributes.uv;
    for (let i=0; i<uv.count; ++i) uv.setXY(i,...profile[i%profile.length]);
    g.add(geo,mat,at);
  };
  const r = bundCanopySeatRadius;
  lathe(m.reveal,[[.9,-.012],[.9,.026],[.912,.026]]);
  lathe(m.lamp,[[.912,.026],[.924,.035],[.924,.078],[1.052,.083]]);
  lathe(m.seat,[[1.052,.083],[1.074,.091],[r-.067,.281],[r-.059,.293]]);
  for (let i=0; i<8; ++i) {
    const p = localFace(at[0],at[2],i*Math.PI/4);
    const seam = (t: number) => [p(1.077,at[1]+.091,t),p(r-.062,at[1]+.284,t)];
    ribbon(g,seam(.0035),seam(-.0035),m.reveal);
  }
  lathe(m.reveal,[[r-.059,.293],[r-.059,.304],[r-.054,.307]]);
  lathe(m.seat,[[r-.054,.307],[r-.021,.368],[r,.411],[r-.003,.433],
    [r-.026,.452],[r-.058,.46],[.54,.467],[.48,.482],[.429,.514],[.389,.579],
    [.34,.711],[.261,1.079],[.244,1.182],[.235,1.208],[.19,1.212]]);
  lathe(m.reveal,[[.19,1.212],[.175,1.23],[.07,1.23]],24);
  const stem = (t: number) => 1.226+t*(shoulder-1.226);
  lathe(m.core,[[.107,1.226],[.11,stem(.18)],[.129,stem(.39)],[.161,stem(.53)],
    [.195,stem(.62)],[.239,stem(.71)],[.294,stem(.79)],[.378,stem(.88)],
    [.47,stem(.94)],[.555,shoulder-.049]],24);
  lathe(m.frame,[[.19,stem(.62)-.015],[.204,stem(.62)],[.212,stem(.62)+.052]],24);
  lathe(m.frame,[[.547,shoulder-.052],[.762,shoulder-.052],
    [.769,shoulder-.006],[.769,shoulder+.104],[.536,shoulder+.104]],24);
  g.add(new THREE.CylinderGeometry(.553,.553,.117,24),m.frame,
    [at[0],at[1]+shoulder+.044,at[2]]);
}

// Flared dark metal arms, rectangular in section. The shallow upper run
// continues under the printed panel and over the white sail to its tip.
function arm(g: CityGeometry, m: Finishes, point: Face, radius: number, top: number) {
  const shoulder = top-.74;
  // Radius, height, half-width across the arm, half-depth along its normal.
  const stem = (t: number) => 1.218+t*(shoulder-1.218);
  const path = [
    [.145,stem(0),.018,.025],[.15,stem(.18),.019,.026],[.17,stem(.39),.022,.028],
    [.202,stem(.53),.026,.03],[.238,stem(.62),.03,.031],[.283,stem(.71),.034,.032],
    [.34,stem(.79),.04,.034],[.422,stem(.87),.046,.036],[.521,stem(.93),.056,.04],
    [.619,stem(.967),.062,.042],[.74,shoulder,.068,.043],
    [.865,shoulder+.072,.036,.032],[radius*.773,top-.122,.024,.033],
    [radius+.038,top,.024,.038],
  ];
  const edge = (side: number, out: number) => path.map(([r,h,w,d],i) => {
    const a = path[Math.max(0,i-1)], b = path[Math.min(path.length-1,i+1)];
    const dr = b[0]-a[0], dy = b[1]-a[1], k = out*d/Math.hypot(dr,dy);
    return point(r+k*dy,h-k*dr,side*w);
  });
  const corners = [edge(1,1),edge(-1,1),edge(-1,-1),edge(1,-1)];
  corners.forEach((a,i) => ribbon(g,a,corners[(i+1)%4],m.frame));
  const tip = corners.map(line => line[line.length-1]);
  ribbon(g,[tip[0],tip[3]],[tip[1],tip[2]],m.frame);
  // The exposed tang carries the tensioner for the two adjacent sails.
  g.beam(point(radius+.018,top+.069),point(radius-.24,top-.029),.022,m.frame);
  g.beam(point(radius+.018,top+.079),point(radius+.018,top-.011),.03,m.frame);
}

type Panel = (u: number, v: number, depth?: number) => Vec3;

// Each pair of sectors shares an arch. Fan rays have scalloped ends and
// the adjacent skyscraper motif rises in five stepped groups of mullions.
function inlay(g: CityGeometry, metal: THREE.Material, panel: Panel, fan: boolean, sign: number) {
  const edge = (t: number) => .969-.239*t*t;
  const arc = (d: number) => offsets(9).map(t => panel(sign*(2*t-1),edge(t)+d,.009));
  ribbon(g,arc(-.012),arc(.012),metal);
  const ray = (u: number, v: number, w: number) => {
    const run = (d: number) => [panel(u+d,.035,.009),panel(u+d,v,.009)];
    ribbon(g,run(-w),run(w),metal);
  };
  ray(.782*sign,edge(.891)-.011,.032);
  for (let k=0; k<5; ++k) {
    const first = -.56+.258*k;
    const tier = fan ? .052 : .108;
    const height = (fan ? .678 : .763)-Math.abs(2-k)*tier;
    const end = (s: number) => height+(fan ? .044*Math.sqrt(Math.max(0,4*s*(1-s))) : 0);
    const across = (s: number) => sign*(first+s*.258);
    const crown = (d: number) => offsets(fan?6:1).map(s => panel(across(s),end(s)+d,.01));
    ribbon(g,crown(-.006),crown(.006),metal);
    for (const t of [0,1/3,2/3]) {
      const v = t===0 && k>2 ? height+tier : end(t);
      ray(across(t),v,t ? .008 : .014);
    }
    if (k===4) ray(across(1),height,.014);
  }
}

function sector(g: CityGeometry, m: Finishes, face: Face, c: Canopy, n: number, i: number) {
  const {radius,top} = c;
  const rim = radius*.773, shoulder = top-.74;
  const panel: Panel = (u,v,d=0) => {
    const r = .735+(rim-.735)*v;
    return face(cosine*r,shoulder+.024+.612*v-d,sine*r*u);
  };
  ribbon(g,[panel(-1,0),panel(1,0)],[panel(-1,1),panel(1,1)],m.panel,
    (u,v) => [(u/.735-sine)*(v?rim:.735),v*(rim-.735)]);
  const left = i%2===0;
  inlay(g,m.motif,panel,n===2?left:n===0,left?1:-1);
  g.beam(panel(-1,1),panel(1,1),.073,m.frame);
  // Each tensioned outer edge bows in towards the centre. The transverse
  // sag falls away at the ribs. The folded hem catches light from below.
  const samples = offsets(8);
  const sail = (t: number, lift = 0) => samples.map(u => {
    const bow = 4*u*(1-u);
    const r = rim+(radius-rim)*t;
    return face(cosine*r-.087*bow*t,top-.101+.117*t-bow*t*(.089-.054*t)+lift,
      sine*r*(2*u-1));
  });
  const seam = sail(.5), edge = sail(1);
  ribbon(g,sail(0),seam,m.sail,(u,v) => [u/(2*sine*rim),v*.5]);
  ribbon(g,seam,edge,m.sail,(u,v) => [u/(sine*(rim+radius)),.5+v*.5]);
  ribbon(g,edge,sail(1,-.019),m.motif);
  const p = face(.694,shoulder-.07);
  g.add(new THREE.CylinderGeometry(.062,.059,.049,12),m.reveal,p);
  g.add(new THREE.CircleGeometry(.045,12).rotateX(Math.PI/2),m.lamp,[p[0],p[1]-.026,p[2]]);
}

// Concealed projectors above the canopy are aimed west at the HSBC dome.
// The building owns its facade wash, so these add no runtime scene lights.
function projectors(g: CityGeometry, m: Finishes, at: Vec3, c: Canopy) {
  const y = at[1]+c.top-.614;
  g.box([.65,.055,.77],[at[0],y,at[2]],m.frame);
  for (const side of [-1,1]) {
    const z = at[2]+side*.19;
    // Drum centre 4.7 m behind the OSM frontage, at the height of the
    // smooth dome in the existing HSBC model.
    const aim = new THREE.Vector3(-1281.96-c.x,40.5-y-.255,1716.89-c.z-side*.19).normalize();
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),aim);
    g.box([.21,.16,.195],[at[0],y+.088,z],m.reveal);
    const point = (d: number) => new THREE.Vector3(at[0],y+.255,z).addScaledVector(aim,d).toArray();
    g.add(new THREE.CylinderGeometry(.169,.121,.427,12),m.frame,point(0),rotation);
    g.add(new THREE.CylinderGeometry(.173,.17,.108,12,1,true),m.reveal,point(.265),rotation);
    g.add(new THREE.CircleGeometry(.143,12).rotateX(-Math.PI/2),m.spot,point(.215),rotation);
  }
}

export function lightCanopies(g: CityGeometry, finish: ReturnType<typeof block>['finish'], anchor: Point) {
  const m = finishes(finish);
  bundSoundCanopies.forEach((c,n) => {
    const at: Vec3 = [c.x-anchor[0],c.y,c.z-anchor[1]];
    pedestal(g,m,at,c.top-.74);
    for (let i=0; i<12; ++i) {
      const radial = localFace(at[0],at[2],i*step);
      const panel = localFace(at[0],at[2],i*step+half);
      arm(g,m,(r,h,t) => radial(r,h+c.y,t),c.radius,c.top);
      sector(g,m,(r,h,t) => panel(r,h+c.y,t),c,n,i);
    }
    projectors(g,m,at,c);
  });
}
