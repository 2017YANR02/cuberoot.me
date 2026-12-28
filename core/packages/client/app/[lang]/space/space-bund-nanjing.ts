import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import labels from './space-shanghai-inscriptions.json';
import { nanjingPaving } from './space-bund-nanjing-paving';
import { nanjingFinish, nanjingFrame, nanjingStation } from './space-bund-nanjing-finish';

type Mat = THREE.Material;

// Survey frame along the Fairmont's Nanjing Road sill, looking east.
// u = 0 at its centre door. v points south, towards the Palace Hotel.
const {ox,oz,yaw,u,v,first,pitch,count,axis,corner} = nanjingFrame;
const c = Math.cos(yaw), s = Math.sin(yaw);

export function nanjingPromenade(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = block('East Nanjing Road', [ox+u*c+v*s,oz-u*s+v*c],lots,material);
  const {g,finish,group} = kit;
  g.group.position.y = -.44;
  nanjingPaving(kit,font);
  const iron = nanjingFinish(finish('graphite cast iron',0x625e58,.31,.54,.106),'iron');
  const black = finish('rubber and rebates',0x24292d,.16,.71,.035);
  const cap = nanjingFinish(finish('spun caps',0x706c65,.58,.39,.068),'iron');
  const steel = finish('aluminium hardware',0xb1b0a9,.61,.38,.098);
  const lens = finish('fluted glass',0xa1a6a6,.14,.28,1.16);
  const light = finish('opal lanterns',0xffebc3,.03,.35,2.49);
  const white = finish('porcelain enamel',0xf4f2e9,.075,.47,.25);
  const red = finish('vermilion enamel',0xbd2432,.045,.54,.28);
  const blue = finish('pedestrian blue',0x1651a2,.022,.49,.31);
  const tape = finish('reflector bands',0xb5c8cc,.32,.35,.36);
  const bollard = nanjingFinish(finish('telescopic posts',0x323437,.34,.52,.05),'iron');
  const round = (p: Point, profile: Plan, m: Mat, n = 16) =>
    g.add(new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),n),m,[p[0],0,p[1]]);
  const lid = ([x,z]: Point, r: number, h: number, m: Mat, n = 16) =>
    g.add(new THREE.CircleGeometry(r,n,-Math.PI/2).rotateX(-Math.PI/2),m,[x,h,z]);
  const disc = (face: Face, x: number, y: number, depth: number, radius: number, m: Mat, n=24) =>
    onFace(g,face,new THREE.CircleGeometry(radius,n).translate(x,y,depth),m);

  // The sign at the east mouth shares the last shaft. Its white plate
  // is seen from the road. From the hotels one sees rails and clamp backs.
  function pedestrianSign(f: Face) {
    const board = new THREE.Shape().moveTo(-.37,3.12).lineTo(.37,3.12)
      .quadraticCurveTo(.42,3.12,.42,3.17).lineTo(.42,4.355)
      .quadraticCurveTo(.42,4.405,.37,4.405).lineTo(-.37,4.405)
      .quadraticCurveTo(-.42,4.405,-.42,4.355).lineTo(-.42,3.17)
      .quadraticCurveTo(-.42,3.12,-.37,3.12);
    // Replace the front of the backplate with the enamel, so distant
    // views never look through overlapping metal and paint polygons.
    const back = new THREE.ExtrudeGeometry(board,{depth:.034,bevelEnabled:false,curveSegments:3});
    const normals = back.getAttribute('normal'), keep = [];
    for (let i=0; i<normals.count; i+=3) if (normals.getZ(i)<.5) keep.push(i,i+1,i+2);
    back.setIndex(keep);
    onFace(g,f,back.translate(0,0,.18),steel);
    onFace(g,f,new THREE.ShapeGeometry(board,3).translate(0,0,.214),white);
    disc(f,0,3.971,.219,.342,red,48);
    panel(g,f,[.508,.098,.005],[0,3.971,.223],white);
    for (const d of [-1,1]) {
      panel(g,f,[.72,.014,.005],[0,3.391+d*.151,.218],black);
      panel(g,f,[.014,.289,.005],[d*.353,3.391,.218],black);
    }
    const text = new THREE.ShapeGeometry(font.generateShapes(labels.bundNanjingExcept,1),3);
    text.computeBoundingBox();
    const size = text.boundingBox!.getSize(new THREE.Vector3());
    onFace(g,f,text.center().scale(.658/size.x,.18/size.y,1).translate(0,3.391,.222),black);
    onFace(g,f,new THREE.CylinderGeometry(.347,.347,.034,40,1,true).rotateX(Math.PI/2).translate(0,2.535,.197),steel);
    onFace(g,f,new THREE.CircleGeometry(.347,40).rotateY(Math.PI).translate(0,2.535,.18),steel);
    onFace(g,f,new THREE.RingGeometry(.337,.347,40).translate(0,2.535,.214),steel);
    disc(f,0,2.535,.214,.337,blue,40);
    // Joined silhouettes on the round walking sign.
    const walkers = (x: number, y: number, k: number, side: number) => {
      disc(f,x,y+.361*k,.22,.042*k,white,18);
      const hand = (2.54-y)/k, join = (.07-x)/(k*side);
      const outline: Plan = [[-.058,.293],[-.016,.312],[.045,.305],[.103,(hand+.288)*.5],[join,hand+.012/k],
        [join,hand-.012/k],[.072,(hand+.258)*.5],[.043,.209],[.05,.116],[.066,-.143],[.021,-.143],[0,.068],
        [-.021,-.143],[-.064,-.143],[-.05,.122],[-.05,.228],[-.109,.133],[-.142,.153]];
      const shape = new THREE.Shape(outline.map(([u,v])=>new THREE.Vector2(x+u*k*side,y+v*k)));
      onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,.22),white);
    };
    walkers(-.073,2.419,1,1);
    walkers(.143,2.36,.579,-1);
    for (const y of [2.39,2.674,3.275,3.83,4.25]) {
      const w = y<3 ? .497 : .713;
      panel(g,f,[w,.041,.066],[0,y,.15],cap);
      panel(g,f,[.214,.049,.214],[0,y,.019],iron);
      for (const side of [-1,1]) panel(g,f,[.025,.025,.02],[side*w*.44,y,.111],steel);
    }
  }

  function projector(f: Face, y: number, outward: number) {
    panel(g,f,[.11,.078,.237],[0,y,.199],iron);
    const pod = new THREE.BoxGeometry(.136,.131,.236).rotateX(.66).translate(0,y+.042,outward);
    onFace(g,f,pod,black);
    const pane = new THREE.BoxGeometry(.102,.096,.008).translate(0,0,.121)
      .rotateX(.66).translate(0,y+.042,outward);
    onFace(g,f,pane,light);
    for (let i=0;i<4;i++) {
      const rib = new THREE.BoxGeometry(.144,.146,.012).translate(0,0,-.10+i*.037)
        .rotateX(.66).translate(0,y+.042,outward);
      onFace(g,f,rib,iron);
    }
  }

  function cameraArm(f: Face, y: number, reach: number, dome = false) {
    panel(g,f,[.052,.058,reach],[0,y,reach*.5],cap);
    if (dome) {
      const globe = new THREE.SphereGeometry(.112,12,8).scale(1,1.3,1);
      g.add(globe,white,f(0,y-.157,reach));
      g.add(new THREE.SphereGeometry(.086,12,6),black,f(0,y-.248,reach));
      panel(g,f,[.08,.116,.08],[0,y-.061,reach],steel);
    } else {
      panel(g,f,[.063,.104,.059],[0,y+.047,reach],iron);
      const mount = (geo: THREE.BufferGeometry, m: Mat) =>
        onFace(g,f,geo.rotateX(.2).translate(0,y+.141,reach),m);
      mount(new THREE.BoxGeometry(.143,.097,.316),white);
      mount(new THREE.BoxGeometry(.154,.013,.37).translate(0,.054,.015),cap);
      mount(new THREE.CylinderGeometry(.042,.042,.024,12).rotateX(Math.PI/2).translate(0,0,.168),black);
    }
  }

  // Huangpu district describes 30 cast-iron light columns at about 14 m
  // spacing along the whole extension. Only the eastern run is modelled.
  // Leave the main hotel windows and the view to the Pearl unobstructed.
  function lamp(p: Point, kind: 'standard' | 'mouth' | 'corner') {
    const [x,z] = p;
    round(p,[[.189,-.012],[.189,.017],[.165,.029],[.146,.031],[.146,.113]],cap);
    round(p,[[.146,.113],[.142,.124],[.137,1.119],[.125,1.164],[.125,4.862],[.117,5.11],[.117,6.11]],iron);
    for (const y of [1.171,3.038,4.768,5.86]) {
      const r = y>5 ? .117 : .125;
      round(p,[[r-.001,y],[r+.007,y+.004],[r+.007,y+.022],[r-.001,y+.026]],black);
    }
    round(p,[[.117,6.11],[.133,6.124],[.135,6.21],[.125,6.239]],cap);
    round(p,[[.125,6.239],[.125,6.791]],light);
    for (let i=0;i<6;i++) {
      const f = localFace(x,z,i*Math.PI/3);
      panel(g,f,[.027,.554,.018],[0,6.515,.123],lens);
      panel(g,f,[.006,.555,.008],[.011,6.515,.133],cap);
    }
    round(p,[[.125,6.791],[.135,6.806],[.135,6.899],[.122,6.911]],iron);
    lid(p,.122,6.911,cap);
    const hatch = localFace(x,z,Math.PI/2);
    panel(g,hatch,[.102,.516,.021],[0,.527,.136],black);
    panel(g,hatch,[.089,.498,.015],[0,.527,.144],iron);
    for (const h of [.311,.741]) disc(hatch,0,h,.154,.009,steel,8);
    for (const side of [-1,1]) {
      const f = localFace(x,z,side===1 ? 0 : Math.PI);
      projector(f,5.466,.271);
      if (kind==='standard') {
        // Slotted brackets remain in place outside the temporary festival displays.
        for (const h of [2.871,3.297]) panel(g,f,[.058,.034,.127],[0,h,.158],cap);
        panel(g,f,[.058,.516,.041],[0,3.084,.2],iron);
        panel(g,f,[.022,.41,.008],[0,3.084,.22],black);
        for (const h of [2.85,3.318]) disc(f,0,h,.222,.008,steel,8);
      }
    }
    if (kind==='mouth') {
      pedestrianSign(localFace(x,z,-Math.PI/2));
      cameraArm(localFace(x,z,-1.47),4.54,.35);
    }
    if (kind==='corner') {
      cameraArm(localFace(x,z,Math.PI),5.28,1.24,true);
      cameraArm(localFace(x,z,-1.62),3.48,.692);
      cameraArm(localFace(x,z,1.34),3.56,.551);
      cameraArm(localFace(x,z,Math.PI),5.75,.921);
      panel(g,localFace(x,z,-Math.PI/2),[.239,.758,.183],[0,4.692,.209],black);
    }
  }
  for (let i=0; i<count; i++) lamp([first+pitch*i,axis],i===count-1 ? 'mouth' : 'standard');
  lamp(nanjingStation(...corner),'corner');

  // Offset from the two straight surveyed curb segments. The 2026 spring
  // view from Chen Yi Square shows fixed dark posts, no red granite tablet.
  const curb = (z: number) => -1297.10276 + (z-1390.00461) *
    (z<1390.00461 ? -.70805/18.40932 : .90923/22.12464);
  for (let i=0; i<23; i++) {
    const z = 1377+1.36*i, p = nanjingStation(curb(z)-.53,z);
    const n = 20;
    round(p,[[.154,-.014],[.154,.033],[.141,.047],[.14,.447],[.13,.465]],bollard,n);
    round(p,[[.13,.465],[.129,.487]],tape,n);
    round(p,[[.129,.487],[.111,.492],[.111,.862]],iron,n);
    round(p,[[.111,.862],[.111,.911]],tape,n);
    round(p,[[.111,.911],[.111,.975],[.104,.99]],bollard,n);
    lid(p,.104,.99,cap,n);
  }

  // Two partly folded sections on the roadway side of the approach.
  // Both zebra crossings remain open for the walk to Chen Yi Square.
  function trellis(start: number, end: number) {
    const [a,b] = nanjingStation(curb(start)-1.22,start);
    const [d,e] = nanjingStation(curb(end)-1.22,end);
    const span = Math.hypot(d-a,e-b);
    const frame = localFace(a,b,Math.atan2(e-b,d-a));
    const pivot = (x: number, y: number, foot = false) => {
      const axle = new THREE.CylinderGeometry(.021,.021,foot ? .078 : .048,8);
      onFace(g,frame,axle.rotateX(Math.PI/2).translate(x,y,0),steel);
    };
    for (const x of [0,span]) {
      panel(g,frame,[.105,.053,.512],[x,.032,0],black);
      panel(g,frame,[.057,1.18,.066],[x,.633,0],white);
      for (const y of [.328,.927]) panel(g,frame,[.065,.162,.074],[x,y,0],red);
    }
    const w = span/7;
    for (let i=0; i<=7; i++) {
      const x = w*i;
      for (const y of [.189,1.071]) pivot(x,y,i===0 || i===7);
      if (i===7) break;
      pivot(x+w*.5,.63);
      for (const side of [-1,1]) {
        const rod = (q: number) => frame(x+w*q,.63+side*(q-.5)*.882,side*.012);
        g.beam(rod(0),rod(1),.032,white,.015);
        for (const t of [.126,.56]) g.beam(rod(t),rod(t+.233),.034,red,.019);
      }
    }
  }
  trellis(1377.48,1379.81);
  trellis(1403.66,1406.38);
  const result = group();
  // Bake the street frame into the geometry. The one-time Blender importer
  // reads the world anchor and expects identity group rotation and scale.
  for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.translate(-u,0,-v).rotateY(yaw);
  return result;
}
