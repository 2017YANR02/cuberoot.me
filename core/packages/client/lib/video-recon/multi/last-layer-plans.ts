import catalog from './last-layer-catalog.generated.json';
import { rigidOrientations } from './cube-geometry';
import type { Turn } from './geometry';
import { outerActions, reduced } from './grid-readout';

export interface LayerPlan {
  name: string;
  top: string;
  body: string;
  turns: Turn[];
  states: Uint8Array[];
}

const faces = 'URFDLB';
const byName = new Map(outerActions.map(t => [t.token, t]));
const adjustments = ['', 'U', 'U2', "U'"];

export function beforeTurn(state: Uint8Array, turn: Turn) {
  const result = new Uint8Array(state.length);
  for (let i = 0; i < state.length; i++) result[i] = state[turn.to[i]];
  return result;
}

export function layerPlan(name: string, top: string, body: string, turns: Turn[]): LayerPlan {
  const states = new Array<Uint8Array>(turns.length + 1);
  states[turns.length] = reduced.solved;
  for (let i = turns.length - 1; i >= 0; i--) states[i] = beforeTurn(states[i + 1], turns[i]);
  return { name, top, body, turns, states };
}

/** Enumerate grips and the final AUF in physical colour coordinates. The
 * initial AUF is optional and only assigned after observing its own change.
 * When the last turn is opposite the AUF their order is not determined by
 * the two endpoint states, so include both intermediate states. */
export function* layerPlans() {
  for (const grip of rigidOrientations(reduced)) {
    const map = [...faces].map((_, i) => faces[Math.floor(grip.to[9 * i] / 9)]);
    const transform = (token: string) => byName.get(map[faces.indexOf(token[0])] + token.slice(1))!;
    for (const { name, variants } of catalog) for (const variant of variants) {
      const base = variant.split(' '), steps = base.map(transform);
      const body = steps.map(t => t.token).join(' ');
      for (const end of adjustments) {
        const turns = end ? [...steps, transform(end)] : steps;
        yield layerPlan(name, map[0], body, turns);
        if (end && base.at(-1)![0] === 'D') {
          const alternate = [...steps.slice(0, -1), transform(end), steps.at(-1)!];
          yield layerPlan(name, map[0], body, alternate);
        }
      }
    }
  }
}
