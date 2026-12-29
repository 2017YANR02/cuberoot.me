import type { GridFrame } from './grid-observation';

// The full-resolution colour map is sparse outside the moving cube.
// Keep all 8 classification bits, including confidence. A marker is
// escaped as a run of length 1, so every byte can be round-tripped.
const RUN = 0xfc;
function pack(src: Uint8Array) {
  const data = new Uint8Array(src.length);
  let used = 0;
  for (let i = 0; i < src.length;) {
    const c = src[i];
    let end = i + 1;
    while (end < i + 255 && end < src.length && src[end] === c) end++;
    const n = end - i;
    if (used + 3 >= src.length) return src;
    if (n >= 4 || c === RUN) {
      data[used++] = RUN;
      data[used++] = n;
      data[used++] = c;
    } else {
      for (let j = 0; j < n; j++) data[used++] = c;
    }
    i = end;
  }
  return data.slice(0, used);
}

function unpack(src: Uint8Array, length: number) {
  if (src.length === length) return src;
  const output = new Uint8Array(length);
  for (let i = 0, j = 0; i < src.length;) {
    const c = src[i++];
    if (c !== RUN) output[j++] = c;
    else {
      const end = j + src[i++];
      output.fill(src[i++], j, end);
      j = end;
    }
  }
  return output;
}

/** Rewind-only history. The optical flow and border-fitting passes finish
 * with their own full frames. Only local colour votes need the older
 * pictures. Avoid retaining the decoded input through a closure. */
export function archiveGrid(frame: GridFrame) {
  const { width, height, time, candidates } = frame;
  const data = pack(frame.ink);
  const stored: GridFrame = {
    width, height, time, candidates, light: new Uint8Array(0),
    get ink() { return unpack(data, width * height); },
  };
  return { stored, bytes: data.byteLength };
}

/** Retain a contiguous suffix. Never bridge a dropped frame or throw away
 * the entire history just because its oldest frame no longer fits. */
export function createGridHistory(limit = 64 * 1024 * 1024) {
  const entries: ReturnType<typeof archiveGrid>[] = [];
  let bytes = 0;
  return {
    add(frame: GridFrame) {
      const entry = archiveGrid(frame);
      entries.push(entry);
      bytes += entry.bytes;
      while (bytes > limit) bytes -= entries.shift()!.bytes;
    },
    drain() {
      const frames = entries.map(entry => entry.stored);
      entries.length = 0;
      bytes = 0;
      return frames;
    },
  };
}
