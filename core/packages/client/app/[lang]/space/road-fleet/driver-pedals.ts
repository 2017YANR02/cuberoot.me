import { specs, type VehiclePose, type XYZ } from './kit';

// Cabin hard points in metres. The pedal meshes and the driver's shoes use
// the same pivot, local X rotation and contact surface on the rubber pad.
function pad(at:XYZ, tilt:number, travel:number, face:number) {
  return {at,tilt,travel,face};
}

// Both working levers hang from the cross tube under the dashboard.
export const u9Pivot:XYZ=[0,.555,-.772];
export const u9Pedals = {
  rest:pad([-.564,.383,-.7],-.414,0,.002),
  brake:pad([-.366,.407,-.691],-.414,.158,.002),
  accelerator:pad([-.232,.383,-.711],-.414,.105,.002),
};

export const tractorAccelerator=pad([.339,1.257,.232],-.59,-.31,.0145);
export const hangingPedals={
  pivot:[0,1.597,-.037] as XYZ, y:-.194, z:.156, tilt:-.5, travel:.186,
  clutch:-.225, left:.157, right:.232, face:.0105,
};

function u9Pad(brake:boolean,pressed:boolean) {
  const p=brake ? u9Pedals.brake : u9Pedals.accelerator;
  if (!pressed) return p;
  const [,py,pz]=u9Pivot, [x,y,z]=p.at;
  const c=Math.cos(p.travel), s=Math.sin(p.travel);
  return pad([x,py+(y-py)*c-(z-pz)*s,pz+(y-py)*s+(z-pz)*c],p.tilt+p.travel,0,p.face);
}

function hangingPad(brake:boolean,pressed:boolean) {
  const p=hangingPedals, angle=brake && pressed ? p.travel : 0;
  const c=Math.cos(angle), s=Math.sin(angle);
  return pad([brake ? (p.left+p.right)/2 : p.clutch,
    p.pivot[1]+p.y*c-p.z*s,p.pivot[2]+p.y*s+p.z*c],p.tilt+angle,0,p.face);
}

// From the heel to the underside of the toe in the shoe's own frame.
const reach=Math.hypot(.248,.004), toeAngle=Math.atan2(.004,.248);

export function footPose(tractor:boolean,side:number,brake:boolean,pressed:boolean) {
  const rest=side<0;
  const pedal=tractor ? (rest || brake ? hangingPad(!rest,pressed) : tractorAccelerator)
    : rest ? u9Pedals.rest : u9Pad(brake,pressed);
  const [px,py,pz]=pedal.at;
  const x=px-specs[tractor ? 'tractor' : 'u9x'].eye[0];
  const y=tractor ? 1.24 : .286;
  // Follow the arc of the suspended pair of brake pedals with the heel.
  const z=!tractor ? -.499 : rest || brake ? (brake && pressed ? .299 : .333) : .389;
  // Project the heel onto the pad normal. The toe sweeps a circle around
  // that fixed point, so an analytic intersection suffices at mesh creation.
  const tilt=pedal.tilt+(pressed ? pedal.travel : 0);
  const gap=(z-pz)*Math.cos(tilt)-(y-py)*Math.sin(tilt)-pedal.face;
  const pitch=Math.acos(Math.max(-1,Math.min(1,gap/reach)))+tilt-toeAngle;
  return {x,y,z,pitch};
}

// One path for the shoe and both levers. Release the current pedal before
// crossing to the other one. Visual travel never delays the physics input.
export class PedalMotion {
  private previous=0;
  private position=0;
  across=0;
  brake=0;
  accelerator=0;
  moving=false;

  update(p:VehiclePose,ride:boolean) {
    // -1 full throttle, 0 resting on gas, 1 resting on brake, 2 full brake.
    const target=p.parked ? 0 : p.pedal<0 ? 1-p.pedal : -p.pedal;
    const step=(p.time-this.previous)/.08;
    this.previous=p.time;
    this.position=!ride || p.parked || step<0 ? target
      : Math.max(this.position-step,Math.min(target,this.position+step));
    this.moving=this.position!==target;
    this.across=Math.max(0,Math.min(this.position,1));
    this.brake=Math.max(this.position-1,0);
    this.accelerator=Math.max(-this.position,0);
  }
}
