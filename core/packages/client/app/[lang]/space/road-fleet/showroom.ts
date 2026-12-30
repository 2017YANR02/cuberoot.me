import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {spaceHidden,watchSpaceWindow} from '../space-window';
import {studio,contactShadow} from '../space-vehicle-studio';
import {idlePose,releaseVehicleBuffers,roadFactory} from './assembly';
import {initial,inspection,piece,type InspectState,type Corner} from './inspection';
import {advanceWheels,steeringCurvature,wheelSteering} from './wheel-roll';
import {benchPower} from './drive';
import {wheelRoll,specs,type FleetModel,type PartId} from './kit';

const {damp,lerp}=THREE.MathUtils;

export async function showroom(canvas:HTMLCanvasElement,model:FleetModel,
  pick:(id:PartId,corner:Corner|null)=>void,signal:AbortSignal) {
  const build=await roadFactory(model,false);
  signal.throwIfAborted();
  // The caller aborts on both unmount and setup failure, even before a
  // controller is returned. Register cleanup as each resource is acquired.
  const cleanup:(()=>void)[]=[];
  let raf=0,stopped=false;
  function dispose() {
    if (stopped) return;
    stopped=true;
    cancelAnimationFrame(raf);
    for (const release of cleanup.reverse()) release();
  }
  signal.addEventListener('abort',dispose,{once:true});
  const car=build();
  cleanup.push(()=>car.dispose());
  const book=inspection(model),tractor=model==='tractor',spec=specs[model];
  const pose=idlePose(model);
  pose.wheels=wheelRoll();
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(33,1,.008,120);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true, powerPreference:'high-performance'});
  cleanup.unshift(()=>{
    renderer.dispose();
    if (!canvas.isConnected) renderer.forceContextLoss();
  });
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=tractor?.95:1.06;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  let environment=studio(renderer);
  cleanup.push(()=>environment.dispose());
  scene.environment=environment.texture;
  scene.environmentIntensity=tractor?.84:.98;
  const sun=new THREE.DirectionalLight(0xfff8ee,2.72);
  cleanup.push(()=>sun.shadow.dispose());
  sun.position.set(-4,8,-5);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:21});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.006;
  sun.shadow.bias=-.00018;
  const patch=contactShadow(spec.axles);
  cleanup.push(()=>{patch.geometry.dispose();patch.material.map?.dispose();patch.material.dispose();});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(18,18),new THREE.ShadowMaterial({opacity:.19,depthWrite:false}));
  cleanup.push(()=>{ground.geometry.dispose();ground.material.dispose();});
  ground.position.y=-.012;
  ground.rotation.x=-Math.PI/2;
  ground.receiveShadow=true;
  scene.add(car.root,patch,ground,sun,new THREE.HemisphereLight(0xfffaff,0xa3a3ae,.58));
  car.root.traverse(node=>{
    if (node instanceof THREE.Mesh&&!node.material.transparent) node.castShadow=node.receiveShadow=true;
  });
  const controls=new OrbitControls(camera,canvas);
  cleanup.push(()=>controls.dispose());
  controls.enableDamping=true;
  controls.dampingFactor=.135;
  controls.minDistance=.08;
  controls.maxDistance=46;
  controls.zoomToCursor=true;
  const rest=new Map<THREE.Object3D,number>();
  for (const group of car.groups.values()) for (const child of group.children) {
    if (child.userData.corner) rest.set(child,child.position.x);
  }
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const aim=new THREE.Vector3(),destination=new THREE.Vector3();
  const startDirection=new THREE.Vector3(-.82,tractor?.32:.265,-1).normalize();
  let state=initial(),spread=0,last=0,fit=true,recenter=true,instant=true;
  let pressure=0,spin=0;
  let available=new Set(book.list(state).map(p=>p.id));
  let reposition=false,aiming=false,lost=false;
  function schedule() {
    if (!raf&&!stopped&&!lost&&!spaceHidden()) raf=requestAnimationFrame(loop);
  }
  function showParts() {
    const {selected,corner,removed,lights,unit}=state;
    for (const {id,offset} of book.items) {
      const group=car.groups.get(id)!;
      group.visible=selected?id===selected:available.has(id)&&!removed.has(id);
      if (!group.visible) continue;
      group.position.set(...offset).multiplyScalar(selected?0:spread);
      for (const node of group.children) {
        // Each stator, shaft and reduction stage remains in its own frame.
        // Hide the bridge shared between motors when inspecting a single drive.
        if (id==='motors'||id==='rotors'||id==='reduction') {
          node.visible=!unit||node.userData.unit===unit;
          continue;
        }
        const c=node.userData.corner as Corner|undefined;
        if (!c) continue;
        node.visible=selected?!corner||c===corner:!removed.has(piece(id,c));
        const x=rest.get(node)!;
        const layer=id.endsWith('Tires')?3:id.endsWith('Rims')?2:id==='hubs'?1:0;
        // Keep coaxial parts in order, with a slight fore/aft stagger that
        // exposes the hub even on a large agricultural rear wheel.
        const travel=(tractor?.81:.68)*layer+.21;
        node.position.x=x+(selected?0:Math.sign(x)*spread*travel);
      }
    }
    ground.visible=!selected&&state.section==='all'&&state.cut===null&&spread<.12;
    patch.visible=ground.visible&&!removed.size;
    patch.material.opacity=Math.max(0,1-spread/.12);
    ground.material.opacity=.19*patch.material.opacity;
    pose.lights=lights;
    car.pose(pose);
    car.root.updateMatrixWorld(true);
  }

  // Project each visible mesh box into the actual camera basis: the cockpit,
  // wheel side and engine sections all have very different aspect ratios.
  function frame() {
    const slice=state.cut===null?null:book.cuts[state.cut];
    // The displays and the wheel face the driver, away from the exterior camera.
    const part=state.selected;
    // A side view keeps the six rods separated throughout the crank stroke.
    const axis=recenter?(part==='pistons'?new THREE.Vector3(1,.13,-.12):
      part==='head'?new THREE.Vector3(1,.19,.07):
      part==='dash'||part==='console'||part==='wheel'?
        new THREE.Vector3(tractor&&part!=='wheel'?-.58:-.17,part==='dash'?.19:.61,1):
      slice&&!state.corner?new THREE.Vector3(...slice.view):
      state.corner?new THREE.Vector3(state.corner.endsWith('r')?1:-1,.13,-.3):
      // From the full vehicle, use the chassis view for both steering axles.
      state.section==='frame'||part==='shafts'||part==='axles'?new THREE.Vector3(-.6,.9,-.69):startDirection.clone()):
      aiming&&!reposition?destination.clone().sub(aim):camera.position.clone().sub(controls.target);
    if (recenter && state.unit) {
      if (state.unit[1]==='r') axis.x=-axis.x;
      if (state.unit[0]==='r') axis.z=-axis.z;
    } else if (!reposition && state.section==='all' && !state.selected) {
      axis.lerpVectors(startDirection, new THREE.Vector3(-.52,.54,-1).normalize(),spread);
    }
    axis.normalize();
    const right=new THREE.Vector3().crossVectors(camera.up,axis).normalize();
    const up=new THREE.Vector3().crossVectors(axis,right);
    const box=new THREE.Box3(),v=new THREE.Vector3(),bounds=new THREE.Box3();
    const tan=Math.tan(.5*THREE.MathUtils.degToRad(camera.fov));
    const inset=state.selected||slice?1.24:1.13;
    const width=tan*camera.aspect/1.10,height=tan/inset;
    let r=-Infinity,l=-Infinity,t=-Infinity,b=-Infinity;
    function include() {
      const x=v.dot(right),y=v.dot(up),z=v.dot(axis);
      bounds.expandByPoint(v);
      r=Math.max(r,z+x/width);l=Math.max(l,z-x/width);t=Math.max(t,z+y/height);b=Math.max(b,z-y/height);
    }
    // Include the centre and both steering stops when framing a wheel part.
    // A turn then stays in the original shot, even in a narrow window.
    const centre=new THREE.Vector3(),point=new THREE.Vector3(),vertical=new THREE.Vector3(0,1,0);
    car.root.traverseVisible(node=>{
      if (!(node instanceof THREE.Mesh)) return;
      const geometry=node instanceof THREE.InstancedMesh?node:node.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (!geometry.boundingBox||geometry.boundingBox.isEmpty()) return;
      box.copy(geometry.boundingBox);
      let wheel=part?node.parent:null;
      while (wheel&&!wheel.userData.corner) wheel=wheel.parent;
      const front=wheel?.userData.corner[0]==='f'?wheel:null;
      if (front) centre.setFromMatrixPosition(front.matrixWorld);
      const stops=front?[-spec.lock,0,spec.lock].map(steer=>
        wheelSteering(model,steer,Math.sign(centre.x))-front.rotation.y):null;
      for (let i=0;i<8;i++) {
        v.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).applyMatrix4(node.matrixWorld);
        include();
        if (!stops) continue;
        point.copy(v).sub(centre);
        for (const yaw of stops) {
          v.copy(point).applyAxisAngle(vertical,yaw).add(centre);
          include();
        }
      }
    });
    if (bounds.isEmpty()) return;
    bounds.getCenter(aim);
    aim.addScaledVector(right,(r-l)*.5*width-aim.dot(right));
    aim.addScaledVector(up,(t-b)*.5*height-aim.dot(up));
    const d=Math.max(.16,Math.max((r+l)*.5,(t+b)*.5)-aim.dot(axis));
    destination.copy(aim).addScaledVector(axis,d);
    controls.minDistance=Math.min(.16,d*.07);
    controls.maxDistance=Math.max(26,3*d);
    if (instant||media.matches) {
      camera.position.copy(destination);
      controls.target.copy(aim);
      camera.lookAt(aim);
      instant=false;
      aiming=false;
    } else {
      // New geometry replaces the previous part immediately. If their centres
      // are farther apart than the new framing allows, move the orbit centre
      // with the part and ease only the viewing angle and distance.
      if (recenter&&controls.target.distanceTo(aim)>d*Math.min(width,height)) {
        camera.position.add(v.copy(aim).sub(controls.target));
        controls.target.copy(aim);
      }
      aiming=true;
    }
    fit=recenter=false;
  }

  function loop(now:number) {
    raf=0;
    if (stopped||lost||spaceHidden()) return;
    // The PMREM only lives on the GPU. Rebuild on the first visible frame.
    if (!scene.environment) {
      environment=studio(renderer);
      scene.environment=environment.texture;
    }
    const dt=last?Math.min(.06,(now-last)/1000):0;
    last=now;
    const approach=(v:number,target:number)=>{
      const next=media.matches?target:damp(v,target,10,dt);
      return Math.abs(next-target)<.001?target:next;
    };
    const previous=spread,opening=pose.open,raising=pose.lift;
    spread=approach(spread,state.spread);
    pose.open=approach(pose.open,+state.open);
    pose.lift=approach(pose.lift,+state.lift);
    pose.steer=approach(pose.steer,spec.lock*state.steer);
    // One shared slow-motion clock for every rotor, shaft and wheel.
    // On the bench, show force travelling from the pedal to the pads.
    // A deliberate animation pause still freezes the drivetrain immediately.
    pressure=approach(pressure,+state.braking);
    spin=state.braking?Math.max(0,spin-dt*pressure*4):+state.running;
    pose.rpm=spin*(tractor?1200:720);
    pose.speed=tractor?2.25*spin:pose.rpm*Math.PI/30*spec.axles[1].radius/8.16;
    pose.gear=spin?(tractor?'F':'D'):'P';
    pose.brake=pressure>.04;
    pose.pedal=pressure?-pressure:state.running?.32:0;
    pose.power=benchPower(model,pose.speed,pose.rpm,pose.pedal);
    if (spin) pose.time+=dt/state.rate;
    const ds=pose.speed*dt/state.rate;
    pose.metres+=ds;
    advanceWheels(pose.wheels!,model,ds,ds*steeringCurvature(model,pose.steer));
    pose.phase+=pose.rpm*(Math.PI/30)*dt/state.rate;
    showParts();
    if (!reposition&&(previous!==spread||opening!==pose.open||raising!==pose.lift)) {
      fit=true;
      // The parts already ease towards their targets. Easing the camera again
      // lets the expanding assembly overtake the frame for several draws.
      if (!recenter) instant=true;
    }
    if (fit) frame();
    if (aiming) {
      const k=1-Math.exp(-dt*12);
      controls.target.lerp(aim,k);
      // Preserve orbital radius when a section switches to the opposite side.
      const a=camera.position.clone().sub(controls.target),b=destination.clone().sub(aim);
      const distance=lerp(a.length(),b.length(),k);
      const q=new THREE.Quaternion().setFromUnitVectors(a.normalize(),b.normalize());
      a.applyQuaternion(new THREE.Quaternion().slerp(q,k));
      camera.position.copy(controls.target).addScaledVector(a,distance);
      if (camera.position.distanceToSquared(destination)<.000002 && controls.target.distanceToSquared(aim)<.000002) {
        aiming=false;camera.position.copy(destination);controls.target.copy(aim);
      }
    }
    const moving=controls.update();
    renderer.render(scene,camera);
    if (state.running||spin||pressure!==+state.braking||aiming||moving||spread!==state.spread||pose.lift!==+state.lift||
        pose.open!==+state.open||pose.steer!==spec.lock*state.steer) schedule();
  }
  const size=new THREE.Vector2();
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w||!h||stopped) return;
    const ratio=Math.min(2,window.devicePixelRatio,Math.sqrt(5_500_000/(w*h)));
    if (size.x===w&&size.y===h&&renderer.getPixelRatio()===ratio) return;
    size.set(w,h);
    renderer.setDrawingBufferSize(w,h,ratio);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    fit=true;
    schedule();
  }
  const resizeObserver=new ResizeObserver(resize);
  cleanup.push(()=>resizeObserver.disconnect());
  resizeObserver.observe(canvas);
  controls.addEventListener('start',()=>{reposition=true;aiming=false;});
  controls.addEventListener('change',schedule);
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let down:number|null=null;
  canvas.addEventListener('pointerdown',e=>{
    down=!lost&&!spaceHidden()&&e.isPrimary&&e.button===0?e.pointerId:null;
    pointer.set(e.clientX,e.clientY);
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if (Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5) down=null;
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if (down!==e.pointerId) return;
    down=null;
    const box=canvas.getBoundingClientRect();
    pointer.set((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2);
    ray.setFromCamera(pointer,camera);
    const meshes:THREE.Object3D[]=[];
    car.root.traverseVisible(node=>{if (node instanceof THREE.Mesh) meshes.push(node);});
    const hit=ray.intersectObjects(meshes,false)[0];
    if (!hit) { if (state.selected) pick(state.selected,state.corner);return; }
    let corner:Corner|null=null;
    for (let node:THREE.Object3D|null=hit.object;node;node=node.parent) {
      if (node.userData.corner) corner=node.userData.corner;
      if (node.userData.partId) { pick(node.userData.partId,corner); break; }
    }
  },{signal});
  const cancelPick=()=>{down=null;};
  canvas.addEventListener('pointercancel',cancelPick,{signal});
  window.addEventListener('blur',cancelPick,{signal});
  function suspend() {
    cancelPick();
    cancelAnimationFrame(raf);
    raf=last=0;
  }
  watchSpaceWindow(()=>{if (spaceHidden()) suspend(); else schedule();},signal);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    suspend();
    scene.environment=null;
    environment.dispose();
    sun.shadow.dispose();
    sun.shadow.map=null;
    releaseVehicleBuffers(scene);
  },{signal});
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;
    schedule();
  },{signal});
  resize();
  return {
    update(view:InspectState) {
      const sectionChanged=view.section!==state.section||view.cut!==state.cut;
      if (sectionChanged) available=new Set(book.list(view).map(p=>p.id));
      const changed=sectionChanged||view.selected!==state.selected||view.corner!==state.corner||view.unit!==state.unit;
      if (changed||view.removed!==state.removed||view.open!==state.open||view.spread!==state.spread) {
        reposition=false;fit=true;
        if (changed) {
          recenter=true;
          // A new part can be metres away from the previous explosion pose.
          // Fit its actual assembly, never an intermediate offset in empty space.
          spread=view.spread;
        }
      }
      state=view;
      schedule();
    },
    reset() { fit=recenter=true; reposition=false; pressure=spin=0; Object.assign(pose,idlePose(model),{wheels:wheelRoll()});schedule(); },
    dispose,
  };
}
