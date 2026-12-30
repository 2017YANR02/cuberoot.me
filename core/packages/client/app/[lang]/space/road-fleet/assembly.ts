import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {parts,specs,type FleetModel,type PartId,type WheelRoll,type RoadKit,type Motion,type VehiclePose,type XYZ} from './kit';
import {wheelSteering} from './wheel-roll';
import {finishes,paintChoice,watchPaint} from './paint';
import {FleetMirrors} from './mirrors';
import {PedalMotion} from './driver-pedals';
import {VehicleSignals} from './road-lights';
import {build as wheels} from './wheels';

type Builder = (k:RoadKit)=>void;
type Update = (pose:VehiclePose)=>void;
type Driver = (k:RoadKit)=>THREE.Group;

export function idlePose(model:FleetModel): VehiclePose {
  return {metres:0,steer:0,speed:0,rpm:model==='tractor'?840:0,brake:false,pedal:0,time:0,phase:0,open:0,
    lift:0,lights:false,exterior:true,gear:'P',power:0};
}

// Keep a single rigid coordinate system per removable part and animated hinge.
// Combining across those boundaries would break picking and move parked wheels.
function batchRigid(parent:THREE.Object3D, animated:ReadonlySet<THREE.Object3D>) {
  const batch=new Map<string,THREE.Mesh[]>();
  const inverse=parent.matrixWorld.clone().invert();
  const visit=(node:THREE.Object3D)=>{
    if (animated.has(node) || node.userData.corner || node.userData.unit || !node.visible) {
      batchRigid(node,animated);
      return;
    }
    if (node instanceof THREE.Mesh && !(node instanceof THREE.InstancedMesh) && !(node instanceof THREE.SkinnedMesh) &&
        !Array.isArray(node.material) && !node.material.transparent &&
        node.matrixWorld.determinant()>0 && !node.geometry.drawRange.start && !Number.isFinite(node.geometry.drawRange.count)) {
      const id=[node.material.uuid,node.renderOrder,!!node.geometry.index,
        ...Object.keys(node.geometry.attributes).sort()].join('/');
      let bucket=batch.get(id);
      if (!bucket) batch.set(id,bucket=[]);
      bucket.push(node);
    }
    node.children.forEach(visit);
  };
  parent.children.forEach(visit);
  for (const meshes of batch.values()) {
    if (meshes.length<2) continue;
    const copies=meshes.map(m=>m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,m.matrixWorld)));
    const geometry=mergeGeometries(copies);
    for (const copy of copies) copy.dispose();
    if (!geometry) continue;
    const mesh=new THREE.Mesh(geometry,meshes[0].material);
    mesh.renderOrder=meshes[0].renderOrder;
    for (const old of meshes) {
      // Some screw caps and hub faces are children of their larger housings.
      // Retain any unmerged children, in particular pivots, at their exact pose.
      if (old.children.length) {
        const group=new THREE.Group();
        group.position.copy(old.position);group.quaternion.copy(old.quaternion);group.scale.copy(old.scale);
        old.parent?.add(group);
        group.add(...old.children.slice());
      }
      old.removeFromParent();
    }
    parent.add(mesh);
  }
}

function weave() {
  const data=new Uint8Array(64*64*4);
  for (let i=0;i<4096;i++) {
    const x=i%64,y=i>>6, horizontal=(((x>>2)+(y>>2))%4)<2;
    const l=175+((horizontal?y:x)%4)*14+(horizontal?21:0);
    data.set([l,l,l,255],4*i);
  }
  const texture=new THREE.DataTexture(data,64,64);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(7,7);
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

// The panels are single sheets with outward winding. Keep the reverse face
// visible through open doors without a second pass or a bright far window.
function finishGlazing(pane:THREE.MeshPhysicalMaterial, wetNight?:{value:number}) {
  pane.forceSinglePass=true;
  const compile=pane.onBeforeCompile, key=pane.customProgramCacheKey();
  pane.onBeforeCompile=(shader,renderer)=>{
    compile.call(pane,shader,renderer);
    if (wetNight) {
      shader.uniforms.fleetWetNight=wetNight;
      shader.fragmentShader='uniform float fleetWetNight;\n'+shader.fragmentShader;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',/* glsl */ `
      float fleetRim = 1. - saturate(abs(dot(normal, geometryViewDir)));
      float fleetGlaze = fleetRim * fleetRim * fleetRim;
      diffuseColor.a *= gl_FrontFacing ? .42 + 1.28 * fleetGlaze : .36 + .48 * fleetGlaze;
      ${wetNight ? /* glsl */ `
        // A wet outer sheet spreads the existing hemisphere response near
        // the reflected horizon. Keep the cabin, coverage and dry paint intact.
        if (gl_FrontFacing && fleetWetNight > 0.) {
          float fleetY = dot(viewMatrix[1].xyz, reflect(-geometryViewDir, normal));
          float horizon = 1. - smoothstep(.015, .34, abs(fleetY + .025));
          vec3 tint = mix(vec3(.10,.16,.23), vec3(.60,.47,.34), horizon);
          outgoingLight += irradiance * tint * (fleetWetNight * (.52 + .48*fleetRim));
        }
      ` : ''}
      #include <opaque_fragment>
    `);
  };
  pane.customProgramCacheKey=()=>key+(wetNight?'-u9-wet-glazing-v1':'-fleet-glazing-v1');
}

function shadow(width:number,length:number) {
  const data=new Uint8Array(64*128*4);
  for(let i=0;i<64*128;i++) {
    const x=(i%64-31.5)/32, y=((i>>6)-63.5)/64;
    const a=1-THREE.MathUtils.smoothstep(x**4+y**4,.015,.85);
    data.set([0,0,0,Math.round(a*130)],4*i);
  }
  const map=new THREE.DataTexture(data,64,128);
  map.minFilter=map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width*1.49,length*1.3),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.022;
  return mesh;
}

// Keep the wheel assemblies and contact patch on the road. The cockpit,
// seated driver and body panels share a roll centre above the ground.
function suspension(car: RoadCar) {
  const axleParts = new Set<string>(parts.wheels);
  const pivot = new THREE.Group(), body = new THREE.Group();
  if (car.model === 'tractor') {
    // Deere 6R HCS Plus isolates the cab from the full frame. The rear axle, front steering links and wheel centres share
    // the road frame. Keep the implement and driveline on that frame too.
    for (const id of [...parts['t-trans'], ...parts['t-ballast'], ...parts['t-engine'], ...parts['t-hood'], 'fenders', 'tailLights']) {
      if (id !== 'steps') axleParts.add(id); // Entry rails bolt to the cab sill.
    }
    // Midway between the cab mounts at -0.05 m and 1.55 m.
    pivot.position.z = .75;
    body.position.z = -pivot.position.z;
  }
  const children = car.root.children.filter(node => node instanceof THREE.Group &&
    !axleParts.has(node.userData.partId));
  pivot.position.y = car.model === 'tractor' ? 1.08 : .38;
  body.position.y = -pivot.position.y;
  body.add(...children);
  pivot.add(body);
  car.root.add(pivot);
  return { pivot, body };
}

export class RoadCar implements RoadKit {
  readonly root=new THREE.Group();
  private readonly glassFilm={value:0};
  set rainOnGlass(amount:number) { this.glassFilm.value=amount; }
  readonly pedals=new PedalMotion();
  readonly signals=new VehicleSignals();
  get pedalsMoving() {return this.pedals.moving;}
  readonly groups=new Map<PartId,THREE.Group>();
  readonly paint:THREE.MeshPhysicalMaterial;
  readonly accent:THREE.MeshStandardMaterial;
  readonly glass=new THREE.MeshPhysicalMaterial({color:0x8eaeba,roughness:.11,metalness:.14,transparent:true,
    opacity:.38,side:THREE.DoubleSide,depthWrite:false,clearcoat:1,clearcoatRoughness:.06});
  readonly black=new THREE.MeshStandardMaterial({color:0x1b2026,metalness:.29,roughness:.37});
  readonly alloy=new THREE.MeshStandardMaterial({color:0xbfc7d2,metalness:.73,roughness:.29});
  readonly rubber=new THREE.MeshStandardMaterial({color:0x222428,roughness:.82});
  readonly carbon=new THREE.MeshStandardMaterial({color:0x303741,metalness:.53,roughness:.33,map:weave()});
  private readonly updates:Update[]=[];
  private readonly animated=new Set<THREE.Object3D>();
  private driver?:THREE.Group;
  readonly mounts?:ReturnType<typeof suspension>;
  readonly mirrors?:FleetMirrors;
  private stopPaint?:()=>void;
  private disposed=false;

  constructor(readonly model:FleetModel,readonly ride:boolean,builders:Builder[],driver?:Driver) {
    const ev=model==='u9x',color=finishes[paintChoice(model)].color;
    this.paint=new THREE.MeshPhysicalMaterial({color,metalness:ev?.66:.31,roughness:ev?.23:.34,
      clearcoat:.94,clearcoatRoughness:.13,emissive:color,emissiveIntensity:ride?.078:.015});
    this.accent=new THREE.MeshStandardMaterial({color:ev?0xd5fa35:0xffc314,roughness:.34,metalness:.3});
    this.root.name=ev?'U9 Xtreme':'6R 185';
    try {
      for (const build of builders) build(this);
      wheels(this);
      finishGlazing(this.glass,ev && ride ? this.glassFilm : undefined);
      if (ride) {
        const {width,length}=specs[model];
        this.root.add(shadow(width,length));
        if (driver) this.root.add(this.driver=driver(this));
      }
      this.root.updateMatrixWorld(true);
      for (const g of this.groups.values()) batchRigid(g,this.animated);
      if (this.driver) batchRigid(this.driver,this.animated);
      this.animated.clear();
      this.root.traverse(node=>{
        if (node instanceof THREE.Mesh && !node.material.transparent) {
          node.castShadow=!ride;
          node.receiveShadow=!ride;
        }
      });
      this.stopPaint=watchPaint((id,key)=>{
        if (id!==model) return;
        this.paint.color.setHex(finishes[key].color);
        this.paint.emissive.copy(this.paint.color);
      });
      if (ride) this.mounts=suspension(this);
      this.pose(idlePose(model));
      if(ride) this.mirrors=new FleetMirrors(model,this.root);
    } catch (e) { this.dispose(); throw e; }
  }

  part(id:PartId) {
    let group=this.groups.get(id);
    if (!group) {
      group=new THREE.Group();
      group.name=id;group.userData.partId=id;
      this.root.add(group);
      this.groups.set(id,group);
    }
    return group;
  }

  animate(node:THREE.Object3D,update:Update) {this.animated.add(node);this.updates.push(update);}

  motion(node:THREE.Object3D,kind:Motion,scale=1,axis?:XYZ) {
    const rest=node.quaternion.clone(),rotation=new THREE.Quaternion();
    const normal=axis?new THREE.Vector3(...axis).normalize():kind==='steer'?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
    const [front,rear]=specs[this.model].axles;
    const side=Math.sign(node.position.x);
    const amount=(p:VehiclePose)=>{
      const id=(node.userData.driveCorner??node.parent?.userData.corner) as keyof WheelRoll|undefined;
      const travel=id?p.wheels?.[id]??p.metres:p.metres;
      switch(kind) {
        case 'steer': return wheelSteering(this.model,p.steer,side);
        case 'frontWheel': return -travel/front.radius;
        case 'rearWheel': case 'gear': return -travel/rear.radius;
        case 'driver': return p.steer*specs[this.model].steeringRatio;
        case 'electric': return -travel/rear.radius*8.16;
        case 'crank': return p.phase;
        case 'pto': return this.ride?0:p.phase*.5;
        case 'open': return p.open;
        case 'lift': return p.lift;
      }
    };
    this.animate(node,p=>node.quaternion.copy(rest).multiply(rotation.setFromAxisAngle(normal,amount(p)*scale)));
  }

  pose(p:VehiclePose) {
    this.mounts?.pivot.rotation.set(.83*(p.pitch??0),0,.78*(p.roll??0));
    this.pedals.update(p,this.ride);
    this.signals.update(p,this.ride);
    const ev=this.model==='u9x';
    this.glass.opacity=p.exterior?(ev?.34:.332):(ev?.046:.043);
    if (p.parked || !p.exterior) this.glassFilm.value=0;
    if (this.driver) this.driver.visible=!p.parked;
    for (const update of this.updates) update(p);
  }

  // Reset the driver's two moving pedals and the brake-light history. Journey,
  // collision and input state are owned by the new ride, never by this mesh.
  resetForReuse() {
    this.pose({...idlePose(this.model),parked:true});
  }

  dispose() {
    if(this.disposed) return;
    this.disposed=true;
    this.stopPaint?.();
    this.mirrors?.dispose();
    this.root.removeFromParent();
    releaseVehicleBuffers(this.root,[this.paint,this.accent,this.glass,this.alloy,this.rubber,this.black,this.carbon]);
    this.root.clear();this.groups.clear();this.updates.length=0;
  }
}

// On WebGL loss dispose GPU allocations before the browser issues new
// handles. Keep the CPU meshes, texture sources and inspection state alive
// so the restored renderer can upload them on its first frame.
export function releaseVehicleBuffers(root:THREE.Object3D,extra:THREE.Material[]=[]) {
  const materials=new Set<THREE.Material>(extra);
  const geometry=new Set<THREE.BufferGeometry>(),textures=new Set<THREE.Texture>();
  root.traverse(o=>{
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Points)) return;
    if (o instanceof THREE.InstancedMesh) o.dispose();
    geometry.add(o.geometry);
    for (const m of Array.isArray(o.material)?o.material:[o.material]) materials.add(m);
  });
  for (const m of materials) {
    for (const value of Object.values(m)) if (value instanceof THREE.Texture && !value.isRenderTargetTexture) textures.add(value);
    if (m instanceof THREE.ShaderMaterial) for (const {value} of Object.values(m.uniforms)) {
      if (value instanceof THREE.Texture && !value.isRenderTargetTexture) textures.add(value);
    }
    m.dispose();
  }
  for (const g of geometry) g.dispose();
  for (const t of textures) t.dispose();
}

export async function roadFactory(model:FleetModel,ride:boolean,rearWeight=false) {
  const builders = model==='u9x'
    ? [import('./u9-shell'),import('./u9-aero'),import('./u9-cabin'),import('./u9-frame')]
    : [import('./t-hood'),import('./t-cab'),import('./t-controls'),import('./t-trans')];
  if (model==='tractor' && (!ride || rearWeight)) builders.push(import('./t-ballast'));
  if (!ride) builders.push(model==='u9x'?import('./u9-power'):import('./t-engine'));
  const [components,driver]=await Promise.all([Promise.all(builders),ride?import('./driver'):undefined]);
  return ()=>new RoadCar(model,ride,components.map(c=>c.build),driver?.buildDriver);
}
