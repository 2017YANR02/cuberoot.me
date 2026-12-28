import * as THREE from 'three';
import { VesselNavigation } from './space-vessel-navigation';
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

// The helm and the observer have independent headings. The external
// camera orbits the hull instead of turning the vessel when dragged.
export class VesselRide {
  readonly nav:VesselNavigation;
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

  constructor(readonly kind:VesselKind, terrain:ShanghaiTerrain, origin:THREE.Vector3, heading:THREE.Vector3) {
    const hx=Number.isFinite(heading.x) ? heading.x : 0;
    const hz=Number.isFinite(heading.z) ? heading.z : -1;
    const yaw=Math.hypot(hx,hz)>.001 ? Math.atan2(-hx,-hz) : 0;
    this.nav=new VesselNavigation(terrain,kind,{x:origin.x,z:origin.z,yaw});
    this.model=createVessel(kind,'ride');
    this.centre();
  }

  get defaultFov() { return this.view==='chase' ? 54 : this.view==='helm' ? 73 : 65; }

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
    const throttle=Number(keys.has('forward'))-Number(keys.has('back'));
    const steer=(Number(keys.has('right'))-Number(keys.has('left')))*
      (Number.isFinite(settings.steering)?clamp(settings.steering,.5,1.5):1);
    nav.step(dt,{throttle,steer,brake:keys.has('brake')});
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
