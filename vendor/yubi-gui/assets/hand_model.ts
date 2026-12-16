import type { Three } from '../motion-types.ts';
// Some embedded browsers deliver .gz bodies without HTTP decompression.
// Inspect the bytes, not Content-Encoding (which can remain after decoding).
export async function unpackModelBytes(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b || bytes[2] !== 0x08) return buffer;
  if (typeof DecompressionStream !== 'function')
    throw Error('このブラウザでは圧縮モデルを解凍できません。Safariで開いてください');
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
// One right-hand surface. Reflection is applied to the wrist's world matrix.
// YBH4: counts including the first nail vertex, SHA256 of bind frames, indexed skin vertices, UV seam map, triangles.
export function decodeHandModel(buffer: ArrayBuffer) {
  const invalid = () => {
    throw Error('Invalid YUBI hand data');
  };
  if (buffer.byteLength < 52) invalid();
  const [magic, n, m, count, skinCount] = new Uint32Array(buffer, 0, 5);
  if (
    magic !== 0x34484259 ||
    !skinCount ||
    skinCount >= n ||
    m < n ||
    m > 65535 ||
    !count ||
    count % 3 ||
    52 + 14 * n + 6 * m + 2 * count !== buffer.byteLength
  )
    invalid();
  const skeleton_sha256 = Array.from(new Uint8Array(buffer, 20, 32), (x) => x.toString(16).padStart(2, '0')).join(
    ''
  );
  let offset = 52;
  function read(Type: Uint8ArrayConstructor, length: number) {
    const values = new Type(buffer, offset, length);
    offset += values.byteLength;
    return values;
  }
  // Values wrap at 16 bits. Predict each component from the previous row.
  function delta16<T extends Int16Array | Uint16Array>(
    Type: new (n: number) => T,
    length: number,
    stride: number
  ) {
    const bytes = read(Uint8Array, 2 * length),
      out = new Type(length);
    for (let i = 0; i < length; i++) {
      const prev = i < stride ? 0 : out[i - stride];
      out[i] = prev + bytes[i] + 256 * bytes[length + i];
    }
    return out;
  }
  const positions = delta16(Int16Array, 3 * n, 3),
    bones = read(Uint8Array, 4 * n),
    weights = read(Uint8Array, 4 * n);
  const lookup = delta16(Uint16Array, m, 1),
    uv = delta16(Uint16Array, 2 * m, 2),
    indices = delta16(Uint16Array, count, 3);
  if (lookup.some((i) => i >= n) || indices.some((i) => i >= m) || bones.some((i) => i >= 26)) invalid();
  return { skeleton_sha256, skinCount, positions, bones, weights, lookup, uv, indices };
}
export type HandModel = ReturnType<typeof decodeHandModel>;
let pending: Promise<HandModel> | null = null;
export function loadHandModel() {
  return (pending ??= (async () => {
    const r = await fetch('/assets/hand_model.bin.gz?v=5');
    if (!r.ok) throw Error('手モデルの読込に失敗しました');
    return decodeHandModel(await unpackModelBytes(await r.arrayBuffer()));
  })().catch((e) => {
    pending = null;
    throw e;
  }));
}
export function createHandGeometry(T: Three, data: HandModel) {
  const { skinCount, positions, bones, weights, lookup, uv, indices } = data;
  // Compute smooth rest normals on the welded topology once, before UV splits.
  const welded = new T.BufferGeometry();
  welded.setAttribute('position', new T.Int16BufferAttribute(positions, 3));
  welded.setIndex(
    new T.BufferAttribute(
      indices.map((i) => lookup[i]),
      1
    )
  );
  welded.computeVertexNormals();
  const normals = welded.attributes.normal.array;
  const m = lookup.length,
    p = new Float32Array(m * 3),
    n = new Float32Array(m * 3);
  const nail = new Uint8Array(m);
  const keys = new Uint8Array(m * 4),
    influence = new Uint8Array(m * 4);
  for (let i = 0; i < m; i++) {
    const j = lookup[i];
    nail[i] = j >= skinCount ? 1 : 0;
    for (let k = 0; k < 3; k++) {
      p[i * 3 + k] = positions[j * 3 + k] * 0.00001;
      n[i * 3 + k] = normals[j * 3 + k];
    }
    for (let k = 0; k < 4; k++) {
      keys[i * 4 + k] = bones[j * 4 + k];
      influence[i * 4 + k] = weights[j * 4 + k];
    }
  }
  welded.dispose();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(p, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(n, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  geometry.setAttribute('nail', new T.BufferAttribute(nail, 1));
  geometry.setAttribute('jointIds', new T.BufferAttribute(keys, 4));
  geometry.setAttribute('influence', new T.BufferAttribute(influence, 4, true));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  return geometry;
}
