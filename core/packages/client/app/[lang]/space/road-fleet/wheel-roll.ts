import { specs, type FleetModel, type WheelRoll } from './kit';

/** Turn of a front wheel, relative to the virtual wheel centred on its axle. */
export function wheelSteering(model:FleetModel,steer:number,side:number) {
  const t=Math.tan(steer),spec=specs[model];
  return Math.atan(t/(1+side*spec.axles[0].x*t/spec.wheelbase));
}

/** Curvature of the path followed by the chassis midpoint. */
export function steeringCurvature(model:FleetModel,steer:number) {
  const t=Math.tan(steer);
  return t/(specs[model].wheelbase*Math.hypot(1,t/2));
}

/** Accumulate signed wheel travel for one accepted arc. Distance is measured
 * at mid-wheelbase in metres, turn is actual yaw in radians, positive left. */
export function advanceWheels(
  wheels: WheelRoll,
  model: FleetModel, distance: number, turn: number,
): void {
  if (!distance) return;
  if (!turn) {
    wheels.fl += distance;
    wheels.fr += distance;
    wheels.rl += distance;
    wheels.rr += distance;
    return;
  }

  const { wheelbase, axles: [front, rear] } = specs[model];
  const direction = Math.sign(distance);
  // With no rear slip the turn centre lies on the rear axle line. The
  // midpoint sweeps half the front axle's lateral distance in the body frame.
  const lateral = wheelbase * turn;
  const forward = direction * Math.sqrt(Math.max(0, distance ** 2 - (lateral / 2) ** 2));
  wheels.rl += forward - rear.x * turn;
  wheels.rr += forward + rear.x * turn;
  wheels.fl += direction * Math.hypot(forward - front.x * turn, lateral);
  wheels.fr += direction * Math.hypot(forward + front.x * turn, lateral);
}
