import { expect, it, vi } from 'vitest';

const network = () => import('@/lib/video-recon/multi/locator-network');

// Six output pixels exercise the four-pixel SIMD path and the tail.
// Uneven biases and signed coefficients expose early float32 rounding.
function layer(kernel: number, stride: number, channels: number, count: number) {
  const bytes = Uint8Array.from({ length: kernel * kernel * channels * count }, (_, i) => (37 * i + 73) % 253);
  return {
    kernel, stride, data: btoa(String.fromCharCode(...bytes)),
    scale: Array.from({ length: count }, (_, i) => (i + 1) / 8113),
    bias: Array.from({ length: count }, (_, i) => Math.sin(i) / 7),
  };
}

const model = {
  width: 12, layers: [layer(4, 2, 3, 8), layer(3, 1, 8, 12), layer(2, 2, 12, 4), layer(1, 1, 4, 8)],
};
const bits = (a: Float32Array) => new Uint32Array(a.buffer, a.byteOffset, a.length);
const pattern = (seed: number) => (a: Float32Array) => {
  for (let y = 1; y <= 12; y++) for (let x = 1; x <= 12; x++) {
    for (let c = 0; c < 3; c++) a[3 * (x + 14 * y) + c] = Math.cos(x + y * x * c + seed);
  }
};

it('matches the scalar fallback bit for bit and keeps different models isolated', async () => {
  vi.resetModules();
  const normal = await network();
  const first = normal.createFeatureNetwork(model, 3), second = normal.createFeatureNetwork(model, 3);
  const live = bits(first(pattern(1))), saved = live.slice();
  second(pattern(2));
  expect(live).toEqual(saved);

  vi.resetModules();
  const restricted = await network();
  const fallback = restricted.createFeatureNetwork(model, 3);
  try {
    vi.stubGlobal('WebAssembly', undefined);
    expect(bits(fallback(pattern(1)))).toEqual(saved);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
  for (const seed of [7, -18, 0]) expect(bits(first(pattern(seed)))).toEqual(bits(fallback(pattern(seed))));
});

it('rejects fractional output dimensions or windows beyond the zero border before inference', async () => {
  const { createFeatureNetwork } = await network();
  const invalid = [{ ...model, width: 11 }, { width: 12, layers: [layer(4, 1, 3, 8)] }];
  for (const weights of invalid) expect(() => createFeatureNetwork(weights, 3)(pattern(0))).toThrow(/weights/);
});
