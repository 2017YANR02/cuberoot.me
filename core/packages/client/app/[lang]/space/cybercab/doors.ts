import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CabKit, XYZ } from './kit';
import { belt, doorFront, doorRear, doorStations, doorTop, sideX, sill } from './shell-profile';
import { bead, skin as patch } from './shell-surface';

// The rider guide places the push pad at the base of the quarter trim and
// the lift lever inside the door. Hinge inclinations and trim sections are
// visual estimates. All moving components share a single inclined spindle.
const first = doorFront+.003;
const last = doorRear-.003;
const bottom = sill+.003;
const waist = (z:number) => belt(z)-.003;
const { lerp, smoothstep } = THREE.MathUtils;

function trimMaterials(ride:boolean) {
  const finish=(color:number,roughness:number,metalness=0) =>
    new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:ride?.16:.045});
  const amber=finish(0xffdbac,.31);
  amber.emissive.setHex(0xffc688);
  amber.emissiveIntensity=.72;
  const marker=finish(0x820907,.32);
  marker.emissive.setHex(0xbf1207);
  marker.emissiveIntensity=.43;
  return {
    charcoal:finish(0x262930,.74), pearl:finish(0xdfded4,.61),
    thread:finish(0xaaa798,.81), felt:finish(0x484a4e,.93),
    satin:finish(0xb9aca1,.32,.74), ebony:finish(0x090d13,.19,.36),
    amber, marker,
  };
}

function buildSide(k:CabKit, s:-1|1, m:ReturnType<typeof trimMaterials>) {
  const parent=k.part(s===1?'rightDoor':'leftDoor');
  const joint=new THREE.Group();
  joint.name='Butterfly hinge';
  joint.position.set(s*.77,.845,-.918);
  const axis=new THREE.Vector3(-.79,s*.521,s*.322).normalize();
  k.motion(joint,'door',THREE.MathUtils.degToRad(68),[axis.x,axis.y,axis.z]);
  parent.add(joint);
  const leaf=new THREE.Group();
  leaf.position.copy(joint.position).negate();
  joint.add(leaf);

  const add=(material:THREE.Material,geometry:THREE.BufferGeometry,group=leaf) => {
    const mesh=new THREE.Mesh(geometry,material);
    group.add(mesh);
    return mesh;
  };
  const inward:XYZ=[-s,0,0];
  const section=(material:THREE.Material,rows:XYZ[][],outward:XYZ=[s,0,0]) =>
    patch(leaf,material,rows,outward);
  const block=(material:THREE.Material,p:XYZ,d:XYZ,r:number,group=leaf) => {
    const mesh=add(material,new RoundedBoxGeometry(...d,1,r),group);
    mesh.position.set(...p);
    return mesh;
  };
  const pipe=(material:THREE.Material,points:XYZ[],radius:number) =>
    bead(leaf,material,points,radius,k.ride?4:7);
  const xDisc=(material:THREE.Material,x:number,y:number,z:number,r:number,h:number,n=24) => {
    const mesh=add(material,new THREE.CylinderGeometry(r,r,h,n).rotateZ(Math.PI/2));
    mesh.position.set(s*x,y,z);
    return mesh;
  };
  const stations=doorStations.map(z=>THREE.MathUtils.clamp(z,first,last));
  const skin=(z:number,y:number,depth=0):XYZ => [s*(sideX(z,y)-depth),y,z];
  const panel=(z:number,t:number):XYZ => {
    const y=lerp(bottom,waist(z),t);
    const lip=Math.min(z-first,last-z,y-bottom,waist(z)-y);
    return skin(z,y,.0027*(1-smoothstep(lip,0,.006)));
  };
  // The lower trailing edge initially sweeps aft as it lifts. Taper the
  // return so the inner bolster and latch clear the rear post on that arc.
  const lining=(z:number,t:number,depth=0):XYZ => {
    const x=.756+.013*(1-smoothstep(z,-.64,-.31))-.018*smoothstep(t,.8,1)
      -.007*Math.sin(t*Math.PI)+.011*smoothstep(z,.48,.73);
    const inset=.039*smoothstep(z,.5,last)*(1-smoothstep(t,.53,.99));
    return [s*(x-depth),lerp(bottom,waist(z),t),z-inset];
  };
  const samples=[0,.012,.065,.22,.42,.57,.68,.78,.88,.953,.989,1];
  if (!k.ride) {
    const edges=[first,first+.006,...stations.slice(1,-1),last-.006,last];
    section(k.paint,edges.map(z=>samples.map(t=>panel(z,t))));
    section(k.black,edges.map(z=>[lining(z,0),panel(z,0)]),[0,-1,0]);
    for (const z of [first,last]) {
      section(k.paint,[samples.map(t=>panel(z,t)),samples.map(t=>lining(z,t))],[0,0,z===first?-1:1]);
      pipe(k.rubber,samples.map(t=>{
        const [x,y,u]=lining(z,t);
        return [x+s*.014,y,u+(z===first?-.001:.004*(1-t)-.0005)];
      }),.003);
    }
  }
  section(k.rubber,stations.map(z=>[panel(z,1),lining(z,1)]),[0,1,0]);
  // Share every longitudinal sample with the belt seal. A coarser trim
  // polyline leaves hairline views through the door at grazing angles.
  for (const [mat,levels] of [
    [m.charcoal,[0,.05,.21,.42,.59]],
    [m.pearl,[.59,.66,.76,.843]],
    [m.charcoal,[.843,.905,.967,1]],
  ] as const) section(mat,stations.map(z=>levels.map(t=>lining(z,t))),inward);
  pipe(m.satin,stations.map(z=>lining(z,.843,.001)),.0032);
  pipe(m.amber,stations.map(z=>lining(z,.831,.001)),.00155);
  pipe(k.rubber,stations.map(z=>lining(z,.592,.001)),.0027);

  // Curved tempered glass with a continuous dark ceramic perimeter. Fit
  // the triangular nose with a solid fillet before the two seals diverge.
  const wedge=stations.find(z=>doorTop(z)-belt(z)>.045) ?? last;
  const rear=last-.085;
  const frame=stations.filter(z=>z<rear);
  frame.push(rear);
  const glassEdge=(z:number,upper:boolean) => upper?doorTop(z)-.021:belt(z)+.018;
  const lip=(z:number,top:boolean) => skin(z,glassEdge(z,top),.005);
  const glazing=frame.filter(z=>z>=wedge);
  const edge=(z:number,top:boolean)=>skin(z,top?doorTop(z)-.002:waist(z),.002);
  const corner=frame.filter(z=>z<=wedge);
  section(m.ebony,corner.map(z=>[edge(z,false),edge(z,true)]));
  section(m.charcoal,corner.map(z=>[skin(z,waist(z),.013),skin(z,doorTop(z)-.002,.013)]),inward);
  section(m.charcoal,[[edge(wedge,false),edge(wedge,true)],
    [skin(wedge,waist(wedge),.013),skin(wedge,doorTop(wedge)-.002,.013)]],[0,0,1]);
  for (const top of [false,true]) {
    section(m.ebony,glazing.map(z=>[edge(z,top),lip(z,top)]));
    section(k.rubber,glazing.map(z=>[lip(z,top),skin(z,glassEdge(z,top),.013)]),[0,top?-1:1,0]);
    section(m.charcoal,glazing.map(z=>[
      skin(z,top?doorTop(z)-.002:waist(z),.013),skin(z,glassEdge(z,top),.013),
    ]),inward);
  }
  section(k.glass,glazing.map(z=>[0,.33,.66,1].map(t=>
    skin(z,lerp(glassEdge(z,false),glassEdge(z,true),t),.007))));
  const quarter=[rear,rear+.031,last];
  const windowStrip=(z:number,depth:number) => [0,.25,.5,.75,1].map(t=>
    skin(z,lerp(waist(z),doorTop(z)-.002,t),depth));
  section(m.ebony,quarter.map(z=>windowStrip(z,.002)));
  section(m.charcoal,quarter.map(z=>windowStrip(z,.018)),inward);
  for (const z of [rear,last]) section(k.rubber,[windowStrip(z,.002),windowStrip(z,.018)],[0,0,z===rear?-1:1]);
  section(k.rubber,stations.map(z=>[edge(z,true),skin(z,doorTop(z)-.002,.015)]),[0,1,0]);
  pipe(k.rubber,stations.map(z=>skin(z,doorTop(z)-.004,.007)),.005);
  pipe(k.rubber,stations.map(z=>skin(z,waist(z)-.0005,.017)),.0036);
  pipe(m.charcoal,samples.slice(0,9).map(t=>lining(last,t,.003)),.003);
  if (!k.ride) {
    const z=last-.044,y=belt(z)+.025;
    for (const [mat,delta,height,length] of [
      [k.rubber,0,.028,.067],[k.alloy,.002,.024,.063],[m.ebony,.003,.021,.059],
    ] as const) block(mat,skin(z,y,-delta),[.004,height,length],.002).rotation.z=s*.43;
    block(m.amber,skin(z,y,-.006),[.001,.002,.021],.00045).rotation.z=s*.43;
  }

  // Sewn arm pad, free space under its pull bridge and the pivoting
  // mechanical release just forward of it. The window controls are on the dash.
  block(m.charcoal,[s*.71,.598,.044],[.103,.061,.696],.024);
  block(m.pearl,[s*.707,.629,.044],[.109,.034,.693],.016);
  block(m.charcoal,[s*.696,.571,.287],[.096,.074,.199],.027);
  block(m.charcoal,[s*.705,.559,-.256],[.085,.097,.09],.024).rotation.x=-.34;
  block(m.felt,[s*.749,.531,-.027],[.017,.102,.384],.008);
  block(k.rubber,[s*.699,.644,-.227],[.065,.009,.136],.004);
  block(m.ebony,[s*.698,.65,-.227],[.054,.008,.117],.004);
  block(m.satin,[s*.699,.656,-.218],[.043,.011,.082],.005).rotation.x=-.077;
  block(k.black,[s*.699,.662,-.186],[.028,.002,.009],.001);
  if (!k.ride) {
    for (let i=0;i<4;i++) {
      block(k.rubber,[s*.699,.658,-.247+i*.005],[.031,.0015,.0018],.0006);
    }
  }
  pipe(m.thread,Array.from({length:13},(_,i)=>[s*.653,.628,-.277+i*.0535]),.00145);
  // Radial perforations are one indexed mesh per grille, even when the
  // inspector separates the two doors. Keep the denser pattern for close-ups.
  const y=.487,z=-.472;
  xDisc(m.satin,.749,y,z,.092,.012,48);
  xDisc(m.charcoal,.742,y,z,.089,.004,48);
  xDisc(m.felt,.7395,y,z,.085,.002,48);
  const rings=k.ride?6:11;
  const positions:number[]=[], indices:number[]=[];
  for (let r=0;r<=rings;r++) {
    const count=Math.max(1,6*r), radius=.081*r/rings;
    for (let i=0;i<count;i++) {
      const a=(i+.42*r)*2*Math.PI/count;
      const h=y+radius*Math.sin(a), u=z+radius*Math.cos(a);
      const start=positions.length/3, size=(.022-.007*r/rings)/rings;
      for (let j=0;j<6;j++) {
        const phi=s*j*Math.PI/3;
        positions.push(s*.7381,h+size*Math.sin(phi),u+size*Math.cos(phi));
      }
      for (let j=1;j<5;j++) indices.push(start,start+j,start+j+1);
    }
  }
  const grille=new THREE.BufferGeometry();
  grille.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  grille.setIndex(indices);
  grille.computeVertexNormals();
  add(k.black,grille);
  if (k.ride) return;

  // Spindle and door-side bearing turn coaxially with the fixed socket.
  const pin=(material:THREE.Material,offset:number,radius:number,length:number,fixed=false) => {
    const mesh=add(material,new THREE.CylinderGeometry(radius,radius,length,20),fixed?k.part('shell'):leaf);
    mesh.position.copy(joint.position).addScaledVector(axis,s*offset);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
  };
  pin(k.black,.028,.03,.041,true);
  pin(k.alloy,.003,.011,.105,true);
  pin(k.black,-.017,.026,.041);
  pin(k.alloy,-.038,.022,.005);
  pin(k.rubber,-.042,.013,.004);
  block(m.charcoal,[s*.79,.811,first+.033],[.042,.082,.071],.009);
  // Align the latch throat and the red rear-facing marker to the local
  // tangent of the folded return, not the outside face of the door.
  const mount=(x:number,y:number) => {
    const zAt=(u:number,v:number) => {
      const t=(v-bottom)/(waist(last)-bottom);
      const [a,,z]=lining(last,t), [b]=panel(last,t);
      return lerp(z,last,(s*u-a)/(b-a));
    };
    const right=new THREE.Vector3(.002,0,s*(zAt(x+.001,y)-zAt(x-.001,y))).normalize();
    const up=new THREE.Vector3(0,.002,zAt(x,y+.001)-zAt(x,y-.001));
    const normal=new THREE.Vector3().crossVectors(right,up).normalize();
    up.crossVectors(normal,right);
    const plate=new THREE.Group();
    plate.position.set(s*x,y,zAt(x,y));
    plate.setRotationFromMatrix(new THREE.Matrix4().makeBasis(right,up,normal));
    leaf.add(plate);
    return plate;
  };
  const latch=mount(.8,.664);
  block(k.rubber,[0,0,0],[.062,.077,.006],.003,latch);
  block(k.alloy,[0,0,.003],[.052,.061,.002],.001,latch);
  block(k.black,[s*.004,0,.0045],[.043,.024,.002],.001,latch);
  for (const dy of [-.023,.023]) {
    const screw=add(k.black,new THREE.CylinderGeometry(.0036,.0036,.002,6).rotateX(Math.PI/2),latch);
    screw.position.set(0,dy,.004);
  }
  const reflector=mount(.799,.421);
  block(k.rubber,[0,0,0],[.05,.024,.004],.002,reflector);
  block(m.marker,[0,0,.003],[.045,.018,.003],.0015,reflector);
}

export function buildDoors(k:CabKit) {
  const palette=trimMaterials(k.ride);
  buildSide(k,-1,palette);
  buildSide(k,1,palette);
}
