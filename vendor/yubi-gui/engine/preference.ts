interface Tensor {
  shape: number[];
  dtype: string;
  data: number[];
}
export interface ModelBundle {
  model_version: { preference_model: string };
  teacher: { tensors: Record<string, Tensor> };
}
export type Preference = 'cfop' | 'bld';

// The original bundle contains the BLD teacher. CFOP replaces only its final ranker.
export const CFOP_SHA = 'b8cd41c1dbc9f17f4d3c8d93dade8d47ce56782df24b90e4ea663633cedbc296';
const PARENT_SHA = '778b81b385f74ca3890c15064db5664e860ed852ab152ec9663a872b0e72867e';
const layers = [
  ['net.0.weight', [64, 4197]],
  ['net.0.bias', [64]],
  ['net.3.weight', [1, 64]],
] as const;

export function applyCfop<B extends ModelBundle>(bundle: B, buffer: ArrayBufferLike): B {
  const tensors = bundle.teacher?.tensors;
  if (bundle.model_version?.preference_model !== PARENT_SHA || buffer.byteLength !== 268736 * 4)
    throw new Error('Incompatible CFOP model');
  const view = new DataView(buffer);
  let offset = 0;
  for (const [key, shape] of layers) {
    const tensor = tensors?.[key],
      count = shape.reduce<number>((a, b) => a * b, 1);
    if (tensor?.dtype !== 'float32' || String(tensor.shape) !== String(shape) || tensor.data.length !== count)
      throw new Error('Unexpected ranker shape');
    for (let j = 0; j < count; j++, offset += 4) {
      const v = view.getFloat32(offset, true);
      if (!Number.isFinite(v)) throw new Error('Invalid CFOP weight');
      tensor.data[j] = v;
    }
  }
  bundle.model_version.preference_model = CFOP_SHA;
  return bundle;
}

function read(url: URL, type: 'text'): Promise<string>;
function read(url: URL, type: 'json'): Promise<ModelBundle>;
function read(url: URL, type: 'arrayBuffer'): Promise<ArrayBuffer>;
async function read(
  url: URL,
  type: 'json' | 'text' | 'arrayBuffer'
): Promise<string | ModelBundle | ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Model load failed (' + r.status + ')');
  return r[type]();
}
export async function loadBundle(url: URL, preference: string): Promise<string> {
  if (preference === 'bld') return read(url, 'text');
  if (preference !== 'cfop') throw new Error('Unknown finger preference');
  const [bundle, buffer] = await Promise.all([
    read(url, 'json'),
    read(new URL('./models/cfop-' + CFOP_SHA + '.bin', import.meta.url), 'arrayBuffer'),
  ]);
  if (globalThis.crypto?.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', buffer);
    const hex = Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('');
    if (hex !== CFOP_SHA) throw new Error('CFOP model integrity check failed');
  }
  return JSON.stringify(applyCfop(bundle, buffer));
}
