import type { TurnResponse } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { SIM_TICKS_PER_SECOND } from '@cuberoot/puzzle-render-core/support/sim-timing';
import type { FactoryChoice } from '../../factorySelection';
import { inner, isCut, response, tracks, type Stroke, type Layer } from './tracks';

export const rad = Math.PI / 180;
export const frameMs = 1000 / 120;
export type Pair<T> = [T, T];
export const degrees = (r: number) => Math.round(r / rad * 10) / 10 + '°';
export const pitch = (sample: Trial) => Math.round(sample.response.step / rad);

type Trace = {
  time: number;
  /** Layer angle in notation coordinates, radians. For a cut, this is
   * the stroke supplied to the same contact solver used for hand turns. */
  at: (ms: number) => number;
  target?: number;
  assist?: boolean;
  contact?: { previous: Layer; offset: number; limit: number; allowed: boolean };
};

export type Trial = Trace & { layer: Layer; choice: FactoryChoice; response: TurnResponse };
const hold = (value: number): Trace => ({ time: 0, at: () => value });

/** Same settle clock and easing as CubeGroup.twist, independent of TPS. */
function settle(path: TurnResponse, angle: number, target: number) {
  const delta = target - angle;
  const time = Math.abs(delta) < 1e-6 ? 0 : path.duration(Math.abs(delta) / path.step) * 1000 / SIM_TICKS_PER_SECOND;
  return { time, target, at: (ms: number) => time ? angle + delta * path.spring(ms / time) : target };
}

function release(path: TurnResponse, degrees: number): Trace {
  const angle = degrees * rad;
  // Test from the exact physical pose, with no flick or finger bias.
  // Uncaptured poses remain where released, as with Hold partial turn.
  const target = path.capture(angle);
  if (target == null) return hold(angle);
  const assist = Math.abs(target - angle) / rad > path.rangeDegrees + 1e-8;
  return { ...settle(path, angle, target), assist };
}

function freeSpin(path: TurnResponse, revs: number): Trace {
  // Diagnostic estimate only. The main player models short flicks and
  // deliberately caps coast at part of one step. For several revolutions
  // integrate dω/dt = -(ω + breakaway)/τ, then use the real seat response.
  const speed = Math.abs(revs) * 2 * Math.PI;
  const tau = path.duration(1) / SIM_TICKS_PER_SECOND;
  const brake = path.flick;
  const until = tau * Math.log1p(speed / brake);
  const angle = (seconds: number) => Math.sign(revs) * (
    tau * (speed + brake) * -Math.expm1(-seconds / tau) - brake * seconds);
  const end = angle(until);
  const seat = settle(path, end, path.release(end, 0));
  const coast = until * 1000;
  const time = coast + seat.time;
  return { ...seat, time,
    at: ms => ms >= time ? seat.target : ms < coast ? angle(ms / 1000) : seat.at(ms - coast) };
}

function corner(choice: FactoryChoice, incoming: TurnResponse, stroke: Stroke): Trace {
  const [previous, next] = stroke.path.split(' ');
  const step = incoming.step;
  const outgoing = response(choice, previous);
  // At zero use a vanishing signed offset so forward and reverse remain
  // distinct in the readout. M uses L's handedness, handled by the stage.
  const offset = (stroke.mode === 'forward' ? -1 : 1) * stroke.amount * rad;
  const error = offset || (stroke.mode === 'forward' ? -1e-10 : 1e-10);
  const pair = inner(previous) !== inner(next) ? 'mixed' : undefined;
  const a = outgoing.cut(error, 1, pair), b = incoming.cut(error, 1, pair);
  const contact = { previous, offset, limit: Math.min(a.limit, b.limit), allowed: a.allowed && b.allowed };
  if (!contact.allowed) return { ...hold(0), contact, time: 280 };
  const load = Math.min(1.5, (a.load + b.load) / 2);
  // Feed both samples the same 65° hand stroke. Respect contact load
  // until it clears the shoulder, then let the selected magnets settle.
  const press = 280;
  const hand = (ms: number) => {
    const raw = 65 * rad * (.5 - .5 * Math.cos(Math.PI * ms / press));
    const angle = raw / (1 + .55 * load * Math.exp(-raw * 3));
    return load && angle < step / 2 ? angle : incoming.drag(angle);
  };
  const finish = settle(incoming, hand(press), step);
  const time = press + finish.time;
  return { ...finish, contact, time,
    at: ms => ms >= time ? finish.target : ms < press ? hand(ms) : finish.at(ms - press) };
}

export function trial(choice: FactoryChoice, stroke: Stroke): Trial {
  const layer = isCut(stroke.mode) ? stroke.path.split(' ')[1] : stroke.layer;
  const path = response(choice, layer);
  const trace = isCut(stroke.mode) ? corner(choice, path, stroke)
    // A commanded turn isolates the spring even outside magnetic capture.
    : stroke.mode === 'rebound' ? settle(path, stroke.amount * rad, path.step)
    : stroke.mode === 'gears' ? settle(path, 0, stroke.amount * path.step)
    : stroke.mode === 'spin' ? freeSpin(path, stroke.amount) : release(path, stroke.amount);
  return { ...trace, response: path, choice, layer };
}

export function rebound(t: Trial) {
  const result = { peak: 0, frame: 0, arrival: 0 };
  if (t.target == null) return result;
  const end = t.target;
  const sign = Math.sign(end - t.at(0));
  // A peak in the readout can be revisited on the exact plotted frame.
  for (let i = 1; i <= Math.ceil(t.time / frameMs); i++) {
    const past = sign * (t.at(i * frameMs) - end);
    if (!result.arrival && past >= 0) result.arrival = i;
    if (past > result.peak) {
      result.peak = past;
      result.frame = i;
    }
  }
  return result;
}

/** Start inside at least one capture window, ideally between the two
 * thresholds. A tiny control change must not move the user's test angle. */
export function preset(choices: Pair<FactoryChoice>, test?: Omit<Stroke, 'amount'>): Stroke {
  const { modes, layers, paths } = tracks(choices[0].product.event);
  const compareSlice = choices.every(c => c.hardware.id === 'sq1-estar' && c.hardware.controls.cap === 2)
    && choices[0].hardware.cap !== choices[1].hardware.cap;
  const basis = test ?? { mode: modes[0], layer: compareSlice ? '/' : layers[0], path: paths[0] ?? '' };
  const { mode, path, layer } = basis;
  if (mode === 'gears') return { ...basis, amount: 3 };
  if (mode === 'rebound') return { ...basis, amount: 0 };
  if (mode === 'spin') return { ...basis, amount: 8 };
  const span = choices.map(choice => {
    if (isCut(mode)) return trial(choice, { ...basis, amount: 0 }).contact!.limit / rad;
    const r = response(choice, layer);
    return Math.min(r.step / rad / 2 - 1, Math.max(r.assistDegrees, r.rangeDegrees));
  });
  const midpoint = (span[0] + span[1]) / 2;
  if (isCut(mode)) {
    const gan = choices.every(c => c.hardware.id === '333-gan16');
    const amount = gan ? (mode === 'forward' ? (path === 'U R' ? 46 : 39) : (path === 'U R' ? 23 : 21))
      : Math.floor(midpoint);
    return { ...basis, amount };
  }
  const seat = Math.round(response(choices[0], layer).step / rad);
  return { ...basis, amount: Math.round((seat - midpoint) * 10) / 10 };
}

export function limits(mode: Stroke['mode'], t: Trial) {
  if (isCut(mode)) return { min: 0, max: mode === 'forward' ? 65 : 45 };
  if (mode === 'spin') return { min: -12, max: 12 };
  if (mode === 'gears') return { min: -6, max: 6 };
  if (mode === 'rebound') return { min: 0, max: pitch(t) - 1 };
  const max = 1.5 * pitch(t);
  return { min: -max, max };
}
