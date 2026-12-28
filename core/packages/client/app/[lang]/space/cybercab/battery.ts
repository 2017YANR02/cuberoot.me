import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CabKit, XYZ } from './kit';

// The pack layout is a cutaway, not a manufacturing drawing. Four potted
// modules, 4680 cells and the 88S6P topology follow the Munro factory tour.
// https://nuaxi.com/en/teardown/cybercab (31:50 and 37:15 in the source video)
// The inlet position follows Tesla's 2026+ Cybercab Emergency Response Guide.
// https://www.tesla.com/firstresponders/robotaxi
type Finish = THREE.MeshStandardMaterial;
const finish = (color:number, metalness:number, roughness:number) =>
  new THREE.MeshStandardMaterial({color,metalness,roughness});

function finishes(k:CabKit) {
  return {
    black:k.black, rubber:k.rubber, alloy:k.alloy,
    steel:finish(0x55606a,.67,.39), tin:finish(0xc5cdd1,.72,.28),
    copper:finish(0xcb753e,.79,.27), insulation:finish(0xec630e,.07,.42),
    polymer:finish(0x244346,.14,.54), board:finish(0x116252,.24,.45),
    hose:finish(0x356385,.26,.38),
  };
}
type Finishes = ReturnType<typeof finishes>;

// The kit batches static hardware within each removable part. Keep the
// dense cell and fin arrays instanced so zooming in never rebuilds them.
function hardware(group:THREE.Group,plates:Finishes) {
  function add(m:Finish,geometry:THREE.BufferGeometry,at:XYZ) {
    const mesh=new THREE.Mesh(geometry,m);
    mesh.position.set(...at);
    group.add(mesh);
    return mesh;
  }
  function box(m:Finish,at:XYZ,size:XYZ,r=0) {
    return add(m,r ? new RoundedBoxGeometry(...size,1,r) : new THREE.BoxGeometry(...size),at);
  }
  function post(m:Finish,at:XYZ,r:number,h:number,axis:'x'|'y'|'z'='y',sides=14) {
    const mesh=add(m,new THREE.CylinderGeometry(r,r,h,sides),at);
    if (axis==='z') mesh.rotation.x=Math.PI/2;
    if (axis==='x') mesh.rotation.z=-Math.PI/2;
    return mesh;
  }
  function hose(m:Finish,r:number,path:XYZ[]) {
    const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    add(m,new THREE.TubeGeometry(curve,(path.length-1)*4,r,9,false),[0,0,0]);
  }
  function repeat(name:string,m:Finish,g:THREE.BufferGeometry,points:XYZ[]) {
    const mesh=new THREE.InstancedMesh(g,m,points.length);
    mesh.name=name;
    const transform=new THREE.Matrix4();
    points.forEach((p,i)=>mesh.setMatrixAt(i,transform.makeTranslation(...p)));
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  function bolts(points:XYZ[]) {
    repeat('Flange washers',plates.steel,new THREE.CylinderGeometry(.0078,.0078,.002,10),points);
    repeat('Hex heads',plates.tin,new THREE.CylinderGeometry(.0054,.0054,.004,6).translate(0,.0028,0),points);
  }
  return {add,box,post,hose,repeat,bolts};
}

const packZ=-.0175;
const modulePitch=.305;

function tray(group:THREE.Group,m:Finishes) {
  const {box,post,bolts,repeat}=hardware(group,m);
  const fasteners:XYZ[]=[];
  // Formed lower pan, stamped channels, perimeter gasket and five spars.
  box(m.steel,[0,.157,packZ],[1.266,.014,1.754],.006);
  repeat('Undertray stiffening beads',m.black,new THREE.BoxGeometry(.028,.004,1.59),
    Array.from({length:14},(_,i)=>[(i-6.5)*.087,.148,packZ]));
  for (const side of [-1,1]) {
    const z=packZ+side*.865;
    box(m.steel,[0,.22,z],[1.239,.113,.024],.005);
    box(m.rubber,[0,.277,z],[1.25,.003,.022]);
    box(m.alloy,[0,.28,z],[1.283,.004,.044],.002);
    for (let i=-6;i<=6;i++) fasteners.push([i*.095,.282,z]);
    const x=side*.628;
    box(m.steel,[x,.22,packZ],[.021,.113,1.743],.004);
    box(m.rubber,[x,.277,packZ],[.021,.003,1.745]);
    box(m.alloy,[x,.28,packZ],[.032,.004,1.736],.002);
    for (let i=-8;i<=8;i++) fasteners.push([x,.282,packZ+i*.098]);
    // Sealed mounting ears at the chassis attachment points.
    for (const dz of [-.71,-.235,.235,.71]) {
      box(m.black,[side*.639,.197,packZ+dz],[.026,.047,.055],.006);
      post(m.alloy,[side*.649,.197,packZ+dz],.011,.007,'x',8);
    }
  }
  for (let i=-2;i<=2;i++) {
    const x=i*modulePitch;
    box(m.steel,[x,.217,.013],[.01,.105,1.121],.002);
    box(m.tin,[x,.271,.013],[.014,.006,1.12],.002);
    for (const z of [-.504,-.166,.192,.529]) fasteners.push([x,.274,z]);
  }
  for (const z of [-.55,.575]) box(m.steel,[0,.215,z],[1.24,.10,.016],.003);
  // Cross-section exposes the forward contactors, bus links and a control PCB.
  box(m.black,[0,.179,-.707],[1.188,.028,.248],.009);
  box(m.board,[0,.198,-.706],[.775,.011,.194],.002);
  for (const side of [-1,1]) {
    const x=side*.115;
    post(m.steel,[x,.233,-.693],.063,.062);
    post(m.black,[x,.265,-.693],.055,.01);
    for (const d of [-1,1]) {
      const z=-.693+d*.034;
      box(m.copper,[x,.273,z+.046*d],[.035,.005,.096],.002);
      fasteners.push([x,.276,z]);
    }
    box(m.black,[side*.256,.219,-.706],[.091,.031,.129],.004);
    box(m.steel,[side*.256,.236,-.706],[.071,.004,.114]);
    for (let i=0;i<7;i++) {
      box(m.tin,[side*.324,.21,-.776+i*.023],[.018,.012,.011]);
      box(m.copper,[side*.36,.204,-.776+i*.023],[.041,.002,.004]);
    }
    for (const z of [-.707,.708]) {
      box(m.steel,[side*.48,.215,z],[.195,.098,.229],.011);
      for (let i=-2;i<=2;i++) box(m.alloy,[side*.48+i*.032,.266,z],[.012,.009,.18],.004);
    }
    box(m.insulation,[side*.103,.216,-.886],[.063,.059,.038],.006);
    box(m.insulation,[side*.032,.202,.851],[.046,.044,.038],.005);
  }
  // Partial lid, folded seam, service access cover and pressure vents.
  box(m.steel,[0,.239,.71],[.73,.066,.229],.009);
  box(m.alloy,[0,.272,.71],[.643,.008,.187],.004);
  for (const side of [-1,1]) {
    const x=.212*side;
    post(m.rubber,[x,.277,.71],.054,.005);
    for (let i=-3;i<=3;i++) box(m.steel,[x,.281,.71+i*.011],[.082,.004,.006]);
    for (const z of [.635,.785]) fasteners.push([side*.301,.276,z]);
  }
  bolts(fasteners);
}

function modules(group:THREE.Group,m:Finishes) {
  const {box,repeat}=hardware(group,m);
  // Lathed steel can, crimped rim, insulating annulus and central terminal.
  // A vertex-coloured profile lets all 528 cylindrical cells share a draw.
  const radial=[
    [.023,0,0x305458],[.023,.077,0x446c6f],[.021,.08,0xe0e8e5],
    [.016,.08,0x9ba7ac],[.015,.079,0x19262a],[.011,.079,0x151e22],
    [.010,.08,0xe4e4db],[0,.08,0xc7c8c4],
  ] as const;
  const can=new THREE.LatheGeometry(radial.map(([r,y])=>new THREE.Vector2(r,y)),12);
  const colors:number[]=[];
  for (let i=0;i<can.attributes.position.count;i++) {
    const c=new THREE.Color(radial[i%radial.length][2]);
    colors.push(c.r,c.g,c.b);
  }
  can.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const metal=finish(0xffffff,.52,.29);
  metal.vertexColors=true;
  const sites:XYZ[]=[],collectors:XYZ[]=[],links:XYZ[]=[],pins:XYZ[]=[];
  const pitch=.0475, rim=.018;
  for (let b=0;b<4;b++) {
    const x=(b-1.5)*modulePitch;
    box(m.steel,[x,.17,.013],[.288,.011,1.085],.004);
    box(m.hose,[x,.178,.013],[.285,.006,1.062],.002);
    // Omit the top and outer potting in this section to reveal the cell wall.
    box(m.polymer,[x,.213,.013],[.255,.06,1.02],.004);
    for (const side of [-1,1]) {
      box(m.black,[x,.22,.013+side*.53],[.289,.085,.011],.004);
      box(m.copper,[x,.266,.013+side*.53],[.147,.005,.013]);
      for (const dx of [-.088,.088]) pins.push([x+dx,.265,.013+side*.53]);
    }
    for (let row=0;row<22;row++) {
      const z=.013+(row-10.5)*pitch;
      for (let col=0;col<6;col++) sites.push([x+(col-2.5)*pitch,.181,z]);
      collectors.push([x,.2625,z]);
      if (row!==21) links.push([x+(row%2 ? -.13 : .13),.263,z+(pitch-rim)/2]);
    }
  }
  repeat('4680 cells',metal,can,sites);
  repeat('Parallel collectors',m.tin,new THREE.BoxGeometry(.271,.003,.009),collectors);
  // Bridge the centre terminals of one row to the can rims of the next.
  repeat('Rim collectors',m.tin,new THREE.BoxGeometry(.271,.003,.005).translate(0,0,-rim),collectors);
  repeat('Series tabs',m.copper,new THREE.BoxGeometry(.011,.002,pitch-rim),links);
  repeat('Module terminals',m.alloy,new THREE.CylinderGeometry(.007,.007,.007,6),pins);
}

function inverter(group:THREE.Group,m:Finishes) {
  const {box,post,bolts,hose,repeat}=hardware(group,m);
  const fasteners:XYZ[]=[],contacts:XYZ[]=[];
  // Lower cold plate and the three mating contacts on the drive unit.
  box(m.alloy,[0,.581,-1.27],[.461,.023,.36],.008);
  for (const x of [-.197,-.152,-.107]) {
    post(m.insulation,[x,.565,-1.24],.014,.01);
    post(m.copper,[x,.566,-1.24],.007,.013);
  }
  for (const s of [-1,1]) {
    const x=.224*s;
    box(m.alloy,[x,.634,-1.27],[.012,.091,.347],.005);
    for (let i=-2;i<=2;i++) fasteners.push([x,.681,-1.27+i*.075]);
    const z=-1.27+s*.173;
    box(m.alloy,[0,.634,z],[.441,.091,.012],.005);
    for (let i=-3;i<=3;i++) fasteners.push([i*.056,.681,z]);
    // Cast reinforcement webs along the walls.
    for (let j=-5;j<=5;j++) box(m.steel,[s*.232,.624,-1.27+j*.029],[.006,.063,.006]);
  }
  // Cut away one half of the lid to expose phase legs and the DC link.
  box(m.black,[-.082,.602,-1.27],[.268,.018,.309],.005);
  for (let i=0;i<3;i++) {
    const x=-.17+i*.078;
    for (const s of [-1,1]) {
      box(m.tin,[x,.616,-1.297+s*.056],[.069,.012,.091],.003);
      box(m.black,[x,.632,-1.297+s*.056],[.06,.022,.08],.004);
      for (let j=-2;j<=2;j++) contacts.push([x+j*.01,.63,-1.297+s*.097]);
    }
    box(m.copper,[x,.646,-1.281],[.018,.006,.215]);
    for (const z of [-1.358,-1.252,-1.188]) fasteners.push([x,.65,z]);
    box(m.steel,[x,.631,-1.148],[.07,.046,.05],.003);
    post(m.tin,[x,.653,-1.148],.014,.006);
  }
  repeat('Switching module pins',m.copper,new THREE.BoxGeometry(.004,.012,.006),contacts);
  // The covered side carries DC distribution and a low-voltage connector.
  box(m.steel,[.133,.67,-1.27],[.168,.02,.33],.007);
  box(m.black,[.136,.682,-1.273],[.114,.004,.17],.002);
  for (let i=0;i<6;i++) box(m.alloy,[.086+i*.02,.679,-1.151],[.009,.013,.053],.003);
  for (let i=-4;i<=4;i++) box(m.tin,[.136,.685,-1.274+i*.016],[.093,.003,.006]);
  box(m.black,[.188,.625,-1.083],[.061,.037,.023],.004);
  for (let i=0;i<8;i++) post(m.copper,[.164+i*.007,.625,-1.069],.0016,.006,'z',8);
  bolts(fasteners);
  // Two separate DC leads with stepped strain relief and jacket clamps.
  for (const s of [-1,1]) {
    const x=.093+s*.032;
    hose(m.insulation,.012,[[s*.103,.216,-.883],[s*.103,.216,-.938],[s*.083,.217,-.996],
      [s*.079,.235,-1.041],[s*.077,.312,-1.054],[x,.512,-1.049],[x,.599,-1.048],[x,.621,-1.089]]);
    post(m.black,[s*.103,.216,-.913],.02,.029,'z');
    post(m.steel,[s*.103,.216,-.927],.017,.006,'z');
    post(m.insulation,[x,.621,-1.085],.024,.028,'z',8);
    post(m.black,[x,.621,-1.062],.017,.02,'z',10);
    for (let i=0;i<4;i++) post(m.rubber,[x,.621,-1.056-i*.004],.019,.002,'z');
  }
}

function charging(group:THREE.Group,m:Finishes) {
  const {box,post,hose}=hardware(group,m);
  // The bumper flap is part of the tail. Removing the tail reveals the socket.
  const x=-.49, y=.355;
  box(m.steel,[x,y,2.171],[.104,.086,.064],.009);
  box(m.rubber,[x,y,2.201],[.148,.096,.015],.007);
  box(m.alloy,[x,y,2.211],[.135,.089,.012],.005);
  box(m.black,[x,y,2.218],[.11,.08,.009],.004);
  box(m.rubber,[x,y+.003,2.223],[.074,.064,.007],.003);
  for (const side of [-1,1]) {
    for (const top of [-1,1]) post(m.steel,[x+.059*side,y+.033*top,2.219],.0045,.005,'z',6);
    const dx=.016*side;
    post(m.steel,[x+dx,y+.015,2.226],.013,.004,'z',20);
    post(m.black,[x+dx,y+.015,2.227],.0104,.003,'z',20);
    post(m.tin,[x+dx,y+.015,2.228],.005,.002,'z');
    post(m.alloy,[x+dx,y-.007,2.227],.004,.003,'z');
    post(m.black,[x+dx,y-.007,2.228],.0028,.002,'z');
    // The rear harness runs through the protected tunnel below the rear axle.
    const u=.032*side;
    hose(m.insulation,.0115,[[u,.202,.855],[u,.202,1.714],[u,.202,1.78],[u-.018,.208,1.88],
      [u-.134,.221,1.93+u],[x+.119+u,.22,1.978+u],[x+dx,.219,2.067],
      [x+dx,.224,2.12],[x+dx,.252,2.165],[x+dx,.32,2.17]]);
    for (const z of [.902,1.08,1.41,1.714]) {
      post(m.black,[u,.202,z],.015,.034,'z');
      post(m.tin,[u,.202,z],.016,.008,'z');
    }
    post(m.black,[x+dx,.296,2.17],.015,.041);
  }
  post(m.tin,[x,y-.017,2.227],.008,.003,'z');
  post(m.black,[x,y-.017,2.228],.006,.002,'z');
  post(m.tin,[x,y-.017,2.229],.003,.002,'z');
  for (const z of [1.08,1.41,1.714]) box(m.steel,[0,.185,z],[.104,.006,.014]);
}

function thermal(group:THREE.Group,m:Finishes) {
  const {add,box,post,hose,repeat}=hardware(group,m);
  // Grille-side, parallel-flow core. Fins sit behind the two fan shrouds.
  box(m.black,[0,.366,-1.965],[.882,.303,.029],.01);
  const fins:XYZ[]=Array.from({length:105},(_,i)=>[(i-52)*.0082,.366,-1.974]);
  repeat('Aluminium fins',m.steel,new THREE.BoxGeometry(.003,.283,.044),fins);
  const rows:XYZ[]=Array.from({length:16},(_,i)=>[0,.231+i*.018,-1.974]);
  repeat('Coolant channels',m.tin,new THREE.BoxGeometry(.867,.004,.049),rows);
  for (const s of [-1,1]) {
    box(m.steel,[0,.366+s*.154,-1.948],[.902,.012,.095],.004);
    box(m.black,[s*.451,.366,-1.952],[.033,.3,.081],.011);
    for (let i=0;i<7;i++) box(m.steel,[s*.451,.232+.042*i,-1.952],[.04,.007,.087]);
    const x=s*.222;
    // Seven swept blades. The fan axis points fore/aft in car coordinates.
    const wing=new THREE.Shape();
    wing.moveTo(-.017,.035);
    wing.bezierCurveTo(-.066,.065,-.061,.105,-.057,.12);
    wing.quadraticCurveTo(-.029,.138,.009,.136);
    wing.bezierCurveTo(-.008,.09,-.01,.073,.018,.034);
    wing.lineTo(-.017,.035);
    const blade=new THREE.ExtrudeGeometry(wing,{depth:.005,bevelEnabled:false,curveSegments:5});
    blade.rotateY(.27);
    const blades=new THREE.InstancedMesh(blade,m.steel,7);
    const matrix=new THREE.Matrix4();
    for (let i=0;i<7;i++) blades.setMatrixAt(i,matrix.makeRotationZ(i*2*Math.PI/7).setPosition(x,.366,-1.909));
    blades.computeBoundingSphere(); blades.computeBoundingBox(); group.add(blades);
    const shroud=new THREE.CylinderGeometry(.147,.147,.082,48,1,true);
    shroud.rotateX(Math.PI/2);
    add(m.black,shroud,[x,.366,-1.905]);
    add(m.steel,new THREE.TorusGeometry(.147,.005,6,48),[x,.366,-1.862]);
    post(m.black,[x,.366,-1.898],.045,.076,'z',28);
    post(m.tin,[x,.366,-1.855],.031,.011,'z',24);
    post(m.steel,[x,.366,-1.845],.013,.011,'z',6);
    for (let i=0;i<4;i++) {
      const angle=Math.PI*(.25+i*.5), dx=Math.cos(angle),dy=Math.sin(angle);
      box(m.black,[x+dx*.092,.366+dy*.092,-1.865],[.125,.012,.012]).rotation.z=angle;
    }
    const u=s*.346;
    hose(m.hose,.012,[[s*.448,.285,-1.942],[s*.439,.258,-1.857],[u,.207,-1.748],
      [u,.179,-1.596],[u,.179,-1.066],[u,.212,-.951],[u,.218,-.89]]);
    post(m.black,[u,.218,-.912],.021,.043,'z');
    post(m.tin,[u,.218,-.935],.018,.006,'z');
    for (const z of [-1.54,-1.25,-1.064]) post(m.black,[u,.179,z],.015,.012,'z');
  }
  // Pump and manifold nest in the space between the two motor housings.
  box(m.alloy,[0,.36,-1.821],[.148,.171,.056],.013);
  post(m.black,[0,.357,-1.776],.063,.064,'z',26);
  post(m.steel,[0,.357,-1.737],.052,.016,'z',24);
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    post(m.alloy,[.04*Math.cos(a),.357+.04*Math.sin(a),-1.726],.005,.007,'z',6);
  }
  for (const s of [-1,1]) {
    const x=s*.043;
    hose(m.rubber,.015,[[x,.426,-1.814],[2*x,.464,-1.815],[s*.377,.464,-1.828],[s*.448,.445,-1.924]]);
    post(m.tin,[s*.169,.464,-1.818],.018,.014,'x');
  }
}

export function buildBattery(k:CabKit) {
  if (k.ride) return;
  const m=finishes(k);
  tray(k.part('battery'),m);
  modules(k.part('cells'),m);
  charging(k.part('charger'),m);
  inverter(k.part('power'),m);
  thermal(k.part('cooling'),m);
}
