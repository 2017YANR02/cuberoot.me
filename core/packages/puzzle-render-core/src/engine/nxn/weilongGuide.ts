import { Matrix3, Vector3, type Matrix4 } from 'three';
import { tweenClock } from '../tweener';
import type Cube from './cube';
import { TwistAction, TwistNode } from './twister';

export const WEILONG_LIGHTS = ['guide', 'white', 'breathing', 'off'] as const;
export type WeiLongLight = typeof WEILONG_LIGHTS[number];

type Step = { axis: number; side: number; turns: number };
interface Prompt {
  step?: Step;
  start: number;
  animate: boolean;
  practice?: { remaining: Step[]; undo: TwistAction[]; history: string; wrong?: Step };
}
const prompts = new WeakMap<Cube, Prompt>();
const axes = ['x', 'y', 'z'];
const quarter = Math.PI / 2;

function outerStep(cube: Cube, action: TwistAction): Step | undefined {
  const slices = cube.table.convert(action);
  if (slices.length !== 1 || slices[0].group.layer === 1) return;
  const slice = slices[0];
  const turns = slice.twist % 4;
  return { axis: axes.indexOf(slice.group.axis), side: slice.group.layer - 1,
    turns: Math.abs(turns) === 3 ? -Math.sign(turns) : turns };
}

/** Recognise the printed MY8336 shortcuts before history combines adjacent
 * turns. Only feed physical input and keypad moves, never seeks or setup.
 * Count five full revolutions of the original green/blue centre, even after
 * reorienting the whole puzzle. The pause thresholds are simulator choices. */
export function weiLongShortcuts(cube: Cube) {
  let last = -Infinity, revolutions = 0;
  const pattern: number[] = [];
  return (action: TwistAction, mode: WeiLongLight, now = tweenClock()): WeiLongLight | undefined => {
    const moves = cube.table.convert(action);
    const move = moves.length === 1 ? moves[0] : undefined;
    const dt = now - last;
    last = now;
    if (!move || move.group.layer === 1 || !move.twist) {
      pattern.length = revolutions = 0;
      return;
    }
    const side = move.group.layer - 1, axis = axes.indexOf(move.group.axis);
    const count = move.twist * side;
    const center = cube.cubelets.get(13 + side * 3 ** axis)?.initial;
    if (dt > 780 || count < 0 || (center !== 4 && center !== 22) || Math.sign(revolutions) !== Math.sign((center ?? 13) - 13)) {
      revolutions = 0;
    }
    if (count > 0 && (center === 4 || center === 22)) {
      revolutions += center === 22 ? count : -count;
      if (Math.abs(revolutions) >= 20) {
        pattern.length = revolutions = 0;
        if (center === 4) return mode === 'off' ? 'guide' : 'off';
        if (mode !== 'off') return mode === 'white' ? 'guide' : 'white';
        return;
      }
    }
    // (U R U' R')6 works in either grip. Match the face pair in the
    // player's frame, allowing a rotated hold and the inverse sequence.
    if (dt > 2800 || Math.abs(count) !== 1 || mode === 'off') pattern.length = 0;
    if (Math.abs(count) !== 1 || mode === 'off') return;
    const face = 1 + 2 * axis + Number(side > 0);
    pattern.push(face * count);
    if (pattern.length < 24) return;
    const [a, b] = pattern;
    const pair = [a, b, -a, -b];
    if (a > 0 && b > 0 && Math.ceil(a / 2) !== Math.ceil(b / 2)
      && pattern.every((turn, i) => turn === pair[i % 4])) {
      pattern.length = 0;
      return mode === 'breathing' ? 'guide' : 'breathing';
    }
    pattern.shift();
  };
}

/** Physical turns during a paused outer-face cue belong to that step.
 * Keep the original algorithm intact while the player does the second
 * quarter of a half turn, or backs out of one or more mistaken turns. */
export function practiceWeiLong(cube: Cube, action: TwistAction) {
  const p = prompts.get(cube);
  if (!p?.animate || !p.step) return;
  const actual = outerStep(cube, action);
  if (!actual?.turns) return;
  const remaining = p.practice?.remaining ?? [p.step];
  const expected = remaining[remaining.length - 1];
  const same = actual.axis === expected.axis && actual.side === expected.side;
  const difference = (expected.turns - actual.turns) % 4;
  let error = false;
  if (!same) {
    error = true;
    remaining.push({ ...actual, turns: -actual.turns });
  } else if (difference) {
    error = Math.abs(expected.turns) !== 2;
    remaining[remaining.length - 1] = { ...expected,
      turns: Math.abs(difference) === 3 ? -Math.sign(difference) : difference };
  } else remaining.pop();
  p.start = tweenClock();
  cube.dirty = true;
  if (!remaining.length) {
    p.practice = undefined;
    return 'complete';
  }
  const undo = p.practice?.undo ?? [];
  undo.push(new TwistAction(action.sign, !action.reverse, action.times));
  p.practice = { remaining, undo, history: cube.history.exp, wrong: error ? actual : undefined };
  return 'pending';
}

/** Rewind only the uncommitted part of this step before transport controls
 * take over. A seek or setup may have already replaced the history. */
export function cancelWeiLongPractice(cube: Cube) {
  const p = prompts.get(cube);
  if (!p?.practice) return;
  const { undo, history } = p.practice;
  p.practice = undefined;
  if (cube.history.exp !== history) return;
  for (let i = undo.length - 1; i >= 0; i--) cube.twister.twist(undo[i], true, true);
}

/** The player owns the formula and its playhead. Only the pending outer
 * layer is carried to the light module, in the puzzle's logical frame. */
export function cueWeiLong(cube: Cube, action?: TwistAction, animate = true) {
  const step = action && outerStep(cube, action);
  const prompt = { step, start: tweenClock(), animate };
  prompts.set(cube, prompt);
  cube.dirty = true;
  return () => {
    if (prompts.get(cube) !== prompt) return;
    cancelWeiLongPractice(cube);
    prompts.delete(cube);
    cube.dirty = true;
  };
}

// Project the four LEDs into the face being turned. First comes its upper
// left corner, then proceed along the requested arc. Positive group angles
// correspond to clockwise turns on the three positive faces.
function lampIndex(p: Vector3, { axis, side, turns }: Step) {
  const right = axis === 0 ? -p.z * side : axis === 1 ? p.x : p.x * side;
  const up = axis === 1 ? -p.z * side : p.y;
  const i = up > 0 ? right < 0 ? 0 : 1 : right > 0 ? 2 : 3;
  return side * turns > 0 ? i : (4 - i) % 4;
}

export class WeiLongGuide {
  readonly lights = Array.from({ length: 8 }, () => new Vector3());
  readonly frame = new Matrix3();
  private readonly direction = new Vector3();
  private solved?: boolean;
  private wasSolved?: boolean;
  private mode: WeiLongLight = 'guide';
  private modeStart = 0;
  private finish = -Infinity;
  private timer?: number;
  private due = Infinity;
  private setup = '';
  private initial: TwistAction[] = [];
  private recorded?: string;
  private backtrack?: Step;
  private readonly reduce = typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  dispose() {
    if (this.timer !== undefined) window.clearTimeout(this.timer);
    this.timer = undefined;
  }

  // In between LED transitions the scene can sleep. A hidden or unmounted
  // view that is not drawn will never queue another frame.
  private wake(cube: Cube, ms: number) {
    const due = tweenClock() + ms;
    if (this.timer !== undefined) {
      if (this.due <= due) return;
      window.clearTimeout(this.timer);
    }
    this.due = due;
    this.timer = window.setTimeout(() => {
      this.timer = undefined;
      cube.dirty = true;
    }, Math.max(1, Math.ceil(ms)));
  }

  // Setup is stored separately from later turns. Cancel across that
  // boundary too, so undoing the last scramble face reveals the previous
  // one instead of asking the player to redo the turn just completed.
  private inverseCue(cube: Cube) {
    const { init, exp, list } = cube.history;
    if (init !== this.setup) {
      this.setup = init;
      this.initial = init ? new TwistNode(init).parse() : [];
      this.recorded = undefined;
    }
    if (this.recorded === exp) return this.backtrack;
    this.recorded = exp;
    const steps: Step[] = [];
    const append = (action: TwistAction) => {
      const move = outerStep(cube, action);
      if (!move) {
        // A single four-lamp arc cannot represent a slice or a rotation.
        steps.length = 0;
        return;
      }
      const last = steps.at(-1);
      if (last && last.axis === move.axis && last.side === move.side) {
        move.turns = (last.turns + move.turns) % 4;
        if (Math.abs(move.turns) === 3) move.turns = -Math.sign(move.turns);
        steps.pop();
      }
      if (move.turns) steps.push(move);
    };
    this.initial.forEach(append);
    list.forEach(append);
    this.backtrack = steps.pop();
    if (this.backtrack) this.backtrack.turns *= -1;
    return this.backtrack;
  }

  setLight(cube: Cube, mode: WeiLongLight = 'guide') {
    if (this.mode === mode) return;
    this.dispose();
    this.mode = mode;
    this.modeStart = tweenClock();
    this.finish = -Infinity;
    this.solved = this.wasSolved = undefined;
    cube.dirty = true;
  }

  update(cube: Cube, pose: Matrix4, isolated: boolean, changed: boolean) {
    if (isolated) this.frame.identity();
    else this.frame.setFromMatrix4(pose).transpose();
    const now = tweenClock();
    if (this.mode !== 'guide') {
      const lamp = this.lights[0];
      if (this.mode === 'white') lamp.set(2.2, 2.32, 2.45);
      else if (this.mode === 'breathing') {
        // MY8336, twYfsBROJAQ 369–397 s. Yellow-green through cyan,
        // violet and red, in about twelve seconds.
        const t = this.reduce ? 0 : (now - this.modeStart) * Math.PI / 6200 - .66;
        const channel = (a: number) => .017 + (.5 + .5 * Math.cos(a)) ** 2;
        lamp.set(channel(t + 2.094), channel(t), channel(t - 2.094))
          .multiplyScalar(1.83 + .6 * Math.cos(3 * t));
        if (!this.reduce) this.wake(cube, 1000 / 30);
      } else lamp.set(0, 0, 0);
      for (let i = 1; i < this.lights.length; i++) this.lights[i].copy(lamp);
      return;
    }
    const prompt = prompts.get(cube);
    const animate = !this.reduce && !!prompt?.animate;
    const reply = prompt?.practice;
    const error = animate && reply?.wrong && now < prompt.start + 130;
    let cue = reply?.remaining.at(-1) ?? prompt?.step;
    let phase = 3;
    let flash = 0;
    let green = 1;
    if (cube.busy) {
      this.finish = -Infinity;
      this.solved = undefined;
      for (const [key, layers] of cube.locks) {
        if (!layers.size || layers.size === cube.order || key === 'a') continue;
        const layer = layers.has(2) ? 2 : layers.has(0) ? 0 : -1;
        if (layer === -1) continue;
        const group = cube.table.groups[key][layer];
        const travel = group.angle / quarter;
        if (Math.abs(travel) < .06 && group.targetAngle == null) continue;
        const axis = axes.indexOf(key), side = layer - 1;
        let turns = group.targetAngle == null ? Math.sign(travel) : Math.round(group.targetAngle / quarter);
        if (Math.abs(turns) === 2 && Math.abs(travel) >= 1) turns = Math.sign(turns);
        if (turns) cue = { axis, side, turns };
        break;
      }
    } else {
      if (this.solved === undefined || changed) {
        this.solved = cube.complete;
        if (this.solved && this.wasSolved === false && !cue) this.finish = now;
        this.wasSolved = this.solved;
      }
      if (!cue && !this.solved) cue = this.inverseCue(cube);
      if (animate && cue && !error) {
        // fjQAVGY9JRo at 553.8 and 581.1 s. Four lamps each stay on
        // for five intervals, followed by a shared dark interval.
        const t = now - prompt.start - (reply?.wrong ? 130 : 0);
        phase = Math.floor(t / 120) % 9;
        this.wake(cube, 120 - t % 120);
      } else if (animate && !cue && this.solved) {
        const elapsed = now - this.finish;
        if (elapsed < 500) {
          // Three blue pulses are visible on both recorded solves.
          flash = elapsed % 200 < 100 ? 1 : -1;
          this.wake(cube, 100 - elapsed % 100);
        } else {
          green = .64 + .55 * Math.cos((now - prompt.start) * Math.PI / 1200);
          this.wake(cube, 1000 / 20);
        }
      }
    }
    if (error) {
      cue = reply.wrong;
      this.wake(cube, prompt.start + 130 - now);
    }
    this.lights.forEach((lamp, i) => {
      lamp.set(0, 0, 0);
      if (!cue) {
        if (!this.solved || flash < 0) return;
        if (flash === 1) lamp.set(.013, .49, 1.6);
        else if (i & 2) lamp.set(.045, .86, .12).multiplyScalar(green);
        return;
      }
      const p = this.direction.set(i & 4 ? 1 : -1, i & 2 ? 1 : -1, i & 1 ? 1 : -1).applyMatrix4(pose);
      if (cue.axis < 0 || cue.side * p.getComponent(cue.axis) <= 0) return;
      if (error) {
        lamp.set(2.56, .004, .001);
        return;
      }
      const age = phase - lampIndex(p, cue);
      if (age < 0 || age >= 5) return;
      if (Math.abs(cue.turns) === 2) lamp.set(.009, .85, 2.43);
      else lamp.set(1.57, 1.67, 1.78);
    });
  }
}
