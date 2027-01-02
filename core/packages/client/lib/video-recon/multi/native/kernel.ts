import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';
import type { SpanEvidence } from '../evidence';
import type { PuzzleGeometry } from '../geometry';

type Operations = 'corners' | 'interpolate' | 'trajectory' | 'replay' | 'mask' | 'calibrate';
type Library = Record<Operations | 'advance' | 'reserve', (...params: number[]) => number> & { memory: WebAssembly.Memory };
let ready: Promise<Kernel> | undefined;
export function loadKernel() {
  return (ready ??= (async () => {
    const response = await fetch(VIDEO_RECON_ASSETS + 'nxn/kernel.wasm');
    if (!response.ok) throw Error('Missing reconstruction kernel');
    return Kernel.fromBytes(await response.arrayBuffer());
  })());
}

export class Kernel {
  private constructor(private readonly wasm: Library) {}

  static async fromBytes(bytes: BufferSource) {
    const { instance } = await WebAssembly.instantiate(bytes);
    return new Kernel(instance.exports as Library);
  }

  // Send a whole frontier at once. The only shape-dependent rule is evaluated
  // by its owning puzzle (e.g. Square-1's slice), in either search direction.
  advance(
    paths: readonly { score: number; state: Uint8Array }[],
    span: SpanEvidence,
    backwards: boolean,
    width: number,
    allowHold: boolean,
  ) {
    const { choices, hold, colors } = span;
    const n = hold.length / colors;
    const batch = paths.length;
    let length = hold.length + batch * (1 + n);
    for (const { turn, slots } of choices) {
      length += 3 + (turn.legal ? batch : 0) + slots.length + n + hold.length;
    }
    const lib = this.wasm;
    const offset = lib.reserve(length * Float64Array.BYTES_PER_ELEMENT);
    const input = new Float64Array(lib.memory.buffer, offset, length);
    let pos = 0;
    const write = (values: ArrayLike<number>) => {
      input.set(values, pos);
      pos += values.length;
    };
    write(hold);
    for (const path of paths) {
      input[pos++] = path.score;
      write(path.state);
    }
    for (const { turn, slots, forward, reverse, penalty } of choices) {
      input[pos++] = penalty;
      input[pos++] = Number(!!turn.legal);
      input[pos++] = slots.length;
      if (turn.legal) for (const path of paths) input[pos++] = Number(turn.legal(path.state));
      write(slots);
      write(turn.to);
      write(backwards ? reverse : forward);
    }
    if (pos !== length) throw Error('Inconsistent sticker projection');
    const ptr = lib.advance(length, n, colors, batch, choices.length, width, +backwards, +allowHold);
    // advance can grow WASM memory. Read from the new view and copy states
    // before the next call reuses the output buffer.
    const out = new Float64Array(lib.memory.buffer, ptr, 2 + width * (5 + n));
    const next = [];
    for (let i = 0, row = 2; i < out[1]; i++, row += 5 + n) {
      next.push({
        parent: out[row],
        turn: choices[out[row + 1] - 1]?.turn,
        score: out[row + 2],
        gain: out[row + 3],
        margin: out[row + 4],
        state: new Uint8Array(out.subarray(row + 5, row + 5 + n)),
      });
    }
    return { total: out[0], next };
  }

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
