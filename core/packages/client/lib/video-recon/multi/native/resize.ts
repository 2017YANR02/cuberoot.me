// Match OpenCV 5.1's ARM linear BGR interpolation. The older WebAssembly
// wheel rounds only after both axes, enough to move a detector box several
// pixels. Pixel centres use Q16, and each axis rounds to an 8-bit sample.
function axis(src: number, dst: number, horizontal: boolean) {
  const index = new Int32Array(dst), weight = new Int32Array(dst);
  const scale = 65536 * src / dst;
  for (let i = 0; i < dst; i++) {
    // ARM computes the horizontal position in groups of 16 pixels.
    const offset = horizontal ? i % 16 : 0;
    const centre = Math.round((i - offset + .5) * scale) + Math.round(offset * scale) - 32768;
    const q = Math.min((src - 1) * 65536, Math.max(0, centre));
    index[i] = q >> 16;
    weight[i] = ((q & 65535) + 1) >> 1;
  }
  return { index, weight };
}

export function linearBgr(data: Uint8Array, w: number, h: number, width: number, height: number) {
  if (data.length !== w * h * 3) throw Error('Incomplete BGR image');
  if (w === width && h === height) return data;
  const x = axis(w, width, true), y = axis(h, height, false);
  const stride = width * 3;
  const rows = new Uint8Array(h * stride);
  const pixels = new Uint8Array(height * stride);
  for (let j = 0; j < h; j++) {
    let at = j * stride;
    for (let i = 0; i < width; i++) {
      const a = 3 * (j * w + x.index[i]);
      const b = x.index[i] === w - 1 ? a : a + 3;
      const k = x.weight[i];
      for (let c = 0; c < 3; c++)
        rows[at++] = data[a+c] + (((data[b+c] - data[a+c]) * k + 16384) >> 15);
    }
  }
  for (let j = 0; j < height; j++) {
    const a = y.index[j] * stride, b = Math.min(h - 1, y.index[j] + 1) * stride;
    const k = y.weight[j];
    for (let i = 0; i < stride; i++)
      pixels[j * stride + i] = rows[a+i] + (((rows[b+i] - rows[a+i]) * k + 16384) >> 15);
  }
  return pixels;
}
