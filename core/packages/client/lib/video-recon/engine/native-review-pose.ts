interface PoseBridge {
  postMessage(message: Record<string, string>): Promise<unknown>;
}

export async function prepareNativeReviewPose(model: string) {
  const bridge = (window as Window & { webkit?: { messageHandlers?: { cuberootReviewPose?: PoseBridge } } })
    .webkit?.messageHandlers?.cuberootReviewPose;
  if (!bridge) return;
  const hash = await bridge.postMessage({ action: 'prepare', model }).catch(() => undefined);
  if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash) || !model.includes('.' + hash.slice(0, 16) + '.')) return;

  async function predict(rgba: Uint8ClampedArray) {
    const bytes = new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength);
    let rgb: string;
    if (typeof bytes.toBase64 === 'function') rgb = bytes.toBase64();
    else {
      const parts: string[] = [];
      for (let i = 0; i < bytes.length; i += 8192)
        parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
      rgb = btoa(parts.join(''));
    }
    const result = await bridge!.postMessage({ action: 'predict', model, rgb });
    if (typeof result !== 'string') return;
    const decoded = typeof Uint8Array.fromBase64 === 'function'
      ? Uint8Array.fromBase64(result) : Uint8Array.from(atob(result), c => c.charCodeAt(0));
    if (decoded.byteLength !== 16 * 1344 * Float32Array.BYTES_PER_ELEMENT) return;
    return new Float32Array(decoded.buffer, decoded.byteOffset, decoded.byteLength / Float32Array.BYTES_PER_ELEMENT);
  }
  return { hash, predict };
}
