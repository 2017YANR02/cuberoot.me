import * as THREE from 'three';
import type { CarModel } from './road-fleet/kit';
import type { Vehicle } from './space-travel-modes';
import type { SavedVessel } from './space-save';
import { travelForward, travelLateral } from './space-input-controller';
import type { VesselNavigation } from './space-vessel-navigation';
import { VesselBerth } from './space-vessel-berth';
import { createVessel, vesselSpecs, type VesselKind, type VesselModel } from './vessels';
import type { TravelSettings } from './space-travel-settings';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { VesselWakeState } from './space-vessel-wake';

export const vesselViews = ['chase','helm','bow'] as const;
export type VesselView = typeof vesselViews[number];
export type VesselAction = VesselView | 'view' | 'ahead' | 'stop' | 'recover' | 'horn' | 'centre';
export type VesselInfo = {
  kind:VesselKind;
  view:VesselView;
  knots:number;
  course:number;
  order:number;
  rudder:number;
  blocked:boolean;
};
const waterHeight=-.5;
const up=new THREE.Vector3(0,1,0);
const angle=THREE.MathUtils.degToRad;
const clamp=THREE.MathUtils.clamp;
const wrapAngle=(value:number)=>{
  const tau=Math.PI*2;
  value=(value+Math.PI)%tau;
  return (value<0 ? value+tau : value)-Math.PI;
};

// The opaque finish batches span an entire ship. A bow camera can see
// the foredeck while almost all of those triangles are behind the lens.
// Append a second index range in the original order. Keep crossing faces,
// share every vertex and leave the full range intact for shadows and turns.
function indexForedeck(mesh:THREE.Mesh, split:number) {
  const geometry=mesh.geometry, box=geometry.boundingBox, index=geometry.index;
  if (!box || !index || index.count<3000 || box.min.z>=split || box.max.z<=split) return;
  const position=geometry.attributes.position, ids=index.array, full=index.count;
  const forward=(i:number)=>position.getZ(ids[i])<=split || position.getZ(ids[i+1])<=split ||
    position.getZ(ids[i+2])<=split;
  let count=0;
  for (let i=0;i<full;i+=3) if (forward(i)) count+=3;
  if (!count || count>=full*.75) return;
  const both=ids instanceof Uint16Array ? new Uint16Array(full+count) : new Uint32Array(full+count);
  both.set(ids);
  for (let i=0,j=full;i<full;i+=3) if (forward(i)) {
    both[j++]=ids[i]; both[j++]=ids[i+1]; both[j++]=ids[i+2];
  }
  geometry.setIndex(new THREE.BufferAttribute(both,1));
  geometry.setDrawRange(0,full);
  const aft=box.clone(), clip=new THREE.Matrix4(), view=new THREE.Frustum();
  aft.min.z=split;
  aft.expandByScalar(.05);
  // Check the actual camera for each pass, including the river reflection.
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    if (!view.intersectsBox(aft)) geometry.setDrawRange(full,count);
  };
  mesh.onAfterRender=()=>geometry.setDrawRange(0,full);
}

// The helm and the observer have independent headings. The external
// camera orbits the hull instead of turning the vessel when dragged.
export class VesselRide {
  readonly nav:VesselNavigation;
  private readonly berth:VesselBerth;
  readonly model:VesselModel;
  readonly position=new THREE.Vector3();
  view:VesselView='chase';
  private bearing=0;
  private pitch=0;
  private clock=0;
  private shaft=0;
  private hornTime=0;
  private last?:VesselInfo;
  private readonly lookDirection=new THREE.Vector3();
  private readonly angleOffset=new THREE.Euler();

  private chaseExtent=1;
  constructor(readonly kind:VesselKind, private terrain:ShanghaiTerrain, origin:THREE.Vector3, heading:THREE.Vector3) {
    const hx=Number.isFinite(heading.x) ? heading.x : 0;
    const hz=Number.isFinite(heading.z) ? heading.z : -1;
    const yaw=Math.hypot(hx,hz)>.001 ? Math.atan2(-hx,-hz) : 0;
    this.berth=new VesselBerth(terrain,kind,origin,yaw);
    this.nav=this.berth.nav;
    this.model=createVessel(kind,'ride');
    // The river is opaque at order zero. Let the hull and decks write
    // depth before its wave shader, then let water occlude the submerged
    // mechanisms. Keep every moving joint, shadow, and transparent pane.
    // The freshly assembled model still uses waterline-local coordinates.
    const bounds=new THREE.Box3(), spec=vesselSpecs[kind];
    this.model.root.traverse(node=>{
      if (!(node instanceof THREE.Mesh) || node.renderOrder!==0 || Array.isArray(node.material) ||
          node.material.transparent || !node.material.depthWrite || !node.material.depthTest) return;
      const box=node.geometry.boundingBox;
      if (!box) return;
      bounds.copy(box).applyMatrix4(node.matrixWorld);
      node.renderOrder=bounds.max.y<0 ? .25 : -.25;
      if (node.parent===this.model.root) indexForedeck(node,spec.bow[2]+spec.beam*.5);
    });
    this.centre();
  }

  snapshot():SavedVessel {
    const {x,z,yaw}=this.nav;
    return {kind:this.kind,view:this.view,x,z,yaw,bearing:this.bearing,pitch:this.pitch};
  }

  resume(saved:SavedVessel) {
    if (saved.kind!==this.kind) return;
    this.nav.resume(saved);
    this.action(saved.view);
    this.look(saved.bearing-this.bearing,saved.pitch-this.pitch);
  }

  get defaultFov() { return this.view==='chase' ? 54 : this.view==='helm' ? 73 : 65; }
  get landingFailure() { return this.berth.landingFailure; }
  landing(mode:'walk'|Vehicle='walk',heading?:THREE.Vector3,carModel?:CarModel) {
    return this.berth.landing(mode,heading,carModel);
  }

  private centre() {
    this.bearing=this.view==='chase' ? angle(-28) : 0;
    this.pitch=angle(this.view==='chase' ? -18 : this.view==='helm' ? -7 : -3);
  }

  action(action:VesselAction|number) {
    if (typeof action==='number') {
      this.nav.setSpeed(action*(action<0 ? -this.nav.minSpeed : this.nav.maxSpeed));
      return;
    }
    if (action==='horn') { this.hornTime=.4; return; }
    if (action==='stop') { this.nav.setSpeed(0); return; }
    if (action==='ahead') { this.nav.setSpeed(this.nav.maxSpeed); return; }
    if (action==='recover') this.nav.recover();
    else if (action==='view') this.view=vesselViews[(vesselViews.indexOf(this.view)+1)%vesselViews.length];
    else if (action!=='centre') this.view=action;
    this.model.setCabin(this.view==='helm');
    this.centre();
  }

  look(yaw:number,pitch:number) {
    this.bearing=wrapAngle(this.bearing+(Number.isFinite(yaw)?yaw:0));
    if (this.view==='helm')this.bearing=clamp(this.bearing,-1.63,1.63);
    const delta=Number.isFinite(pitch)?pitch:0;
    this.pitch=this.view==='chase' ? clamp(this.pitch+delta,-1.37,-.035) : clamp(this.pitch+delta,-1.16,1.24);
  }

  tick(dt:number,keys:ReadonlySet<string>,settings:TravelSettings,stable:boolean,night:number,
    camera:THREE.PerspectiveCamera,target:THREE.Vector3) {
    const nav=this.nav;
    nav.setSpeedScale(Number.isFinite(settings.speed)?settings.speed:1);
    const throttle=travelForward(keys);
    const steer=travelLateral(keys)*
      (Number.isFinite(settings.steering)?clamp(settings.steering,.5,1.5):1);
    // Neutral holds the last engine order. Opposing commands must stop the
    // ship, just like overlapping triggers, without cancelling the rudder.
    const brake=keys.has('brake') || keys.has('forward') && keys.has('back');
    nav.step(dt,{throttle,steer,brake});
    const {kind,x,z,yaw,speed,targetSpeed,rudder,blocked}=nav;
    const spec=vesselSpecs[kind];
    const power=targetSpeed/(targetSpeed>=0?nav.maxSpeed:-nav.minSpeed);
    const rate=speed/spec.ahead;
    const state:VesselWakeState={kind,length:spec.length,beam:spec.beam,x,z,yaw,speed,throttle:power};
    const horn=this.hornTime>0;
    this.hornTime=Math.max(0,this.hornTime-dt);
    this.clock+=dt;
    this.shaft=(this.shaft+dt*spec.rpm/spec.reduction*(.48*power+.52*rate)*Math.PI/30)%(Math.PI*2);
    this.model.pose(this.shaft,rudder*.6);
    this.model.navigate(-yaw,speed,this.clock,power);
    this.model.setNight(Number.isFinite(night)?night:0);
    const {root}=this.model;
    const amount=stable||settings.steady ? 0 : kind==='star' ? 1 : .32;
    const sway=this.clock*1.16;
    this.position.set(x,waterHeight+amount*(.038*Math.sin(sway)+.016*Math.sin(1.83*sway)),z);
    root.position.copy(this.position);
    root.rotation.set(amount*(.0027*Math.sin(sway*.83)+.0035*rate),yaw,
      amount*(.004*Math.sin(sway*.63)-.012*rudder*rate),'YXZ');

    if (this.view==='chase') {
      const radius=spec.length*(kind==='star'?1.36:1.04);
      target.set(x,waterHeight+spec.airDraft*.39,z);
      const fit=Math.max(1,Math.min(1.78,.97/camera.aspect));
      camera.position.set(0,0,radius*fit).applyEuler(this.angleOffset.set(this.pitch,yaw+this.bearing,0,'YXZ')).add(target);
      const limit=this.terrain.cameraFraction(target,camera.position,.48);
      this.chaseExtent=stable?limit:Math.min(limit,THREE.MathUtils.damp(this.chaseExtent,limit,5,dt));
      if (this.chaseExtent*radius*fit>spec.length*.56) camera.position.lerp(target,1-this.chaseExtent);
      else {
        // Under a low span there is no free chase boom. Move to the bow
        // until the full stern and propellers clear the bridge again.
        camera.position.fromArray(spec.bow).applyQuaternion(root.quaternion).add(root.position);
        target.copy(camera.position).addScaledVector(this.lookDirection.set(0,0,-1).applyQuaternion(root.quaternion),8);
      }
    } else {
      camera.position.fromArray(spec[this.view]).applyQuaternion(root.quaternion).add(root.position);
      this.lookDirection.set(0,0,-1).applyEuler(this.angleOffset.set(this.pitch,this.bearing,0,'YXZ')).applyQuaternion(root.quaternion);
      target.copy(camera.position).addScaledVector(this.lookDirection,8);
    }
    camera.up.copy(up);
    camera.lookAt(target);

    const knots=Math.round(speed*19.43844)/10;
    const course=(Math.round(-THREE.MathUtils.radToDeg(yaw))%360+360)%360;
    const order=Math.round(power*100), helm=Math.round(rudder*35);
    const prev=this.last;
    let info:VesselInfo|undefined;
    if (!prev || prev.view!==this.view || prev.knots!==knots || prev.order!==order ||
      prev.course!==course || prev.blocked!==blocked || prev.rudder!==helm) {
      info=this.last={kind,view:this.view,knots,course,order,rudder:helm,blocked};
    }
    return {state,info,horn,cabin:this.view==='helm',moving:!!(speed || targetSpeed || keys.size || horn || rudder)};
  }

  dispose(){ this.model.dispose(); }
}
