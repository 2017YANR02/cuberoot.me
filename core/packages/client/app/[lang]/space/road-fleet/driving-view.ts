import { MathUtils } from 'three';

// The centre of the wheelbase travels at an angle to the rear axle.
// Ease that contribution out at walking speed so turning the steering
// wheel at a stop cannot swing a wall-constrained camera.
export function chaseHeading(yaw: number, speed: number, steer: number, steady: boolean) {
  return steady ? yaw : yaw + Math.atan(.5 * Math.tan(steer)) * MathUtils.smoothstep(Math.abs(speed), .15, 2);
}

// Keep the last rolling direction through braking, P and barrier contact.
// Use actual motion, never the pedal (opposite throttle brakes first).
export function backingView(previous: boolean, speed: number) {
  return Math.abs(speed) > .08 ? speed < 0 : previous;
}

// Aim slightly right to bring the interior mirror into the driver's view.
// The U9's left seat puts its mirror farther off-axis than the central 6R seat.
export function mirrorGlance(tractor: boolean, aspect: number, look: number) {
  // Yield to a manual head turn before the existing side-window stops.
  const aim = (tractor ? .41 : .79) * (1 - .55 * MathUtils.smoothstep(aspect, .55, 1.65));
  return aim * (1 - MathUtils.smoothstep(Math.abs(look), 0, 1.9));
}
