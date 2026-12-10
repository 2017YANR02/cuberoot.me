import { easeHomeMiddleBend, OUTER_MIDDLE_CONTACT, MIDDLE_RELAY_RELEASE_DEGREES, outerIndexReturnProgress, outerIndexTuck, outerIndexClosing, outerIndexMiddlePass, outerUpperIndexPose, softenOuterMiddleSeat, upperIndexPose, upperMiddlePose, upperMiddleSeatTangent } from './upperDoubleFollow';
import { alignFrontRelay, alignFrontRelayReturn } from './frontRelayFollow';
import { DOWN_INDEX_FOLLOW, DOWN_MIDDLE_FOLLOW } from './frontDownFollow';

// Author-space channels: curl1/2/3, splay, extra twist, meta curl/splay/twist.
// Palm and non-participating fingers are never changed by this choreography.
export const FRONT_INDEX_CLEARANCE_END = .15;
const smooth = (value: number): number => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const blend = (a: readonly number[], b: readonly number[], t: number): number[] =>
  a.map((value, i) => value + (b[i] - value) * t);

function follow(rows: readonly (readonly number[])[], degrees: number): number[] {
  const angle = Math.max(0, Math.min(90, degrees));
  let low = 0, high = rows.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (rows[middle][0] <= angle) low = middle;
    else high = middle;
  }
  return blend(rows[low].slice(1), rows[high].slice(1),
    (angle - rows[low][0]) / (rows[high][0] - rows[low][0]));
}

// Counter-rotate the unloaded middle knuckle as its metacarpal settles.
const outerMiddleSettle = [-.0161, .0197, -.0075, .0178, .0143, .0215, -.0089, .0042];
const MIDDLE_APPROACH_DEGREES = 35;
const FRONT_RELAY_SEATED_DEGREES = 104;
const upperIndexClearance = [1.76165555, .89478293, .07209266, -.06445689, -.04368460, -.27493261, .24242506, -.00952967];

// Unload the outer-layer index with the MCP still open. The middle and
// distal joints then extend around the stationary back corner on the way home.
const outerIndexUnload = [1.242, .935, .202, -.024, -.104, .090, .272, -.070];

// Returning index alongside the stationary thumb after a front half-turn.
// Same eight joint channels as DOWN_INDEX_FOLLOW, in the working hand's frame.
const frontIndexBesideThumb = [.967694, .734508, .316396, -.144316, -.361818, -.037025, .175980, .017480];

// The front wrist is already seated for the first flick. Keep its flexion
// plane and sample only the short part of the front index clearance arc.
function frontIndexAngle(degrees: number, returning: number): number {
  if (degrees <= 90) return degrees;
  const tuck = outerIndexTuck(degrees);
  const closing = outerIndexClosing(degrees);
  // Once the middle is seated, relax the tuck and keep the passing arc shallow.
  const seated = smooth((degrees - 104) / 12);
  const compact = 90 + 12.6 * tuck - .7 * seated - 1.5 * closing + 2.9 * outerIndexMiddlePass(degrees);
  // Unfold around the seated thumb on the calibrated return path.
  const aroundThumb = smooth((returning - .68) / .085);
  return compact + (Math.min(degrees, 120) - compact) * aroundThumb;
}

function turningPose(
  finger: 'index' | 'middle', degrees: number, double: boolean,
  home: readonly number[], upperRelay?: 'outer' | 'wide', frontRelay = false,
): number[] {
  let pose: number[];
  if (upperRelay && finger === 'index') {
    pose = upperRelay === 'outer' ? outerUpperIndexPose(degrees) : upperIndexPose(degrees);
    if (upperRelay === 'wide' && degrees > 90) {
      // Use the low outer-turn tuck, with room for the middle nail to pass
      // along the lower row of the wide block before it releases.
      const pass = smooth((degrees - 125) / 30);
      pose = blend(pose, outerUpperIndexPose(degrees), .55 * smooth((degrees - 90) / 22));
      pose[3] += .30 * pass;
    }
  } else if (finger === 'index') {
    pose = follow(DOWN_INDEX_FOLLOW, degrees);
    if (double && degrees > 90) {
      const end = DOWN_INDEX_FOLLOW.at(-1)!.slice(1);
      const parked = [...end];
      parked[3] += .08;
      parked[5] = -.2;
      parked[6] = .32;
      parked[7] = 0;
      pose = blend(end, parked, smooth((degrees - 90) / 28));
    }
  } else if (degrees < 90) {
    const start = upperRelay ? MIDDLE_APPROACH_DEGREES : 70;
    const t = Math.max(0, (degrees - start) / (90 - start));
    const [first, next] = DOWN_MIDDLE_FOLLOW;
    // Enter from outside the moving corner, then line up the pad with its relay sticker.
    const seat = upperRelay ? blend(first.slice(1), upperMiddlePose(0), smooth((degrees - 55) / 31)) : first.slice(1);
    pose = blend(home, seat, smooth(t));
    if (upperRelay) {
      // Hermite endpoint tangent from the first contact segment, in pose
      // units per degree. The pad is already travelling with its sticker at 90°.
      const tangent = (t - 1) * t * t * (90 - start) / (next[0] - first[0]);
      const seating = smooth((degrees - 82) / 8);
      for (let i = 0; i < pose.length; i++) {
        const step = next[i + 1] - first[i + 1];
        const seatedStep = upperMiddleSeatTangent[i] * (next[0] - first[0]);
        pose[i] += (step + (seatedStep - step) * seating) * tangent;
      }
      // Give the approaching corner clearance without changing either endpoint tangent.
      // Close the pad onto the incoming sticker before the lead digit unloads.
      const padSeat = smooth((degrees - 65) / 19) * (1 - smooth((degrees - 83) / 7));
      pose[1] += .014 * padSeat;
      pose[2] += .009 * padSeat;
      const clearance = (4 * t * (1 - t)) ** 2;
      pose[4] -= .12 * clearance;
      pose[5] -= .09 * clearance;
      pose[7] += .05 * clearance;
    } else {
      pose[5] -= .2 * Math.sin(Math.PI * t) ** 2;
    }
  } else {
    const stroke = Math.min(degrees - 90, 90);
    const release = MIDDLE_RELAY_RELEASE_DEGREES;
    const coast = upperRelay || frontRelay ? Math.max(0, stroke - release) : 0;
    const progress = coast / (90 - release);
    // Ease the final segment of the follow curve to zero speed at 180°.
    const followDegrees = stroke - coast * progress / 2;
    pose = upperRelay || (frontRelay && degrees >= FRONT_RELAY_SEATED_DEGREES)
      ? upperMiddlePose(followDegrees) : follow(DOWN_MIDDLE_FOLLOW, degrees - 90);
    if (upperRelay === 'outer' || frontRelay) {
      // Keep the pad seated on the moving sticker through the roll onto the nail.
      const seat = smooth((stroke - 36) / 12) * (1 - smooth((stroke - OUTER_MIDDLE_CONTACT.nail) / 8));
      pose[5] += .00255 * seat;
      pose[6] += .0018 * seat;
      const unload = smooth((stroke - OUTER_MIDDLE_CONTACT.release + 2) / 8);
      pose[5] -= .011 * unload;
      pose[4] += .009 * smooth((stroke - OUTER_MIDDLE_CONTACT.release) / 30);
    }
    if ((upperRelay === 'outer' || frontRelay) && coast > 0) {
      const settle = smooth(coast / (90 - MIDDLE_RELAY_RELEASE_DEGREES));
      pose = pose.map((angle, i) => angle + outerMiddleSettle[i] * settle);
      pose[0] += .001 * 4 * settle * (1 - settle);
    }
  }
  if (frontRelay && (finger === 'index' || degrees < FRONT_RELAY_SEATED_DEGREES)) {
    alignFrontRelay(finger, degrees, pose);
    if (finger === 'index' && degrees > 90) {
      // Keep the MCP near its handoff angle. Share the tuck across both
      // finger hinges while retaining the direction of the distal pad.
      const fromKnuckle = .12 * smooth((degrees - 90) / 30);
      const toDistal = .09 * smooth((degrees - 90) / 18);
      pose[0] -= fromKnuckle;
      pose[1] += fromKnuckle - toDistal;
      pose[2] += toDistal;
    }
    if (finger === 'middle' && degrees > 90) {
      // Seat on the incoming front sticker, then join the U2 pad-to-nail stroke.
      const travel = smooth((degrees - 90) / (FRONT_RELAY_SEATED_DEGREES - 90));
      pose = blend(pose, upperMiddlePose(degrees - 90), travel);
    }
  }
  if ((frontRelay || upperRelay === 'outer') && finger === 'middle' && degrees > 100 && degrees < 106) {
    // Leave clearance at the moving corner as the seated pad takes the load.
    pose[2] -= .004 * smooth((degrees - 100) / 3) * (1 - smooth((degrees - 103) / 3));
  }
  if (upperRelay === 'outer' && finger === 'middle') softenOuterMiddleSeat(pose, degrees);
  return pose;
}

function withdrawOuterMiddle(pose: number[], home: readonly number[], progress: number, returning: number): number[] {
  if (!progress) return pose;
  const withdrawn = blend(pose, home, progress);
  // Sweep the pad around the moving corner before seating it at home.
  const clearance = 4 * progress * (1 - progress);
  const remaining = 1 - smooth(returning / .65);
  withdrawn[5] -= .11 * clearance * remaining;
  // Keep the nail facing along the flexion plane as the knuckle opens.
  withdrawn[4] += .021 * (clearance + progress * progress) * remaining;
  return withdrawn;
}

export function frontDownPose(
  finger: 'index' | 'middle', degrees: number, double: boolean,
  returning: number, home: readonly number[], upperRelay?: 'outer' | 'wide', frontRelay = false, seatedHandoff = false,
): number[] {
  const outerRelay = frontRelay || upperRelay === 'outer';
  const release = 90 + OUTER_MIDDLE_CONTACT.release;
  const unloaded = outerRelay ? smooth((degrees - release) / (180 - release)) : 0;
  if (frontRelay && finger === 'index') {
    // Keep the pad in the stroke plane until commit. Once the index is free,
    // ease into the return arc without lingering in its parked flexion.
    const settleStart = release - 4;
    const settle = smooth((degrees - settleStart) / (180 - settleStart));
    const opening = .03 * smooth(returning / .16);
    returning += (.65 + opening) * settle * (1 - returning);
  }
  const at = (angle: number) => {
    if (frontRelay && finger === 'index') angle = frontIndexAngle(angle, returning);
    if (frontRelay && finger === 'middle' && angle < 85) {
      // Stretch the existing approach in time, including its pad orientation.
      // Rejoin the moving sticker with its original angular speed at 85°.
      const t = Math.max(0, (angle - MIDDLE_APPROACH_DEGREES) / (85 - MIDDLE_APPROACH_DEGREES));
      angle = 60 + 25 * t * t;
    }
    return turningPose(finger, angle, double, home, upperRelay, frontRelay);
  };
  let pose: number[];
  // Round the corner between the loaded and unloaded paths in layer space.
  // Matching both tangents also makes dragging backwards retrace the handoff.
  if (outerRelay && (finger === 'index' || frontRelay) && degrees > 89 && degrees < 91) {
    const left = at(89), right = at(91), before = at(88.875), after = at(91.125);
    const t = (degrees - 89) / 2;
    pose = blend(left, right, smooth(t));
    for (let i = 0; i < pose.length; i++) {
      pose[i] += 16 * t * (1 - t) * ((1 - t) * (left[i] - before[i]) - t * (after[i] - right[i]));
    }
  } else {
    pose = at(degrees);
  }
  if (frontRelay && finger === 'index' && degrees > 90 && degrees < 126) {
    // As the middle seats, share the released MCP flexion between the PIP
    // and DIP. Compensate the spread to keep the pad in its stroke plane.
    const relief = .22 * smooth((degrees - 90) / 15) * (1 - smooth((degrees - 106) / 20));
    pose[0] -= relief;
    pose[1] += .5 * relief;
    pose[2] += .5 * relief;
    pose[3] -= .36 * relief;
  }
  if (seatedHandoff && finger === 'middle') {
    easeHomeMiddleBend(pose, degrees);
    // Roll clear of the moving back corner as it passes the edge of the pad.
    const approach = smooth((degrees - 84) / 2) * (1 - smooth((degrees - 86.5) / 2.5));
    const loaded = smooth((degrees - 92) / 2) * (1 - smooth((degrees - 95.5) / 2.5));
    pose[1] += .0014 * approach;
    pose[5] -= .00095 * approach + .0019 * loaded;
  }
  const withdraw = finger === 'middle' ? unloaded : 0;
  if (returning <= 0) return withdrawOuterMiddle(pose, home, withdraw, 0);

  if (upperRelay && finger === 'index') {
    // Keep the clearance delay for an interrupted handoff. Once the outer
    // layer has coasted to rest, the index can continue its return immediately.
    const delay = upperRelay === 'outer' ? .054 * (1 - smooth((degrees - release) / (180 - release))) : .054;
    const time = Math.max(0, (returning - delay) / (1 - delay));
    const tucked = smooth((degrees - 90) / 30);
    const t = upperRelay === 'outer' ? time + (outerIndexReturnProgress(time) - time) * tucked : time;
    // Slow the long, initial part of the arc and settle on the grip with zero velocity.
    const travel = smooth(t * (.72 + .28 * t * t));
    // After unloading the fingertip, merge into the clearance pose that
    // uncurls around the back edge on the way to the original grip.
    const unload = tucked * smooth(t / .26);
    const clearancePose = upperRelay === 'outer'
      ? blend(outerIndexUnload, upperIndexClearance, smooth((t - .4) / .32))
      : upperIndexClearance;
    const result = blend(blend(pose, clearancePose, unload), home, travel);
    const clearance = 4 * travel * (1 - travel);
    // Uncurl around the stationary back corner as the middle finger returns.
    const corner = smooth((t - .44) / .26);
    result[0] -= (.23713 + .01627 * corner) * clearance;
    result[1] -= (.14391 - .02251 * corner) * clearance;
    result[3] += (.08947 - .00917 * corner) * clearance;
    result[5] -= (.01663 + .01557 * corner) * clearance;
    result[6] += (.04799 - .01029 * corner) * clearance;
    return result;
  }

  // Middle returns first; index waits outside its swept volume, then returns.
  if (frontRelay && finger === 'index' && returning > .84) {
    // Remain behind the thumb until the final clearance arc. Arrive at its
    // tightest bend a little earlier, then give the tip time to settle.
    if (returning < .91) {
      const u = (returning - .84) / .07;
      returning = .84 + .09 * smooth(u) + .07 * u * (1 - u) * ((1 - u) - .65 * u);
    } else {
      const u = (returning - .91) / .09;
      returning = .93 + .07 * smooth(u) + .09 * .65 * u * (1 - u) ** 2;
    }
  }
  const t = double
    ? finger === 'middle' ? Math.min(1, returning / .65) : Math.max(0, (returning - .65) / .35)
    : returning;
  const result = blend(pose, home, smooth((t - FRONT_INDEX_CLEARANCE_END) / .65));
  const clearance = smooth(t / FRONT_INDEX_CLEARANCE_END) * (1 - smooth((t - .8) / .2));
  result[3] += (finger === 'middle' ? .14 : .16) * clearance;
  if (finger === 'index') result[6] += .14 * clearance;
  // Clear the parked index before returning across it, without parking it farther away.
  if (finger === 'middle') result[0] -= .6 * smooth(t / .35) * (1 - smooth((t - .6) / .4));
  const tail = Math.max(0, Math.min(1, (t - .8) / .2));
  const lift = Math.sin(Math.PI * tail);
  result[0] -= .1 * (outerRelay && finger === 'middle' ? lift * lift : lift);
  if (frontRelay) {
    const weight = smooth((degrees - 90) / 90);
    if (finger === 'middle' || returning > .65) alignFrontRelayReturn(finger, returning, weight, result);
    if (finger === 'index') {
      // Unfold the index past the resting thumb and around the front edge.
      result[0] -= .014 * weight * smooth((returning - .72) / .045) * (1 - smooth((returning - .99) / .01));
      if (returning > .65 && returning < .85 && degrees > 130) {
        // The middle is already clear. Open the metacarpal directly from its
        // parked pose, then join the shared path past the thumb and front edge.
        const parked = turningPose(finger, frontIndexAngle(degrees, 0), double, home, upperRelay, frontRelay);
        const travel = smooth((returning - .65) / .185);
        // Open and unwind the MCP together. The finger hinges and palm can
        // follow the longer path outside the thumb without holding the MCP bent.
        const opening = smooth((returning - .65) / .11);
        const direct = blend(parked, frontIndexBesideThumb, travel);
        for (const channel of [0, 3, 4]) {
          direct[channel] = parked[channel] + (frontIndexBesideThumb[channel] - parked[channel]) * opening;
        }
        // From the shallower tuck, pass the front edge with a small sideways
        // arc instead of flexing either finger hinge farther.
        direct[3] += .07 * 4 * travel * (1 - travel);
        const entry = smooth((returning - .65) / .018);
        const exit = smooth((returning - .81) / .04);
        return blend(result, direct, smooth((degrees - 130) / 50) * entry * (1 - exit));
      }
    }
  }
  return withdrawOuterMiddle(result, home, withdraw, returning);
}
