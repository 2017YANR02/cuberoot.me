import { ConsoleStdout, Directory, File, OpenFile, PreopenDirectory, WASI, type Inode } from '@bjorn3/browser_wasi_shim';
import { openBlocks, type Blocks } from './blocks';

type Input = Uint8Array | string | Blocks | Blob;
type Reader = {
  name: string;
  binary: Uint8Array<ArrayBuffer> | WebAssembly.Module;
  args: string[];
  inputs: Map<string, Input>;
  env?: Record<string, string>;
  preview?: (line: string) => void;
};

/** A complete recording can exceed the Wasm address space. Each seekable
 * descriptor reads just the requested region from the worker's page cache. */
class RecordingFile extends File {
  private readonly read;
  constructor(private readonly source: Blocks | Blob) {
    super([], { readonly: true });
    this.read = openBlocks(source);
  }
  override get size() { return BigInt(this.source.size); }
  override path_open(...args: Parameters<File['path_open']>) {
    const result = super.path_open(...args);
    const file = result.fd_obj;
    if (!file) return result;
    file.fd_pread = (size, offset) => {
      const data = new Uint8Array(Math.max(0, Math.min(size, this.source.size - Number(offset))));
      this.read(data, 0, data.length, Number(offset));
      return { ret: 0, data };
    };
    file.fd_read = size => {
      const result = file.fd_pread(size, file.file_pos);
      file.file_pos += BigInt(result.data.length);
      return result;
    };
    return result;
  }
}

/** Run the same Rust CLI on both sides of a search. Each invocation owns
 * its own WASI filesystem. No mount can access a local file or another job. */
export async function runReader({ name, binary, args, inputs, env = {}, preview }: Reader) {
  const root = new Map<string, Inode>();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  function location(path: string) {
    const parts = path.split('/').filter(Boolean);
    const filename = parts.pop();
    if (!filename || filename === '..') throw Error('Invalid reader filename');
    let dir = root;
    for (const part of parts) {
      if (part === '..') throw Error('Invalid reader path');
      if (!dir.has(part)) dir.set(part, new Directory(new Map()));
      const child = dir.get(part);
      if (!(child instanceof Directory)) throw Error('Invalid reader directory');
      dir = child.contents;
    }
    return { dir, filename };
  }
  for (const [path, bytes] of inputs) {
    const { dir, filename } = location(path);
    const data = typeof bytes === 'string' ? encoder.encode(bytes) : bytes;
    dir.set(filename, data instanceof Uint8Array ? new File(data) : new RecordingFile(data));
  }
  for (const arg of args) if (arg.startsWith('/job/')) location(arg);
  const read = (path: string) => {
    const { dir, filename } = location(path);
    const file = dir.get(filename);
    if (!(file instanceof File)) throw Error('Missing reader output ' + path);
    return file.data;
  };
  let stdout = '', stderr = '';
  const output = ConsoleStdout.lineBuffered(line => {
    if (preview && line.startsWith('preview ')) preview(line.slice(8));
    else stdout += line + '\n';
  });
  const fs = new PreopenDirectory('/', root);
  const host = new WASI([name, ...args], Object.entries(env).map(([k, v]) => k + '=' + v), [
    new OpenFile(new File([])), output, ConsoleStdout.lineBuffered(line => { stderr += line + '\n'; }), fs,
  ], { debug: false });
  const imports = host.wasiImport;
  const module = binary instanceof WebAssembly.Module ? binary : await WebAssembly.compile(binary);
  const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: imports });
  const program = instance as Parameters<WASI['start']>[0];
  const code = host.start(program);
  return { code, stdout, stderr, read, text: (path: string) => decoder.decode(read(path)) };
}
