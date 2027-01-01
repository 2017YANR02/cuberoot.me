declare const FileReaderSync: new () => { readAsArrayBuffer(blob: Blob): ArrayBuffer };
type Page = Blob | Uint8Array;
export interface Blocks { size: number; blockSize: number; pages: Page[] }

/** Coalesce adjacent camera frames before putting them in the browser's
 * immutable Blob store. Avoid a chain of tens of thousands of tiny slices. */
export function recorder(blockSize: number) {
  const pages: Page[] = [];
  const reader = new FileReaderSync();
  let full = false;
  let chunk = new Uint8Array(blockSize), used = 0, size = 0;
  function flush() {
    if (!used) return;
    // Chrome can construct an unreadable Blob once its private store fills
    // up. Probe before reusing the buffer. Keep only the overflow in RAM.
    const page = chunk.subarray(0, used);
    if (!full) {
      try {
        const blob = new Blob([page]);
        if (reader.readAsArrayBuffer(blob.slice(0, 1)).byteLength === 1) pages.push(blob);
        else full = true;
      } catch { full = true; }
    }
    if (full) {
      pages.push(page);
      chunk = new Uint8Array(blockSize);
    }
    used = 0;
  }
  return {
    append(data: Uint8Array) {
      size += data.byteLength;
      let pos = 0;
      while (pos < data.length) {
        const n = Math.min(data.length - pos, blockSize - used);
        chunk.set(data.subarray(pos, pos + n), used);
        pos += n;
        used += n;
        if (used === blockSize) flush();
      }
    },
    finish(): Blocks {
      flush();
      chunk = new Uint8Array();
      return { size, blockSize, pages };
    },
  };
}

/** One aligned page per open file. Buffered I/O can split each image into many
 * small reads. Reading the Blob on every such call can exhaust the browser. */
export function openBlocks(source: Blocks | Blob) {
  const reader = new FileReaderSync();
  const width = source instanceof Blob ? 4 * 1024 ** 2 : source.blockSize;
  let start = -1;
  let data: Uint8Array = new Uint8Array();
  return (output: Uint8Array, offset: number, length: number, position: number) => {
    const size = Math.max(0, Math.min(length, source.size - position));
    for (let copied = 0; copied < size;) {
      const at = position + copied;
      if (at < start || at >= start + data.length) {
        const index = Math.floor(at / width);
        start = index * width;
        const page = source instanceof Blob ? source.slice(start, start + width) : source.pages[index];
        if (page instanceof Uint8Array) {
          data = page;
          continue;
        }
        try { data = new Uint8Array(reader.readAsArrayBuffer(page)); }
        catch {
          // Some stores cannot service a read crossing a backing file boundary.
          data = new Uint8Array(page.size);
          for (let i = 0; i < page.size; i += 65536)
            data.set(new Uint8Array(reader.readAsArrayBuffer(page.slice(i, i + 65536))), i);
        }
        if (!data.length || data.length !== page.size) throw Error('Missing recording block');
      }
      const from = at - start;
      const n = Math.min(size - copied, data.length - from);
      output.set(data.subarray(from, from + n), offset + copied);
      copied += n;
    }
    return size;
  };
}

export type PageMessage = { file: 'pixels' | 'motion'; index: number; page: Uint8Array };

/** A structured clone containing the entire overflow can itself exceed the
 * browser's message limit. Send one page at a time before the start command. */
export function sendBlocks(worker: Worker, file: PageMessage['file'], source: Blocks): Blocks {
  const pages = source.pages.slice();
  for (const [index, part] of source.pages.entries()) {
    if (part instanceof Blob) continue;
    const page = part.slice();
    worker.postMessage({ file, index, page } satisfies PageMessage, [page.buffer]);
    delete pages[index];
  }
  return { ...source, pages };
}
