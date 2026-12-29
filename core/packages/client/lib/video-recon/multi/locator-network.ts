import type { PixelFrame } from './types';
import kernel from './locator-simd.generated.json';

interface Weights {
  width: number;
  layers: { kernel: number; stride: number; scale: number[]; bias: number[]; data: string }[];
}

const lookup = (v: number) => v / 127.5 - 1;

// Each feature map includes a one-pixel zero border. Preserve aspect ratio
// with neutral padding, mapping pixel centres to pixel centres.
function prepare(
  {width, height, data}: PixelFrame, input: Float32Array, side: number, scale: number, left: number, top: number,
) {
  const endY = Math.min(side, top + height / scale - .5), endX = Math.min(side, left + width / scale - .5);
  input.fill(0);
  for (let y = Math.max(0, Math.ceil(top - .5)); y < endY; y++) {
    const fy = Math.max(0, (y + .5 - top) * scale - .5);
    const row = Math.floor(fy), dy = fy - row;
    const next = (Math.min(row + 1, height - 1) - row) * width * 4;
    for (let x = Math.max(0, Math.ceil(left - .5)); x < endX; x++) {
      const fx = Math.max(0, (x + .5 - left) * scale - .5);
      const col = Math.floor(fx), dx = fx - col;
      const step = col + 1 < width ? 4 : 0;
      const src = (row * width + col) * 4;
      const dst = ((y + 1) * (side + 2) + x + 1) * 3;
      for (let c = 0; c < 3; c++) {
        const i = src + c;
        const a = data[i] + (data[i + step] - data[i]) * dx;
        const b = data[i + next] + (data[i + next + step] - data[i + next]) * dx;
        input[dst + c] = lookup(a + (b - a) * dy);
      }
    }
  }
}

/** Fused Conv + BatchNorm weights. Quantization is per output channel.
 * Decode once per worker and group four outputs for contiguous inner loops. */
function unpack(model: Weights, channels: number) {
  let width = model.width;
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(channels) || channels < 1 || !model.layers.length) {
    throw new Error('Invalid locator dimensions');
  }
  const input = new Float32Array((width + 2) ** 2 * channels);
  const layers = model.layers.map(({kernel, stride, scale, bias, data}) => {
    const bytes = atob(data);
    const out = bias.length;
    const n = kernel * kernel * channels;
    // Both backends address one zero-padded input pixel on each side.
    if (!Number.isInteger(stride) || stride < 1 || width % stride || !Number.isInteger(kernel) ||
        kernel < 1 || kernel > stride + 2 || !out || out % 4 || scale.length !== out || bytes.length !== n * out) {
      throw new Error('Invalid locator weights');
    }
    const w = new Float32Array(n * out);
    let k = 0;
    for (let c = 0; c < out; c += 4) {
      for (let i = 0; i < n; i++) {
        for (let j = c; j < c + 4; j++) {
          const v = bytes.charCodeAt(i * out + j);
          w[k++] = (v >= 128 ? v - 256 : v) * scale[j];
        }
      }
    }
    const size = width / stride;
    const output = new Float32Array((size + 2) ** 2 * out);
    const layer = { channels, width, kernel, stride, bias, w, output, size, out };
    width = size;
    channels = out;
    return layer;
  });
  return {input, layers};
}

function evaluate(source: Float32Array, layer: ReturnType<typeof unpack>['layers'][number]) {
  const { channels, width, kernel, stride, bias, w, output, size, out } = layer;
  const pitch = (width + 2) * channels, row = kernel * channels;
  // 1x1 head and 2x2 pooling convolutions skip the explicit source border.
  const offset = kernel <= 2 ? pitch + channels : 0;
  for (let y = 0; y < size; y++) {
    let dst = ((y + 1) * (size + 2) + 1) * out;
    for (let x = 0; x < size; x++) {
      const start = offset + (y * pitch + x * channels) * stride;
      let k = 0;
      for (let c = 0; c < out; c += 4) {
        let a = bias[c], b = bias[c + 1], d = bias[c + 2], e = bias[c + 3];
        for (let v = 0; v < kernel; v++) {
          const first = start + v * pitch, end = first + row;
          for (let i = first; i < end; i++) {
            const z = source[i];
            a += z * w[k++];
            b += z * w[k++];
            d += z * w[k++];
            e += z * w[k++];
          }
        }
        output[dst++] = kernel !== 1 && a < 0 ? .08 * a : a;
        output[dst++] = kernel !== 1 && b < 0 ? .08 * b : b;
        output[dst++] = kernel !== 1 && d < 0 ? .08 * d : d;
        output[dst++] = kernel !== 1 && e < 0 ? .08 * e : e;
      }
    }
  }
  return output;
}

type Network = ReturnType<typeof unpack>;
type Runner = (populate: (input: Float32Array) => void) => Float32Array;

function scalar(network: Network): Runner {
  return populate => {
    populate(network.input);
    let values: Float32Array = network.input;
    for (const layer of network.layers) values = evaluate(values, layer);
    return values;
  };
}

interface Convolution extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  __heap_base: WebAssembly.Global;
  conv: (...args: number[]) => void;
}

let compiled: WebAssembly.Module | null | undefined;

/** Each instance owns its buffers, so different models can be interleaved.
 * Reuse the same packed float32 weights, with double-precision biases and
 * accumulators. locator-simd.rs keeps the scalar addition order intact. */
function vectorized(network: Network): Runner | undefined {
  if (compiled === null) return;
  try {
    if (!compiled) {
      const bytes = atob(kernel.wasm);
      compiled = new WebAssembly.Module(Uint8Array.from(bytes, c => c.charCodeAt(0)));
    }
    const { memory, __heap_base, conv } = new WebAssembly.Instance(compiled).exports as Convolution;
    let cursor = Number(__heap_base.value);
    const reserve = (bytes: number) => {
      const address = cursor;
      cursor += Math.ceil(bytes / 16) * 16;
      return address;
    };
    const first = reserve(network.input.byteLength);
    let source = first;
    const calls = network.layers.map(({ width, channels, kernel, stride, size, out, w, bias, output }) => {
      const weights = reserve(w.byteLength), biases = reserve(bias.length * 8);
      const target = reserve(output.byteLength);
      const args = [source, target, weights, biases, width, channels, kernel, stride, size, out];
      source = target;
      return args;
    });

    // Finish growing before creating views. The 16 MiB maximum per module
    // is a hard limit. Current networks each use less than 1 MiB.
    const extra = cursor - memory.buffer.byteLength;
    if (extra > 0) memory.grow(Math.ceil(extra / 65536));
    const input = new Float32Array(memory.buffer, first, network.input.length);
    for (const [i, { w, bias }] of network.layers.entries()) {
      new Float32Array(memory.buffer, calls[i][2], w.length).set(w);
      new Float64Array(memory.buffer, calls[i][3], bias.length).set(bias);
    }
    const result = new Float32Array(memory.buffer, source, network.layers.at(-1)!.output.length);
    return populate => {
      populate(input);
      for (const args of calls) conv(...args);
      return result;
    };
  } catch {
    // Some browsers disable WebAssembly, SIMD instructions or executable
    // code under CSP. Do not retry compilation on every model or frame.
    compiled = null;
  }
}

/** One set of reusable feature maps per model and worker. Consume the result
 * synchronously, as the next frame will overwrite all intermediate buffers. */
export function createFeatureNetwork(model: Weights, channels: number) {
  let run: Runner | undefined;
  return (populate: Parameters<Runner>[0]) => {
    if (!run) {
      const network = unpack(model, channels);
      run = vectorized(network) ?? scalar(network);
    }
    return run(populate);
  };
}

export function createNetwork(model: Weights) {
  const infer = createFeatureNetwork(model, 3);
  return (frame: PixelFrame, scale: number, left: number, top: number) =>
    infer(input => prepare(frame, input, model.width, scale, left, top));
}
