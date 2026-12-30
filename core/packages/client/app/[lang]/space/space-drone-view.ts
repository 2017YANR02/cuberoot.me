import { MathUtils, Vector3, type PerspectiveCamera, type Scene } from 'three';
import { airframeScale, createDroneModel } from './space-drone-model';
import { droneRadius } from './space-shanghai-flight-meshes';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { walkObstacleAt, type WalkObstacle } from './space-state';

// The flight controller owns the optical centre. Only offset the rendering
// camera, so a zoom, a wall or a view change can never move the aircraft.
export class DroneView {
  private model?: ReturnType<typeof createDroneModel>;
  private readonly origin=new Vector3();
  private readonly previous=new Vector3();
  private readonly boom=new Vector3();
  private readonly right=new Vector3();
  private readonly forward=new Vector3();
  private readonly velocity=new Vector3();
  private last?: number;
  private extent=1;
  private hidden=false;
  settling=false;

  reset() {
    this.last=undefined;
    this.extent=1;
    this.hidden=this.settling=false;
  }

  dispose() {
    this.model?.dispose();
    this.model=undefined;
    this.reset();
  }

  render(camera:PerspectiveCamera,scene:Scene,terrain:Pick<ShanghaiTerrain,'droneFraction'>|undefined,
    room:readonly WalkObstacle[]|undefined,minimum:number,time:number,steady:boolean,draw:()=>void,still=false) {
    // A second, full-resolution exposure of this frame must not sample a
    // stationary velocity or advance the airframe's clock a second time.
    const freeze=still && this.last!==undefined;
    const dt=freeze || this.last===undefined ? 0 : MathUtils.clamp((time-this.last)*.001,0,.1);
    const anchor=this.origin.copy(camera.position);
    const tan=Math.tan(MathUtils.degToRad(camera.getEffectiveFOV()*.5));
    // Keep the rotor span roughly a third of the picture height, even when
    // the user zooms. Offset in screen space so looking straight down works.
    const span=.86/Math.min(1,camera.aspect);
    const distance=airframeScale*MathUtils.clamp(span/tan,1.05,8);
    const desired=this.boom.set(0,distance*tan*.33,distance).applyQuaternion(camera.quaternion).add(anchor);
    let limit=terrain?.droneFraction(anchor,desired)??1;
    if (desired.y<minimum && desired.y<anchor.y) limit=Math.min(limit,Math.max(0,(anchor.y-minimum)/(anchor.y-desired.y)));
    if (!terrain && room?.length) {
      const steps=Math.ceil(anchor.distanceTo(desired)/.1);
      for (let i=1;i<=steps*limit;i++) {
        const p=this.velocity.lerpVectors(anchor,desired,i/steps);
        if (room.some(o=>walkObstacleAt(o,p.x,p.z,p.y-.12,p.y+.12,.12))) {
          limit=(i-1)/steps;
          break;
        }
      }
    }
    // Retract immediately. Restore gradually and leave enough room for the
    // nearest rotor before showing the model again at a doorway.
    this.extent=steady || this.last===undefined || limit-this.extent<.001
      ? limit : MathUtils.damp(this.extent,limit,7,dt);
    this.hidden=this.extent*distance < airframeScale*(Math.max(.58,.44/tan)+(this.hidden?.12:0))
      || (!terrain && !!room?.some(o=>walkObstacleAt(o,anchor.x,anchor.z,anchor.y-droneRadius,anchor.y+droneRadius,droneRadius)));
    const v=this.velocity.subVectors(anchor,this.previous);
    if (dt>0 && v.lengthSq()<=(dt*2100)**2) v.divideScalar(dt);
    else v.set(0,0,0);
    if (!freeze) {
      this.previous.copy(anchor);
      this.last=time;
      this.settling=this.extent<limit;
    }

    if (!this.hidden && !this.model) {
      this.model=createDroneModel();
      scene.add(this.model.root);
    }
    if (this.model) this.pose(this.model,camera,v,dt,steady,freeze);
    // The airframe can be too close to show while the arm still has
    // clearance. Keep moving the lens continuously through that threshold.
    try {
      camera.position.lerp(desired,this.extent);
      camera.updateMatrixWorld();
      draw();
    } finally {
      if (this.model) this.model.root.visible=false;
      camera.position.copy(anchor);
      camera.updateMatrixWorld();
    }
    return !this.hidden;
  }

  private pose(model:ReturnType<typeof createDroneModel>,camera:PerspectiveCamera,v:Vector3,
    dt:number,steady:boolean,freeze:boolean) {
    const {root}=model;
    const right=this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    const forward=this.forward.set(right.z,0,-right.x);
    // The right axis retains yaw when the gimbal points at the ground.
    const yaw=Math.atan2(-right.z,right.x);
    const tilt=steady ? 0 : -.24*Math.tanh(v.dot(forward)/12);
    const bank=steady ? 0 : -.28*Math.tanh(v.dot(right)/10);
    const ease=freeze ? 0 : steady || !dt ? 1 : -Math.expm1(-dt*8);
    root.rotation.set(MathUtils.lerp(root.rotation.x,tilt,ease),yaw,MathUtils.lerp(root.rotation.z,bank,ease),'YXZ');
    if (!freeze) this.settling ||= Math.abs(root.rotation.x-tilt)+Math.abs(root.rotation.z-bank)>.001;
    root.position.copy(this.origin);
    model.update(dt,camera.quaternion,steady);
    root.visible=!this.hidden;
  }
}
