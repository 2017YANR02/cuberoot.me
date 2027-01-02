import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';
import type { PuzzleGeometry } from '../geometry';

type Operations = 'corners' | 'interpolate' | 'trajectory' | 'replay' | 'mask' | 'calibrate';
type Library = Record<Operations | 'reserve', (...params: number[]) => number> & { memory: WebAssembly.Memory };
let ready: Promise<Kernel> | undefined;
export function loadKernel() {
  return (ready ??= (async () => {
    const response = await fetch(VIDEO_RECON_ASSETS + 'nxn/kernel.wasm');
    if (!response.ok) throw Error('Missing reconstruction kernel');
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
    return new Kernel(instance.exports as Library);
  })());
}

export class Kernel {
  constructor(private readonly wasm: Library) {}

  run<T extends Uint8Array | Uint16Array | Int32Array | Uint32Array | Float32Array>(
    op: Operations,
    input: ArrayBufferView,
    output: T,
    ...args: number[]
  ): T {
    const lib = this.wasm;
    const p = lib.reserve(input.byteLength);
    new Uint8Array(lib.memory.buffer, p, input.byteLength).set(
      new Uint8Array(input.buffer, input.byteOffset, input.byteLength),
    );
    const q = lib[op](...args);
    new Uint8Array(output.buffer, output.byteOffset, output.byteLength).set(
      new Uint8Array(lib.memory.buffer, q, output.byteLength),
    );
    return output;
  }

  // Batch consecutive turns, stopping before each shape-dependent legality test.
  play(puzzle: PuzzleGeometry, tokens: string[], state: Uint8Array = puzzle.solved) {
    const turns = new Map(puzzle.turns.map((t) => [t.token, t]));
    const n = state.length;
    const stack = new Uint16Array((1 + Math.min(128, tokens.length)) * n);
    let used = 0;
    const flush = () => {
      if (!used) return;
      stack.set(state);
      state = this.run('replay', stack.subarray(0, (1 + used) * n), new Uint8Array(n), n, used);
      used = 0;
    };
    for (const token of tokens) {
      const turn = turns.get(token);
      if (!turn || turn.to.length !== n) throw new RangeError('Unknown turn ' + token);
      if (turn.legal || used === 128) flush();
      if (turn.legal && !turn.legal(state)) throw new RangeError('Blocked turn ' + token);
      stack.set(turn.to, ++used * n);
    }
    flush();
    return state;
  }
}
