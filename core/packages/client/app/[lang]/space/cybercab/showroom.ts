import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Cybercab } from './assembly';
import { buildChassis } from './chassis';
import { buildWheels } from './wheels';
import { buildDrive } from './drive';
import { buildBattery } from './battery';
import { sections, type Inspection, type Section } from './explorer';
import { axles, type XYZ, type PartId } from './kit';

const offsets:Record<PartId,XYZ>={
  shell:[0,.83,0], roof:[0,2.03,0], glass:[0,1.43,-.37],
  leftDoor:[-1.45,.6,0], rightDoor:[1.45,.6,0],
  front:[0,.54,-1.48], tail:[0,.48,1.35], lights:[0,1.38,0],
  cockpit:[0,.56,-.82], display:[.54,.35,-.94], trim:[0,.1,.58],
  leftSeat:[-.42,.62,.37], rightSeat:[.42,.62,.37],
  chassis:[0,-.13,0], suspension:[0,-.23,0],
  brakes:[.12,0,0], rims:[.5,0,0], tires:[.93,0,0], covers:[1.27,0,0],
  battery:[0,-1.14,0], cells:[0,-.64,0], cooling:[0,-.38,0],
  charger:[-.46,-.4,.51], power:[-.1,.29,-.37], motor:[-.38,0,-.64],
  rotor:[-.8,0,-.64], gears:[.3,0,-.64], shafts:[0,-.28,-.34],
};
const details:Partial<Record<Section,Partial<Record<PartId,XYZ>>>>={
  drive:{motor:[-.13,0,0],rotor:[-.55,0,0],gears:[.09,0,0],shafts:[0,-.39,.05],power:[0,.32,.04]},
  pack:{battery:[0,-.55,0],cells:[0,.22,0],cooling:[0,-.15,0],power:[0,.42,0],charger:[0,.35,.15]},
  frame:{chassis:[0,.39,0],suspension:[0,-.04,0],shafts:[0,-.31,0]},
};
const views:Record<Section,XYZ>={
  car:[1.07,.32,-1], cabin:[.14,.63,-1], frontWheel:[.69,.28,-1],
  rearWheel:[.69,.28,-1], drive:[.31,.44,-1], pack:[.6,.89,-1], frame:[.85,.84,-1],
};
const closeup:Partial<Record<PartId,XYZ>>={
  motor:[-.8,.36,-1], rotor:[-.7,.32,-1], gears:[1,.38,-.61],
  brakes:[1,.28,-.56], tires:[1,.28,-.79], rims:[1,.31,-.59], covers:[1,.22,-.32],
  display:[.34,.16,1], cockpit:[.24,.34,1], trim:[.38,1.33,-1], leftDoor:[-1,.34,.4],
  tail:[.75,.35,1], cells:[.45,1,-.9], charger:[-.81,.47,1],
};

// Large luminous panels produce continuous reflections in the paint, glass
// and exposed axles. The reflection atlas never requests a remote HDR file.
function studio(renderer:THREE.WebGLRenderer) {
  const room=new THREE.Scene();
  room.background=new THREE.Color(.046,.055,.072);
  const plane=new THREE.PlaneGeometry();
  const panel=(w:number,h:number,x:number,y:number,z:number,energy:number)=>{
    const lamp=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({color:new THREE.Color(energy,energy,energy)}));
    lamp.scale.set(w,h,1);
    lamp.position.set(x,y,z);
    lamp.lookAt(0,0,0);
    room.add(lamp);
  };
  panel(6,10,-1.5,5,0,3.6);
  panel(1.8,9,5,2.5,0,5.1);
  panel(10,1,5,2,0,2.4);
  panel(8,1.55,-5,1.2,0,4.3);
  panel(8,.92,0,1.7,-5,3.7);
  panel(8,2.5,0,2,5,1.9);
  panel(17,17,0,-3,0,.26);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const map=pmrem.fromScene(room,.032,.1,30);
  pmrem.dispose();
  plane.dispose();
  for (const item of room.children) (item as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>).material.dispose();
  return map;
}

// Soft contact under the floor pan and four tire patches complements the key.
function contactShadow() {
  const sheet=document.createElement('canvas');
  sheet.width=384;
  sheet.height=768;
  const c=sheet.getContext('2d')!;
  c.translate(192,384);
  c.scale(96,96);
  function shade(x:number,z:number,w:number,h:number,strength:number) {
    c.save();
    c.translate(x,z);
    c.scale(w,h);
    const gradient=c.createRadialGradient(0,0,.08,0,0,1);
    gradient.addColorStop(0,'rgba(0,0,0,'+strength+')');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=gradient;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  shade(0,0,1.58,3.12,.36);
  shade(0,0,1.05,2.54,.31);
  for (const {x,z} of axles) for (const side of [-1,1]) shade(side*x,z,.3,.4,.78);
  const map=new THREE.CanvasTexture(sheet);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4,8),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  return shadow;
}

export function showroom(canvas:HTMLCanvasElement,pick:(id:PartId)=>void) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene();
  const env=studio(renderer);
  scene.environment=env.texture;
  scene.environmentIntensity=.87;
  const sun=new THREE.DirectionalLight(0xfff5e9,1.92);
  sun.position.set(3,8,-3.9);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.bias=-.00022;
  sun.shadow.normalBias=.002;
  sun.shadow.radius=4;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:.144,depthWrite:false}));
  ground.rotation.x=-Math.PI/2;
  ground.receiveShadow=true;
  const contact=contactShadow();
  scene.add(contact);
  const cab=new Cybercab(false);
  buildChassis(cab);
  buildWheels(cab);
  buildBattery(cab);
  const field=buildDrive(cab);
  cab.finish();
  scene.add(cab.root,sun,ground,new THREE.HemisphereLight(0xfffaff,0xa3a3ae,.5));

  const camera=new THREE.PerspectiveCamera(28,1,.006,80);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=true;
  controls.zoomToCursor=true;
  controls.minDistance=.06;
  controls.maxDistance=35;
  controls.target.set(0,.65,0);
  camera.position.set(5,2.6,-6);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const corners:{node:THREE.Object3D; x:number; id:PartId; code:string}[]=[];
  for (const [id,group] of cab.groups) for (const node of group.children) {
    if (node.userData.wheelCorner) corners.push({node,id,x:node.position.x,code:node.userData.wheelCorner});
  }
  let state:Inspection;
  let spread=0, opened=0, wheel=0, floor=0, targetFloor=0;
  let frame=0,last=0,disposed=false;
  const target=new THREE.Vector3(),destination=new THREE.Vector3();
  let framing=false;
  function pose(amount:number,door:number) {
    const {section,selected}=state;
    if (selected) amount=0;
    for (const [id,part] of cab.groups) {
      // Each corner separates along its own outward axis. Offsetting the
      // four-wheel parent too would double one side and cancel the other.
      if (part.children[0]?.userData.wheelCorner) continue;
      if (part.visible) part.position.set(...(details[section]?.[id]??offsets[id])).multiplyScalar(amount);
    }
    for (const {x,node,id} of corners) {
      node.position.x=x+Math.sign(x)*amount*offsets[id][0];
    }
    cab.pose(wheel,0,door);
  }

  // Fit only the visible meshes. Including the three hidden wheels in a wheel
  // close-up or using the whole bounding sphere wastes most of a narrow screen.
  function fit(reset:boolean) {
    if (!state || !canvas.clientWidth) return;
    const {section,selected}=state;
    pose(state.spread,Number(state.open));
    cab.root.updateMatrixWorld(true);
    const box=new THREE.Box3(), boxes:THREE.Box3[]=[];
    cab.root.traverseVisible(object=>{
      if (!(object instanceof THREE.Mesh)) return;
      const source=object instanceof THREE.InstancedMesh?object:object.geometry;
      if (!source.boundingBox) source.computeBoundingBox();
      const bounds:THREE.Box3=source.boundingBox.clone().applyMatrix4(object.matrixWorld);
      boxes.push(bounds);
      box.union(bounds);
    });
    if (box.isEmpty()) return;
    box.getCenter(target);
    targetFloor=box.min.y-.003;
    const dir=reset?new THREE.Vector3(...((selected && closeup[selected])||views[section]))
      :camera.position.clone().sub(controls.target);
    dir.normalize();
    const right=new THREE.Vector3().crossVectors(camera.up,dir).normalize();
    const up=new THREE.Vector3().crossVectors(dir,right);
    const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
    let distance=.2;
    const delta=new THREE.Vector3();
    for (const {min,max} of boxes) for (let i=0;i<8;i++) {
      delta.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).sub(target);
      const width=Math.abs(delta.dot(right))/camera.aspect;
      const height=Math.abs(delta.dot(up));
      distance=Math.max(distance,Math.max(width,height)*1.12/tan+delta.dot(dir));
    }
    destination.copy(dir).multiplyScalar(distance).add(target);
    controls.maxDistance=Math.max(20,distance*2);
    framing=true;
    request();
  }

  function request() {
    if (!frame && !disposed && state) frame=requestAnimationFrame(render);
  }
  function render(now:number) {
    frame=0;
    const dt=last?THREE.MathUtils.clamp((now-last)/1000,0,.05):1/60;
    last=now;
    const f=reduced.matches?1:1-Math.exp(-11*dt);
    const smooth=(a:number,b:number)=>Math.abs(b-a)<.0008?b:THREE.MathUtils.lerp(a,b,f);
    if (state.running) {
      const speed=state.section==='drive'?state.wheelRpm*(2*Math.PI/60)/10:1.35;
      wheel-=dt*speed;
    }
    spread=smooth(spread,state.spread);
    opened=smooth(opened,Number(state.open));
    floor=smooth(floor,targetFloor);
    ground.position.y=floor;
    contact.visible=state.section==='car' && !state.selected && !state.removed.size && spread<.3;
    contact.material.opacity=Math.max(0,1-spread/.3);
    contact.position.y=floor+.001;
    if (framing) {
      camera.position.lerp(destination,f);
      controls.target.lerp(target,f);
      if (camera.position.distanceToSquared(destination)+controls.target.distanceToSquared(target)<.000004) {
        camera.position.copy(destination);
        controls.target.copy(target);
        framing=false;
      }
      controls.update();
    }
    pose(spread,opened);
    field?.(wheel,state.running,state.regenerating);
    renderer.render(scene,camera);
    if (framing || state.running || spread!==state.spread || floor!==targetFloor || opened!==Number(state.open)) request();
    else last=0;
  }
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=canvas;
    if (!w || !h) return;
    const ratio=renderer.getPixelRatio();
    if (canvas.width===Math.floor(w*ratio) && canvas.height===Math.floor(h*ratio) && camera.aspect===w/h) return;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    if (!state) return;
    fit(framing);
    // Resizing the drawing buffer clears it. ResizeObserver runs after RAF,
    // so draw the new size before the browser composites this same frame.
    cancelAnimationFrame(frame);
    render(performance.now());
  };
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  controls.addEventListener('change',request);
  controls.addEventListener('start',()=>{framing=false;});
  const events=new AbortController(),signal=events.signal;
  const ray=new THREE.Raycaster();
  let start:PointerEvent|undefined;
  canvas.addEventListener('pointerdown',e=>{start=e.isPrimary && e.button===0?e:undefined;},{signal});
  canvas.addEventListener('pointercancel',()=>{start=undefined;},{signal});
  canvas.addEventListener('pointerup',e=>{
    if (!start || start.pointerId!==e.pointerId || Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>5) return;
    start=undefined;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height),camera);
    const meshes:THREE.Object3D[]=[];
    cab.root.traverseVisible(o=>{if (o instanceof THREE.Mesh) meshes.push(o);});
    let hit:THREE.Object3D|null=ray.intersectObjects(meshes,false)[0]?.object;
    while (hit && !hit.userData.partId) hit=hit.parent;
    if (hit) pick(hit.userData.partId);
  },{signal});
  return {
    update(next:Inspection) {
      const previous=state;
      state=next;
      const list:readonly PartId[]=sections[state.section];
      for (const [id,group] of cab.groups) {
        group.visible=state.selected?state.selected===id:list.includes(id) && !state.removed.has(id);
      }
      const corner=state.section==='rearWheel'?'rearRight':state.section==='frontWheel'||state.selected?'frontRight':null;
      for (const {node,code} of corners) node.visible=!corner || corner===code;
      const reset=!previous || state.section!==previous.section || state.selected!==previous.selected;
      if (reset || state.open!==previous.open || state.spread!==previous.spread || state.removed!==previous.removed) {
        fit(reset);
        if (reset) {
          // Two parts may be metres apart or face in opposite directions.
          // Frame the new subject immediately, then ease into the close-up.
          camera.position.copy(destination);
          if (previous && !reduced.matches) camera.position.lerp(target,-.14);
          controls.target.copy(target);
          controls.update();
          spread=state.spread;
          floor=targetFloor;
        }
      }
      request();
    },
    reset(){wheel=0;fit(true);},
    dispose() {
      disposed=true;
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
      controls.dispose();
      cab.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      contact.material.map?.dispose();
      contact.material.dispose();
      contact.geometry.dispose();
      sun.shadow.dispose();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
