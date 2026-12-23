// Browser-side compression for opaque photos and screenshots. Keep lossless
// originals for pixel-exact exports, transparency and animated content.
type ImageFormat = 'image/webp' | 'image/jpeg';
interface CompressionOptions {
  maxEdge?: number;
  quality?: number;
  format?: ImageFormat;
}

let preferredFormat: ImageFormat | undefined;
export function preferredImageFormat(): ImageFormat {
  if (!preferredFormat) {
    // Unsupported canvas encoders silently produce PNG. Probe only one pixel.
    const probe = document.createElement('canvas');
    probe.width = probe.height = 1;
    preferredFormat = probe.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  }
  return preferredFormat;
}

export function resizeImageCanvas(source: HTMLCanvasElement | ImageBitmap, maxEdge: number) {
  if (!source.width || !source.height || !Number.isInteger(maxEdge) || maxEdge < 1) {
    throw new Error('image_processing_failed');
  }
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  if (scale === 1 && source instanceof HTMLCanvasElement) return source;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('image_processing_failed');
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Returns encoded bytes only. Use the returned Blob.type when naming uploads. */
export async function compressImage(source: HTMLCanvasElement | Blob, {
  maxEdge = 2048, quality = 0.9, format = preferredImageFormat(),
}: CompressionOptions = {}): Promise<Blob> {
  if (!(quality >= 0 && quality <= 1)) throw new RangeError('Invalid image quality');
  const decoded = source instanceof Blob ? await createImageBitmap(source) : source;
  try {
    const canvas = resizeImageCanvas(decoded, maxEdge);
    const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, format, quality));
    if (!result?.size || result.type !== format) throw new Error('image_processing_failed');
    return result;
  } finally {
    if ('close' in decoded) decoded.close();
  }
}
