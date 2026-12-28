import * as THREE from 'three';
import { sides, type Stonework } from './space-bund-hsbc-kit';
import type { Vec3 } from './space-state';

export const mastAxes = [-37.5, -14.051, 14.051, 37.5];
const mastBase = 31.047;
const mastDepth = .223;

// One pair of dark cast-metal standards flanks each attic triplet.
// The open X-shaped cage sits above the fluted stone pedestal.
function standard(k:Stonework, x:number) {
  const {m,box,slab,g}=k;
  const z=1.121;
  slab(x,25.42,26.264,.037,1.405,.781,m.granite);
  slab(x,26.2,26.613,.079,1.48,.83,m.cornice);
  for (let j=-2; j<=2; j++) box(x+j*.121,26.444,1.477,.048,.26,.054,m.granite);
  slab(x,26.583,26.692,.063,1.534,.919,m.granite);
  g.add(new THREE.CylinderGeometry(.188,.318,.342,8),m.black,[x,26.847,z]);
  for (const h of [27.013,27.881]) box(x,h,z,.446,.078,.427,m.black);
  for (const a of sides) {
    for (const b of sides) k.rail([x+a*.155,27.029,z+b*.151],[x+a*.155,27.865,z+b*.151],.051,m.black);
    k.rail([x+a*.137,27.041,z+.155],[x-a*.137,27.865,z+.155],.029,m.gate);
  }
  for (const [y,rb,rt,h] of [[27.964,.209,.322,.129],[28.106,.319,.122,.17]]) {
    g.add(new THREE.CylinderGeometry(rt,rb,h,10,1,true),m.black,[x,y,z]);
  }
  g.add(new THREE.SphereGeometry(.149,9,5),m.lantern,[x,28.304,z]);
}

function attic(k:Stonework, x:number) {
  const {m,box,slab,frame,disc}=k;
  const corner=Math.abs(x)>30;
  // The two outside bays retain an original recessed window. The
  // intermediate attic walls were blank, so the central sash and its
  // stone reveals are supplied only there.
  if (!corner) {
    slab(x,25.676,28.485,.097,.283,2.171,m.glass);
    frame(x,27.094,.32,2.296,2.804,.092,.19,m.black);
    for (const u of [-.691,-.391,0,.391,.691]) box(x+u,27.091,.33,u ? .033 : .082,2.713,.118,m.black);
    for (const h of [27.313,27.428,28.32]) box(x,h,.352,2.139,.051,.097,m.black);
  }
  for (const t of sides) {
    const u=x+t*1.488;
    slab(u,25.707,28.493,.102,.359,.635,m.glass);
    frame(u,27.106,.391,.627,2.763,.047,.118,m.black);
    box(u,27.101,.408,.044,2.653,.078,m.black);
    for (const h of [27.307,27.431,28.308]) box(u,h,.428,.578,.037,.058,m.black);
    slab(x+t*1.143,25.592,28.513,.06,.684,.184,m.granite);
    const a=x+t*2.082;
    slab(a,25.527,28.603,.052,.934,.581,m.granite);
    slab(a,25.733,25.963,.047,.987,.638,m.cornice);
    slab(a,28.143,28.381,.048,.974,.615,m.cornice);
    frame(a,27.05,.938,.407,2.146,.048,.09,m.cornice);
    slab(x+t*2.603,25.503,28.695,.042,.785,.525,m.course);
    standard(k,x+t*3.021);
  }
  slab(x,25.365,25.752,.025,.916,7.127,m.granite);
  slab(x,25.513,25.696,.098,1.048,4.814,m.cornice);
  slab(x,28.459,28.704,.036,1.068,4.814,m.granite);
  slab(x,28.668,28.946,.041,.992,4.734,m.cornice);
  for (let i=-2; i<=2; i++) disc(x+i*.84,28.812,.992,.083,.059,m.granite,8);
  slab(x,28.899,29.036,.046,1.133,4.987,m.granite);
  if (!corner) slab(x,29.021,29.454,.041,.894,6.867,m.course);
  // The old parapet runs through the middle of the masonry socket.
  // Wrap the existing coping with a stepped return.
  slab(x,29.004,29.982,-.414,.917,1.764,m.granite);
  slab(x,29.916,30.464,-.379,.782,1.467,m.course);
  slab(x,30.441,30.91,-.35,.716,1.291,m.granite);
  slab(x,30.878,mastBase,-.393,.773,1.357,m.cornice);
}

// The river face of the original octagon projects 4.54 m from the
// attic. Carry its three front facets down to the portico, preserving
// the view into the existing central sash through splayed jambs.
function drumBase(k:Stonework) {
  const {g,slab,m,box}=k;
  const front=(d:number) => 3.786+(d-3.935)*.375;
  const level=(y0:number,y1:number,d:number,mat:THREE.Material,open=false) => {
    const corner=front(d);
    const outline=(s:number) => {
      const shape=new THREE.Shape().moveTo(7.899*s,-.031).lineTo(corner*s,-d);
      if (open) shape.lineTo(1.543*s,-d).lineTo(1.318*s,-.031);
      else shape.lineTo(-corner,-d).lineTo(-7.899,-.031);
      const geo=new THREE.ExtrudeGeometry(shape.closePath(),{depth:y1-y0,bevelEnabled:false});
      g.add(geo.rotateX(-Math.PI/2),mat,[0,y0,0]);
    };
    outline(1);
    if (open) outline(-1);
  };
  level(24.219,24.917,3.449,m.course);
  level(24.899,25.181,3.682,m.cornice);
  level(25.139,25.677,3.749,m.course);
  level(25.659,25.833,3.977,m.cornice);
  level(25.808,28.521,3.913,m.course,true);
  level(28.505,28.933,4.086,m.granite);
  level(28.923,29.133,4.288,m.cornice);
  level(29.119,29.442,4.465,m.granite);
  for (const s of sides) {
    const x=s*2.736;
    slab(x,25.698,28.749,3.625,4.032,2.151,m.granite);
    slab(x,25.983,28.568,4.017,4.124,1.812,m.cornice);
    // Clear the recessed lantern sash. The two columns on the storey
    // above terminate in the old octagon and keep their original feet.
    const u=s*.869;
    slab(u,25.716,25.949,3.295,3.735,.435,m.granite);
    g.add(new THREE.CylinderGeometry(.132,.153,2.508,12,1,true),m.post,[u,27.172,3.528]);
    slab(u,28.403,28.607,3.273,3.812,.45,m.cornice);
    // Four clipped bosses follow the angle of each recessed cheek.
    const run=7.899-front(3.913), rise=3.913-.031;
    const theta=s*Math.atan2(rise,run);
    for (let i=0; i<4; i++) {
      const t=.111+.182*i;
      const boss=new THREE.CylinderGeometry(.223,.272,.119,8,1,false,Math.PI/8);
      boss.setIndex(new THREE.BufferAttribute(boss.index!.array.slice(0,72),1));
      boss.rotateX(Math.PI/2).rotateY(theta);
      g.add(boss,m.granite,[s*(front(3.913)+t*run),28.084,3.913-t*rise]);
    }
    slab(s*2.143,24.791,25.513,3.303,3.94,1.679,m.granite);
    box(s*2.143,25.148,3.94,1.364,.451,.143,m.shadow);
    for (const t of sides) box(s*2.143+t*.711,25.251,4.042,.233,.615,.442,m.cornice);
  }
  slab(0,28.691,28.837,3.883,4.239,7.863,m.cornice);
  for (const x of [-.653,0,.653]) k.rail([x,25.807,3.056],[x,28.517,3.056],.053,m.black);
  for (const y of [26.353,26.889,27.427,27.965]) k.rail([-1.523,y,3.069],[1.523,y,3.069],.047,m.black);
  for (const x of [-3.266,0,3.266]) box(x,24.641,3.453,.631,.319,.032,m.dark);
}

// Preserve the existing bronze star and its exposed rim. The two inset
// ruby faces rise towards the central pin, over the measured 70 mm core.
function crownGlass(k:Stonework) {
  const {g,m}=k;
  const z=-4.735;
  g.add(new THREE.CylinderGeometry(.059,.055,.111,10),m.bronze,[0,45.781,-4.707]);
  for (const s of sides) {
    const positions:number[]=[], uv:number[]=[];
    const vertex=(i:number) => {
      const theta=i*Math.PI/5, r=i<0 ? 0 : i%2 ? .128 : .326;
      const x=r*Math.sin(theta), y=r*Math.cos(theta);
      positions.push(x,y,s*(i<0 ? .109 : .034));
      uv.push(.5+x,.5+y);
    };
    for (let i=0; i<10; i++) {
      vertex(-1); vertex(i+(s>0 ? 1 : 0)); vertex(i+(s>0 ? 0 : 1));
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,m.ruby,[0,45.95,z]);
  }
}

export function atticWindows(k:Stonework) {
  for (const x of mastAxes) attic(k,x);
  // Bridge the small gaps above and below the retained balusters.
  for (const s of sides) {
    k.slab(s*22.286,29.367,29.561,-.274,.536,22.503,k.m.granite);
    k.slab(s*26.238,30.432,30.554,-.198,.442,30.467,k.m.cornice);
  }
  drumBase(k);
  crownGlass(k);
}

// Convert only mast sockets to world-aligned local coordinates. Flag cloth
// uses a shared city wind field, independent of the angle of each facade.
export function mastFoot(x:number, rotation:number):Vec3 {
  return new THREE.Vector3(x,mastBase-.018,mastDepth).applyAxisAngle(new THREE.Vector3(0,1,0),rotation).toArray();
}
