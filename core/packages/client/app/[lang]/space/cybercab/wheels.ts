import * as THREE from 'three';
import { axles, type CabKit } from './kit';
import { tau, turn } from './drive-machining';
import { revolve, tire } from './wheels-tread';

type Axle = typeof axles[number];

function mount(parent:THREE.Group, geometry:THREE.BufferGeometry, material:THREE.Material, name:string) {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=name;
  parent.add(mesh);
  return mesh;
}

// The two branches join near the hub, then taper and sweep outwards over
// the brake caliper. Their sections are reconstructed for the cutaway.
function spoke(radius:number,bead:number,side:number) {
  const shape=new THREE.Shape();
  shape.moveTo(.067,-.012*side);
  shape.lineTo(.104,-.009*side); shape.lineTo(radius-.038,.014*side);
  shape.lineTo(radius-.012,.017*side); shape.lineTo(radius-.01,.047*side);
  shape.lineTo(radius-.037,.038*side); shape.lineTo(.101,.024*side);
  shape.lineTo(.068,.021*side); shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.019,bevelThickness:.003,
    bevelSize:.002,bevelSegments:1,steps:1});
  const v=g.getAttribute('position');
  for (let i=0;i<v.count;i++) {
    const y=v.getX(i), z=v.getY(i);
    const t=THREE.MathUtils.clamp((y-.067)/(radius-.08),0,1);
    v.setXYZ(i,.005+(bead-.046)*(2*t-t*t)+v.getZ(i),y,z);
  }
  g.computeVertexNormals();
  return g;
}

// Match the pitch circle and angular datum on the removable brake bell.
function mountPlate() {
  const shape=new THREE.Shape();
  for (let i=0;i<48;i++) {
    const a=tau*i/48;
    if (!i) shape.moveTo(.067,0);
    else shape.lineTo(.067*Math.cos(a),.067*Math.sin(a));
  }
  shape.closePath();
  const hole=(x:number,y:number,r:number,n:number) => {
    const path=new THREE.Path();
    path.moveTo(x+r,y);
    for (let i=1;i<n;i++) path.lineTo(x+r*Math.cos(tau*i/n),y-r*Math.sin(tau*i/n));
    path.closePath();
    shape.holes.push(path);
  };
  hole(0,0,.0321,48);
  for (let i=0;i<5;i++) {
    const a=tau*i/5;
    hole(-.052*Math.sin(a),.052*Math.cos(a),.009,10);
  }
  return new THREE.ExtrudeGeometry(shape,{depth:.068,steps:1,bevelEnabled:false})
    .translate(0,0,-.040).rotateY(Math.PI/2);
}

function rim(k:CabKit,{rim:r}:Axle,b:number,graphite:THREE.Material) {
  const group=new THREE.Group();
  mount(group,turn([
    [-b-.008,r-.008],[-b-.008,r+.006],[-b-.004,r+.009],[-b,r+.009],
    [-b,r],[-b+.016,r],[-b+.034,r-.012],[b-.034,r-.012],[b-.016,r],
    [b,r],[b,r+.009],[b+.005,r+.009],[b+.008,r+.005],[b+.008,r-.008],
    [b+.003,r-.012],[b-.019,r-.012],[b-.037,r-.022],[-b+.037,r-.022],
    [-b+.019,r-.012],[-b-.008,r-.008],
  ],64),graphite,'Drop centre and bead seats');
  mount(group,revolve([[b+.003,r+.008],[b+.006,r+.009],[b+.009,r+.006],
    [b+.009,r+.001],[b+.007,r-.001]],72),k.alloy,'Machined lip');
  // The inboard mounting face ends 40 mm inboard of the tyre centre.
  mount(group,mountPlate(),graphite,'Hub and centre bore');
  mount(group,turn([[-.040,.067],[-.040,.069],[-.032,.074],[-.007,.074],
    [.003,.084],[.023,.084],[.028,.079],[.028,.067],[-.040,.067]],48),graphite,'Hub shoulder');
  const branches=[spoke(r,b,-1),spoke(r,b,1)];
  const well=turn([[0,.009],[0,.016],[.003,.016],[.004,.014],[.004,.009],[0,.009]],12);
  const nut=new THREE.CylinderGeometry(.0113,.0113,.013,6).rotateZ(-Math.PI/2);
  const stud=new THREE.CylinderGeometry(.0068,.0068,.084,10).rotateZ(-Math.PI/2);
  for (let i=0;i<5;i++) {
    const a=tau*i/5;
    for (const branch of branches) mount(group,branch,graphite,'Split spoke').rotation.x=a+Math.PI/5;
    const y=.052*Math.cos(a),z=.052*Math.sin(a);
    mount(group,well,k.black,'Lug seat').position.set(.028,y,z);
    const bolt=mount(group,nut,k.alloy,'Hex fastener');
    bolt.position.set(.0385,y,z);bolt.rotation.x=a;
    mount(group,stud,graphite,'Stud').position.set(.004,y,z);
  }
  // The valve is positioned in the open sector between two pairs of spokes.
  const stem=new THREE.Group();
  stem.position.set(b-.025,r-.006,0);stem.rotation.z=-.91;group.add(stem);
  mount(stem,revolve([[0,.005],[0,.010],[.009,.010],[.014,.006],
    [.027,.005],[.027,.003]],16),k.rubber,'Valve boot');
  mount(stem,turn([[.024,.004],[.034,.004],[.034,.002]],16),k.alloy,'Valve stem');
  mount(stem,turn([[.032,.0053],[.043,.0053],[.044,.004],[.044,0]],12),k.black,'Valve cap');
  return group;
}

// The smooth cover reaches beyond the rim over part of the sidewall. The
// removable assembly includes its soft perimeter, backing ribs and clips.
function cover(k:CabKit,{rim:r,radius,width}:Axle,b:number,flex:THREE.Material) {
  const group=new THREE.Group();
  const face=width/2+.015,edge=radius-.057;
  mount(group,revolve([
    [face-.010,r+.006],[face-.006,r+.006],[face-.005,r+.003],
    [face-.004,r-.006],[face-.002,r*.71],[face-.0006,r*.43],
    [face,.034],[face,.024],[face-.0015,.022],[face-.002,.021],
    [face-.005,.021],[face-.005,r*.50],[face-.009,r],
    [face-.010,r+.006],
  ]),k.paint,'Aero disc');
  mount(group,turn([[face-.007,0],[face-.007,.022],[face-.002,.022],
    [face-.002,0]],36),k.black,'Centre recess');
  mount(group,turn([[face-.002,.019],[face-.001,.019],[face,.018],
    [face,0]],36),k.paint,'Centre plug');
  mount(group,revolve([
    [face-.013,r+.007],[face-.013,edge-.012],[face-.015,edge-.003],
    [face-.014,edge],[face-.011,edge],[face-.009,edge-.005],
    [face-.006,r+.014],[face-.006,r+.007],[face-.007,r+.005],
    [face-.014,r+.005],[face-.013,r+.007],
  ]),flex,'Flexible skirt');
  mount(group,turn([[face-.013,r+.004],[face-.013,r+.007],[face-.0063,r+.007],
    [face-.0063,r+.004],[face-.013,r+.004]],80),k.black,'Cover joint');
  // Retaining ring with a real opening over the valve.
  mount(group,turn([[b-.009,r-.019],[face-.009,r-.019],[face-.009,r-.023],
    [b-.009,r-.023],[b-.009,r-.019]],64,.089,tau-.178),k.black,'Notched retainer');
  const rib=new THREE.BoxGeometry(.007,r-.063,.003);
  const tab=new THREE.BoxGeometry(.016,.007,.019);
  for (let i=0;i<12;i++) {
    const a=tau*(i+.5)/12;
    const c=Math.cos(a),s=Math.sin(a);
    const brace=mount(group,rib,k.black,'Backing web');
    brace.rotation.x=a;brace.rotation.z=.005/(r-.063);
    brace.position.set(face-.009,(r/2+.009)*c,(r/2+.009)*s);
    const fastener=mount(group,tab,k.black,'Retaining clip');
    fastener.rotation.x=a;
    fastener.position.set(b-.013,(r-.018)*c,(r-.018)*s);
  }
  return group;
}

export function buildWheels(k:CabKit) {
  if (k.ride) return;
  const graphite=new THREE.MeshStandardMaterial({color:0x535965,roughness:.32,metalness:.71});
  const flex=new THREE.MeshStandardMaterial({color:k.paint.color,roughness:.46,metalness:.39});
  for (const axle of axles) {
    const front=axle===axles[0];
    // Half the 18×6.0J / 21×7.5J bead spacing on the November 2026 label.
    // https://teslanorth.com/2026/12/24/tesla-cybercab-window-door-sill-stickers/
    const bead=(front ? 6 : 7.5)*.0254/2;
    const layers={tires:tire(axle,bead,front),rims:rim(k,axle,bead,graphite),covers:cover(k,axle,bead,flex)};
    for (const id of ['tires','rims','covers'] as const) for (const side of [-1,1]) {
      const corner=new THREE.Group();
      corner.userData.wheelCorner=(front ? 'front' : 'rear')+(side>0 ? 'Right' : 'Left');
      corner.position.set(side*axle.x,axle.radius,axle.z);
      k.part(id).add(corner);
      if (front) k.motion(corner,'steer');
      const spin=new THREE.Group();
      k.motion(spin,'wheel',axle.radius);
      corner.add(spin);
      const pieces=side>0 ? layers[id] : layers[id].clone();
      // Keep the V-shaped tread direction the same on the two rolling wheels.
      if (side<0 && id!=='tires') pieces.rotation.y=Math.PI;
      spin.add(pieces);
    }
  }
}
