import Cube from './nxn/cube';
import { TwistAction } from './nxn/twister';
import HandsRig, { handCurves } from './hands/handsRig';
import { frameBatch, handClock, handFrameMs } from './handClock';
import { handMotion, restoreHandGrips } from '../handMotion';
import { planCoaxialPlayback } from '../coaxialPlayback';
import type { Request, Response, TurnCommand } from './handStream';

// All solver state belongs to this worker. The visible cube and the UI
// advance only when their matching corrected hand frame is displayed.
const hands = new HandsRig('both', false, true);
hands.setEnabled(true);
const idle = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
hands.attachCube({ order: 3, table: { groups: { x: idle(), y: idle(), z: idle() } }, twister: {} });
const loaded = hands.readyForPlayback().then(() => true, () => false);
const send = (message: Response, transfer: Transferable[] = []) => self.postMessage(message, { transfer });
let current = 0, consumed = 0;
let resume: (() => void) | undefined;

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  if (data.id < current) return;
  resume?.();
  resume = undefined;
  if ('consumed' in data) {
    consumed = data.consumed;
    return;
  }
  consumed = 0;
  const id = current = data.id;
  if (!data.input) return;
  let cube: Cube | undefined;
  try {
    if (!await loaded) throw new Error('Hand loading failed');
    if (id !== current) return;
    const { items, written, start, framesPerBeat, relay, stickerSurfaceHeight } = data.input;
    // Structured clone copies fields but not TwistAction.value's getter.
    for (const list of [items, written]) for (const item of list) {
      if (item.kind === 'move') Object.setPrototypeOf(item.action, TwistAction.prototype);
    }
    const strokes = planCoaxialPlayback(items, written);
    const source = cube = new Cube(3, false, { useStackKernel: false });
    const { x, y, z } = source.table.groups;
    hands.attachCube({ order: 3, instancedRenderer: { stickerSurfaceHeight },
      table: { groups: { x, y, z } }, twister: source.twister });
    hands.setLibraryRelay(relay);
    const world = { hands };
    restoreHandGrips(world, source, items, start, strokes);
    const surface = hands.playbackSurface();
    if (!surface) throw new Error('No hand geometry');
    const motion = handMotion(world, items, strokes, true, false);
    let step = start, done = false;
    let commands: TurnCommand[] = [];
    source.twister.onTimedTurn = (action, ticks, easing, direction) => {
      const curve = typeof easing === 'string' ? easing
        : (Object.keys(handCurves) as (keyof typeof handCurves)[]).find(key => handCurves[key] === easing);
      if (!curve) throw new Error('Unregistered stroke curve');
      commands.push({ action: action.value, ticks, curve, direction });
    };
    const advance = handClock(hands, source, ticks => {
      if (step === items.length) {
        if (hands.finishingPlayback) return;
        done = true;
        return false;
      }
      const move = motion.next(source, step, ticks);
      if (!move) return;
      if ('problem' in move) {
        send({ id, problem: move.problem });
        done = true;
        return false;
      }
      step = move.end;
      commands.push({ step, pair: !!move.pair, push: !!move.push });
    }, framesPerBeat, ticks => commands.push(ticks));

    let sent = 0, lastYield = performance.now(), lastStep = step, idleFrames = 0;
    while (current === id && !done) {
      advance(handFrameMs);
      if (step !== lastStep || source.busy) idleFrames = 0;
      else if (++idleFrames > 180) throw new Error('Stalled hand motion');
      lastStep = step;
      const pose = surface.read();
      send({ id, pose, commands, done }, [pose.pose.buffer, pose.skin.buffer]);
      commands = [];
      if (!done && ++sent - consumed >= 3 * frameBatch) {
        await new Promise<void>(resolve => { resume = resolve; });
        lastYield = performance.now();
      } else if (performance.now() - lastYield > 35) {
        await new Promise(resolve => setTimeout(resolve, 0));
        lastYield = performance.now();
      }
    }
  } catch (error) {
    send({ id, error: String(error) });
  } finally {
    cube?.dispose();
  }
};
