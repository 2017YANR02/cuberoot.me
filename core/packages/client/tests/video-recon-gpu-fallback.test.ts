import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.doUnmock('onnxruntime-web/webgpu');
  vi.doUnmock('@/lib/video-recon/engine/model-cache');
});

async function boot(fault: 'graph' | 'device' | 'initialization') {
  const scope = {
    postMessage: vi.fn(),
    onmessage: undefined as unknown as (event: { data: unknown }) => Promise<void>,
  };
  const resources: { destroy: ReturnType<typeof vi.fn> }[] = [];
  const lost = Promise.withResolvers<{message: string}>();
  const resource = () => {
    const item = { destroy: vi.fn(), createView() {} };
    resources.push(item);
    return item;
  };
  const device = {
    lost: lost.promise,
    createComputePipelineAsync: () => ({ getBindGroupLayout() {} }),
    createShaderModule() {}, createBindGroup() {}, createTexture: resource,
    createCommandEncoder: () => ({
      beginComputePass: () => ({ setPipeline() {}, setBindGroup() {}, dispatchWorkgroups() {}, end() {} }),
      finish() {},
    }),
    queue: { writeBuffer() {}, copyExternalImageToTexture() {}, submit() {} },
    createBuffer({ size }: { size: number }) {
      const buffer = resource();
      return { ...buffer, size, unmap() {}, getMappedRange() {
        if (fault === 'initialization' && resources.length === 4) throw new Error('Mapping failed');
        return new ArrayBuffer(size);
      } };
    },
  };
  vi.stubGlobal('self', scope);
  vi.stubGlobal('navigator', { userAgent: 'Android' });
  vi.stubGlobal('GPUBufferUsage', { STORAGE: 1, UNIFORM: 2, COPY_DST: 4, COPY_SRC: 8, MAP_READ: 16 });
  vi.stubGlobal('GPUTextureUsage', { TEXTURE_BINDING: 1, COPY_DST: 2, RENDER_ATTACHMENT: 4 });
  vi.stubGlobal('OffscreenCanvas', class { getContext() { return {}; } });
  const release = vi.fn(async () => {});
  const runGraph = vi.fn(async () => {
    if (fault === 'device') {
      lost.resolve({ message: 'Device lost' });
      return new Promise(() => {});
    }
    throw new Error('Graph failed');
  });
  vi.doMock('onnxruntime-web/webgpu', () => ({
    env: { wasm: {}, webgpu: { device } },
    Tensor: class {
      static fromGpuBuffer() { return new this(); }
      dispose() {}
    },
    InferenceSession: {
      create: async (_bytes: unknown, options: { enableGraphCapture?: boolean }) => ({
        release, run: options.enableGraphCapture ? runGraph : async () => ({
          box: { data: Float32Array.of(8, 8, 10, 10, 1), dims: [1, 5, 1], dispose() {} },
        }),
      }),
    },
  }));
  vi.doMock('@/lib/video-recon/engine/model-cache', () => ({
    loadModelBytes: async () => ({ bytes: new Uint8Array(1), sha256: 'test' }),
  }));
  await import('@/lib/video-recon/engine/inference.worker');
  const variant = { file: 'box', size: 16, bytes: 1, outputShape: [1, 5, 1], inputName: 'x', outputName: 'box' };
  await scope.onmessage({ data: {
    type: 'init', baseUrl: 'https://example.org/', backend: 'webgpu', size: 16,
    manifest: { bbox: variant, variants: [variant], viewSize: 16 },
  } });
  return { scope, resources, release, runGraph };
}

it.each(['device', 'graph'] as const)('releases WebGPU resources and returns the same frame on %s failure', async fault => {
  const { scope, resources, release, runGraph } = await boot(fault);
  expect(scope.postMessage).toHaveBeenCalledWith(expect.objectContaining({type: 'ready'}));
  const bitmap = { width: 16, height: 16, close() {} };
  const data = { type: 'frame', bitmap, settings: { bboxThreshold: 0.1, roiPadding: 1 } };
  void scope.onmessage({ data });
  await vi.waitFor(() => expect(runGraph).toHaveBeenCalledOnce());
  expect(scope.postMessage).toHaveBeenLastCalledWith(
    { type: 'error', message: fault === 'device' ? 'Device lost' : 'Graph failed', retry: data }, [bitmap]);
  expect(release).toHaveBeenCalledTimes(2);
  for (const item of resources) expect(item.destroy).toHaveBeenCalledOnce();
});

it('releases partially initialized GPU allocations before retrying without capture', async () => {
  const { scope, resources, release } = await boot('initialization');
  expect(scope.postMessage).toHaveBeenCalledWith(expect.objectContaining({type: 'ready'}));
  expect(release).toHaveBeenCalledOnce();
  expect(resources[2].destroy).toHaveBeenCalledOnce();
  expect(resources[3].destroy).toHaveBeenCalledOnce();
});
